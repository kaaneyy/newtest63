const {randomUUID, randomInt} = require("node:crypto");
const {teamPower} = require("./arena.cjs");
const {findGroup, schedule, advance, divisionName} = require("./ladder.cjs");

function check(ok, error, status=400) {
  if (!ok) throw Object.assign(Error(error), {status});
}
async function one(db,sql,params=[]) {
  return (await db.query(sql,params)).rows[0];
}
function training(games) {
  const level = Math.min(40,1+Math.floor(games/4));
  return {level, mastery:Math.min(5,Math.floor(level/6))};
}
const profileFields = "id, username, division, lp, games, wins, marks, shards, crowns";
async function profile(db,id) {
  const row = await one(db,`SELECT ${profileFields} FROM players WHERE id=$1`,[id]);
  return {...row,divisionName:divisionName(row.division),...training(row.games)};
}

async function join(db,id,{team,mode},now) {
  check(["league","cup"].includes(mode),"Choose League or Cup");
  check(Array.isArray(team) && team.length===3 && new Set(team).size===3 &&
    team.every(n=>Number.isInteger(n) && n>=0 && n<12),"Choose three different fighters");
  return db.transaction(async tx=>{
    const player=await one(tx,"SELECT games FROM players WHERE id=$1 FOR UPDATE",[id]);
    // Lock the queue row before checking membership to serialize with matchmaking.
    await tx.query("DELETE FROM waiting WHERE player=$1 AND seen<$2",[id,now-45000]);
    check(!await one(tx,"SELECT player FROM waiting WHERE player=$1 FOR UPDATE",[id]),"Already queued",409);
    check(!await one(tx,"SELECT player FROM participants WHERE player=$1",[id]),"Match still active",409);
    const stats=training(mode==="cup"?0:player.games);
    const roster=team.map(fighter=>({id:fighter,...stats}));
    await tx.query("INSERT INTO waiting(player,mode,team,power,joined,seen) VALUES($1,$2,$3,$4,$5,$5)",
      [id,mode,JSON.stringify(roster),teamPower(roster),now]);
  });
}

async function matchmake(db,mode,now) {
  return db.transaction(async tx=>{
    const {rows}=await tx.query(`SELECT p.id,p.username,p.division,p.lp,q.team,q.power,q.mode,q.joined AS "joinedAt"
      FROM waiting q JOIN players p ON p.id=q.player
      WHERE q.mode=$1 AND q.seen >= $2 ORDER BY q.joined,p.id FOR UPDATE OF q SKIP LOCKED`,[mode,now-45000]);
    let queue=rows, count=0;
    while(queue.length >= (mode==="cup"?8:2) && count<32) {
      const group=findGroup(queue,now);
      if (!group.length) break;
      const ids=group.map(p=>p.id);
      // Shuffle independently of queue order for a fair schedule and final tie break.
      for(let i=ids.length-1;i>0;i--) {
        const j=randomInt(i+1);
        [ids[i],ids[j]]=[ids[j],ids[i]];
      }
      const roster=ids.map(id=>({...group.find(p=>p.id===id),wins:0,margin:0}));
      const contest=randomUUID();
      await tx.query(`INSERT INTO contests(id,mode,roster,rounds,status,deadline)
        VALUES($1,$2,$3,$4,'preparing',$5)`,[contest,mode,JSON.stringify(roster),JSON.stringify(schedule(ids)),now]);
      await tx.query("INSERT INTO participants(player,contest) SELECT player,$1 FROM waiting WHERE player=ANY($2::uuid[])",[contest,ids]);
      await tx.query("DELETE FROM waiting WHERE player=ANY($1::uuid[])",[ids]);
      queue=queue.filter(p=>!ids.includes(p.id));
      count++;
    }
    return count;
  });
}

// The database lease allows a second process to retry a round after a crash.
// The winning lease publishes every board in a round atomically.
async function prepare(db,pool,clock) {
  const now=clock(), lease=randomUUID();
  const event=await one(db,`UPDATE contests SET lease=$1,deadline=$2 WHERE id=(
    SELECT id FROM contests WHERE status='preparing' AND deadline<=$3
    ORDER BY deadline LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`,[lease,now+60000,now]);
  if(!event) return false;
  const {id,roster,round,rounds}=event;
  const team=player=>roster.find(p=>p.id===player).team;
  const results=await Promise.all(rounds[round-1].map(async ([a,b],i)=>{
    const result=await pool.run(team(a),team(b),id+"-"+round+"-"+i);
    return {a,b,...result};
  }));
  await db.transaction(async tx=>{
    const start=clock();
    const duration=Math.max(...results.map(r=>r.durationMs));
    const updated=await one(tx,`UPDATE contests SET status='playing',started=$1,deadline=$2,lease=NULL
      WHERE id=$3 AND lease=$4 RETURNING id`,[start,start+duration,id,lease]);
    if(!updated) return;
    for(const {a,b,winner,margin,durationMs,frames} of results) {
      await tx.query(`INSERT INTO battles(contest,round,a,b,winner,margin,replay)
        VALUES($1,$2,$3,$4,$5,$6,$7)`,[id,round,a,b,winner?b:a,margin,JSON.stringify({durationMs,frames})]);
    }
  });
  return true;
}

function standings(roster) {
  return roster.map(({id,username,wins,margin})=>({id,username,wins,margin}))
    .sort((a,b)=>b.wins-a.wins || b.margin-a.margin);
}
async function settle(db,now) {
  return db.transaction(async tx=>{
    const event=await one(tx,`SELECT * FROM contests WHERE status='playing' AND deadline<=$1
      ORDER BY deadline LIMIT 1 FOR UPDATE SKIP LOCKED`,[now]);
    if(!event) return false;
    const {roster,id,round,rounds}=event;
    const {rows}=await tx.query("SELECT a,b,winner,margin FROM battles WHERE contest=$1 AND round=$2",[id,round]);
    if(rows.length!==roster.length/2) throw Error("Incomplete round");
    for(const p of roster) {
      const board=rows.find(b=>b.a===p.id || b.b===p.id);
      const won=board.winner===p.id;
      p.wins+=Number(won);
      p.margin+=won?board.margin:-board.margin;
      if(event.mode==="league") {
        const next=advance(p,p.team,won);
        await tx.query(`UPDATE players SET division=$1,lp=$2,marks=marks+$3,shards=shards+$4,
          games=games+1,wins=wins+$5 WHERE id=$6`,[next.division,next.lp,next.marks,next.shards,Number(won),p.id]);
      }
    }
    const final=round===rounds.length;
    if(final && event.mode==="cup") {
      await tx.query("UPDATE players SET crowns=crowns+1 WHERE id=$1",[standings(roster)[0].id]);
    }
    await tx.query(`UPDATE contests SET roster=$1,status=$2,round=$3,deadline=$4 WHERE id=$5`,
      [JSON.stringify(roster),final?"finished":"preparing",final?round:round+1,now,id]);
    return true;
  });
}

async function play(db,id,params,now) {
  const queued=await one(db,"SELECT mode,power,joined FROM waiting WHERE player=$1 AND seen>=$2",[id,now-45000]);
  if(queued) {
    await db.query("UPDATE waiting SET seen=$1 WHERE player=$2 AND seen<$3",[now,id,now-10000]);
    return {status:"queued",mode:queued.mode,power:queued.power,joinedAt:queued.joined};
  }
  const event=await one(db,`SELECT c.id,c.status,c.mode,c.roster,c.round,c.started,jsonb_array_length(c.rounds) AS total FROM participants p
    JOIN contests c ON p.contest=c.id WHERE p.player=$1`,[id]);
  if(!event) return {status:"idle"};
  const {status,mode,roster,round}=event;
  if(status==="preparing") return {status,mode};
  const include=params.get("matchId")!==event.id || params.get("round")!==String(round);
  const board=await one(db,`SELECT a,b,winner${include?",replay":""}
    FROM battles WHERE contest=$1 AND round=$2 AND (a=$3 OR b=$3)`,[event.id,round,id]);
  if(!board) return {status:"idle"};
  const you=board.a===id?0:1;
  const rival=roster.find(p=>p.id===(you?board.a:board.b));
  return {status,mode,matchId:event.id,round,rounds:event.total,standings:standings(roster),
    opponent:rival.username,you,power:roster.find(p=>p.id===id).power,rivalPower:rival.power,
    rivalDivision:divisionName(rival.division),rivalLP:rival.lp,
    elapsedMs:Math.max(0,now-event.started),won:status==="finished"?board.winner===id:null,
    ...(include?{replay:JSON.parse(board.replay)}:{})};
}
module.exports={check,one,profile,join,matchmake,prepare,settle,play};
