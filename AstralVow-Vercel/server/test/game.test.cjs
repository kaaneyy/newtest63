const test=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {connect}=require("../db.cjs");
const {createPool}=require("../pool.cjs");
const {join,matchmake,prepare,settle,play,profile,one}=require("../game.cjs");

test("eight real seats, independent League, recoverable round leases and exact-once settlement",async t=>{
  const db=await connect(null,"memory://");
  const pool=createPool(2);
  t.after(async()=>{await pool.close();await db.close()});
  let now=100000;
  const clock=()=>now;
  const ids=Array.from({length:10},()=>randomUUID());
  const queue=(id,mode)=>join(db,id,{mode,team:[0,1,2],level:40,power:9999},now);
  const state=(id,params=new URLSearchParams())=>play(db,id,params,now);
  for(const [i,id] of ids.entries())
    await db.query("INSERT INTO players(id,username,password_hash) VALUES($1,$2,'test')",[id,"u"+i]);
  for(const id of ids.slice(0,7)) await queue(id,"cup");
  assert.equal(await matchmake(db,"cup",now),0);
  await queue(ids[7],"cup");
  assert.equal(await matchmake(db,"cup",now),1);
  await assert.rejects(queue(ids[7],"league"),/active/);
  assert.equal((await state(ids[9])).status,"idle");
  const opponents=new Set();
  for(let i=1;i<=7;i++){
    if(i===1) {
      await assert.rejects(prepare(db,{run:()=>Promise.reject(Error("worker lost"))},clock),/worker lost/);
      assert.equal(await prepare(db,pool,clock),false);
      now+=61000;
    }
    assert.ok(await prepare(db,pool,clock));
    const data=await state(ids[0]);
    assert.equal(data.round,i);
    assert.equal(data.rounds,7);
    assert.equal(data.won,null);
    opponents.add(data.opponent);
    assert.ok(data.replay.frames.length>1);
    assert.equal((await state(ids[0],new URLSearchParams({matchId:data.matchId,round:i}))).replay,undefined);
    assert.equal(await settle(db,now),false);
    now+=41000;
    assert.ok(await settle(db,now));
    assert.equal(await settle(db,now),false);
  }
  assert.equal(opponents.size,7);
  const cup=await state(ids[0]);
  assert.equal(cup.status,"finished");
  assert.equal(cup.standings.reduce((n,r)=>n+r.wins,0),28);
  assert.equal((await profile(db,cup.standings[0].id)).crowns,1);
  assert.equal((await profile(db,ids[0])).games,0);
  const [a,b]=ids.slice(8);
  await queue(a,"league");
  await assert.rejects(queue(a,"league"),/queued/);
  await queue(b,"league");
  assert.equal(await matchmake(db,"league",now),1);
  assert.equal((await one(db,"SELECT roster FROM contests WHERE mode='league'")).roster[0].team[0].level,1);
  await prepare(db,pool,clock);
  now+=41000;
  assert.ok(await settle(db,now));
  assert.equal(await settle(db,now),false);
  assert.notEqual((await state(a)).won,(await state(b)).won);
  const profiles=await Promise.all([a,b].map(id=>profile(db,id)));
  assert.equal(profiles.reduce((n,p)=>n+p.lp,0),34);
  assert.ok(profiles.every(p=>p.games===1));
});
