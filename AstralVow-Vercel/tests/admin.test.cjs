const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const source = readFileSync(join(__dirname, "../public/js/admin.js"), "utf8");

function fixture() {
  const listeners = {};
  const events = { addEventListener(type, fn) { listeners[type] = fn; } };
  const state = {
    document: events, window: events, structuredClone,
    modal: "whisperScene", match: null, inWar: false,
    s: { whispers: { "0-1": { positions: { 0: 3, 1: 1 } } } },
    ids: [], heroes: [], finishes: [], save() {},
    performance: { now: () => state.time }, time: 0,
    panel(title, body, id) { state.modal = id; },
    $: () => ({querySelector: () => ({}), value: 0}), fmt: String,
    cardFront() {}, baseTier() {},
  };
  state.s.variants = [];
  vm.runInNewContext(source, state);
  state.press = (key, repeat = false) => listeners.keydown({key, repeat, target: {}});
  state.tap = pair => listeners.click({
    target: { closest: () => pair && {dataset: {replay: pair}} },
    preventDefault() {}, stopImmediatePropagation() {},
  });
  return state;
}

test("five distinct asterisks open tools, ignoring auto-repeat and restarting after other keys", () => {
  const c = fixture();
  for (let i = 0; i < 4; i++) c.press("*");
  c.press("*", true);
  assert.notEqual(c.modal, "admin");
  c.press("a");
  for (let i = 0; i < 4; i++) c.press("*");
  assert.notEqual(c.modal, "admin");
  c.press("*");
  assert.equal(c.modal, "admin");
});

test("Replay requires the right pair, consecutive taps and strictly under five seconds", () => {
  for (const pair of ["0-1", "1-0"]) {
    const c = fixture();
    for (let i = 0; i < 5; i++) c.tap("0-2");
    for (let i = 0; i < 4; i++) c.tap(pair);
    c.tap(null);
    c.tap(pair);
    c.time = 5000;
    for (let i = 0; i < 4; i++) c.tap(pair);
    assert.notEqual(c.modal, "admin");
    c.s.whispers["0-1"].positions[0] = 0;
    c.time = 9999;
    c.tap(pair);
    assert.equal(c.modal, "admin");
    assert.equal(c.s.whispers["0-1"].positions[0], 3);
  }
});
