// Each leaf shows one drawable rarity. Deadly is a separate awakening seal.
function openCodex(id, tier, selected, replay=false) {
  const unlocked=ids.filter(i=>s.lv[i]>0);
  id ??= unlocked.includes(s.team[0]) ? s.team[0] : unlocked[0];
  if (match || inWar || !unlocked.includes(id)) return;
  const album=cardAlbum(), hero=heroes[id];
  const count=(t,f)=>album.counts[id+"/"+t+"/"+f] || 0;
  const found=t=>finishes.filter((_,f)=>count(t,f)).length;
  const tiers=summonTiers.map((_,i)=>i).filter(i=>i>=baseTier(id));
  if (!tiers.includes(tier)) tier=tiers.findLast(found) ?? baseTier(id);
  const entries=finishes.map(({name},finish)=>({
    id,tier,finish,name:name || "Original",total:count(tier,finish)
  }));
  entries.push({id,tier:2,finish:0,awakened:true,name:"Deadly",total:Number(s.variants[id]===3)});
  const legacy=album.legacy[id];
  if (legacy) entries.push({id,finish:legacy,name:finishes[legacy].name,total:1,legacy:true});
  const locked=isAway(id);
  const active=selected ?? entries.findLastIndex(x=>x.total && !x.awakened && !x.legacy);
  const index=active<0 ? 0 : active;
  const card=entries[index];
  if (!card || (replay && (!card.total || locked))) return;
  if (replay) playCardSound(card);
  const marks=unlocked.map(i=>`<button id="leaf${i}" role="tab" aria-controls="folio" aria-selected="${i===id}"
    aria-label="${heroes[i].name}" tabindex="${i===id?0:-1}" onclick="openCodex(${i})"
    style="--ribbon:${heroes[i].color}">${face(i,"",0)}<span>${heroes[i].name}</span></button>`).join("");
  const selector=tiers.map(t=>`<button id="tier${t}" aria-pressed="${t===tier}" onclick="openCodex(${id},${t})">
    ${summonTiers[t].name} <b>${found(t)}/${finishes.length}</b></button>`).join("");
  function picture(entry) {
    if (entry.legacy) return `<span class="cardFront" data-finish="${entry.finish}"><small>Archive</small>
      ${face(id,"",entry.finish)}${finishLabel(entry.finish)}<b>${hero.name}</b></span>`;
    return cardFront({...entry,result:entry.total ? "×"+fmt(entry.total) : "Undiscovered"});
  }
  const grid=entries.map((entry,i)=>{
    const available=entry.total && !locked;
    const label=entry.legacy ? "Archive" : entry.name;
    const amount=entry.total ? "×"+fmt(entry.total) : "Undiscovered";
    return `<button id="edition${i}" aria-label="${label}, ${amount}" aria-pressed="${i===index}"
      onclick="openCodex(${id},${tier},${i},true)" ${available?"":"disabled"}>
      <span class="print">${picture(entry)}
        <em>${entry.total ? "×"+fmt(entry.total) : icon("lock")}</em>
      </span><span>${label}</span></button>`;
  }).join("");
  const total=sum(tiers.map(t=>sum(finishes.map((_,f)=>count(t,f)))));
  panel("Encyclopaedia",`<section class="codex ${s.motion?"foilMotion":""}">
    <div class="bookmarks" role="tablist" aria-label="Character bookmarks">${marks}</div>
    <div class="spread" id="folio" role="tabpanel" aria-labelledby="leaf${id}">
      <section class="frontispiece">
        <button id="featuredPrint" class="print" aria-label="${hero.name} · ${card.name}"
          onclick="openCodex(${id},${tier},${index},true)" ${card.total && !locked?"":"disabled"}>${picture(card)}</button>
        <div><h3>${hero.name}</h3><strong>${hero.race} · ${hero.traits.join(" / ")}</strong>
        <p>${hero.bio}</p><b>${hero.skill}</b><p>${hero.desc}</p></div>
      </section>
      <section class="editions">
        <div class="editionHead"><h3>Variants</h3><b>${fmt(total)} summoned</b></div>
        <div class="tierTabs" role="group" aria-label="Card rarity">${selector}</div>
        <div class="plates">${grid}</div>
        <div class="editionFoot">${icon("moon")} Deadly · ${s.ultraCopies[id]}/${deadlyCopies} Ultra rare</div>
      </section>
    </div>
    <div class="bookActions">${btn(icon("sparkles")+" Summon","summon()")}
      ${btn(icon("shuffle")+" Card Trader","openTrader()",true)}</div>
  </section>`,"codex",()=>openCodex(id,tier,selected));
  const strip=$("panel").querySelector(".bookmarks");
  strip.onkeydown=e=>{
    const pos=unlocked.indexOf(id), n=unlocked.length;
    const next={ArrowLeft:unlocked[(pos+n-1)%n],ArrowRight:unlocked[(pos+1)%n],
      Home:unlocked[0],End:unlocked[n-1]}[e.key];
    if (!Number.isInteger(next)) return;
    e.preventDefault();
    openCodex(next);
    $("leaf"+next).focus({preventScroll:true});
  };
  const mark=$("leaf"+id);
  strip.scrollLeft=mark.offsetLeft-(strip.clientWidth-mark.offsetWidth)/2;
  if (s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const node=selected==null ? $("folio") : $("featuredPrint");
    node.animate([{transform:selected==null?"perspective(900px) rotateY(-7deg)":"scale(.94) rotate(-3deg)"},{transform:"none"}],240);
  }
}

const cardTrades=[
  {tier:0,cost:3,item:0,field:"nectar",amount:1},
  {tier:0,cost:8,item:1,field:"shards",amount:1},
  {tier:1,cost:2,item:2,field:"boost",amount:1},
  {tier:1,cost:4,item:3,field:"gems",amount:80},
  {tier:2,cost:1,item:3,field:"gems",amount:320},
];
const tradeCardLimit=1000;
// spares contains only repeats of a specific hero / rarity / finish.
// Never derive the spendable balance from lifetime counts after a trade.
function tradeLimit(offer,spares) {
  const available=spares[offer.tier];
  if (!Number.isSafeInteger(available) || available<offer.cost) return 0;
  return Math.floor(Math.min(available,tradeCardLimit)/offer.cost);
}
function tradeReward(item,quantity) {
  const name=item===3 ? "Crystals" : supplies[item][0]+(quantity===1?"":"s");
  return fmt(quantity)+" "+name;
}
function quoteTrade(i,maximum=false) {
  const offer=cardTrades[i], input=$("lots"+i);
  const limit=tradeLimit(offer,cardAlbum().spares);
  if (maximum) input.value=limit;
  const lots=input.valueAsNumber;
  const valid=Number.isSafeInteger(lots) && lots>0 && lots<=limit;
  $("trade"+i).disabled=!valid;
  $("quote"+i).textContent=valid
    ? fmt(lots*offer.cost)+" "+summonTiers[offer.tier].name+" → "+tradeReward(offer.item,lots*offer.amount)
    : "Choose 1–"+fmt(limit)+" sets";
}
function openTrader(receipt="") {
  if (match || inWar) return;
  const {spares}=cardAlbum();
  const purse=summonTiers.map(({name,color},i)=>
    `<div style="--foil:${color}">${name}<b>${fmt(spares[i])}</b></div>`).join("");
  const offers=cardTrades.map(({tier,cost,item,field,amount},i)=>{
    const name=item===3 ? amount+" Crystals" : supplies[item][0];
    const price=cost+" "+summonTiers[tier].name;
    const limit=tradeLimit(cardTrades[i],spares);
    const bulk=limit>1 ? `<div class="tradeLots">
      <label>Sets <input id="lots${i}" type="number" inputmode="numeric" aria-label="Sets of ${name}"
        min="1" max="${limit}" step="1" value="1" oninput="quoteTrade(${i})"></label>
      <button type="button" class="btn" onclick="quoteTrade(${i},true)">Max</button>
      <button id="trade${i}" class="btn gold" aria-describedby="quote${i}"
        onclick="tradeCopies(${i},$('lots${i}').valueAsNumber)">Trade</button>
      <output id="quote${i}" for="lots${i}">${price} → ${tradeReward(item,amount)}</output>
    </div>` : "";
    return `<article>${itemArt(item)}<div><h3>${name}</h3>
      <small>${fmt(s[field] || 0)} owned</small></div>
      ${bulk ? `<strong>${price}</strong>` : `<button class="btn gold" aria-label="Trade ${price} duplicates for ${name}"
        onclick="tradeCopies(${i})" ${limit?"":"disabled"}>${icon("shuffle")}${price}</button>`}
      ${bulk}</article>`;
  }).join("");
  panel("Card Trader",`<section class="tradeCounter">
    <h3>Spare copies</h3><div class="copyPurse">${purse}</div>
    <p role="status">${receipt || "One of each edition stays in the book. Up to 1,000 cards per trade."}</p>
    ${offers}${btn(icon("book-open")+" Encyclopaedia","openCodex()")}
  </section>`,"trader",()=>openTrader());
}
function tradeCopies(i,lots=1) {
  if (match || inWar || modal!=="trader" || !Number.isInteger(i) || !cardTrades[i]) return;
  const {tier,cost,field,item,amount}=cardTrades[i];
  const {spares}=cardAlbum();
  if (!Number.isSafeInteger(lots) || lots<1 || lots>tradeLimit(cardTrades[i],spares)) return;
  const spent=cost*lots, payout=amount*lots;
  const balance=(s[field] ?? 0)+payout;
  if (!Number.isSafeInteger(balance)) return;
  spares[tier]-=spent;
  s[field]=balance;
  save();
  uiCue("coin");
  openTrader("−"+fmt(spent)+" "+summonTiers[tier].name+" · +"+tradeReward(item,payout));
}
