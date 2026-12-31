// node scripts/simulate-league.cjs [seed] [rounds per tier] [--trios]
// Compare the same two fighters at their starting and Ultra rarities.
// Both sides use the arena's offscreen Tactical AI, without relics or wand.
const assert = require("node:assert/strict");
const fixture = require("./balance-fixture.cjs");
const args = process.argv.slice(2).filter(value => value !== "--trios");
const seed = Number(args[0] ?? 12345);
const trials = Number(args[1] ?? 30);
const game = fixture(seed);
const s = game.player;
const tiers = game.run("leagueTiers");
const divisions = game.run("divisions");
const battle = `
  inLeague = true;
  () => {
    setLeagueRivals();
    start();
    if (!match) throw Error("Battle blocked");
    match.sim = true;
    initArena(match);
    while (!match.result) arenaStep(match, arenaTick);
    const win = match.result === "win";
    match = null;
    return win;
  }
`;
const trial = game.run(battle);

function wait(ms) {
  game.clock += ms;
  game.recoverEnergy(game.clock);
}
function compare(tier, rare) {
  const index = divisions.findIndex(d => d.tier === tier);
  s.league.division = index;
  for (const id of s.team) {
    s.lv[id] = tier.level;
    s.league.rank[id] = tier.mastery;
    s.variants[id] = rare ? 2 : game.run("baseTier")(id);
    s.energy[id] = game.staminaCap(id);
    s.recovery[id] = 0;
  }
  let wins = 0;
  for (let i = 0; i < trials; i++) {
    wait(1200000);
    s.league.games = i;
    game.seed = (seed + Math.imul(i, 2654435761)) >>> 0;
    if (trial()) wins++;
  }
  return wins;
}

console.log({seed, trials, fighters: s.team.map(id => game.run("heroes")[id].name)});
console.table(tiers.map(tier => ({
  tier: tier.name, level: tier.level, mastery: tier.mastery, rivalKeepsakes: tier.keepsakes,
  starterWins: compare(tier, false), ultraWins: compare(tier, true),
})));

// At Astral, compare all third recruits before and after earning both keepsakes.
if (process.argv.includes("--trios")) {
  const starters = [...s.team];
  const recruits = game.run("heroes").filter(hero => !starters.includes(hero.id));
  console.table(recruits.map(({ id, name }) => {
    game.unlockFighter(id);
    s.team = [...starters, id];
    function winsWithKeepsakes(earned) {
      for (const fighter of s.team) s.friends[fighter].records.fill(earned ? 3 : 0);
      return compare(tiers.at(-1), false);
    }
    return { third: name, baseWins: winsWithKeepsakes(false), keepsakeWins: winsWithKeepsakes(true) };
  }));
}

// Independently run a fresh save. Pay tuition with starting gold and fight rewards,
// purchase mastery with marks and advance the simulated clock for lessons/rest.
const path = fixture(seed);
const player = path.player;
const play = path.run(battle);
const league = player.league;
const entry = path.clock;
let tuition = 0;
function advance(ms) {
  path.clock += ms;
  path.recoverEnergy(path.clock);
  path.settleLessons(path.clock);
}
while (league.division < divisions.length - 1 && league.games < 1000) {
  for (const id of player.team) {
    if (league.rank[id] < 5) path.trainAbility(id);
    const cost = path.tuition(id);
    if (path.enroll(id)) {
      tuition += cost;
      advance(path.lessonFor(id).end - path.clock);
    }
  }
  if (!player.mainEnergy || player.team.some(id => !player.energy[id])) advance(1200000);
  const won = play();
  player.gold += path.fightReward({league:true, difficulty:player.difficulty}, won, false).gold;
  path.rewardLeague(won, player.difficulty);
}
console.log({tier: path.leagueStanding().tier.name, games:league.games, wins:league.wins,
  tuition, gold:player.gold, elapsedHours:Math.round((path.clock-entry)/3600000),
  levels:player.team.map(id=>player.lv[id]), mastery:player.team.map(id=>league.rank[id])});
assert.equal(league.division, divisions.length - 1);
assert.deepEqual([...player.team], [0,1]);
assert.ok(!player.summons?.history?.length);
