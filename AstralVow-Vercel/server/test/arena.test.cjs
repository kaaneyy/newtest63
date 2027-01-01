"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { teamPower, simulate } = require("../arena.cjs");

const team = (ids, level = 1, mastery = 0) =>
  ids.map(id => ({ id, level, mastery }));

test("ranked combat rejects invalid squads and ignores forged combat attributes", () => {
  const left = team([0, 1, 2]), right = team([3, 4, 5]);
  for (const invalid of [null, [], team([0, 1]), team([0, 1, 1]), team([0, 1, 12]),
    team([0, 1, 2], 0), team([0, 1, 2], 41), team([0, 1, 2], 10, 5.1)]) {
    assert.throws(() => teamPower(invalid), TypeError);
    assert.throws(() => simulate(left, invalid, 42), TypeError);
  }
  assert.throws(() => simulate(left, right), TypeError);
  const forged = left.map(u => ({ ...u, hp: 1e6, atk: 9e6, captain: true, tier: 5 }));
  assert.equal(teamPower(forged), teamPower(left));
  assert.deepEqual(simulate(forged, right, 42), simulate(left, right, 42));
});

test("a ranked replay follows roster order, traits and League scaling", () => {
  const ids = [0, 2, 5]; // Ward x3 and Bloom x2
  const left = team(ids, 12, 1), right = team([9, 10, 11], 12, 1);
  assert.ok(teamPower(left) > teamPower(team(ids, 11, 1)));
  assert.ok(teamPower(left) < teamPower(team(ids, 12, 2)));
  const { frames, durationMs, margin, winner } = simulate(left, right, "abc");
  assert.ok(Number.isInteger(margin) && margin >= 1 && margin <= 300);
  assert.ok(durationMs > 0 && durationMs <= 40000);
  assert.equal(frames[0].t, 0);
  assert.equal(frames.at(-1).t, durationMs / 1000);
  const lyra = frames[0].units[0];
  assert.equal(lyra.hp, Math.round(Math.round(121 * (1 + 12 * 0.065)) * 1.18));
  assert.equal(lyra.shield, Math.round(lyra.hp * 0.14));
  for (const [i, frame] of frames.entries()) {
    if (i) {
      assert.ok(frame.t > frames[i - 1].t);
      assert.ok(frame.t <= frames[i - 1].t + 0.5);
    }
    assert.deepEqual(frame.units.map(u => u.id), [...ids, 9, 10, 11]);
    for (const [j, u] of frame.units.entries()) {
      assert.equal(u.side, j >= 3);
      assert.ok(u.x >= 0 && u.x <= 100 && u.y >= 0 && u.y <= 60);
      assert.ok(u.hp >= 0 && u.hp <= u.max && u.shield >= 0);
    }
  }
  assert.ok(frames.at(-1).units.every(u => Number(u.side) === winner || !u.hp));
});

test("queue order cannot change combat outcomes for distinct teams", () => {
  const a = team([3, 8, 7], 23, 2), b = team([6, 2, 1], 23, 2);
  const forward = simulate(a, b, 124), reverse = simulate(b, a, 124);
  assert.equal(forward.winner, 1 - reverse.winner);
  assert.equal(forward.margin, reverse.margin);
  assert.equal(forward.durationMs, reverse.durationMs);
  for (const [i, frame] of forward.frames.entries()) {
    for (const [j, unit] of frame.units.entries()) {
      const mirror = reverse.frames[i].units[(j + 3) % 6];
      assert.equal(unit.hp, mirror.hp);
      assert.equal(unit.x + mirror.x, 100);
    }
  }
});

test("sustain mirrors time out at 40s without duplicate timestamps or fixed winner", () => {
  const healers = team([2, 7, 11]);
  const battles = [0, 1].map(seed => simulate(healers, healers, seed));
  assert.deepEqual(new Set(battles.map(m => m.winner)), new Set([0, 1]));
  for (const m of battles) {
    assert.equal(m.durationMs, 40000);
    assert.equal(m.frames.length, 81);
    assert.ok(m.frames.every((frame, i) => frame.t === i / 2));
  }
});
