const test = require("node:test");
const assert = require("node:assert/strict");
const fixture = require("../scripts/balance-fixture.cjs");

test("consecutive Eclipse singles settle the due Epic and Ultra in one paid transaction", () => {
  const c = fixture();
  c.run("spinStrip = count => ({cards: [{tier: 2, count}], landing: 0})");
  const book = c.summonLedger();
  book.epic = 38;
  const before = c.player.gems;
  assert.deepEqual(Array.from(c.drawSummons(1), card => card.tier), [2]);
  c.drawSummons(1, false, true);
  const saved = JSON.stringify(c.player);
  const loaded = fixture(123, saved);
  const {pendingPack, gems, summons} = loaded.player;
  assert.equal(gems, before - 2 * c.run("drawPrice"));
  assert.deepEqual(Array.from(pendingPack.rewards, r => [r.tier, !!r.bonus]), [[2,false], [1,true]]);
  assert.deepEqual([summons.epic, summons.ultra, summons.history.length], [0, 1, 3]);
  assert.equal(loaded.drawSummons(1).length, 0);
  assert.equal(loaded.player.gems, gems);
});

test("a free single honors simultaneous legacy guarantees without a second charge", () => {
  const c = fixture();
  Object.assign(c.summonLedger(), {epic: 39, ultra: 199});
  c.run("spinStrip = count => ({cards: [{tier: 0, count}], landing: 0})");
  const gems = c.player.gems;
  const cards = c.drawSummons(1, true);
  assert.deepEqual(Array.from(cards, r => r.tier), [2, 1]);
  assert.ok(cards[1].bonus);
  assert.equal(c.drawSummons(1, true).length, 0);
  assert.equal(c.player.gems, gems);
});
