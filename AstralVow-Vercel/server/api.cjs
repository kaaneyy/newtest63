"use strict";
const http = require("node:http");
const path = require("node:path");
const crypto = require("node:crypto");
const scrypt = require("node:util").promisify(crypto.scrypt);
const serve = require("serve-static");
const {one,check,profile,join,play} = require("./game.cjs");

const digest = value => crypto.createHash("sha256").update(value).digest("hex");
const lifetime = 7*86400000;
const derive = (password,salt) => scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024});

async function readBody(req) {
  check(req.headers["content-type"]?.split(";")[0]==="application/json","Use JSON",415);
  const chunks=[];
  let length=0;
  for await (const chunk of req) {
    length+=chunk.length;
    check(length<=512*1024,"Save too large",413);
    chunks.push(chunk);
  }
  let body;
  try { body=JSON.parse(Buffer.concat(chunks).toString()); }
  catch { check(false,"Invalid JSON"); }
  check(body && typeof body==="object" && !Array.isArray(body),"Expected an object");
  return body;
}
function validSave(value,depth=0) {
  if(depth>32) return false;
  if(typeof value==="string") return !/[<>"\0]/.test(value);
  if(typeof value==="number") return Number.isFinite(value);
  if(!value || typeof value!=="object") return true;
  return Object.entries(value).every(([key,v])=>
    !["__proto__","constructor","prototype"].includes(key) && !/[<>"\0]/.test(key) && validSave(v,depth+1));
}
function createServer({db,origin,clock=Date.now,trustProxy=false}) {
  const offlineWorker=require("../scripts/offline-worker.cjs")();
  const files=serve(path.join(__dirname,"../public"),{dotfiles:"deny",redirect:false});
  const secure=origin.startsWith("https://");
  const cookieName=secure?"__Host-astral":"astral";
  const cookie=(res,value)=>res.setHeader("Set-Cookie",cookieName+"="+value+
    "; HttpOnly; Path=/; SameSite=Strict; Max-Age="+(value?lifetime/1000:0)+(secure?"; Secure":""));
  const limits=new Map();
  let hashing=0;
  function rate(key,max) {
    const now=clock();
    if(limits.size>10000) {
      for(const [k,v] of limits) if(v.until<=now) limits.delete(k);
      check(limits.size<=10000,"Try later",429);
    }
    const record=limits.get(key);
    if(!record || record.until<=now) limits.set(key,{until:now+60000,count:1});
    else check(++record.count<=max,"Too many requests. Try again shortly.",429);
  }
  async function authenticate(res,body,signup) {
    const {username,password}=body;
    check(typeof username==="string" && /^[a-zA-Z0-9_]{3,20}$/.test(username) &&
      typeof password==="string" && password.length>=10 && password.length<=128,"Invalid username or password");
    const name=username.toLowerCase();
    rate("name:"+name,12);
    check(hashing<2,"Sign-in busy. Try again shortly.",429);
    hashing++;
    try {
      const row=signup?null:await one(db,"SELECT id,password_hash FROM players WHERE username=$1",[name]);
      const salt=row?.password_hash.split(":")[0] || crypto.randomBytes(16).toString("hex");
      const hash=await derive(password,salt);
      if(!signup) check(row && crypto.timingSafeEqual(hash,Buffer.from(row.password_hash.split(":")[1],"hex")),
        "Invalid username or password",401);
      const token=crypto.randomBytes(32).toString("hex");
      const id=row?.id || crypto.randomUUID();
      await db.transaction(async tx=>{
        if(signup) {
          const created=await one(tx,`INSERT INTO players(id,username,password_hash) VALUES($1,$2,$3)
            ON CONFLICT(username) DO NOTHING RETURNING id`,[id,name,salt+":"+hash.toString("hex")]);
          check(created,"Username unavailable",409);
        }
        await tx.query("INSERT INTO sessions(digest,player,expires) VALUES($1,$2,$3)",[digest(token),id,clock()+lifetime]);
      });
      cookie(res,token);
      return profile(db,id);
    } finally { hashing--; }
  }
  async function api(req,res,url) {
    const route=req.method+" "+url.pathname;
    const ip=trustProxy ? req.headers["x-real-ip"] : req.socket.remoteAddress;
    const login=route==="POST /api/login", signup=route==="POST /api/register";
    if(login || signup) rate("auth:"+ip,20);
    const mutating=req.method!=="GET";
    if(mutating) check(req.headers.origin===origin,"Wrong origin",403);
    const body=mutating?await readBody(req):{};
    if(login || signup) return authenticate(res,body,signup);
    const token=(req.headers.cookie||"").split(/;\s*/).find(v=>v.startsWith(cookieName+"="))?.slice(cookieName.length+1);
    check(token,"Sign in required",401);
    const key=digest(token);
    const session=await one(db,"SELECT player FROM sessions WHERE digest=$1 AND expires>$2",[key,clock()]);
    check(session,"Sign in required",401);
    const id=session.player;
    rate("account:"+id,300);
    if(route==="GET /api/me") return profile(db,id);
    if(mutating) check(body.accountId===id,"Account changed",403);
    if(route==="POST /api/logout") {
      await db.query("DELETE FROM sessions WHERE digest=$1",[key]);
      cookie(res,"");
      return {ok:true};
    }
    if(route==="GET /api/story") {
      const data=await one(db,"SELECT revision,save FROM stories WHERE player=$1",[id]);
      return {accountId:id,...(data||{revision:0,save:null})};
    }
    if(route==="PUT /api/story") {
      rate("save:"+id,40);
      const {save,revision}=body;
      check(Number.isSafeInteger(revision) && revision>=0 && revision<2147483647 &&
        Array.isArray(save?.lv) && Array.isArray(save?.team) && validSave(save),"Invalid story save");
      // A save is private, untrusted solo data. Competitive code never reads it.
      const result=revision===0
        ? await one(db,`INSERT INTO stories(player,revision,save) VALUES($1,1,$2)
            ON CONFLICT DO NOTHING RETURNING revision`,[id,JSON.stringify(save)])
        : await one(db,`UPDATE stories SET revision=revision+1,save=$2
            WHERE player=$1 AND revision=$3 RETURNING revision`,[id,JSON.stringify(save),revision]);
      check(result,"A newer cloud save exists",409);
      return result;
    }
    if(route==="GET /api/play") return {accountId:id,...await play(db,id,url.searchParams,clock())};
    if(route==="POST /api/queue") await join(db,id,body,clock());
    else if(route==="POST /api/cancel") await db.query("DELETE FROM waiting WHERE player=$1",[id]);
    else if(route==="POST /api/dismiss") {
      await db.query(`DELETE FROM participants WHERE player=$1 AND contest IN
        (SELECT id FROM contests WHERE status='finished')`,[id]);
    } else check(false,"Unknown endpoint",404);
    return {ok:true};
  }
  return http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("X-Frame-Options","DENY");
    res.setHeader("Referrer-Policy","same-origin");
    res.setHeader("Cache-Control","no-store");
    try {
      const url=new URL(req.url,origin);
      if(url.pathname==="/offline-sw.js") {
        res.setHeader("Content-Type","text/javascript");
        return res.end(offlineWorker);
      }
      if(url.pathname==="/online-config.js") {
        res.setHeader("Content-Type","application/javascript");
        return res.end("window.ASTRAL_ONLINE = true;");
      }
      if(url.pathname==="/healthz") {
        await db.query("SELECT 1");
        return res.end("ok");
      }
      if(!url.pathname.startsWith("/api/")) {
        res.removeHeader("Cache-Control");
        return files(req,res,err=>{res.statusCode=err?.status||404;res.end();});
      }
      res.setHeader("Content-Type","application/json");
      const response=await api(req,res,url);
      res.end(JSON.stringify(response));
    } catch(err) {
      if(!err.status) console.error("Request failed",err.code||err.name);
      res.statusCode=err.status||500;
      res.end(JSON.stringify({error:err.status?err.message:"Server unavailable"}));
    }
  });
}
module.exports={createServer};
