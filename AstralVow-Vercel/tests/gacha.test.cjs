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
    modal: "summon",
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
  const pack = c.drawSummons(5);
  assert.equal(c.s.gems, 100000 - 40 * 160);
  pulls.push(...pack);
  for (let i = 0; i < 3; i++) pulls.push(...c.drawSummons(50));
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 1 ? [i + 1] : [])),
    [40, 80, 120, 160, 199],
  );
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 2 ? [i + 1] : [])),
    [200],
  );
  assert.equal(c.s.summons.history.length, 55);
  assert.equal(c.s.summons.epic, 10);
  assert.equal(c.s.summons.ultra, 9);
});
test("only the drawn variant resets its counter, including duplicate pack cards", () => {
  const c = fixture(),
    book = c.summonLedger();
  book.epic = 39;
  book.ultra = 15;
  assert.deepEqual([...c.summonRates()], [0, 100, 0]);
  c.s.variants[0] = 2;
  c.drawSummons(1);
  assert.deepEqual([book.epic, book.ultra], [0, 16]);
  assert.equal(c.s.variants[0], 2);
  book.ultra = 199;
  c.drawSummons(3);
  assert.deepEqual([book.epic, book.ultra], [3, 2]);
  assert.deepEqual([...c.summonRates()], [75, 22, 3]);
});

test("rejected pulls cannot advance guarantees, spend balances or rewrite history", () => {
  const c = fixture();
  c.s.gems = 1599;
  c.drawSummons(5);
  const before = JSON.stringify(c.s);
  assert.equal(c.drawSummons(10).length, 0);
  assert.equal(c.drawSummons(10, true).length, 0);
  for (const n of [0, 2, 4, 6, 20, 49, 51, "1", 1.5]) assert.equal(c.drawSummons(n).length, 0);
  assert.equal(c.drawSummons(3, true).length, 0);
  assert.equal(c.drawSummons(50).length, 0);
  c.inWar = true;
  assert.equal(c.drawSummons(1).length, 0);
  assert.equal(JSON.stringify(c.s), before);
});

test("all five pack sizes respect base rarities and ignore a saved wish", () => {
  const c = fixture();
  c.s.summons = { epic: 0, ultra: 0, history: [], wish: 11 };
  vm.runInContext("let seed=82; Math.random=()=>((seed=seed*16807%2147483647)/2147483647)", c);
  for (const n of [1, 3, 5, 10, 50]) {
    const before = c.s.gems;
    const cards = c.drawSummons(n);
    assert.equal(cards.length, n === 50 ? 55 : n === 10 ? 11 : n);
    assert.equal(cards.filter((card) => card.bonus).length, cards.length - n);
    assert.equal(c.s.gems, before - n * 160);
    if (n > 1) assert.ok(new Set(cards.map((x) => x.id)).size > 1);
    assert.ok(cards.every(({ id, tier }) => tier >= c.units[id].stars - 3));
  }
  assert.ok(!("wish" in c.s.summons));
});

test("pack odds and guaranteed Ultra Rare in every size survive reload without repurchase", () => {
  const c = fixture();
  const distribution = [0, 0, 0];
  for (let i = 0; i < 100; i++)
    distribution[c.weightedTier(vm.runInContext("packTypes.map(p => p.rate)", c), (i + .5) / 100)]++;
  assert.deepEqual(distribution, [79, 20, 1]);
  for (const count of [1, 3, 5, 10, 50]) {
    const f = fixture();
    vm.runInContext("spinStrip=count=>({cards:[{count,tier:2}],landing:0})", f);
    f.drawSummons(count, false, true);
    const restored = fixture(f.saved);
    const { rewards } = restored.s.pendingPack;
    assert.equal(rewards.length, count + Math.floor(count / 10));
    assert.equal(rewards.filter(card => card.tier === 2).length, 1);
    assert.equal(restored.drawSummons(1).length, 0);
    assert.equal(restored.s.gems, 100000 - count * 160);
  }
});

test("only the final flip announces the rarest card in draw order", () => {
  const c = fixture();
  const calls = [];
  const button = {
    classList: { add() {} }, removeAttribute() {}, insertAdjacentHTML() {},
    isConnected: true,
  };
  c.document.getElementById = () => button;
  c.modal = "packCards";
  c.uiCue = () => {};
  c.playVoice = (...args) => calls.push(args);
  c.setTimeout = fn => fn();
  c.s.pendingPack = { torn: true, opened: [], rewards: [
    { id: 1, tier: 2 }, { id: 2, tier: 0 }, { id: 8, tier: 2 },
  ] };
  for (const i of [2, 2, 0]) c.turnCard(button, i);
  assert.deepEqual(calls, []);
  assert.deepEqual(JSON.parse(c.saved).pendingPack.opened, [2, 0]);
  c.turnCard(button, 1);
  c.turnCard(button, 1);
  assert.deepEqual(calls, [[1, "summon"]]);
  assert.equal(JSON.parse(c.saved).pendingPack, undefined);
});
