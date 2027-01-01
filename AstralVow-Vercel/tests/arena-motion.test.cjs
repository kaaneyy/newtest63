const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const scripts = ["data/characters", "battle/engine", "render/scene", "render/arena3d", "render/cinematics"]
  .map(file => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8")).join("\n");
const { heroes, initArena, arenaStep, arenaTick, battleCamera, battlePoint, battleGround, actorsForFrame } = vm.runInNewContext(
  scripts + "\n({heroes, initArena, arenaStep, arenaTick, battleCamera, battlePoint, battleGround, actorsForFrame})", { s: { motion: true } },
);

function crowd(phone) {
  let seed = phone ? 8 : 7;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const fighters = [0, 1, 3, 4, 7, 2, 5, 6, 8, 9].map((id, k) => ({
    id, k, side: k >= 5, h: heroes[id], hp: heroes[id].hp, max: heroes[id].hp, atk: heroes[id].atk,
  }));
  return initArena({
    fighters, random, actors: new Map(), acc: 0, visualTime: 0,
    w: phone ? 375 : 1200, h: phone ? 700 : 650, actorSize: phone ? 58 : 126,
    floorGeometry: phone
      ? { x: 41, minX: 33, maxX: 342, top: 235, bottom: 535 }
      : { x: 255, minX: 167, maxX: 1033, top: 210, bottom: 531 },
  });
}

for (const phone of [true, false]) {
  test("crowded attacks keep grounded fighters continuous on " + (phone ? "phones" : "desktop"), () => {
    const m = crowd(phone);
    const previous = new Map();
    let jumped = false;
    for (let i = 0; i < 540 && !m.result; i++) {
      m.visualTime = m.t;
      for (const d of actorsForFrame(m, i ? arenaTick : null)) {
        const last = previous.get(d.u);
        if (last && d.u.hp) {
          const distance = Math.hypot(d.px - last.x, d.py - last.y) / d.z;
          if (d.u.jump) jumped ||= distance > 0.1;
          else assert.ok(distance < 0.081, "grounded jump at tick " + i);
        }
        previous.set(d.u, {x: d.px, y: d.py});
      }
      arenaStep(m, arenaTick);
    }
    assert.ok(jumped);
    assert.ok(m.count > 10);
  });
}

test("melee swings ignore recoil and animated screen coordinates", () => {
  const m = crowd(false);
  const [u, target] = [m.fighters[0], m.fighters[5]];
  u.action = { kind: "melee", target, start: 0, release: 1, end: 2 };
  actorsForFrame(m, null);
  const d = m.actors.get(u.k);
  m.visualTime = 0.7;
  target.screen = [d.x + 500, d.y];
  actorsForFrame(m, arenaTick);
  const aim = [d.aimX, d.aimY];
  assert.ok(Number.isFinite(d.aimX));
  target.screen = [d.x - 500, d.y];
  m.visualTime += arenaTick;
  actorsForFrame(m, arenaTick);
  assert.deepEqual([d.aimX, d.aimY], aim);
});

for (const phone of [true, false]) {
  test("3D camera keeps combat unchanged on " + (phone ? "phones" : "desktop"), () => {
    const classic = crowd(phone);
    const m = crowd(phone);
    m.portrait = phone;
    m.in3D = true;
    m.camera = battleCamera(m);
    const { minX, maxX, top, bottom } = m.floorGeometry;
    for (const x of [8, 92]) for (const y of [9, 51]) {
      const [px, py] = battlePoint(m, x, y);
      assert.ok(px >= minX - 1e-8 && px <= maxX + 1e-8 && py >= top - 1e-8 && py <= bottom + 1e-8);
    }
    const { width, far, depth } = m.camera;
    for (const y of [9,30,51]) {
      const [x,z] = battleGround(m.camera, ...battlePoint(m, 92, y));
      assert.ok(Math.abs(x-width/2) < 1e-8);
      assert.ok(Math.abs(z-(far+(depth-far)*(y-9)/42)) < 1e-8);
    }
    assert.ok(battlePoint(m,92,9)[0] < battlePoint(m,92,51)[0]);
    const stats = arena => arena.fighters.map(u => [u.hp, u.x, u.y, u.action?.release]);
    for (let i = 0; i < 540 && !m.result; i++) {
      m.visualTime = m.t;
      for (const actor of actorsForFrame(m, i ? arenaTick : null)) {
        if (actor.u.jump || !actor.u.hp) continue;
        assert.ok(actor.tx >= minX && actor.tx <= maxX);
        assert.ok(actor.ty >= top && actor.ty <= bottom);
      }
      arenaStep(m, arenaTick);
      arenaStep(classic, arenaTick);
      assert.deepEqual(stats(m), stats(classic));
    }
  });
}
