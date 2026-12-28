// Shared by every mode. One UTC board, independent of the free summon.
const dailyJobs = [
  {
    key: "visit",
    task: "Visit 2 different fighters",
    goal: 2,
    icon: "castle",
    go: "castle()",
    currency: "gold",
    amount: 500,
  },
  {
    key: "practice",
    task: "Land 3 training casts",
    goal: 3,
    icon: "target",
    go: "training()",
    currency: "gems",
    amount: 30,
  },
  {
    key: "battle",
    task: "Finish 2 matches",
    goal: 2,
    icon: "swords",
    go: "leagueHub()",
    currency: "gems",
    amount: 50,
  },
];

function jobBoard() {
  const today = summonDay();
  // Going back across midnight must not reopen a previously paid board.
  if (!s.jobs || s.jobs.date < today)
    s.jobs = { date: today, visited: [], practice: 0, battle: 0, claimed: [] };
  return s.jobs;
}

function jobCount(board, job) {
  return job.key === "visit" ? board.visited.length : board[job.key];
}

// The caller saves this progress together with the action that earned it.
function recordDaily(key, id) {
  const board = jobBoard();
  const job = dailyJobs.find((entry) => entry.key === key);
  if (!job || jobCount(board, job) >= job.goal) return;
  if (key === "visit") {
    if (!s.lv[id] || board.visited.includes(id)) return;
    board.visited.push(id);
  } else board[key]++;
  refreshJobs();
}

function dailyBadge() {
  const board = jobBoard();
  if (board.claimed.length === dailyJobs.length) return "";
  const done = dailyJobs.filter((job) => jobCount(board, job) >= job.goal).length;
  const ready = done - board.claimed.length;
  return ready ? ready + " READY" : done + "/" + dailyJobs.length;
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
  clock.textContent = new Date(day - (now() % day)).toISOString().slice(11, 19);
}

function claimJob(key, date) {
  if (modal !== "jobs" || match || inWar) return;
  const board = jobBoard();
  const job = dailyJobs.find((entry) => entry.key === key);
  if (date !== board.date) return openDaily();
  if (!job || board.claimed.includes(key) || jobCount(board, job) < job.goal) return;
  board.claimed.push(key);
  s[job.currency] += job.amount;
  const bonus = board.claimed.length === dailyJobs.length;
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
  const action = ready ? `claimJob('${job.key}',${board.date})` : job.go;
  const reward = job.currency === "gold" ? coin : gem;
  const description = job.amount + (job.currency === "gold" ? " gold" : " crystals");
  return `<article class="jobSlip ${paid ? "paid" : ready ? "ready" : ""}">
    <span class="jobStamp">${icon(paid ? "check" : job.icon)}</span>
    <div><strong>${job.task}</strong>
    <div class="jobCount"><progress max="${job.goal}" value="${count}" aria-label="${job.task}"></progress>${count}/${job.goal}</div></div>
    <button class="btn ${ready ? "gold" : ""}" ${paid ? "disabled" : `onclick="${action}"`}
      aria-label="${paid ? "Claimed" : ready ? "Claim" : "Go to"} ${job.task} · ${description}">
      <span>${reward}${job.amount}</span>${paid ? "Claimed" : ready ? "Claim" : "Go →"}</button>
  </article>`;
}

function openDaily() {
  if (match || inWar) return;
  const board = jobBoard();
  const count = board.claimed.length;
  const done = count === dailyJobs.length;
  const notes = [
    [
      0,
      "My wife saw a blue light in the tide. Ask around while you’re out.",
      "All those sightings point to Lantern Row. Where’s my chart?",
    ],
    [
      1,
      "My apprentice thinks a blade is all she needs. Show her a day in the coven.",
      "She’s asked for a training partner. You got through to her.",
    ],
    [
      0,
      "I’m charting where the wards glow brightest. Will you make the rounds?",
      "The light follows you. I checked twice.",
    ],
    [
      1,
      "Listen for a bell between rounds. The practice blades finally found a use.",
      "That clear note at the end? My apprentice cast the clapper.",
    ],
  ];
  const [author, intro, closing] = notes[board.date % notes.length];
  panel(
    "Daily jobs",
    `<section class="jobBoard">
    <div class="jobLetter">${face(author)}<div><strong>${heroes[author].name}</strong><p>“${done ? closing : intro}”</p></div></div>
    ${dailyJobs.map((job) => jobRow(board, job)).join("")}
    <div class="jobBonus">${itemArt(1)}<div><strong>${done ? "Shared rune earned" : "Claim all for 1 shared rune"}</strong>
      <small>New jobs in <span id="jobsClock" data-date="${board.date}"></span></small></div>
      <strong>${count}/${dailyJobs.length}</strong>
    </div></section>`,
    "jobs",
    openDaily,
  );
  refreshJobs();
}
