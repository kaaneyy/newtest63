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
