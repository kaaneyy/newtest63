// Each fighter practices her own targeting rule. The three candidates are
// shuffled on every cast and use the same portraits as the live arena.
const drills = [
  ["Blast the largest enemy cluster.", "rivals", "sparkles", true],
  ["Cut through the weakest armor.", "armor", "sword", false],
  ["Heal the ally with the least HP.", "HP", "heart", false],
  ["Drain the rival with the most HP.", "HP", "moon", true],
  ["Freeze the most charged caster.", "charge", "zap", true],
  ["Shield the ally facing the most strikes.", "strikes", "shield", true],
  ["Hit the farthest rival.", "paces", "target", true],
  ["Sing to the group with the most wounds.", "wounds", "heart", true],
  ["Dive on the rival with the least HP.", "HP", "swords", false],
  ["Aim for the highest ATK.", "ATK", "target", true],
  ["Shield the ally with the lowest HP percentage.", "HP left", "shield", false],
  ["Heal the ally with the lowest HP percentage.", "HP left", "heart", false],
];
let practice = null;
function targetLabel(value, unit) {
  if (value === 1 && unit.endsWith("s")) return "1 " + unit.slice(0,-1);
  return value + (unit === "charge" || unit === "HP left" ? "%" : "") + " " + unit;
}
function trainingWave(id) {
  const [, unit, , high] = drills[id];
  const pool = shuffle(ids.filter((i) => i !== id));
  const small = ["rivals", "strikes", "wounds"].includes(unit);
  const choices = shuffle(
    [0, 1, 2].map((i) => ({
      id: pool[i],
      value: small
        ? 1 + 2 * i + Math.floor(Math.random() * 2)
        : 10 + i * 30 + Math.floor(Math.random() * 20),
    })),
  );
  const best = (high ? Math.max : Math.min)(...choices.map((o) => o.value));
  return { choices, target: choices.findIndex((o) => o.value === best) };
}
function bonusReps(id) {
  const a = s.friends[id];
  if (!a.trained || now() - a.trained >= day) return 5;
  return a.bonusReps || 0;
}
function awardPractice(id) {
  if (!s.lv[id] || s.lv[id] >= 40) return 0;
  const a = s.friends[id],
    left = bonusReps(id);
  if (left === 5) a.trained = now();
  a.bonusReps = Math.max(0, left - 1);
  return bankPracticeXP(id,left ? 20 : 5);
}
function bankPracticeXP(id,gained) {
  if (!s.lv[id] || s.lv[id] >= 40) return 0;
  const a = s.friends[id];
  a.xp = (a.xp || 0) + gained;
  if (a.xp >= 100) {
    a.xp -= 100;
    a.runes = (a.runes || 0) + 1;
  }

  return gained;
}

let cleanupTraining, trainingDelay;
function stopTraining() {
  clearTimeout(trainingDelay);
  cleanupTraining?.();
  cleanupTraining = null;
  if (practice) practice.busy = false;
}

function training(id = s.team[0], mode = practice?.mode || (s.motion ? "duel" : "focus")) {
  if (match || inWar || !s.lv[id]) return;
  stopTraining();
  practice = { id, mode, hits: 0, reps: 0, earned: 0, perfect: 0, combo: 0, best: 0 };
  if (modal === "training") showPractice();
  else openPractice();
}

function openPractice() {
  panel("Training Grounds", '<div id="trainingRoom"></div>', "training", openPractice);
  showPractice();
}

function practiceProgress(id) {
  const a = s.friends[id], max = s.lv[id] >= 40, left = bonusReps(id);
  return `<div class="trProgress"><span>${max ? "Max level" : (a.xp || 0) + " / 100 XP"}</span>
    <div><i style="width:${max ? 100 : a.xp || 0}%"></i></div>
    <span>${max ? "Mastery only" : practice?.mode === "duel" ? "30s = 100 XP" : left ? left + " × 20 XP" : "5 XP / hit"}</span></div>`;
}

function runnerXP(seconds) {
  return Math.floor(Math.min(30,Math.max(0,seconds))*100/30);
}
function finishRun(p, {seconds,knocked,dodges}) {
  if (p.result || p !== practice || modal !== "training") return;
  const a = s.friends[p.id], before = a.runes || 0;
  p.knocked = knocked;
  p.dodges = dodges;
  p.seconds = Math.floor(seconds*10)/10;
  a.bestRun = Math.max(a.bestRun || 0,p.seconds);
  p.earned = bankPracticeXP(p.id,runnerXP(seconds));
  p.runeEarned = (a.runes || 0) > before;
  p.hits = Math.floor(seconds/6);
  p.result = finishTraining(p.id,{hits:p.hits,combo:p.hits,perfect:seconds===30?5:0,mode:"duel"});
  for (let i=1;i<=p.hits;i++) globalThis.recordDaily?.("practice",{id:p.id,hit:true,reps:i});
  if (seconds<30) globalThis.recordDaily?.("practice",{id:p.id,hit:false,reps:0});
  save();
  chime(seconds===30?[523,659,784,1047]:[440,330,220]);
  p.busy = true;
  trainingDelay = setTimeout(()=>{if (practice===p && modal==="training") showPractice()},550);
}
function practiceCast(p, result) {
  if (p.mode === "duel") return finishRun(p,result);
  if (practice !== p || modal !== "training" || p.reps >= 5) return "";
  const { id } = p, a = s.friends[id], {hit, perfect, combo} = result;
  const before = a.runes || 0, gained = hit ? awardPractice(id) : 0;
  p.earned += gained;
  p.reps++;
  p.hits += Number(hit);
  p.perfect += Number(!!perfect && hit);
  p.combo = combo;
  p.best = Math.max(p.best, combo);
  const rune = (a.runes || 0) > before;
  if (rune) p.runeEarned = true;
  globalThis.recordDaily?.("practice", {id, hit, reps: p.reps});
  if (p.reps === 5) {
    a.bestDrill = Math.max(a.bestDrill || 0, p.hits);
    p.result = finishTraining(id, {hits:p.hits, perfect:p.perfect, combo:p.best, mode:p.mode});
    p.busy = true;
    trainingDelay = setTimeout(() => {
      if (p !== practice || modal !== "training") return;
      showPractice();
      chime(p.hits === 5 ? [523,659,784,1047] : [392,523,659]);
    }, 800);
  }
  save();
  $("trXp").innerHTML = practiceProgress(id);
  $("trRunes").textContent = a.runes || 0;
  if (rune) $("trainingRoom").querySelector(".trUpgrade").innerHTML = practiceUpgrades(id);
  trainingImpact($("trainingRoom"),id,result);
  return rune ? "+1 personal rune" : gained ? "+" + gained + " XP" : "";
}
function practiceUpgrades(id) {
  const rank = s.league.rank[id];
  return `${levelButton(id,false)}
    <button class="btn" ${rank>=5||runeCount(id)<rank+1?"disabled":""} onclick="trainAbility(${id})">${rank>=5?"Max skill":"Skill "+rank+" → "+(rank+1)+" · "+(rank+1)+(rank?" runes":" rune")}</button>`;
}
function showPractice() {
  const room = $("trainingRoom");
  if (!room || modal !== "training" || !practice) return;
  stopTraining();
  const p = practice, {id,mode,result} = p, a = s.friends[id], hero = heroes[id];
  const level = s.lv[id], current = stats(id), next = stats(id, Math.min(40, level + 1));
  const mastery = trainingMastery(id), owned = ids.filter(i => s.lv[i]);
  const nextId = owned[(owned.indexOf(id)+1)%owned.length];
  const chart = room.querySelector(".trainingChart")?.open;
  room.style.setProperty("--hue",hero.color);
  room.innerHTML = `<div class="trainingRoster" aria-label="Choose a fighter">${owned.map(i=>
    `<button aria-pressed="${i===id}" onclick="if(practice.id!==${i}) training(${i})">${face(i)}<b>${rarityName(i)}</b></button>`).join("")}</div>
  <div class="trIdentity"><div><strong>${rarityName(id)}</strong> <small>Lv ${level} · ${tierOf(id).name}</small></div><b>${hero.skill}</b></div>
  ${trainingStage(id)}
  <div id="trXp">${practiceProgress(id)}</div>
  <div class="trModes">${[["duel","Runner"],["sync","Timing"],["focus","Tactics"]].map(([key,title])=>
    `<button aria-pressed="${mode===key}" onclick="if(practice.mode!=='${key}') training(${id},'${key}')">${icon(key==="duel"?"sword":key==="sync"?"zap":"target")} ${title}</button>`).join("")}</div>
  <div id="trGame">${result ? `<div class="trReport" role="status">
    ${mode==="duel" ? `<strong>${p.seconds===30?"Course cleared":p.seconds.toFixed(1)+"s survived"}</strong><small>${p.knocked} KOs · ${p.dodges} dodges · Best run ${a.bestRun.toFixed(1)}s</small>` : `<strong>${p.perfect===5?"Flawless":p.hits+" / 5 hits"} · ${p.perfect} perfect</strong>
    <small>Best combo ×${p.best} · Personal best ${a.bestDrill}/5</small>`}
    <p>“${result.quote}”</p>
    <b>${[p.earned?"+"+p.earned+" XP":"",p.runeEarned?"+1 rune":"",result.reward].filter(Boolean).join(" · ")}</b>
    <div>${btn("Again","training("+id+")",true)}${owned.length>1?btn("Train "+heroes[nextId].name,"training("+nextId+")"):""}</div>
  </div>` : ""}</div>
  <details class="trPath"><summary class="trMastery"><b>${mastery.title}</b><span>${mastery.next}</span><i style="width:${mastery.progress}%"></i>⌄</summary>
    <p>${mode==="duel"?"Earn a mark every 6 seconds, plus a bonus at 18 and 30 seconds.":"Each hit earns a mark. Get one extra for a combo of three and one for three perfect casts."}</p>
    ${practiceGoals.slice(1).map((goal,i)=>`<div><span>${(a.practiceMarks||0)>=goal?"✓ ":goal+" · "}${practicePaths[id].titles[i]}</span> +${i+1} bond</div>`).join("")}</details>
  <div class="trWallet"><span>100 XP = 1 personal rune</span><span><b id="trRunes">${a.runes||0}</b> personal · ${s.shards} shared</span></div>
  <div class="trUpgrade">${practiceUpgrades(id)}</div>
  <details class="trainingChart" ${chart?"open":""}><summary>Aptitudes · ${arenaRole(id)}</summary>
  <p>HP ${current.hp}${level<40?" → "+next.hp:""} · ATK ${current.atk}${level<40?" → "+next.atk:""}</p>
  ${attributes(id)}</details>`;
  const rail = room.querySelector(".trainingRoster"), selected = rail.querySelector('[aria-pressed="true"]');
  rail.scrollLeft = selected.offsetLeft - (rail.clientWidth - selected.offsetWidth)/2;
  if (!result) cleanupTraining = trainingGame($("trGame"),id,mode,res=>practiceCast(p,res),p);
}
