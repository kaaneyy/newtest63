// The free and crystal draws share one rarity table. All rewards settle before the animation.
const summonTiers = [
  { name: "Common", rate: 55, color: "#71d9ff", notes: [392, 523, 784] },
  { name: "Epic", rate: 35, color: "#cf92ff", notes: [392, 523, 659, 784, 1047] },
  { name: "Ultra rare", rate: 10, color: "#ffcf60", notes: [523, 659, 784, 1047, 1319, 1568, 2093] },
];
const tierOf = (id) => summonTiers[heroes[id].stars - 3];
const summonDay = () => Math.floor(now() / day);
function dailyReady() {
  return (s.lastFreeDay ?? -1) < summonDay();
}
function dailyText() {
  return dailyReady()
    ? icon("gift") + " Summon free"
    : "Next free draw · " + new Date(day - (now() % day)).toISOString().slice(11, 19);
}
function refreshDaily() {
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
// Shuffle a complete strip in the advertised proportions. The continuous stop
// position determines the winning slot. Keep the same stop for resize and skip.
function spinStrip() {
  const strip = shuffle(
    summonTiers.flatMap((tier, index) => {
      const pool = ids.filter((id) => heroes[id].stars === index + 3);
      return Array.from({ length: (tier.rate * 40) / 100 }, () => pick(pool));
    }),
  );
  const start = 4;
  const finish = start + strip.length + Math.floor(Math.random() * strip.length);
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
    `<section class="reelScene">${gateDial()}<h3>Celestial Assembly</h3>
 ${reelMarkup(cards, start)}
 <div class="reelResult" role="status">The center marker selects your fighter</div>
 </section><div class="row">${batch ? btn("Show all", "summonSummary()") : ""}${btn("Skip spin", "stopSummon()", true)}</div>`,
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
      tone(800 + 260 * p, 0.045, "triangle", 0.056, 360);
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
  chime(t.notes);
  setTimeout(() => {
    if (scene.isConnected && modal === "rolling") revealFighter();
  }, 1050);
}
function summonReward(id, free) {
  const level = s.lv[id];
  let result;
  if (!level) {
    unlockFighter(id);
    result = "New fighter · Lv 11";
  } else if (free && level < 40) {
    // The daily gift covers the whole level without draining the player's runes.
    const a = s.friends[id];
    a.runes = (a.runes || 0) + levelCost;
    spendRunes(id, levelCost);
    advanceLevel(id);
    result = "Level up · Lv " + level + " → " + s.lv[id];
  } else {
    s.shards++;
    result = (level >= 40 ? "Max level" : "Duplicate") + " · +1 shared rune";
  }
  return { id, result };
}
function drawSummons(count, free = false) {
  if (match || inWar || ![1, 5].includes(count)) return [];
  if (free) {
    if (count !== 1 || !dailyReady()) return [];
    s.lastFreeDay = summonDay();
  } else {
    if (s.gems < 160 * count) return [];
    s.gems -= 160 * count;
  }
  const rewards = Array.from({ length: count }, () => {
    const spin = spinStrip();
    const id = spin.cards[Math.round(spin.landing)];
    return { ...summonReward(id, free), spin };
  });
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
function summon() {
  panel(
    "Star Summon",
    `<div class="summonHall ${s.motion ? "animating" : ""}">
 ${balance()}
 <section class="reelScene preview">${gateDial()}<h3>Celestial Assembly</h3>${reelMarkup([7, 4, 6, 0, 2, 8, 3, 5, 1], 4)}<small>All nine fighters · Equal chances within each rarity</small></section>
 <div class="odds">${summonTiers.map((t, i) => `<span style="color:${t.color}">${itemArt(13 + i)}<b>${t.name}</b> ${t.rate}%</span>`).join("")}</div>
 <div class="dailyBox"><button id="dailyPull" onclick="pull(1,true)" ${dailyReady() ? "" : "disabled"}>${dailyText()}</button><small>Daily gift · Resets at midnight UTC. Unlock a fighter or give her a level. At Lv 40, get a shared rune.</small></div>
 <div class="drawButtons">${[1, 5].map((n) => `<button onclick="pull(${n})" ${s.gems < n * 160 ? "disabled" : ""}>Summon ×${n} <span>${gem}${160 * n}</span></button>`).join("")}</div>
 <small>Crystal draw duplicates give 1 shared rune each.</small>
 <div class="summonLinks">${btn("Store", "market()")}${btn("Coven", "team()")}</div>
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
 <section aria-live="polite" class="summonTitle"><b>${tier.name}</b><h3>${h.name}</h3><p>${h.race} · ${arenaRole(id)} · ${h.skill}</p>
 <strong>${result}</strong></section>
 </div>
 <div class="row revealChoices">${batch ? btn("Show all", "summonSummary()") + btn(index === rewards.length - 1 ? "Results" : "Next fighter", "nextReveal()", true) : btn("View fighter", "profile(" + id + ")") + btn("Done", "summon()", true)}</div>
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
      chime(tier.notes);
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
    `<div class="drawList">${reveal.rewards.map(({ id, result }) => `<button onclick="profile(${id})" style="--tier:${tierOf(id).color}">${face(id)}<span><small>${tierOf(id).name}</small><h3>${heroes[id].name}</h3></span><strong>${result}</strong></button>`).join("")}</div>${balance()}${btn("Done", "summon()", true)}`,
    "summary",
  );
}
