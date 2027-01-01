const reignSteps = rank => Math.min(5, rank || 0);
function startingResources(rank) {
  const scaled = amount => Math.round(amount * (10 + reignSteps(rank)) / 10);
  return {gold: scaled(12500), gems: scaled(1280), shards: scaled(2), mainEnergy: scaled(20)};
}
const freshState = (rank = 0) => ({
  ...startingResources(rank),
  team: [0, 1],
  lv: ids.map((i) => (i < 2 ? 1 : 0)),
  rating: 1000,
  wins: 0,
  loss: 0,
  enemy: [3, 5],
  bot: 0,
  levels: [1, 1],
  auto: false,
  sound: true,
  motion: true,
  arenaView: "classic",
  boost: 0,
});
const initial = freshState();
let s = initial,
  match = null,
  timer,
  ac,
  modal = "",
  swap = -1;
// Explicitly linked stories have a separate slot. Never load a linked save
// into the guest slot or automatically attach a guest save to a new account.
let storyKey = "astral-vow-1";
let storyLink = null;
try {
  if (globalThis.ASTRAL_ONLINE === true) {
    const link = JSON.parse(sessionStorage.getItem("astral-link"));
    if (link?.id && Number.isInteger(link.revision)) {
      const key = storyKey + ":" + link.id;
      if (localStorage.getItem(key)) {
        storyLink = link;
        storyKey = key;
      }
    }
  }
} catch {}
try {
  s = JSON.parse(localStorage.getItem(storyKey)) || initial;
} catch {}
if (s.arenaView === "overhead") s.arenaView = "3d";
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
const mainTick = 10 * 60000,
  fighterTick = 20 * 60000,
  awayThreshold = 2 * 3600000;
const loadedAt = now();
s.mainEnergy ??= 20;
s.mainClock ??= loadedAt;
s.lastActive ??= loadedAt;
s.nectar ??= 0;
// Old saves used a shared five-point bar. Carry over spent balances and elapsed time.
s.energy = ids.map((i) => {
  const old = s.energy?.[i];
  return old == null || (!s.recovery && old === 5) ? staminaCap(i) : Math.min(staminaCap(i), old);
});
s.recovery = ids.map((i) =>
  s.energy[i] === staminaCap(i)
    ? 0
    : s.recovery?.[i] || (s.refill ? s.refill - 5 * 3600000 : loadedAt) + fighterTick,
);
delete s.refill;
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
// Rivals train for the tier they occupy. Player upgrades never raise their bonuses.
function fighterTraining(i, own, league) {
  if (own) return { mastery: s.league.rank[i], keepsakes: heirlooms(i) };
  if (!league) return { mastery: 0, keepsakes: 0 };
  const { mastery, keepsakes } = divisions[s.league.division].tier;
  return { mastery, keepsakes };
}
const stats = (i, l = s.lv[i], own = true, league = inLeague) => {
  const { mastery, keepsakes } = fighterTraining(i, own, league);
  let h = heroes[i],
    variant = own && league ? 1 + variantBonus(i) / 100 : 1,
    factor = (1 + 0.03 * keepsakes) * (own ? 1 + 0.05 * reignSteps(s.reign) : 1),
    hp = Math.round(h.hp * (1 + l * 0.065) * factor * (own ? mood(i).hp : 1)),
    atk = Math.round(
      h.atk *
        variant *
        (1 + l * 0.07) *
        factor *
        (1 + 0.06 * mastery) *
        (own ? mood(i).attack : 1),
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
// Round down so the resource bar never advertises more than the player owns.
const compactAmount = new Intl.NumberFormat("en-US", {
  notation: "compact", maximumSignificantDigits: 3, roundingMode: "trunc",
});
function showBalance(id, label, amount) {
  const target = $(id), exact = fmt(amount);
  target.textContent = amount >= 100000 ? compactAmount.format(amount) : exact;
  const button = target.parentElement;
  if (button) {
    button.title = label + " · " + exact;
    button.setAttribute("aria-label", button.title);
  }
}
function save() {
  if (resettingSave) return;
  globalThis.checkHonors?.();
  globalThis.refreshProgressBadges?.();
  $("streak").innerHTML = icon("flame") + s.streak;
  $("streak").title = streakText();
  showBalance("coins", "Gold market", s.gold);
  showBalance("gems", "Crystal market", s.gems);
  updateEnergyUI();
  $("audio").innerHTML = icon(s.sound ? "volume-2" : "volume-x");
  $("audio").setAttribute?.("aria-pressed", String(s.sound));
  try {
    localStorage.setItem(storyKey, JSON.stringify(s));
    if (storyLink) globalThis.onlineArena?.saved();
  } catch {}
}
// mainClock is the last credited tick. Fighter clocks are the next due tick.
function recoverEnergy(time) {
  const before = s.mainEnergy;
  const cap = time - s.lastActive >= awayThreshold ? 40 : 20;
  const ticks = Math.max(0, Math.floor((time - s.mainClock) / mainTick));
  s.mainEnergy = Math.max(before, Math.min(cap, before + ticks));
  s.mainClock = s.mainEnergy >= cap ? time : s.mainClock + ticks * mainTick;
  let changed = before !== s.mainEnergy;
  for (const id of ids) {
    const due = s.recovery[id];
    if (!due || time < due) continue;
    const gained = 1 + Math.floor((time - due) / fighterTick);
    s.energy[id] += gained;
    s.recovery[id] += gained * fighterTick;
    clampStamina(id);
    changed = true;
  }
  s.lastActive = time;
  return changed;
}
function payForBattle(roster, spendStamina = inLeague) {
  if (
    match ||
    !roster.length ||
    new Set(roster).size !== roster.length ||
    !s.mainEnergy ||
    (spendStamina && roster.some((i) => !s.energy[i]))
  )
    return false;
  const time = now();
  if (s.mainEnergy >= 20) s.mainClock = time;
  s.mainEnergy--;
  if (!spendStamina) return true;
  for (const id of roster) {
    s.energy[id]--;
    s.recovery[id] ||= time + fighterTick;
  }
  return true;
}
function energyCount(id) {
  return `<span data-stamina="${id}">${s.energy[id]}/${staminaCap(id)}</span>`;
}
function updateEnergyUI() {
  const main = s.mainEnergy + "/" + (s.mainEnergy > 20 ? 40 : 20);
  document.querySelectorAll("[data-main-energy]").forEach((el) => {
    el.textContent = main;
    el.closest?.("#energyPill")?.setAttribute("aria-label", "Battle energy " + main + " and fighter stamina");
  });
  document.querySelectorAll("[data-stamina]").forEach((el) => {
    const id = +el.dataset.stamina;
    el.textContent = s.energy[id] + "/" + staminaCap(id);
  });
  document.querySelectorAll("[data-refill]").forEach((el) => {
    const id = +el.dataset.refill;
    const due = id < 0 ? (s.mainEnergy < 20 ? s.mainClock + mainTick : 0) : s.recovery[id];
    el.textContent = due
      ? "+1 in " +
        new Date(Math.ceil(Math.max(0, due - now()) / 1000) * 1000).toISOString().slice(14, 19)
      : "Full";
  });
}
let energySaved = 0,
  resettingSave = false;
function checkEnergy(force = false) {
  if (resettingSave || (document.hidden && !force)) return;
  const time = now();
  const changed = recoverEnergy(time);
  globalThis.tickGround?.(time);
  if (changed || force || time - energySaved >= 30000) {
    energySaved = time;
    save();
  } else updateEnergyUI();
  if (changed && modal === "energy") energySwap();
  if (changed && modal === "energyHub") energyHub();
  if (changed && inWar && !match && !war) paintWar();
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
  globalThis.unlockGrounds?.();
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
  else if (modal) market();
  chime([620, 830, 1046]);
  toast(count === 1 ? "Shared rune acquired" : "+" + count + " shared runes");
}
