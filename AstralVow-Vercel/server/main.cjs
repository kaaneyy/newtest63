const {connect} = require("./db.cjs");
const {createServer} = require("./api.cjs");
const {createPool} = require("./pool.cjs");
const {matchmake,prepare,settle} = require("./game.cjs");
const {setTimeout: sleep} = require("node:timers/promises");

async function main() {
  const env=process.env;
  if(env.MULTIPLAYER_ENABLED!=="true") throw Error("Multiplayer is disabled. See docs/MULTIPLAYER.md");
  const local=env.LOCAL_DEV==="true";
  const port=Number(env.PORT||8080);
  const origin=local?"http://127.0.0.1:"+port:env.PUBLIC_ORIGIN;
  if(!local && (!origin?.startsWith("https://") || new URL(origin).origin!==origin || !env.DATABASE_URL))
    throw Error("Set PUBLIC_ORIGIN to an HTTPS origin and configure DATABASE_URL");
  const db=await connect(local?null:env.DATABASE_URL,local?".local-pg":null);
  const pool=createPool(Number(env.WORKERS||2));
  const api=createServer({db,origin,trustProxy:!local && env.TRUST_PROXY==="true"});
  let stopping=false;
  api.listen(port,local?"127.0.0.1":"0.0.0.0",()=>console.log("Game server",origin));
  async function loop(task,delay) {
    while(!stopping) {
      try { await task(); }
      catch(err) { console.error("Scheduler error",err.code||err.name,err.message); }
      await sleep(delay);
    }
  }
  let cleanup=0;
  const jobs=[
    loop(async()=>{
      const now=Date.now();
      if(now>=cleanup) {
        await db.query("DELETE FROM waiting WHERE seen<$1",[now-45000]);
        await db.query("DELETE FROM sessions WHERE expires<$1",[now]);
        await db.query("DELETE FROM contests WHERE status='finished' AND deadline<$1",[now-86400000]);
        cleanup=now+60000;
      }
      for(const mode of ["league","cup"]) await matchmake(db,mode,now);
    },1000),
    loop(async()=>{
      for(let n=0;n<128 && !stopping;n++) {
        if(!await settle(db,Date.now())) break;
      }
    },500),
    loop(async()=>{
      for(let n=0;n<8 && !stopping;n++) {
        const due=await db.query("SELECT id FROM contests WHERE status='preparing' AND deadline<=$1 LIMIT 16",[Date.now()]);
        if(!due.rows.length) break;
        const batch=await Promise.all(due.rows.map(()=>prepare(db,pool,Date.now)));
        if(!batch.every(Boolean)) break;
      }
    },500),
  ];
  async function stop() {
    if(stopping) return;
    stopping=true;
    await Promise.all([...jobs,new Promise(resolve=>api.close(resolve))]);
    await pool.close();
    await db.close();
  }
  process.once("SIGTERM",stop);
  process.once("SIGINT",stop);
}
main().catch(err=>{console.error(err.message);process.exit(1);});
