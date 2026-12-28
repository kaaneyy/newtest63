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

test("League uses pre-match division for marks and stops increasing after Astral", () => {
  const c = fixture();
  const l = c.s.league;
  // Keep the roster full to test the three-mark promotion bonus.
  c.s.lv = Array(12).fill(1);
  for (let division = 0; division < 5; division++) {
    for (let n = 0; n < 3; n++) {
      const prior = l.marks;
      c.rewardLeague(true, 1);
      const bonus = division < 4 && n === 2 ? 3 : 0;
      assert.equal(l.marks - prior, 4 + division + bonus);
    }
  }
  const prior = l.marks;
  c.rewardLeague(false, 2);
  assert.equal(l.marks - prior, 2);
  c.rewardLeague(true, 2);
  assert.equal(l.marks - prior, 11);
  assert.equal(c.s.shards, 8);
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
