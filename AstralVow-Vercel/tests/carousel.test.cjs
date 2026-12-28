const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const source = ["core.js", "data/characters.js", "data/vault.js", "tournament.js", "carousel.js"]
  .map((path) => readFileSync(join(__dirname, "../public/js", path), "utf8"))
  .join("\n");

function fixture(round = 4) {
  const shade = { hidden: true };
  const game = vm.createContext({
    document: {
      querySelectorAll: () => [],
      getElementById: (id) => (id === "shade" ? shade : null),
    },
    s: { lv: [12, ...Array(11).fill(0)], energy: Array(12).fill(5), auto: false },
    war: {
      round,
      drops: [],
      paid: [],
      clubs: Array.from({ length: 8 }, (_, id) => ({
        board: [id],
        leader: id,
        tiers: { [id]: 1 },
        money: 7,
        wins: 1,
      })),
    },
    delay: 0,
    inWar: true,
    match: null,
    chime() {},
    highlightDraft(event) {
      game.lastEvent = event;
    },
    save() {},
    shade,
  });
  vm.runInContext(source + "\npaintWar = toast = () => {};", game);
  return game;
}

test("the two free draws open at round setup and cannot be skipped by starting battle", () => {
  const game = fixture();
  for (let round = 1; round <= 7; round++) {
    game.war.round = round;
    game.newRound();
    if (![4, 7].includes(round)) {
      assert.equal(game.war.carousel, undefined);
      continue;
    }
    const { choices } = game.war.carousel;
    assert.equal(new Set(choices.map((o) => o.id)).size, 5);
    assert.ok(choices.every((o) => o.tier === (game.war.clubs[0].tiers[o.id] || 0) + 1));
    game.startWar();
    assert.equal(game.match, null);
    game.claimCarousel();
  }
});

test("reload preserves pending and claimed picks, including one free reward per rival", () => {
  const game = fixture();
  game.prepareCarousel();
  const { choices } = game.war.carousel;
  game.war.carousel.selected = choices.findIndex((o) => o.id !== 0);
  const { id } = choices[game.war.carousel.selected];
  const pending = JSON.stringify(game.war);
  game.war = JSON.parse(pending);
  game.prepareCarousel();
  assert.equal(JSON.stringify(game.war), pending);
  game.claimCarousel();
  assert.equal(game.s.lv[id], 0);
  assert.equal(game.war.clubs[0].tiers[id], 1);
  assert.deepEqual(game.war.drops, []);
  assert.ok(
    game.war.clubs.every(
      (c) => c.money === 7 && Object.values(c.tiers).reduce((sum, level) => sum + level, 0) === 2,
    ),
  );
  const saved = JSON.stringify(game.s.war);
  game.war = JSON.parse(saved);
  game.prepareCarousel();
  game.claimCarousel();
  assert.equal(JSON.stringify(game.war), saved);
});

test("a duplicate upgrades to Eclipse without touching the shop, energy or lineup", () => {
  const game = fixture(7),
    c = game.war.clubs[0];
  c.shop = [{ id: 0, tier: 4, cost: 5 }];
  c.tiers = { 0: 4, 1: 5, 2: 5, 3: 5, 4: 5 };
  game.prepareCarousel();
  const { choices } = game.war.carousel;
  assert.ok(choices.every((o) => c.tiers[o.id] !== 5));
  game.war.carousel.selected = choices.findIndex((o) => o.id === 0);
  game.claimCarousel();
  assert.equal(c.tiers[0], 5);
  assert.deepEqual(c.board, [0]);
  assert.equal(c.shop[0].cost, 5);
  assert.equal(game.s.energy[0], 5);
  assert.equal(game.s.lv[0], 12);
});

test("Auto counts only visible, unpaused seconds and never spends draft coins", () => {
  const game = fixture();
  game.prepareCarousel();
  game.tickAuto(9);
  game.s.auto = true;
  game.document.hidden = true;
  game.tickAuto(9);
  game.document.hidden = false;
  game.shade.hidden = false;
  game.tickAuto(9);
  game.shade.hidden = true;
  game.tickAuto(3.9);
  assert.ok(game.war.carousel);
  game.tickAuto(0.2);
  assert.equal(game.war.carousel, undefined);
  assert.equal(game.delay, 0);
  assert.equal(game.lastEvent.free, true);
  assert.equal(game.lastEvent.to, game.lastEvent.from + 1);
  assert.equal(game.war.draftLog[0], game.lastEvent);
  assert.equal(game.war.clubs[0].money, 7);
});
test("a free upgrade at the shared round ceiling replaces a stale shop offer", () => {
  const game = fixture(4),
    club = game.war.clubs[0];
  club.tiers[0] = 2;
  club.shop = [{ id: 0, tier: 3, cost: 3 }];
  game.war.hand = club.shop.slice();
  game.prepareCarousel();
  game.war.carousel.selected = game.war.carousel.choices.findIndex((o) => o.id === 0);
  game.claimCarousel();
  assert.equal(club.tiers[0], 3);
  assert.notEqual(club.shop[0].id, 0);
  assert.equal(game.recruitCard(club, { id: 0 }), false);
  for (let i = 0; i < 10; i++) assert.ok(!game.offers(club).some((o) => o?.id === 0));
});

test("Auto carousel ranks rested options without changing manual or rival choices", () => {
  const game = fixture();
  game.s.energy[2] = 0;
  game.s.streak = 5;
  vm.runInContext("Math.random=()=>0;bestBoard=(club,offer)=>({score:offer.id})", game);
  const choices = [2, 3, 4, 5, 6].map((id) => ({ id, tier: 1 }));
  const [player, rival] = game.war.clubs;
  assert.equal(game.carouselBest(player, choices), 4);
  game.s.auto = true;
  assert.equal(game.carouselBest(player, choices), 1);
  assert.equal(game.carouselBest(rival, choices), 4);
});
