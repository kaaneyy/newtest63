// Existing saves keep unlocked modes. Only new profiles need the three placements.
s.league ??= {
  games: 0,
  wins: 0,
  marks: 0,
  rank: ids.map(() => 0),
  qualified: !!(war || s.wins || s.loss || s !== initial),
};
s.league.rank = ids.map((i) => s.league.rank?.[i] ?? 0);
s.difficulty ??= 1;
// Carry unfinished castle visits over to the new, unscored format.
for (const a of s.friends) {
  const pending = a.sessions?.findIndex(Boolean);
  if (pending >= 0 && a.records[pending] !== 3) a.memory ??= pending;
  delete a.sessions;
}
const difficultyNames = ["Relaxed", "Tactical", "Expert"];
let inLeague = false;
function difficultyLocked() {
  return !!(
    match ||
    inLeague ||
    inWar ||
    (war && !war.complete) ||
    !$("game").classList.contains("home")
  );
}
function difficultyPicker() {
  if (difficultyLocked())
    return `<small>${difficultyNames[war && !war.complete ? (war.difficulty ?? 1) : s.difficulty]} · Locked during play</small>`;
  return `<div class="difficulty" aria-label="Opponent difficulty">${difficultyNames.map((name, j) => `<button aria-pressed="${s.difficulty === j}" onclick="selectDifficulty(${j})">${name}</button>`).join("")}</div>`;
}
function selectDifficulty(j) {
  if (modal !== "settings" || difficultyLocked() || !Number.isInteger(j) || !difficultyNames[j]) return;
  s.difficulty = j;
  save();
  landing();
  settings();
}
// name, minimum level and mastery for each deployed fighter, win LP, loss LP, bonus marks, rival offset, subdivisions
const leagueTiers = [
  ["Unranked", 1, 0, 34, 0, 0, -2],
  ["Iron", 1, 0, 32, 8, 0, -1, true],
  ["Bronze", 3, 0, 30, 10, 0, 0, true],
  ["Silver", 6, 1, 28, 12, 1, 0, true],
  ["Gold", 10, 2, 26, 14, 2, 0, true],
  ["Platinum", 15, 2, 24, 16, 3, 1, true],
  ["Emerald", 20, 3, 23, 17, 3, 1, true],
  ["Diamond", 25, 4, 22, 18, 4, 1, true],
  ["Master", 30, 4, 21, 19, 4, 1],
  ["Grandmaster", 35, 5, 20, 20, 4, 1],
  ["Astral", 40, 5, 20, 20, 4, 1],
].map(([name, level, mastery, gain, loss, bonus, offset, split]) =>
  ({name, level, mastery, gain, loss, bonus, offset, split}));
const divisions = leagueTiers.flatMap(tier => {
  const parts = tier.split ? [" IV", " III", " II", " I"] : [""];
  return parts.map(part => ({name: tier.name + part, tier}));
});

// Preserve earned legacy tiers without replaying their promotion rewards.
function legacyDivision(l) {
  if (!l.games) return 0;
  const tier = ["Bronze", "Silver", "Gold", "Platinum", "Astral"][Math.min(4, Math.floor((l.games + 2 * l.wins) / 9))];
  return divisions.findIndex(d => d.tier.name === tier);
}
s.league.division ??= legacyDivision(s.league);
s.league.lp ??= 0;

function teamLevel() {
  return Math.max(1, Math.round(sum(s.team.map((id) => s.lv[id])) / s.team.length));
}
function leagueStanding() {
  const {division: index, lp} = s.league;
  const {tier} = divisions[index], next = divisions[index + 1];
  const gate = next && next.tier !== tier ? next.tier : null;
  const missing = gate ? s.team.filter(id => s.lv[id] < gate.level || s.league.rank[id] < gate.mastery) : [];
  const average = teamLevel();
  const level = Math.min(40, rivalCeiling(s.team, s.lv),
    Math.max(tier.level, average + tier.offset));
  return {index, lp, tier, next, gate, missing, level};
}
function divisionLabel(index = s.league.division) {
  const {name, tier} = divisions[index];
  return `<span class="divisionName" data-tier="${tier.bonus}">${name}</span>`;
}
function divisionTrack() {
  const {index, lp, tier, next, gate, missing, level} = leagueStanding();
  const requirement = gate && gate.level > 1
    ? `<small class="leagueGate">Each fighter needs Lv ${gate.level}${gate.mastery ? " · Mastery " + gate.mastery : ""}.
       ${missing.length ? "Upgrade " + missing.map(id => heroes[id].name).join(", ") : "Team ready"}${lp === 99 ? " · Win to promote once ready" : ""}</small>` : "";
  return `<div class="divisionTrack"><b>${icon("trophy")} ${divisionLabel()} · League Lv ${index}</b>
    <small>${next ? lp + " / 100 LP → " + next.name : lp + " LP · Top tier"}</small>
    ${next ? '<progress aria-label="League points" max="100" value="' + lp + '"></progress>' : ""}
    <small class="leagueGate">Lv ${level} rivals · Win +${tier.gain} LP · Loss −${tier.loss} LP</small>${requirement}</div>`;
}
function leagueGuide() {
  const current = divisions[s.league.division].tier;
  return `<details class="leagueGuide"><summary>League tiers &amp; requirements</summary>
    <p>Earn 100 LP to advance. Losses and forfeits stop at 0 LP. To enter a new tier, win with every deployed fighter meeting its requirements. Otherwise LP stops at 99.</p>
    ${leagueTiers.map(tier => `<div${tier === current ? ' aria-current="step"' : ""}>
      <b>${tier.name}${tier.split ? " IV–I" : ""}</b><span>Lv ${tier.level} · Mastery ${tier.mastery}</span>
    </div>`).join("")}</details>`;
}
function showMastery(id) {
  if (modal !== "league") leagueHub();
  const target = $(id == null ? "masteryTitle" : "mastery" + id);
  target.focus({preventScroll: true});
  target.scrollIntoView({block: "center"});
}
function leagueHub() {
  const l = s.league;
  const promotion =
    leagueStanding().next
      ? `<p>${icon("gift")} Next tier · 2 runes + 3 bonus marks</p>`
      : "";
  panel(
    "Star League",
    `<div class="leagueIntro"> ${divisionTrack()}
 ${l.qualified ? `<small>${l.wins} wins · ${l.games - l.wins} losses</small>` : `<p>${l.games}/3 matches to unlock Quick Duel and Crown Tournament</p>`}${promotion}<small>Win +${leagueMarks(leagueStanding().index, s.difficulty)} marks · Loss +2</small>${leagueGuide()}</div>
 <small>1 battle energy + 1 stamina per fighter</small>${energyLink()}
 <div class="leagueActions">${btn(icon("swords") + " Plan match", "enterLeague()", true)}
 ${btn(icon("target") + " Training", "training()")}${btn("Mastery", "showMastery()")}</div>
 ${sealPanel()}
 <div class="row between"><h3 id="masteryTitle" tabindex="-1">Mastery</h3><b>${s.shards} runes · ${l.marks} marks</b></div>${relicLink()}${exchangeButton()}<small>+6% attack, healing and spell power per rank in League and Quick Duel.</small>
 ${ids
   .filter((i) => s.lv[i])
   .map((i) => {
     const r = l.rank[i],
       cost = 3 * (r + 1);
     return `<div class="mastery" id="mastery${i}" tabindex="-1">${face(i)}<div><b>${rarityName(i)} · +${6 * r}%</b><small>${tierOf(i).name} · ${heroes[i].skill} · ${r}/5${s.friends[i].runes ? " · " + s.friends[i].runes + " personal" : ""}</small></div>
 <button class="btn" aria-label="${heroes[i].name} · ${r === 5 ? "Mastery maxed" : "Upgrade mastery to " + (r + 1) + " for " + cost + " marks"}" ${r >= 5 || l.marks < cost ? "disabled" : ""} onclick="trainAbility(${i})">${r === 5 ? "Max" : cost + " marks"}</button></div>`;
   })
   .join("")}`,
    "league",
  );
}
function trainAbility(id) {
  const l = s.league,
    rank = l.rank[id],
    cost = 3 * (rank + 1);
  if (!s.lv[id] || rank >= 5 || match || inWar || l.marks < cost) return;
  l.marks -= cost;
  l.rank[id]++;
  save();
  chime([523, 659, 880]);
  render();
  leagueHub();
}
function enterLeague() {
  if (globalThis.audienceDue?.()) return;
  if (match || inWar) return;
  inLeague = true;
  setLeagueRivals();
  go(false);
}
function setLeagueRivals() {
  const step = s.league.games;
  s.bot = step % bots.length;
  s.enemy = leagueRoster(step);
  syncRivalLevels(true);
}
function leagueRoster(step) {
  const teams = [
    [5, 6, 2],
    [5, 4, 7],
    [3, 6, 2],
    [8, 4, 1],
    [0, 4, 6],
    [8, 3, 7],
    [1, 5, 7],
    [10, 9, 4],
    [11, 1, 7],
    [9, 8, 11],
  ];
  return teams[step % teams.length].slice(0, s.team.length);
}
// Refresh on deployment as Auto or a manual reserve can change the team average.
function syncRivalLevels(league = inLeague) {
  const cap = Math.min(40, rivalCeiling(s.team, s.lv));
  if (league) {
    const { level } = leagueStanding();
    s.levels = s.enemy.map(() => Math.min(level, cap));
  } else {
    const level = teamLevel();
    const offset = Math.max(-1, Math.min(1, Math.trunc((s.rating - 1000) / 250)));
    s.levels = s.enemy.map((_, j) => Math.max(1, Math.min(cap, level + (j === 0 ? offset : 0))));
  }
}
// A loss pays the same on every difficulty. Changing difficulty cannot increase
// the return on deliberate losses. Use the difficulty frozen into the match.
const matchPurses = {
  league: { win: [600, 40], loss: [240, 16] },
  duel: { win: [800, 60], loss: [280, 20] },
  crown: { win: [400, 32], loss: [120, 8] },
};
function winReward(base, difficulty) {
  return Math.round(base * ([0.8, 1, 1.2][difficulty] ?? 1));
}
function fightReward(matchInfo, win, quit) {
  if (quit) return { gold: 0, gems: 0 };
  const purse = matchPurses[matchInfo.war ? "crown" : matchInfo.league ? "league" : "duel"];
  const bonus = s.decree === "trade" ? 1.25 : 1;
  const [gold, gems] = win ? purse.win : purse.loss;
  return win
    ? { gold: Math.round(bonus * winReward(gold, matchInfo.difficulty)), gems: winReward(gems, matchInfo.difficulty) }
    : { gold: Math.round(bonus * gold), gems };
}
function leagueMarks(division, difficulty) {
  return 3 + difficulty + divisions[division].tier.bonus;
}
function rewardLeague(win, difficulty, quit = false) {
  const l = s.league;
  const {index, tier, next, gate, missing, lp} = leagueStanding();
  if (quit || !win) l.lp = Math.max(0, lp - tier.loss);
  if (quit) return "No placement credit · −" + (lp - l.lp) + " LP";

  const marks = win ? leagueMarks(index, difficulty) : 2;
  l.games++;
  l.wins += Number(win);
  l.marks += marks;
  let details = "+" + marks + " marks";
  if (win) {
    l.lp += tier.gain;
    if (next && l.lp >= 100 && missing.length) {
      l.lp = 99;
      details += " · Promotion blocked at 99 LP";
    } else if (next && l.lp >= 100) {
      l.lp -= 100;
      l.division++;
      details += " · Promoted to " + next.name;
      if (gate) {
        s.shards += 2;
        l.marks += 3;
        details += " · +2 runes · +3 bonus marks";
      }
    } else details += " · +" + tier.gain + " LP";
  } else details += " · −" + (lp - l.lp) + " LP";
  if (!l.qualified && l.games >= 3) {
    l.qualified = true;
    details += " · Tournament & Quick Duel unlocked";
  }
  return details;
}
function leagueResult(win, quit, m, gold, gems) {
  const detail = rewardLeague(win, m.difficulty, quit);
  if (!quit) prepareEncounter();
  $("game").classList.remove("fighting");
  homePage();
  panel(
    quit ? "League forfeit" : win ? "League victory" : "League defeat",
    `<div class="leagueNext">${btn("Next match", "enterLeague()", true)}${btn("Mastery", "showMastery()")}${btn("Home", "closePanel()")}</div>
     <div class="leagueSummary"><b>${detail}</b>${quit ? "" : `<span>+${gold} gold · +${gems} crystals</span>`}${divisionTrack()}</div>
     ${m.stashExpired ? "<p>League stash reset after five matches.</p>" : ""}
     ${m.drop!=null ? (m.guaranteedRelic ? "Guaranteed · " : "") + relicPrize(m.drop) : ""}
     ${encounterLink()}
     <details class="leagueExtra"><summary>Rewards & relics · ${s.battleSeals || 0} seals</summary>${relicLink()}${sealPanel(m.seals)}</details>
     <details class="leagueExtra"><summary>Battle report</summary>${matchReport(m)}</details>`, "battle-result",
  );
}
function openDuel() {
  if (!s.league.qualified) return leagueHub();
  inLeague = false;
  scout();
  go(false);
}
const crownLimit = 2;
function crownRemaining() {
  return s.crownEntries?.date === summonDay()
    ? Math.max(0, crownLimit - s.crownEntries.used)
    : crownLimit;
}
function crownTickets() {
  const left = crownRemaining();
  return `<div class="crownTickets"><div>${[0, 1].map((i) => '<span class="' + (i < left ? "available" : "spent") + '">' + icon("crown") + "</span>").join("")}</div>
  <b>${left ? left + " of 2 entries left today" : "Both entries used today"}</b>
  <small>Two entries daily · Resets at midnight UTC</small></div>`;
}
function tournamentGate() {
  if (!s.league.qualified) return leagueHub();
  if (war) return warHome();
  const first = crownPrize(0, s.difficulty);
  panel(
    "Crown Tournament",
    `<div class="leagueIntro crownIntro"><div class="crownBanner">${icon("trophy")}
 <small>GRAND EVENT · ${difficultyNames[s.difficulty]}</small><h3>Eight covens. One crown.</h3></div>
 <b>Champion’s prize</b><p>${fmt(first.gold)} gold · ${first.gems} crystals · ${first.runes} runes</p>
 <p>Bank ${crownBank} gold per win. Each loss costs 24 rating and cuts your draft budget. Three losses empty the vault.</p></div>
 <small>7 rounds · All fighters start at Lv 1 · 1 battle energy per round · No stamina</small>
 ${crownTickets()}${crownRemaining() ? btn("Choose captain · 1 entry", "warHome()", true) : btn("Return", "gameBack()")}`,
    "crownGate",
  );
}
const crownBank = 300;
function crownPrize(rank, difficulty) {
  return {
    gold: winReward([3200, 2200, 1500, 1000, 700, 400, 200, 0][rank], difficulty),
    gems: [320, 200, 120][rank] ?? 0,
    runes: [4, 3, 2][rank] ?? 0,
  };
}
function crownStatus() {
  const losses = Object.values(war.history || {}).filter((h) => !h.win).length;
  return losses >= 3 ? "Vault broken" : fmt(war.vault || 0) + " banked · " + losses + "/3 losses";
}

// Evaluate every rested combination, including reserves. Keep slots on ties.
function planTrio(allowError = s.auto) {
  const pool = ids.filter((i) => s.lv[i] && s.energy[i] > 0);
  const size = Math.min(s.team.length, pool.length);
  const promise = pool.includes(s.promised);
  const options = Array.from(lineups(pool, size), (team) => ({
    team,
    score:
      lineupValue(team, power(false, team, true)) +
      team.filter((id) => s.team.includes(id)).length / 10000,
  })).sort((a, b) => b.score - a.score);
  const best = options[0].team;
  const eligible = promise ? options.filter((o) => o.team.includes(s.promised)) : options;
  // Preserve the accepted swap when possible, even the choice of who rests.
  const fixed = promise && s.team.includes(s.promised) && s.team.every((id) => pool.includes(id));
  const chosen = fixed ? s.team : eligible[rotationIndex(eligible, s.rotation, allowError)].team;
  const additions = chosen.filter((id) => !s.team.includes(id));
  s.team = s.team.map((id) => (chosen.includes(id) ? id : (additions.shift() ?? id)));
  if (s.auto && s.rotation && size === s.team.length && size > 1) {
    const next = nextCaptain(s.team, s.rotation);
    s.team = [next, ...s.team.filter(id => id !== next)];
  }
  if (inLeague) syncRivalLevels();
  leaguePlanKey = leagueRosterKey();
  // Leave any unfillable slots for the normal energy recovery prompt.
  if (
    promise &&
    size === s.team.length &&
    power(false, best) > power() &&
    power() < power(true) * rivalScale[s.difficulty]
  )
    return best;
}

// Reuse the decision shown during planning unless the legal roster or its strength changes.
let leaguePlanKey = "";
function leagueRosterKey() {
  return JSON.stringify([
    s.team,
    s.promised,
    s.rotation,
    s.streak,
    s.energy,
    s.lv,
    s.variants,
    s.league.rank,
    s.friends.map((_, id) => [mood(id).name, heirlooms(id)]),
  ]);
}
function acceptAutoSwap() {
  if (modal !== "auto-swap" || match || !inLeague || !s.auto) return;
  delete s.promised;
  closePanel();
  autoLineup(false);
  delay = 0;
  render();
}
