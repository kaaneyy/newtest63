const initial = {
  gold: 12500,
  gems: 1280,
  team: [0, 1, 2],
  lv: [12, 14, 11, 0, 0, 0, 0, 0, 0],
  energy: ids.map(() => 5),
  refill: 0,
  rating: 1000,
  wins: 0,
  loss: 0,
  enemy: [3, 5, 4],
  bot: 0,
  levels: [13, 12, 11],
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
s.friends ??= ids.map(() => ({
  value: 30,
  decay: now(),
  visit: 0,
  reward: 0,
  chat: 0,
  turn: 0,
  trained: 0,
}));
for (let a of s.friends) {
  a.records ??= [-1, -1];
}
let quickReady = false,
  inWar = false,
  delay = 0,
  war = s.war || null;
s.pairs ??= {};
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
const stats = (i, l = s.lv[i], own = true) => {
  let h = heroes[i],
    factor = own ? 1 + 0.03 * heirlooms(i) : 1,
    hp = Math.round(h.hp * (1 + l * 0.065) * factor * (own ? mood(i).hp : 1)),
    atk = Math.round(
      h.atk * (1 + l * 0.07) * factor * (own ? (1 + 0.06 * s.league.rank[i]) * mood(i).attack : 1),
    );
  return { hp, atk, power: hp * 8 + atk * 53 + l * 40 };
};
function power(r = false) {
  const team = r ? s.enemy : s.team;
  const hpBonus = traitMultiplier(team, 2),
    atkBonus = traitMultiplier(team, 1);
  const skillWeight = 1 + 0.3 * (traitMultiplier(team, 0) - 1);
  return Math.round(
    sum(
      team.map((id, j) => {
        const lv = r ? s.levels[j] : s.lv[id];
        const { hp, atk } = stats(id, lv, !r);
        return hp * 8 * hpBonus + atk * 53 * atkBonus + lv * 40;
      }),
    ) *
      skillWeight *
      (r || !s.boost ? 1 : 1.1),
  );
}
function save() {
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
  return `<button class="btn" onclick="exchangeRune()" ${s.league.marks < 3 ? "disabled" : ""}>Trade 3 League marks for 1 rune</button>`;
}
function exchangeRune() {
  if (match || inWar || s.league.marks < 3) return;
  s.league.marks -= 3;
  s.shards++;
  render();
  if (modal === "league") leagueHub();
  else market();
  chime([620, 830, 1046]);
  toast("Shared rune acquired");
}
