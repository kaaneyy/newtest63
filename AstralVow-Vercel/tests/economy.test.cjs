const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["data/characters", "data/vault", "league", "tournament"]
  .map((name) => readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"))
  .join("\n");
function fixture() {
  const game = vm.createContext({
    s: { gold: 0, gems: 0, shards: 0, lv: [1, 1], team: [0, 1], friends: [], motion: false },
    initial: {},
    sum: (xs) => xs.reduce((n, v) => n + v, 0),
    war: null,
    save() {},
    closePanel() {},
    uiCue() {},
    toast() {},
    $: () => ({ classList: { add() {}, remove() {} } }),
  });
  vm.runInContext(source, game);
  return game;
}

test("mode and difficulty set the purse, with flat losses and no reward for forfeits", () => {
  const c = fixture();
  for (const [mode, gold, gems, lossGold, lossGems] of [
    [{ league: true }, 600, 40, 240, 16],
    [{}, 800, 60, 280, 20],
    [{ war: true }, 400, 32, 120, 8],
  ]) {
    for (const [difficulty, weight] of [0.8, 1, 1.2].entries()) {
      const m = { ...mode, difficulty };
      assert.deepEqual(
        { ...c.fightReward(m, true, false) },
        {
          gold: Math.round(gold * weight),
          gems: Math.round(gems * weight),
        },
      );
      assert.deepEqual({ ...c.fightReward(m, false, false) }, { gold: lossGold, gems: lossGems });
      assert.deepEqual({ ...c.fightReward(m, false, true) }, { gold: 0, gems: 0 });
    }
  }
});

test("only deployed fighters count toward promotion and blocked wins cannot bank LP", () => {
  const c = fixture(), {league:l, lv} = c.s;
  lv[2] = 40;
  l.rank[2] = 5;
  for (let i = 0; i < 40; i++) c.rewardLeague(true, 1);
  assert.deepEqual([l.division, l.lp, c.s.shards], [4, 99, 2]);
  lv[0] = 3;
  c.rewardLeague(true, 1);
  assert.deepEqual([...c.leagueStanding().missing], [1]);
  lv[1] = 3;
  c.rewardLeague(true, 1);
  assert.deepEqual([l.division, l.lp, c.s.shards], [5, 31, 4]);
  lv[0] = lv[1] = 6;
  l.rank[0] = 1;
  for (let i = 0; i < 20; i++) c.rewardLeague(true, 1);
  assert.deepEqual([l.division, l.lp], [8, 99]);
  l.rank[1] = 1;
  const marks = l.marks;
  c.rewardLeague(true, 1);
  assert.deepEqual([l.division, l.marks - marks], [9, 7]);
});

test("losses and forfeits cost LP, preserve the division and never earn promotions", () => {
  const c = fixture(), l = c.s.league;
  for (let i = 0; i < 20; i++) c.rewardLeague(false, 1);
  assert.deepEqual([l.division, l.lp, l.qualified], [0, 0, true]);
  Object.assign(l, {division: 9, lp: 15});
  c.rewardLeague(false, 1, true);
  assert.deepEqual([l.lp, l.games, l.marks], [3, 20, 40]);
  c.rewardLeague(false, 1);
  assert.deepEqual([l.division, l.lp, l.marks], [9, 0, 42]);
});

test("fully trained teams reach Astral and earn each tier reward once", () => {
  const c = fixture(), l = c.s.league;
  c.s.lv.fill(40);
  l.rank.fill(5);
  for (let i = 0; i < 180; i++) c.rewardLeague(true, 1);
  assert.equal(c.leagueStanding().tier.name, "Astral");
  assert.equal(l.division, 31);
  assert.equal(c.s.shards, 20);
  const prior = l.marks;
  c.rewardLeague(false, 2);
  assert.equal(l.marks - prior, 2);
  c.rewardLeague(true, 2);
  assert.equal(l.marks - prior, 11);
  assert.equal(c.s.shards, 20);
});

test("the Crown pays placement and surviving bank once, including after reload", () => {
  for (const losses of [0, 2, 3]) {
    const c = fixture();
    c.war = {
      round: 7,
      difficulty: 1,
      vault: losses >= 3 ? 0 : (6 - losses) * 300,
      history: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, { win: i >= losses }])),
      clubs: Array.from({ length: 8 }, (_, i) => ({
        name: String(i),
        wins: i ? 0 : 6 - losses,
        margin: 0,
      })),
    };
    c.simulate = () => 1;
    c.clubPower = () => 0;
    c.paintWar = () => {};
    const finish = () => c.roundOver(true, false, { fighters: [] }, 80, 400, 32);
    finish();
    const expected = 3200 + (losses >= 3 ? 0 : (7 - losses) * 300);
    assert.equal(c.s.gold, expected);
    c.war = JSON.parse(JSON.stringify(c.s.war));
    finish();
    assert.deepEqual([c.s.gold, c.s.gems, c.s.shards, c.s.crowns], [expected, 320, 4, 1]);
  }
});
