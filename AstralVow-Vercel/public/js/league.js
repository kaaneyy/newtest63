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
    return `<small>Difficulty locked · ${difficultyNames[war && !war.complete ? (war.difficulty ?? 1) : s.difficulty]} · Finish your game to change it.</small>`;
  return `<div class="difficulty" aria-label="Opponent difficulty">${difficultyNames.map((name, j) => `<button aria-pressed="${s.difficulty === j}" onclick="selectDifficulty(${j})">${name}</button>`).join("")}</div>`;
}
function selectDifficulty(j) {
  if (modal !== "settings" || difficultyLocked() || !Number.isInteger(j) || !difficultyNames[j]) return;
  s.difficulty = j;
  save();
  landing();
  settings();
}
const divisions = ["Bronze", "Silver", "Gold", "Platinum", "Astral"];
// Do not let high-level reserves set the opposition for a developing team.
function teamLevel() {
  return Math.max(1, Math.round(sum(s.team.map((id) => s.lv[id])) / s.team.length));
}
function leagueStanding() {
  const l = s.league,
    points = l.games + 2 * l.wins;
  const index = Math.min(divisions.length - 1, Math.floor(points / 9));
  const average = teamLevel();
  const level = Math.max(1, average - 2, Math.min(average, 1 + Math.floor(points / 6)));
  return { index, points, level };
}
function divisionTrack() {
  const { index, points, level } = leagueStanding();
  const last = index === divisions.length - 1;
  return `<div class="divisionTrack"><b>${icon("trophy")} ${divisions[index]} · Lv ${level} rivals</b><small>${last ? points + " points" : (points % 9) + " / 9 to " + divisions[index + 1]}</small><progress max="9" value="${last ? 9 : points % 9}"></progress></div>`;
}
function leagueHub() {
  const l = s.league;
  const recruit =
    leagueStanding().index < divisions.length - 1
      ? `<p>${icon("gift")} Next promotion · 2 runes + ${s.lv.includes(0) ? "One random unowned fighter" : "3 bonus marks"}</p>`
      : "<p>Top division · Find more fighters through Star Summon.</p>";
  panel(
    "Star League",
    `<div class="leagueIntro"><small>Season I · ${l.games} matches · ${l.wins} wins</small>
 ${divisionTrack()}${l.qualified ? "" : "<h3>" + l.games + " / 3 placements</h3>"}
 <p>${l.qualified ? "Battles award 3 division points for a win and 1 for a loss." : "Finish three matches to open Quick Duel and the Crown tournament."} Earn ${3 + s.difficulty} marks for a win or 2 for a loss. Forfeits earn nothing.</p>${recruit}</div>
 <div class="leagueActions">${btn(icon("target") + " Training", "training()")}${btn(icon("swords") + " Plan League match", "enterLeague()", true)}</div>
 <div class="row between"><h3>Ability mastery</h3><b>${s.shards} runes · ${l.marks} marks</b></div>${exchangeButton()}<small>Use personal runes first, then shared runes. Each rank permanently adds 6% to base attack, healing and spell strength in League and Quick Duel.</small>
 ${ids
   .filter((i) => s.lv[i])
   .map((i) => {
     const r = l.rank[i],
       cost = r + 1;
     return `<div class="mastery">${face(i)}<div><b>${heroes[i].name} · +${6 * r}%</b><small>${heroes[i].skill} · ${r}/5${s.friends[i].runes ? " · " + s.friends[i].runes + " personal" : ""}</small></div>
 <button class="btn" ${r >= 5 || runeCount(i) < cost ? "disabled" : ""} onclick="trainAbility(${i})">${r === 5 ? "Max" : cost + (cost === 1 ? " rune" : " runes")}</button></div>`;
   })
   .join("")}`,
    "league",
  );
}
function trainAbility(id) {
  const l = s.league,
    rank = l.rank[id],
    cost = rank + 1;
  if (!s.lv[id] || rank >= 5 || match || inWar || !spendRunes(id, cost)) return;
  l.rank[id]++;
  save();
  chime([523, 659, 880]);
  render();
  if (modal === "training") showPractice();
  else leagueHub();
}
function enterLeague() {
  if (match || inWar) return;
  inLeague = true;
  setLeagueRivals();
  go(false);
}
function setLeagueRivals() {
  const step = s.league.games;
  s.bot = step % bots.length;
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
  s.enemy = teams[step % teams.length].slice(0, s.team.length);
  syncRivalLevels(true);
}
// Refresh on deployment as Auto or a manual reserve can change the team average.
function syncRivalLevels(league = inLeague) {
  if (league) {
    const { level } = leagueStanding();
    s.levels = s.enemy.map(() => level);
  } else {
    const level = teamLevel();
    const offset = Math.max(-1, Math.min(1, Math.trunc((s.rating - 1000) / 250)));
    s.levels = s.enemy.map((_, j) => Math.max(1, Math.min(40, level + (j === 0 ? offset : 0))));
  }
}
function rewardLeague(win, difficulty) {
  const l = s.league;
  const marks = win ? 3 + difficulty : 2;
  const previous = leagueStanding().index;
  l.games++;
  l.wins += Number(win);
  l.marks += marks;
  let details = "+" + marks + " marks";
  const promoted = leagueStanding().index;
  if (promoted > previous) {
    s.shards += 2;
    details += " · Promoted to " + divisions[promoted] + " · +2 runes";
    const missing = ids.filter((id) => !s.lv[id]);
    if (missing.length) {
      const id = pick(missing);
      unlockFighter(id);
      details += " · Recruited " + heroes[id].name;
    } else {
      l.marks += 3;
      details += " · +3 roster bonus";
    }
  }
  if (!l.qualified && l.games >= 3) {
    l.qualified = true;
    details += " · Tournament & Quick Duel unlocked";
  }
  return details;
}
function leagueResult(win, quit, m, gold, gems) {
  const detail = quit ? "No placement credit" : rewardLeague(win, m.difficulty);
  if (!quit) prepareEncounter();
  $("game").classList.remove("fighting");
  homePage();
  panel(
    quit ? "League forfeit" : win ? "League victory" : "League defeat",
    `<div class="leagueIntro"><h3>${detail}</h3>${divisionTrack()}<p>+${gold} gold · +${gems} crystals · ${s.league.games} matches</p></div>${encounterLink()}${matchReport(m)}<div class="row">${btn("Mastery", "leagueHub()")}${btn("Home", "closePanel()")}${btn("Next match", "enterLeague()", true)}</div>`,
  );
}
function openDuel() {
  if (!s.league.qualified) return leagueHub();
  inLeague = false;
  scout();
  go(false);
}
function tournamentGate() {
  if (!s.league.qualified) return leagueHub();
  if (war) return warHome();
  panel(
    "Crown Tournament",
    `<div class="leagueIntro crownIntro">${icon("trophy")}<small>Seven rounds · Eight covens · ${difficultyNames[s.difficulty]}</small><h3>The Moonveil Crown</h3>
 <p>Each victory banks 800 gold in the vault. Lose three times and the vault shatters. A loss also costs 24 rating and reduces your next draft budget.</p>
 <p>Finish first for ${fmt(crownPrize(0, s.difficulty))} bonus gold, 600 crystals and 3 runes. Podium finishes earn crystals and runes. Keep playing all seven rounds even if the vault breaks.</p></div>
 <small>All fighters are available as captains. Each duplicate adds one level. Everyone shares the same round caps of Lv 1, 2, 2, 3, 3, 4 and 5. Your permanent levels and mastery stay in League and Quick Duel.</small>${btn("Choose captain", "warHome()", true)}`,
  );
}
function crownPrize(rank, difficulty) {
  return Math.round([10000, 6500, 4000, 2100, 1200, 600, 300, 0][rank] * [0.75, 1, 1.35][difficulty]);
}
function crownStatus() {
  const losses = Object.values(war.history || {}).filter((h) => !h.win).length;
  return losses >= 3 ? "Vault broken" : fmt(war.vault || 0) + " banked · " + losses + "/3 losses";
}

// Evaluate every rested combination, including reserves. Keep slots on ties.
function planTrio() {
  const pool = ids.filter((i) => s.lv[i] && s.energy[i] > 0);
  const size = Math.min(s.team.length, pool.length);
  const promise = pool.includes(s.promised);
  let best,
    promised,
    high = -1,
    reserved = -1;
  for (const team of lineups(pool, size)) {
    const score =
      lineupValue(team, power(false, team)) + team.filter((id) => s.team.includes(id)).length / 10000;
    if (score > high) {
      high = score;
      best = team;
    }
    if (promise && team.includes(s.promised) && score > reserved) {
      reserved = score;
      promised = team;
    }
  }
  // Preserve the accepted swap when possible, even the choice of who rests.
  if (promise && s.team.includes(s.promised) && s.team.every((id) => pool.includes(id)))
    promised = s.team;
  const chosen = promised || best;
  const additions = chosen.filter((id) => !s.team.includes(id));
  s.team = s.team.map((id) => (chosen.includes(id) ? id : (additions.shift() ?? id)));
  if (inLeague) syncRivalLevels();
  // Leave any unfillable slots for the normal energy recovery prompt.
  if (
    promised &&
    size === s.team.length &&
    power(false, best) > power() &&
    power() < power(true) * rivalScale[s.difficulty]
  )
    return best;
}

function acceptAutoSwap() {
  if (modal !== "auto-swap" || match || !inLeague || !s.auto) return;
  delete s.promised;
  closePanel();
  autoLineup();
  delay = 0;
  render();
}
