const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["data/characters.js", "battle/engine.js"]
  .map((path) => readFileSync(join(__dirname, "../public/js", path), "utf8"))
  .join("\n");
const {
  heroes,
  initArena,
  arenaStep,
  arenaWand,
  arenaOrder,
  arenaTick,
  arenaFormation,
  arenaDamage,
  arenaContact,
  arenaHeal,
  chooseTactic,
  resolvePower,
} = vm.runInNewContext(
  source +
    "\n;({heroes, initArena, arenaStep, arenaWand, arenaOrder, arenaTick, arenaFormation, arenaDamage, arenaContact, arenaHeal, chooseTactic, resolvePower})",
);
function arena(a, b, seed = 15, formation = null) {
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
  return initArena({ fighters, formation, events, random, emit: (event) => events.push(event) });
}
function simulate(m, steps = 2401) {
  let concurrent = 0;
  for (let i = 0; i < steps && !m.result; i++) {
    arenaStep(m, arenaTick);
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
  arenaStep(m, arenaTick);
  assert.equal(m.events.filter((e) => e.type === "ko").length, 2);
  assert.equal(m.result, "loss");
});
test("fields last five seconds and share two uses with a 20-second cooldown per side", () => {
  const m = arena([1, 7], [0, 4]);
  const [front, back, rival] = m.fighters;
  const hit = { kind: "bolt", name: "probe" };
  assert.ok(arenaOrder(m, 1));
  assert.equal(arenaOrder(m, 0), "");
  assert.equal(front.shield, 0);
  assert.equal(arenaDamage(m, rival, front, 40, hit), 36);
  assert.equal(arenaDamage(m, rival, back, 40, hit), 40);
  rival.x = 50;
  assert.equal(arenaDamage(m, back, rival, 40, hit), 40);
  m.t = 5;
  assert.equal(arenaDamage(m, rival, front, 40, hit), 40);
  assert.equal(arenaOrder(m, 1), "");
  assert.equal(arenaOrder(m, 2), "");
  assert.ok(arenaOrder(m, 3, true));
  m.t = 19.99;
  assert.equal(chooseTactic(m, false), undefined);
  assert.equal(arenaOrder(m, 0), "");
  m.t = 20;
  assert.ok(arenaOrder(m, 2));
  const hp = back.hp;
  arenaHeal(m, front, back, 20, hit);
  assert.equal(back.hp - hp, 24);
  m.t = 40;
  assert.equal(arenaOrder(m, 1), "");
  assert.equal(m.tactics[0].uses, 2);
  assert.equal(m.tactics[1].uses, 1);
  assert.equal(chooseTactic(m, false), undefined);
});
test("each fighter as captain earns one automatic POW from damage or effective healing", () => {
  for (let id = 0; id < heroes.length; id++) {
    const m = arena([id], [0]);
    const [u, v] = m.fighters;
    u.jump = null;
    u.hp -= 10;
    const stat = [2, 7, 11].includes(id) ? "healing" : "damage";
    u[stat] = u.powGoal - 1;
    resolvePower(m, u);
    assert.equal(u.powUsed, false);
    u[stat]++;
    resolvePower(m, u);
    resolvePower(m, u);
    assert.equal(m.events.filter((e) => e.type === "pow").length, 1);
    assert.equal(u.powUsed, true);
  }
  const m = arena([2], [0]);
  const [u, v] = m.fighters;
  arenaHeal(m, u, u, 999, { kind: "heal" });
  v.shield = 500;
  arenaDamage(m, u, v, 200, { kind: "bolt" });
  assert.equal(u.damage + u.healing, 0);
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
  const tournament = ["data/vault", "tournament"]
    .map((file) => readFileSync(join(__dirname, "../public/js/" + file + ".js"), "utf8"))
    .join("\n");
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

test("60 ticks advance one second, regardless of roster size", () => {
  const m = arena([0, 2, 6], [1]);
  simulate(m, 60);
  assert.ok(Math.abs(m.t - 1) < 1e-9);
});
test("manual placement preserves positions, repairs stale saves and only Auto sorts by role", () => {
  const team = [0, 1, 2, 5, 7];
  const manual = arenaFormation(team, { 0: 0, 1: 0, 2: 99, 6: 3, 5: 7 });
  assert.deepEqual({ ...manual }, { 0: 0, 1: 5, 2: 2, 5: 7, 7: 8 });
  assert.deepEqual({ ...arenaFormation([0, 1, 2], {}) }, { 0: 5, 1: 2, 2: 8 });
  const auto = arenaFormation(team);
  for (const id of team) assert.equal(auto[id] % 3, [1, 5].includes(id) ? 2 : 0);
  const m = arena([0, 1, 2], [5], 12, { 0: 5, 1: 0, 2: 6 });
  const [mage, duelist, healer] = m.fighters;
  assert.deepEqual([mage.x, mage.y, duelist.x, duelist.y, healer.x, healer.y], [43, 30, 17, 13, 17, 47]);
  simulate(m, 10);
  assert.equal(mage.x, 43);
  assert.ok(duelist.x > 17);
});
test("assassins on both teams leap past the deepest grounded rival", () => {
  const m = arena([3, 0, 1], [8, 6, 5]);
  const [vesper, mage, , rhea, artillery] = m.fighters;
  assert.equal(vesper.ambush, artillery);
  assert.equal(rhea.ambush, mage);
  simulate(m, 35);
  assert.ok(vesper.jump && rhea.jump && !vesper.action && !rhea.action);
  simulate(m, 36);
  assert.ok(!vesper.jump && !rhea.jump);
  assert.ok(vesper.x > artillery.x && rhea.x < mage.x);
  assert.ok(vesper.mark === artillery && rhea.mark === mage);
});
test("opposed assassins cross even if both targets are in the air", () => {
  const m = arena([3], [8]);
  simulate(m, 72);
  assert.ok(m.fighters[0].x > 60 && m.fighters[1].x < 40);
  assert.ok(!m.fighters[0].pairedAssassin);
  const duo = arena([3, 8], [2]);
  assert.ok(duo.fighters.slice(0, 2).every((u) => u.pairedAssassin));
});
test("each faction has inactive, pair and trio multipliers", () => {
  const tournament = ["data/vault", "tournament"]
    .map((file) => readFileSync(join(__dirname, "../public/js/" + file + ".js"), "utf8"))
    .join("\n");
  const { traitMultiplier, traitCount } = vm.runInNewContext(
    source + "\n" + tournament + "\n;({traitMultiplier,traitCount})",
  );
  const groups = [
    [0, 4, 6],
    [1, 3, 8],
    [2, 5, 7],
  ];
  for (const [j, ids] of groups.entries()) {
    assert.equal(traitMultiplier([ids[0]], j), 1);
    assert.ok(Math.abs(traitMultiplier(ids.slice(0, 2), j) - [1.22, 1.16, 1.18][j]) < 1e-9);
    assert.ok(Math.abs(traitMultiplier(ids, j) - [1.34, 1.25, 1.28][j]) < 1e-9);
  }
  assert.equal(traitCount([0, 3, 5, 8], 3), 2);
});

test("split strikes are occasional, use distinct opponents and stop after two per caster", () => {
  const m = arena([1, 4, 8, 5], [1, 4, 8, 5]);
  for (const f of m.fighters) f.hp = f.max = 100000;
  let triples = 0;
  for (let tick = 0; tick < 2400 && !m.result; tick++) {
    arenaStep(m, arenaTick);
    for (const u of m.fighters) {
      const a = u.action;
      if (!a?.volley || a.start !== m.t) continue;
      assert.ok([1, 4, 8].includes(u.id));
      assert.equal(a.special, false);
      assert.ok(a.targets.length >= 2 && a.targets.length <= 3);
      assert.equal(new Set(a.targets).size, a.targets.length);
      assert.ok(a.targets.every((v) => v.side !== u.side));
      if (a.targets.length === 3) triples++;
    }
  }
  assert.ok(triples > 0);
  for (const f of m.fighters) {
    const starts = m.events.filter((e) => e.type === "start" && e.from === f);
    assert.equal(starts.filter((e) => e.volley).length, f.volleys);
    assert.ok(f.volleys <= 2 && f.volleys < starts.length / 2);
    if (f.id === 5) assert.equal(f.volleys, 0);
  }
  assert.ok(m.fighters.some((f) => f.volleys === 2));
  assert.ok(m.events.some((e) => e.type === "hit" && e.volley));
});
test("split strikes cannot trigger against a lone rival", () => {
  const m = arena([4], [1]);
  simulate(m);
  assert.ok(!m.events.some((e) => e.volley));
});

test("new recruits activate mixed roster Gale and Ward bonuses on either side", () => {
  const m = arena([9, 1, 4], [0, 10, 7]);
  const base = arena([9], [0]);
  assert.equal(heroes.length, 12);
  for (const h of heroes) {
    assert.ok(h.race);
    assert.equal(new Set(h.traits).size, 2);
  }
  assert.ok(Math.abs(m.fighters[0].period - base.fighters[0].period / 1.14) < 1e-10);
  for (const u of m.fighters) assert.equal(u.shield, u.side ? Math.round(0.08 * u.max) : 0);
  simulate(m);
  assert.ok(m.result);
});
test("coastal recruits keep targeted signatures, but only their captain unleashes POW", () => {
  const m = arena([9, 10, 11], [5, 1, 6]);
  const [archer, guard, healer, tank, blade, mage] = m.fighters;
  guard.hp = 23;
  guard.frozenUntil = 0;
  for (const u of [archer, guard, healer]) {
    u.charge = 1;
    u.next = 0;
  }
  arenaStep(m, arenaTick);
  assert.equal(archer.action.target, mage);
  assert.equal(guard.action.kind, "shield");
  assert.equal(guard.action.targets.length, 1);
  assert.equal(healer.action.target, guard);
  for (const u of [archer, guard, healer]) {
    u.damage = 10000;
    resolvePower(m, u);
  }
  assert.deepEqual(
    m.events.filter((e) => e.type === "pow").map((e) => e.from.id),
    [9],
  );
  assert.equal(guard.shield, 0);
  assert.equal(guard.hp, 23);
  assert.ok(blade.hp < blade.max && mage.hp < mage.max);
  simulate(m);
});
test("both captains can fire once, even with matching IDs and reordered boards", () => {
  const m = arena([1, 0, 4], [1, 0, 4]);
  for (const u of m.fighters) u.captain = u.id === 0;
  initArena(m);
  for (let n = 0; n < 5; n++)
    for (const u of m.fighters) {
      u.damage = 9999;
      resolvePower(m, u);
    }
  assert.deepEqual(
    m.events.filter((e) => e.type === "pow").map((e) => [e.from.side, e.from.id]),
    [
      [false, 0],
      [true, 0],
    ],
  );
  assert.ok(m.fighters.every((u) => u.powUsed === u.captain));
  const next = arena([1, 0], [1, 0]);
  next.fighters[0].hp = 0;
  next.fighters[1].damage = 9999;
  resolvePower(next, next.fighters[1]);
  assert.equal(next.powSpent[0], false);
  next.fighters[2].damage = 9999;
  resolvePower(next, next.fighters[2]);
  assert.equal(next.powSpent[1], true);
});
test("cinematic POW holds damage until release, then freezes the board for another half second", () => {
  const m = arena([0, 1], [6, 2]);
  const caster = m.fighters[0],
    target = m.fighters[2];
  const hud = readFileSync(join(__dirname, "../public/js/battle/hud.js"), "utf8");
  const advance = vm.runInNewContext(source + "\n" + hud + "\nstatusHUD=()=>{};advanceCaptainScene", {
    playCaptainPower: () => new Promise(() => {}),
    stopVoice() {},
  });
  m.cinematic = true;
  caster.damage = caster.powGoal;
  const hp = target.hp;
  arenaStep(m, arenaTick);
  assert.equal(m.pendingPower.from, caster);
  m.powScene = { u: caster, motion: false, layer: { style:{}, remove() {} }, elapsed: 0, fadeAt:null };
  const time = m.t;
  advance(m, .25);
  assert.equal(m.powScene.layer.style.opacity, .5);
  advance(m, 3);
  assert.equal(m.powScene.layer.style.opacity, 1);
  m.powScene.voiceDone = true;
  advance(m, 0);
  advance(m, .25);
  assert.equal(m.powScene.layer.style.opacity, .5);
  arenaStep(m, arenaTick);
  assert.equal(m.t, time);
  assert.equal(target.hp, hp);
  advance(m, .25);
  assert.ok(target.hp < hp);
  const post = target.hp;
  advance(m, 0.49);
  arenaStep(m, arenaTick);
  assert.equal(m.t, time);
  assert.equal(arenaOrder(m, 0), "");
  advance(m, 0.01);
  assert.equal(m.powScene, null);
  assert.equal(target.hp, post);
  arenaStep(m, arenaTick);
  assert.ok(m.t > time);
  assert.equal(m.events.filter((e) => e.type === "pow").length, 1);
});

test("only a ready Auto field decision draws a rank, never an idle poll", () => {
  const m = arena([1], [0]);
  const u = m.fighters[0];
  u.x = 20;
  u.y = 30;
  let calls = 0;
  const worst = (n) => {
    calls++;
    return n - 1;
  };
  assert.equal(chooseTactic(m, false, worst), undefined);
  assert.equal(calls, 0);
  u.x = 43;
  assert.equal(chooseTactic(m, false), 1);
  const card = chooseTactic(m, false, worst);
  assert.notEqual(card, 1);
  assert.ok(arenaOrder(m, card));
  assert.equal(chooseTactic(m, false, worst), undefined);
  assert.equal(calls, 1);
});

test("fine positioning survives saves and initializes combat without snapping", () => {
  const slots = arenaFormation([0,1], {0:5,1:2,points:{5:{x:1.75,y:1.125},2:{x:999,y:-1}}});
  const restored = JSON.parse(JSON.stringify(slots));
  const [a,b] = arena([0,1],[5],12,restored).fighters;
  assert.deepEqual([a.x,a.y], [17+13*1.75,13+17*1.125]);
  assert.deepEqual([a.prevX,a.prevY], [a.x,a.y]);
  assert.deepEqual([b.x,b.y], [43,13]);
});
test("POW ends by ten seconds even if the voice never resolves", () => {
  const hud = readFileSync(join(__dirname, "../public/js/battle/hud.js"), "utf8");
  let stops = 0;
  const advance = vm.runInNewContext(hud + "\nstatusHUD=()=>{};advanceCaptainScene", {
    playCaptainPower: () => new Promise(() => {}),
    stopVoice: () => stops++,
    releasePower: m => {m.pendingPower = null},
  });
  const m = {pendingPower:{},powScene:{elapsed:0,fadeAt:null,layer:{style:{},remove(){}}}};
  advance(m,.5);
  advance(m,9);
  assert.equal(stops,1);
  advance(m,.5);
  assert.equal(m.pendingPower,null);
});

test("full-team heals and shields keep trio strength and taper on larger boards", () => {
  function amount(kind, count) {
    const team = [kind === "heal" ? 7 : 5, 0, 1, 3, 9].slice(0, count);
    const m = arena(team, [4]);
    const targets = m.fighters.filter(u => !u.side);
    const [caster, ally] = targets;
    caster.atk = 40;
    ally.hp = 1;
    ally.shield = 0;
    arenaContact(m, caster, ally, { special: true, kind, targets });
    return kind === "heal" ? ally.hp - 1 : ally.shield;
  }
  assert.equal(amount("heal", 3), 58);
  assert.equal(amount("shield", 3), 42);
  for (const kind of ["heal", "shield"]) {
    assert.ok(amount(kind, 3) > amount(kind, 4));
    assert.ok(amount(kind, 4) > amount(kind, 5));
  }
});

test("late damage accelerates only in the last ten seconds", () => {
  function damage(t) {
    const m = arena([0], [1]);
    m.random = () => 0.5;
    m.t = t;
    const [caster, target] = m.fighters;
    arenaContact(m, caster, target, { kind: "bolt", targets: [target] });
    return caster.damage;
  }
  assert.equal(damage(0), damage(30));
  assert.ok(damage(34) > damage(30));
  assert.ok(damage(38) - damage(34) > damage(34) - damage(30));
});

test("Solar Flare spreads its three-target damage across wider teams", () => {
  function total(count) {
    const m = arena([6], [0, 1, 2, 4, 7].slice(0, count));
    m.random = () => 0.5;
    const [caster, ...targets] = m.fighters;
    caster.atk = 80;
    for (const target of targets) {
      target.shield = 0;
      arenaContact(m, caster, target, { special: true, kind: "bolt", targets });
    }
    return caster.damage;
  }
  assert.ok(total(3) > total(2));
  assert.ok(Math.abs(total(5) - total(3)) <= 4);
});
