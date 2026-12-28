const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = ["core", "data/characters", "summon"]
  .map((file) => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8"))
  .join("\n");

function fixture(saved) {
  const c = vm.createContext({
    document: { querySelectorAll: () => [], getElementById: () => ({ querySelector() {} }) },
    setInterval() {},
    s: saved
      ? JSON.parse(saved)
      : { variants: Array(12).fill(0), gems: 100000, lv: Array(12).fill(1), shards: 0 },
    match: null,
    inWar: false,
    day: 86400000,
    now: () => 86400000,
    shuffle: (items) => items,
    save: () => {
      c.saved = JSON.stringify(c.s);
    },
    levelCost: () => 4,
    spendRunes(id, cost) {
      c.s.friends[id].runes -= cost;
    },
    advanceLevel: (id) => c.s.lv[id]++,
    vaultLevelNotice: () => "",
    panel() {},
    face() {},
    modal: "wish",
  });
  vm.runInContext(source + "\nMath.random=()=>0;this.units=heroes;", c);
  return c;
}

test("guarantees resolve in order across batches, free draws and reloads", () => {
  let c = fixture();
  c.s.friends = c.s.lv.map(() => ({}));
  const pulls = Array.from({ length: 3 }, () => c.drawSummons(10)).flat();
  pulls.push(...c.drawSummons(5), ...c.drawSummons(1, true));
  c = fixture(c.saved);
  const pack = c.drawSummons(5, false, 11);
  assert.equal(c.s.gems, 100000 - 35 * 160 - 2000);
  assert.ok(pack.every((x) => x.id === 11));
  pulls.push(...pack);
  for (let i = 0; i < 16; i++) pulls.push(...c.drawSummons(10));
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 1 ? [i + 1] : [])),
    [40, 80, 120, 160, 199],
  );
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 2 ? [i + 1] : [])),
    [200],
  );
  assert.equal(c.s.summons.history.length, 30);
  assert.equal(c.s.summons.epic, 2);
  assert.equal(c.s.summons.ultra, 1);
  for (const { spin, id, tier } of pulls)
    assert.deepEqual({ ...spin.cards[Math.round(spin.landing)] }, { id, tier });
});
test("only the drawn variant resets its counter, including duplicate pack cards", () => {
  const c = fixture(),
    book = c.summonLedger();
  book.epic = 39;
  book.ultra = 15;
  c.chooseWish(0);
  assert.equal(c.summonPool().length, 13);
  assert.equal(c.summonPool().filter((x) => x === 0).length, 2);
  c.chooseWish(10);
  assert.deepEqual([...c.summonRates()], [0, 100, 0]);
  c.s.variants[10] = 2;
  c.drawSummons(1, false, 10);
  assert.deepEqual([book.epic, book.ultra], [0, 16]);
  assert.equal(c.s.variants[10], 2);
  book.ultra = 199;
  c.drawSummons(3, false, 10);
  assert.deepEqual([book.epic, book.ultra], [3, 2]);
  c.chooseWish(10);
  assert.equal(book.wish, null);
  assert.deepEqual([...c.summonRates()], [70, 25, 5]);
});

test("rejected pulls cannot advance guarantees, spend balances or rewrite history", () => {
  const c = fixture();
  c.s.gems = 1599;
  c.drawSummons(5);
  const before = JSON.stringify(c.s);
  assert.equal(c.drawSummons(10).length, 0);
  assert.equal(c.drawSummons(10, true).length, 0);
  assert.equal(c.drawSummons(3, false, 1).length, 0);
  assert.equal(c.drawSummons(1, false, -1).length, 0);
  assert.equal(c.drawSummons(2, false, 1).length, 0);
  assert.equal(c.drawSummons(1, true, 1).length, 0);
  c.inWar = true;
  assert.equal(c.drawSummons(1).length, 0);
  assert.equal(JSON.stringify(c.s), before);
});
