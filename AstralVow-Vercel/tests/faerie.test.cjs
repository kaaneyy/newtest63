const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const THREE = require("../public/vendor/three.min.js");
const read = name => readFileSync(join(__dirname,"../public/js",name+".js"),"utf8");

test("fairy lights freeze with combat, respect settings and bound volleys", () => {
  const s = {motion:true};
  const make = vm.runInNewContext(read("render/faerie")+"\nfaerieLights",{
    THREE,s,clamp:v=>Math.min(1,Math.max(0,v))
  });
  const scene = new THREE.Scene(), lights = make(scene);
  const [batch] = scene.children, geo = batch.geometry;
  const m = {visualTime:.5,actorSize:100};
  const u = {h:{color:"#db94ff"},dir:1,action:{special:true,kind:"melee"}};
  function draw() {
    lights.begin(m);
    lights.cast(m,{u,yaw:0},0,0,0,1,.1);
    lights.submit();
    return geo.attributes.centerSize.array.slice(0,geo.instanceCount*4);
  }
  const frozen = draw();
  assert.ok(frozen.length && frozen.every(Number.isFinite));
  assert.deepEqual(draw(),frozen);
  m.visualTime+=.05;
  assert.notDeepEqual(draw(),frozen);
  for(let i=0;i<500;i++) lights.flight({from:u,special:true},0,1,0,.3);
  lights.submit();
  assert.equal(geo.instanceCount,geo.attributes.centerSize.count);
  s.motion=false;
  assert.equal(draw().length,0);
  s.motion=true;
  s.lighting=false;
  assert.equal(draw().length,0);
  assert.equal(batch.visible,false);
});

test("bowstring follows release, contact follows flight, and steps follow feet", () => {
  const ctx = {
    s:{sound:true,speed:2},document:{hidden:false,addEventListener(){}},currentVoice:null,
    ac:{state:"running",currentTime:1},crowdReaction(){}
  };
  vm.runInNewContext(read("audio")+"\n"+read("battle/engine"),ctx);
  const events=[];
  for (const key of ["sample","tone","air","hitSound"])
    ctx[key]=first=>events.push(key==="sample"?first:key);
  const target = {hp:10,x:75,y:10};
  const a = {kind:"bolt",targets:[target],start:0,release:.39};
  const u = {id:9,x:25,y:10,action:a};
  const m = {t:0,in3D:true,shots:[],soundTimes:{},onRelease:(u,a)=>ctx.releaseFoley(m,u,a)};
  ctx.arenaAudio(m,{type:"start",from:u,to:target});
  assert.ok(events.includes("draw") && !events.includes("steel"));
  m.t=a.release;
  ctx.arenaRelease(m,u,a);
  assert.equal(m.shots.length,1);
  assert.ok(events.includes("steel") && !events.includes("hitSound"));
  ctx.arenaAudio(m,{type:"hit",from:u,to:target,amount:5});
  assert.ok(events.includes("hitSound"));
  events.length=0;
  ctx.releaseFoley(m,u,a);
  assert.equal(events.length,0);
  u.action=null;
  const d={walking:true,runPhase:.85,u};
  ctx.movementFoley(m,d);
  assert.equal(events.length,0);
  d.runPhase=1.02;
  ctx.movementFoley(m,d);
  assert.ok(events.includes("air"));
  events.length=0;
  ctx.ac.currentTime++;
  ctx.movementFoley(m,d);
  for (const flag of ["paused","in3D"]) {
    m[flag]=!m[flag];
    ctx.releaseFoley(m,u,a);
    m[flag]=!m[flag];
  }
  ctx.s.fxVolume=0;
  ctx.releaseFoley(m,u,a);
  assert.equal(events.length,0);
});
