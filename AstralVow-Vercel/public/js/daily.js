// Each day offers one job from each pool. Stable keys also identify yesterday's saves.
const dailyPools = [
  {
    currency: "gold",
    amount: 500,
    go: "castle()",
    jobs: [
      { key: "visit", task: "Visit 2 different fighters", goal: 2, icon: "castle" },
      {
        key: "archive",
        task: "Read records from 2 fighters",
        goal: 2,
        icon: "book-open",
        go: "openVault()",
      },
      { key: "witness", task: "Visit {name} and read her record", goal: 2, icon: "messages-square" },
      { key: "summon", task: "Use the free summon", goal: 1, icon: "sparkles", go: "summon()" },
    ],
  },
  {
    currency: "gems",
    amount: 30,
    go: "training()",
    jobs: [
      { key: "practice", task: "Train for 3 minutes", goal: 3, icon: "target" },
      { key: "relay", task: "Train for 2 minutes", goal: 2, icon: "users-round" },
      { key: "streak", task: "Train for 3 minutes", goal: 3, icon: "zap" },
      { key: "session", task: "Train for 1 minute", goal: 1, icon: "target" },
    ],
  },
  {
    currency: "gems",
    amount: 50,
    go: "leagueHub()",
    jobs: [
      { key: "battle", task: "Finish 2 matches", goal: 2, icon: "swords" },
      { key: "field", task: "Cast a field and finish the match", goal: 1, icon: "wand-sparkles" },
      { key: "impact", task: "Deal or heal 120 HP in matches", goal: 120, icon: "heart" },
      { key: "league", task: "Finish a League match", goal: 1, icon: "trophy" },
    ],
  },
];

// The signatory stays fixed even if a new fighter arrives during the day.
const jobLetters = [
  [
    "Master, I omitted a reef from the chart. I trust you to decide who gets the true copy.",
    "I’ve inked it on your copy alone. My wife says I’ll regret that.",
  ],
  [
    "Master, the guild wants my keys back. I’ll hand them to you. Nobody else.",
    "You kept the gate open. So I’ll keep making keys.",
  ],
  [
    "I hid the strays from the wardens. You can count them, Master, if you leave the cages outside.",
    "Twelve beds, thirteen heartbeats. I knew you’d make room.",
  ],
  [
    "You get one encore, Master. The court paid for three. Let them wait.",
    "Hear that? Even the guards know your verse now.",
  ],
  [
    "Master, I froze the tollbooth again. Help me get the last family across before it thaws?",
    "Everyone’s across. I left the collector a little ice sculpture. He’ll hate it.",
  ],
  [
    "I gave my word to the gate guard. Then I gave it to you. Tell me which order to break, Master.",
    "I signed the order myself. You’ve enough enemies.",
  ],
  [
    "Master, the court prefers prophecy. You asked for measurements. I can work with that.",
    "A second light at sea. I owe you an apology and a better telescope.",
  ],
  [
    "I promised two patrons the same song. You’re the only one I’d sing it for, Master.",
    "Both patrons applauded. I may have to tell them whose song it is.",
  ],
  [
    "Master, I’ll let your boats through my reef. If they steer for the eggs, I’ll sink them.",
    "Every egg intact. The passage stays open for you.",
  ],
  [
    "Master, I broke a royal seal. Tell me those names are safer in your hands.",
    "I burned the envelope. Now we both know who’s missing.",
  ],
  [
    "The council paid for a wall. You asked for stairs. I can hide one inside the other, Master.",
    "Seven steps. Tell the night crew to tread softly.",
  ],
  [
    "Master, I put a wounded raider ahead of a guard. Will you stand by that choice?",
    "Both woke up asking for water. I put them in separate wards.",
  ],
];

function freshJobs(date, keys, claimed = []) {
  return {
    date, keys, claimed: [...claimed],
    visited: [], read: [], trained: [],
    practice: 0, battle: 0, streak: 0, session: 0, field: 0, impact: 0, league: 0,
  };
}

function jobBoard() {
  const today = summonDay();
  if (!s.jobs || s.jobs.date < today) {
    // Offset each pool by the next base-four digit. All 64 boards occur before repeating.
    const keys = dailyPools.map(
      (pool, i) => pool.jobs[(today + (i ? Math.floor(today / 4 ** i) : 0)) % 4].key,
    );
    s.jobs = freshJobs(today, keys);
  }
  const board = s.jobs;
  // Older boards keep their original three tasks, progress and payments until reset.
  board.keys ??= ["visit", "practice", "battle"];
  if (board.author == null) {
    const recruits = s.lv.flatMap((level, id) => (level && !globalThis.isAway?.(id) ? [id] : []));
    board.author = recruits[board.date % recruits.length];
  }
  return board;
}

function activeJobs(board) {
  return dailyPools.map(({ jobs, ...reward }, i) => ({
    ...reward,
    ...jobs.find((job) => job.key === board.keys[i]),
  }));
}

// Count each simultaneous lesson once, clipping overnight lessons to this UTC day.
function lessonToday(start, end, date) {
  return Math.max(0, Math.min(end, now(), (date + 1) * day) - Math.max(start, date * day));
}
function creditLesson(start, end) {
  const board = jobBoard();
  board.lessonMs = (board.lessonMs || 0) + lessonToday(start, end, board.date);
}
function jobCount(board, job) {
  if (board.claimed.includes(job.key)) return job.goal;
  if (job.key === board.keys[1]) {
    const active = (s.ground?.lessons || []).reduce((ms, j) =>
      ms + lessonToday(j.start, j.end, board.date), 0);
    const legacy = job.key === "relay" ? board.trained.length : board[job.key];
    if (s.lv.every(level => !level || level >= 40)) return job.goal;
    return Math.min(job.goal, (legacy || 0) + Math.floor(((board.lessonMs || 0) + active) / 60000));
  }
  switch (job.key) {
    case "visit":
      return board.visited.length;
    case "archive":
      return board.read.length;
    case "witness":
      return Number(board.visited.includes(board.author)) + Number(board.read.includes(board.author));
    case "summon":
      return Number(s.lastFreeDay === board.date);
    case "impact":
      return Math.floor(board.impact);
    default:
      return board[job.key];
  }
}

// Gameplay saves the change alongside the event, except for rereading an old record.
function recordDaily(event, data) {
  const board = jobBoard();
  const [town, training, battle] = board.keys;
  if (event === "read" || event === "visit") {
    if (!s.lv[data] || (town !== "witness" && town !== (event === "read" ? "archive" : "visit"))) return;
    const list = event === "read" ? board.read : board.visited;
    if (list.includes(data) || list.length >= 2 || (town === "witness" && data !== board.author)) return;
    list.push(data);
    if (event === "read") save();
  } else if (event === "practice") {
    if (training === "practice" && data.hit) board.practice = Math.min(3, board.practice + 1);
    if (training === "relay" && data.hit && !board.trained.includes(data.id) && board.trained.length < 2)
      board.trained.push(data.id);
    if (training === "streak" && board.streak < 3) board.streak = data.hit ? board.streak + 1 : 0;
    if (training === "session" && data.reps === 5) board.session = 1;
  } else if (event === "battle") {
    if (battle === "battle") board.battle = Math.min(2, board.battle + 1);
    if (battle === "league" && data.league) board.league = 1;
    if (battle === "field" && data.tactics[0].uses) board.field = 1;
    if (battle === "impact") {
      const points = data.fighters.reduce((n, f) => (f.side ? n : n + f.damage + f.healing), 0);
      board.impact = Math.min(120, board.impact + points);
    }
  }
  refreshJobs();
}

function dailyBadge() {
  const milestones = (globalThis.royalGoals?.().filter(g=>g.ready).length || 0)
    + (globalThis.chestProgress?.().ready || 0);
  const board = jobBoard();
  if (board.claimed.length === dailyPools.length && !milestones) return "";
  const done = activeJobs(board).filter((job) => jobCount(board, job) >= job.goal).length;
  const ready = done - board.claimed.length + milestones;
  return ready ? ready + " READY" : done + "/" + dailyPools.length;
}

function refreshJobs() {
  const badge = $("jobsBadge");
  if (badge) {
    const label = dailyBadge();
    if (badge.textContent !== label) badge.textContent = label;
    if (badge.hidden !== !label) badge.hidden = !label;
  }
  if (modal !== "jobs") return;
  const clock = $("jobsClock");
  if (!clock) return;
  if (+clock.dataset.date !== jobBoard().date) return openDaily();
  const progress = $("lessonJob");
  if (progress && +progress.value !== jobCount(jobBoard(), activeJobs(jobBoard())[1])) return openDaily();
  clock.textContent = new Date(day - (now() % day)).toISOString().slice(11, 19);
}

function claimJob(key, date) {
  if (modal !== "jobs" || match || inWar) return;
  const board = jobBoard();
  const job = activeJobs(board).find((entry) => entry.key === key);
  if (date !== board.date) return openDaily();
  if (!job || board.claimed.includes(key) || jobCount(board, job) < job.goal) return;
  board.claimed.push(key);
  s.jobsCompleted = (s.jobsCompleted || 0) + 1;
  s[job.currency] += job.amount;
  const bonus = board.claimed.length === dailyPools.length;
  if (bonus) s.shards++;
  save();
  const top = $("panel").scrollTop;
  openDaily();
  $("panel").scrollTop = top;
  chime(bonus ? [440, 659, 880, 1319] : [554, 659, 880]);
  toast(
    "+" +
      job.amount +
      (job.currency === "gold" ? " gold" : " crystals") +
      (bonus ? " · +1 shared rune" : ""),
  );
}

function jobRow(board, job) {
  const count = jobCount(board, job);
  const paid = board.claimed.includes(job.key);
  const ready = !paid && count >= job.goal;
  const task = job.task.replace("{name}", heroes[board.author].name);
  const go =
    job.key === "witness" && board.visited.includes(board.author)
      ? `vaultShelf(${board.author})`
      : job.go;
  const action = ready ? `claimJob('${job.key}',${board.date})` : go;
  const reward = job.currency === "gold" ? coin : gem;
  const description = job.amount + (job.currency === "gold" ? " gold" : " crystals");
  return `<article class="jobSlip ${paid ? "paid" : ready ? "ready" : ""}">
    <span class="jobStamp">${icon(paid ? "check" : job.icon)}</span>
    <div><strong>${task}</strong>
    <div class="jobCount"><progress ${job.key === board.keys[1] ? 'id="lessonJob"' : ""} max="${job.goal}" value="${count}" aria-label="${task}"></progress>${count}/${job.goal}</div></div>
    <button class="btn ${ready ? "gold" : ""}" ${paid ? "disabled" : `onclick="${action}"`}
      aria-label="${paid ? "Claimed" : ready ? "Claim" : "Go to"} ${task} · ${description}">
      <span>${reward}${job.amount}</span>${paid ? "Claimed" : ready ? "Claim" : "Go →"}</button>
  </article>`;
}

// A choice of jobs, never another reward slot. Recheck completion at click time
// because a lesson can finish while the player has this section open.
function jobAlternatives(board) {
  if (board.swapped) return [];
  return activeJobs(board).flatMap((job, slot) => {
    if (jobCount(board, job) >= job.goal) return [];
    const options = dailyPools[slot].jobs.filter(other =>
      other.key !== job.key && (slot !== 1 || other.task !== job.task));
    return [{ job, slot, options }];
  });
}
function swapChoices(board) {
  const groups = jobAlternatives(board);
  if (!groups.length) return "";
  const title = job => job.task.replace("{name}", heroes[board.author].name);
  return `<details class="swapChoices"><summary>Swap one job · Free</summary>
    ${groups.map(({job, slot, options}) => `<fieldset>
      <legend>Replace “${title(job)}”</legend>
      ${options.filter((j, i) => options.findIndex(o => o.task === j.task) === i)
        .map(j => `<button class="btn" onclick="swapJob(${board.date},${slot},'${j.key}')">
          ${icon(j.icon)}${title(j)}</button>`).join("")}</fieldset>`).join("")}
    </details>`;
}
function swapJob(date, slot, key) {
  if (modal !== "jobs" || match || inWar) return;
  const board = jobBoard();
  if (board.date !== date || summonDay() !== date) return openDaily();
  const group = jobAlternatives(board).find(g => g.slot === slot);
  if (!group?.options.some(j => j.key === key)) return;
  board.keys[slot] = key;
  board.swapped = true;
  save();
  openDaily();
  $("panel").scrollTop = 0;
  toast("Job swapped · Reward unchanged");
}

function openDaily() {
  if (match || inWar) return;
  const board = jobBoard();
  const count = board.claimed.length;
  const done = count === dailyPools.length;
  const author = board.author;
  const [intro, closing] = jobLetters[author];
  panel(
    "Daily jobs",
    `<section class="jobBoard">
    ${globalThis.ledgerLink?.() || ""}
    ${globalThis.openAchievements ? btn(icon("trophy")+" Achievements","openAchievements()") : ""}
    ${globalThis.chestLink?.() || ""}
    ${activeJobs(board)
      .map((job) => jobRow(board, job))
      .join("")}
    <div class="jobBonus">${itemArt(1)}<div><strong>${done ? "Shared rune earned" : "Claim all → 1 shared rune"}</strong>
      <small>${icon("timer")} Reset in <span id="jobsClock" data-date="${board.date}"></span></small></div>
      <strong>${count}/${dailyPools.length}</strong>
    </div>
    ${swapChoices(board)}
    <details class="jobNote"><summary>${icon("messages-square")} ${heroes[author].name}’s letter</summary>
    <div class="jobLetter">${face(author)}<p>“${done ? closing : intro}”</p></div></details></section>`,
    "jobs",
    openDaily,
  );
  refreshJobs();
}
