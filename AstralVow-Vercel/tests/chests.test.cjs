const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const js = ["relics", "chests"].map(name =>
  fs.readFileSync(path.join(__dirname, "../public/js", name + ".js"), "utf8")).join("\n");
function fixture(state = {}) {
  const c = {
    s: {gold: 0, gems: 0, shards: 0, ...state},
    match: null, modal: "jobs", $: () => ({querySelector: () => ({focus() {}})}), coin: "", gem: "", itemArt: () => "", icon: () => "",
    heroes: [{name: "Lyra"}, {name: "Kaia"}],
    save: () => { c.saved = JSON.stringify(c.s); },
    toast: text => { c.message = text; },
  };
  vm.runInNewContext(js, c);
  return c;
}

test("previews show seal progress without paying for a preview or forfeit", () => {
  const c = fixture();
  assert.equal(c.chestProgress().ready, 0);
  assert.equal((c.chestLink().match(/<button disabled/g) || []).length, 3);
  const round = id => ({fighters:[{id, captain:true, side:false}]});
  c.awardBattleSeals(round(1), true);
  c.awardBattleSeals({...round(1), sim:true}, false);
  c.awardBattleSeals(round(0), false);
  const m = round(1);
  c.awardBattleSeals(m, false);
  c.awardBattleSeals(m, false);
  const preview = c.chestLink(m.seals);
  assert.match(preview, /3\/5 seals/);
  assert.match(preview, /Captain swap/);
  assert.match(preview, /switch from Kaia/);
  assert.equal(c.exchangeSeals(0, 3, 0), false);
  assert.equal(c.saved, undefined);
});

test("banked seals survive a reload and every third prize pays double exactly once", () => {
  const old = fixture({battleSeals:17});
  assert.equal(old.chestProgress().ready, 3);
  assert.match(old.chestLink(), /3 ready/);
  assert.ok(old.exchangeSeals(0,17,0));
  assert.equal(old.exchangeSeals(1,17,0), false);
  assert.equal(old.exchangeSeals(1,12,0), false);
  assert.ok(old.exchangeSeals(1,12,1));
  for (const [i, field, bonus] of [[0,"gold",500],[1,"gems",48],[2,"shards",2]]) {
    const c = fixture(JSON.parse(old.saved));
    assert.match(c.chestLink(), /Gilded chest/);
    assert.equal(c.chestChoices(true)[i].amount, bonus);
    const amount = c.s[field];
    const box = {
      open:true, isConnected:true,
      set outerHTML(value) { this.isConnected = false; },
    };
    const button = {closest: () => box};
    c.match = {};
    c.claimChest(button, i, 7, 2);
    assert.equal(c.saved, undefined);
    c.match = null;
    c.claimChest(button, i, 7, 2);
    c.claimChest(button, i, 7, 2);
    assert.equal(c.s[field], amount + bonus);
    assert.equal(c.message, "+" + bonus + " " + c.chestChoices(true)[i].label);
    assert.equal(c.s.battleSeals, 2);
    assert.equal(c.s.chests.claimed, 3);
    assert.equal(c.chestProgress().gilded, false);
  }
});

test("League redraws the rune balance and restores chest focus on a successful claim", () => {
  const c = fixture({battleSeals: 5});
  c.modal = "league";
  let runes, focused;
  c.leagueHub = () => { runes = c.s.shards; };
  c.$ = () => ({querySelector: selector => ({focus() { focused = selector; }})});
  c.claimChest({closest: () => ({open: true, isConnected: true})}, 2, 5, 0);
  assert.equal(runes, 1);
  assert.equal(focused, ".battleChest summary");
});
