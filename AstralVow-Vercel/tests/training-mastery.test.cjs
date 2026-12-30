const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["castle", "training-mastery"]
  .map((name) => readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"))
  .join("\n");

function setup(s = {
  lv: Array(12).fill(1),
  friends: Array.from({ length: 12 }, () => ({ value: 30, runes: 0, xp: 95 })),
}) {
  const ctx = vm.createContext({ s });
  vm.runInContext(source, ctx);
  return ctx;
}

test("old saves start unranked and earn marks only on their own fighter", () => {
  const c = setup();
  const { s } = c;
  assert.equal(c.trainingMastery(0).title, "Unranked");
  assert.equal(c.trainingMastery(0).progress, 0);
  c.finishTraining(0, { hits: 0 });
  assert.equal(s.friends[0].practiceMarks, 0);
  c.finishTraining(0, { hits: 2 });
  assert.equal(c.trainingMastery(0).progress, 40);
  assert.equal(c.trainingMastery(1).progress, 0);
  assert.equal(s.friends[0].value, 30);
  assert.equal(s.friends[0].xp, 95);
  assert.equal(s.friends[0].runes, 0);
  assert.equal(s.lv[0], 1);
  s.lv[1] = 0;
  c.finishTraining(1, { hits: 5 });
  assert.equal(c.trainingMastery(1).progress, 0);
});

test("each milestone pays once across reloads and stops at the final title", () => {
  let c = setup();
  for (let i = 0; i < 20; i++) {
    const { reward } = c.finishTraining(1, { hits: 5, perfect: 5, combo: 5, mode: "sync" });
    if (!i) assert.match(reward, /\+7 marks · Spark · \+1 bond/);
    c = setup(JSON.parse(JSON.stringify(c.s)));
  }
  assert.equal(c.s.friends[1].value, 40);
  assert.equal(c.trainingMastery(1).progress, 100);
  assert.equal(c.trainingMastery(1).title, "Forgeheart");
  assert.equal(c.finishTraining(1, { hits: 5 }).reward, "");
  assert.equal(c.s.friends[1].value, 40);
});

test("a full bond never suppresses title gains or promises extra bond", () => {
  const c = setup();
  c.s.friends[3].value = 100;
  const { reward } = c.finishTraining(3, { hits: 3, combo: 3, perfect: 3, mode: "focus" });
  assert.equal(reward, "+5 marks · Understudy");
  assert.equal(c.s.friends[3].value, 100);
});

test("all twelve fighters react distinctly to mode, accuracy and perfect sets", () => {
  const c = setup();
  const quotes = new Set();
  for (let i = 0; i < 12; i++) {
    for (const [hits, perfect, mode] of [[1,0,"sync"], [3,0,"sync"], [3,0,"focus"], [5,2,"sync"], [5,5,"focus"]]) {
      const { quote } = c.finishTraining(i, { hits, perfect, combo: hits, mode });
      assert.ok(quote);
      quotes.add(quote);
    }
  }
  assert.equal(quotes.size, 60);
});

test("bond milestones guarantee both keepsake conversations and cannot reward a replay", () => {
  const c = setup(), f = c.s.friends[0];
  f.records = [-1,-1];
  c.bond(0,9);
  assert.equal(f.memory,undefined);
  c.bond(0,1);
  assert.equal(f.memory,0);
  f.memory = null;
  f.records[0] = 3;
  c.bond(0,25);
  assert.equal(f.memory,1);
  c.bond(0,-20);
  assert.equal(f.peakBond,65);
  assert.equal(f.memory,1);
  f.memory = null;
  f.records[1] = 3;
  c.bond(0,50);
  assert.equal(f.memory,null);
});

test("paid lessons award personal title runes and late shared runes exactly once", () => {
  const c=setup(), s=c.s;
  s.shards=0; s.gold=100000;
  const training=readFileSync(join(__dirname,"../public/js/training.js"),"utf8");
  vm.runInContext(`
    const ids=[0], heroes=[{name:"Lyra"}];
    function advanceLevel(id){ s.lv[id]++; }
    function vaultLevelNotice(){return "";}
    function save(){}
  `+training,c);
  for (let target=2;target<=40;target++) {
    c.startLesson(0,1000);
    const end=c.lessonFor(0).end;
    s.ground=JSON.parse(JSON.stringify(s.ground));
    assert.equal(c.settleLessons(end).length,1);
    assert.equal(c.settleLessons(end).length,0);
  }
  assert.equal(s.friends[0].runes,4);
  assert.equal(s.friends[1].runes,0);
  assert.equal(s.shards,4);
});
