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

test("auto stops for visible highlights and passes ordinary repeats", () => {
  const c = fixture();
  assert.equal(c.highlightLabel({tier:1, finish:2, dust:true}), "");
  assert.equal(c.highlightLabel({tier:1, fresh:true}), "New");
  assert.equal(c.highlightLabel({tier:1, upgraded:true}), "Upgrade");
  assert.equal(c.highlightLabel({tier:2, upgraded:true, awakened:true}), "Deadly");
  assert.equal(c.highlightLabel({tier:2}), "Ultra");
  assert.equal(c.highlightLabel({tier:0, finish:3}), "Holographic");
});

test("receipt shortcuts use absolute card positions and keep the best foil and rarity", () => {
  const c = fixture();
  const cards = Array.from({length:55}, () => ({id:2, tier:0}));
  cards[0].fresh = true;
  cards[6].finish = 2;
  cards[12] = {id:2, tier:1, upgraded:true};
  cards[54] = {id:1, tier:2};
  const before = JSON.stringify(cards);
  const html = c.packHighlights(cards, 54);
  assert.deepEqual([...html.matchAll(/data-jump="(\d+)"/g)].map(m => +m[1]), [0,6,12,54]);
  assert.match(html, /Silverlined/);
  assert.match(html, /data-jump="54" aria-current="true"/);
  assert.equal(JSON.stringify(cards), before);
  assert.equal(c.packHighlights([cards[0]], 0), "");
  assert.match(c.packHighlights([{id:0, tier:1}, cards[1]], 0), /Top card/);
});
