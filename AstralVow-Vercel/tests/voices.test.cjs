const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const source = ["data/characters", "data/stories", "voices"]
  .map((file) => readFileSync(join(__dirname, "../public/js", file + ".js"), "utf8"))
  .join("\n");

function fixture() {
  const heard = [],
    urls = [];
  const c = vm.createContext({
    setTimeout,
    clearTimeout,
    AbortController,
    master: {},
    document: { hidden: false },
    s: { sound: true },
    fetch: async (url) => {
      urls.push(url);
      if (url.includes("offline")) throw Error("offline");
      return { ok: !url.includes("missing"), arrayBuffer: async () => Buffer.from(url) };
    },
    ac: {
      state: "running",
      decodeAudioData: async (data) => {
        if (data.includes("broken")) throw Error("invalid mp3");
        return data.toString();
      },
      createGain: () => ({ gain: {}, connect() {}, disconnect() {} }),
      createBufferSource: () => ({
        start() {
          heard.push(this.buffer);
          queueMicrotask(this.onended);
        },
        stop() {},
        connect() {},
        disconnect() {},
      }),
    },
  });
  vm.runInContext(source + "\nthis.heroes=heroes;this.journals=journals", c);
  return { c, heard, urls };
}
test("gift recordings play in order and missing, offline and broken clips are skipped", async () => {
  const { c, heard } = fixture();
  await c.playVoice(11, "gift-received", "gift-liked");
  await c.playVoice(1, "offline", "missing", "broken", "gift-disliked");
  assert.deepEqual(
    heard,
    ["calla/gift-received", "calla/gift-liked", "kaia/gift-disliked"].map(
      (path) => "assets/audio/voices/" + path + ".mp3",
    ),
  );
});
test("stale lines cannot play after a new action, and muted voices do not fetch", async () => {
  const { c, heard, urls } = fixture();
  await Promise.all([c.playVoice(1, "visit"), c.playVoice(2, "visit")]);
  assert.deepEqual(heard, ["assets/audio/voices/sylvie/visit.mp3"]);
  c.s.sound = false;
  await c.playVoice(1, "visit");
  c.s.sound = true;
  c.s.voiceVolume = 0;
  await c.playVoice(0, "request");
  assert.equal(urls.length, 2);
});
test("every fighter has a recording sheet with exact story choices and replies", () => {
  const { c } = fixture();
  for (const hero of c.heroes) {
    const sheet = readFileSync(
      join(__dirname, "../public/assets/audio/voices", hero.name.toLowerCase(), "README.md"),
      "utf8",
    );
    for (const line of [c.journals[hero.id].moods[0], c.journals[hero.id].happy])
      assert.ok(sheet.includes(line));
    assert.equal(new Set(sheet.match(/[a-z0-9-]+\.mp3/g)).size, 21);
    assert.ok(sheet.includes("pow.mp3"));
    for (const story of c.journals[hero.id].stories)
      for (const line of story.lines) assert.ok(sheet.includes(line), hero.name + " " + line);
  }
});
test("each captain has her own POW clip path", async () => {
  const { c, heard } = fixture();
  for (const hero of c.heroes) await c.playVoice(hero.id, "pow");
  assert.deepEqual(
    heard,
    Array.from(c.heroes, (h) => "assets/audio/voices/" + h.name.toLowerCase() + "/pow.mp3"),
  );
});
test("enemy POW uses a unique taunt and independent file for every captain", async () => {
  const { c, urls } = fixture();
  const lines = vm.runInContext("enemyPowLines", c);
  assert.equal(new Set(lines).size, c.heroes.length);
  for (const hero of c.heroes) {
    const dir = "assets/audio/voices/" + hero.name.toLowerCase() + "/";
    const folder = join(__dirname, "../public", dir);
    assert.ok(existsSync(join(folder, "enemy-pow.mp3")));
    assert.ok(readFileSync(join(folder, "README.md"), "utf8").includes(lines[hero.id]));
    for (const side of [0, 1]) await c.playCaptainPower({ id: hero.id, side });
    assert.deepEqual(urls.slice(-2), [dir + "pow.mp3", dir + "enemy-pow.mp3"]);
  }
});

test("every fighter has a distinct ElevenLabs voice for all her lines", () => {
  const { c } = fixture();
  const { characters } = require("../public/assets/audio/voices/cast.json");
  const folders = Array.from(c.heroes, (hero) => hero.name.toLowerCase());
  assert.deepEqual(Object.keys(characters).sort(), folders.sort());
  const ids = folders.map((folder) => characters[folder].voice_id);
  for (const id of ids) assert.match(id, /^[A-Za-z0-9]+$/);
  assert.equal(new Set(ids).size, folders.length);
});
test("visit variants play once and unavailable takes fall back to the same fighter", async () => {
  const { c, heard } = fixture();
  const folder = "assets/audio/voices/kaia/";
  const quote = {};
  c.document.querySelector = () => quote;
  vm.runInContext("Math.random=()=>0.4999", c);
  for (const hero of c.heroes) {
    for (const variant of ["sad", "happy"]) {
      assert.ok(
        existsSync(
          join(
            __dirname,
            "../public/assets/audio/voices",
            hero.name.toLowerCase(),
            "visit-" + variant + ".mp3",
          ),
        ),
      );
    }
  }
  for (const [name, clip] of [
    ["Sad", "visit-sad"],
    ["Inspired", "visit-happy"],
    ["Steady", "visit"],
    ["Angry", "visit"],
  ]) {
    quote.textContent = c.journals[1].hello;
    c.mood = () => ({ name });
    await c.playVoice(1, "visit");
    assert.deepEqual(heard.splice(0), [folder + clip + ".mp3"]);
    if (clip !== "visit") {
      assert.equal(
        quote.textContent,
        `“${name === "Sad" ? c.journals[1].moods[0] : c.journals[1].happy}”`,
      );
      vm.runInContext("Math.random=()=>0.5", c);
      quote.textContent = c.journals[1].hello;
      await c.playVoice(1, "visit");
      assert.deepEqual(heard.splice(0), [folder + "visit.mp3"]);
      vm.runInContext("Math.random=()=>0.4999", c);
    }
    assert.equal(quote.textContent, c.journals[1].hello);
  }
  const original = c.fetch;
  for (const mode of ["empty", "broken", "missing"]) {
    c.mood = () => ({ name: "Sad" });
    c.fetch = async (url) =>
      url.endsWith("visit-sad.mp3")
        ? {
            ok: mode !== "missing",
            arrayBuffer: async () => Buffer.from(mode === "empty" ? "" : "broken"),
          }
        : original(url);
    await c.playVoice(1, "visit");
    assert.deepEqual(heard.splice(0), [folder + "visit.mp3"]);
  }
});

test("action captions match every fighter’s recording sheet", () => {
  const { c } = fixture();
  const lines = vm.runInContext("actionLines", c);
  for (const hero of c.heroes) {
    const folder = hero.name.toLowerCase();
    const sheet = readFileSync(
      join(__dirname, "../public/assets/audio/voices", folder, "README.md"),
      "utf8",
    );
    assert.equal(Object.keys(lines[folder]).length, 7);
    for (const [event, text] of Object.entries(lines[folder])) {
      assert.ok(sheet.includes("| `" + event + ".mp3` | " + text + " "), folder + "/" + event);
    }
  }
});

test("captions only accompany playable takes and clear on end or interruption", async () => {
  const { c } = fixture();
  const shown = [],
    active = new Set();
  c.document.createElement = () => ({
    remove() {
      active.delete(this);
    },
  });
  c.document.body = {
    append(el) {
      shown.push(el.textContent);
      active.add(el);
    },
  };
  c.fetch = async () => ({ ok: false });
  await c.playVoice(5, "captain-win");
  assert.deepEqual(shown, []);
  c.fetch = async () => ({ ok: true, arrayBuffer: async () => Buffer.from("win") });
  await c.playVoice(5, "captain-win");
  assert.deepEqual(shown, [
    "Aurelia · “Beautifully done, ladies! Now that is how you defend a kingdom.”",
  ]);
  assert.equal(active.size, 0);
  const receipt = [];
  c.document.getElementById = id => id === "packReceipt" && {append: el => receipt.push(el.textContent)};
  await c.playVoice(5, "summon");
  assert.match(receipt[0], /^Aurelia · /);
  assert.equal(shown.length, 1);
  c.document.body.append = (el) => {
    active.add(el);
    c.stopVoice();
    assert.equal(active.size, 0);
  };
  await c.playVoice(5, "captain-win");
  assert.equal(active.size, 0);
});
