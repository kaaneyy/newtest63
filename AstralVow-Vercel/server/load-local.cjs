// Isolated loopback diagnostic, never targets an external server or real users.
// 1,000 seeded accounts, 100 simultaneous League matches and 800 lobby reads.
const {once}=require("node:events");
const {randomUUID,createHash}=require("node:crypto");
const assert=require("node:assert/strict");
const {connect}=require("./db.cjs");
const {createServer}=require("./api.cjs");
const {createPool}=require("./pool.cjs");
const {matchmake,prepare,settle,one}=require("./game.cjs");

async function batch(items,limit,fn) {
  let next=0;
  await Promise.all(Array.from({length:limit},async()=>{
    while(next<items.length) {
      const i=next++;
      await fn(items[i],i);
    }
  }));
}
async function main() {
  const db=await connect(null,"memory://");
  const pool=createPool(2);
  let now=Date.now();
  const clock=()=>now;
  const app=createServer({db,clock,origin:"http://127.0.0.1"});
  try {
    app.listen(0,"127.0.0.1");
    await once(app,"listening");
    const base="http://127.0.0.1:"+app.address().port+"/api/";
    const players=Array.from({length:1000},(_,i)=>{
      const token=randomUUID();
      return {id:randomUUID(),username:"user"+i,token,digest:createHash("sha256").update(token).digest("hex")};
    });
    await db.query(`INSERT INTO players(id,username,password_hash)
      SELECT id,username,'test' FROM jsonb_to_recordset($1) AS x(id uuid,username text)`,[JSON.stringify(players)]);
    await db.query(`INSERT INTO sessions(player,digest,expires)
      SELECT id,digest,$2 FROM jsonb_to_recordset($1) AS x(id uuid,digest text)`,[JSON.stringify(players),now+86400000]);
    async function call(p,path,body) {
      const res=await fetch(base+path,{method:body?"POST":"GET",body:JSON.stringify(body),
        headers:{cookie:"astral="+p.token,"Content-Type":"application/json",origin:"http://127.0.0.1"}});
      assert.equal(res.status,200);
      return res.json();
    }
    const active=players.slice(0,200);
    const start=performance.now();
    await batch(active,32,(p,i)=>call(p,"queue",{accountId:p.id,team:[i%12,(i+1)%12,(i+2)%12],mode:"league"}));
    now+=61000;
    // Model connected clients continuing to poll while matchmaking windows widen.
    await db.query("UPDATE waiting SET seen=$1",[now]);
    let count=0;
    while(count<100) {
      const groups=await matchmake(db,"league",now);
      assert.ok(groups>0);
      count+=groups;
    }
    const paired=performance.now();
    await batch(Array.from({length:100}),16,async()=>assert.ok(await prepare(db,pool,clock)));
    const ready=performance.now(), samples=[];
    await batch(players,48,async(p,i)=>{
      const t=performance.now();
      const data=await call(p,i<200?"play":"me");
      samples.push(performance.now()-t);
      if(i<200) assert.ok(data.status==="playing" && data.replay.frames.length);
      else assert.equal(data.id,p.id);
    });
    const read=performance.now();
    now+=41000;
    for(let i=0;i<100;i++) assert.ok(await settle(db,now));
    assert.equal(await settle(db,now),false);
    const totals=await one(db,"SELECT sum(games) AS games,sum(wins) AS wins FROM players");
    assert.equal(Number(totals.games),200);
    assert.equal(Number(totals.wins),100);
    console.table({matches:count,accounts:players.length,queueMs:Math.round(paired-start),
      prepareMs:Math.round(ready-paired),readMs:Math.round(read-ready),
      readP95Ms:Math.round(samples.sort((a,b)=>a-b)[949]),settleMs:Math.round(performance.now()-read)});
  } finally {
    app.close();
    await pool.close();
    await db.close();
  }
}
main().catch(err=>{console.error(err);process.exitCode=1});
