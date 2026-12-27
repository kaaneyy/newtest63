// Arena coordinates and time are independent of the viewport and playback speed.
// Live matches and tournament simulations run the same 60 Hz combat loop.
const arenaKit = [
  // Role, normal attack, reach, recovery cycle, seconds to charge a signature spell.
  ["Mage", "Starbolt", 53, 1.76, 7.2],
  ["Duelist", "Slash", 17, 1.32, 6.4],
  ["Healer", "Wildlight", 47, 1.5, 5.9],
  ["Reaper", "Reap", 17, 1.49, 6.8],
  ["Frost mage", "Ice lance", 50, 1.56, 6.6],
  ["Guardian", "Bash", 17, 1.53, 7.1],
  ["Artillery", "Sun spear", 61, 1.93, 7.8],
  ["Healer", "Serenade", 46, 1.61, 7.6],
  ["Hunter", "Fang", 17, 1.58, 7.1],
];
function arenaRole(id) {
  return assassin(id) ? "Assassin" : arenaKit[id][0];
}
const arenaDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const arenaWeakest = (group) => group.reduce((a, b) => (a.hp / a.max <= b.hp / b.max ? a : b));
const arenaBound = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

// Slots are row-major, from the back column to the front. Both sides use the
// same formation coordinates, mirrored around the center of the battlefield.
const arenaTick = 1 / 60;
const assassin = (id) => id === 3 || id === 8;
function arenaFormation(ids, manual = null) {
  const places = {},
    taken = new Set();
  if (manual)
    for (const id of ids) {
      const slot = manual[id];
      if (Number.isInteger(slot) && slot >= 0 && slot < 9 && !taken.has(slot)) {
        places[id] = slot;
        taken.add(slot);
      }
    }
  for (const id of ids) {
    if (places[id] !== undefined) continue;
    const slots = manual
      ? [5, 2, 8, 4, 1, 7, 3, 0, 6]
      : assassin(id)
        ? [1, 7, 4, 2, 8, 5, 0, 6, 3]
        : arenaKit[id][2] === 17
          ? [5, 2, 8, 4, 1, 7, 3, 0, 6]
          : [3, 0, 6, 4, 1, 7, 5, 2, 8];
    const slot = slots.find((s) => !taken.has(s));
    places[id] = slot;
    taken.add(slot);
  }
  return places;
}
function initArena(m) {
  Object.assign(m, {
    t: 0,
    limit: 40,
    result: null,
    count: 0,
    shots: [],
    echoes: [],
    tactics: [false, true].map((side) => ({
      rushUntil: 0,
      focusUntil: 0,
      readyAt: [0, 0, 0, 0],
      next: side || m.sim ? 1.5 + (m.random || Math.random)() * 0.95 : Infinity,
    })),
    random: m.random || Math.random,
  });
  for (const side of [false, true]) {
    const team = m.fighters.filter((u) => u.side === side);
    const slots = arenaFormation(
      team.map((u) => u.id),
      side ? null : m.formation,
    );
    const pair = team.filter((u) => assassin(u.id)).length === 2;
    team.forEach((u, i) => {
      const slot = slots[u.id],
        lane = 13 + 17 * Math.floor(slot / 3),
        depth = 17 + 13 * (slot % 3);
      const [role, , reach, period, chargeTime] = arenaKit[u.id];
      const x = side ? 100 - depth : depth;
      Object.assign(u, {
        role,
        reach,
        period,
        chargeTime,
        slot,
        lane,
        holdLine: !side && !!m.formation,
        dir: side ? -1 : 1,
        x,
        prevX: x,
        y: lane,
        prevY: lane,
        moving: false,
        action: null,
        ko: null,
        frozenUntil: 0,
        damage: 0,
        healing: 0,
        healReady: 0,
        absorbed: 0,
        shield: u.shield || 0,
        charge: 0.08 + m.random() * 0.27,
        next: 0.28 + 0.1 * i + m.random() * 0.42,
        mark: null,
        jump: null,
        ambush: null,
        pairedAssassin: pair && assassin(u.id),
      });
    });
  }
  // Pick both sides' landing targets before anyone starts moving.
  for (const u of m.fighters.filter((v) => assassin(v.id))) {
    const dir = u.dir;
    const cost = (v) => dir * v.x - 0.28 * Math.abs(u.lane - v.lane) - (assassin(v.id) ? 60 : 0);
    const target = m.fighters.filter((v) => v.side !== u.side).sort((a, b) => cost(b) - cost(a))[0];
    if (!target) continue;
    const start = 0.12 + (u.id === 8 ? 0.22 : 0) + (u.side ? 0.13 : 0);
    u.jump = {
      x: u.x,
      y: u.y,
      landing: assassin(target.id) ? { x: target.x, y: target.y } : target,
      start,
      end: start + 0.69,
    };
    u.ambush = target;
    u.next = u.jump.end + 0.11;
    u.mark = target;
  }
  return m;
}
function advanceLeap(u, t) {
  const a = u.jump;
  const q = arenaBound((t - a.start) / (a.end - a.start), 0, 1);
  const ease = q * q * (3 - 2 * q);
  const v = u.ambush;
  const dx = u.side ? -14 : 14;
  const destX = arenaBound(a.landing.x + dx, 8, 92);
  u.x = a.x + (destX - a.x) * ease;
  u.y = a.y + (a.landing.y - a.y) * ease;
  if (q === 1) {
    u.jump = null;
    u.dir = u.x > v.x ? -1 : 1;
    u.lane = u.y;
  }
}
function arenaEvent(m, type, from, to, action, amount = 0, crit = false) {
  if (!m.emit) return;
  m.emit({
    type,
    from,
    to,
    name: action.name,
    kind: action.kind,
    amount,
    special: action.special,
    crit,
  });
}

function arenaTarget(m, u, enemies) {
  if (m.t < 2.45 && u.ambush?.hp && !u.ambush.jump) return u.ambush;
  if (m.t < m.tactics[+u.side].focusUntil || (u.id === 8 && u.charge >= 1)) return arenaWeakest(enemies);
  if (m.t > u.next + 1)
    return enemies.reduce((a, b) => (arenaDistance(u, a) <= arenaDistance(u, b) ? a : b));
  // Favor an open lane. A short lock-on bonus prevents oscillation when
  // two opponents are at nearly equal range.
  let best,
    cost = Infinity;
  for (const v of enemies) {
    const pressure = m.fighters.filter(
      (w) => w !== u && w.hp && w.side === u.side && w.mark === v,
    ).length;
    const score =
      arenaDistance(u, v) +
      0.44 * Math.abs(v.y - u.lane) +
      pressure * (u.reach === 17 ? 11 : 18) +
      (v.hp / v.max) * (u.id === 8 ? 30 : 7) -
      (v === u.mark ? 8 : 0) -
      (v.id === 5 ? 4 : 0);
    if (score < cost) {
      cost = score;
      best = v;
    }
  }
  return best;
}

function arenaPlan(m, u, allies, enemies) {
  const special = u.charge >= 1;
  const attack = {
    kind: u.reach === 17 ? "melee" : "bolt",
    special,
    name: special ? u.h.skill : arenaKit[u.id][1],
  };
  let target = u.mark;
  if (u.id === 2 || u.id === 7) {
    const patient = arenaWeakest(allies);
    const urgent = patient.hp / patient.max < 0.78;
    const canHeal = patient.hp < patient.max && allies.length > 1;
    if (canHeal && (special || (urgent && m.t >= u.healReady))) {
      target = patient;
      attack.kind = "heal";
      if (!special) attack.name = u.id === 2 ? "Dewdrop" : "Lullaby";
    } else if (special && !canHeal) {
      // Alone, a support unit still needs to be able to close out a duel.
      attack.special = false;
      attack.name = arenaKit[u.id][1];
    }
  }
  if (special && u.id === 5) {
    attack.kind = "shield";
    target = u;
  }
  // Healers can cover the whole team. A blocked melee unit can overextend
  // slightly to reach around another fighter without walking on top of them.
  const reach = u.reach + (attack.kind === "melee" && m.t > u.next + 1 ? 3 : 0);
  if (attack.kind !== "heal" && arenaDistance(u, target) > reach + 0.7) return;
  const targets =
    (special && attack.kind === "heal" && u.id === 7) || attack.kind === "shield"
      ? allies
      : special && (u.id === 0 || u.id === 6)
        ? enemies
        : [target];
  const haste = m.t < m.tactics[+u.side].rushUntil ? 1.42 : 1;
  const start = m.t;
  const release = start + (attack.special ? 0.57 : 0.39) / haste;
  const end = release + (attack.special ? 0.48 : 0.34) / haste;
  u.action = { ...attack, target, targets, start, release, end, released: false };
  if (attack.special) u.charge = 0;
  if (attack.kind === "heal") u.healReady = start + (u.id === 2 ? 2.45 : 3.35);
  u.next = start + (u.period * (0.93 + m.random() * 0.14) + (attack.special ? 0.22 : 0)) / haste;
  if (target !== u) u.dir = target.x > u.x ? 1 : -1;
  m.count++;
  arenaEvent(m, "start", u, target, u.action);
}

function arenaMove(u, dt) {
  const v = u.mark;
  const forward = v.x >= u.x ? 1 : -1;
  const hunt = u.id === 8 && u.charge >= 1;
  const melee = u.reach === 17;
  const d = arenaDistance(u, v);
  let x = u.x,
    y = u.y;
  if (melee || d > u.reach - 3) {
    // On approach, retain the home lane until the target is within striking distance.
    y = v.y + arenaBound(u.lane - v.y, melee ? -9 : -16, melee ? 9 : 16);
    const dx = Math.sqrt(Math.max(0, (u.reach - 2.25) ** 2 - (y - v.y) ** 2));
    x = v.x - forward * dx;
  } else if (d < 25 && !u.holdLine) {
    x = v.x - forward * 25;
    y = u.lane;
  } else {
    // Keep range and slowly re-form between casts.
    y = u.lane;
  }
  let distance = Math.hypot(x - u.x, y - u.y);
  if (distance < 0.42) return;
  let speed = hunt ? 53 : melee ? 25 : 16;
  let amount = Math.min(1, (speed * dt) / distance);
  u.x += (x - u.x) * amount;
  u.y += (y - u.y) * amount;
}

function separateArena(group) {
  // An elliptical exclusion zone approximates the footprint of an upright
  // fighter. Give casting units extra weight to keep projectiles on track.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < group.length; i++) {
      const u = group[i];
      for (let j = i + 1; j < group.length; j++) {
        const v = group[j];
        let dx = (v.x - u.x) / 14,
          dy = (v.y - u.y) / 13;
        const len = Math.hypot(dx, dy);
        if (len >= 1) continue;
        if (len < 0.001) {
          dx = 0;
          dy = 1;
        } else {
          dx /= len;
          dy /= len;
        }
        const share = !!u.action === !!v.action ? 0.5 : u.action ? 0.22 : 0.78;
        const px = dx * (1 - len) * 14,
          py = dy * (1 - len) * 13;
        u.x -= share * px;
        u.y -= share * py;
        v.x += (1 - share) * px;
        v.y += (1 - share) * py;
      }
      u.x = arenaBound(u.x, 8, 92);
      u.y = arenaBound(u.y, 9, 51);
    }
  }
}

function arenaShield(m, from, to, value, a) {
  let old = to.shield;
  to.shield = Math.min(Math.round(to.max * 0.38), old + Math.round(value));
  if (to.shield > old) arenaEvent(m, "shield", from, to, a, to.shield - old);
}

function arenaHeal(m, from, to, value, a) {
  if (!to.hp) return;
  const gain = Math.min(to.max - to.hp, Math.round(value * (m.t >= m.limit - 10 ? 0.45 : 1)));
  if (!gain) return;
  to.hp += gain;
  if (from) from.healing += gain;
  arenaEvent(m, "heal", from, to, a, gain);
}

function arenaDamage(m, from, to, value, a, crit = false) {
  if (!to.hp) return 0;
  const power = Math.round(value);
  const block = Math.min(power, to.shield);
  to.shield -= block;
  to.absorbed += block;
  let damage = Math.min(to.hp, power - block);
  to.hp -= damage;
  if (from) from.damage += damage;
  arenaEvent(m, "hit", from, to, a, damage, crit);
  if (!to.hp) {
    to.ko = m.t;
    to.action = null;
    to.mark = null;
    to.moving = false;
    arenaEvent(m, "ko", from, to, a, damage, crit);
  }
  return damage;
}

function arenaFreeze(m, from, to, seconds, a) {
  if (!to.hp) return;
  to.frozenUntil = Math.max(to.frozenUntil, m.t + seconds);
  to.action = null;
  to.moving = false;
  arenaEvent(m, "freeze", from, to, a);
}

function arenaContact(m, u, v, a) {
  if (!v.hp) return;
  const power = u.atk * (a.special ? u.skill || 1 : 1);
  if (a.kind === "shield") {
    arenaShield(m, u, v, power * (0.68 + 1.12 / a.targets.length), a);
    return;
  }
  if (a.kind === "heal") {
    arenaHeal(m, u, v, power * (a.special ? (u.id === 7 ? 1.45 : 2.25) : u.id === 2 ? 1.1 : 0.9), a);
    return;
  }
  const crit = m.random() < (u.tier >= 4 ? 0.28 : 0.1);
  const frenzy = Math.max(0, m.t - m.limit + 10);
  let damage = power * 0.63 * (0.92 + m.random() * 0.16) * (crit ? 1.48 : 1);
  if (a.special) {
    if (u.id === 0 || u.id === 6) damage *= (u.id === 0 ? 2.26 : 2.42) / Math.sqrt(a.targets.length);
    else damage *= [0, 3, 1, 1.22, 1.64, 1, 0, 1, 3][u.id];
  }
  if (u.pairedAssassin && m.t < 3) damage *= 1.25;
  if (v.id === 5) damage *= 0.87;
  if (m.t < m.tactics[+u.side].focusUntil) damage *= 1.2;
  damage *= 1 + frenzy * 0.19;
  const dealt = arenaDamage(m, u, v, damage, a, crit);
  if (a.special && u.id === 4) arenaFreeze(m, u, v, 1.6, a);
  if (u.tier === 5 || (u.id === 3 && a.special))
    arenaHeal(m, u, u, dealt * ((u.tier === 5 ? 0.2 : 0) + (a.special && u.id === 3 ? 0.46 : 0)), a);
}

function arenaRelease(m, u, a) {
  a.released = true;
  for (const v of a.targets) {
    if (!v.hp) continue;
    if (a.kind === "melee" || v === u) {
      arenaContact(m, u, v, a);
      if (u.id === 3 && a.special) m.echoes.push({ from: u, to: v, end: m.t + 0.21, a });
      continue;
    }
    const duration = arenaBound(arenaDistance(u, v) / 119, 0.16, 0.6);
    m.shots.push({
      from: u,
      to: v,
      kind: a.kind,
      start: m.t,
      end: m.t + duration,
      x0: u.x,
      y0: u.y,
      special: a.special,
      a,
    });
  }
}

function finishArenaIfNeeded(m) {
  const group = m.fighters.filter((u) => u.hp > 0);
  if (m.t < m.limit && group.some((u) => u.side) && group.some((u) => !u.side)) return false;
  const margin = group.reduce((sum, u) => sum + ((u.side ? -1 : 1) * u.hp) / u.max, 0);
  m.result = margin > 0 ? "win" : "loss";
  return true;
}

function arenaStep(m, dt) {
  if (m.result || dt <= 0) return;
  m.t = Math.min(m.limit, m.t + dt);
  if (finishArenaIfNeeded(m)) return;
  botOrders(m, true);
  if (m.sim) botOrders(m, false);
  const active = m.fighters.filter((u) => u.hp > 0);
  for (const u of active) {
    u.prevX = u.x;
    u.prevY = u.y;
    if (u.jump) advanceLeap(u, m.t);
  }
  const grounded = active.filter((u) => !u.jump);
  const teams = [grounded.filter((u) => !u.side), grounded.filter((u) => u.side)];
  // A complete actor pass occurs before any released hits are resolved.
  // Two blades connecting on the same tick can both land.
  const releases = [];
  for (const u of grounded) {
    if (!teams[+!u.side].length) continue;
    u.charge = Math.min(1, u.charge + dt / u.chargeTime);
    if (u.frozenUntil > m.t) continue;
    if (u.action && m.t >= u.action.end) u.action = null;
    if (u.action) {
      if (!u.action.released && m.t >= u.action.release) releases.push([u, u.action]);
      continue;
    }
    u.mark = arenaTarget(m, u, teams[+!u.side]);
    u.dir = u.mark.x > u.x ? 1 : -1;
    arenaMove(u, dt);
    if (m.t >= u.next) arenaPlan(m, u, teams[+u.side], teams[+!u.side]);
  }
  separateArena(grounded);
  for (const u of active) u.moving = Math.hypot(u.x - u.prevX, u.y - u.prevY) > 0.015;
  for (const [u, a] of releases) arenaRelease(m, u, a);
  for (const shot of m.shots) if (shot.end <= m.t) arenaContact(m, shot.from, shot.to, shot.a);
  m.shots = m.shots.filter((shot) => shot.end > m.t && shot.to.hp);
  for (const echo of m.echoes)
    if (echo.end <= m.t && echo.from.hp) arenaContact(m, echo.from, echo.to, echo.a);
  m.echoes = m.echoes.filter((e) => e.end > m.t);
  finishArenaIfNeeded(m);
}

const orderCooldown = [10, 12, 8, 11];
function chooseTactic(m, side) {
  const allies = m.fighters.filter((u) => u.side === side && u.hp > 0),
    enemies = m.fighters.filter((u) => u.side !== side && u.hp > 0);
  const danger = allies.some((u) => u.hp / u.max < 0.62);
  const pressure = enemies.some(
    (u) => u.action?.special && u.action.release >= m.t && u.action.kind !== "heal",
  );
  const priority = [danger && 2, pressure && 1, enemies.some((u) => u.hp / u.max < 0.46) && 3, 0, 1, 3];
  return priority.find((i) => i !== false && m.t >= m.tactics[+side].readyAt[i]);
}
function botOrders(m, side) {
  const team = m.tactics[+side];
  if (m.t < team.next) return;
  const j = chooseTactic(m, side);
  if (j === undefined) {
    team.next = m.t + 0.25;
    return;
  }
  arenaOrder(m, j, side);
  // Duel opponents leave a longer window for players learning the four orders.
  team.next = m.t + (m.war ? 2.8 : 3.7) + m.random() * 0.95;
  if (m.emit) m.emit({ type: "order", side, j });
}
function arenaOrder(m, j, side = false) {
  if (m.result || m.t < m.tactics[+side].readyAt[j]) return "";
  const allies = m.fighters.filter((u) => u.side === side && u.hp > 0);
  const team = m.tactics[+side];
  team.readyAt[j] = m.t + orderCooldown[j];
  if (!allies.length) return "";
  if (j === 0) {
    team.rushUntil = m.t + 4;
    for (const u of allies) if (u.next > m.t) u.next = m.t + (u.next - m.t) * 0.7;
    return "Haste · 4s";
  }
  if (j === 1) {
    for (const v of allies)
      arenaShield(m, null, v, 0.16 * v.max, { name: "Guard", kind: "shield", special: true });
    return "Team shield";
  }
  if (j === 2) {
    const v = arenaWeakest(allies);
    arenaHeal(m, null, v, 0.28 * v.max, { kind: "heal", name: "Mend", special: true });
    return "Mend · " + v.h.name;
  }
  if (j === 3) {
    team.focusUntil = m.t + 4;
    return "Focus · 4s";
  }
}

function arenaWand(m, type, empowered) {
  if (m.result) return;
  const amp = empowered ? 1.35 : 1;
  const a = { kind: "bolt", name: type, special: true };
  for (const v of m.fighters.filter((v) => v.hp)) {
    if (!v.side) {
      if (type === "Soul Drain") arenaHeal(m, null, v, v.max * 0.15 * amp, { ...a, kind: "heal" });
    } else if (type === "Time Rift") arenaFreeze(m, null, v, 2 * amp, a);
    else arenaDamage(m, null, v, v.max * (type === "Starfall" ? 0.22 : 0.12) * amp, a);
  }
  finishArenaIfNeeded(m);
}
