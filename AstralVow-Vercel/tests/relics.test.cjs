const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const source = readFileSync(join(__dirname, "../public/js/relics.js"), "utf8");

function fixture(saved) {
  const rolls = [];
  const c = vm.createContext({
    s: saved ? JSON.parse(saved) : { lv: [1, 1, 0] },
    match: null,
    Math: { floor: Math.floor, random: () => rolls.shift() ?? assert.fail("unexpected roll") },
    save() {
      c.saved = JSON.stringify(c.s);
    },
    rolls,
  });
  vm.runInContext(source, c);
  return c;
}

test("completed League and Tournament fights roll at 35% on wins and losses", () => {
  const c = fixture();
  assert.equal(c.relicDrop({ league: true }, false, true), null);
  assert.equal(c.relicDrop({ war: true, sim: true }, true, false), null);
  assert.equal(c.relicDrop({}, true, false), null);
  c.rolls.push(0.35);
  assert.equal(c.relicDrop({ war: true }, false, false), null);
  for (let i = 0; i < 6; i++) {
    c.rolls.push(0.349, (i + 0.5) / 6);
    assert.equal(c.relicDrop(i % 2 ? { league: true } : { war: true }, i < 3, false), i);
    assert.equal(c.relicOwned(i), 1);
  }
});

test("legacy saves gain a bag and equipped stacks persist through reloads", () => {
  let c = fixture();
  assert.equal(c.s.relics, undefined);
  assert.equal(c.relicOwned(0), 0);
  assert.equal(c.relicLevel(0, 0), 0);
  c.s.relics.bag[0] = 7; // Imported collection before any new matches.
  for (const [i, level] of [1, 2, 2, 2, 2, 3].entries()) {
    assert.equal(c.equipRelic(0, 0), true);
    c = fixture(c.saved);
    assert.equal(c.relicLevel(0, 0), level);
    assert.equal(c.relicCount(0, 0), i + 1);
    assert.equal(c.relicOwned(0), 6 - i);
  }
  assert.equal(c.equipRelic(0, 0), false);
  assert.equal(c.equipRelic(1, 0), true);
  assert.equal(c.unequipRelic(0, 0), true);
  c = fixture(c.saved);
  assert.equal(c.unequipRelic(0, 0), false);
  assert.equal(c.relicLevel(0, 0), 0);
  assert.equal(c.relicLevel(1, 0), 1);
  assert.equal(c.relicOwned(0), 6);
});

test("locked fighters, mixed stacks and mid-battle edits cannot consume copies", () => {
  const c = fixture();
  c.rolls.push(0, 0, 0, 0.99);
  c.relicDrop({ war: true }, true, false);
  c.relicDrop({ league: true }, true, false);
  assert.equal(c.equipRelic(2, 0), false);
  assert.equal(c.equipRelic(0, 0), true);
  assert.equal(c.equipRelic(1, 0), false);
  assert.equal(c.equipRelic(0, 5), false);
  assert.equal(c.unequipRelic(0, 5), false);
  c.match = {};
  assert.equal(c.unequipRelic(0, 0), false);
  assert.equal(c.equipRelic(1, 5), false);
  assert.equal(c.relicOwned(5), 1);
  assert.equal(c.relicCount(0, 0), 1);
});

test("tournament equipment stays with its Cup and never enters League", () => {
  const c = fixture();
  c.inWar = true;
  c.war = {};
  c.me = () => ({ tiers: [0, 0, 1] });
  c.rolls.push(0, 0);
  c.relicDrop({ war: true }, false, false);
  assert.equal(c.equipRelic(2, 0), true);
  c.inWar = false;
  assert.equal(c.unequipRelic(2, 0), false);
  assert.equal(c.equipRelic(2, 0), false);
  assert.equal(c.relicOwned(0), 0);
  c.inWar = true;
  assert.equal(c.relicCount(2,0),1);
  c.war = {};
  assert.equal(c.relicCount(2,0),0);
});

test("relic restrictions reject incompatible fighters and refund old saves", () => {
  const c=fixture(JSON.stringify({lv:[1,1],relics:{bag:[0,1,1,0,0,0],equipped:{0:{item:1,count:2}}}}));
  assert.equal(c.relicOwned(1),3);
  assert.equal(c.equipRelic(0,1),false);
  assert.equal(c.equipRelic(1,2),false);
  assert.equal(c.equipRelic(1,1),true);
  assert.equal(c.equipRelic(0,2),true);
  assert.equal(c.relicOwned(1),2);
});
test("the drop shown on the board is paid exactly once", () => {
  const c=fixture(), m={league:true,relicRoll:0};
  assert.equal(c.relicDrop(m,true,false),0);
  assert.equal(c.relicDrop(m,true,false),null);
  assert.equal(c.relicOwned(0),1);
});

test("five completed League games expire both stacks and stock before paying the last drop", () => {
  const c = fixture();
  for (let i = 0; i < 4; i++) c.relicDrop({ league:true, relicRoll:0 },false,false);
  c.equipRelic(1,0);
  c.relicDrop({ league:true },false,true);
  assert.equal(c.relicCount(1,0),1);
  assert.equal(c.relicOwned(0),3);
  const last={ league:true, relicRoll:2 };
  c.relicDrop(last,true,false);
  assert.equal(last.stashExpired,true);
  assert.equal(c.relicCount(1,0),0);
  assert.equal(c.relicOwned(0),0);
  assert.equal(c.relicOwned(2),1);
  assert.equal(c.s.relicGames,0);
});

test("a targeted relic is guaranteed after two misses, with separate Cup progress", () => {
  let c=fixture();
  c.s.relicFocus=4;
  c.rolls.push(.92,.81);
  for(let i=0;i<2;i++) assert.equal(c.relicDrop({league:true},false,false),null);
  c=fixture(JSON.stringify(c.s));
  c.inWar=true;
  c.war={round:1};
  c.rolls.push(.9);
  assert.equal(c.relicDrop({war:true},false,false),null);
  assert.equal(c.war.relicMisses,1);
  c.inWar=false;
  const m={league:true};
  m.relicRoll=c.rollArenaRelic(m,false);
  assert.equal(m.relicRoll,4);
  assert.equal(c.s.relicMisses,2);
  assert.equal(c.relicDrop(m,true,false),4);
  assert.equal(c.s.relicMisses,0);
  assert.equal(c.relicOwned(4),1);
  c.inWar=true;
  c.war.round=7;
  assert.equal(c.relicDrop({war:true},true,false),null);
});

test("all arenas grant seals once, changing captains pays extra, stale claims never spend twice", () => {
  const c=fixture();
  c.s.gems=10;
  const battle=id=>({fighters:[{side:true,id:2},{side:false,id,captain:true}]});
  const duel=battle(1);
  c.awardBattleSeals(duel,false);
  c.awardBattleSeals(duel,false);
  c.awardBattleSeals({...battle(0),sim:true},false);
  c.awardBattleSeals(battle(0),true);
  assert.equal(c.s.battleSeals,1);
  c.awardBattleSeals({...battle(0),league:true},false);
  c.awardBattleSeals({...battle(1),war:true},false);
  assert.equal(c.s.battleSeals,5);
  assert.equal(c.exchangeSeals(1,5),true);
  assert.equal(c.exchangeSeals(1,5),false);
  assert.equal(c.s.gems,34);
  assert.equal(c.s.battleSeals,0);
});
