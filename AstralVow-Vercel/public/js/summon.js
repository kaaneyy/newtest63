// Free and crystal draws use the same packs. Settle rewards once before animating.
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
const packTypes = [
  { name: "Ember", rate: 79, cards: [75, 22, 3], foil: "#93dbc7" },
  { name: "Moonveil", rate: 20, cards: [51, 37, 12], foil: "#a698ff" },
  { name: "Eclipse", rate: 1, cards: [30, 45, 25], foil: "#ffbc54" },
];
// One cosmetic roll per card, in basis points. Index zero is an untreated card.
const finishes = [
  { name: "", weight: 8309 },
  { name: "Handetched", weight: 1000 },
  { name: "Silverlined", weight: 500 },
  { name: "Holographic", weight: 100 },
  { name: "Golden", weight: 70 },
  { name: "Dark Magic", weight: 20 },
  { name: "Godlike", weight: 1 },
];
function rollFinish() {
  let ticket = Math.floor(Math.random() * 10000);
  return finishes.findIndex(f => (ticket -= f.weight) < 0);
}
function finishLabel(rank) {
  const name = finishes[rank]?.name;
  return name ? `<span class="finishLabel" data-finish="${rank}">${name}</span>` : "";
}
const seals = ["moon", "flower-2", "star", "shield", "crown"];
function weightedTier(rates, roll = Math.random()) {
  const value = roll * 100;
  return value < rates[0] ? 0 : value < rates[0] + rates[1] ? 1 : 2;
}
function summonRates(pack = 0) {
  const { epic, ultra } = summonLedger();
  if (ultra >= ultraLimit - 1) return [0, 0, 100];
  // If both would be due on the following card, deliver Epic one card early.
  if (epic >= epicLimit - 1 || (epic === epicLimit - 2 && ultra === ultraLimit - 2)) return [0, 100, 0];
  return packTypes[pack].cards;
}
function rollCard(pack, guaranteed, exclude) {
  const rates = summonRates(pack);
  let tier = guaranteed ? 2 : weightedTier(rates);
  // If all earlier cards matched, sample the last from the other two tiers.
  // A forced pity card cannot repeat here since the first card resets its counter.
  if (!guaranteed && tier === exclude) {
    const a = (tier + 1) % 3, b = (tier + 2) % 3;
    tier = Math.random() * (rates[a] + rates[b]) < rates[a] ? a : b;
  }
  return { tier, id: pick(summonPools[tier]) };
}
function spinStrip(count) {
  const cards = Array.from({length: 40}, () => ({ count, tier: weightedTier(packTypes.map(p => p.rate)) }));
  return { cards, start: 5, landing: 33 };
}
function wrapper({ count, tier }) {
  return `<div class="foil" style="--foil:${packTypes[tier].foil};--angle:${drawSizes.indexOf(count)*18}deg">
    <i></i><strong>${packTypes[tier].name}</strong>
    <div class="seal">${icon(seals[drawSizes.indexOf(count)])}</div>
    <em>×${count}</em><small>ASTRAL VOW</small></div>`;
}
function reelMarkup(cards, position) {
  return `<div class="reelWindow" aria-hidden="true"><div class="reelStrip" style="--offset:${-position - 0.5}">${cards.map(card =>
    `<div class="reelCell" style="--tone:${packTypes[card.tier].foil}">${wrapper(card)}</div>`).join("")}</div><i class="needle"></i></div>`;
}
function spinSummon(spin) {
  const { cards, start, landing } = spin;
  panel("Pack draw", `<section class="reelScene">${gateDial()}${reelMarkup(cards,start)}
    <div class="reelResult" role="status"></div></section>${btn("Skip roll","stopSummon()")}`, "rolling");
  const scene = $("panel").querySelector(".reelScene");
  const strip = scene.querySelector(".reelStrip");
  const moving = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const begin = performance.now();
  let last = start;
  function frame(t) {
    if (!scene.isConnected || modal !== "rolling" || scene.classList.contains("landed")) return;
    const p = moving ? Math.max(0, Math.min(1, (t - begin) / 2800)) : 1;
    const offset = landing - (landing - start) * Math.pow(1 - p, 3);
    strip.style.setProperty("--offset", -offset - 0.5);
    if (Math.round(offset) !== last) {
      last = Math.round(offset);
      uiCue("reel", p);
    }
    if (p < 1) return requestAnimationFrame(frame);
    scene.classList.add("landed");
    strip.children[landing].classList.add("winner");
    scene.querySelector(".reelResult").textContent = packTypes[cards[landing].tier].name + " ×" + cards[landing].count;
    uiCue("land");
    setTimeout(() => { if (scene.isConnected) stopSummon(); }, moving ? 650 : 0);
  }
  requestAnimationFrame(frame);
}
function stopSummon() {
  if (modal === "rolling" && s.pendingPack) showPack();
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
    advanceLevel(id);
    result = "Daily level · Lv " + level + " → " + s.lv[id] + vaultLevelNotice(id);
  } else {
    s.shards++;
    result = "Duplicate · +1 shared rune";
  }
  if (progress && !awakened) result += " · Deadly " + copies[id] + "/" + deadlyCopies;
  s.variants[id] = awakened ? 3 : level ? Math.max(previous, tier) : tier;
  if (s.energy) clampStamina(id);
  const finish = rollFinish();
  const collection = (s.finishes ??= {});
  if (finish > (collection[id] || 0)) collection[id] = finish;
  return { id, tier, finish, result, upgraded, awakened, fresh: !level };
}
function drawSummons(count, free = false, animate = false) {
  if (match || inWar || s.pendingPack || !drawSizes.includes(count)) return [];
  if (free) {
    if (count !== 1 || !dailyReady()) return [];
    s.lastFreeDay = summonDay();
  } else {
    const price = drawPrice * count;
    if (s.gems < price) return [];
    s.gems -= price;
  }
  const book = summonLedger();
  const spin = spinStrip(count);
  const pack = spin.cards[spin.landing].tier;
  // Let a due Epic land first in multi-card packs. A single Ultra keeps Epic due.
  const ultraSlot = pack !== 2 ? -1 : count > 1 && summonRates(pack)[1] === 100 ? 1 : 0;
  const total = count + packBonus(count);
  const rewards = [];
  for (let index = 0; index < total; index++) {
    const exclude = index === total - 1 && rewards.every(r => r.tier === rewards[0].tier)
      ? rewards[0]?.tier : undefined;
    const { id, tier } = rollCard(pack, index === ultraSlot, exclude);
    const reward = summonReward(id, free, tier);
    if (index >= count) reward.bonus = true;
    book.epic = tier === 1 ? 0 : book.epic + 1;
    book.ultra = tier === 2 ? 0 : book.ultra + 1;
    book.history.unshift({ ...reward, free, pack: !free });
    rewards.push(reward);
  }
  book.history.splice(55);
  if (animate) s.pendingPack = { count, tier: pack, rewards, torn: false, opened: [] };
  save();
  return animate ? spin : rewards;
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
      .map(({ id, result, free, pack, bonus, awakened, finish, tier = baseTier(id) }) => {
        // Keep the old receipt without displaying an impossible rarity or inventing a new draw.
        const legacy = tier < baseTier(id);
        const label = legacy ? "Legacy draw" : summonTiers[tier].name;
        const name = legacy ? heroes[id].name : rarityName(id, awakened ? 3 : tier);
        return `<button onclick="profile(${id})" style="--tier:${legacy ? "#bdb9ce" : summonTiers[tier].color}">${face(id, "", finish || 0)}<span><small>${free ? "Daily" : bonus ? "Bonus" : pack ? "Pack" : "Crystal"} · ${label}</small>${finishLabel(finish)}<h3>${name}</h3></span><strong>${legacy && result.includes("→") ? "Previous draw" : result}</strong></button>`;
      })
      .join("")}</div>`
      : "<p>No summons recorded yet.</p>",
    "summonHistory",
    summonHistory,
  );
}
function summon() {
  if (s.pendingPack) return showPack();
  panel(
    "Star Summon",
    `<div class="summonHall ${s.motion ? "animating" : ""}">
 <section class="reelScene preview">${gateDial()}${reelMarkup(
   [...drawSizes,...drawSizes,...drawSizes].map((count,i) => ({count,tier:[0,1,2,1,0][i%5]})),
   7,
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
function pull(count, free = false) {
  if (modal !== "summon") return;
  const spin = drawSummons(count, free, true);
  if (!spin.cards) return toast(free ? "Daily gift already claimed" : "Not enough crystals");
  render();
  spinSummon(spin);
}

function showPack() {
  const pack = s.pendingPack;
  if (pack.torn) return showCards(pack);
  panel("Open pack", `<section class="opening" style="--foil:${packTypes[pack.tier].foil}">
    <b>${packTypes[pack.tier].name} · ${pack.rewards.length} card${pack.rewards.length === 1 ? "" : "s"}</b>
    <button id="ripSeal" aria-label="Tear open pack" aria-describedby="ripHint">
      ${wrapper(pack)}<span class="tearLine">✂</span>
    </button>
    <span id="ripHint">Swipe or drag across the wrapper to tear it open</span></section>`, "opening");
  const seal = $("ripSeal");
  let origin;
  function tear() {
    if (pack.torn || !seal.isConnected) return;
    pack.torn = true;
    save();
    seal.classList.add("torn");
    sample("draw", 0.5, 1.5);
    setTimeout(() => { if (seal.isConnected) showCards(pack); }, s.motion ? 390 : 0);
  }
  seal.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    seal.setPointerCapture(e.pointerId);
    origin = e.clientX;
  };
  seal.onpointermove = e => {
    if (origin == null || !e.isPrimary || pack.torn) return;
    const distance = e.clientX - origin;
    const fraction = Math.min(1, Math.abs(distance) / (seal.clientWidth * 0.47));
    seal.style.setProperty("--rip", fraction * 100 + "%");
    seal.classList.toggle("reverse", distance < 0);
    if (fraction === 1) tear();
  };
  seal.onlostpointercapture = () => {
    origin = null;
    if (!pack.torn) seal.style.removeProperty("--rip");
  };
  seal.onclick = e => { if (!e.detail) tear(); }; // Keyboard and assistive activation.
}

function cardFront(card) {
  const {id, tier, awakened, bonus, result} = card;
  const rarity = awakened ? deadlyTier : summonTiers[tier];
  return `<span class="cardFront" data-tier="${tier}" data-finish="${card.finish || 0}" style="--foil:${rarity.color}">
    <small>${bonus ? "★ " : ""}${rarity.name}</small>${face(id, "", 0)}${finishLabel(card.finish)}
    <b>${heroes[id].name}</b><small>${result}</small></span>`;
}
function showCards(pack) {
  panel("Your cards", `<section class="packTable ${s.motion ? 'flipMotion' : ''}">
    <div class="packMeter"><b>${packTypes[pack.tier].name} ×${pack.count}</b>
    <span id="cardCount" role="status">${pack.opened.length} / ${pack.rewards.length} opened</span>
    <button class="btn gold" id="turnAll" onclick="turnAllCards()">Turn them all</button>
    <button class="btn gold" id="packDone" hidden onclick="summon()">Done</button></div>
    <div class="packGrid">${pack.rewards.map((card, i) => {
      const opened = pack.opened.includes(i);
      return `<button class="flipCard ${opened ? 'turned' : ''}" ${opened ? "" : `aria-label="Reveal card ${i+1}"`} onclick="turnCard(this,${i})">
        <span class="cardBack">${icon("moon")}<b>${i+1}</b></span>${opened ? cardFront(card) : ""}</button>`;
    }).join("")}</div></section>`, "packCards");
}
function playCardSound(card) {
  if (card.finish) uiCue("finish", card.finish);
  else uiCue("card", card.tier);
}
function turnCard(button, index) {
  if (modal !== "packCards") return;
  const front = button.querySelector?.(".cardFront");
  if (front) {
    playCardSound({finish: +front.dataset.finish, tier: +front.dataset.tier});
    return;
  }
  revealCards([[button, index]]);
}
function turnAllCards() {
  revealCards(Array.from(document.querySelectorAll("#panel .packGrid .flipCard"), (button, i) => [button, i]), true);
}
function revealCards(entries, bulk = false) {
  const pack = s.pendingPack;
  if (!pack?.torn || modal !== "packCards") return;
  const hidden = entries.filter(([, i]) => pack.rewards[i] && !pack.opened.includes(i));
  if (!hidden.length) return;
  const motion = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stagger = motion ? Math.min(65, 600 / hidden.length) : 0;
  const manual = bulk ? null : pack.rewards[hidden[0][1]];
  // Commit the whole batch together. Only the visual flips are staggered.
  hidden.forEach(([button, i], n) => {
    const card = pack.rewards[i];
    pack.opened.push(i);
    button.removeAttribute("aria-label");
    if (stagger) button.style.setProperty("--flipDelay", n * stagger + "ms");
    button.insertAdjacentHTML("beforeend", cardFront(card));
    button.classList.add("turned");
  });
  $("cardCount").textContent = pack.opened.length + " / " + pack.rewards.length + " opened";
  if (manual) playCardSound(manual);
  else uiCue("reel", 0.8);
  if (pack.opened.length === pack.rewards.length) {
    delete s.pendingPack;
    $("turnAll").hidden = true;
    const rank = card => card.awakened ? 3 : card.tier;
    const score = card => rank(card) * finishes.length + (card.finish || 0);
    const best = pack.rewards.reduce((a,b) => score(b) > score(a) ? b : a);
    const done = $("packDone");
    setTimeout(() => {
      if (!done.isConnected) return;
      done.hidden = false;
      // A final hand flip can already have played the winning motif.
      if (!manual || best.finish !== manual.finish || (!best.finish && best.tier !== manual.tier))
        playCardSound(best);
      playVoice(best.id, "summon");
    }, (motion ? 420 : manual && s.sound ? 320 : 0) + stagger * (hidden.length - 1));
  }
  save();
}
