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
    date: 12,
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
    for (let i = 0; i < 5; i++) c.recordDaily(key, i);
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
  assert.match(c.html, /data-date="13"/);
  c.recordDaily("battle");
  c.recordDaily("battle");
  c.claimJob("battle", yesterday);
  assert.equal(c.s.gems, 0);
  c.claimJob("battle", c.date);
  assert.equal(c.s.gems, 50);
  c.date--;
  c.claimJob("battle", c.date);
  assert.equal(c.s.gems, 50);
  assert.equal(c.s.jobs.date, 13);
});
