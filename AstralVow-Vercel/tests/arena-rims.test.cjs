const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

function fixture() {
  const c = vm.createContext({
    s: { variants: [3], finishes: [3], motion: true },
    document: {
      querySelectorAll: () => [],
      createElement: () => {
        const ctx = { draws: 0, drawImage() { this.draws++; }, fillRect() {} };
        return { getContext: () => ctx };
      },
    },
    setInterval() {},
    day: 86400000,
    now: () => 0,
  });
  for (const name of ["core", "data/characters", "summon", "castle", "battle/board", "battle/hud", "render/characters"])
    vm.runInContext(readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"), c);
  return c;
}

test("live portraits follow each side's displayed tier, even in a mirror matchup", () => {
  const c = fixture();
  const player = { id: 0, rarity: 3, side: false, h: { name: "Lyra" } };
  const rival = { ...player, rarity: 1, side: true };
  const m = { fighters: [player, rival] };
  for (const fighter of m.fighters) {
    const html = c.battleRoster(m, fighter.side) + c.leaderFace(m, 0, fighter.side);
    assert.equal(html.match(new RegExp("arenaPortrait rim" + fighter.rarity, "g")).length, 2);
    assert.doesNotMatch(html, /data-finish|data-shimmer|finishSeal/);
    assert.match(html, fighter.side ? /Lyra, Epic/ : /Lyra, Deadly/);
  }
  assert.match(c.leaderFace(null, 0, false), /data-finish="3"/);
});

test("silhouettes cache by pose, lighting and displayed rarity across teams", () => {
  const c = fixture();
  const colors = ["#ffffff", "#66bdff", "#ffcf60", "#c7adff"];
  let last;
  const ctx = { drawImage(image) { last = image; } };
  for (const [rarity, color] of colors.entries()) {
    const u = { id: 2, rarity, side: false };
    c.drawArenaRim(ctx, u, "wind", 90, [{}]);
    const rim = last;
    assert.equal(rim.getContext().fillStyle, color);
    assert.equal(rim.getContext().globalCompositeOperation, "source-in");
    c.drawArenaRim(ctx, { ...u, side: true }, "wind", 180, [{}]);
    assert.equal(last, rim);
    assert.equal(rim.getContext().draws, 8);
    c.drawArenaRim(ctx, u, "strike", 180, [{}]);
    assert.notEqual(last, rim);
    c.drawArenaRim(ctx, u, "wind", 180, [{}], true);
    assert.notEqual(last, rim);
  }
});
