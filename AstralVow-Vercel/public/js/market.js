const coin = '<i class="currency"></i>',
  gem = '<i class="currency crystal"></i>';
const supplies = [
  ["Moon Nectar", 300, "+1 stamina"],
  ["Enhancement Rune", 900, "+10% training XP"],
  ["Battle Charm", 1200, "Next fight · +10% HP & ATK"],
  ["160 Crystals", 2000, "1 summon"],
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
// Prices are calculated from the same singles sold in Supplies and Gifts.
// A stable ID keeps saved stock valid if the shelf order changes.
const storeSets = [
  {
    id: "dawn",
    name: "First Light",
    runes: 2,
    crystals: 160,
    discount: 20,
    once: true,
    tint: "#d69347",
  },
  { id: "forge", name: "Forge Cache", runes: 5, discount: 15, tint: "#896ed8" },
  { id: "siege", name: "Siege Reliquary", runes: 15, discount: 20, tint: "#bd577a" },
  { id: "starlit", name: "Starfall", crystals: 480, charms: 1, discount: 15, tint: "#6084dc" },
  { id: "garden", name: "Moonlit Garden", gifts: [0, 1, 6], discount: 15, tint: "#42b493" },
  { id: "harbor", name: "Lantern Row", gifts: [2, 8, 11], discount: 15, tint: "#47a7ca" },
];
function setPrice(pack) {
  const retail =
    (pack.runes || 0) * supplies[1][1] +
    (pack.charms || 0) * supplies[2][1] +
    ((pack.crystals || 0) / 160) * supplies[3][1] +
    (pack.gifts || []).reduce((sum, id) => sum + gifts[id][1], 0);
  return Math.round((retail * (100 - pack.discount)) / 100);
}
function storeStock() {
  const date = summonDay();
  if (!s.storeStock || s.storeStock.date < date) s.storeStock = { date, sold: [] };
  return s.storeStock;
}
function refreshStore() {
  if (modal !== "store") return;
  const store = $("panel").querySelector(".boutique");
  if (!store || Number(store.dataset.date) >= summonDay()) return;
  const top = $("panel").scrollTop;
  showBoutique(
    store.dataset.tab === "gifts",
    Number(store.dataset.recipient),
    store.dataset.tab === "sets",
  );
  $("panel").scrollTop = top;
}
function setCard(pack, stock) {
  const sold = pack.once ? s.firstLight : stock.sold.includes(pack.id);
  const price = setPrice(pack);
  const contents = [];
  const art = [];
  if (pack.runes) {
    contents.push(pack.runes + " shared runes");
    art.push(itemArt(1));
  }
  if (pack.crystals) {
    contents.push(pack.crystals + " crystals");
    art.push(itemArt(3));
  }
  if (pack.charms) {
    contents.push("1 battle charm");
    art.push(itemArt(2));
  }
  for (const id of pack.gifts || []) {
    contents.push(gifts[id][0]);
    art.push(giftArt(id));
  }
  if (art.length === 1) art.push(art[0], art[0]);
  const tag = pack.once ? "Once" : "Daily";
  return `<article class="ware setCard" style="--setTint:${pack.tint}">
  <div class="setArt">${art.join("")}</div>
  <small>${tag} · Save ${pack.discount}%</small>
  <div><h3>${pack.name}</h3><p>${contents.join(" · ")}</p></div>
  <button class="storePrice" ${sold || s.gold < price ? "disabled" : ""}
   aria-label="${sold ? "Purchased" : "Buy"} ${pack.name} for ${price} gold"
   onclick="buySet('${pack.id}',${stock.date})">
   ${sold ? icon("check") + " Purchased" : coin + fmt(price) + " <span>Buy</span>"}
  </button></article>`;
}
function buySet(id, date) {
  if (modal !== "store" || match || inWar) return;
  const pack = storeSets.find((item) => item.id === id);
  const stock = storeStock();
  if (!pack || stock.date !== date || (pack.once ? s.firstLight : stock.sold.includes(id))) return;
  const cost = setPrice(pack);
  if (s.gold < cost) return toast("Earn more gold in the arena");
  const scroll = $("panel").scrollTop;
  const recipient = Number($("panel").querySelector(".boutique").dataset.recipient);
  s.gold -= cost;
  if (pack.once) s.firstLight = true;
  else stock.sold.push(id);
  s.shards += pack.runes || 0;
  s.gems += pack.crystals || 0;
  s.boost += pack.charms || 0;
  for (const gift of pack.gifts || []) s.gifts[gift]++;
  render();
  showBoutique(false, recipient, true);
  $("panel").scrollTop = scroll;
  uiCue("coin", !!pack.gifts);
  toast(pack.name + " · Items received");
}
function market() {
  showBoutique(false);
}
function shopGifts(i = -1) {
  showBoutique(true, i);
}
function showBoutique(isGift, i = -1, sets = false) {
  const stock = storeStock();
  const tab = sets ? "sets" : isGift ? "gifts" : "supplies";
  const who = i >= 0 ? heroes[i].name : "";
  const status = [
    (s.nectar || 0) + " owned",
    s.shards + " shared",
    s.boost ? s.boost + " ready" : "",
    fmt(s.gems) + " owned",
  ];
  const entries = isGift ? gifts : supplies;
  const cards = sets
    ? storeSets.map((pack) => setCard(pack, stock)).join("")
    : entries
        .map(([name, cost, info], j) => {
          const available = s.gold >= cost;
          const tag = isGift
            ? [s.gifts[j] ? s.gifts[j] + " owned" : "", giftNote(i, j).replace(/^ · /, "")]
                .filter(Boolean)
                .join(" · ")
            : status[j];
          return `<article class="ware">
  <div class="wareArt">${isGift ? giftArt(j) : itemArt(j)}${tag ? `<small>${tag}</small>` : ""}</div>
  <div><h3>${name}</h3><p>${info}</p></div>
  <button class="storePrice" aria-label="Buy ${name} for ${cost} gold" ${available ? "" : "disabled"} onclick="${isGift ? "buyGift(" + j + "," + i + ")" : "buy(" + j + "," + i + ")"}">${coin}${fmt(cost)} <span>Buy</span></button>
 </article>`;
        })
        .join("");
  const recipient =
    isGift && who
      ? `<div class="recipient">${face(i)}<p><strong>${who}</strong></p>${btn("Gift bag", "room(" + i + ",0,'give')", true)}</div>`
      : "";
  panel(
    "Arcane Store",
    `<div class="boutique" data-tab="${tab}" data-date="${stock.date}" data-recipient="${i}">
 <div class="storeTop"><div class="shelfTabs" role="group" aria-label="Store categories"><button aria-pressed="${tab === "supplies"}" onclick="showBoutique(false,${i})">Supplies</button><button aria-pressed="${sets}" onclick="showBoutique(false,${i},true)">Sets</button><button aria-pressed="${isGift}" onclick="shopGifts(${i})">Gifts</button></div>
 <span aria-label="${s.gold} gold">${coin}${fmt(s.gold)}</span></div>
 ${recipient}
 ${!isGift && !sets ? btn(icon("shuffle")+" Card Trader", "openTrader()") : ""}
 ${!isGift ? packDealsLink() : ""}
 ${!isGift && !sets && s.nectar ? btn("Use Moon Nectar · " + s.nectar, "energyHub()") : ""}
 ${sets ? globalThis.sleeveLink?.() || "" : ""}
 ${sets ? btn(icon("star") + " Star Summon " + icon("chevron-right"), "summon()") : ""}
 <div class="shelf ${sets ? "packShelf" : isGift ? "keeps" : "stock"}">${cards}</div>
 ${sets ? "<small>Restock · 00:00 UTC</small>" : isGift ? "" : `<div class="row between"><small>${s.league.marks} marks</small>${exchangeButton()}</div>`}
 </div>`,
    "store",
    () => showBoutique(isGift, i, sets),
  );
}
function stockNectar() {
  if (match || s.gold < supplies[0][1]) return false;
  s.gold -= supplies[0][1];
  s.nectar = (s.nectar || 0) + 1;
  return true;
}
function purchase(index, isGift, recipient = -1) {
  const items = isGift ? gifts : supplies,
    item = items[index];
  if (!Number.isInteger(index) || !item || match || inWar) return;
  if (s.gold < item[1]) return toast("Earn more gold in the arena");
  const scroll = $("panel").scrollTop;
  if (!isGift && index === 0) stockNectar();
  else {
    s.gold -= item[1];
    if (isGift) s.gifts[index]++;
    else if (index === 1) s.shards++;
    else if (index === 2) s.boost++;
    else s.gems += 160;
  }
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
      : ["Moon Nectar added", "Shared rune acquired", "Charm equipped", "+160 crystals"][index],
  );
}
function buy(index, recipient = -1) {
  purchase(index, false, recipient);
}
function buyGift(index, recipient = -1) {
  purchase(index, true, recipient);
}
const rivalCrests = ["moon", "flower-2", "sparkles", "crown", "star", "gem", "shield", "flame"];
s.ratings = [1010, 1170, 940, 1060, 855, 1300, 1450, 965].map((initial, i) => s.ratings?.[i] ?? initial);

function rateMatch(rival, tournament, win) {
  const prior = s.rating;
  const delta = tournament ? (win ? 38 : -24) : win ? 25 : -12;
  s.rating = Math.max(0, s.rating + delta);
  s.bestRating = Math.max(s.bestRating || 0, prior, s.rating);
  if (bots[rival]) s.ratings[rival] = Math.max(0, s.ratings[rival] - delta);
}
function rankList(rows, label) {
  return `<section class="rankList"><div class="rankHeading"><span>Place · Coven</span><span>${label}</span></div><ol>${rows
    .map(
      ({ name, own, crest, value, visit }, i) =>
        `<li class="${own ? "rankSelf" : ""}"><b>${i + 1}</b><i>${icon(crest)}</i>
  <span>${name}${own && s.teamName ? " <em>You</em>" : ""}</span><strong>${value}</strong>${visit ? `<button class="rankVisit" aria-label="Scout ${name}" onclick="${visit}">${icon("chevron-right")}</button>` : ""}</li>`,
    )
    .join("")}</ol></section>`;
}
function ranks() {
  const rows = bots.map((name, i) => ({ name, crest: rivalCrests[i], value: s.ratings[i], visit: "visitRival("+i+")" }));
  rows.push({ name: teamName(), own: true, crest: "wand-sparkles", value: s.rating });
  rows.sort((a, b) => b.value - a.value);
  const index = rows.findIndex((row) => row.own);
  const target = index
    ? fmt(rows[index - 1].value - s.rating + 1) + " points to pass " + rows[index - 1].name
    : fmt(s.rating - rows[1].value) + " points ahead of " + rows[1].name;
  const total = s.wins + s.loss;
  panel(
    "Rankings",
    `<div class="rankBanner"><strong>#${index + 1}</strong><div><b>${fmt(s.rating)} rating</b><small>${target}</small></div>${icon("trophy")}</div>` +
      rankList(
        rows.map((row) => ({ ...row, value: fmt(row.value) })),
        "Rating",
      ) +
      `<small>All modes · ${s.wins}W / ${s.loss}L${total ? " · " + Math.round((s.wins / total) * 100) + "% wins" : ""}</small>
`,
    "rankings", ranks,
  );
}

// Rivals face left, exactly as they spawn on the opposing half of the arena.
function scoutingGrid(team, levels, captain, manual = null, enemy = true) {
  const slots = arenaFormation(team,manual);
  const labels = enemy ? ["Front","Mid","Back"] : ["Back","Mid","Front"];
  return `<div class="scoutGrid">${labels.map(label=>`<small>${label}</small>`).join("")}
    ${Array.from({length:9},(_,i)=>{
      const slot = enemy ? i + 2 - 2*(i%3) : i;
      const j = team.findIndex(id=>slots[id]===slot);
      if (j<0) return '<div></div>';
      const id = team[j];
      return `<div class="scoutUnit">${face(id)}${id===captain?'<i aria-label="Captain">'+icon("crown")+'</i>':""}
        <b>${heroes[id].name} · ${levels[j]}</b><small>${arenaRole(id)}</small></div>`;
    }).join("")}</div>`;
}
function visitRival(index) {
  if (!bots[index]) return;
  const club = war?.clubs.findIndex((c,j)=>j>0 && c.name===bots[index]);
  if (club>0 && !war.complete) return scoutClub(club);
  const step = s.league.games + (index - s.league.games % bots.length + bots.length) % bots.length;
  const projected = leagueRoster(step);
  const preview = s.scouting?.[index] || {
    source:"League projection", team:projected, captain:projected[0],
    levels:projected.map(()=>Math.min(leagueStanding().level,rivalCeiling(s.team,s.lv))),
  };
  const {team,levels,captain,slots,source} = preview;
  panel(bots[index], `<div class="row between"><b>${source}</b><small>${fmt(s.ratings[index])} rating</small></div>
    ${scoutingGrid(team,levels,captain,slots)}
    <small>${icon("crown")} ${heroes[captain].name} · Captain</small>
    ${chemistrySummary(team)}<p>${traitText(team)}</p>`, "scout-"+index);
}
