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
const pipPortrait = '<img class="pipPortrait" src="assets/ui/master-pip.svg" alt="Master Pip">';
let pipIndex = 0;
function pipTips() {
  const tips = [];
  if (s.request != null && s.played >= (s.audienceAfter || 0))
    tips.push([heroes[s.request].name+" asks for an audience.", "Hear petition", "readRequest()"]);
  const prize = royalGoals().find(g=>g.ready);
  if (prize) tips.push([prize.name+" · Reward ready", "Pick reward", "openLedger()"]);
  const id = nextPupil();
  if (id != null && s.gold >= tuition(id)) {
    const price = tuition(id);
    tips.push([heroes[id].name+" can train to Lv "+(s.lv[id]+1)+" while we fight.",
      "Train · "+fmt(price)+" gold", "pipTrain("+id+","+price+")"]);
  }
  const story = ids.find(i=>s.lv[i] && s.friends[i].memory != null);
  if (story != null) tips.push([heroes[story].name+" wants to talk.", "Visit "+heroes[story].name, "visit("+story+")"]);
  if (s.pendingPack) tips.push(["You have an unfinished pack.", "Resume pack", "summon()"]);
  else if (dailyReady()) tips.push(["Your free pack is ready.", "Free summon", "summon();pull(1,true)"]);
  if (s.league.marks >= 3) tips.push(["Trade 3 marks for a shared rune.", "Trade 3 marks", "exchangeRune()"]);
  if (!s.mainEnergy || s.team.some(i=>!s.energy[i])) tips.push(["The guard needs rest before battle.", "Check stamina", "energyHub()"]);
  if (relics.some((_,i)=>relicOwned(i))) tips.push(["Your League stash holds unused relics.", "Equip relics", "openRelics()"]);
  if (war && !war.complete) tips.push(["Round "+war.round+" awaits your orders.", "Resume Cup", "warHome()"]);
  if (s.ground.lessons.length) {
    const job = s.ground.lessons.reduce((a,b)=>a.end<b.end?a:b);
    tips.push([heroes[job.id].name+" finishes training in "+lessonDuration(job.end-now())+".", "Training", "training("+job.id+")"]);
  }
  tips.push([s.auto ? "I’ll command your next League match." : "Your League team awaits orders.", "Plan match", "enterLeague()"]);
  return tips;
}
function pipTrain(id, price) {
  if (modal || match || inWar || inLeague || !$("game").classList.contains("home")) return;
  if (price !== tuition(id) || !enroll(id)) return refreshPip();
  pipIndex = 0;
  render();
  chime([440,554,659]);
  toast(heroes[id].name+" started training · −"+fmt(price)+" gold");
}
function currentPipTip() {
  const tips = pipTips();
  if (pipIndex >= tips.length) pipIndex = 0;
  return tips[pipIndex];
}
function pipLink() {
  const [tip,label,action] = currentPipTip();
  return `<button class="pipCouncil" onclick="royalCouncil()" aria-label="Open Royal Council">${pipPortrait}</button>
    <div class="pipMessage"><button onclick="royalCouncil()">Master Pip ${icon("chevron-right")}</button>
    <span>${tip}</span></div>
    <button class="pipNext" aria-label="Next suggestion" onclick="pipIndex++;refreshPip()">${icon("refresh-cw")}</button>
    <div class="pipActions"><button onclick="${action}">${label}</button>
      <button aria-pressed="${s.auto}" onclick="s.auto=!s.auto;save();refreshPip()">Auto ${s.auto?"on":"off"}</button></div>`;
}
function refreshPip() {
  const desk = $("pipDesk");
  if (!desk || match || inWar || !$("shade").hidden || !$("game").classList.contains("home")) return;
  const [tip,label,action] = currentPipTip();
  const message = desk.querySelector(".pipMessage span");
  const [primary,auto] = desk.querySelectorAll(".pipActions button");
  if (message.textContent !== tip) message.textContent = tip;
  if (primary.textContent !== label) primary.textContent = label;
  if (primary.getAttribute("onclick") !== action) primary.setAttribute("onclick",action);
  if (auto.getAttribute("aria-pressed") !== String(s.auto)) {
    auto.setAttribute("aria-pressed",s.auto);
    auto.textContent = s.auto ? "Auto on" : "Auto off";
  }
}
function royalCouncil() {
  if (match || inWar) return;
  const [tip,action,route]=pipTips()[0];
  panel("Royal Council", `<section class="dynasty">${pipPortrait}
    <h3>Master Pip · Royal adviser</h3><p>Your Majesty, here’s my report.</p><p>${tip}</p>${btn(action,"closePanel();"+route,true)}
    ${ledgerLink()}
    <p>${advice(s.rotation?.win === false)}</p>
    ${btn("Review my lineup", "team()")}
    <p>Give me command with Auto and I’ll handle recruitment, formations and field spells. Your captain keeps her POW. You can take back command at any time.</p>
    ${btn("New Game+ · Royal succession","succession()")}</section>`, "council", royalCouncil);
}
