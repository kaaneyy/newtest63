const coin = '<i class="currency"></i>',
  gem = '<i class="currency crystal"></i>';
const supplies = [
  ["Moon Nectar", 850, "Refresh every fighter by 1 energy, up to 5."],
  ["Enhancement Rune", 900, "Two runes add a level. Also used for ability ranks."],
  ["Battle Charm", 1200, "Boost HP and attack by 10% in your next fight."],
  ["160 Crystals", 2000, "Open the gate for one Star Summon."],
];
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
  <div class="wareArt">${itemArt(isGift ? j + 4 : j)}<small>${isGift ? s.gifts[j] + " owned" + giftNote(i, j) : status[j]}</small></div>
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
  chime([659, 988, 1319]);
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
