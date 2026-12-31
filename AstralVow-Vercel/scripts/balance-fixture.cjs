// Load the shipped browser scripts into an isolated, seeded save. No rendering or wall clock.
const vm = require("node:vm");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");

const source = [
  "core", "data/characters", "data/stories", "data/vault", "vault", "state",
  "battle/engine", "battle/combat", "castle", "tournament", "league",
  "training-mastery", "training", "summon",
].map(file => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8")).join("\n");

module.exports = function fixture(seed = 12345, saved = null) {
  const noop = () => {};
  // Use a plain global where supported to keep multi-season simulations fast.
  const context = Object.assign(vm.createContext(vm.constants?.DONT_CONTEXTIFY), {
    seed, console, clock: 1700000000000,
    document: {querySelectorAll: () => [], getElementById: () => ({classList: {add: noop, remove: noop}})},
    localStorage: {getItem: () => saved},
    setInterval: noop, clearTimeout: noop, toast: noop, render: noop, chime: noop,
    closePanel: noop, uiCue: noop, autoEnabled: () => false,
  });
  vm.runInContext(`
    Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    Date.now = () => clock;
    ${source}
    save = leagueHub = checkEnergy = toast = () => {};
    this.player = s;
  `, context);
  context.run = code => vm.runInContext(code, context);
  return context;
};
