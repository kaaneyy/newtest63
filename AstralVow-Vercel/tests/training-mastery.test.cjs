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
