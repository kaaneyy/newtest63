// A saved deadline is authoritative even when the page is closed or suspended.
const groundMilestones = [0, 3, 10];
s.ground ??= { completed: 0, lessons: [] };
let pupil;

function groundLevel() {
  return groundMilestones.filter(n => s.ground.completed >= n).length;
}
function lessonTime(target) {
  // Equal relative growth between the two endpoints, rounded to seconds.
  return Math.round(120 * 720 ** ((target - 2) / 38)) * 1000;
}
function lessonFor(id) {
  return s.ground.lessons.find(job => job.id === id);
}
function canTrain(id) {
  return Number.isInteger(id) && s.lv[id] > 0 && s.lv[id] < 40 &&
    !lessonFor(id) && s.ground.lessons.length < groundLevel();
}
function enroll(id) {
  if (match || inWar || !canTrain(id)) return false;
  const start = now(), target = s.lv[id] + 1;
  s.ground.lessons.push({ id, start, end: start + lessonTime(target), target });
  save();
  return true;
}
function settleLessons(time) {
  const ground = s.ground;
  const due = ground.lessons.filter(job => job.end <= time);
  if (!due.length) return [];
  ground.lessons = ground.lessons.filter(job => job.end > time);
  const done = [];
  for (const {id, target, start, end} of due) {
    if (s.lv[id] !== target - 1 || !s.lv[id] || target > 40) continue;
    advanceLevel(id);
    ground.completed++;
    finishTraining(id, { hits: 5 });
    globalThis.creditLesson?.(start, end);
    done.push(heroes[id].name + " · Lv " + target + vaultLevelNotice(id));
  }
  ground.report = done.join(" · ");
  save();
  return done;
}
function tickGround(time) {
  const before = groundLevel();
  const done = settleLessons(time);
  if (done.length) {
    if (!match && !inWar) {
      render();
      if (modal === "training") showPractice();
      if (modal === "team") team(swap);
      if (modal === "profile") currentView?.open?.();
      if (modal === "jobs") openDaily();
      toast(done.join(" · ") + (before < groundLevel() ? " · New training slot!" : ""));
    }
  }
  if (modal === "training") lessonClocks(time);
}
function lessonDuration(ms) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600) + "h", Math.floor(seconds / 60) % 60 + "m", seconds % 60 + "s"]
    .filter(part => part !== "0h" && part !== "0m" && part !== "0s").join(" ") || "0s";
}
function lessonClocks(time) {
  for (const job of s.ground.lessons) {
    const row = $("lesson" + job.id);
    if (!row) continue;
    row.querySelector("time").textContent = lessonDuration(Math.max(0, job.end - time));
    row.querySelector("progress").value = Math.max(0, (time - job.start) / (job.end - job.start));
  }
}
function training(id = s.team[0]) {
  if (match || inWar || !s.lv[id]) return;
  pupil = id;
  panel("Training Grounds", '<div id="trainingRoom"></div>', "training", () => training(pupil));
  showPractice();
}
function beginLesson(id) {
  if (modal !== "training" || !enroll(id)) return;
  showPractice();
  refreshLandmarks();
  chime([440, 554, 659]);
}
function lessonSlot(index) {
  const job = s.ground.lessons[index];
  if (job) return `<div class="lesson active" id="lesson${job.id}">${face(job.id)}
    <div><b>${heroes[job.id].name} · Lv ${job.target - 1} → ${job.target}</b>
    <progress aria-label="${heroes[job.id].name} training" max="1"></progress></div><time></time></div>`;
  const locked = index >= groundLevel();
  return `<div class="lesson ${locked ? 'locked' : ''}">${icon(locked ? 'lock' : 'target')}
    ${locked ? 'Slot ' + (index + 1) + ' · ' + groundMilestones[index] + ' lessons' : 'Open slot · Choose a hero below'}</div>`;
}
function showPractice() {
  const room = $("trainingRoom");
  if (!room || modal !== "training") return;
  const id = pupil, level = s.lv[id], rank = s.league.rank[id], mastery = trainingMastery(id);
  const ground = s.ground, tier = groundLevel(), goal = groundMilestones[tier];
  const status = level >= 40 ? 'Max level' : lessonFor(id) ? 'Training in progress'
    : !canTrain(id) ? 'All slots occupied' : 'Train to Lv ' + (level + 1) + ' · ' + lessonDuration(lessonTime(level + 1));
  room.innerHTML = `<div class="mouseHall">
    <img src="assets/ui/master-pip.svg" alt="Master Pip, a mouse with a bamboo staff">
    <div><small>MASTER TRAINER</small><strong>Master Pip</strong>
    <span>“Leave them with me. They can still fight, and we’ll train while you’re away.”</span></div></div>
    <div class="groundRank"><b>Grounds Lv ${tier}</b><span>${ground.lessons.length} / ${tier} training</span></div>
    <progress aria-label="Grounds progress" max="${goal || 10}" value="${ground.completed}"></progress>
    <small>${goal ? ground.completed + ' / ' + goal + ' lessons completed · Next level unlocks slot ' + (tier + 1) : 'All slots unlocked · ' + ground.completed + ' lessons completed'}</small>
    ${ground.report ? '<div class="lessonReport">✓ Last lesson · ' + ground.report + '</div>' : ''}
    <div class="lessonList">${[0,1,2].map(lessonSlot).join('')}</div>
    <div class="groundRank"><b>Choose a hero</b><small>Free · One level per lesson</small></div>
    <div class="pupils">${ids.filter(i => s.lv[i]).map(i =>
      `<button onclick="pupil=${i};showPractice()" aria-pressed="${id===i}">${face(i)}${heroes[i].name}<small>${lessonFor(i) ? 'Training' : 'Lv ' + s.lv[i]}</small></button>`).join('')}</div>
    <button class="btn gold" ${canTrain(id) ? '' : 'disabled'} onclick="beginLesson(${id})">${heroes[id].name} · ${status}</button>
    <small>Lv 2 takes 2m · Lv 40 takes 24h · Progress saves offline.</small>
    <details><summary>${mastery.title} · ${runeCount(id)} runes · Upgrades</summary>
    <p>+5 title marks per lesson · ${mastery.next}</p>
    <div class="groundRunes">${levelButton(id,false)}
    <button class="btn" ${rank>=5||runeCount(id)<rank+1?"disabled":""} onclick="trainAbility(${id})">${rank>=5?"Max skill":"Skill "+rank+" → "+(rank+1)+" · "+(rank+1)+(rank?" runes":" rune")}</button></div></details>`;
  lessonClocks(now());
}
