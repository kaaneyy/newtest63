const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const source = ["summon", "daily"]
  .map((file) => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8"))
  .join("\n");

function fixture(saved) {
  const els = { panel: { scrollTop: 0 }, jobsBadge: {} };
  const c = vm.createContext({
    s: saved ? JSON.parse(saved) : { lv: [1, 1, 0], gold: 0, gems: 0, shards: 0 },
    day: 86400000,
    now: () => c.date * c.day + 1000,
    date: 0,
    match: null,
    inWar: false,
    modal: "",
    $: (id) => els[id],
    panel(title, html, key) {
      c.modal = key;
      c.html = html;
      els.jobsClock = { dataset: { date: String(c.s.jobs.date) } };
    },
    setInterval() {},
    save() {
      c.saved = JSON.stringify(c.s);
    },
    face() {},
    icon() {},
    itemArt() {},
    toast() {},
    chime() {},
    coin: "gold",
    gem: "crystal",
    heroes: [{ name: "Lyra" }, { name: "Kaia" }],
  });
  vm.runInContext(source, c);
  return c;
}

test("distinct unlocked castle visitors count even before opening jobs", () => {
  const c = fixture();
  c.recordDaily("visit", 0);
  c.recordDaily("visit", 0);
  c.recordDaily("visit", 2);
  c.openDaily();
  c.claimJob("visit", c.date);
  assert.equal(c.s.gold, 0);
  assert.equal(c.dailyBadge(), "0/3");
  c.recordDaily("visit", 1);
  assert.equal(c.dailyBadge(), "1 READY");
  c.claimJob("visit", c.date);
  assert.equal(c.s.gold, 500);
  assert.equal(c.dailyBadge(), "1/3");
});

test("claims pay once per job, keep the free draw and give one shared rune across reloads", () => {
  let c = fixture();
  c.openDaily();
  for (const key of ["practice", "battle", "visit"]) {
    for (let i = 0; i < 5; i++) c.recordDaily(key, key === "practice" ? { id: 0, hit: true } : i);
    c.claimJob(key, c.date);
    c.claimJob(key, c.date);
    c = fixture(c.saved);
    c.openDaily();
    c.claimJob(key, c.date);
  }
  assert.equal(c.s.jobs.practice, 3);
  assert.equal(c.s.jobs.battle, 2);
  assert.equal(c.s.gold, 500);
  assert.equal(c.s.gems, 80);
  assert.equal(c.s.shards, 1);
  assert.equal(c.dailyBadge(), "");
  assert.match(c.html, /Shared rune earned/);
  assert.equal(c.dailyReady(), true);
});

test("UTC rollover refreshes an open board, rejects old claims and prevents clock rollback payouts", () => {
  const c = fixture();
  c.openDaily();
  c.recordDaily("battle");
  c.recordDaily("battle");
  const yesterday = c.date++;
  c.refreshJobs();
  assert.equal(c.s.jobs.battle, 0);
  assert.match(c.html, /data-date="1"/);
  c.recordDaily("battle", { tactics: [{ uses: 1 }] });
  c.claimJob("field", yesterday);
  assert.equal(c.s.gems, 0);
  c.claimJob("field", c.date);
  assert.equal(c.s.gems, 50);
  c.date--;
  c.claimJob("field", c.date);
  assert.equal(c.s.gems, 50);
  assert.equal(c.s.jobs.date, 1);
});

test("legacy boards keep today's original tasks and payouts until reset", () => {
  const c = fixture();
  c.date = 3;
  c.s.jobs = { date: 3, visited: [0, 1], claimed: ["visit"], practice: 2, battle: 1 };
  c.openDaily();
  assert.deepEqual([...c.s.jobs.keys], ["visit", "practice", "battle"]);
  c.claimJob("visit", 3);
  c.recordDaily("practice", { hit: true, id: 1 });
  c.recordDaily("battle");
  c.claimJob("practice", 3);
  c.claimJob("battle", 3);
  assert.deepEqual([c.s.gold, c.s.gems, c.s.shards], [0, 80, 1]);
  c.date++;
  c.openDaily();
  assert.equal(c.s.jobs.claimed.length, 0);
  assert.equal(c.s.jobs.keys[1], "relay");
});

test("64 distinct boards are all achievable with two starters and no paid draw", () => {
  const combos = new Set();
  for (let d = 0; d < 64; d++) {
    const c = fixture();
    c.date = d;
    c.openDaily();
    const b = c.s.jobs;
    combos.add(b.keys.join("-"));
    for (const id of [0, 1]) {
      c.recordDaily("read", id);
      c.recordDaily("visit", id);
      for (let reps = 1; reps <= 5; reps++) c.recordDaily("practice", { id, reps, hit: true });
      c.recordDaily("battle", {
        league: true,
        tactics: [{ uses: 1 }],
        fighters: [{ side: false, damage: 40, healing: 20 }],
      });
    }
    c.s.lastFreeDay = d;
    assert.equal(c.dailyBadge(), "3 READY");
    for (const key of b.keys) c.claimJob(key, d);
    assert.deepEqual([c.s.gold, c.s.gems, c.s.shards], [500, 80, 1]);
  }
  assert.equal(combos.size, 64);
});

test("wrong witness, rival damage, misses and unassigned jobs never award progress", () => {
  const c = fixture();
  c.date = 2;
  c.openDaily();
  const b = c.s.jobs;
  assert.deepEqual([...b.keys], ["witness", "streak", "impact"]);
  c.recordDaily("read", 1);
  c.recordDaily("visit", 0);
  c.recordDaily("battle", { fighters: [{ side: true, damage: 999, healing: 15 }] });
  assert.equal(b.impact, 0);
  for (const hit of [true, true, false, true]) c.recordDaily("practice", { hit, id: 1 });
  assert.equal(b.streak, 1);
  c.recordDaily("visit", 1);
  c.claimJob("visit", 2);
  assert.equal(c.s.gold, 0);
  assert.equal(c.dailyBadge(), "0/3");
  c.recordDaily("read", 0);
  assert.equal(c.dailyBadge(), "1 READY");
  c.s.lv[2] = 1;
  assert.equal(c.jobBoard().author, 0);
  for (const hit of [true, true, false]) c.recordDaily("practice", { hit, id: 0 });
  assert.equal(c.dailyBadge(), "2 READY");
});

test("overlapping lessons count only today's minutes and keep credit after completion", () => {
  const c = fixture();
  c.now = () => 90000;
  const board = c.jobBoard(), job = c.activeJobs(board)[1];
  c.s.ground = { lessons: [{start:-60000, end:60000}, {start:0,end:180000}] };
  assert.equal(c.jobCount(board,job),2);
  const finished = c.s.ground.lessons.shift();
  c.creditLesson(finished.start,finished.end);
  assert.equal(c.jobCount(board,job),2);
  c.now = () => 120000;
  assert.equal(c.jobCount(board,job),3);
  c.now = () => c.day + 1000;
  assert.equal(c.jobCount(c.jobBoard(),c.activeJobs(c.s.jobs)[1]),0);
});

test("a free job swap keeps the reward slot and survives reload until reset", () => {
  let c = fixture();
  c.openDaily();
  c.swapJob(0,0,"field");
  assert.equal(c.s.jobs.swapped,undefined);
  c.recordDaily("visit",0);
  c.swapJob(0,0,"witness");
  assert.equal(c.s.jobs.keys[0],"witness");
  c = fixture(c.saved);
  c.openDaily();
  assert.doesNotMatch(c.html,/Swap one job/);
  c.swapJob(0,2,"field");
  assert.equal(c.s.jobs.keys[2],"battle");
  c.recordDaily("read",0);
  c.claimJob("witness",0);
  c.claimJob("visit",0);
  assert.equal(c.s.gold,500);
  c.date++;
  c.openDaily();
  c.swapJob(0,0,"visit");
  assert.equal(c.s.jobs.swapped,undefined);
  assert.match(c.html,/Swap one job/);
});

test("ready and paid jobs are protected from swapping", () => {
  const c = fixture();
  c.openDaily();
  c.recordDaily("battle");
  c.recordDaily("battle");
  c.swapJob(0,2,"league");
  c.claimJob("battle",0);
  c.swapJob(0,2,"field");
  assert.equal(c.s.jobs.swapped,undefined);
  assert.equal(c.s.gems,50);
});
