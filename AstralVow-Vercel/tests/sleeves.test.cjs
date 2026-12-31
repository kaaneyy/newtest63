const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(__dirname + "/../public/js/sleeves.js", "utf8");

function fixture(s = { gold: 7200 }) {
  const c = vm.createContext({
    s, match: null, inWar: false, modal: "", saves: 0,
    panel(title, body, key) { c.body = body; c.modal = key; },
    icon: name => name, coin: "coin", fmt: String, uiCue() {},
    save() { c.saves++; },
  });
  vm.runInContext(source, c);
  return c;
}

test("previews use the real back and never change an older save", () => {
  const c = fixture();
  assert.match(c.sleeveBack(54), /moon<b>55/);
  assert.match(c.sleeveLink(), /Moonveil/);
  for (const id of ["harbor", "phoenix", "eclipse"]) {
    c.openSleeves(id);
    assert.match(c.body, new RegExp('data-sleeve="' + id + '"'));
    assert.match(c.body, /Buy & equip/);
  }
  assert.deepEqual(c.s, {gold:7200});
  assert.equal(c.saves, 0);
});

test("purchases equip once, survive reload and can be switched for free", () => {
  const c = fixture();
  c.openSleeves("harbor");
  c.equipSleeve("harbor");
  c.equipSleeve("harbor");
  assert.equal(c.s.gold, 5400);
  assert.equal(c.saves, 1);
  const restored = fixture(JSON.parse(JSON.stringify(c.s)));
  assert.match(restored.sleeveBack(54), /data-sleeve="harbor".*<b>55/);
  restored.openSleeves();
  restored.equipSleeve("moonveil");
  assert.match(restored.sleeveBack(1), /moon<b>2/);
  restored.equipSleeve("harbor");
  assert.equal(restored.s.gold, 5400);
  assert.equal(restored.s.sleeves.active, "harbor");
});

test("invalid purchases, insufficient funds and unavailable actions never charge", () => {
  const c = fixture({ gold: 4199 });
  c.equipSleeve("harbor");
  c.openSleeves("phoenix");
  assert.match(c.body, /1 more gold needed/);
  c.equipSleeve("phoenix");
  c.equipSleeve("forged");
  c.inWar = true;
  c.equipSleeve("harbor");
  c.inWar = false;
  c.match = {};
  c.equipSleeve("harbor");
  assert.equal(c.saves, 0);
  assert.equal(c.s.gold, 4199);
});
