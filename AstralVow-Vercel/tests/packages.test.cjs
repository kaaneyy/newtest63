const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const source = ["data/characters", "market"]
  .map((file) => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8"))
  .join("\n");

function fixture(saved) {
  const c = vm.createContext({
    btn() {
      return "";
    },
    s: saved
      ? JSON.parse(saved)
      : {
          gold: 50000,
          gems: 0,
          boost: 0,
          shards: 0,
          gifts: Array(12).fill(0),
          energy: [2, 5],
          league: { marks: 0 },
        },
    date: 123,
    summonDay: () => c.date,
    fmt: String,
    $: () => ({ scrollTop: 0, querySelector: () => ({ dataset: { recipient: "-1" } }) }),
    modal: "store",
    match: null,
    inWar: false,
    icon() {},
    toast() {},
    exchangeButton() {},
    uiCue() {},
    panel(title, html) {
      c.html = html;
    },
    render() {
      c.saved = JSON.stringify(c.s);
    },
  });
  vm.runInContext(source, c);
  return c;
}

test("each set pays its exact contents once, with a persistent starter and daily stock", () => {
  let c = fixture();
  const sets = vm.runInContext("storeSets", c);
  const start = c.s.gold;
  for (const pack of sets) {
    const gold = c.s.gold;
    c.buySet(pack.id, c.date);
    c.buySet(pack.id, c.date);
    assert.equal(c.s.gold, gold - c.setPrice(pack));
  }
  assert.equal(c.s.gold, start - 3040 - 3825 - 10800 - 6120 - 3443 - 3740);
  assert.deepEqual([c.s.shards, c.s.gems, c.s.boost], [22, 640, 1]);
  assert.deepEqual(c.s.gifts, [1, 1, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1]);
  c = fixture(c.saved);
  c.buySet("forge", 123);
  c.date++;
  c.buySet("forge", 123);
  c.buySet("dawn", 124);
  assert.equal(c.s.shards, 22);
  c.buySet("forge", 124);
  assert.equal(c.s.shards, 27);
  c.date--;
  c.buySet("forge", 123);
  assert.equal(c.s.shards, 27);
});
test("invalid purchases, insufficient funds and combat cannot spend gold or reset stock", () => {
  const c = fixture();
  c.s.gold = 3039;
  c.buySet("dawn", c.date);
  c.buySet("missing", c.date);
  c.buy("0");
  c.buy(-1);
  c.inWar = true;
  c.buySet("garden", c.date);
  c.buy(1);
  c.inWar = false;
  c.match = {};
  c.buy(0);
  c.buySet("forge", c.date);
  assert.equal(c.s.gold, 3039);
  assert.equal(c.s.shards, 0);
  assert.equal(c.s.firstLight, undefined);
});
test("Moon Nectar checks energy before charging and respects its two-per-day limit", () => {
  let c = fixture();
  c.buy(0);
  c.buy(0);
  c = fixture(c.saved);
  c.buy(0);
  assert.equal(c.s.gold, 47600);
  assert.deepEqual(c.s.energy, [4, 5]);
  c.date++;
  c.buy(0);
  c.buy(0);
  assert.equal(c.s.refill, 0);
  assert.equal(c.s.gold, 46400);
  assert.equal(c.s.storeStock.nectar, 1);
  assert.deepEqual([...c.s.energy], [5, 5]);
});
