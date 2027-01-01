"use strict";
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { compileFunction } = require("node:vm");
const { createHash } = require("node:crypto");

// Load the same trusted, headless scripts as the browser once per worker.
// Neither the code nor a path ever comes from a match participant.
const source = ["data/characters.js", "battle/engine.js"]
  .map(path => readFileSync(join(__dirname, "../public/js", path), "utf8")).join("\n");
const { heroes, traitMultiplier, initArena, arenaStep, arenaTick } =
  compileFunction(source + "\nreturn { heroes, traitMultiplier, initArena, arenaStep, arenaTick };")();

function inRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

// Ranked kits use the League level/mastery curves. No local inventory,
// boosts, moods or client-supplied combat attributes enter ranked matches.
function roster(team) {
  if (!Array.isArray(team) || team.length !== 3) throw new TypeError("Expected a trio");
  const ids = [];
  for (const member of team) {
    if (!inRange(member?.id, 0, heroes.length - 1) || ids.includes(member.id) ||
        !inRange(member.level, 1, 40) || !inRange(member.mastery, 0, 5))
      throw new TypeError("Invalid ranked fighter");
    ids.push(member.id);
  }
  const health = traitMultiplier(ids, 2);
  const attack = traitMultiplier(ids, 1);
  const skill = traitMultiplier(ids, 0);
  return team.map(({ id, level, mastery }, slot) => {
    const h = heroes[id];
    const hp = Math.round(Math.round(h.hp * (1 + 0.065 * level)) * health);
    const atk = Math.round(Math.round(h.atk * (1 + 0.07 * level) * (1 + 0.06 * mastery)) * attack);
    return { id, h, level, mastery, hp, max: hp, atk, skill, captain: slot === 0 };
  });
}

function teamPower(team) {
  const units = roster(team);
  const ids = units.map(u => u.id);
  const shield = traitMultiplier(ids, 5);
  const speed = traitMultiplier(ids, 4);
  const skill = 1 + 0.3 * (units[0].skill - 1);
  return Math.round(units.reduce((sum, u) =>
    sum + u.hp * 8 * shield + u.atk * 53 * speed + u.level * 40, 0) * skill);
}

function simulate(leftTeam, rightTeam, seed) {
  if (!Number.isSafeInteger(seed) && !(typeof seed === "string" && seed.length > 0))
    throw new TypeError("A server match seed is required");
  const teams = [roster(leftTeam), roster(rightTeam)];
  const bytes = createHash("sha256").update(String(seed)).digest();
  let state = bytes.readUInt32LE(0);
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);

  // Shuffle the engine home side independently of queue order. Canonicalize
  // first so reversing distinct entrants with the same seed mirrors the fight.
  const keys = teams.map(team => team.map(u => [u.id, u.level, u.mastery].join(":")).join(","));
  const swap = (keys[0] > keys[1]) !== Boolean(bytes[4] & 1);
  if (swap) teams.reverse();
  const fighters = teams.flat();
  fighters.forEach((u, k) => { u.side = k >= 3; u.k = k; });
  const m = initArena({ fighters, sim: true, difficulty: 1, random });
  if (swap) teams.reverse();
  const display = teams.flat();
  const frames = [];
  function snapshot() {
    frames.push({
      t: Math.round(m.t * 1000) / 1000,
      units: display.map(u => ({
        id: u.id, side: swap !== u.side,
        x: Math.round((swap ? 100 - u.x : u.x) * 10) / 10, y: Math.round(u.y * 10) / 10,
        hp: u.hp, max: u.max, shield: u.shield,
      })),
    });
  }
  snapshot();
  const ticksPerFrame = Math.round(0.5 / arenaTick);
  const limit = Math.ceil(m.limit / arenaTick) + 1;
  for (let tick = 1; !m.result && tick <= limit; tick++) {
    arenaStep(m, arenaTick);
    // Floating-point accumulation may require one last sub-millisecond timeout tick.
    if (m.result || (tick % ticksPerFrame === 0 && tick < limit - 1)) snapshot();
  }
  if (!m.result) throw new Error("Arena exceeded its tick budget");
  const [left, right] = teams.map(team => team.reduce((sum, u) => sum + u.hp / u.max, 0));
  const difference = left - right;
  // Do not award a double knockout or exact timeout tie to the defender.
  const winner = Math.abs(difference) < 1e-12 ? (bytes[5] & 1) ^ Number(swap) : Number(difference < 0);
  return {
    winner, margin: Math.max(1, Math.round(Math.abs(difference) * 100)),
    durationMs: Math.round(m.t * 1000), frames,
  };
}

module.exports = { teamPower, simulate };
