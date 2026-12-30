// The free and crystal draws share one rarity table. All rewards settle before the animation.
const summonTiers = [
  { name: "Common", rate: 70, color: "#ffffff" },
  { name: "Epic", rate: 25, color: "#66bdff" },
  { name: "Ultra rare", rate: 5, color: "#ffcf60" },
];
// Deadly is an awakening, never a fourth result on the reel.
const deadlyTier = { name: "Deadly", color: "#c7adff" };
const tierOf = (id) => (s.variants[id] === 3 ? deadlyTier : summonTiers[s.variants[id] ?? 0]);
function rarityName(id, tier = s.variants[id] ?? baseTier(id)) {
  const label = tier === 3 ? deadlyTier.name : summonTiers[tier].name;
  const name = heroes[id].name;
  return `<span class="rarityName rarity${tier}${s.motion ? " shimmering" : ""}" title="${label}" aria-label="${name}, ${label}">${name}</span>`;
}
function deadlyHint(id) {
  if (s.variants[id] === 3) return "";
  const count = s.ultraCopies[id];
  return `<details class="deadlyHint"><summary><span>☾ Deadly</span> ${count}/${deadlyCopies} Ultra Rare</summary><p>Draw ${heroes[id].name} as Ultra Rare five times to awaken Deadly. +20% League ATK over Common.</p></details>`;
}
const summonDay = () => Math.floor(now() / day);
function dailyReady() {
  return (s.lastFreeDay ?? -1) < summonDay();
}
function dailyText() {
  return dailyReady()
    ? icon("gift") + " Free summon"
    : "Free in " + new Date(day - (now() % day)).toISOString().slice(11, 19);
}
let lastCalendarDay = summonDay();
function refreshDaily() {
  if (lastCalendarDay !== summonDay()) {
    lastCalendarDay = summonDay();
    if (modal === "crownLimit") closePanel();
    if (modal === "crownGate") tournamentGate();
    if (inWar && !match && (!war || war.complete)) paintWar();
    if (!inWar && !match && $("game").classList.contains("home")) landing();
  }
  globalThis.refreshJobs?.();
  globalThis.refreshStore?.();
  if ($("game").classList.contains("map")) refreshLandmarks();
  const badge = $("freeBadge");
  if (badge) badge.hidden = !dailyReady();
  const free = $("dailyPull");
  if (modal === "summon" && free) {
    if (free.disabled || !dailyReady()) free.innerHTML = dailyText();
    free.disabled = !dailyReady();
  }
}
setInterval(refreshDaily, 1000);
const drawSizes = [1, 3, 5, 10, 50];
const drawPrice = 160;
const packBonus = (count) => (count === 50 ? 5 : count === 10 ? 1 : 0);
const epicLimit = 40,
  ultraLimit = 200;
function summonLedger() {
  const book = (s.summons ??= { epic: 0, ultra: 0, history: [] });
  delete book.wish; // Retire the selected fighter from older saves.
  return book;
}
function summonRates() {
  const { epic, ultra } = summonLedger();
  if (ultra >= ultraLimit - 1) return [0, 0, 100];
  // If both would be due on the following card, deliver Epic one card early.
  if (epic >= epicLimit - 1 || (epic === epicLimit - 2 && ultra === ultraLimit - 2)) return [0, 100, 0];
  return summonTiers.map((t) => t.rate);
}
function spinStrip() {
  const strip = shuffle(
    summonTiers.flatMap((t, tier) =>
      Array.from({ length: (t.rate * 40) / 100 }, () => ({ id: pick(summonPools[tier]), tier })),
    ),
  );
  const start = 4;
  const rates = summonRates();
  const eligible = strip.map((card, i) => (rates[card.tier] ? i : -1)).filter((i) => i >= 0);
  const slot = pick(eligible);
  const finish = strip.length + slot + (slot < start ? strip.length : 0);
  const landing = finish + (Math.random() - 0.5) * 0.68;
  const cards = Array.from({ length: finish + 6 }, (_, i) => strip[i % strip.length]);
  return { cards, start, landing };
}
function reelCards(cards) {
  return cards
    .map(
      ({ id, tier }) =>
        `<div class="reelCell" data-id="${id}" style="--tone:${summonTiers[tier].color}"><div>${face(id)}<span><small>${summonTiers[tier].name}</small><b>${heroes[id].name}</b></span></div></div>`,
    )
    .join("");
}
function reelMarkup(cards, position) {
  return `<div class="reelWindow" aria-hidden="true"><div class="reelStrip" style="--offset:${-position - 0.5}">${reelCards(cards)}</div><i class="needle"></i></div>`;
}
function spinSummon() {
  const { index, free, rewards } = reveal,
    prize = rewards[index];
  const { cards, start, landing } = prize.spin;
  const batch = rewards.length > 1;
  panel(
    free
      ? "Daily gift"
      : batch
        ? (rewards[index].bonus ? "Bonus " : "Summon ") + (index + 1) + " / " + rewards.length
        : "Star Summon",
    `<section class="reelScene">${gateDial()}
 ${reelMarkup(cards, start)}
 <div class="reelResult" role="status"></div>
 </section><div class="row">${batch ? btn("Show all", "summonSummary()") : ""}${btn("Skip", "stopSummon()", true)}</div>`,
    "rolling",
  );
  const scene = $("panel").querySelector(".reelScene"),
    strip = scene.querySelector(".reelStrip");
  const moving = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const duration = moving ? (batch ? 2400 : 3450) : 0;
  let last = start;
  const begin = performance.now();
  function frame(t) {
    if (!scene.isConnected || modal !== "rolling" || scene.classList.contains("landed")) return;
    const p = duration ? Math.max(0, Math.min(1, (t - begin) / duration)) : 1;
    const offset = landing - (landing - start) * Math.pow(1 - p, 3);
    strip.style.setProperty("--offset", -offset - 0.5);
    if (Math.round(offset) !== last) {
      last = Math.round(offset);
      uiCue("reel", p);
    }
    if (p < 1) requestAnimationFrame(frame);
    else stopSummon();
  }
  if (moving) sample("draw", 0.48, 1.2);
  requestAnimationFrame(frame);
}
function stopSummon() {
  if (modal !== "rolling") return;
  const scene = $("panel").querySelector(".reelScene");
  if (scene.classList.contains("landed")) return revealFighter();
  const { spin, id, result } = reveal.rewards[reveal.index],
    t = summonTiers[reveal.rewards[reveal.index].tier];
  const strip = scene.querySelector(".reelStrip");
  strip.style.setProperty("--offset", -spin.landing - 0.5);
  strip.children[Math.round(spin.landing)].classList.add("winner");
  scene.style.setProperty("--tone", t.color);
  scene.classList.add("landed");
  scene.querySelector(".reelResult").innerHTML = `<b>${heroes[id].name}</b> · ${result}`;
  $("panel").querySelector('[onclick="stopSummon()"]').textContent = "Reveal";
  thump(0.75);
  uiCue("land");
  setTimeout(() => {
    if (scene.isConnected && modal === "rolling") revealFighter();
  }, 1050);
}
function summonReward(id, free, tier = baseTier(id)) {
  if (!Number.isInteger(tier) || !summonTiers[tier] || tier < baseTier(id))
    throw new RangeError("Invalid draw tier");
  const level = s.lv[id];
  const previous = s.variants[id] ?? 0;
  const copies = (s.ultraCopies ??= ids.map((i) => (s.variants[i] === 2 ? 1 : 0)));
  const progress = tier === 2 && previous < 3;
  if (progress) copies[id] = Math.min(deadlyCopies, copies[id] + 1);
  const awakened = progress && copies[id] === deadlyCopies;
  const upgraded = awakened || (!!level && tier > previous);
  let result;
  if (!level) {
    unlockFighter(id);
    result = "New fighter · Lv 1";
  } else if (awakened) {
    result = "Deadly awakened";
  } else if (upgraded) {
    result = summonTiers[previous].name + " → " + summonTiers[tier].name;
  } else if (free && level < 40 && !globalThis.lessonFor?.(id)) {
    const cost = levelCost(id);
    s.friends[id].runes = (s.friends[id].runes || 0) + cost;
    spendRunes(id, cost);
    advanceLevel(id);
    result = "Daily level · Lv " + level + " → " + s.lv[id] + vaultLevelNotice(id);
  } else {
    s.shards++;
    result = "Duplicate · +1 shared rune";
  }
  if (progress && !awakened) result += " · Deadly " + copies[id] + "/" + deadlyCopies;
  s.variants[id] = awakened ? 3 : level ? Math.max(previous, tier) : tier;
  if (s.energy) clampStamina(id);
  return { id, tier, result, upgraded, awakened, fresh: !level };
}
function drawSummons(count, free = false) {
  if (match || inWar || !drawSizes.includes(count)) return [];
  if (free) {
    if (count !== 1 || !dailyReady()) return [];
    s.lastFreeDay = summonDay();
  } else {
    const price = drawPrice * count;
    if (s.gems < price) return [];
    s.gems -= price;
  }
  const book = summonLedger();
  const rewards = Array.from({ length: count + packBonus(count) }, (_, index) => {
    const spin = spinStrip();
    const { id, tier } = spin.cards[Math.round(spin.landing)];
    const reward = summonReward(id, free, tier);
    if (index >= count) reward.bonus = true;
    book.epic = tier === 1 ? 0 : book.epic + 1;
    book.ultra = tier === 2 ? 0 : book.ultra + 1;
    book.history.unshift({ ...reward, free, pack: !free });
    return { ...reward, spin };
  });
  book.history.splice(55);
  save();
  return rewards;
}
function gateDial() {
  const ring = Array.from(
    { length: 36 },
    (_, k) => `<path transform="rotate(${10 * k} 100 100)" d="M100 6v${k % 3 ? 3 : 7}"/>`,
  ).join("");
  return `<svg class="gateDial" viewBox="0 0 200 200" aria-hidden="true" stroke="currentColor" fill="none" stroke-width=".65"><circle cx="100" cy="100" r="97"/><circle cx="100" cy="100" r="94"/><circle cx="100" cy="100" r="81"/>${ring}
 <path d="M100 19 148 166 23 75 177 75 52 166Z"/>
 ${[0, 72, 144, 216, 288].map((r) => `<path transform="rotate(${r} 100 100)" d="M100 12 104 19 100 26 96 19Z" fill="currentColor"/>`).join("")}</svg>`;
}
function summonHistory() {
  const { history } = summonLedger();
  panel(
    "Summon history",
    history.length
      ? `<small>Last ${history.length} draws · Newest first</small>
    <div class="drawList">${history
      .map(({ id, result, free, pack, bonus, awakened, tier = baseTier(id) }) => {
        // Keep the old receipt without displaying an impossible rarity or inventing a new draw.
        const legacy = tier < baseTier(id);
        const label = legacy ? "Legacy draw" : summonTiers[tier].name;
        const name = legacy ? heroes[id].name : rarityName(id, awakened ? 3 : tier);
        return `<button onclick="profile(${id})" style="--tier:${legacy ? "#bdb9ce" : summonTiers[tier].color}">${face(id)}<span><small>${free ? "Daily" : bonus ? "Bonus" : pack ? "Pack" : "Crystal"} · ${label}</small><h3>${name}</h3></span><strong>${legacy && result.includes("→") ? "Previous draw" : result}</strong></button>`;
      })
      .join("")}</div>`
      : "<p>No summons recorded yet.</p>",
    "summonHistory",
    summonHistory,
  );
}
function summon() {
  panel(
    "Star Summon",
    `<div class="summonHall ${s.motion ? "animating" : ""}">
 <section class="reelScene preview">${gateDial()}${reelMarkup(
   [7, 4, 6, 0, 9, 11, 10, 8, 3, 5, 1, 2].map((id) => ({ id, tier: baseTier(id) })),
   5,
 )}</section>
 <div class="summonActions">
 <div class="drawStatus"><span aria-label="${s.gems} crystals">${gem}${fmt(s.gems)}</span>
 <button id="dailyPull" onclick="pull(1,true)" ${dailyReady() ? "" : "disabled"}>${dailyText()}</button></div>
 <div class="drawButtons" role="group" aria-label="Random fighter packs">${drawSizes.map((n) => `<button aria-label="Summon ${n + packBonus(n)} for ${drawPrice * n} crystals" onclick="pull(${n})" ${s.gems < n * drawPrice ? "disabled" : ""}><b>Pack ×${n}${packBonus(n) ? ` <em class="bonusCards">+${packBonus(n)}</em>` : ""}</b> <span>${gem}${fmt(drawPrice * n)}</span></button>`).join("")}</div>
 <button class="drawHistory" onclick="summonHistory()">Summon history ${icon("chevron-right")}</button>
 </div>
 </div>`,
    "summon",
  );
}
let reveal = null;
function pull(count, free = false) {
  if (modal !== "summon") return;
  const rewards = drawSummons(count, free);
  if (!rewards.length) return toast(free ? "Daily gift already claimed" : "Not enough crystals");
  render();
  reveal = { rewards, free, index: 0 };
  spinSummon();
}
function revealFighter() {
  if (!reveal) return;
  const { index, rewards, free } = reveal,
    { id, result, awakened } = rewards[index],
    h = heroes[id],
    tier = awakened ? deadlyTier : summonTiers[rewards[index].tier],
    stars = rewards[index].tier + 3,
    batch = rewards.length > 1;
  const moving = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const glints = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * Math.PI) / 12,
      dist = 85 + (i % 5) * 15;
    return `<i style="--x:${Math.sin(angle) * dist}%;--y:${Math.cos(angle) * dist}%;--wait:${(i % 4) * 55}ms"></i>`;
  }).join("");
  panel(
    free
      ? "Daily gift"
      : batch
        ? (rewards[index].bonus ? "Bonus " : "Summon ") + (index + 1) + " / " + rewards.length
        : "Star Summon",
    `<div class="revealView" style="--tier:${tier.color}">
 <div class="summonStage unveiling ${awakened ? "nightfall" : ""} ${moving ? "casting" : ""}">
 <div class="halo"></div>${gateDial()}
 <div class="ghostPortrait">${face(id)}</div>
 <div class="summonStone">${itemArt(stars + 10)}</div>
 <div class="risingStar">${sprite(id)}</div>
 <div class="stardust">${glints}</div>
 <div class="flashLine"></div>
 <section aria-live="polite" class="summonTitle"><b>${rewards[index].fresh ? "NEW · " : rewards[index].upgraded ? "UPGRADE · " : ""}${tier.name}</b><h3>${rarityName(id, awakened ? 3 : rewards[index].tier)}</h3><p>${rewards[index].fresh ? vaultLore[id].warTitle : raceTraits(id)}<br>${arenaRole(id)} · ${h.skill}</p>
 <strong>${result}</strong>${rewards[index].tier && (rewards[index].fresh || rewards[index].upgraded) ? `<small class="variantPower">+${variantAttack[awakened ? 3 : rewards[index].tier]}% League ATK</small>` : ""}</section>
 </div>
 <div class="row revealChoices">${batch ? (index === rewards.length - 1 ? btn("Results", "summonSummary()", true) : btn("Show all", "summonSummary()") + btn("Next", "nextReveal()", true)) : btn("View fighter", "profile(" + id + ")") + btn("Done", "summon()", true)}</div>
 </div>`,
    "reveal",
  );
  const stage = $("panel").querySelector(".unveiling");
  if (moving) {
    sample("draw", 0.58, 1.25);
    tone(196, 0.76, "sine", 0.1, 784);
  }
  setTimeout(
    () => {
      if (!stage.isConnected || modal !== "reveal") return;
      thump(stars * 0.21);
      sample("bloom", 0.64, stars === 5 ? 0.84 : 1.14);
      if (stars > 3) sample("glass", 0.46, 1.45);
      uiCue("reveal", stars);
      playVoice(id, "summon");
    },
    moving ? 775 : 0,
  );
}
function nextReveal() {
  if (modal !== "reveal") return;
  if (reveal.index + 1 >= reveal.rewards.length) return summonSummary();
  reveal.index++;
  spinSummon();
}
function summonSummary() {
  if (modal !== "reveal" && modal !== "rolling") return;
  panel(
    "Summon results",
    `<div class="drawList">${reveal.rewards.map(({ id, result, tier, awakened, bonus }) => `<button onclick="profile(${id})" style="--tier:${summonTiers[tier].color}">${face(id)}<span><small>${bonus ? "Bonus · " : ""}${summonTiers[tier].name}</small><h3>${rarityName(id, awakened ? 3 : tier)}</h3></span><strong>${result}</strong></button>`).join("")}</div>${btn("Done", "summon()", true)}`,
    "summary",
  );
}
