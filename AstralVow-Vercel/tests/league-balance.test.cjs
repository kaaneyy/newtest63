const test = require("node:test");
const assert = require("node:assert/strict");
const fixture = require("../scripts/balance-fixture.cjs");

test("League rivals use tier training, independent of the player's collection", () => {
  const game = fixture();
  const s = game.player;
  const tiers = game.run("leagueTiers");
  const divisions = game.run("divisions");
  const hero = game.run("heroes[0]");
  const rival = () => game.run("stats(0, 40, false, true)");
  const duel = game.run("stats(0, 40, false, false)");
  const own = game.run("stats(0, 40, true, true)");
  for (const tier of tiers) {
    s.league.division = divisions.findIndex(d => d.tier === tier);
    const keepsakes = tier.name === "Astral" ? 2 : ["Master", "Grandmaster"].includes(tier.name) ? 1 : 0;
    const factor = 1 + 0.03 * keepsakes;
    assert.equal(rival().hp, Math.round(hero.hp * (1 + 40 * 0.065) * factor), tier.name);
    assert.equal(rival().atk, Math.round(hero.atk * (1 + 40 * 0.07) * factor * (1 + 0.06 * tier.mastery)), tier.name);
    assert.deepEqual(game.run("stats(0, 40, false, false)"), duel);
    assert.deepEqual(game.run("stats(0, 40, true, true)"), own);
  }
  const astral = rival();
  s.league.rank[0] = 5;
  s.friends[0].records = [3, 3];
  s.variants[0] = 3;
  s.reign = 5;
  assert.deepEqual(rival(), astral);
  assert.ok(game.run("stats(0, 40, true, true)").power > own.power);
});

test("the League preview and deployed rivals use the same bonuses exactly once", () => {
  const game = fixture();
  game.run(`
    inLeague = true;
    s.league.division = divisions.length - 1;
    s.lv[0] = s.lv[1] = 40;
    setLeagueRivals();
  `);
  assert.equal(game.rivalTrainingLabel(), "Mastery 5 · 2 keepsakes");
  assert.ok(game.power(true) > game.run("power(true, s.enemy, false)"));
  const expected = game.run(`
    s.enemy.map((id, j) => {
      const { hp, atk } = stats(id, s.levels[j], false);
      return [Math.round(hp * traitMultiplier(s.enemy, 2)), Math.round(atk * teamAttack(s.enemy))];
    })
  `);
  game.start();
  const deployed = game.run("match.fighters.filter(f => f.side).map(f => [f.hp, f.atk])");
  assert.deepEqual(deployed, expected);
});
