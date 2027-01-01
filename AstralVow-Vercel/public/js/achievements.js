// Permanent bragging rights. Visible goals read existing counters, while
// secrets that depend on a particular battle are checked at settlement.
const honors = [
  ["win","swords","Beginner’s Luck","Win a match.","The court has credited your chair.",1,()=>s.wins],
  ["league","shield","This Meeting Could Have Been a Duel","Finish 10 League matches.","The minutes record ten separate incidents.",10,()=>s.league.games],
  ["roster","users-round","A Very Small Army","Recruit 6 fighters.","The royal budget still covers two uniforms.",6,()=>s.lv.filter(Boolean).length],
  ["lessons","target","Gifted and Tuitioned","Finish 15 lessons.","Natural talent, billed by the minute.",15,()=>s.ground.completed],
  ["jobs","crown","Employee of the Monarchy","Claim 12 daily jobs.","Your reward is more responsibility.",12,()=>s.jobsCompleted],
  ["books","book-open","I Read It for the Plot","Read 8 Vault records.","The library has withdrawn its search party.",8,()=>sum(s.friends.map(a=>a.readVault?.filter(Boolean).length||0))],
  ["gifts","gift","It’s the Spreadsheet That Counts","Discover 4 favorite gifts.","A touching display of data collection.",4,()=>s.friends.filter(a=>a.favoriteKnown).length],
  ["chests","gem","Unboxing Department","Open 9 battle chests.","Pip has requested a recycling bin.",9,()=>s.chests?.claimed],
  ["streak","zap","Perfectly Balanced","Win 5 matches in a row.","A balance inquiry is underway.",5,()=>s.streak],
  ["cup","trophy","World Champion, Locally","Win a Crown Cup.","The other seven covens have filed objections.",1,()=>s.crowns],
  ["solo","heart","Group Project","Win with one fighter left standing.","Everyone got the same grade."],
  ["mirror","swords","I Can Explain","Beat a team with the same captain.","The alibi was also you."],
  ["noPow","shield","Saving It for the Sequel","Win without using your captain’s POW.","Keep it somewhere safe."],
  ["healers","heart","Universal Healthcare","Field Sylvie, Mimi and Calla together.","Your opponent is out of network."],
  ["bench","castle","Exit Interview","Have a fighter leave temporarily.","Pip insists the workplace survey was anonymous."],
  ["gold","sparkles","Dress Code Violation","Collect a Golden finish or higher.","The dress code was written by a chandelier.",null,()=>Object.values(s.finishes||{}).some(rank=>rank>=4)],
  ["sleeves","store","The Emperor’s New Cardboard","Own all three premium card sleeves.","Still the same cards underneath.",null,()=>s.sleeves?.owned?.length>=3],
  ["again","moon","Somehow, I Returned","Start New Game+.","The succession committee did not see this coming.",null,()=>s.reign>0],
];

function battleHonors(m, win) {
  const team = m.fighters.filter(f=>!f.side);
  const leader = team.find(f=>f.captain);
  checkHonors({
    solo: win && team.length>1 && team.filter(f=>f.hp>0).length===1,
    mirror: win && leader && m.fighters.some(f=>f.side && f.captain && f.id===leader.id),
    noPow: win && leader && !leader.powUsed,
    healers: [2,7,11].every(id=>team.some(f=>f.id===id)),
    bench: m.departed?.length,
  });
}

const honorQueue = [];
let showingHonor = false;
function checkHonors(events = {}) {
  const firstLoad = !s.honors;
  const earned = s.honors ??= {};
  for (const [key,art,title,,,goal,read] of honors) {
    if (earned[key]) continue;
    if (key==="gold" && s.pendingPack) continue;
    const value = read ? read() : events[key];
    if (goal ? !(value >= goal) : !value) continue;
    earned[key] = true;
    if (!firstLoad) honorQueue.push({title,art});
  }
  if (honorQueue.length && !showingHonor) {
    showingHonor = true;
    setTimeout(announceHonor, 300);
  }
}
function announceHonor() {
  if (!honorQueue.length) { showingHonor = false; return; }
  if (document.hidden || match || $("pipStop") || s.pendingPack || modal==="packCards")
    return setTimeout(announceHonor, 750);
  const {title,art} = honorQueue.shift();
  const note = document.createElement("div");
  note.className = "honorToast" + (s.motion ? " arrive" : "");
  note.setAttribute("role","status");
  note.innerHTML = `${icon(art)}<div><small>Achievement unlocked!</small><b>${title}</b></div>`;
  document.body.append(note);
  setTimeout(()=>{ note.remove(); announceHonor(); }, 3100);
}

function openAchievements(filter="All") {
  if (match) return;
  const done = honors.filter(([key])=>s.honors?.[key]).length;
  const cards = honors.map(([key,art,title,task,joke,goal,read])=>{
    const earned = !!s.honors?.[key];
    if (filter==="Earned" && !earned || filter==="To do" && earned) return "";
    if (!goal && !earned) return `<article class="secretHonor">${icon("lock")}<span>Secret achievement</span></article>`;
    const n = earned ? goal : Math.min(goal,read()||0);
    return `<article class="${earned?"honorWon":""}">${icon(art)}
      <div><b>${title}</b><small>${task}</small>
      ${earned ? `<em>${joke}</em>` : `<progress aria-label="${title}" max="${goal}" value="${n}"></progress>`}</div>
      ${earned ? '<span aria-label="Earned">✓</span>' : `<span>${n}/${goal}</span>`}</article>`;
  }).join("");
  panel("Achievements",`<section class="honorBook">
    <div class="honorHead"><b>${done} / ${honors.length}</b> Bragging rights only.</div>
    <nav aria-label="Filter achievements">${["All","To do","Earned"].map(f=>
      `<button aria-pressed="${f===filter}" onclick="openAchievements('${f}')">${f}</button>`).join("")}</nav>
    ${cards || (done ? "You’ve run out of things to prove." : "Your trophy shelf is enjoying the space.")}
  </section>`, "achievements", ()=>openAchievements(filter));
}
