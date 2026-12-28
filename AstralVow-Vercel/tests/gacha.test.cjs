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
    s: saved ? JSON.parse(saved) : { gems: 32000, lv: Array(12).fill(1), shards: 0 },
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
  c.drawSummons(5);
  c.drawSummons(1, true);
  c = fixture(c.saved);
  assert.equal(c.s.summons.epic, 6);
  const result = c.drawSummons(10);
  assert.deepEqual(
    Array.from(result, (x) => c.units[x.id].stars),
    [3, 4, 3, 3, 3, 3, 3, 3, 3, 4],
  );
  c.drawSummons(10);
  const last = c.drawSummons(5);
  assert.equal(c.units[last[3].id].stars, 5);
  assert.equal(c.s.summons.history.length, 30);
  assert.equal(c.s.summons.ultra, 1);
  assert.equal(c.s.summons.epic, 1);
  assert.equal(c.s.gems, 32000 - 30 * 160);
  for (const { spin, id } of [...result, ...last])
    assert.equal(spin.cards[Math.round(spin.landing)], id);
});

test("Ultra overrides Epic pity and resets both, switching wish preserves counters", () => {
  const c = fixture();
  const book = c.summonLedger();
  book.epic = 7;
  assert.deepEqual(Array.from(c.summonRates()), [0, 95, 5]);
  c.chooseWish(0);
  assert.deepEqual(Array.from(c.summonPool(4)), [0, 1, 3, 5, 9, 0]);
  assert.equal(c.summonPool(3).length, 4);
  c.chooseWish(10);
  assert.equal(book.epic, 7);
  assert.equal(c.summonPool(4).length, 5);
  assert.deepEqual(Array.from(c.summonPool(5)), [6, 8, 10, 10]);
  book.ultra = 29;
  assert.deepEqual(Array.from(c.summonRates()), [0, 0, 100]);
  c.drawSummons(1);
  assert.equal(book.epic + book.ultra, 0);
  assert.equal(book.wish, 10);
  c.chooseWish(10);
  assert.equal(book.wish, null);
  assert.deepEqual(Array.from(c.summonRates()), [70, 25, 5]);
});

test("rejected pulls cannot advance guarantees, spend balances or rewrite history", () => {
  const c = fixture();
  c.s.gems = 1599;
  c.drawSummons(5);
  const before = JSON.stringify(c.s);
  assert.equal(c.drawSummons(10).length, 0);
  assert.equal(c.drawSummons(10, true).length, 0);
  c.inWar = true;
  assert.equal(c.drawSummons(1).length, 0);
  assert.equal(JSON.stringify(c.s), before);
});
