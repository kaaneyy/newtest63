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

function showPackDeals() {
  if (s.pendingPack) return summon();
  panel("Pack deals", `<section class="dealShelf">
    <div class="dealHeading"><span>5 cards per pack</span><b>${gem} ${fmt(s.gems)}</b></div>
    ${packBundles.map((deal,i) => {
      const extras = [fmt(deal.gold)+" gold", deal.nectar+" Nectar",
        deal.runes && deal.runes+" "+(deal.runes===1?"rune":"runes"),
        deal.charms && deal.charms+" "+(deal.charms===1?"charm":"charms")].filter(Boolean);
      return `<article style="--tint:${["#88ead7","#9ebeff","#d3a2ff","#ffcc73"][i]}">
        <h3>${icon(["moon","shield","crown","sparkles"][i])}${deal.name}<small>−${deal.discount}%</small></h3>
        <b>${deal.eclipse ? "9 random packs + 1 Eclipse" : deal.packs+" random pack"+(deal.packs===1?"":"s")}</b>
        <p>${extras.join(" · ")}</p>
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
  // Each five-card pack settles independently. Persist one combined reveal.
  const tiers = Array.from({length:deal.packs}, (_,i) =>
    deal.eclipse && i===deal.packs-1 ? 2 : weightedTier(packTypes.map(p=>p.rate)));
  const rewards = tiers.flatMap(tier=>settlePack(5, tier));
  s.pendingPack = {bundle:deal.name, tiers, tier:Math.max(...tiers),
    count:rewards.length, rewards, torn:false, opened:[]};
  save();
  render();
  showPack();
}
