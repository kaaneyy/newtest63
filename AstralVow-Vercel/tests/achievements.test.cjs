const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const fixture = require("../scripts/balance-fixture.cjs");
function book(saved) {
  const c=fixture(1,saved);
  c.setTimeout=()=>{};
  c.panel=(_,html)=>{ c.html=html; };
  for (const file of ["achievements","court"])
    c.run(readFileSync(join(__dirname,"../public/js",file+".js"),"utf8"));
  c.checkHonors();
  return c;
}

test("old records count silently and unlocks only change the honors list",()=>{
  const s=fixture().player;
  s.wins=12;
  const c=book(JSON.stringify(s));
  assert.ok(c.player.honors.win);
  assert.equal(c.run("honorQueue.length"),0);
  c.player.jobsCompleted=12;
  const {honors,...before}=JSON.parse(JSON.stringify(c.player));
  c.checkHonors();
  c.checkHonors();
  const {honors:earned,...after}=JSON.parse(JSON.stringify(c.player));
  assert.deepEqual(after,before);
  assert.ok(earned.jobs);
  assert.equal(c.run("honorQueue.length"),1);
  assert.ok(c.successor("trade").honors.jobs);
});
test("secret criteria stay hidden until earned, and unlocks persist",()=>{
  const c=book();
  c.openAchievements();
  assert.doesNotMatch(c.html,/Group Project|one fighter left/);
  assert.match(c.html,/2\/6/);
  const m={fighters:[{id:0,captain:true,hp:1},{id:1,hp:0},{id:0,side:true,captain:true,hp:0}]};
  c.battleHonors(m,false);
  assert.ok(!c.player.honors.solo);
  c.battleHonors(m,true);
  const loaded=book(JSON.stringify(c.player));
  loaded.openAchievements("Earned");
  assert.match(loaded.html,/Group Project/);
  assert.ok(loaded.player.honors.mirror);
  loaded.openAchievements("To do");
  assert.doesNotMatch(loaded.html,/Group Project/);
});
test("new finishes cannot spoil a pending reveal",()=>{
  const c=book();
  c.player.pendingPack={};
  c.player.finishes={0:4};
  c.checkHonors();
  assert.ok(!c.player.honors.gold);
  delete c.player.pendingPack;
  c.checkHonors();
  assert.ok(c.player.honors.gold);
});

test("expanded board tracks milestones and keeps new secrets out of progress views",()=>{
  const c=book();
  c.player.friends[0].value=80;
  c.player.friends[1].records=[3,3];
  c.player.league.rank[0]=5;
  c.checkHonors();
  c.openAchievements();
  assert.equal(c.run("honors.length"),36);
  assert.match(c.html,/1\/3/);
  assert.match(c.html,/2\/6/);
  assert.ok(c.player.honors.master);
  assert.doesNotMatch(c.html,/Seating Chart|Acting Captain/);
  c.player.pairs.ab=-9;
  c.checkHonors();
  assert.ok(c.player.honors.feud);
});

test("battle secrets check survival, difficulty, POW and level boundaries",()=>{
  const c=book();
  const fighters=[0,1,2,3,4,5].map(id=>({id,side:id>=3,captain:id%3===0,
    hp:2,max:100,level:5,healing:100,powUsed:id===0}));
  const m={fighters,difficulty:2};
  c.battleHonors(m,false);
  const earned=c.player.honors;
  assert.ok(!earned.intact && !earned.expert);
  c.battleHonors(m,true);
  assert.ok(earned.intact && earned.expert);
  assert.ok(!earned.clinic && !earned.upset && !earned.duel && !earned.closeCall);
  fighters[0].hp=0;
  fighters[1].hp=1;
  fighters[1].healing++;
  fighters[3].powUsed=true;
  fighters[3].level++;
  c.battleHonors(m,true);
  assert.ok(earned.resignation && earned.clinic && earned.upset && earned.duel && earned.closeCall);
});

test("queued achievements show the task and joke and chime only on display",()=>{
  const c=book(), notes=[], tones=[];
  c.document.addEventListener=()=>{};
  c.run(readFileSync(join(__dirname,"../public/js/earcons.js"),"utf8"));
  c.run("ac={}; s.sound=true");
  c.tone=(hz)=>tones.push(hz);
  c.document.getElementById=()=>null;
  c.document.createElement=()=>({setAttribute(){},style:{setProperty(){}}});
  c.document.body={append:note=>notes.push(note.innerHTML)};
  c.document.hidden=true;
  c.checkHonors({solo:true,mirror:true});
  c.announceHonor();
  assert.equal(tones.length,0);
  assert.equal(notes.length,0);
  c.document.hidden=false;
  c.announceHonor();
  assert.match(notes[0],/Group Project.*Win with one fighter left standing.*Everyone got the same grade/);
  const count=tones.length;
  assert.ok(count>0);
  c.player.sound=false;
  c.announceHonor();
  assert.match(notes[1],/I Can Explain.*Beat a team with the same captain/);
  assert.equal(tones.length,count);
});
