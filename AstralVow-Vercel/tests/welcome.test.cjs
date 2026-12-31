const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = [
  "core",
  "data/characters",
  "state",
  "voices",
  "castle",
  "league",
  "navigation",
  "vault",
  "summon",
  "welcome",
]
  .map((name) => readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"))
  .join("\n");

function guide() {
  const elements = {};
  const get = (id) => (elements[id] ??= { scrollTop: 0 });
  const store = new Map();
  const game = vm.createContext({
    Date: class extends Date { static now() { return 1700000000000; } },
    document: { querySelectorAll: () => [], getElementById: get, querySelector: get },
    localStorage: { getItem: store.get.bind(store), setItem: store.set.bind(store) },
    setInterval() {},
    chime() {},
  });
  vm.runInContext(source + "\nrender=()=>{};energySaved=loadedAt;this.player=s;", game);
  game.welcome();
  return { game, get, store };
}

test("the guide validates and saves one free coven name, even when revisiting the first step", () => {
  const { game, get, store } = guide();
  const gold = game.player.gold;
  get("covenName").value = "<unusable>";
  game.foundCoven();
  assert.ok(get("nameError").textContent);
  assert.equal(store.size, 0);
  get("covenName").value = "  Night   Bloom ";
  game.foundCoven();
  assert.equal(JSON.parse(store.get("astral-vow-1")).teamName, "Night Bloom");
  assert.match(get("panel").innerHTML, /Formation/);
  game.gameBack();
  assert.match(get("panel").innerHTML, /Night Bloom/);
  assert.doesNotMatch(get("panel").innerHTML, /id="covenName"/);
  get("covenName").value = "Another name";
  game.foundCoven();
  assert.equal(game.player.teamName, "Night Bloom");
  assert.equal(game.player.gold, gold);
});

test("formation practice leaves deployment and the free name untouched", () => {
  const { game, get } = guide();
  const before = JSON.stringify(game.player);
  game.welcome(1);
  assert.match(get(".practicePair").innerHTML, /Kaia.*Lyra/);
  game.tryPositions(true);
  assert.match(get(".practicePair").innerHTML, /Lyra.*Kaia/);
  game.welcome(2);
  assert.match(get("panel").innerHTML, /enterLeague/);
  game.gameBack();
  assert.match(get("panel").innerHTML, /Formation/);
  game.gameBack();
  assert.match(get("panel").innerHTML, /id="covenName"/);
  assert.equal(JSON.stringify(game.player), before);
});

test("the tutorial offers today's draw once and keeps both exits on the receipt", () => {
  const { game, get, store } = guide();
  const s = game.player, gems = s.gems;
  game.welcome(1);
  game.guideSummon();
  assert.equal(game.dailyReady(), true);
  game.welcome(2);
  assert.match(get("panel").innerHTML, /Summon free.*enterLeague.*openMap/s);
  vm.runInContext("Math.random=()=>0", game);
  game.guideSummon();
  assert.equal(game.dailyReady(), false);
  assert.equal(s.gems, gems);
  assert.equal(s.pendingPack, undefined);
  assert.equal(JSON.parse(store.get("astral-vow-1")).summons.history.length, 1);
  assert.equal(s.team.length, 3);
  assert.match(get("panel").innerHTML, /New fighter.*enterLeague.*openMap/s);
  game.guideSummon();
  game.gameBack();
  game.welcome(2);
  assert.equal(s.summons.history.length, 1);
  assert.doesNotMatch(get("panel").innerHTML, /Summon free/);
});

test("tutorial shows every reward from a bonus draw and skips unfinished packs", () => {
  const { game, get } = guide();
  game.player.pendingPack = {};
  game.welcome(2);
  assert.doesNotMatch(get("panel").innerHTML, /Summon free/);
  game.guideSummon();
  assert.equal(game.dailyReady(), true);
  delete game.player.pendingPack;
  game.summonLedger().epic = 39;
  vm.runInContext("Math.random=()=>0.999", game);
  game.welcome(2);
  game.guideSummon();
  assert.equal(game.player.summons.history.length, 2);
  assert.equal((get("panel").innerHTML.match(/class="guideSummon"/g) || []).length, 2);
  assert.match(get("panel").innerHTML, /Bonus · .*enterLeague/s);
});
