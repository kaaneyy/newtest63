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
// name, minimum level and mastery for each deployed fighter, win LP, loss LP, bonus marks, rival offset, subdivisions, rival keepsakes
const leagueTiers = [
  ["Unranked", 1, 0, 34, 0, 0, -2],
  ["Iron", 1, 0, 32, 8, 0, -1, true],
  ["Bronze", 3, 0, 30, 10, 0, 0, true],
  ["Silver", 6, 1, 28, 12, 1, 0, true],
  ["Gold", 10, 2, 26, 14, 2, 0, true],
  ["Platinum", 15, 2, 24, 16, 3, 1, true],
  ["Emerald", 20, 3, 23, 17, 3, 1, true],
  ["Diamond", 25, 4, 22, 18, 4, 1, true],
  ["Master", 30, 4, 21, 19, 4, 1, false, 1],
  ["Grandmaster", 35, 5, 20, 20, 4, 1, false, 1],
  ["Astral", 40, 5, 20, 20, 4, 1, false, 2],
].map(([name, level, mastery, gain, loss, bonus, offset, split, keepsakes = 0]) =>
  ({name, level, mastery, gain, loss, bonus, offset, split, keepsakes}));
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
function rivalTrainingLabel() {
  const { mastery, keepsakes } = divisions[s.league.division].tier;
  return "Mastery " + mastery + (keepsakes ? " · " + keepsakes + (keepsakes === 1 ? " keepsake" : " keepsakes") : "");
}
function divisionTrack(showMarks = false) {
  const {index, lp, tier, next, gate, missing, level} = leagueStanding();
  const requirement = gate && gate.level > 1
    ? `<small class="leagueGate">${icon(missing.length ? "lock" : "check")}
       Lv ${gate.level}${gate.mastery ? " · Mastery " + gate.mastery : ""} per fighter
       <strong>${missing.length ? "Upgrade " + missing.map(id => heroes[id].name).join(", ") : "Ready"}</strong></small>` : "";
  return `<div class="divisionTrack">
    <b>${icon("trophy")} ${divisionLabel()} · Lv ${index}</b>
    <small>${icon("swords")} Lv ${level} rivals${tier.mastery ? " · " + rivalTrainingLabel() : ""}</small>
    <div class="leagueMeter"><strong>${lp}${next ? " / 100" : ""} LP</strong>
      ${next ? '<progress aria-label="League points" max="100" value="' + lp + '"></progress><span>→ ' + next.name + '</span>' : "Top tier"}</div>
    ${requirement}
    <div class="leaguePayout">
      <span>Win <b>+${tier.gain} LP</b>${showMarks ? "<small>+" + leagueMarks(index, s.difficulty) + " marks</small>" : ""}</span>
      <span>Loss <b>${tier.loss ? "−" + tier.loss : 0} LP</b>${showMarks ? "<small>+2 marks</small>" : ""}</span>
    </div></div>`;
}
function leagueGuide() {
  const current = divisions[s.league.division].tier;
  return `<details class="leagueGuide"><summary>Tiers &amp; rewards</summary>
    <p>100 LP → promotion. LP stops at 0 on losses or forfeits. At 99 LP, meet the next tier’s minimums with every deployed fighter and win to advance.</p>
    <p>${icon("gift")} New tier · +2 runes · +3 marks</p>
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
  const record = l.qualified
    ? `<small>${l.wins} wins · ${l.games - l.wins} losses</small>`
    : `<small class="leagueUnlock">${icon("lock")} ${l.games}/3 matches → Quick Duel &amp; Cup</small>`;
  panel(
    "Star League",
    `<div class="leagueIntro">${divisionTrack(true)}${record}${leagueGuide()}</div>
 <button class="energyLink matchCost" onclick="energyHub()">
   ${icon("zap")}<span data-main-energy></span><small>1 energy · 1 stamina each</small>${icon("chevron-right")}
 </button>
 <div class="leagueActions">${btn(icon("swords") + " Plan match", "enterLeague()", true)}
 ${btn(icon("target") + " Training", "training()")}${btn("Mastery", "showMastery()")}</div>
 ${chestLink()}
 <div class="row between"><h3 id="masteryTitle" tabindex="-1">Mastery</h3><b>${s.shards} runes · ${l.marks} marks</b></div>${relicLink()}${exchangeButton()}<small>League &amp; Duel · +6% ATK, healing &amp; spells per rank</small>
 ${ids
   .filter((i) => s.lv[i])
   .map((i) => {
     const r = l.rank[i],
       cost = 3 * (r + 1);
     return `<div class="mastery" ${awayLock(i)} id="mastery${i}" tabindex="-1">${face(i)}<div><b>${rarityName(i)} · +${6 * r}%</b><small>${tierOf(i).name} · ${heroes[i].skill} · ${r}/5${s.friends[i].runes ? " · " + s.friends[i].runes + " personal" : ""}</small></div>
 <button class="btn" aria-label="${heroes[i].name} · ${r === 5 ? "Mastery maxed" : "Upgrade mastery to " + (r + 1) + " for " + cost + " marks"}" ${isAway(i) || r >= 5 || l.marks < cost ? "disabled" : ""} onclick="trainAbility(${i})">${r === 5 ? "Max" : cost + " marks"}</button></div>`;
   })
   .join("")}`,
    "league",
  );
}
function trainAbility(id) {
  const l = s.league,
    rank = l.rank[id],
    cost = 3 * (rank + 1);
  if (!s.lv[id] || isAway(id) || rank >= 5 || match || inWar || l.marks < cost) return;
  l.marks -= cost;
  l.rank[id]++;
  save();
  chime([523, 659, 880]);
  render();
  leagueHub();
}
function enterLeague() {
  if (globalThis.audienceDue?.(enterLeague)) return;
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
  const before = leagueStanding();
  const blocked = win && before.missing.length && before.lp + before.tier.gain >= 100 ? before : null;
  const detail = rewardLeague(win, m.difficulty, quit);
  if (!quit) prepareEncounter();
  $("game").classList.remove("fighting");
  homePage();
  panel(
    quit ? "League forfeit" : win ? "League victory" : "League defeat",
    `<div class="leagueNext">${btn("Next match", "enterLeague()", true)}${btn("Mastery", "showMastery()")}${btn("Home", "closePanel()")}</div>
     <div class="leagueSummary"><b>${detail}</b>${quit ? "" : `<span>+${gold} gold · +${gems} crystals</span>`}${divisionTrack()}</div>
     ${m.stashExpired ? "<p>League stash reset after five matches.</p>" : ""}
     ${m.drop!=null ? relicPrize(m.drop) : ""}
     ${encounterLink()}
     ${chestLink(m.seals)}
     ${relicLink()}
     <details class="leagueExtra"><summary>Battle report</summary>${matchReport(m)}</details>`, "battle-result",
  );
  if (!quit) globalThis.pipBattle?.(win, true, blocked);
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
  <small>Resets 00:00 UTC</small></div>`;
}
function tournamentGate() {
  if (s.league.qualified && (!war || war.complete) && !crownRemaining()) return pipCupLimit(!!war);
  if (!s.league.qualified) return leagueHub();
  if (war) return warHome();
  const first = crownPrize(0, s.difficulty);
  panel(
    "Crown Tournament",
    `<div class="leagueIntro crownIntro"><div class="crownBanner">${icon("trophy")}
 <small>${difficultyNames[s.difficulty]} · 7 rounds</small><h3>Champion’s prize</h3></div>
 <div class="cupPrize"><span>${coin} ${fmt(first.gold)} gold</span><span>${gem} ${first.gems} crystals</span><span>${first.runes} runes</span></div>
 <p>Win → bank ${crownBank} gold<br>Loss → −24 rating · smaller draft budget<br>3 losses → vault emptied</p></div>
 <small>Lv 1 start · 1 energy per round · No stamina</small>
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
  const pool = ids.filter((i) => s.lv[i] && !isAway(i) && s.energy[i] > 0);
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
