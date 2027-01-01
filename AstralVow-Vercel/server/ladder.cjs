"use strict";
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { compileFunction } = require("node:vm");

// Use the shipped promotion gates and rewardLeague verbatim. Compile trusted
// repository files once. Every invocation gets a private, short-lived save.
const source = ["data/characters.js", "league.js"]
  .map(file => readFileSync(join(__dirname, "../public/js", file), "utf8")).join("\n");
const rules = compileFunction(
  "const sum = xs => xs.reduce((n, x) => n + x, 0);\n" + source +
  "\nreturn { divisions, ids, leagueStanding, rewardLeague };", ["s"]);
const { divisions, ids } = rules({ friends: [], league: { division: 0 } });

function divisionName(index) {
  if (!Number.isInteger(index) || !divisions[index]) throw new RangeError("Invalid division");
  return divisions[index].name;
}

function validRank({ division, lp }) {
  return Number.isInteger(division) && !!divisions[division] &&
    Number.isSafeInteger(lp) && lp >= 0 && (lp < 100 || division === divisions.length - 1);
}

// Return gains for this settlement, never client-provided inventory balances.
function advance({ division, lp }, team, won) {
  if (!validRank({ division, lp }) || typeof won !== "boolean") throw new RangeError("Invalid result");
  if (!Array.isArray(team) || team.length !== 3 ||
      !team.every(f => f && ids.includes(f.id) && Number.isInteger(f.level) && f.level >= 1 &&
        f.level <= 40 && Number.isInteger(f.mastery) && f.mastery >= 0 && f.mastery <= 5) ||
      new Set(team.map(f => f.id)).size !== team.length) throw new RangeError("Invalid deployed team");
  const league = { division, lp, rank: [], marks: 0, games: 0, wins: 0 };
  const s = { league, friends: [], shards: 0, team: team.map(f => f.id), lv: [] };
  for (const fighter of team) {
    s.lv[fighter.id] = fighter.level;
    league.rank[fighter.id] = fighter.mastery;
  }
  const game = rules(s);
  const before = game.leagueStanding();
  game.rewardLeague(won, 1); // Both players use Tactical, regardless of offline difficulty.
  return {
    division: league.division, lp: league.lp, marks: league.marks, shards: s.shards,
    blocked: won && before.missing.length > 0 && lp + before.tier.gain >= 100,
  };
}

const windows = [
  { wait: 0, lp: 50, percent: 10 },
  { wait: 30000, lp: 75, percent: 15 },
  { wait: 60000, lp: 100, percent: 20 },
];
const validId = id => (typeof id === "string" && id.trim().length > 0) || Number.isSafeInteger(id);

// Queue snapshots come from the server. Neither a long-waiting outlier nor
// a chain of individually close neighbors can relax another player's limits.
function findGroup(queue, now) {
  const mode = queue[0]?.mode;
  if ((mode !== "cup" && mode !== "league") || !Number.isFinite(now)) return [];
  const seats = mode === "cup" ? 8 : 2;
  const seen = new Set(), players = [];
  for (const entry of queue) {
    if (!entry || entry.mode !== mode || !validId(entry.id) || seen.has(String(entry.id)) ||
        !validRank(entry) || !Number.isFinite(entry.power) || entry.power <= 0 ||
        !Number.isFinite(entry.joinedAt) || entry.joinedAt > now) continue;
    seen.add(String(entry.id));
    const limit = windows.findLast(w => now - entry.joinedAt >= w.wait);
    players.push({ entry, rank: entry.division * 100 + entry.lp, limit });
  }
  if (players.length < seats) return [];
  players.sort((a, b) => a.entry.joinedAt - b.entry.joinedAt);

  // In League take the longest-waiting matchable player and their closest
  // opponent. Normalize LP gap and relative power gap by their hard limits.
  if (seats === 2) {
    for (let i = 0; i < players.length; i++) {
      const a = players[i];
      let best, score = Infinity;
      for (let j = i + 1; j < players.length; j++) {
        const b = players[j], limit = b.limit; // The newer ticket has the narrower window.
        const gap = Math.abs(a.rank - b.rank);
        if (gap > limit.lp) continue;
        const low = Math.min(a.entry.power, b.entry.power);
        const delta = Math.abs(a.entry.power - b.entry.power);
        if (delta * 100 > low * limit.percent) continue;
        const distance = gap / 100 + 5 * delta / low;
        if (distance < score) {
          best = b;
          score = distance;
        }
      }
      if (best) return [a.entry, best.entry];
    }
    return [];
  }

  // Enumerate possible group LP floors. Inside each LP band, any eight
  // compatible players imply a compatible contiguous window in power order.
  // This avoids searching all combinations or filling vacancies with bots.
  players.sort((a, b) => a.entry.power - b.entry.power);
  let best = [], oldest = Infinity, score = Infinity;
  for (const limit of windows) {
    const pool = players.filter(p => p.limit.wait >= limit.wait);
    if (pool.length < seats) break;
    for (const floor of new Set(pool.map(p => p.rank))) {
      const band = pool.filter(p => p.rank >= floor && p.rank <= floor + limit.lp);
      for (let i = 0; i + seats <= band.length; i++) {
        const low = band[i].entry.power, delta = band[i + seats - 1].entry.power - low;
        if (delta * 100 > low * limit.percent) continue;
        let first = Infinity, min = Infinity, max = -Infinity;
        for (let j = i; j < i + seats; j++) {
          first = Math.min(first, band[j].entry.joinedAt);
          min = Math.min(min, band[j].rank);
          max = Math.max(max, band[j].rank);
        }
        const distance = (max - min) / 100 + 5 * delta / low;
        if (first < oldest || (first === oldest && distance < score)) {
          oldest = first;
          score = distance;
          best = band.slice(i, i + seats).map(p => p.entry);
        }
      }
    }
  }
  return best;
}

// Circle method. Alternate seats by cyclic distance so everyone starts on
// each side three or four times during the seven rounds.
function schedule(ids) {
  if (![2, 8].includes(ids.length) || !ids.every(validId) ||
      new Set(ids.map(String)).size !== ids.length) throw new RangeError("Expected two or eight distinct players");
  const ring = ids.map((_, index) => index);
  const rounds = [];
  for (let round = 0; round < ids.length - 1; round++) {
    const pairs = [];
    for (let i = 0; i < ids.length / 2; i++) {
      const a = ring[i], b = ring[ids.length - i - 1];
      const gap = (b - a + ids.length) % ids.length;
      const left = gap < ids.length / 2 || (gap === ids.length / 2 && a < b);
      pairs.push(left ? [ids[a], ids[b]] : [ids[b], ids[a]]);
    }
    rounds.push(pairs);
    ring.splice(1, 0, ring.pop());
  }
  return rounds;
}

module.exports = { findGroup, schedule, advance, divisionName };
