// Price in crystals using the Supplies exchange (2,000 gold buys 160 crystals).
// Compare with buying separate five-card packs. No surcharge for Eclipse.
const packBundles = [
  { id: "satchel", name: "Scout’s Satchel", packs: 1, gold: 900, nectar: 2, runes: 0, charms: 0, eclipse: false, discount: 10 },
  { id: "cache", name: "Captain’s Cache", packs: 3, gold: 3000, nectar: 7, runes: 1, charms: 0, eclipse: false, discount: 15 },
  { id: "hoard", name: "Royal Hoard", packs: 5, gold: 6400, nectar: 12, runes: 2, charms: 1, eclipse: false, discount: 20 },
  { id: "eclipse", name: "Eclipse Vault", packs: 10, gold: 18000, nectar: 24, runes: 5, charms: 2, eclipse: true, discount: 25 },
].map(deal => {
  const extras = deal.gold + deal.nectar * supplies[0][1] +
    deal.runes * supplies[1][1] + deal.charms * supplies[2][1];
  const retail = deal.packs * 5 * drawPrice + Math.round(extras * 160 / supplies[3][1]);
  return { ...deal, retail, price: Math.round(retail * (100 - deal.discount) / 100) };
});

function packDealsLink() {
  return s.pendingPack ? btn("Resume pack", "summon()")
    : btn(icon("gift") + " Pack deals " + icon("chevron-right"), "showPackDeals()");
}

function dealContents(deal) {
  const random = deal.packs - Number(deal.eclipse);
  const packs = Array.from({length:deal.packs}, (_,i)=>{
    const offset = i - (deal.packs-1)/2;
    const tilt = offset * Math.min(9, 36/deal.packs);
    const art = i===random ? wrapper({count:5,tier:2}) :
      `<div class="foil" style="--foil:${deal.eclipse ? "#a8a0e8" : "var(--tint)"};--angle:36deg">
        <i></i><strong>Random</strong><div class="seal"><b>?</b></div><em>×5</em></div>`;
    return `<div style="--x:${offset*Math.min(34,170/deal.packs)}px;--tilt:${tilt}deg;--y:${Math.abs(tilt)*0.45}px">${art}</div>`;
  }).join("");
  const loot = [[deal.gold,"Gold",coin],[deal.nectar,"Nectar",itemArt(0)],
    [deal.runes,"Runes",itemArt(1)],[deal.charms,"Charms",itemArt(2)]];
  return `<div class="dealFan" aria-hidden="true">${packs}</div>
    <div class="dealCount">${random} random pack${random===1?"":"s"}${deal.eclipse?" <strong>+ 1 Eclipse</strong>":""} · ${deal.packs*5} cards</div>
    <div class="dealLoot">${loot.filter(([n])=>n).map(([n,label,art])=>
      `<span>${art}<b>${fmt(n)}</b><small>${label}</small></span>`).join("")}</div>`;
}

function showPackDeals() {
  if (s.pendingPack) return summon();
  panel("Pack deals", `<section class="dealShelf">
    <div class="dealHeading"><span>5 cards per pack</span><b>${gem} ${fmt(s.gems)}</b></div>
    ${packBundles.map((deal,i) => {
      return `<article style="--tint:${["#88ead7","#9ebeff","#d3a2ff","#ffcc73"][i]}">
        <h3>${icon(["moon","shield","crown","sparkles"][i])}${deal.name}<small>−${deal.discount}%</small></h3>
        ${dealContents(deal)}
        <button class="btn gold" aria-label="Buy ${deal.name} for ${deal.price} crystals" onclick="buyPackDeal('${deal.id}')" ${s.gems<deal.price?"disabled":""}>
          Buy ${gem} <s>${fmt(deal.retail)}</s> ${fmt(deal.price)}
        </button></article>`;
    }).join("")}
    <small>1 Moon Nectar restores 1 stamina. Savings use individual pack and supply prices.</small>
  </section>`, "packDeals", showPackDeals);
}

function buyPackDeal(id) {
  if (modal !== "packDeals" || match || inWar || s.pendingPack) return;
  const deal = packBundles.find(d=>d.id===id);
  if (!deal || s.gems < deal.price) return;
  s.gems -= deal.price;
  s.gold += deal.gold;
  s.nectar += deal.nectar;
  s.shards += deal.runes;
  s.boost += deal.charms;
  // Roll all random slots independently, including when an earlier pack was Eclipse.
  const tiers = Array.from({length:deal.packs}, (_,i) =>
    deal.eclipse && i===deal.packs-1 ? 2 : weightedTier(packTypes.map(p=>p.rate)));
  const packs = tiers.map((tier,i)=>({
    tier, count:5, rewards:settlePack(5,tier), torn:false, opened:[],
    position:i+1, total:deal.packs,
  }));
  s.pendingPack = packs.shift();
  s.pendingPack.remaining = packs;
  save();
  render();
  showPack();
}
