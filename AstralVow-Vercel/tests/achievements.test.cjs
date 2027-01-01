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
