// The free and crystal draws share one rarity table. All rewards settle before the animation.
const summonTiers = [
  { name: "Common", rate: 70, color: "#71d9ff" },
  { name: "Epic", rate: 25, color: "#cf92ff" },
  { name: "Ultra rare", rate: 5, color: "#ffcf60" },
];
const tierOf = (id) => summonTiers[heroes[id].stars - 3];
const summonDay = () => Math.floor(now() / day);
function dailyReady() {
  return (s.lastFreeDay ?? -1) < summonDay();
}
function dailyText() {
  return dailyReady()
    ? icon("gift") + " Free summon"
    : "Free in " + new Date(day - (now() % day)).toISOString().slice(11, 19);
}
function refreshDaily() {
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
const drawSizes = [1, 5, 10];
const drawPrice = 160;
const epicLimit = 8,
  ultraLimit = 30;
function summonLedger() {
  return (s.summons ??= { epic: 0, ultra: 0, wish: null, history: [] });
}
function summonRates() {
  const { epic, ultra } = summonLedger();
  if (ultra >= ultraLimit - 1) return [0, 0, 100];
  if (epic >= epicLimit - 1) return [0, 95, 5];
  return summonTiers.map((t) => t.rate);
}
function summonPool(stars) {
  const pool = ids.filter((id) => heroes[id].stars === stars);
  const wish = summonLedger().wish;
  if (pool.includes(wish)) pool.push(wish);
  return pool;
}
// Keep the full reel and restrict eligible stops on guaranteed draws.
// A guaranteed Epic+ only upgrades Common stops. Ultra retains its 5% chance.
function spinStrip() {
  const strip = shuffle(
    summonTiers.flatMap((tier, index) => {
      const pool = summonPool(index + 3);
      return Array.from({ length: (tier.rate * 40) / 100 }, () => pick(pool));
    }),
  );
  const start = 4;
  const rates = summonRates();
  let slot = Math.floor(Math.random() * strip.length);
  if (rates[heroes[strip[slot]].stars - 3] === 0) {
    const stars = rates[1] ? 4 : 5;
    slot = pick(strip.map((id, i) => i).filter((i) => heroes[strip[i]].stars === stars));
  }
  const finish = strip.length + slot + (slot < start ? strip.length : 0);
  const landing = finish + (Math.random() - 0.5) * 0.68;
  const cards = Array.from({ length: finish + 6 }, (_, i) => strip[i % strip.length]);
  return { cards, start, landing };
}
function reelCards(cards) {
  return cards
    .map(
      (id) =>
        `<div class="reelCell" data-id="${id}" style="--tone:${tierOf(id).color}"><div>${face(id)}<span><small>${tierOf(id).name}</small><b>${heroes[id].name}</b></span></div></div>`,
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
    free ? "Daily gift" : batch ? "Summon " + (index + 1) + " / " + rewards.length : "Star Summon",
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
    t = tierOf(id);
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
function summonReward(id, free) {
  const level = s.lv[id];
  let result;
  if (!level) {
    unlockFighter(id);
    result = "New fighter · Lv 1";
  } else if (free && level < 40) {
    // The daily gift covers the whole level without draining the player's runes.
    const a = s.friends[id];
    const cost = levelCost(id);
    a.runes = (a.runes || 0) + cost;
    spendRunes(id, cost);
    advanceLevel(id);
    result = "Level up · Lv " + level + " → " + s.lv[id] + vaultLevelNotice(id);
  } else {
    s.shards++;
    result = (level >= 40 ? "Max level" : "Duplicate") + " · +1 shared rune";
  }
  return { id, result };
}
function drawSummons(count, free = false) {
  if (match || inWar || !drawSizes.includes(count)) return [];
  if (free) {
    if (count !== 1 || !dailyReady()) return [];
    s.lastFreeDay = summonDay();
  } else {
    if (s.gems < drawPrice * count) return [];
    s.gems -= drawPrice * count;
  }
  const book = summonLedger();
  const rewards = Array.from({ length: count }, () => {
    const spin = spinStrip();
    const id = spin.cards[Math.round(spin.landing)];
    const reward = summonReward(id, free);
    book.epic = heroes[id].stars >= 4 ? 0 : book.epic + 1;
    book.ultra = heroes[id].stars === 5 ? 0 : book.ultra + 1;
    book.history.unshift({ ...reward, free });
    return { ...reward, spin };
  });
  book.history.splice(30);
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
function summonDetails() {
  const { history, wish } = summonLedger();
  const rates = summonRates();
  const chances = summonTiers
    .map((tier, index) => {
      const pool = summonPool(index + 3);
      const picks = [...new Set(pool)]
        .map((id) => {
          const chance = (rates[index] * (id === wish ? 2 : 1)) / pool.length;
          return `<button data-wish="${id}" aria-pressed="${id === wish}" onclick="chooseWish(${id})">
        ${face(id)}<b>${heroes[id].name}</b><small>${+chance.toFixed(2)}%</small></button>`;
        })
        .join("");
      return `<section style="--tone:${tier.color}"><h3>${tier.name} · ${rates[index]}%</h3><div>${picks}</div></section>`;
    })
    .reverse()
    .join("");
  panel(
    "Wishing star",
    `<div class="wishBook">
    <p>Choose one fighter for double weight within her rarity. Tap again to clear. Switching is free.</p>
    <strong>Next draw chances</strong>
    ${chances}
    <details><summary>Rates & guarantees</summary>
      <p>Base rates · Common 70% · Epic 25% · Ultra rare 5%. Fighters have equal weight unless wished for. Percentages are rounded.</p>
      <p>After 7 Commons, the next draw is 95% Epic and 5% Ultra rare. After 29 draws without an Ultra rare, the next one is guaranteed. Ultra resets both counts. Free summons count, and batches resolve in order.</p>
      <p>Crystal duplicates give 1 shared rune. Daily duplicates grant one level or 1 shared rune at Lv 40.</p>
    </details>
    ${btn("History · " + history.length, "summonHistory()")}
  </div>`,
    "wish",
    summonDetails,
  );
}
function chooseWish(id) {
  if (modal !== "wish" || !ids.includes(id)) return;
  const book = summonLedger();
  book.wish = book.wish === id ? null : id;
  save();
  const sheet = $("panel"),
    top = sheet.scrollTop;
  summonDetails();
  sheet.scrollTop = top;
  sheet.querySelector(`[data-wish="${id}"]`)?.focus({ preventScroll: true });
}
function summonHistory() {
  const { history } = summonLedger();
  panel(
    "Summon history",
    history.length
      ? `<small>Last ${history.length} draws · Newest first</small>
    <div class="drawList">${history.map(({ id, result, free }) => `<button onclick="profile(${id})" style="--tier:${tierOf(id).color}">${face(id)}<span><small>${free ? "Daily" : "Crystal"}</small><h3>${heroes[id].name}</h3></span><strong>${result}</strong></button>`).join("")}</div>`
      : "<p>No summons recorded yet.</p>",
    "summonHistory",
    summonHistory,
  );
}
function summon() {
  const { epic, ultra, wish } = summonLedger();
  const epicLeft = Math.min(epicLimit - epic, ultraLimit - ultra);
  const countdown = (n) => (n === 1 ? "next" : "≤ " + n);
  panel(
    "Star Summon",
    `<div class="summonHall ${s.motion ? "animating" : ""}">
 <section class="reelScene preview">${gateDial()}${reelMarkup([7, 4, 6, 0, 9, 11, 10, 8, 3, 5, 1, 2], 5)}</section>
 <div class="summonActions">
 <button class="wishStrip" onclick="summonDetails()" aria-label="Wishing star, draw chances and history">
   <span>${wish === null ? icon("star") + " Wish" : face(wish) + heroes[wish].name}</span>
   <b>Epic+ ${countdown(epicLeft)}</b><b>Ultra ${countdown(ultraLimit - ultra)}</b>${icon("chevron-right")}
 </button>
 <div class="drawStatus"><span aria-label="${s.gems} crystals">${gem}${fmt(s.gems)}</span>
 <button id="dailyPull" onclick="pull(1,true)" ${dailyReady() ? "" : "disabled"}>${dailyText()}</button></div>
 <div class="drawButtons">${drawSizes.map((n) => `<button aria-label="Summon ${n} for ${drawPrice * n} crystals" onclick="pull(${n})" ${s.gems < n * drawPrice ? "disabled" : ""}>Summon ×${n} <span>${gem}${drawPrice * n}</span></button>`).join("")}</div>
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
    { id, result } = rewards[index],
    h = heroes[id],
    tier = tierOf(id),
    batch = rewards.length > 1;
  const moving = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const glints = Array.from({ length: 24 }, (_, i) => {
    const angle = (i * Math.PI) / 12,
      dist = 85 + (i % 5) * 15;
    return `<i style="--x:${Math.sin(angle) * dist}%;--y:${Math.cos(angle) * dist}%;--wait:${(i % 4) * 55}ms"></i>`;
  }).join("");
  panel(
    free ? "Daily gift" : batch ? "Summon " + (index + 1) + " / " + rewards.length : "Star Summon",
    `<div class="revealView" style="--tier:${tier.color}">
 <div class="summonStage unveiling ${moving ? "casting" : ""}">
 <div class="halo"></div>${gateDial()}
 <div class="ghostPortrait">${face(id)}</div>
 <div class="summonStone">${itemArt(h.stars + 10)}</div>
 <div class="risingStar">${sprite(id)}</div>
 <div class="stardust">${glints}</div>
 <div class="flashLine"></div>
 <section aria-live="polite" class="summonTitle"><b>${tier.name}</b><h3>${h.name}</h3><p>${raceTraits(id)}<br>${arenaRole(id)} · ${h.skill}</p>
 <strong>${result}</strong></section>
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
      thump(h.stars * 0.21);
      sample("bloom", 0.64, h.stars === 5 ? 0.84 : 1.14);
      if (h.stars > 3) sample("glass", 0.46, 1.45);
      uiCue("reveal", h.stars);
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
    `<div class="drawList">${reveal.rewards.map(({ id, result }) => `<button onclick="profile(${id})" style="--tier:${tierOf(id).color}">${face(id)}<span><small>${tierOf(id).name}</small><h3>${heroes[id].name}</h3></span><strong>${result}</strong></button>`).join("")}</div>${btn("Done", "summon()", true)}`,
    "summary",
  );
}
