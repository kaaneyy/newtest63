const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const source = ["core", "data/characters", "summon", "earcons"]
  .map(file => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8")).join("\n");

function fixture(saved) {
  const c = vm.createContext({
    document: { querySelectorAll: () => [], addEventListener() {} },
    s: saved ? JSON.parse(saved) : { lv: Array(12).fill(1), summons: {dust:4}, sound:true },
    ac: {}, match: null, inWar:false, modal:"forge", day:86400000, now:() => 0,
    setInterval() {}, save() { c.saved = JSON.stringify(c.s); },
    panel(title, html) { c.html = html; }, face: () => "",
  });
  vm.runInContext(source, c);
  return c;
}

test("wishlist survives browsing and reload, and clears without spending dust", () => {
  const c = fixture();
  c.toggleForgeGoal(0);
  c.starForge(1);
  assert.equal(c.s.summons.target, 0);
  const restored = fixture(c.saved);
  assert.match(restored.forgeLink(), /Lyra.*<progress value="4" max="6"/s);
  restored.toggleForgeGoal(0);
  assert.equal(restored.s.summons.target, undefined);
  assert.equal(restored.s.summons.dust, 4);
  assert.doesNotMatch(restored.forgeLink(), /progress/);
});

test("receipt counts each card once without paying duplicates a second time", () => {
  const c = fixture();
  const rewards = [{fresh:true}, {upgraded:true,awakened:true,dust:true}, {dust:true}, {dust:true}];
  const html = c.packSummary(rewards);
  assert.match(html, /1<\/b>recruit</);
  assert.match(html, /1<\/b>upgrade</);
  assert.match(html, /2<\/b>duplicates</);
  assert.equal(c.s.summons.dust, 4);
});

test("rarity changes the burst and bell motif, and mute suppresses the bells", () => {
  const c = fixture(), tones = [], motifs = new Set();
  c.tone = (...args) => tones.push(args);
  for (const rank of [0,1,2,3]) {
    const card = {tier:Math.min(2, rank), awakened:rank === 3};
    let html = "";
    c.lightReveal({style:{setProperty() {}}, classList:{add() {}},
      insertAdjacentHTML(where, body) { html = body; }}, card, 500, 0);
    assert.equal((html.match(/<i /g) || []).length, rank * 6);
    c.playCardSound(card);
    motifs.add(JSON.stringify(tones.splice(0)));
  }
  assert.equal(motifs.size, 4);
  c.s.sound = false;
  c.playCardSound({tier:2, awakened:true});
  assert.equal(tones.length, 0);
});

test("bulk reveal centers the best unopened card after resuming a partial pack", () => {
  const c = fixture(), rewards = [{id:0,tier:2,finish:6}, {id:1,tier:0}, {id:2,tier:1}];
  c.modal = "packCards";
  c.s.pendingPack = {torn:true, rewards, opened:[0]};
  c.document.querySelectorAll = () => rewards.map(() => ({
    classList:{add() {}}, removeAttribute() {}, insertAdjacentHTML() {},
  }));
  c.document.getElementById = () => ({});
  c.setTimeout = c.tone = () => {};
  assert.equal(c.turnAllCards(), rewards[2]);
});
