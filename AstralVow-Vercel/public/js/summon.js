// Free and crystal draws use the same packs. Settle rewards once before animating.
const ultraRateDivisor = 10;
const summonTiers = [
  { name: "Common", rate: 75 - 5 / ultraRateDivisor, color: "#ffffff" },
  { name: "Epic", rate: 25, color: "#66bdff" },
  { name: "Ultra rare", rate: 5 / ultraRateDivisor, color: "#ffcf60" },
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
  return `<details class="deadlyHint"><summary><span>☾ Deadly</span> ${count}/${deadlyCopies} Ultra Rare</summary><p>Collect ${deadlyCopies} Ultra Rare copies of ${heroes[id].name} · +20% League ATK over Common.</p></details>`;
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
    if (modal === "arena") arenaHub();
    if (inWar && !match && (!war || war.complete)) paintWar();
    if (!inWar && !match && $("game").classList.contains("home")) landing();
  }
  globalThis.refreshJobs?.();
  globalThis.refreshPip?.();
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
  { name: "Ember", rate: 79, baseWeights: [75, 22, 3], foil: "#93dbc7" },
  { name: "Moonveil", rate: 20, baseWeights: [51, 37, 12], foil: "#a698ff" },
  { name: "Eclipse", rate: 1, baseWeights: [30, 45, 25], foil: "#ffbc54" },
];
// One cosmetic roll per card, in basis points. Index zero is an untreated card.
const finishes = [
  { name: "", weight: 8309 },
  { name: "Handetched", glyph: "wand-sparkles", weight: 1000 },
  { name: "Silverlined", glyph: "shield", weight: 500 },
  { name: "Holographic", glyph: "gem", weight: 100 },
  { name: "Golden", glyph: "star", weight: 70 },
  { name: "Dark Magic", glyph: "moon", weight: 20 },
  { name: "Godlike", glyph: "sparkles", weight: 1 },
];
function rollFinish(guaranteed = false) {
  const start = guaranteed ? finishes[0].weight : 0;
  let ticket = start + Math.floor(Math.random() * (10000 - start));
  return finishes.findIndex(f => (ticket -= f.weight) < 0);
}
function finishLabel(rank, hero = "") {
  const name = finishes[rank]?.name;
  return name ? `<span class="finishLabel" data-finish="${rank}">${hero && hero + " · "}${name}</span>` : "";
}
const seals = ["moon", "flower-2", "star", "shield", "crown"];
function weightedTier(rates, roll = Math.random()) {
  const value = roll * 100;
  return value < rates[0] ? 0 : value < rates[0] + rates[1] ? 1 : 2;
}
function summonRates(pack = 0, exclude) {
  const { epic, ultra } = summonLedger();
  if (ultra >= ultraLimit - 1) return [0, 0, 100];
  // If both would be due on the following card, deliver Epic one card early.
  if (epic >= epicLimit - 1 || (epic === epicLimit - 2 && ultra === ultraLimit - 2)) return [0, 100, 0];
  // Apply the reduction after excluding a repeated tier on the last card.
  // Common absorbs the difference unless the pack needs a non-Common card.
  const weights = packTypes[pack].baseWeights;
  const total = 100 - (weights[exclude] || 0);
  const rare = exclude === 2 ? 0 : weights[2] * 100 / total / ultraRateDivisor;
  if (exclude === 0) return [0, 100 - rare, rare];
  const epicRate = exclude === 1 ? 0 : weights[1] * 100 / total;
  return [100 - epicRate - rare, epicRate, rare];
}
function rollCard(pack, guaranteed, exclude) {
  const tier = guaranteed ? 2 : weightedTier(summonRates(pack, exclude));
  return { tier, id: pick(summonPools[tier]) };
}
function spinStrip(count) {
  const cards = Array.from({length: 40}, () => ({ count, tier: weightedTier(packTypes.map(p => p.rate)) }));
  return { cards, start: 5, landing: 33 };
}
function wrapper({ count, tier, tiers }) {
  const size = drawSizes.indexOf(tiers ? 5 : count);
  return `<div class="foil" style="--foil:${packTypes[tier].foil};--angle:${size*18}deg">
    <i></i><strong>${tiers ? "Bundle" : packTypes[tier].name}</strong>
    <div class="seal">${icon(seals[size])}</div>
    <em>×${tiers ? tiers.length : count}</em><small>${tiers ? "5-CARD PACKS" : "ASTRAL VOW"}</small></div>`;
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
// Separate lifetime receipts from the rolling 55-card history. A finish at
// another rarity is a discovery, so reserve its first copy independently.
function recordEdition(album, id, tier, finish) {
  const key = id + "/" + tier + "/" + finish;
  if (album.counts[key]) album.spares[tier]++;
  album.counts[key] = (album.counts[key] || 0) + 1;
}
function cardAlbum() {
  if (s.album) return s.album;
  const album = s.album = { counts:{}, spares:[0,0,0], legacy:{} };
  for (const {id,tier,finish=0} of s.summons?.history || []) {
    if (ids.includes(id) && Number.isInteger(tier) && summonTiers[tier] && tier>=baseTier(id)
        && Number.isInteger(finish) && finishes[finish]) recordEdition(album,id,tier,finish);
  }
  // The equipped finish and highest tier may have come from different draws.
  // Preserve unpaired finishes separately without inventing tradable copies.
  for (const id of ids) {
    const f=s.finishes?.[id];
    if (f && finishes[f] && !summonTiers.some((_,tier)=>album.counts[id+"/"+tier+"/"+f]))
      album.legacy[id]=f;
  }
  return album;
}
function summonReward(id, free, tier = baseTier(id), finished = false) {
  if (!Number.isInteger(tier) || !summonTiers[tier] || tier < baseTier(id))
    throw new RangeError("Invalid draw tier");
  const album = cardAlbum();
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
  } else {
    s.gems++;
    result = "Duplicate · +1 crystal";
  }
  if (progress && !awakened) result += " · Deadly " + copies[id] + "/" + deadlyCopies;
  s.variants[id] = awakened ? 3 : level ? Math.max(previous, tier) : tier;
  if (s.energy) clampStamina(id);
  const finish = rollFinish(finished);
  recordEdition(album,id,tier,finish);
  const collection = (s.finishes ??= {});
  const betterFinish = finish > (collection[id] || 0);
  const finishUpgraded = !!level && betterFinish;
  if (betterFinish) collection[id] = finish;
  if (finishUpgraded) result += " · Finish upgraded";

  return { id, tier, finish, finishUpgraded, result, upgraded, awakened, fresh: !level, crystal: !!level && !upgraded };
}
// A useful repeat (variant upgrade or Deadly progress) always stays with its fighter.
// Replace only a spare copy, and only inside the tier that was already rolled.
function missingRecruit(id, tier) {
  if (!s.lv[id] || tier > s.variants[id] || (tier === 2 && s.variants[id] < 3)) return;
  const missing = summonPools[tier].filter(other => !s.lv[other]);
  if (missing.length) return pick(missing);
}
const finishMultiplier = 10;
const summonPrice = (count, finished) => drawPrice * count * (finished ? finishMultiplier : 1);
function drawSummons(count, free = false, animate = false, finished = false) {
  if (match || inWar || s.pendingPack || !drawSizes.includes(count)) return [];
  if (free) {
    if (finished || count !== 1 || !dailyReady()) return [];
    s.lastFreeDay = summonDay();
  } else {
    const price = summonPrice(count, finished);
    if (s.gems < price) return [];
    s.gems -= price;
  }
  const spin = spinStrip(count);
  const pack = spin.cards[spin.landing].tier;
  const rewards = settlePack(count, pack, free, finished);
  if (animate) s.pendingPack = { count, tier: pack, rewards, torn: false, opened: [] };
  save();
  return animate ? spin : rewards;
}

function settlePack(count, pack, free = false, finished = false) {
  const book = summonLedger();
  // Multi-card Eclipse packs can deliver the Epic first. On a forced Ultra
  // single, the next roll is a due Epic, so include it at no extra cost.
  const rates = summonRates(pack);
  const ultraSlot = pack !== 2 ? -1 : count > 1 && rates[1] === 100 ? 1 : 0;
  const epicBonus = count === 1 && (ultraSlot === 0 || rates[2] === 100)
    && (rates[1] === 100 || book.epic >= epicLimit - 1);
  const total = count + packBonus(count) + Number(epicBonus);
  const rewards = [];
  let protectionAvailable = false;
  for (let index = 0; index < total; index++) {
    // Each full block of ten has its own slot. Bonus cards are outside the blocks.
    if (index % 10 === 0) protectionAvailable = index + 10 <= count;
    const exclude = index === total - 1 && rewards.every(r => r.tier === rewards[0].tier)
      ? rewards[0]?.tier : undefined;
    const { id, tier } = rollCard(pack, index === ultraSlot, exclude);
    const recruit = protectionAvailable ? missingRecruit(id, tier) : undefined;
    const reward = summonReward(recruit ?? id, free, tier, finished);
    if (recruit !== undefined) {
      protectionAvailable = false;
      reward.protectedRecruit = true;
    }
    if (index >= count) reward.bonus = true;
    book.epic = tier === 1 ? 0 : book.epic + 1;
    book.ultra = tier === 2 ? 0 : book.ultra + 1;
    book.history.unshift({ ...reward, free, pack: !free });
    rewards.push(reward);
  }
  book.history.splice(55);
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
      ? `<small>${history.length} draws · Newest first</small>
    <div class="drawList">${history
      .map(({ id, result, free, pack, bonus, awakened, finish, tier = baseTier(id) }) => {
        // Keep the old receipt without displaying an impossible rarity or inventing a new draw.
        const legacy = tier < baseTier(id);
        const label = legacy ? "Legacy draw" : summonTiers[tier].name;
        const name = legacy ? heroes[id].name : rarityName(id, awakened ? 3 : tier);
        return `<button ${awayLock(id)} onclick="profile(${id})" style="--tier:${legacy ? "#bdb9ce" : summonTiers[tier].color}">${face(id, "", finish || 0)}<span><small>${free ? "Daily" : bonus ? "Bonus" : pack ? "Pack" : "Crystal"} · ${label}</small>${finishLabel(finish)}<h3>${name}</h3></span><strong>${legacy && result.includes("→") ? "Previous draw" : result}</strong></button>`;
      })
      .join("")}</div>`
      : "<p>No summons recorded yet.</p>",
    "summonHistory",
    summonHistory,
  );
}

function previewFinishes(active = s.team[0]) {
  if (match || inWar || isAway(active) || !heroes[active]) return;
  const roster = ids.map(i => `<button ${awayLock(i)} onclick="previewFinishes(${i})" aria-pressed="${i===active}" aria-label="${heroes[i].name}">${face(i)}</button>`).join("");
  panel("Preview finishes", `<section class="starForge">
    <div class="forgeRoster">${roster}</div>
    <h3>${heroes[active].name}</h3>
    <section class="finishGallery">
      <div>${finishes.slice(1).map((_, index) => {
        const rank = index + 1;
        return `<figure>${face(active, "", rank)}<figcaption>${finishLabel(rank)}</figcaption></figure>`;
      }).join("")}</div>
    </section></section>`, "previewFinishes", () => previewFinishes(active));
}
function summon(finished = false) {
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
 <button class="finishMode" aria-pressed="${finished}" onclick="summon(${!finished})">${icon("sparkles")} Finish on every card <span>${finishMultiplier}× price</span><b>${finished?"On":"Off"}</b></button>
 <div class="drawButtons" role="group" aria-label="Random fighter packs">${drawSizes.map(n => {
   const price = summonPrice(n, finished);
   const bonus = packBonus(n);
   return `<button aria-label="Summon ${n+bonus} for ${price} crystals" onclick="pull(${n}${finished ? ",false,true" : ""})" ${s.gems < price ? "disabled" : ""}>
     <b>Pack ×${n}${bonus ? ` <em class="bonusCards">+${bonus}</em>` : ""}</b>
     <span>${gem}${fmt(price)}</span></button>`;
 }).join("")}</div>
 ${packDealsLink()}
 ${btn("Encyclopaedia", "openCodex()")}
 ${btn("Preview finishes", "previewFinishes()")}
 ${globalThis.sleeveLink?.() || ""}
 ${globalThis.collectionMilestones?.() || ""}
 <button class="drawHistory" onclick="summonHistory()">Summon history ${icon("chevron-right")}</button>
 </div>
 </div>`,
    "summon",
  );
}
function pull(count, free = false, finished = false) {
  if (modal !== "summon") return;
  const spin = drawSummons(count, free, true, finished);
  if (!spin.cards) return toast(free ? "Daily gift already claimed" : "Not enough crystals");
  render();
  spinSummon(spin);
}

function packTitle(pack) {
  const progress = pack.total > 1 ? `${pack.position}/${pack.total} · ` : "";
  return progress + (pack.bundle || packTypes[pack.tier].name);
}

function completePack(pack) {
  const remaining = pack.remaining;
  if (remaining?.length) {
    const next = remaining.shift();
    s.pendingPack = { ...next, remaining };
  } else {
    delete s.pendingPack;
  }
}

function showPack() {
  const pack = s.pendingPack;
  if (pack.torn) return showCards(pack);
  panel("Open pack", `<section class="opening" style="--foil:${packTypes[pack.tier].foil}">
    <b>${packTitle(pack)} · ${pack.rewards.length} card${pack.rewards.length === 1 ? "" : "s"}</b>
    <button id="ripSeal" aria-label="Tear open pack" aria-describedby="ripHint">
      ${wrapper(pack)}<span class="tearLine">✂</span>
    </button>
    ${pack.tiers ? `<div class="dealReceipt">${packTypes.map((p,i)=> {
      const n = pack.tiers.filter(t=>t===i).length;
      return n ? `<b style="color:${p.foil}">${p.name} ×${n}</b>` : "";
    }).join("")}</div>` : ""}
    <span id="ripHint">Tap or swipe to open${pack.tiers?.length>1?" all":""}</span></section>`, "opening");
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
  seal.onclick = tear;
}

// Group only newly settled packs. Already opened legacy packs retain their original indices.
function revealGroups(cards) {
  const repeats = [], common = [], singles = [];
  for (const card of cards) {
    if (card.tier >= 2 || card.finish >= 2 || card.upgraded || card.finishUpgraded) singles.push(card);
    else if (card.crystal) repeats.push(card);
    else if (card.fresh && !card.tier) common.push(card);
    else singles.push(card);
  }
  const group = list => list.length < 2 ? list : [{...bestReward(list), stack:list}];
  return [...group(repeats), ...group(common), ...singles];
}
function cardFront(card) {
  if (card.stack) {
    const counts = new Map();
    for (const {id} of card.stack) counts.set(id, (counts.get(id) || 0) + 1);
    const portraits = Array.from(counts, ([id,n]) =>
      `<span title="${heroes[id].name} ×${n}">${face(id,"",0)}<em>×${n}</em></span>`).join("");
    return `<span class="cardFront crystalStack" data-tier="0" data-finish="0">
      <b>${card.stack.length} ${card.crystal ? "duplicates" : "recruits"}</b>
      <span class="stackFaces">${portraits}</span>
      <strong>${card.crystal ? "+"+card.stack.length+" crystals" : "Joined the Coven"}</strong></span>`;
  }
  const {id, tier, awakened, bonus, result} = card;
  const rarity = awakened ? deadlyTier : summonTiers[tier];
  return `<span class="cardFront" data-tier="${awakened ? 3 : tier}" data-finish="${card.finish || 0}" style="--foil:${rarity.color}">
    <small>${bonus ? "★ " : ""}${rarity.name}</small>${face(id, "", card.finish || 0)}${finishLabel(card.finish)}
    <b>${heroes[id].name}</b><small${card.finishUpgraded ? ' class="finishGain"' : ""}>${result}</small></span>`;
}
function magicRank(card) {
  if (card.stack) return 0;
  return Math.max(card.awakened ? 3 : card.tier, card.finish >= 5 ? 3 : card.finish >= 3 ? 2 : card.finish >= 2 ? 1 : 0);
}
function quickRepeat(card) {
  return !!card.crystal && !card.finishUpgraded && card.tier < 2 && (card.finish || 0) < 2;
}
function revealTime(card) {
  if (quickRepeat(card)) return 175;
  if (magicRank(card)) return 1150 + 250 * magicRank(card) + 55 * (card.finish || 0);
  return [440, 800, 1260, 1570][card.awakened ? 3 : card.tier] + 85 * (card.finish || 0);
}
function openedCount(pack) {
  const size = card => card.stack?.length || 1;
  return pack.opened.reduce((n,i)=>n+size(pack.rewards[i]),0) + " / " +
    pack.rewards.reduce((n,c)=>n+size(c),0) + " opened";
}
function packSummary(rewards) {
  rewards = rewards.flatMap(c=>c.stack || c);
  const crystals = rewards.filter(c=>c.crystal).length;
  const totals = { recruits: 0, upgrades: 0, duplicates: 0 };
  for (const card of rewards) {
    if (card.fresh) totals.recruits++;
    else if (card.upgraded || card.awakened || card.result?.startsWith("Daily level")) totals.upgrades++;
    else totals.duplicates++;
  }
  return (crystals ? `<div class="trailPayout">+${crystals} ${crystals===1?"crystal":"crystals"}</div>` : "") + `<div class="packSummary" role="status">${Object.entries(totals).map(([label,count]) =>
    `<span><b>${count}</b>${count === 1 ? label.slice(0,-1) : label}</span>`).join("")}</div>`;
}
// Only stop auto for information the turned card itself has revealed.
function highlightLabel(card) {
  if (card.awakened) return "Deadly";
  if (card.fresh) return "New";
  if (card.upgraded || card.result?.startsWith("Daily level")) return "Upgrade";
  if (card.finishUpgraded) return "Finish upgraded";
  if (card.finish >= 3) return finishes[card.finish].name;
  return card.tier === 2 ? "Ultra" : "";
}
function packHighlights(cards, selected) {
  if (cards.length < 2) return "";
  // Keep the top rarity and strongest finish reachable even on all-repeat packs.
  const top = bestReward(cards);
  const foil = cards.reduce((a, b) => (b.finish || 0) > (a.finish || 0) ? b : a);
  const items = cards.map((card, i) => {
    if (card.stack) return "";
    const label = highlightLabel(card) || (card === foil && foil.finish ? finishes[foil.finish].name :
      card === top ? "Top card" : "");
    if (!label) return "";
    const rarity = card.awakened ? deadlyTier : summonTiers[card.tier];
    return `<button data-jump="${i}" aria-current="${selected === i}" style="--foil:${rarity.color}"
      aria-label="Card ${i + 1}, ${heroes[card.id].name}, ${label}">
      ${face(card.id, "", card.finish || 0)}
      <span><b>${label}</b>#${i + 1} · ${heroes[card.id].name}</span></button>`;
  }).join("");
  if (!items) return "";
  return `<div class="packHighlights" role="group" aria-label="Pack highlights">${items}</div>`;
}
function showCards(pack) {
  if (!pack.opened.length && !pack.rewards.some(c=>c.stack)) {
    pack.rewards = revealGroups(pack.rewards);
    save();
  }
  const total = pack.rewards.length;
  const moving = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel("Your cards", `<section class="packTable ${moving ? 'flipMotion' : ''}">
    <div class="packMeter"><b>${packTitle(pack)} ×${pack.count}</b>
    <span id="cardCount" role="status">${openedCount(pack)}</span></div>
    <div class="packGrid">${pack.rewards.map((card, i) => {
      const opened = pack.opened.includes(i);
      return `<div class="sleeve ${card.stack ? "stacked" : ""}"><button class="flipCard ${opened ? 'turned' : ''}" ${opened ? "" : `aria-label="Reveal card ${i+1}"`}>
        ${sleeveBack(i)}${opened ? cardFront(card) : ""}</button></div>`;
    }).join("")}</div>
    <div class="coverNav" ${total === 1 ? "hidden" : ""}><button aria-label="Previous card">‹</button>
    <div><b id="coverHint" aria-live="polite"></b><input aria-label="Browse cards" type="range" min="1" max="${total}" ${total===1?'hidden':''}></div>
    <button aria-label="Next card">›</button></div>
    <div class="coverActions"><button class="btn" id="autoTurn" aria-pressed="false" ${total === 1 ? "hidden" : ""}>Auto reveal</button>
    <button class="btn gold" id="turnAll">${total === 1 ? "Reveal card" : "Reveal all"}</button>
    <button class="btn gold" id="packDone" hidden onclick="summon()">${pack.remaining?.length ? "Next pack" : "Done"}</button></div>
    <label class="pauseHighlights" ${total === 1 ? "hidden" : ""}>
      <input id="pauseHighlights" type="checkbox" ${s.summons?.pauseHighlights ? "checked" : ""}>
      Pause auto on highlights</label>
    <div id="packReceipt"></div>
    </section>`, "packCards");
  const grid = $("panel").querySelector(".packGrid");
  const sleeves = [...grid.children];
  const [prev, next] = $("panel").querySelectorAll(".coverNav button");
  const slider = $("panel").querySelector(".coverNav input");
  const auto = $("autoTurn");
  const pause = $("pauseHighlights"), receipt = $("packReceipt");
  pause.onchange = () => {
    summonLedger().pauseHighlights = pause.checked;
    save();
  };
  receipt.onclick = e => {
    const jump = e.target.closest("button[data-jump]");
    if (!jump) return;
    browse(+jump.dataset.jump);
    sleeves[current].firstElementChild.focus({preventScroll:true});
    grid.scrollIntoView({block:"nearest"});
  };
  let current = pack.rewards.findIndex((_, i) => !pack.opened.includes(i));
  let timer, running = false, readyAt = 0;
  const live = () => grid.isConnected && modal === "packCards" && !$("shade").hidden;
  function position(index) {
    current = Math.max(0, Math.min(total - 1, index));
    sleeves.forEach((el, i) => {
      const offset = i - current, depth = Math.abs(offset);
      el.style.setProperty("--slide", Math.sign(offset) * (depth ? 77 + 29 * Math.min(4, depth - 1) : 0) + "%");
      el.style.setProperty("--tilt", -Math.sign(offset) * 55 + "deg");
      el.style.setProperty("--depth", Math.min(depth, 5));
      el.style.zIndex = total - depth;
      el.inert = depth > 3;
      el.firstElementChild.tabIndex = depth ? -1 : 0;
    });
    prev.disabled = current === 0;
    next.disabled = current === total - 1;
    slider.value = current + 1;
    receipt.dataset.selected = current;
    for (const item of receipt.querySelectorAll("[data-jump]"))
      item.setAttribute("aria-current", +item.dataset.jump === current);
    $("coverHint").textContent = (current + 1) + " / " + total +
      (pack.opened.includes(current) ? " · Tap to replay" : " · Tap to reveal");
  }
  function stop() {
    clearTimeout(timer);
    running = false;
    auto.textContent = "Auto reveal";
    auto.setAttribute("aria-pressed", "false");
  }
  function browse(index) {
    stop();
    position(index);
  }
  function flip() {
    const card = pack.rewards[current];
    const opening = !pack.opened.includes(current);
    turnCard(sleeves[current].firstElementChild, current);
    if (opening) readyAt = performance.now() + (moving ? revealTime(card) : 0);
    position(current);
    if (pack.opened.length === total) {
      stop();
      auto.hidden = true;
      pause.parentElement.hidden = true;
    }
  }
  function advance() {
    if (!running || !live() || document.hidden || s.pendingPack !== pack) return stop();
    const wait = readyAt - performance.now();
    if (wait > 0) {
      timer = setTimeout(advance, Math.ceil(wait));
      return;
    }
    const index = pack.rewards.findIndex((_, i) => !pack.opened.includes(i));
    if (index < 0) return stop();
    if (current !== index) {
      position(index);
      timer = setTimeout(advance, moving ? 360 : 0);
      return;
    }
    flip();
    if (running && pause.checked && highlightLabel(pack.rewards[index])) {
      stop();
      auto.textContent = "Resume auto";
      $("coverHint").textContent = (index + 1) + " / " + total + " · Highlight";
      return;
    }
    if (running) {
      readyAt += quickRepeat(pack.rewards[index]) ? 90 : 640;
      timer = setTimeout(advance, Math.max(0, readyAt - performance.now()));
    }
  }
  auto.onclick = () => {
    if (running) return stop();
    running = true;
    auto.textContent = "Pause auto";
    auto.setAttribute("aria-pressed", "true");
    advance();
  };
  $("turnAll").onclick = () => {
    stop();
    auto.hidden = true;
    pause.parentElement.hidden = true;
    const spotlight = turnAllCards();
    if (spotlight) position(pack.rewards.indexOf(spotlight));
  };
  prev.onclick = () => browse(current - 1);
  next.onclick = () => browse(current + 1);
  slider.oninput = () => browse(+slider.value - 1);
  grid.parentElement.onkeydown = e => {
    if (e.target === slider || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    browse(current + (e.key === "ArrowLeft" ? -1 : 1));
    sleeves[current].firstElementChild.focus({preventScroll:true});
  };
  let origin, dragged = false;
  grid.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    origin = e.clientX;
    dragged = false;
    e.target.setPointerCapture(e.pointerId);
  };
  grid.onpointercancel = () => { origin = null; };
  grid.onpointerup = e => {
    if (!e.isPrimary || origin == null) return;
    const dx = e.clientX - origin;
    origin = null;
    if (Math.abs(dx) < 26) return;
    dragged = true;
    browse(current - Math.sign(dx));
  };
  sleeves.forEach((el, i) => {
    el.firstElementChild.onclick = e => {
      if (dragged && e.detail) return;
      stop();
      if (current === i) flip();
      else position(i);
    };
  });
  position(current);
}
function bestReward(cards) {
  const score = card => card.stack ? -1 : quickRepeat(card) ? 0 : (card.awakened ? 3 : card.tier) * finishes.length + (card.finish || 0);
  return cards.reduce((a,b) => score(b) > score(a) ? b : a);
}
function playCardSound(card) {
  if (card.finish) uiCue("finish", card.finish);
  else uiCue("card", card.awakened ? 3 : card.tier);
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
  return revealCards(Array.from(document.querySelectorAll("#panel .packGrid .flipCard"), (button, i) => [button, i]), true);
}
// Only animate one spotlight per reveal, even in a 55-card pack.
function lightReveal(sleeve, card, ms, delay) {
  const rarity = quickRepeat(card) ? 0 : magicRank(card);
  if (rarity && sleeve.closest) {
    sleeve.classList.add("enchanted");
    const table = sleeve.closest(".packTable");
    table.querySelector(".fairySky")?.remove();
    const sky = document.createElement("span");
    sky.className = "fairySky";
    sky.setAttribute("aria-hidden","true");
    sky.style.setProperty("--aura", ["","#75d8ff","#ffd274","#d893ff"][rarity]);
    sky.style.setProperty("--wait", (delay + ms - 850)+"ms");
    sky.innerHTML = Array.from({length: 12 + rarity*8}, (_,i) =>
      `<i style="left:${(i*37)%100}%;top:${(i*61)%100}%;--lag:${i%7*48}ms;--size:${9+i%5*4}px">✦</i>`).join("");
    sky.onanimationend = e => { if (e.target===sky) sky.remove(); };
    table.append(sky);
    setTimeout(() => { if (sky.isConnected && modal==="packCards") uiCue("fairy",rarity); }, delay + ms - 850);
  }
  const sparks = [0, 6, 12, 18][rarity];
  sleeve.style.setProperty("--light", rarity === 3 ? deadlyTier.color : summonTiers[rarity].color);
  sleeve.style.setProperty("--burstTime", ms + "ms");
  sleeve.style.setProperty("--burstDelay", delay + "ms");
  sleeve.classList.add("burst");
  if (rarity >= 2) sleeve.classList.add("radiant");
  if (sparks) {
    const rays = Array.from({length: sparks}, (_, i) =>
      `<i style="--angle:${360*i/sparks}deg;--reach:${i%2 ? 87 : 106}%"></i>`);
    sleeve.insertAdjacentHTML("beforeend", `<span aria-hidden="true" class="revealSparks">${rays.join("")}</span>`);
  }
}
function revealCards(entries, bulk = false) {
  const pack = s.pendingPack;
  if (!pack?.torn || modal !== "packCards") return;
  const hidden = entries.filter(([, i]) => pack.rewards[i] && !pack.opened.includes(i));
  if (!hidden.length) return;
  const motion = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stagger = motion ? Math.min(65, 600 / hidden.length) : 0;
  const manual = bulk ? null : pack.rewards[hidden[0][1]];
  const spotlight = manual || bestReward(hidden.map(([, i]) => pack.rewards[i]));
  let duration = 0;
  // Commit the whole batch together. Only the visual flips are staggered.
  hidden.forEach(([button, i], n) => {
    const card = pack.rewards[i];
    pack.opened.push(i);
    button.removeAttribute("aria-label");
    if (motion) {
      const ms = bulk && card !== spotlight ? 260 : revealTime(card);
      // Let the carousel center the winner before its reveal begins.
      const delay = bulk && card === spotlight ? Math.max(360, n * stagger) : n * stagger;
      duration = Math.max(duration, ms + delay);
      button.style.setProperty("--flipDelay", delay + "ms");
      button.style.setProperty("--turnTime", ms + "ms");
      if (card === spotlight) lightReveal(button.parentElement, card, ms, delay);
    }
    button.insertAdjacentHTML("beforeend", cardFront(card));
    button.classList.add("turned");
  });
  $("cardCount").textContent = openedCount(pack);
  if (manual && duration > 0) {
    const button = hidden[0][0];
    if (duration >= 800) uiCue("rise", duration);
    setTimeout(() => {
      if (button.isConnected && modal === "packCards" && !$("shade").hidden) playCardSound(manual);
    }, Math.max(75, duration - 500));
  } else if (manual) playCardSound(manual);
  else uiCue("reel", 0.8);
  if (pack.opened.length === pack.rewards.length) {
    completePack(pack);
    $("turnAll").hidden = true;
    const best = bestReward(pack.rewards);
    const done = $("packDone");
    setTimeout(() => {
      if (!done.isConnected || modal !== "packCards" || $("shade").hidden) return;
      const receipt = $("packReceipt");
      receipt.innerHTML = packSummary(pack.rewards) + packHighlights(pack.rewards, +receipt.dataset?.selected);
      done.hidden = false;
      if (document.activeElement === document.body || document.activeElement?.hidden) done.focus?.();
      // A final hand flip can already have played the winning motif.
      if (!manual || best.finish !== manual.finish || (!best.finish && best.tier !== manual.tier))
        playCardSound(best);
      if (!best.stack && !quickRepeat(best)) playVoice(best.id, "summon");
    }, duration || (manual && s.sound ? 320 : 0));
  }
  save();
  return spotlight;
}
