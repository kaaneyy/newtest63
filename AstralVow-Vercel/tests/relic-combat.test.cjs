const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["data/characters.js", "battle/engine.js"]
  .map((path) => readFileSync(join(__dirname, "../public/js", path), "utf8"))
  .join("\n");
const relics = [
  [8, 12, 18],
  [5, 8, 12],
  [5, 8, 12],
  [10, 16, 24],
  [8, 12, 18],
  [25, 40, 60],
].map((rates) => ({ rates }));
const { heroes, initArena, arenaDamage, arenaContact, arenaPlan } = vm.runInNewContext(
  source + "\n;({heroes, initArena, arenaDamage, arenaContact, arenaPlan})",
  { relics, relicLevel: (id, item) => (id === 1 && relics[item].active ? 3 : 0) },
);
function setup(items, mode = { league: true }) {
  relics.forEach((item, i) => (item.active = items.includes(i)));
  const fighters = [false, true].map((side) => ({
    id: 1, h: heroes[1], hp: 1000, max: 1000, atk: 100, side,
  }));
  const m = initArena({ ...mode, fighters, random: () => 0.5 });
  return [m, ...fighters];
}

test("opening barrier belongs only to the player's League and Tournament fighters", () => {
  for (const mode of [{ league: true }, { war: true }, {}, { war: true, sim: true }]) {
    const [, player, rival] = setup([0], mode);
    assert.equal(player.shield, mode.league || (mode.war && !mode.sim) ? 180 : 0);
    assert.equal(rival.shield, 0);
  }
});

test("drain uses HP actually lost and execute requires strictly below 35%", () => {
  const [m, player, rival] = setup([1, 3]);
  player.hp = 500;
  rival.hp = 350;
  rival.shield = 50;
  assert.equal(arenaDamage(m, player, rival, 100, {}), 50);
  assert.equal(player.hp, 506);
  assert.equal(arenaDamage(m, player, rival, 100, {}), 124);
  assert.equal(arenaDamage(m, player, rival, 1000, {}), 176);
  assert.equal(player.hp, 542);
});

test("rescue heals once below 30% and cannot undo lethal damage", () => {
  const [m, player, rival] = setup([4]);
  const hit = (amount) => arenaDamage(m, rival, player, amount, {});
  hit(700);
  assert.equal(player.hp, 300);
  hit(1);
  assert.equal(player.hp, 479);
  hit(200);
  assert.equal(player.hp, 279);
  const [other, ally, foe] = setup([4]);
  arenaDamage(other, foe, ally, 1000, {});
  assert.equal(ally.hp, 0);
});

test("haste and every fourth hit bonus apply only to basics", () => {
  const [m, player, rival] = setup([2, 5]);
  player.mark = rival;
  player.x = rival.x;
  player.y = rival.y;
  arenaPlan(m, player, [player], [rival]);
  assert.equal(player.next, player.period * 0.88);
  const hit = () => arenaContact(m, player, rival, player.action);
  hit();
  player.charge = 1;
  arenaPlan(m, player, [player], [rival]);
  assert.equal(player.next, player.period + 0.22);
  hit();
  arenaPlan(m, player, [player], [rival]);
  const before = rival.hp;
  hit();
  hit();
  assert.equal(before - rival.hp, 126);
  hit();
  assert.equal(before - rival.hp, 249);
});
