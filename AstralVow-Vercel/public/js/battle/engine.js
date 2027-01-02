// Arena coordinates and time are independent of the viewport and playback speed.
// Live matches and tournament simulations run the same 60 Hz combat loop.
const arenaKit = [
  // Role, normal attack, reach, recovery cycle, seconds to charge a signature spell.
  ["Mage", "Starbolt", 53, 1.72, 7],
  ["Duelist", "Slash", 17, 1.46, 7],
  ["Healer", "Wildlight", 47, 1.4, 5.6],
  ["Reaper", "Reap", 17, 1.56, 7],
  ["Frost mage", "Ice lance", 50, 1.54, 6.4],
  ["Guardian", "Bash", 17, 1.53, 7.1],
  ["Artillery", "Sun spear", 61, 1.96, 7.9],
  ["Healer", "Serenade", 46, 1.48, 6.4],
  ["Hunter", "Fang", 17, 1.68, 7.45],
  ["Ranger", "Storm arrow", 57, 1.6, 6.8],
  ["Guardian", "Hammerfall", 17, 1.65, 6.2],
  ["Healer", "Pearl spray", 45, 1.49, 6.1],
];
function arenaRole(id) {
  return assassin(id) ? "Assassin" : arenaKit[id][0];
}
const arenaDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const arenaWeakest = (group) => group.reduce((a, b) => (a.hp / a.max <= b.hp / b.max ? a : b));
const arenaBound = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

// Slots are row-major, from the back column to the front. Both sides use the
// same formation coordinates, mirrored around the center of the battlefield.
const rivalScale = [0.96, 1, 1.04];
const arenaTick = 1 / 60;
const assassin = (id) => heroes[id].traits.includes("Assassin");
// Legacy slot numbers remain stable for saves, swaps and Auto. Manual positions
// use sixteenths of the distance between neighboring slot centers.
function formationPoint(slots, slot) {
  const point = slots?.points?.[slot];
  if (point && [point.x, point.y].every(n => Number.isFinite(n) && n >= 0 && n <= 2)) return point;
  return {x:slot % 3, y:Math.floor(slot / 3)};
}
function arenaFormation(ids, manual = null, chooseRank = null) {
  const places = {},
    taken = new Set();
  if (manual)
    for (const id of ids) {
      const slot = manual[id];
      if (Number.isInteger(slot) && slot >= 0 && slot < 9 && !taken.has(slot)) {
        places[id] = slot;
        taken.add(slot);
        if (manual.points?.[slot]) (places.points ??= {})[slot] = formationPoint(manual, slot);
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
    const available = slots.filter((slot) => !taken.has(slot));
    const slot = available[chooseRank ? chooseRank(id, available.length) : 0];
    places[id] = slot;
    taken.add(slot);
  }
  return places;
}
function arenaRelics(m, u) {
  // Offscreen Tournament pairings have two AI teams, even on the left.
  if (u.side || m.sim || !(m.league || m.war)) return null;
  if (typeof relicLevel !== "function" || typeof relics === "undefined") return null;
  const [barrier, drain, haste, execute, rescue, echo] = relics.map(
    (item, id) => (item.rates[relicLevel(u.id, id) - 1] || 0) / 100,
  );
  return { barrier, drain, haste, execute, rescue, echo, hits: 0 };
}

function relicNotice(m, u, id) {
  if (!m.ctx || typeof playNotice !== "function") return;
  const item = relics[id];
  playNotice(m, icon(item.icon) + " " + battleName(u) + " · " + item.name, item.color, 1, 2);
}

function initArena(m) {
  Object.assign(m, {
    t: 0,
    difficulty: m.difficulty ?? 1,
    limit: 40,
    result: null,
    count: 0,
    powSpent: [false, false],
    pendingPower: null,
    shots: [],
    echoes: [],
    tactics: [false, true].map((side) => ({
      field: -1,
      until: 0,
      readyAt: 0,
      uses: 0,
      next:
        side || m.sim ? [2.1, 1.5, 1][m.difficulty ?? 1] + (m.random || Math.random)() * 0.65 : Infinity,
    })),
    random: m.random || Math.random,
  });
  for (const side of [false, true]) {
    const team = m.fighters.filter((u) => u.side === side);
    const leader = team.find((u) => u.captain) || team[0];
    const slots = arenaFormation(
      team.map((u) => u.id),
      side ? null : m.formation,
    );
    const roster = team.map((u) => u.id);
    const speed = traitMultiplier(roster, 4);
    const opening = traitMultiplier(roster, 5) - 1;
    const pair = team.filter((u) => assassin(u.id)).length === 2;
    team.forEach((u, i) => {
      const slot = slots[u.id],
        point = formationPoint(slots, slot),
        lane = 13 + 17 * point.y,
        depth = 17 + 13 * point.x;
      const [role, , reach, period, chargeTime] = arenaKit[u.id];
      const x = side ? 100 - depth : depth;
      const gear = arenaRelics(m, u);
      Object.assign(u, {
        gear,
        role,
        volleys: 0,
        volleyAt: heroes[u.id].volley ? 2.4 + m.random() * 3.1 : Infinity,
        drift: 0,
        reach,
        period: period / speed,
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
        captain: u === leader,
        powGoal: u === leader ? Math.ceil(u.max * powers[u.id][2]) : null,
        powUsed: false,
        healing: 0,
        healReady: 0,
        absorbed: 0,
        shield: (u.shield || 0) + Math.round(opening * u.max) + Math.round((gear?.barrier || 0) * u.max),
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
    volley: action.volley ? action.targets.length : 0,
  });
}

function arenaTarget(m, u, enemies) {
  if (m.t < 2.45 && u.ambush?.hp && !u.ambush.jump) return u.ambush;
  if (u.id === 8 && u.charge >= 1) return arenaWeakest(enemies);
  if (m.t > u.next + 1)
    return enemies.reduce((a, b) => (arenaDistance(u, a) <= arenaDistance(u, b) ? a : b));
  // Favor an open lane. A short lock-on bonus prevents oscillation when
  // two opponents are at nearly equal range.
  const brain = u.side || m.sim ? m.difficulty : m.auto ? 2 : 1;
  let best,
    cost = Infinity;
  for (const v of enemies) {
    const pressure = m.fighters.filter(
      (w) => w !== u && w.hp && w.side === u.side && w.mark === v,
    ).length;
    const score =
      arenaDistance(u, v) +
      0.44 * Math.abs(v.y - u.lane - u.drift) +
      pressure * (brain === 2 ? 5 : brain === 1 ? 9 : 12) -
      (brain === 2 && arenaDistance(u, v) <= u.reach + 5
        ? (v.hp < u.atk ? 22 : 0) + ([2, 7, 11].includes(v.id) ? 9 : 0) + (v.action?.special ? 5 : 0)
        : 0) +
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
  if ([2, 7, 11].includes(u.id)) {
    const patient = arenaWeakest(allies);
    const urgent = patient.hp / patient.max < 0.78;
    const canHeal =
      allies.length > 1 &&
      (patient.hp < patient.max || (special && u.id === 11 && patient.frozenUntil > m.t));
    if (canHeal && (special || (urgent && m.t >= u.healReady))) {
      target = patient;
      attack.kind = "heal";
      if (!special) attack.name = u.id === 2 ? "Dewdrop" : u.id === 11 ? "Seafoam" : "Lullaby";
    } else if (special && !canHeal) {
      // Alone, a support unit still needs to be able to close out a duel.
      attack.special = false;
      attack.name = arenaKit[u.id][1];
    }
  }
  if (special && u.id === 9) target = enemies.reduce((a, b) => (a.atk >= b.atk ? a : b));
  if (special && u.id === 10) {
    attack.kind = "shield";
    target = arenaWeakest(allies);
  }
  if (special && u.id === 5) {
    attack.kind = "shield";
    target = u;
  }
  // Healers can cover the whole team. A blocked melee unit can overextend
  // slightly to reach around another fighter without walking on top of them.
  const reach = u.reach + (attack.kind === "melee" && m.t > u.next + 1 ? 3 : 0);
  if (
    !["heal", "shield"].includes(attack.kind) &&
    !(special && u.id === 9) &&
    arenaDistance(u, target) > reach + 0.7
  )
    return;
  const targets =
    (special && attack.kind === "heal" && u.id === 7) || (attack.kind === "shield" && u.id === 5)
      ? allies
      : special && (u.id === 0 || u.id === 6)
        ? enemies
        : [target];
  // Occasionally branch a basic strike. Roll once per attack, never per frame.
  if (!special && u.volleys < 2 && m.t >= u.volleyAt && enemies.length > 1 && m.random() < 0.48) {
    const nearby = enemies.filter(
      (v) => v !== target && arenaDistance(target, v) < (u.id === 4 ? 54 : 36),
    );
    while (nearby.length && targets.length < 3) {
      targets.push(nearby.splice(Math.floor(m.random() * nearby.length), 1)[0]);
    }
    if (targets.length > 1) {
      attack.volley = true;
      attack.name = heroes[u.id].volley;
      u.volleys++;
      u.volleyAt = m.t + 6 + m.random() * 4;
    }
  }
  const haste = empoweredTile(m, u, 0) ? 1.12 : 1;
  const start = m.t;
  const release = start + (attack.special ? 0.57 : attack.volley ? 0.51 : 0.39) / haste;
  const end = release + (attack.special ? 0.48 : 0.34) / haste;
  u.action = { ...attack, target, targets, start, release, end, released: false };
  if (attack.special) u.charge = 0;
  if (attack.kind === "heal") u.healReady = start + (u.id === 2 ? 2.45 : 3.35);
  // Change angle between attacks without pulling manually placed casters out of lane.
  if (!u.holdLine || u.reach === 17) u.drift = (m.random() - 0.5) * 17;
  const period = attack.special ? u.period : u.period * (1 - (u.gear?.haste || 0));
  u.next = start + (period * (0.84 + m.random() * 0.32) + (attack.special ? 0.22 : 0)) / haste;
  if (target !== u) u.dir = target.x > u.x ? 1 : -1;
  m.count++;
  arenaEvent(m, "start", u, target, u.action);
}

function arenaMove(u, dt, m) {
  const v = u.mark;
  const forward = v.x >= u.x ? 1 : -1;
  const hunt = u.id === 8 && u.charge >= 1;
  const melee = u.reach === 17;
  const d = arenaDistance(u, v);
  let x = u.x,
    y = u.y;
  if (melee || d > u.reach - 3) {
    // On approach, retain the home lane until the target is within striking distance.
    y = v.y + arenaBound(u.lane + u.drift - v.y, melee ? -9 : -16, melee ? 9 : 16);
    const dx = Math.sqrt(Math.max(0, (u.reach - 2.25) ** 2 - (y - v.y) ** 2));
    x = v.x - forward * dx;
  } else if (d < 25 && !u.holdLine) {
    x = v.x - forward * 25;
    y = u.lane + u.drift;
  } else {
    // Keep range and slowly re-form between casts.
    y = u.lane + u.drift;
  }
  let distance = Math.hypot(x - u.x, y - u.y);
  if (distance < 0.42) return;
  let speed = (hunt ? 53 : melee ? 25 : 16) * (empoweredTile(m, u, 0) ? 1.12 : 1);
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
  const gain = Math.min(
    to.max - to.hp,
    Math.round(value * (empoweredTile(m, to, 2) ? 1.18 : 1) * (m.t >= m.limit - 10 ? 0.45 : 1)),
  );
  if (!gain) return;
  to.hp += gain;
  if (from) from.healing += gain;
  arenaEvent(m, "heal", from, to, a, gain);
}

function arenaDamage(m, from, to, value, a, crit = false) {
  if (!to.hp) return 0;
  if (from?.gear?.execute && to.hp < to.max * 0.35) {
    value *= 1 + from.gear.execute;
    relicNotice(m, from, 3);
  }
  const power = Math.round(value * (empoweredTile(m, to, 1) ? 0.9 : 1));
  const block = Math.min(power, to.shield);
  to.shield -= block;
  to.absorbed += block;
  let damage = Math.min(to.hp, power - block);
  to.hp -= damage;
  if (from) from.damage += damage;
  arenaEvent(m, "hit", from, to, a, damage, crit);
  if (from?.gear?.drain && damage && from.hp < from.max) {
    const hp = from.hp;
    arenaHeal(m, from, from, damage * from.gear.drain, relics[1]);
    if (from.hp > hp) relicNotice(m, from, 1);
  }
  if (to.gear?.rescue && damage && to.hp && to.hp < to.max * 0.3) {
    arenaHeal(m, to, to, to.max * to.gear.rescue, relics[4]);
    to.gear.rescue = 0;
    to.rescueSpent = true;
    relicNotice(m, to, 4);
  }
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
  // Taper team support and cap Solar Flare’s total damage above three targets.
  const spread = a.targets?.length > 3 ? Math.sqrt(3 / a.targets.length) : 1;
  if (a.kind === "shield") {
    arenaShield(m, u, v, power * (0.68 + 1.12 / a.targets.length) * spread, a);
    return;
  }
  if (a.kind === "heal") {
    if (a.special && u.id === 11) v.frozenUntil = 0;
    arenaHeal(m, u, v, power * (a.special ? (u.id === 7 ? 1.45 * spread : 2.25) : u.id === 2 ? 1.1 : 0.9), a);
    return;
  }
  const crit = m.random() < (u.tier >= 4 ? 0.28 : 0.1);
  const frenzy = Math.max(0, m.t - m.limit + 10);
  let damage = power * 0.63 * (0.92 + m.random() * 0.16) * (crit ? 1.48 : 1);
  if (a.special) {
    if (u.id === 0 || u.id === 6) damage *= (u.id === 0 ? 2.26 : 2.42 * spread) / Math.sqrt(a.targets.length);
    else damage *= [0, 3, 1, 1.22, 1.64, 1, 0, 1, 3, 2.55, 1, 1][u.id];
  }
  if (a.volley && v !== a.target) damage *= 0.62;
  if (u.gear?.echo && !a.special && ++u.gear.hits % 4 === 0) {
    damage += u.atk * u.gear.echo;
    relicNotice(m, u, 5);
  }
  if (u.pairedAssassin && m.t < 3) damage *= 1.25;
  if (v.id === 5) damage *= 0.87;

  // Ramp late pressure gradually so sustain teams can still contest the first 30s.
  damage *= 1 + frenzy * (0.19 + 0.025 * frenzy);
  const dealt = arenaDamage(m, u, v, damage, a, crit);
  if (a.special && u.id === 4) arenaFreeze(m, u, v, 1.6, a);
  if (u.tier === 5 || (u.id === 3 && a.special))
    arenaHeal(m, u, u, dealt * ((u.tier === 5 ? 0.2 : 0) + (a.special && u.id === 3 ? 0.46 : 0)), a);
}

function arenaRelease(m, u, a) {
  a.released = true;
  m.onRelease?.(u,a);
  for (const v of a.targets) {
    if (!v.hp) continue;
    if ((a.kind === "melee" && v === a.target) || v === u) {
      arenaContact(m, u, v, a);
      if (u.id === 3 && a.special) m.echoes.push({ from: u, to: v, end: m.t + 0.21, a });
      continue;
    }
    const duration = arenaBound(arenaDistance(u, v) / 119, 0.16, 0.6);
    m.shots.push({
      from: u,
      to: v,
      kind: a.volley ? "bolt" : a.kind,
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
  if (m.result || m.pendingPower || m.powScene || dt <= 0) return;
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
    u.charge = Math.min(1, u.charge + (dt * (empoweredTile(m, u, 3) ? 1.22 : 1)) / u.chargeTime);
    if (u.frozenUntil > m.t) continue;
    if (u.action && m.t >= u.action.end) u.action = null;
    if (u.action) {
      if (!u.action.released && m.t >= u.action.release) releases.push([u, u.action]);
      continue;
    }
    u.mark = arenaTarget(m, u, teams[+!u.side]);
    u.dir = u.mark.x > u.x ? 1 : -1;
    arenaMove(u, dt, m);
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
  checkCaptains(m);
}

// Check the next captain only after the preceding effect lands. A knockout
// or freeze can cancel a rival who would otherwise cast on this tick.
function checkCaptains(m) {
  for (const u of m.fighters) {
    resolvePower(m, u);
    if (m.pendingPower) return;
  }
  finishArenaIfNeeded(m);
}

// A separate once-per-fight meter counts actual HP lost and restored.
const powers = [
  ["Meteor Choir", "Strike all enemies with falling stars.", 0.6],
  ["Forgeheart", "Sunder the closest enemy and gain a barrier.", 0.48],
  ["Second Spring", "Restore the two most wounded allies.", 0.64],
  ["Scarlet Encore", "Drain health from the weakest enemy.", 0.55],
  ["White Silence", "Freeze the two closest enemies for one second.", 0.6],
  ["First Light", "Shield the team and clear freezes.", 0.34],
  ["Daybreak", "Pierce the healthiest enemy and scorch the others.", 0.65],
  ["Rose Chorus", "Restore the team and clear freezes.", 0.62],
  ["Emerald Dive", "Strike the enemy farthest behind the front.", 0.5],
  ["Thunderhead", "Lightning hits the two strongest attackers.", 0.56],
  [
    "Breakwater",
    "Strike and stun the nearest rival for one second, then shield the weakest ally.",
    0.32,
  ],
  ["High Tide", "Heal the weakest ally and accelerate the whole team’s spell charge.", 0.6],
];
function resolvePower(m, u) {
  if (m.pendingPower || !u.captain || m.powSpent[+u.side]) return;
  if (!u.hp || u.powUsed || u.jump || u.frozenUntil > m.t || u.damage + u.healing < u.powGoal) return;
  const allies = m.fighters
    .filter((v) => v.hp && v.side === u.side)
    .sort((a, b) => a.hp / a.max - b.hp / b.max);
  const foes = m.fighters
    .filter((v) => v.hp && !v.jump && v.side !== u.side)
    .sort((a, b) => arenaDistance(a, u) - arenaDistance(b, u));
  if (!foes.length) return;
  const id = u.id;
  if ([2, 7, 11].includes(id) && allies[0].hp === allies[0].max) return;
  m.powSpent[+u.side] = true;
  u.powUsed = true;
  const a = {
    name: powers[id][0],
    kind: [5, 10].includes(id) ? "shield" : [2, 7, 11].includes(id) ? "heal" : "bolt",
    special: true,
    pow: true,
  };
  m.pendingPower = { from: u, to: u, allies, foes, type: "pow", ...a };
  arenaEvent(m, "pow", u, u, a);
  if (!m.cinematic) releasePower(m);
}
function releasePower(m) {
  if (!m.pendingPower) return;
  const a = m.pendingPower;
  m.pendingPower = null;
  const { from: u, allies, foes } = a;
  const id = u.id;
  u.powTime = m.t;
  const power = u.atk * (u.skill || 1);
  const hit = (v, x) => arenaDamage(m, u, v, power * x, a);
  switch (id) {
    case 0:
      foes.forEach((v) => hit(v, 1.55 / Math.sqrt(foes.length)));
      break;
    case 1:
      hit(foes[0], 1.45);
      arenaShield(m, u, u, power * 0.75, a);
      break;
    case 2:
      allies.slice(0, 2).forEach((v) => arenaHeal(m, u, v, power * 1.35, a));
      break;
    case 3: {
      const hp = hit(arenaWeakest(foes), 1.5);
      arenaHeal(m, u, u, hp * 0.6, a);
      break;
    }
    case 4:
      foes.slice(0, 2).forEach((v) => {
        hit(v, 0.65);
        arenaFreeze(m, u, v, 1, a);
      });
      break;
    case 5:
      allies.forEach((v) => {
        v.frozenUntil = 0;
        arenaShield(m, u, v, (power * 1.65) / Math.sqrt(allies.length), a);
      });
      break;
    case 6: {
      // Split the scorch budget across secondary targets on large boards.
      const scorch = 0.72 / Math.max(2, foes.length - 1);
      foes.sort((a, b) => b.hp - a.hp).forEach((v, j) => hit(v, j ? scorch : 1.5));
      break;
    }
    case 7:
      allies.forEach((v) => {
        v.frozenUntil = 0;
        arenaHeal(m, u, v, (power * 1.85) / Math.sqrt(allies.length), a);
      });
      break;
    case 9:
      foes
        .sort((a, b) => b.atk - a.atk)
        .slice(0, 2)
        .forEach((v) => hit(v, 1.05));
      break;
    case 10:
      hit(foes[0], 0.82);
      arenaFreeze(m, u, foes[0], 1, a);
      arenaShield(m, u, allies[0], power * 1.25, a);
      break;
    case 11:
      arenaHeal(m, u, allies[0], power * 1.75, a);
      allies.forEach((v) => (v.charge = Math.min(1, v.charge + 0.22)));
      break;
    case 8:
      hit(foes.sort((a, b) => (u.side ? a.x - b.x : b.x - a.x))[0], 1.95);
      break;
  }
}
const fields = [
  {
    name: "Crosswind",
    area: "Flanks",
    text: "+12% speed",
    detail: "Fighters on the outer lanes move and attack 12% faster.",
    icon: "zap",
    color: "#ffbf68",
  },
  {
    name: "Bastion",
    area: "Center",
    text: "−10% damage",
    detail: "Allies in the center strip take 10% less damage.",
    icon: "shield",
    color: "#6fdcff",
  },
  {
    name: "Sanctuary",
    area: "Home",
    text: "+18% healing",
    detail: "Allies in the home third receive 18% more healing.",
    icon: "heart",
    color: "#64efb4",
  },
  {
    name: "Conduit",
    area: "Advance",
    text: "+22% charge",
    detail: "Allies past midfield gain signature charge 22% faster.",
    icon: "sparkles",
    color: "#d9a1ff",
  },
];
function insideField(u, j) {
  const depth = u.side ? 100 - u.x : u.x;
  return j === 0
    ? Math.abs(u.y - 30) >= 10
    : j === 1
      ? Math.abs(u.x - 50) <= 15
      : j === 2
        ? depth <= 36
        : depth >= 50;
}
function empoweredTile(m, u, j) {
  const team = m.tactics[+u.side];
  return team.field === j && team.until > m.t && !u.jump && insideField(u, j);
}
const fieldCooldown = 20,
  fieldLimit = 2;
function fieldReady(m, side = false) {
  const team = m.tactics[+side];
  return !m.result && !m.pendingPower && !m.powScene && team.uses < fieldLimit && m.t >= team.readyAt;
}
function chooseTactic(m, side, chooseRank = null) {
  if (!fieldReady(m, side)) return;
  const allies = m.fighters.filter((u) => u.side === side && u.hp && !u.jump);
  const canHeal = allies.some((u) => [2, 3, 7, 11].includes(u.id) || u.tier === 5);
  const scores = [0, 0, 0, 0];
  for (const u of allies) {
    const threat = m.fighters.some((v) => v.hp && v.side !== side && v.mark === u);
    if (insideField(u, 0)) scores[0] += u.moving ? 1.3 : 0.8;
    if (insideField(u, 1)) scores[1] += threat ? 1.8 : 0.35;
    if (canHeal && insideField(u, 2)) scores[2] += Math.min(2, (1 - u.hp / u.max) * 4);
    if (insideField(u, 3) && u.charge < 0.94) scores[3] += 1 + u.charge;
  }
  const ranked = scores.map((_, j) => j).sort((a, b) => scores[b] - scores[a]);
  if (!scores[ranked[0]]) return;
  return ranked[chooseRank ? chooseRank(ranked.length) : 0];
}
function botOrders(m, side) {
  const team = m.tactics[+side];
  if (m.t < team.next) return;
  const j = chooseTactic(m, side);
  team.next = m.t + [1, 0.6, 0.35][m.difficulty];
  if (j === undefined) return;
  arenaOrder(m, j, side);
  team.next = team.readyAt;
  if (m.emit) m.emit({ type: "order", side, j });
}
function arenaOrder(m, j, side = false) {
  const team = m.tactics[+side];
  if (!fields[j] || !fieldReady(m, side)) return "";
  team.field = j;
  team.until = m.t + 5;
  team.uses++;
  team.readyAt = m.t + fieldCooldown;
  return fields[j].name + " · " + fields[j].area + " · 5s";
}

function arenaWand(m, type, empowered) {
  if (m.result || m.pendingPower || m.powScene) return;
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
