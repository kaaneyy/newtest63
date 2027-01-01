const test = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const fixture = require("../scripts/balance-fixture.cjs");

function story(saved) {
  const c = fixture(42, saved);
  c.run(readFileSync(join(__dirname, "../public/js/campaign.js"), "utf8"));
  c.run(`
    panel = (title, body, key) => { this.body = body; modal = key; };
    homePage = () => {};
    closePanel = () => { modal = ""; };
    save = () => { this.saved = JSON.stringify(s); };
    render = () => { if (match) initArena(match); };
  `);
  return c;
}

test("story chapters require actual goals, with no progress for leaving or losing", () => {
  const c = story();
  c.openCampaign();
  assert.equal(c.run("modal"), "storyChapters");
  c.readChapter(1);
  c.playChapter(1);
  assert.equal(c.run("match"), null);
  c.readChapter(0);
  c.playChapter(0);
  assert.equal(c.run("maybeForfeit()"), "Leave chapter");
  c.settleBattle(false, true);
  assert.equal(c.player.campaign, undefined);
  c.readChapter(0);
  c.playChapter(0);
  c.run('match.result = "loss"');
  c.settleBattle(false, false);
  assert.equal(c.player.campaign, undefined);
  c.player.campaign = {forge:true};
  c.readChapter(1);
  c.playChapter(1);
  c.run('match.result = "win"');
  c.settleBattle(true, false);
  assert.equal(c.player.campaign.lens, undefined);
  assert.match(c.body, /Goal missed/);
});

test("all four offline fights can clear and reload, isolated from LP, currency and rival state", () => {
  const c = story();
  c.player.lv[0] = c.player.lv[1] = 40;
  const before = JSON.stringify(c.player);
  for (let i=0; i<4; i++) {
    assert.ok(c.chapterOpen(i));
    assert.ok(!c.chapterOpen(i+1));
    c.readChapter(i);
    c.playChapter(i);
    c.run(`
      arenaOrder(match, 0);
      while (!match.result) arenaStep(match, arenaTick);
    `);
    assert.equal(c.run("match.result"), "win");
    c.settleBattle(true, false);
    assert.match(c.body, /Chapter cleared/);
    if (i<3) assert.ok(story(c.saved).chapterOpen(i+1));
  }
  const {campaign, ...rest} = JSON.parse(c.saved);
  assert.deepEqual(campaign, {forge:true, lens:true, gate:true, row:true});
  assert.deepEqual(rest, JSON.parse(before));
});
