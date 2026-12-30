// One completed Cup per succession. A new charter replaces the previous one.
const decrees = {
  academy: ["Royal Academy", "Training takes 20% less time"],
  trade: ["Crown Treasury", "Earn 25% more gold from match payouts"],
};
function successionBlock() {
  if (!s.cupCleared && !war?.complete) return "Complete a Crown Cup this reign to unlock succession.";
  if (war && !war.complete) return "Finish the current tournament first.";
  if (s.pendingPack) return "Finish opening your summon pack first.";
  if (s.ground.lessons.length || s.ground.autoUntil > now()) return "Wait for training and Auto Training to finish first.";
  return "";
}
function successor(decree) {
  const next = {
    ...freshState((s.reign || 0) + 1),
    reign: (s.reign || 0) + 1, decree,
    // Returning saves normally skip placements. A new reign must earn them.
    league: {games:0, wins:0, marks:0, qualified:false},
  };
  for (const key of ["teamName","sound","motion","lighting","musicVolume","fxVolume",
    "voiceVolume","difficulty","speed","lastFreeDay","storeStock","crownEntries"])
    if (key in s) next[key] = s[key];
  // Keep today's payout receipts without carrying any unfinished tasks forward.
  if (s.jobs) next.jobs = freshJobs(s.jobs.date, s.jobs.keys, s.jobs.claimed);
  return next;
}
function succession(choice) {
  if (match || inWar) return;
  const blocked = successionBlock(), rank = s.reign || 0;
  const resources = startingResources(rank + 1), steps = reignSteps(rank + 1);
  const selected = !blocked && Object.hasOwn(decrees,choice);
  panel("New Game+", `<section class="dynasty">
    <div class="royalSeal">${icon("crown")}<b>Reign ${rank+1} → NG+${rank+1}</b>
    <small>League & Quick Duel · +${reignSteps(rank)*5}% HP and attack${rank<5?" → +"+(rank+1)*5+"%":""}</small>
    <b>Starting resources +${steps*10}%${steps===5?" · Max":""}</b>
    <small>${fmt(resources.gold)} gold · ${fmt(resources.gems)} crystals · ${resources.shards} runes · ${resources.mainEnergy} energy</small>
    <small>+10% per reset up to NG+5. Runes round to the nearest whole rune.</small>
    ${s.decree ? "<small>Active · "+decrees[s.decree][0]+"</small>" : ""}</div>
    <p><b>Keep</b> · Reign bonuses, your coven name and settings. Daily limits still apply.</p>
    <p><b>Lose</b> · All recruited heroes, rarity upgrades, awakenings, cosmetics, summon guarantees and history. All other earned progress resets, including crowns, mode unlocks, ranks, bonds, stories, training and inventory.</p>
    <p><b>Start again</b> · Lv 1 Lyra and Kaia at base rarity. Play three League matches to unlock the Cup and Quick Duel.</p>
    ${blocked ? "<strong>"+blocked+"</strong>" : selected ?
      `<strong>${decrees[choice].join(" · ")}</strong>
      <p>This permanently replaces your current save and decree.</p>
      ${btn("Keep playing","closePanel()")}${btn("Reset & begin reign "+(rank+2),"beginReign('"+choice+"')",true)}` :
      "<b>Choose one decree for your next reign</b>"+Object.entries(decrees).map(([key,[title,detail]])=>
        `<button class="btn" onclick="succession('${key}')"><b>${title}</b><small>${detail}</small></button>`).join("")}
    </section>`, selected ? "confirm-"+choice : "succession", () => succession(choice));
}
function beginReign(choice) {
  if (match || inWar || !Object.hasOwn(decrees,choice) || modal !== "confirm-"+choice || successionBlock()) return;
  try {
    localStorage.setItem("astral-vow-1", JSON.stringify(successor(choice)));
  } catch {
    return toast("Could not save the new reign. Check device storage.");
  }
  resettingSave = true;
  location.reload();
}
function pipAdvice() {
  if (s.request != null && s.played >= (s.audienceAfter || 0)) return [heroes[s.request].name+" asks for an audience", "Hear her petition", "readRequest()"];
  const prize = royalGoals().find(g=>g.ready);
  if (prize) return [prize.name+" · Reward ready", "Choose a reward", "openLedger()"];
  const id=nextPupil();
  if (id != null && s.gold >= tuition(id))
    return [heroes[id].name+" can train to Lv "+(s.lv[id]+1)+" while we fight.", "Review training · "+fmt(tuition(id))+" gold", "training("+id+")"];
  if (dailyReady()) return ["Your free pack awaits at the summoning hall.", "Visit Summon", "summon()"];
  if (s.league.marks >= 3) return ["We can exchange your marks for "+Math.floor(s.league.marks/3)+" runes.", "Review exchange", "leagueHub()"];
  if (!s.mainEnergy || s.team.some(i=>!s.energy[i])) return ["We need to replenish the guard before battle.", "Review stamina", "energyHub()"];
  if (relics.some((_,i)=>relicOwned(i))) return ["Your League stash holds unused relics.", "Equip relics", "openRelics()"];
  if (war && !war.complete) return ["Round "+war.round+" of the Cup awaits your orders.", "Resume Cup", "warHome()"];
  return ["I can lead the next League match. Enable Auto during planning.", "Plan a match", "enterLeague()"];
}
const pipPortrait = '<img class="pipPortrait" src="assets/ui/master-pip.svg" alt="Master Pip">';
function pipLink() {
  return `<button class="pipLink" onclick="royalCouncil()">${pipPortrait}<span>${teamName()} · Reign ${(s.reign||0)+1}<small>${pipAdvice()[0]}</small></span>${icon("chevron-right")}</button>`;
}
function royalCouncil() {
  if (match || inWar) return;
  const [tip,action,route]=pipAdvice();
  panel("Royal Council", `<section class="dynasty">${pipPortrait}
    <h3>Master Pip · Royal adviser</h3><p>Your Majesty, here’s my report.</p><p>${tip}</p>${btn(action,route,true)}
    ${ledgerLink()}
    <p>${advice(s.rotation?.win === false)}</p>
    ${btn("Review my lineup", "team()")}
    <p>Give me command with Auto and I’ll handle recruitment, formations and field spells. Your captain keeps her POW. You can take back command at any time.</p>
    ${btn("New Game+ · Royal succession","succession()")}</section>`, "council", royalCouncil);
}
