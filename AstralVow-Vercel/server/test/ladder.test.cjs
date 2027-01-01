"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { advance, schedule, findGroup, divisionName } = require("../ladder.cjs");

const player = (id, values = {}) =>
  ({ id, mode: "league", division: 0, lp: 0, power: 1000, joinedAt: 0, ...values });
const cup = Array.from({length: 8}, (_, i) => player(i, { mode: "cup" }));
const team = (level = 1, mastery = 0) => [2, 0, 5].map(id => ({ id, level, mastery }));

test("League prioritizes wait time then the closest combination of power and total LP", () => {
  const longWait = player("A", { lp: 99 });
  const nearby = player("B", { division: 1, lp: 2, joinedAt: 2000 });
  const group = findGroup([
    player("C", { division: 1, lp: 10, joinedAt: 2 }),
    player("D", { division: 1, power: 1090, joinedAt: 2 }),
    nearby, longWait, player("E", { division: 4, lp: 99 }),
  ], 3000);
  assert.deepEqual(group, [longWait, nearby]);
});

test("windows widen only when both players have waited, with separate hard caps", () => {
  const a = player("A");
  const pair = (time, division, lp, power) =>
    findGroup([a, player("B", { division, lp, power, joinedAt: 5000 })], time).length;
  assert.equal(pair(5000, 0, 50, 1100), 2);
  assert.equal(pair(34999, 0, 51, 1000), 0);
  assert.equal(pair(34999, 0, 0, 1101), 0);
  assert.equal(pair(35000, 0, 75, 1150), 2);
  assert.equal(pair(64999, 0, 76, 1000), 0);
  assert.equal(pair(64999, 0, 0, 1151), 0);
  assert.equal(pair(65000, 1, 0, 1200), 2);
  assert.equal(pair(1e9, 1, 1, 1000), 0);
  assert.equal(pair(1e9, 0, 0, 1201), 0);
});

test("bad tickets and the same account twice cannot create a match", () => {
  const a = player(1);
  for (const invalid of [{id:"1"}, {power:0}, {power:NaN}, {division:99}, {lp:-1}, {lp:100},
    {mode:"cup"}, {joinedAt:1}, {id:""}]) {
    assert.deepEqual(findGroup([a, player(2, invalid)], 0), []);
  }
  assert.deepEqual(findGroup([], 0), []);
});

test("Cup requires eight distinct compatible humans, with limits on the full span", () => {
  const seven = cup.slice(0, 7);
  for (const eighth of [cup[0], player(9), {...cup[7],power:1201}, {...cup[7],division:1,lp:1}])
    assert.deepEqual(findGroup([...seven, eighth], 80000), []);
  // All are close to the oldest ticket, but the endpoints are too far apart.
  const wide = cup.map((p,i) => ({...p, power:i===6?900:i===7?1100:1000}));
  assert.deepEqual(findGroup(wide, 600000), []);
  const valid = Object.freeze([...wide, {...cup[6], id:8, power:1020}]);
  const group = findGroup(valid, 0);
  assert.equal(group.length, 8);
  assert.ok(!group.some(p=>p.id===6));
  assert.deepEqual(findGroup([...seven, {...cup[7], lp:70, joinedAt:50000}], 79999), []);
  assert.equal(findGroup([...seven, {...cup[7], lp:70, joinedAt:50000}], 80000).length, 8);
});

test("seven rounds cover 28 unique pairs and split home positions evenly", () => {
  const ids = Object.freeze(cup.map(p=>p.id));
  const rounds = schedule(ids);
  const seen = new Set();
  assert.equal(rounds.length, 7);
  for (const pairs of rounds) {
    assert.equal(pairs.length, 4);
    assert.deepEqual(pairs.flat().sort(), ids);
    for (const pair of pairs) seen.add([...pair].sort().join(","));
  }
  assert.equal(seen.size, 28);
  for (const id of ids) {
    const left = rounds.flat().filter(pair=>pair[0]===id).length;
    assert.ok(left === 3 || left === 4);
  }
  assert.deepEqual(schedule(["a","b"]), [[["a","b"]]]);
  assert.throws(()=>schedule(ids.slice(0,7)));
  assert.throws(()=>schedule([...ids.slice(0,7), "1"]));
});

test("LP carry, loss floor, per-fighter promotion gates and uncapped Astral follow offline rules", () => {
  const unranked = Object.freeze({division:0, lp:68});
  assert.deepEqual(advance(unranked, team(), true),
    {division:1, lp:2, marks:7, shards:2, blocked:false});
  assert.equal(divisionName(1), "Iron IV");
  assert.equal(advance({division:1,lp:5},team(),false).lp, 0);
  assert.equal(advance({division:1,lp:98},team(),true).lp, 30);
  assert.equal(advance({division:1,lp:98},team(),true).shards, 0);
  assert.equal(divisionName(8), "Bronze I");
  const gate = {division:8, lp:95};
  for (const low of [{level:5}, {mastery:0}]) {
    const roster = team(6,1);
    Object.assign(roster[1], low);
    assert.deepEqual(advance(gate,roster,true),
      {division:8, lp:99, marks:4, shards:0, blocked:true});
  }
  assert.deepEqual(advance(gate,team(6,1),true),
    {division:9, lp:25, marks:7, shards:2, blocked:false});
  assert.equal(divisionName(31), "Astral");
  assert.equal(advance({division:31, lp:165}, team(40,5), true).lp, 185);
  assert.throws(()=>advance(gate, team(6,6), true));
  assert.throws(()=>advance(gate, team().slice(1), true));
  assert.throws(()=>advance(gate, team(), "false"));
});
