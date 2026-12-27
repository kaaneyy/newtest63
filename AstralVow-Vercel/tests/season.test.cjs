const test = require("node:test"),
  assert = require("node:assert/strict");
const { readFileSync } = require("node:fs"),
  { join } = require("node:path"),
  vm = require("node:vm");
const source = [
  "core",
  "data/characters",
  "data/stories",
  "state",
  "battle/engine",
  "castle",
  "tournament",
  "league",
]
  .map((name) => readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"))
  .join("\n");
function fixture(old = false) {
  const c = vm.createContext({
    document: { querySelectorAll: () => [] },
    localStorage: {
      getItem: () => (old ? JSON.stringify({ wins: 5, lv: [12, 14, 11], friends: [] }) : null),
    },
    setInterval() {},
    chime() {},
  });
  vm.runInContext(source + "\nsave=leagueHub=render=()=>{};this.profile=s;this.units=heroes;", c);
  return c;
}
test("League placements and permanent mastery, with access retained for veterans", () => {
  const c = fixture(),
    s = c.profile;
  assert.equal(s.league.qualified, false);
  c.rewardLeague(false, 1);
  c.rewardLeague(true, 1);
  assert.equal(s.lv[3], 11);
  assert.equal(s.league.qualified, false);
  c.rewardLeague(false, 1);
  assert.equal(s.league.qualified, true);
  assert.equal(s.league.marks, 8);
  const attack = vm.runInContext("stats(1).atk", c);
  c.trainAbility(1);
  assert.ok(vm.runInContext("stats(1).atk", c) > attack);
  assert.equal(s.league.marks, 5);
  c.trainAbility(1);
  c.trainAbility(1);
  assert.equal(s.league.rank[1], 2);
  assert.equal(s.league.marks, 0);
  assert.equal(fixture(true).profile.league.qualified, true);
});
test("bench streaks change actual stats, deployment recovers and inspires", () => {
  const c = fixture();
  const base = vm.runInContext("stats(0)", c);
  for (let i = 0; i < 3; i++) c.recordParticipation([1, 2]);
  assert.equal(c.mood(0).name, "Sad");
  assert.ok(vm.runInContext("stats(0).atk", c) < base.atk);
  c.recordParticipation([1, 2]);
  c.recordParticipation([1, 2]);
  assert.equal(c.mood(0).name, "Angry");
  assert.ok(vm.runInContext("stats(0).hp", c) < base.hp);
  c.recordParticipation([0, 1, 2]);
  c.recordParticipation([0, 1, 2]);
  assert.equal(c.mood(0).name, "Inspired");
  assert.ok(vm.runInContext("stats(0).atk", c) > base.atk);
});
test("Auto finishes an affordable pair and keeps its captain", () => {
  const c = fixture();
  const me = {
    leader: 0,
    wins: 2,
    tiers: { 0: 1 },
    board: [0],
    money: 5,
    shop: [
      { id: 1, cost: 2, tier: 1 },
      { id: 2, cost: 3, tier: 2 },
      { id: 4, cost: 5, tier: 2 },
    ],
  };
  c.club = me;
  vm.runInContext("war={round:3,clubs:[club],paid:[],drops:[]}", c);
  assert.ok(c.optimize(me) >= 0);
  assert.ok(c.optimize(me) >= 0);
  assert.equal(c.optimize(me), -1);
  assert.equal(me.money, 0);
  assert.deepEqual([...me.board].sort(), [0, 1, 2]);
});
test("both dialogue options grant a keepsake only once", () => {
  for (const x of [1, 3]) {
    const c = fixture(),
      s = c.profile;
    vm.runInContext("identity=()=>'';this.panel=()=>{}", c);
    c.offerMemory(0);
    c.replyTo(0, 0, x);
    const current = s.shards;
    c.replyTo(0, 0, x);
    assert.equal(current, 3);
    assert.equal(s.shards, 3);
    assert.equal(s.friends[0].records[0], 3);
  }
});
