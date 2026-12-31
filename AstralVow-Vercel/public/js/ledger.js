// Progress is derived from the same records as each activity. Only claims are spent.
function royalGoals() {
  const owned = ids.filter(i => s.lv[i]);
  const count = fn => sum(owned.map(i => Number(fn(s.friends[i], i))));
  const stories = sum(Object.values(s.whispers || {}).map(record =>
    sum(Object.values(record.furthest || record.positions || {}))));
  const goals = [
    ["archive","book-open","Read Vault records",count(a=>a.readVault?.filter(Boolean).length || 0),[2,6,12,24,36,48],"openVault()"],
    ["voices","messages-square","Finish Whispers scenes",stories,[1,3,6,10,16,24],"openWhispers()"],
    ["gifts","gift","Discover favorite gifts",count(a=>!!a.favoriteKnown),[1,2,4,6,9,12],"shopGifts()"],
    ["stories","heart","Collect keepsakes",count(a=>a.records.filter(x=>x===3).length),[1,3,6,12,18,24],"castle()"],
    ["ground","target","Complete lessons",s.ground.completed || 0,[1,5,15,40,80,160,300],"training()"],
    ["roster","users-round","Recruit heroes",owned.length,[3,5,7,9,11,12],"summon()"],
    ["rare","sparkles","Collect Ultra Rare or Deadly heroes",count((a,i)=>s.variants[i]>=2),[1,3,6,9,12],"summon()"],
    ["awaken","moon","Awaken heroes to Deadly",count((a,i)=>s.variants[i]===3),[1,2,4,6,9,12],"summon()"],
    ["foil","sparkles","Give heroes cosmetic finishes",count((a,i)=>!!s.finishes?.[i]),[1,3,6,9,12],"summon()"],
    ["mastery","swords","Earn mastery ranks",sum(s.league.rank),[1,3,6,12,24,40,60],"leagueHub()"],
    ["rating","trophy","Reach arena rating",s.bestRating || s.rating,[1050,1150,1300,1500,1800,2200],"ranks()"],
    ["crowns","crown","Win Crown Cups",s.crowns || 0,[1,2,3,5,8,12],"tournamentGate()"],
    ["jobs","moon","Claim daily jobs",s.jobsCompleted || 0,[1,3,6,12,21,30,60,90],"openDaily()"],
  ];
  return goals.map(([key,art,name,value,steps,go])=>{
    const tier = s.ledger?.[key] || 0;
    const goal = steps[tier];
    return {key, art, name, value, go, tier, goal, earned: steps.filter(step=>value>=step).length, ready: value >= goal, total:steps.length};
  });
}
function ledgerLink() {
  const ready = royalGoals().filter(g=>g.ready).length;
  return `<button class="ledgerLink" onclick="openLedger()">${icon("crown")} Royal Ledger <small>${ready ? ready+" ready" : "View goals"} →</small></button>`;
}
function openLedger() {
  if (match || inWar) return;
  const goals = royalGoals().sort((a,b)=>Number(b.ready)-Number(a.ready) || Number(!a.goal)-Number(!b.goal));
  const earned = sum(goals.map(g=>g.tier));
  panel("Royal Ledger", `<section class="royalLedger">
    <div class="ledgerTitle"><b>${icon("crown")} ${earned} milestones claimed</b>
    <small>1 reward per milestone · Resets at New Game+</small></div>
    ${goals.some(g=>g.ready) ? btn("Claim all rewards", "ledgerPrize('all')", true) : ""}
    ${goals.map(g=>`<article class="${g.ready?"earned":""}">
      ${icon(g.art)}<div><b>${g.name}</b>
      <small>${g.goal ? fmt(g.value)+" / "+fmt(g.goal) : "Complete"} · ${g.tier}/${g.total} claimed</small>
      ${g.goal ? `<progress value="${Math.min(g.value,g.goal)}" max="${g.goal}" aria-label="${g.name}"></progress>` : ""}</div>
      ${g.ready ? btn("Choose", "ledgerPrize('"+g.key+"')",true) : g.goal ? btn("Go",g.go) : icon("check")}
    </article>`).join("")}</section>`, "ledger",openLedger);
}
function prizeOptions(tier) {
  const mult = Math.min(tier+1,4);
  return [
    ["gold",400*mult,"gold",coin], ["gems",32*mult,"crystals",gem],
    ["shards",mult,"runes",itemArt(1)], ["boost",mult,"battle charms",itemArt(2)],
    ["nectar",2*mult,"Moon Nectar",itemArt(0)], ["mainEnergy",Math.min(40-s.mainEnergy,3*mult),"battle energy",icon("zap")],
  ];
}
function ledgerSelection(key) {
  const goals = royalGoals();
  const tiers = [];
  for (const g of goals) {
    if (!g.ready || (key !== "all" && key !== g.key)) continue;
    for (let tier=g.tier; tier < (key==="all" ? g.earned : g.tier+1); tier++)
      tiers.push({...g,tier});
  }
  if (!tiers.length) return {};
  const goal = key==="all"
    ? {ready:true, tier:tiers.length, art:"crown", name:"Milestones", goal:tiers.length}
    : tiers[0];
  const options = prizeOptions(0);
  const rows = tiers.map(g=>prizeOptions(g.tier));
  options.forEach((option,i)=>{
    option[1] = sum(rows.map(row=>row[i][1]));
    if (option[0]==="mainEnergy") option[1]=Math.min(option[1],40-s.mainEnergy);
  });
  return {goal,options,tiers};
}
function ledgerPrize(key) {
  const {goal,options,tiers} = ledgerSelection(key);
  if (modal!=="ledger" || match || inWar || !goal?.ready) return;

  panel("Milestone reached",`<section class="royalLedger">
    <div class="ledgerTitle"><b>${icon(goal.art)} ${goal.name} · ${goal.goal}</b><small>Choose 1 reward</small></div>
    <div class="ledgerChoices">${options.map(([field,n,label,art],i)=>
      `<button class="btn" ${n<=0?"disabled":""} onclick="claimMilestone('${key}',${goal.tier},${i})">${art}<b>${n>0?"+"+fmt(n):"Full"}</b>${label}</button>`).join("")}</div>
    <details><summary>Or choose a gift for your coven</summary><div class="ledgerChoices">
    ${gifts.map(([name],i)=>`<button class="btn" onclick="claimMilestone('${key}',${goal.tier},${i+options.length})">${giftArt(i)}${name} ×${tiers.length}</button>`).join("")}</div></details>
    </section>`, "reward-"+key);
}
function claimMilestone(key,tier,index) {
  if (match || inWar || modal!=="reward-"+key || !Number.isInteger(index)) return;
  const {goal,options,tiers} = ledgerSelection(key);
  if (!goal?.ready || goal.tier!==tier) return;

  const gift = index - options.length;
  const prize = options[index] || (gifts[gift] && ["gifts",tiers.length,gifts[gift][0]]);
  if (!prize || prize[1]<=0) return;
  const [field,amount,name] = prize;
  for (const g of tiers) (s.ledger ??= {})[g.key]=g.tier+1;
  if (field==="gifts") s.gifts[gift]+=amount;
  else s[field]=(s[field] || 0)+amount;
  render();
  refreshJobs();
  openLedger();
  chime([392,494,587,784]);
  toast("+"+fmt(amount)+" "+name);
}

// These are projections of Royal Ledger goals. Claims use its existing picker.
function collectionMilestones() {
  const labels = { roster: "Recruits", rare: "Ultra Rare+", awaken: "Deadly", foil: "Finishes" };
  const goals = royalGoals().filter(g => Object.hasOwn(labels, g.key));
  return `<section class="collectionGoals" aria-label="Collection milestones">
    <button class="collectionTitle" onclick="openLedger()">${icon("crown")} Collection goals ${icon("chevron-right")}</button>
    <div>${goals.map(g => {
      const status = !g.goal ? "Complete" : g.ready ? "Choose reward" : g.value + "/" + g.goal;
      const action = g.ready ? "openLedger();ledgerPrize('" + g.key + "')" : "openLedger()";
      return `<button onclick="${action}" class="${g.ready ? "earned" : ""}" aria-label="${g.name} · ${status}">
        ${icon(g.art)}<span>${labels[g.key]}</span><strong>${status}</strong>
        <progress aria-label="${g.name}" value="${g.goal ? Math.min(g.value, g.goal) : 1}" max="${g.goal || 1}"></progress>
      </button>`;
    }).join("")}</div></section>`;
}
