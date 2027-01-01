const test = require("node:test");
const assert = require("node:assert/strict");
const {connect} = require("../db.cjs");
const {createServer} = require("../api.cjs");
const {once} = require("node:events");

test("same-origin accounts, private saves, conflicts and session expiry",async t=>{
  const db=await connect(null,"memory://");
  let now=Date.now();
  const origin="http://127.0.0.1";
  const app=createServer({db,origin,clock:()=>now});
  t.after(async()=>{app.close();await db.close()});
  app.listen(0,"127.0.0.1");
  await once(app,"listening");
  const base=origin+":"+app.address().port;
  async function request(path,opts={}) {
    const {body,status=200,method=body?"POST":"GET",cookie="",site=origin}=opts;
    const res=await fetch(base+"/api/"+path,{method,body:JSON.stringify(body),
      headers:{"Content-Type":"application/json",cookie,origin:site}});
    const data=await res.json();
    assert.equal(res.status,status,JSON.stringify(data));
    return {cookie:res.headers.get("set-cookie")?.split(";")[0],...data};
  }
  const password="local-test-account";
  const body={username:"Alice",password};
  await request("me",{status:401});
  await request("register",{body,site:"https://other.invalid",status:403});
  const a=await request("register",{body});
  const b=await request("register",{body:{username:"bob",password}});
  const save={lv:[40,40],team:[0,1],league:{division:31,lp:100},campaign:{forge:true}};
  const upload={method:"PUT",body:{accountId:a.id,save,revision:0},cookie:a.cookie};
  assert.equal((await request("story",upload)).revision,1);
  await request("story",{...upload,status:409});
  await request("story",{...upload,cookie:b.cookie,status:403});
  assert.equal((await request("story",{cookie:b.cookie})).save,null);
  assert.deepEqual((await request("story",{cookie:a.cookie})).save,save);
  const player=await request("me",{cookie:a.cookie});
  assert.equal(player.division,0);
  assert.equal(player.level,1);
  assert.equal(player.password_hash,undefined);
  await request("queue",{cookie:a.cookie,body:{accountId:a.id,mode:"league",team:[0,0,0]},status:400});
  await request("queue",{cookie:a.cookie,body:{accountId:a.id,mode:"league",team:[0,1,2]}});
  assert.equal((await request("play",{cookie:a.cookie})).status,"queued");
  await request("cancel",{cookie:a.cookie,body:{accountId:a.id}});
  assert.equal((await request("play",{cookie:a.cookie})).status,"idle");
  await request("logout",{cookie:a.cookie,body:{accountId:a.id}});
  await request("story",{cookie:a.cookie,status:401});
  const back=await request("login",{body});
  assert.equal(back.id,a.id);
  assert.notEqual(back.cookie,a.cookie);
  now+=8*86400000;
  await request("story",{cookie:back.cookie,status:401});
});
