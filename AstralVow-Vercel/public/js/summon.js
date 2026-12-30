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
    if (!reward.fresh) {
      book.dust = (book.dust || 0) + 1;
      reward.dust = true;
    }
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
// Duplicate currency is settled with the draw, never with a reveal or a replay.
function forgeOffer(id) {
  if (!Number.isInteger(id) || !heroes[id]) return null;
  if (!s.lv[id]) return { rank: 0, price: [12,24,60][baseTier(id)], label: "Recruit" };
  const rank = (s.finishes?.[id] || 0) + 1;
  if (!finishes[rank]) return null;
  return { rank, price: [6,12,30,50,120,500][rank-1], label: finishes[rank].name };
}
function forgeLink() {
  const { dust = 0, target } = summonLedger();
  const offer = forgeOffer(target);
  const caption = offer ? heroes[target].name+" · "+offer.label : "Choose a fighter or finish";
  return `<button class="forgeLink" onclick="starForge()">
    <span><b>✦ Star Forge</b><small>${caption}</small></span>
    <strong>${fmt(dust)}${offer ? " / "+offer.price : ""} dust ${icon("chevron-right")}</strong></button>`;
}
function starForge(id, message = "") {
  if (match || inWar || s.pendingPack) return;
  const book = summonLedger();
  if (Number.isInteger(id) && heroes[id] && id !== book.target) {
    book.target = id;
    save();
  }
  const active = book.target ?? ids.find(i => !s.lv[i]) ?? 0;
  const offer = forgeOffer(active), dust = book.dust || 0;
  const roster = ids.map(i => `<button onclick="starForge(${i})" aria-pressed="${i===active}"
      aria-label="${heroes[i].name}, ${s.lv[i] ? 'recruited' : 'missing'}">
      ${face(i)}${s.lv[i] ? "" : icon("lock")}</button>`).join("");
  const action = offer ? `
    <small>${offer.rank ? "Cosmetic only · Replaces "+(finishes[offer.rank-1].name || "original") :
      "Join at Lv 1 · "+summonTiers[baseTier(active)].name}</small>
    <progress value="${Math.min(dust,offer.price)}" max="${offer.price}" aria-label="Stardust saved"></progress>
    <button class="btn gold" onclick="craftStar(${active},${offer.rank})" ${dust < offer.price ? "disabled" : ""}>
      ${offer.rank ? "Apply " : ""}${offer.label} · ${offer.price} dust</button>` : "<b>Highest finish reached</b>";
  panel("Star Forge", `<section class="starForge">
    <b>✦ ${fmt(dust)} stardust · ${s.lv.filter(Boolean).length}/${ids.length} recruited</b>
    <small>Every duplicate adds 1 dust. Pick a goal to track in Summon.</small>
    <div class="forgeRoster">${roster}</div>
    <article>${face(active,"",offer?.rank ?? 6)}
      <div><h3>${heroes[active].name}</h3>${action}</div>
    </article>
    <strong role="status">${message}</strong>
    <small>Forging leaves your pack guarantees unchanged.</small>
    </section>`, "forge", () => starForge());
}
function craftStar(id, rank) {
  if (modal !== "forge" || match || inWar || s.pendingPack) return;
  const offer = forgeOffer(id), book = summonLedger();
  if (!offer || rank !== offer.rank || !(book.dust >= offer.price)) return;
  if (rank === 0) {
    unlockFighter(id);
    if (baseTier(id) === 2) s.ultraCopies[id] = 1;
    clampStamina(id);
  } else (s.finishes ??= {})[id] = rank;
  book.dust -= offer.price;
  book.target = id;
  save();
  render();
  starForge(id, heroes[id].name + (rank ? " · "+offer.label+" applied" : " joined your coven"));
  if (rank) uiCue("finish",rank);
  else playVoice(id,"summon");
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
 ${forgeLink()}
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
function revealTime(card) {
  return [440, 800, 1260, 1570][card.awakened ? 3 : card.tier] + 85 * (card.finish || 0);
}
function openedCount(pack) {
  const dust = pack.opened.filter(i => pack.rewards[i].dust).length;
  return pack.opened.length + " / " + pack.rewards.length + " opened" +
    (dust ? " · +"+dust+" ✦" : "");
}
function showCards(pack) {
  const total = pack.rewards.length;
  const moving = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel("Your cards", `<section class="packTable ${moving ? 'flipMotion' : ''}">
    <div class="packMeter"><b>${packTypes[pack.tier].name} ×${pack.count}</b>
    <span id="cardCount" role="status">${openedCount(pack)}</span></div>
    <div class="packGrid">${pack.rewards.map((card, i) => {
      const opened = pack.opened.includes(i);
      return `<div class="sleeve"><button class="flipCard ${opened ? 'turned' : ''}" ${opened ? "" : `aria-label="Reveal card ${i+1}"`}>
        <span class="cardBack">${icon("moon")}<b>${i+1}</b></span>${opened ? cardFront(card) : ""}</button></div>`;
    }).join("")}</div>
    <div class="coverNav"><button aria-label="Previous card">‹</button>
    <div><b id="coverHint"></b><input aria-label="Browse cards" type="range" min="1" max="${total}" ${total===1?'hidden':''}></div>
    <button aria-label="Next card">›</button></div>
    <div class="coverActions"><button class="btn" id="autoTurn">Auto · One by one</button>
    <button class="btn gold" id="turnAll">Turn them all</button>
    <button class="btn gold" id="packDone" hidden onclick="summon()">Done</button></div>
    </section>`, "packCards");
  const grid = $("panel").querySelector(".packGrid");
  const sleeves = [...grid.children];
  const [prev, next] = $("panel").querySelectorAll(".coverNav button");
  const slider = $("panel").querySelector(".coverNav input");
  const auto = $("autoTurn");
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
    $("coverHint").textContent = (current + 1) + " / " + total +
      (pack.opened.includes(current) ? " · Tap to replay" : " · Tap to reveal");
  }
  function stop() {
    clearTimeout(timer);
    running = false;
    auto.textContent = "Auto · One by one";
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
    if (running) {
      readyAt += 640;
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
    turnAllCards();
    position(pack.rewards.indexOf(bestReward(pack.rewards)));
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
  const score = card => (card.awakened ? 3 : card.tier) * finishes.length + (card.finish || 0);
  return cards.reduce((a,b) => score(b) > score(a) ? b : a);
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
  let duration = 0;
  // Commit the whole batch together. Only the visual flips are staggered.
  hidden.forEach(([button, i], n) => {
    const card = pack.rewards[i];
    pack.opened.push(i);
    button.removeAttribute("aria-label");
    if (motion) {
      const ms = bulk ? 420 : revealTime(card);
      duration = Math.max(duration, ms + n * stagger);
      button.style.setProperty("--flipDelay", n * stagger + "ms");
      button.style.setProperty("--turnTime", ms + "ms");
      if (!bulk && (card.tier || card.finish)) {
        const sleeve = button.parentElement;
        sleeve.style.setProperty("--light", card.awakened ? deadlyTier.color : summonTiers[card.tier].color);
        sleeve.style.setProperty("--burstTime", ms + "ms");
        sleeve.classList.add("burst");
        if (ms >= 1200) sleeve.classList.add("radiant");
      }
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
    }, duration * 0.53);
  } else if (manual) playCardSound(manual);
  else uiCue("reel", 0.8);
  if (pack.opened.length === pack.rewards.length) {
    delete s.pendingPack;
    $("turnAll").hidden = true;
    const best = bestReward(pack.rewards);
    const done = $("packDone");
    setTimeout(() => {
      if (!done.isConnected || modal !== "packCards" || $("shade").hidden) return;
      done.hidden = false;
      // A final hand flip can already have played the winning motif.
      if (!manual || best.finish !== manual.finish || (!best.finish && best.tier !== manual.tier))
        playCardSound(best);
      playVoice(best.id, "summon");
    }, duration || (manual && s.sound ? 320 : 0));
  }
  save();
}
