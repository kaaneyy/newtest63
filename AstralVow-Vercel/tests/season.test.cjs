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
  "training",
  "navigation",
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
test("each fighter has a distinct drill and independent permanent training progress", () => {
  const c = fixture(),
    s = c.profile;
  assert.equal(c.awardPractice(8), 0);
  const rules = vm.runInContext("drills", c);
  assert.equal(new Set(rules.map((r) => r[0])).size, s.lv.length);
  s.lv.fill(11);
  for (let id = 0; id < s.lv.length; id++) {
    assert.equal(s.lv[id], 11);
    for (let j = 0; j < 5; j++) {
      const { choices, target } = c.trainingWave(id);
      const values = choices.map((x) => x.value);
      assert.equal(new Set(values).size, 3);
      assert.equal(choices[target].value, (rules[id][3] ? Math.max : Math.min)(...values));
      assert.equal(c.awardPractice(id), 20);
    }
    assert.equal(s.lv[id], 12);
    assert.equal(s.friends[id].xp, 0);
    assert.equal(c.awardPractice(id), 5);
    assert.equal(s.friends[id].xp, 5);
    s.friends[id].trained -= 86400000;
    assert.equal(c.awardPractice(id), 20);
    assert.equal(s.energy[id], 5);
  }
  s.lv[0] = 39;
  s.friends[0].xp = 90;
  c.awardPractice(0);
  assert.equal(s.lv[0], 40);
  assert.equal(c.awardPractice(0), 0);
  assert.equal(s.friends[0].xp, 0);
});
test("old high-tier offers give a single event level and ignore permanent stats", () => {
  const c = fixture(),
    s = c.profile;
  vm.runInContext(
    "war={clubs:[{tiers:{},board:[],wins:0},{tiers:{0:1},board:[0]}],round:7,difficulty:1,paid:[],drops:[]};this.home=war.clubs[0];this.away=war.clubs[1]",
    c,
  );
  s.lv[0] = 40;
  s.league.rank[0] = 5;
  s.friends[0].records = [3, 3];
  const team = c.home;
  team.money = 60;
  team.shop = Array.from({ length: 6 }, () => ({ id: 0, tier: 5, cost: 6 }));
  for (let j = 0; j < 5; j++) {
    assert.ok(c.buyCard(team, j));
    const u = c.unitStats(team, 0);
    assert.equal(u.level, j + 1);
    if (!j) assert.deepEqual(u, c.unitStats(c.away, 0));
    assert.equal(u.shield > 0, j >= 2);
  }
  assert.equal(c.buyCard(team, 5), false);
  assert.equal(team.money, 30);
  assert.equal(s.lv[0], 40);
  assert.ok(c.offers(team).every((o) => o.id !== 0 && o.tier === 1));
});
test("a benched fighter requests a place, Auto honors the swap and deployment clears the promise", () => {
  const c = fixture(),
    s = c.profile;
  s.lv[3] = 11;
  for (let i = 0; i < 6; i++) c.recordParticipation([0, 1, 2]);
  assert.equal(s.request, 3);
  vm.runInContext("closePanel=toast=()=>{}", c);
  c.replyRequest(3, true, 0);
  c.planTrio();
  assert.deepEqual([...s.team], [3, 1, 2]);
  assert.equal(s.request, undefined);
  assert.equal(s.promised, 3);
  c.recordParticipation(s.team);
  assert.equal(s.promised, undefined);
  assert.equal(s.friends[3].absent, 0);
});
test("Quick Duel ignores Auto without disabling the saved preference", () => {
  const c = fixture();
  c.profile.auto = true;
  c.auto();
  assert.equal(c.autoEnabled(), false);
  assert.equal(c.profile.auto, true);
  vm.runInContext("inLeague=true", c);
  assert.equal(c.autoEnabled(), true);
  vm.runInContext("inLeague=false;inWar=true", c);
  assert.equal(c.autoEnabled(), true);
});
