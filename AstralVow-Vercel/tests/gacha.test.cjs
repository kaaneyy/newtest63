const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const source = ["core", "data/characters", "summon"]
  .map((file) => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8"))
  .join("\n");

function fixture(saved) {
  const c = vm.createContext({
    document: { querySelectorAll: () => [], getElementById: () => ({ querySelector() {} }) },
    setInterval() {},
    s: saved
      ? JSON.parse(saved)
      : { variants: Array(12).fill(0), gems: 100000, lv: Array(12).fill(1), shards: 0 },
    match: null,
    inWar: false,
    day: 86400000,
    now: () => 86400000,
    shuffle: (items) => items,
    save: () => {
      c.saved = JSON.stringify(c.s);
    },
    levelCost: () => 4,
    spendRunes(id, cost) {
      c.s.friends[id].runes -= cost;
    },
    advanceLevel: (id) => c.s.lv[id]++,
    vaultLevelNotice: () => "",
    panel() {},
    face() {},
    modal: "summon",
  });
  vm.runInContext(source + "\nMath.random=()=>0;this.units=heroes;", c);
  return c;
}

test("guarantees resolve in order across batches, free draws and reloads", () => {
  let c = fixture();
  c.s.friends = c.s.lv.map(() => ({}));
  const pulls = Array.from({ length: 3 }, () => c.drawSummons(10)).flat();
  pulls.push(...c.drawSummons(5), ...c.drawSummons(1, true));
  c = fixture(c.saved);
  const pack = c.drawSummons(5);
  assert.equal(c.s.gems, 100000 - 40 * 160);
  pulls.push(...pack);
  for (let i = 0; i < 3; i++) pulls.push(...c.drawSummons(50));
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 1 ? [i + 1] : [])),
    [11, 22, 33, 38, 44, 84, 124, 164, 204],
  );
  assert.deepEqual(
    pulls.flatMap((x, i) => (x.tier === 2 ? [i + 1] : [])),
    [200],
  );
  assert.equal(c.s.summons.history.length, 55);
  assert.equal(c.s.summons.epic, 5);
  assert.equal(c.s.summons.ultra, 9);
});
test("only the drawn variant resets its counter, including duplicate pack cards", () => {
  const c = fixture(),
    book = c.summonLedger();
  book.epic = 39;
  book.ultra = 15;
  assert.deepEqual([...c.summonRates()], [0, 100, 0]);
  c.s.variants[0] = 2;
  c.drawSummons(1);
  assert.deepEqual([book.epic, book.ultra], [0, 16]);
  assert.equal(c.s.variants[0], 2);
  book.ultra = 199;
  c.drawSummons(3);
  assert.deepEqual([book.epic, book.ultra], [3, 2]);
  assert.deepEqual([...c.summonRates()], [75, 22, 3]);
});

test("rejected pulls cannot advance guarantees, spend balances or rewrite history", () => {
  const c = fixture();
  c.s.gems = 1599;
  c.drawSummons(5);
  const before = JSON.stringify(c.s);
  assert.equal(c.drawSummons(10).length, 0);
  assert.equal(c.drawSummons(10, true).length, 0);
  for (const n of [0, 2, 4, 6, 20, 49, 51, "1", 1.5]) assert.equal(c.drawSummons(n).length, 0);
  assert.equal(c.drawSummons(3, true).length, 0);
  assert.equal(c.drawSummons(50).length, 0);
  c.inWar = true;
  assert.equal(c.drawSummons(1).length, 0);
  assert.equal(JSON.stringify(c.s), before);
});

test("all five pack sizes respect base rarities and ignore a saved wish", () => {
  const c = fixture();
  c.s.summons = { epic: 0, ultra: 0, history: [], wish: 11 };
  vm.runInContext("let seed=82; Math.random=()=>((seed=seed*16807%2147483647)/2147483647)", c);
  for (const n of [1, 3, 5, 10, 50]) {
    const before = c.s.gems;
    const cards = c.drawSummons(n);
    assert.equal(cards.length, n === 50 ? 55 : n === 10 ? 11 : n);
    assert.equal(cards.filter((card) => card.bonus).length, cards.length - n);
    assert.equal(c.s.gems, before - n * 160);
    if (n > 1) assert.ok(new Set(cards.map((x) => x.id)).size > 1);
    assert.ok(cards.every(({ id, tier }) => tier >= c.units[id].stars - 3));
  }
  assert.ok(!("wish" in c.s.summons));
});

test("pack odds and guaranteed Ultra Rare in every size survive reload without repurchase", () => {
  const c = fixture();
  const distribution = [0, 0, 0];
  for (let i = 0; i < 100; i++)
    distribution[c.weightedTier(vm.runInContext("packTypes.map(p => p.rate)", c), (i + .5) / 100)]++;
  assert.deepEqual(distribution, [79, 20, 1]);
  for (const count of [1, 3, 5, 10, 50]) {
    const f = fixture();
    vm.runInContext("spinStrip=count=>({cards:[{count,tier:2}],landing:0})", f);
    f.drawSummons(count, false, true);
    const restored = fixture(f.saved);
    const { rewards } = restored.s.pendingPack;
    assert.equal(rewards.length, count + Math.floor(count / 10));
    assert.equal(rewards.filter(card => card.tier === 2).length, 1);
    assert.equal(restored.drawSummons(1).length, 0);
    assert.equal(restored.s.gems, 100000 - count * 160);
  }
});

test("only the final flip announces the rarest card in draw order", () => {
  const c = fixture();
  const calls = [];
  const button = {
    classList: { add() {} }, removeAttribute() {}, insertAdjacentHTML() {},
    isConnected: true,
  };
  c.document.getElementById = id => id === "shade" ? {hidden:false} : button;
  c.modal = "packCards";
  c.uiCue = () => {};
  c.playVoice = (...args) => calls.push(args);
  c.setTimeout = fn => fn();
  c.s.pendingPack = { torn: true, opened: [], rewards: [
    { id: 1, tier: 2 }, { id: 2, tier: 0 }, { id: 8, tier: 2 },
  ] };
  for (const i of [2, 2, 0]) c.turnCard(button, i);
  assert.deepEqual(calls, []);
  assert.deepEqual(JSON.parse(c.saved).pendingPack.opened, [2, 0]);
  c.turnCard(button, 1);
  c.turnCard(button, 1);
  assert.deepEqual(calls, [[1, "summon"]]);
  assert.equal(JSON.parse(c.saved).pendingPack, undefined);
});

test("every multi-card pack mixes rarities even on identical rolls", () => {
  for (const rate of [0, 0.85, 0.99999]) {
    for (const count of [3, 5, 10, 50]) {
      const c = fixture();
      vm.runInContext("Math.random=()=>" + rate, c);
      const cards = c.drawSummons(count);
      assert.ok(new Set(cards.map(r => r.tier)).size >= 2);
      if (rate > .99) assert.ok(cards.some(r => r.tier === 2));
    }
  }
});

test("cosmetic rolls allocate exact basis points and retain the best finish separately", () => {
  const c = fixture();
  const bins = Array(7).fill(0);
  vm.runInContext("this.ticket=0;Math.random=()=>ticket", c);
  for (let i = 0; i < 10000; i++) {
    c.ticket = (i + .5) / 10000;
    bins[c.rollFinish()]++;
  }
  assert.deepEqual(bins, [8309, 1000, 500, 100, 70, 20, 1]);
  c.ticket = 0.99999;
  assert.equal(c.summonReward(2, false, 0).finish, 6);
  assert.equal(c.s.variants[2], 0);
  c.ticket = 0;
  assert.equal(c.summonReward(2, false, 1).finish, 0);
  assert.equal(c.s.variants[2], 1);
  assert.equal(c.s.finishes[2], 6);
});

test("turn them all skips open cards, saves once and announces one finish and fighter", () => {
  const c = fixture(), sounds = [], voices = [], inserted = [];
  const cards = [0,1,2,3].map(i => ({
    classList: { add() {} }, removeAttribute() {},
    insertAdjacentHTML() { inserted.push(i); },
  }));
  let saves = 0;
  c.save = () => saves++;
  c.document.querySelectorAll = () => cards;
  c.document.getElementById = () => ({isConnected:true});
  c.uiCue = (...args) => sounds.push(args);
  c.playVoice = (...args) => voices.push(args);
  c.setTimeout = fn => fn();
  c.modal = "packCards";
  c.s.pendingPack = {torn:true,opened:[1],rewards:[
    {id:2,tier:0,finish:1},{id:8,tier:2,finish:6},
    {id:0,tier:1,finish:5},{id:1,tier:1,finish:0},
  ]};
  c.turnAllCards();
  c.turnAllCards();
  assert.deepEqual(inserted,[0,2,3]);
  assert.equal(saves,1);
  assert.equal(c.s.pendingPack,undefined);
  assert.deepEqual(sounds.filter(([key])=>key==="finish"),[["finish",6]]);
  assert.deepEqual(voices,[[8,"summon"]]);
});

test("each finish has a distinct sound and respects mute", () => {
  const notes = [];
  const c = vm.createContext({ document: { addEventListener() {} }, ac: {}, s: { sound: true }, tone: (...args) => notes.push(args) });
  vm.runInContext(readFileSync(join(__dirname, "../public/js/earcons.js"), "utf8"), c);
  const motifs = new Set();
  for (let rank = 1; rank <= 6; rank++) {
    c.uiCue("finish", rank);
    assert.ok(notes.length);
    motifs.add(JSON.stringify(notes.splice(0)));
  }
  assert.equal(motifs.size, 6);
  c.s.sound = false;
  for (let rank = 1; rank <= 6; rank++) c.uiCue("finish", rank);
  assert.equal(notes.length, 0);
});

test("hand flips sound individually and the best rarity wins over a higher finish", () => {
  const c = fixture(), sounds = [], voices = [];
  c.document.getElementById = () => ({isConnected:true});
  c.uiCue = (key, rank) => sounds.push([key, rank]);
  c.playVoice = id => voices.push(id);
  c.setTimeout = fn => fn();
  c.modal = "packCards";
  const rewards = [
    {id:2,tier:0,finish:6}, {id:8,tier:2,finish:3}, {id:0,tier:1,finish:5},
  ];
  c.s.pendingPack = {torn:true,opened:[],rewards};
  const cards = rewards.map(card => ({
    classList:{add() {}}, removeAttribute() {},
    insertAdjacentHTML() { this.front = {dataset:card}; },
    querySelector() { return this.front; },
  }));
  c.turnCard(cards[0],0);
  c.turnCard(cards[0],0);
  c.turnCard(cards[1],1);
  c.turnCard(cards[2],2);
  c.turnCard(cards[2],2);
  assert.deepEqual(sounds, [6,6,3,5,3,5].map(rank=>["finish",rank]));
  assert.deepEqual(voices,[8]);
  assert.equal(c.s.pendingPack,undefined);
});

test("reveal pacing builds with rarity and finish, and the spotlight breaks ties by draw order", () => {
  const { revealTime, bestReward } = fixture();
  const cards = [{tier:0}, {tier:1}, {tier:2}, {tier:2, awakened:true}];
  for (const [i, card] of cards.entries()) {
    if (i) assert.ok(revealTime(card) > revealTime(cards[i - 1]));
    assert.ok(revealTime({...card, finish:6}) > revealTime({...card, finish:1}));
  }
  const winner = {tier:2, finish:1};
  assert.equal(bestReward([{tier:1, finish:6}, cards[2], winner, {...winner}]), winner);
});

test("duplicates award dust once at settlement, even across a pending pack reload", () => {
  const c = fixture();
  c.drawSummons(10,false,true);
  const next = fixture(c.saved);
  assert.equal(next.s.summons.dust,11);
  assert.equal(next.s.pendingPack.rewards.filter(r=>r.dust).length,11);
  next.drawSummons(1);
  next.modal = "forge";
  next.craftStar(0,1);
  assert.equal(next.s.summons.dust,11);
});

test("Star Forge recruits at base rarity, respects guarantees and rejects stale purchases", () => {
  const c = fixture(), s = c.s;
  c.render = c.playVoice = c.uiCue = () => {};
  c.unlockFighter = id => { s.lv[id]=1; s.variants[id]=c.units[id].stars-3; };
  c.modal = "forge";
  s.energy = Array(12).fill(1);
  s.lv[6] = 0;
  s.ultraCopies = Array(12).fill(0);
  s.summons = {epic:35, ultra:70, history:[], dust:59};
  c.craftStar(6,0);
  assert.equal(s.lv[6],0);
  s.summons.dust = 66;
  c.craftStar(6,0);
  c.craftStar(6,0);
  assert.equal(s.lv[6],1);
  assert.equal(s.variants[6],2);
  assert.equal(s.ultraCopies[6],1);
  assert.equal(s.summons.dust,6);
  c.craftStar(6,6);
  assert.equal(s.summons.dust,6);
  c.craftStar(6,1);
  assert.equal(s.finishes[6],1);
  assert.deepEqual(s.summons,{epic:35,ultra:70,history:[],dust:0,target:6});
  const restored = fixture(c.saved);
  assert.match(restored.forgeLink(),/Zahra · Silverlined/);
  assert.equal(restored.s.finishes[6],1);
});

function partialRoster(missing) {
  const c = fixture();
  c.s.variants = c.units.map(hero => hero.stars - 3);
  for (const id of missing) {
    c.s.lv[id] = 0;
    c.s.variants[id] = null;
  }
  c.unlockFighter = id => { c.s.lv[id] = 1; };
  return c;
}

test("one spare copy per paid ten recruits within the rolled tier, settled once", () => {
  const c = partialRoster([4, 7, 11]);
  c.drawSummons(10, false, true);
  const restored = fixture(c.saved);
  const {pendingPack, summons, gems, shards} = restored.s;
  assert.equal(gems, 98400);
  assert.equal(pendingPack.rewards.length, 11);
  assert.deepEqual(pendingPack.rewards.filter(r => r.protectedRecruit).map(r => r.id), [4]);
  assert.equal(pendingPack.rewards[0].tier, 0);
  assert.equal(pendingPack.rewards[0].fresh, true);
  assert.equal(pendingPack.rewards[0].dust, undefined);
  assert.equal(summons.dust, 10);
  assert.equal(shards, 10);
  assert.equal(summons.history.at(-1).protectedRecruit, true);
  assert.equal(restored.drawSummons(10).length, 0);
  assert.equal(JSON.stringify(restored.s), c.saved);
});

test("a 50 pack has five independent blocks and no protection on bonus cards", () => {
  const c = partialRoster([0, 1, 3, 4, 5, 7, 9]);
  vm.runInContext("rollCard=()=>({id:2,tier:1})", c);
  const cards = [...c.drawSummons(50)];
  assert.ok(cards[0].upgraded);
  assert.deepEqual(cards.flatMap((r,i) => r.protectedRecruit ? [i] : []), [1,10,20,30,40]);
  assert.deepEqual(cards.filter(r => r.protectedRecruit).map(r => r.id), [0,1,3,4,5]);
  assert.ok(cards.slice(50).every(r => r.bonus && r.dust));
});

test("protection preserves awakening copies and waits for an eligible tier", () => {
  const c = partialRoster([6,8]);
  c.s.variants[0] = 2;
  c.s.ultraCopies = Array(12).fill(0);
  c.s.ultraCopies[0] = 3;
  vm.runInContext("let n=0; rollCard=()=> ++n<3 ? {id:2,tier:0} : {id:0,tier:2}", c);
  const cards = c.drawSummons(10);
  assert.equal(cards[0].id, 2);
  assert.equal(cards[2].id, 0);
  assert.equal(cards[3].awakened, true);
  assert.equal(cards[4].id, 6);
  assert.equal(cards[4].tier, 2);
  assert.equal(c.s.ultraCopies[0], 5);
  assert.equal(c.s.ultraCopies[6], 1);
  assert.equal(c.s.lv[8], 0);
});

test("small packs, free draws and bonus cards cannot consume protection", () => {
  for (const count of [1,3,5]) {
    const c = partialRoster([4]);
    assert.ok(c.drawSummons(count).every(r => !r.protectedRecruit));
    assert.equal(c.s.lv[4], 0);
    assert.ok(c.drawSummons(1,true).every(r => !r.protectedRecruit));
  }
  const c = partialRoster([1]);
  const cards = c.drawSummons(10);
  assert.equal(cards.at(-1).tier,1);
  assert.equal(c.s.lv[1],0);
});

test("Star trail counts free and bonus cards once across pack boundaries and reloads", () => {
  let c = fixture();
  c.drawSummons(1,true);
  assert.equal(c.s.summons.trail,1);
  const dust = c.s.summons.dust;
  c.drawSummons(10,false,true);
  c = fixture(c.saved);
  const book = c.s.summons;
  assert.equal(book.trail,0);
  assert.equal(book.dust,dust+11+2);
  assert.equal(c.s.pendingPack.rewards[10].trailDust,2);
  assert.match(c.packSummary(c.s.pendingPack.rewards),/Star trail · \+2/);
  assert.equal(c.drawSummons(50).length,0);
  assert.equal(book.dust,dust+13);
  delete c.s.pendingPack;
  const rewards = c.drawSummons(50);
  assert.equal(book.trail,7);
  assert.equal(rewards.filter(r=>r.trailDust).length,4);
  assert.equal(book.dust,dust+13+55+8);
});
