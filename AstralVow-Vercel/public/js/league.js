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
function leagueStanding() {
  const l = s.league,
    points = l.games + 2 * l.wins;
  const index = Math.min(divisions.length - 1, Math.floor(points / 9));
  // Each division starts above the last division's maximum, even after losing streaks.
  const level = Math.min(40, [9, 14, 20, 27, 34][index] + Math.floor((points - index * 9) / 3));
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
      ? `<p>${icon("gift")} Next promotion · ${s.lv.includes(0) ? "One random unowned fighter" : "3 bonus marks"}</p>`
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
    [8, 5, 1],
    [0, 4, 6],
    [8, 3, 7],
    [1, 5, 7],
    [10, 9, 4],
    [11, 1, 7],
    [9, 8, 11],
  ];
  s.enemy = teams[step % teams.length].slice(0, s.team.length);
  const { level } = leagueStanding();
  s.levels = s.enemy.map(() => level);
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
    details += " · Promoted to " + divisions[promoted];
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
 <small>Every recruit starts at Lv 1. Duplicates add one level up to Lv 5. Your permanent levels and mastery stay in League and Quick Duel.</small>${btn("Choose captain", "warHome()", true)}`,
  );
}
function crownPrize(rank, difficulty) {
  return Math.round([10000, 6500, 4000, 2100, 1200, 600, 300, 0][rank] * [0.75, 1, 1.35][difficulty]);
}
function crownStatus() {
  const losses = Object.values(war.history || {}).filter((h) => !h.win).length;
  return losses >= 3 ? "Vault broken" : fmt(war.vault || 0) + " banked · " + losses + "/3 losses";
}

// Select a complete team from rested recruits. Respect a manual edit after
// the recommendation by only doing this once when Auto planning starts.
function planTrio() {
  const pool = ids.filter((i) => s.lv[i] && s.energy[i] > 0);
  if (pool.length < 3) return;
  // Respect both the promised fighter and the teammate chosen to rest.
  if (s.team.includes(s.promised) && s.team.every((id) => pool.includes(id))) return;
  let best = -Infinity,
    choice = s.team;
  const values = pool.map((id) => stats(id).power);
  for (let i = 0; i < pool.length - 2; i++)
    for (let j = i + 1; j < pool.length - 1; j++)
      for (let k = j + 1; k < pool.length; k++) {
        const team = [pool[i], pool[j], pool[k]];
        if (pool.includes(s.promised) && !team.includes(s.promised)) continue;
        let score =
          values[i] +
          values[j] +
          values[k] +
          [4, 5].reduce((v, t) => v + 5000 * (traitMultiplier(team, t) - 1), 0);
        if (team.some(medic)) score += 1300;
        if (team.some((id) => id === 5 || id === 1 || id === 10)) score += 1050;
        if (team.some((id) => !frontline(id) && !medic(id))) score += 550;
        score += sum(
          [0.3, 0.55, 0.45].map((weight, index) => weight * (traitMultiplier(team, index) - 1) * score),
        );
        score += sum(
          team.map(
            (id) => (s.team.includes(id) ? 80 : 0) + Math.min(7, s.friends[id].benched || 0) * 12,
          ),
        );
        if (score > best) {
          best = score;
          choice = team;
        }
      }
  s.team = choice;
}
