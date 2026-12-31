// A saved deadline is authoritative even when the page is closed or suspended.
const groundMilestones = [1, 10, 20];
s.ground ??= { completed: 0, lessons: [] };
let pupil;

function groundLevel() {
  return s.ground.level || 1;
}
// Capture thresholds immediately, even if another recruit arrives before the next visit.
function unlockGrounds() {
  const lowest = Math.min(...s.lv.filter(Boolean));
  if (Number.isFinite(lowest))
    s.ground.level = Math.max(groundLevel(), groundMilestones.filter(n => lowest >= n).length);
}
unlockGrounds();

function tuition(id) {
  return (s.lv[id] + 1) * 100;
}
function runeTime(job) {
  return lessonTime(job.target) / 10;
}
function boostLesson(id) {
  const job = lessonFor(id);
  if (!job || match || inWar || job.end - now() <= runeTime(job) || !spendRunes(id, 1)) return false;
  job.end -= runeTime(job);
  save();
  if (modal === "training") {
    lessonClocks(now());
    chime([554, 740]);
  }
  return true;
}
function lessonTime(target) {
  // Equal relative growth between the two endpoints, rounded to seconds.
  return Math.round(120 * 720 ** ((target - 2) / 38) * (s.decree === "academy" ? 0.8 : 1)) * 1000;
}
function lessonFor(id) {
  return s.ground.lessons.find(job => job.id === id);
}
function canTrain(id) {
  return Number.isInteger(id) && s.lv[id] > 0 && s.lv[id] < 40 &&
    !lessonFor(id) && s.ground.lessons.length < groundLevel();
}
function enroll(id) {
  if (match || inWar || !canTrain(id) || !(s.gold >= tuition(id))) return false;
  startLesson(id, now());
  save();
  return true;
}
function startLesson(id, start) {
  s.gold -= tuition(id);
  const target = s.lv[id] + 1;
  s.ground.lessons.push({ id, start, end: start + lessonTime(target), target });
}
const autoTrainingPrice = 999;
const autoTrainingHour = 3600000;
function nextPupil() {
  return ids.filter(canTrain).sort((a, b) => s.lv[a] - s.lv[b] || a - b)[0];
}
function canBuyTraining(time) {
  const id = nextPupil();
  return id !== undefined && !(s.ground.autoUntil > time) && s.gems >= autoTrainingPrice && s.gold >= tuition(id);
}
function fillLessons(time) {
  let started = false;
  while (time < s.ground.autoUntil) {
    const id = nextPupil();
    if (id === undefined || s.gold < tuition(id)) break;
    startLesson(id, time);
    started = true;
  }
  return started;
}
function buyAutoTraining() {
  const time = now();
  if (modal !== "training" || match || inWar || !canBuyTraining(time)) return false;
  s.gems -= autoTrainingPrice;
  s.ground.autoUntil = time + autoTrainingHour;
  fillLessons(time);
  save();
  showPractice();
  refreshLandmarks();
  chime([440, 554, 659]);
  return true;
}
// Both title and high-level awards are tied to a paid lesson transition.
function lessonMilestone(id, target) {
  const marks = s.friends[id].practiceMarks || 0;
  const tier = practiceTier(marks);
  const title = practiceTier(marks + 5) > tier ? practicePaths[id].titles[tier] : "";
  const shared = target >= 25 && target % 5 === 0;
  return { title, shared };
}
function rewardLesson(id, target) {
  const {title, shared} = lessonMilestone(id, target);
  const {reward, quote} = finishTraining(id, {hits:5});
  const prizes = reward ? [reward] : [];
  if (title) {
    const friend = s.friends[id];
    friend.runes = (friend.runes || 0) + 1;
    prizes.push("+1 personal rune");
    s.ground.praise = heroes[id].name + " · “" + quote + "”";
  }
  if (shared) {
    s.shards++;
    prizes.push("+1 shared rune");
  }
  return prizes.join(" · ");
}
function settleLessons(time) {
  const ground = s.ground;
  const done = [];
  let changed = false;
  // Replay completions in deadline order so offline time refills the same slots.
  while (ground.lessons.some(job => job.end <= time)) {
    const deadline = Math.min(...ground.lessons.map(job => job.end));
    const due = ground.lessons.filter(job => job.end === deadline);
    ground.lessons = ground.lessons.filter(job => job.end !== deadline);
    for (const {id, target, start, end} of due) {
      if (s.lv[id] !== target - 1 || !s.lv[id] || target > 40) continue;
      advanceLevel(id);
      ground.completed++;
      const prize = rewardLesson(id, target);
      globalThis.creditLesson?.(start, end);
      done.push(heroes[id].name + " · Lv " + target + vaultLevelNotice(id) + (prize ? " · " + prize : ""));
    }
    fillLessons(deadline);
    changed = true;
  }
  if (ground.autoUntil <= time) {
    delete ground.autoUntil;
    changed = true;
  }
  if (done.length) ground.report = done.slice(-3).join(" · ");
  if (fillLessons(time) || changed) save();
  return done;
}
function tickGround(time) {
  const before = groundLevel(), slots = s.ground.lessons.length, expiry = s.ground.autoUntil;
  const done = settleLessons(time);
  if (!match && !inWar && (done.length || slots !== s.ground.lessons.length || expiry !== s.ground.autoUntil)) {
    render();
    if (modal === "training") showPractice();
    if (modal === "team") team(swap);
    if (modal === "profile") currentView?.open?.();
    if (modal === "jobs") openDaily();
    if (done.length) toast((done.length > 3 ? done.length + " lessons completed" : done.join(" · ")) +
      (before < groundLevel() ? " · New training slot!" : ""));
  }
  if (modal === "training") lessonClocks(time);
}
function lessonDuration(ms) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 3600) + "h", Math.floor(seconds / 60) % 60 + "m", seconds % 60 + "s"]
    .filter(part => part !== "0h" && part !== "0m" && part !== "0s").join(" ") || "0s";
}
function lessonClocks(time) {
  const clock = $("autoClock");
  if (clock && s.ground.autoUntil > time) clock.textContent = lessonDuration(s.ground.autoUntil - time);

  for (const job of s.ground.lessons) {
    const row = $("lesson" + job.id);
    if (!row) continue;
    row.querySelector("time").textContent = lessonDuration(Math.max(0, job.end - time));
    const remaining = job.end - time;
    const xp = Math.max(0, Math.min(1, 1 - remaining / lessonTime(job.target)));
    row.querySelector("progress").value = xp;
    row.querySelector(".lessonXP").textContent = Math.floor(xp * 100 + 1e-8) + "% XP";
    const boost = row.querySelector("button");
    boost.disabled = remaining <= runeTime(job) || !runeCount(job.id);
    boost.textContent = remaining <= runeTime(job) ? "Finishing…" : "1 rune · +10% XP";
    row.querySelector(".runeStock").textContent = runeCount(job.id) + " available";
  }
}
function training(id = s.team[0]) {
  if (match || inWar || !s.lv[id]) return;
  pupil = id;
  panel("Training Grounds", '<div id="trainingRoom"></div>', "training", () => training(pupil));
  showPractice();
  startGroundAudio();
}
function beginLesson(id) {
  if (modal !== "training" || !enroll(id)) return;
  showPractice();
  refreshLandmarks();
  chime([440, 554, 659]);
}
function lessonSlot(index) {
  const job = s.ground.lessons[index];
  if (job) return `<article class="lesson active" id="lesson${job.id}">
    ${face(job.id)}<div class="lessonInfo"><b>${heroes[job.id].name} · Lv ${job.target - 1} → ${job.target}</b>
    <progress aria-label="${heroes[job.id].name} training" max="1"></progress>
    <div><span class="lessonXP"></span><time></time></div></div>
    <div class="lessonBoost"><button aria-label="Spend 1 rune to add 10% XP for ${heroes[job.id].name}" onclick="boostLesson(${job.id})"></button><small class="runeStock"></small></div></article>`;
  const locked = index >= groundLevel();
  return `<div class="lesson ${locked ? 'locked' : 'open'}">${icon(locked ? 'lock' : 'target')}
    ${locked ? 'All heroes Lv ' + groundMilestones[index] : 'Open spot'}</div>`;
}

function pupilPath(id, mastery) {
  const level = s.lv[id], paths = practicePaths[id].titles;
  const before = stats(id), after = stats(id, level + 1);
  const late = [25, 30, 35, 40].find(n => n > level);
  const goal = practiceGoals[mastery.tier + 1];
  const left = Math.ceil((goal - (s.friends[id].practiceMarks || 0)) / 5);
  const next = goal && left <= 40 - level && (!late || left <= late - level)
    ? paths[mastery.tier] + " in " + left + (left === 1 ? " lesson" : " lessons") + " · +1 personal rune"
    : late ? "Lv " + late + " lesson · +1 shared rune" : "Level cap reached";
  return `<section class="pupilPath">
    <div><b>${mastery.title}</b><small>${level < 40 ? "Next · +" + (after.hp-before.hp) + " HP · +" + (after.atk-before.atk) + " ATK" : "Lv 40"}</small></div>
    <div class="practiceSteps">${paths.map((title,n)=>`<span class="${n < mastery.tier ? 'earned' : ''}" title="${title}">${n < mastery.tier ? "✓ " : ""}${practiceGoals[n+1]}</span>`).join("")}</div>
    <small>${next}</small>
    <small>${goal ? mastery.next + " · +5 marks per lesson" : mastery.next}</small>
    <button onclick="visit(${id})">${icon("heart")} ${s.friends[id].memory != null ? "Story ready" : "Bond " + s.friends[id].value} · Visit ${heroes[id].name} ${icon("chevron-right")}</button>
  </section>`;
}
function showPractice(fromPicker = false) {
  const room = $("trainingRoom");
  if (!room || modal !== "training") return;
  const id = pupil, level = s.lv[id], mastery = trainingMastery(id);
  const ground = s.ground, tier = groundLevel(), goal = groundMilestones[tier];
  const owned = ids.filter(i => s.lv[i]);
  const ready = owned.filter(i => s.lv[i] >= goal).length;
  const cost = tuition(id), job = lessonFor(id);
  const action = level >= 40 ? 'Max level' : job ? 'In training'
    : !canTrain(id) ? 'Grounds full' : s.gold < cost ? 'Need ' + fmt(cost - s.gold) + ' more gold'
    : 'Train · ' + fmt(cost) + ' gold';
  room.innerHTML = `<div class="mouseHall">
    <img src="assets/ui/master-pip.svg" alt="Mouse trainer with a bamboo staff">
    <div><small>MASTER PIP</small>
    <strong>${goal ? ready + ' of ' + owned.length + ' at Lv ' + goal : 'All slots open'}</strong>
    <span>${goal ? 'All heroes at Lv ' + goal + ' unlock slot ' + (tier + 1) + '.' : 'Three heroes can train together.'}</span></div></div>
    <div class="groundRank"><b>${icon('swords')} Grounds Lv ${tier}</b><span>${ground.lessons.length} / ${tier} in training</span></div>
    <div class="autoLessons"><div><b>Auto training · 1 hour</b>
    <small>Lowest levels first. Each lesson spends gold. No automatic renewal.</small></div>
    ${ground.autoUntil > now()
      ? `<div><time id="autoClock"></time><small>${nextPupil() !== undefined ? "Waiting for gold" : "Active"}</small></div>`
      : `<button class="btn" aria-label="Buy an hour of auto training for ${autoTrainingPrice} crystals" onclick="buyAutoTraining()" ${canBuyTraining(now()) ? "" : "disabled"}>${autoTrainingPrice} crystals</button>`}</div>
    <div class="lessonList">${[0,1,2].map(lessonSlot).join('')}</div>
    ${ground.report ? '<small class="lessonReport">✓ Last lesson · ' + ground.report + '</small>' : ''}
    <div class="groundRank"><b>Choose a hero</b><span>${fmt(s.gold)} gold</span></div>
    <div class="pupils">${owned.map(i =>
      `<button onclick="pupil=${i};showPractice(true)" aria-pressed="${id===i}">${face(i)}${heroes[i].name}<small>${lessonFor(i) ? 'Training' : 'Lv ' + s.lv[i]}</small></button>`).join('')}</div>
    <div class="enrollment"><div><b>${heroes[id].name} · Lv ${level}${level < 40 ? ' → ' + (level+1) : ''}</b>
    <small>${level >= 40 ? mastery.title : (job ? 'Already enrolled' : lessonDuration(lessonTime(level+1)) + ' · ' + fmt(cost) + ' gold')}</small></div>
    <button class="btn gold" ${canTrain(id) && s.gold >= cost ? '' : 'disabled'} onclick="beginLesson(${id})">${action}</button></div>
    <small>Training continues offline. Each rune skips 10% of the full lesson. The timer finishes the level.</small>
    ${pupilPath(id, mastery)}
    ${ground.praise ? '<small class="lessonPraise">' + ground.praise + '</small>' : ''}`;
  const rail = room.querySelector(".pupils");
  const selected = rail.querySelector('[aria-pressed="true"]');
  rail.scrollTop = selected.offsetTop - (rail.clientHeight - selected.offsetHeight) / 2;
  if (fromPicker) {
    selected.focus({preventScroll:true});
    room.querySelector(".enrollment").scrollIntoView({block:"nearest"});
  }
  lessonClocks(now());
}
