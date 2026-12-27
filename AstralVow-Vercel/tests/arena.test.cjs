const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["data/characters.js", "battle/engine.js"]
  .map((path) => readFileSync(join(__dirname, "../public/js", path), "utf8"))
  .join("\n");
const { heroes, initArena, arenaStep, arenaWand, arenaOrder } = vm.runInNewContext(
  source + "\n;({heroes, initArena, arenaStep, arenaWand, arenaOrder})",
);
function arena(a, b, seed = 15) {
  const fighters = [a, b].flatMap((team, i) =>
    team.map((id) => ({
      id,
      h: heroes[id],
      hp: heroes[id].hp,
      max: heroes[id].hp,
      atk: heroes[id].atk,
      side: !!i,
    })),
  );
  fighters.forEach((f, k) => (f.k = k));
  const events = [];
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return initArena({ fighters, events, random, emit: (event) => events.push(event) });
}
function simulate(m, steps = 1201) {
  let concurrent = 0;
  for (let i = 0; i < steps && !m.result; i++) {
    arenaStep(m, 1 / 30);
    concurrent = Math.max(concurrent, m.fighters.filter((u) => u.action).length);
    for (const u of m.fighters) {
      assert.ok(u.x >= 8 && u.x <= 92 && u.y >= 9 && u.y <= 51);
      assert.ok(u.hp >= 0 && u.hp <= u.max && u.shield >= 0);
    }
  }
  return concurrent;
}
test("both squads act together, with melee, shots, support and rival tactics", () => {
  const m = arena([0, 1, 2, 5, 6], [3, 4, 5, 7, 8]);
  m.fighters[1].hp = Math.round(m.fighters[1].max * 0.6);
  assert.ok(simulate(m) >= 5);
  for (const kind of ["heal", "melee", "bolt", "shield"])
    assert.ok(
      m.events.some((e) => e.type === "start" && e.kind === kind),
      kind,
    );
  assert.ok(m.events.some((e) => e.type === "order" && e.side));
  assert.ok(m.events.some((e) => e.type === "heal" && e.from?.id === 2 && e.to.id === 1));
  assert.ok(m.events.some((e) => e.type === "freeze"));
  assert.ok(m.fighters.every((f) => f.damage + f.healing > 0));
});
test("simultaneous lethal strikes both connect on the same tick", () => {
  const m = arena([1], [1]);
  for (const f of m.fighters) {
    const target = m.fighters[1 - f.k];
    f.hp = 1;
    f.action = { kind: "melee", targets: [target], target, release: 0, end: 0.5 };
  }
  arenaStep(m, 1 / 30);
  assert.equal(m.events.filter((e) => e.type === "ko").length, 2);
  assert.equal(m.result, "loss");
});
test("orders are instant, side-specific and recharge independently", () => {
  const m = arena([1, 7], [0, 2]);
  arenaOrder(m, 1);
  const shield = m.fighters[0].shield;
  assert.ok(shield > 0 && m.fighters[1].shield > 0 && !m.fighters[2].shield);
  assert.equal(arenaOrder(m, 1), "");
  assert.equal(m.fighters[0].shield, shield);
  m.fighters[1].hp = 1;
  arenaOrder(m, 2);
  assert.ok(m.fighters[1].hp > 1);
  arenaOrder(m, 3, true);
  assert.equal(m.tactics[1].focusUntil, 4);
  assert.equal(m.tactics[0].focusUntil, 0);
});
test("wand can interrupt enemies or end an arena immediately", () => {
  const m = arena([0], [3, 4]);
  arenaWand(m, "Time Rift", true);
  simulate(m, 45);
  assert.ok(m.fighters.filter((f) => f.side).every((f) => !f.action && f.frozenUntil > m.t));
  for (const f of m.fighters) if (f.side) f.hp = 1;
  arenaWand(m, "Starfall", false);
  assert.equal(m.result, "win");
});
test("1v1 through 5v5 and uneven simulated War squads all resolve by 40s", () => {
  for (let seed = 1; seed <= 45; seed++) {
    const m = arena(
      Array.from({ length: (seed % 5) + 1 }, (_, j) => (seed + j) % 9),
      Array.from({ length: 1 + (Math.floor(seed / 5) % 5) }, (_, j) => (seed * 2 + j) % 9),
      seed,
    );
    m.war = m.sim = true;
    m.tactics[0].next = 1.5;
    simulate(m);
    assert.ok(m.t <= 40 && ["win", "loss"].includes(m.result));
  }
});

test("wins unlock War slots early and every club can catch up by the final", () => {
  const tournament = readFileSync(join(__dirname, "../public/js/tournament.js"), "utf8");
  const slots = vm.runInNewContext(
    tournament + "\n;let war; (round,wins)=>{war={round};return capacity({wins})}",
  );
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map((r) => slots(r, 0)),
    [2, 2, 3, 3, 4, 4, 5],
  );
  assert.deepEqual(
    [1, 2, 3, 4].map((w) => slots(w + 1, w)),
    [3, 4, 4, 5],
  );
});
