// node scripts/simulate-summons.cjs [seed]
// 1,000 fresh saves × 100 paid summons. Bonus cards are counted separately.
const assert = require("node:assert/strict");
const fixture = require("./balance-fixture.cjs");
const seed = Number(process.argv[2] ?? 12345);
const game = fixture(seed);
const price = game.run("drawPrice");
const { epicLimit, ultraLimit } = game.run("({epicLimit, ultraLimit})");
const result = {seed, paid: 0, bonus: 0, common: 0, epic: 0, ultra: 0, recruits: 0,
  trailDust: 0, protected: 0, awakenings: 0, completeRosters: 0, crystals: 0};
const types = ["common", "epic", "ultra"];
const reset = game.run(`
  const snapshot = JSON.stringify(s);
  () => s = JSON.parse(snapshot)
`);
for (let i = 0; i < 1000; i++) {
  const s = reset();
  let epicGap = 0, ultraGap = 0, draws = 0, duplicates = 0;
  s.gems = 100 * price;
  for (const size of [1, 3, 5, 10, 50, 10, 10, 10, 1]) {
    const before = s.gems;
    const cards = game.drawSummons(size);
    assert.equal(before - s.gems, size * price);
    result.crystals += before - s.gems;
    const protectedBlocks = new Set();
    for (const [index, card] of cards.entries()) {
      epicGap = card.tier === 1 ? 0 : epicGap + 1;
      ultraGap = card.tier === 2 ? 0 : ultraGap + 1;
      assert.ok(epicGap < epicLimit && ultraGap < ultraLimit);
      result[types[card.tier]]++;
      result[card.bonus ? "bonus" : "paid"]++;
      if (card.awakened) result.awakenings++;
      if (card.fresh) result.recruits++;
      else duplicates++;
      draws++;
      assert.equal(card.trailDust || 0, draws % 12 === 0 ? 2 : 0);
      result.trailDust += card.trailDust || 0;
      if (card.protectedRecruit) {
        assert.ok(!card.bonus && card.fresh);
        const block = Math.floor(index / 10);
        assert.ok(block < Math.floor(size / 10) && !protectedBlocks.has(block));
        protectedBlocks.add(block);
        result.protected++;
      }
    }
  }
  assert.equal(s.summons.dust, duplicates + 2 * Math.floor(draws / 12));
  assert.equal(s.summons.trail, draws % 12);
  if (s.lv.every(Boolean)) result.completeRosters++;
}
assert.equal(result.paid, 100000);
assert.equal(result.common + result.epic + result.ultra, result.paid + result.bonus);
console.log(JSON.stringify(result, null, 2));
