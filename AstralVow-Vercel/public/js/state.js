const initial = {
  gold: 12500,
  gems: 1280,
  team: [0, 1],
  lv: ids.map((i) => (i < 2 ? 1 : 0)),
  energy: ids.map(() => 5),
  refill: 0,
  rating: 1000,
  wins: 0,
  loss: 0,
  enemy: [3, 5],
  bot: 0,
  levels: [1, 1],
  auto: false,
  sound: true,
  motion: true,
  shards: 2,
  boost: 0,
};
let s = initial,
  match = null,
  timer,
  ac,
  modal = "",
  swap = -1;
try {
  s = JSON.parse(localStorage.getItem("astral-vow-1")) || initial;
} catch {}
const day = 86400000,
  now = () => Date.now();
s.streak ??= 0;
s.gifts = gifts.map((_, j) => s.gifts?.[j] || 0);
s.shards ??= 0;
// Roster additions append by stable ID so existing saves keep their original progress.
s.lv = ids.map((i) => s.lv?.[i] ?? 0);
// Restore under-tiered recruits without demoting upgraded or awakened fighters.
s.variants = ids.map((i) => (s.lv[i] ? Math.max(baseTier(i), s.variants?.[i] ?? 0) : null));
// Pre-Deadly saves have a short draw history. Never count the same receipt again.
s.ultraCopies = ids.map((i) => {
  if (s.variants[i] === 3) return deadlyCopies;
  if (s.variants[i] !== 2) return 0;
  let count = s.ultraCopies?.[i];
  if (count == null) {
    const receipts = (s.summons?.history || []).filter((card) => card.id === i && card.tier === 2);
    // If the oldest visible copy was a duplicate, the original predates the log.
    const oldest = receipts.at(-1);
    count = receipts.length + Number(oldest?.fresh === false && oldest.upgraded === false);
  }
  if (count >= deadlyCopies) s.variants[i] = 3;
  return Math.min(deadlyCopies, Math.max(1, count));
});
function variantBonus(i) {
  return variantAttack[s.variants[i] ?? 0];
}
s.energy = ids.map((i) => s.energy?.[i] ?? 5);
s.friends = ids.map(
  (i) =>
    s.friends?.[i] ?? {
      value: 30,
      decay: now(),
      visit: 0,
      reward: 0,
      chat: 0,
      turn: 0,
      trained: 0,
    },
);
for (let a of s.friends) {
  a.records ??= [-1, -1];
}
let quickReady = false,
  inWar = false,
  delay = 0,
  war = s.war || null;
s.pairs ??= {};
// Each permanent level costs its destination level in runes.
function levelCost(id) {
  return s.lv[id] + 1;
}
const renameCost = 1000;
function teamName() {
  return s.teamName || "Your Coven";
}
function nameTeam(raw) {
  const name = raw.trim().replace(/\s+/gu, " ");
  if (!name || name.length > 18 || /[<>&"\u0000-\u001f]/u.test(name))
    return "Use 1–18 characters without <, >, & or double quotes.";
  if (name === teamName()) return "Enter a different name.";
  if (bots.some((bot) => bot.toLowerCase() === name.toLowerCase()))
    return "That name belongs to a rival.";
  const fee = s.teamName ? renameCost : 0;
  if (s.gold < fee) return "You need " + fmt(fee) + " gold.";
  s.gold -= fee;
  s.teamName = name;
  if (war) war.clubs[0].name = name;
  save();
  return "";
}
function unlockFighter(id) {
  if (s.lv[id]) return;
  s.lv[id] = 1;
  s.variants[id] = baseTier(id);
  if (s.team.length < 3 && !s.team.includes(id)) {
    s.team.push(id);
    if (inLeague) setLeagueRivals();
    else if (s.enemy.length < s.team.length) {
      s.enemy.push(pick(ids.filter((i) => !s.enemy.includes(i) && !s.team.includes(i))));
      s.levels.push(s.levels[0]);
    }
  }
}

s.speed ??= 1;
const bots = [
  "Nightshade",
  "Rose Knights",
  "Lunar Tide",
  "Dawn Chorus",
  "Starlace",
  "Void Sirens",
  "Silverwing",
  "Ember Court",
];
const stats = (i, l = s.lv[i], own = true, league = inLeague) => {
  let h = heroes[i],
    variant = own && league ? 1 + variantBonus(i) / 100 : 1,
    factor = own ? 1 + 0.03 * heirlooms(i) : 1,
    hp = Math.round(h.hp * (1 + l * 0.065) * factor * (own ? mood(i).hp : 1)),
    atk = Math.round(
      h.atk *
        variant *
        (1 + l * 0.07) *
        factor *
        (own ? (1 + 0.06 * s.league.rank[i]) * mood(i).attack : 1),
    );
  return { hp, atk, power: hp * 8 + atk * 53 + l * 40 };
};
function power(r = false, team = r ? s.enemy : s.team, league = inLeague) {
  const hpBonus = traitMultiplier(team, 2) * traitMultiplier(team, 5),
    atkBonus = teamAttack(team) * traitMultiplier(team, 4);
  const skillWeight = 1 + 0.3 * (traitMultiplier(team, 0) - 1);
  return Math.round(
    sum(
      team.map((id, j) => {
        const lv = r ? s.levels[j] : s.lv[id];
        const { hp, atk } = stats(id, lv, !r, league);
        return hp * 8 * hpBonus + atk * 53 * atkBonus + lv * 40;
      }),
    ) *
      skillWeight *
      (r || !s.boost ? 1 : 1.1),
  );
}
function save() {
  globalThis.refreshProgressBadges?.();
  $("streak").innerHTML = icon("flame") + s.streak;
  $("streak").title = streakText();
  $("coins").textContent = fmt(s.gold);
  $("gems").textContent = fmt(s.gems);
  $("audio").innerHTML = icon(s.sound ? "volume-2" : "volume-x");
  try {
    localStorage.setItem("astral-vow-1", JSON.stringify(s));
  } catch {}
}
function checkEnergy() {
  if (s.refill && Date.now() >= s.refill) {
    s.energy.fill(5);
    s.refill = 0;
    save();
    toast("All sorceresses recharged");
    if (!match) render();
    if (modal === "team") team(swap);
    if (modal === "energy") closePanel();
  }
  document
    .querySelectorAll(".remain")
    .forEach(
      (el) =>
        (el.textContent = s.refill
          ? new Date(Math.max(0, s.refill - Date.now())).toISOString().slice(11, 19)
          : "Ready"),
    );
}
setInterval(checkEnergy, 1000);

// A personal rune stays with its fighter. Spend it before touching the shared supply.
function runeCount(id) {
  return s.shards + (s.friends[id].runes || 0);
}
function spendRunes(id, cost) {
  if (runeCount(id) < cost) return false;
  const f = s.friends[id],
    personal = Math.min(cost, f.runes || 0);
  f.runes = (f.runes || 0) - personal;
  s.shards -= cost - personal;
  return true;
}
function advanceLevel(id) {
  if (s.lv[id] >= 40) return;
  s.lv[id]++;
  if (s.lv[id] === 40) s.friends[id].xp = 0;
}
function exchangeButton() {
  const count = Math.floor(s.league.marks / 3);
  const single = `<button class="btn" onclick="exchangeRune()" ${count < 1 ? "disabled" : ""}>3 marks → 1 rune</button>`;
  if (count < 2) return single;
  return `<div class="row">${single}<button class="btn gold" onclick="exchangeRune(${count})">${count * 3} marks → ${count} runes</button></div>`;
}
function exchangeRune(count = 1) {
  if (match || inWar || !Number.isSafeInteger(count) || count < 1 || s.league.marks < count * 3) return;
  s.league.marks -= count * 3;
  s.shards += count;
  render();
  if (modal === "league") leagueHub();
  else market();
  chime([620, 830, 1046]);
  toast(count === 1 ? "Shared rune acquired" : "+" + count + " shared runes");
}
