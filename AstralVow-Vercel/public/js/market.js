const coin = '<i class="currency"></i>',
  gem = '<i class="currency crystal"></i>';
const supplies = [
  ["Moon Nectar", 850, "Refresh every fighter by 1 energy, up to 5."],
  ["Enhancement Rune", 900, "Two runes add a level. Also used for ability ranks."],
  ["Battle Charm", 1200, "Boost HP and attack by 10% in your next fight."],
  ["160 Crystals", 2000, "Open the gate for one Star Summon."],
];
// The last three treasure-atlas slots belong to summon gems. Keep the new
// gifts separate so a saved gift index can never change a summon illustration.
const extraGiftArt = [
  `<g transform="rotate(-10 60 60)" stroke="#fff0ac" stroke-width="2">
    <path fill="none" stroke="#df944f" stroke-width="9" d="M21 65Q17 11 56 15T101 64"/>
    <rect x="18" y="44" width="86" height="59" rx="12" fill="url(#brass)"/>
    <rect x="24" y="47" width="74" height="51" rx="6" fill="#713641"/>
    <path fill="url(#sky)" d="M16 50Q16 38 28 38H94Q106 38 106 50L103 68Q61 86 19 68Z"/>
    <path fill="#fff5cb" d="M61 64L34 50L41 62L57 70L85 60L90 50Z"/>
    <rect x="52" y="59" width="17" height="28" rx="4" fill="url(#brass)"/>
    <path fill="#56edff" d="M60 61L68 69L60 77L53 69Z"/>
  </g>`,
  `<g transform="rotate(36 60 60)" stroke="#fff0ac" stroke-width="2">
    <path fill="url(#metal)" d="M52 56H68L74 106H46Z"/>
    <path fill="#4c58aa" stroke="none" d="M58 56H64L66 96L56 101Z"/>
    <path fill="url(#brass)" d="M45 11H75V20L72 25V52L78 61H42L48 52V25L45 20Z"/>
    <rect x="48" y="22" width="24" height="29" rx="3" fill="url(#sky)"/>
    <path fill="#fffad1" d="M60 24L63 34L71 37L63 40L60 49L57 40L49 37L57 34Z"/>
  </g>`,
  `<g transform="rotate(-32 60 60)" stroke="#e2feff" stroke-width="2">
    <path d="M22 47C-6 64 19 84 25 66" fill="none" stroke-width="5"/>
    <path fill="url(#metal)" d="M17 60A30 30 0 0 1 52 29L68 38L108 42V61L78 65Q65 93 46 92A30 30 0 0 1 17 60Z"/>
    <circle cx="44" cy="63" r="24" fill="url(#sky)"/>
    <path fill="#affbf3" d="M23 65Q33 43 55 59Q62 63 65 55Q61 76 45 68T23 65"/>
    <path fill="#36476e" d="M70 40L87 42L85 50L68 50Z"/>
    <path fill="url(#brass)" d="M96 41H102V62H96Z"/>
  </g>`,
].map((shape) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
   <defs>
    ${[
      ["brass", "#bc6531", "#ffe299", "#a8582e"],
      ["metal", "#869dda", "#ffffff", "#657cbc"],
      ["sky", "#56e5ff", "#395eac", "#1b2252"],
    ]
      .map(
        ([id, a, b, c]) =>
          `<linearGradient id="${id}" x2="80%" y2="55%"><stop stop-color="${a}"/><stop offset=".48" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`,
      )
      .join("")}
   </defs>
   ${shape}<path fill="#fffad3" d="M23 17L25 26L32 28L25 30L23 39L21 30L14 28L21 26ZM98 73L101 85L111 88L101 91L98 103L96 91L85 88L96 85Z"/>
   </svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
});
function giftArt(index) {
  if (index < 9) return itemArt(index + 4);
  return `<img class="treasure" alt="" style="background:none" src="${extraGiftArt[index - 9]}">`;
}
function itemArt(id) {
  // The atlas has some optical padding above the lower two rows.
  return `<i aria-hidden="true" class="treasure" style="--item:${((id % 4) * 100) / 3}% ${[0, 31, 63, 96][Math.floor(id / 4)]}%"></i>`;
}
function balance() {
  return `<div class="purse"><span>${coin}${fmt(s.gold)}</span><span>${gem}${fmt(s.gems)}</span><span>${itemArt(1)}${s.shards} runes</span></div>`;
}
function market() {
  showBoutique(false);
}
function shopGifts(i = -1) {
  showBoutique(true, i);
}
function showBoutique(isGift, i = -1) {
  const who = i >= 0 ? heroes[i].name : "";
  const needsEnergy = s.energy.some((e) => e < 5);
  const status = [
    needsEnergy ? "Instant" : "Fully charged",
    s.shards + " shared",
    s.boost + " ready",
    "1 summon",
  ];
  const entries = isGift ? gifts : supplies;
  const cards = entries
    .map(([name, cost, info], j) => {
      const available = s.gold >= cost && (isGift || j !== 0 || needsEnergy);
      return `<article class="ware">
  <div class="wareArt">${isGift ? giftArt(j) : itemArt(j)}<small>${isGift ? s.gifts[j] + " owned" + giftNote(i, j) : status[j]}</small></div>
  <div><h3>${name}</h3><p>${info}</p></div>
  <button class="storePrice" aria-label="Buy ${name} for ${cost} gold" ${available ? "" : "disabled"} onclick="${isGift ? "buyGift(" + j + "," + i + ")" : "buy(" + j + "," + i + ")"}">${coin}${fmt(cost)} <span>Buy</span></button>
 </article>`;
    })
    .join("");
  const feature = isGift
    ? who
      ? `<div class="recipient">${face(i)}<p><strong>${who}</strong> · “${giftVoices[i][0]}”</p>${btn("Gift bag", "room(" + i + ",0,'give')", true)}</div>`
      : `<button class="counterBanner" onclick="castle()">${face(3)}<span><b>Find her favorite</b>Visit the castle for clues. A perfect gift earns +15 bond.</span>${icon("chevron-right")}</button>`
    : `<button class="counterBanner" onclick="summon()">${itemArt(15)}<span><b>${dailyReady() ? "Free daily summon" : "Star Summon"}</b>${dailyReady() ? "Meet a new fighter or level up one you know." : "Use crystals to summon a fighter."}</span>${icon("chevron-right")}</button>`;
  panel(
    "Arcane Store",
    `<div class="boutique">${balance()}
 <div class="shelfTabs"><button aria-pressed="${!isGift}" onclick="showBoutique(false,${i})">${icon("store")} Supplies</button><button aria-pressed="${isGift}" onclick="shopGifts(${i})">${icon("gift")} Gifts</button></div>
 ${feature}
 <div class="shelf ${isGift ? "keeps" : "stock"}">${cards}</div>
 ${
   isGift
     ? `<small>Each gift is used once. A mismatch earns no bond. All prices are in earned gold.</small>${who ? btn("Return to " + who, "room(" + i + ",0,'give')") : btn("Visit the castle", "castle()")}`
     : `<div class="row">${exchangeButton()}${btn("View Coven", "team()")}</div><small>${s.league.marks} League marks · All prices use earned gold. Charms activate automatically.</small>`
 }
 </div>`,
    "store",
    () => showBoutique(isGift, i),
  );
}
function purchase(index, isGift, recipient = -1) {
  const items = isGift ? gifts : supplies,
    item = items[index];
  if (!item || match || inWar) return;
  if (s.gold < item[1]) return toast("Earn more gold in the arena");
  if (!isGift && index === 0 && !s.energy.some((e) => e < 5)) return toast("All fighters are rested");
  const scroll = $("panel").scrollTop;
  s.gold -= item[1];
  if (isGift) s.gifts[index]++;
  else if (index === 0) {
    s.energy = s.energy.map((e) => Math.min(5, e + 1));
    if (s.energy.every((e) => e === 5)) s.refill = 0;
  } else if (index === 1) s.shards++;
  else if (index === 2) s.boost++;
  else s.gems += 160;
  render();
  showBoutique(isGift, recipient);
  $("panel").scrollTop = scroll;
  if (s.motion)
    $("panel")
      .querySelectorAll(".wareArt .treasure")
      [index].animate([{ scale: 1.18, filter: "brightness(2)" }, { scale: 1 }], 390);
  uiCue("coin", isGift);
  toast(
    isGift
      ? item[0] + " · " + s.gifts[index] + " in bag"
      : ["Energy restored", "Shared rune acquired", "Charm equipped", "+160 crystals"][index],
  );
}
function buy(index, recipient = -1) {
  purchase(index, false, recipient);
}
function buyGift(index, recipient = -1) {
  purchase(index, true, recipient);
}
function ranks() {
  let list = bots.map((n, j) => [n, [1010, 1170, 940, 1060, 855, 1300, 1450, 965][j]]);
  list.push([teamName(), s.rating]);
  list.sort((a, b) => b[1] - a[1]);
  panel(
    "Arena Rankings",
    "<p>Bot league · " +
      s.wins +
      " wins / " +
      s.loss +
      " losses · Win +25 / Loss −12</p><div>" +
      list
        .map(
          ([n, v], j) =>
            '<div class="row item between ' +
            (n === teamName() ? "selected" : "") +
            '"><span>' +
            (j + 1) +
            ". &nbsp; " +
            n +
            "</span><strong>" +
            fmt(v) +
            " " +
            icon("trophy") +
            "</strong></div>",
        )
        .join("") +
      "</div>",
  );
}
