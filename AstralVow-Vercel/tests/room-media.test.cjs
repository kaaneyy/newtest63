const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { indexRooms } = require("../scripts/room-media.cjs");

test("every fighter has an upload folder and empty folders need no requests", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "castle-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { characters } = require("../public/assets/audio/voices/cast.json");
  for (const key of Object.keys(characters)) {
    assert.ok(fs.statSync(path.join(__dirname, "../public/assets/characters", key)).isDirectory());
    fs.mkdirSync(path.join(root, key));
  }
  assert.deepEqual(indexRooms(root), {});
  const header = Buffer.from([71, 73, 70, 56, 57, 97, 128, 2, 104, 1]);
  fs.writeFileSync(path.join(root, "kaia/visit.gif"), header);
  fs.writeFileSync(path.join(root, "kaia/visit.mp4"), "");
  assert.deepEqual(indexRooms(root).kaia, {
    layout: "wide",
    sources: ["assets/characters/kaia/visit.gif"],
  });
  const mp4 = Buffer.alloc(92);
  mp4.writeUInt32BE(92);
  mp4.write("tkhd", 4);
  mp4.writeUInt32BE(65536, 48);
  mp4.writeUInt32BE(360 * 65536, 84);
  mp4.writeUInt32BE(640 * 65536, 88);
  fs.writeFileSync(path.join(root, "kaia/visit.mp4"), mp4);
  assert.deepEqual(indexRooms(root).kaia, {
    layout: "portrait",
    sources: ["assets/characters/kaia/visit.mp4", "assets/characters/kaia/visit.gif"],
  });
});
