"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { runInNewContext } = require("node:vm");
const { join } = require("node:path");
const { readFileSync } = require("node:fs");
const offlineWorker = require("../../scripts/offline-worker.cjs");

function worker(failPath, options) {
  const events = {}, cached = new Map(), deleted = [];
  const origin = "https://game.example";
  runInNewContext(offlineWorker(options), {
    URL, Response,
    self: { location: { origin }, clients: { claim() {} },
      addEventListener: (name, fn) => events[name] = fn },
    caches: {
      open: async () => ({
        put: (path, response) => cached.set(path, response),
        match: path => cached.get(path)?.clone(),
      }),
      keys: async () => ["astral-vow-public-previous", "unrelated-site-data"],
      delete: key => deleted.push(key),
    },
    async fetch(path, options) {
      if (!options) throw Error("Offline");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      return new Response(path, { headers: { "Cache-Control": path === failPath ? "private" : "public" } });
    },
  });
  function run(name) {
    let task;
    events[name]({waitUntil: promise => task = promise});
    return task;
  }
  function request(path, options = {}) {
    let answer;
    events.fetch({request:new Request(new URL(path,origin),options), respondWith:promise=>answer=promise});
    return answer;
  }
  return { cached, deleted, request, run };
}

test("static builds never register the offline worker", () => {
  const register = readFileSync(join(__dirname, "../../public/js/offline.js"), "utf8");
  const registrations = [];
  const navigator = {serviceWorker:{register: async url => registrations.push(url)}};
  runInNewContext(register, {navigator, ASTRAL_ONLINE:false});
  runInNewContext(register, {navigator});
  assert.deepEqual(registrations, []);
  runInNewContext(register, {navigator, ASTRAL_ONLINE:true});
  assert.deepEqual(registrations, ["/offline-sw.js"]);
});

test("offline reload includes story, art and linked-slot configuration but no private data", async () => {
  const { run, request, cached, deleted } = worker();
  await run("install");
  await run("activate");
  assert.deepEqual(deleted, ["astral-vow-public-previous"]);
  for (const asset of ["/index.html","/js/campaign.js","/js/data/stories.js","/whispers.md",
    "/assets/ui/icons.svg","/assets/characters/portraits.webp","/vendor/three.min.js","/css/base.css"]) {
    assert.ok(cached.has(asset),asset);
    assert.equal(await (await request(asset)).text(),asset);
  }
  assert.equal(await (await request("/")).text(),"/index.html");
  assert.match(await (await request("/online-config.js")).text(),/ASTRAL_ONLINE=true/);
  assert.ok(!cached.has("/online-config.js"));
  for (const path of ["/api/story","/api/me","/api/play","/healthz","/js/main.js?session=x",
    "https://other.example/js/main.js"]) {
    assert.equal(request(path),undefined,path);
    assert.ok(!cached.has(path));
  }
  assert.equal(request("/js/main.js", {method:"POST"}),undefined);
  assert.equal(request("/js/main.js", {headers:{authorization:"private"}}),undefined);
});

test("a private response prevents activation and removes the incomplete cache", async () => {
  const { run, deleted } = worker("/js/main.js");
  await assert.rejects(run("install"),/Cannot pre-cache/);
  assert.equal(deleted.length,1);
  assert.match(deleted[0],/^astral-vow-public-[a-f0-9]+$/);
});

test("demo caches its own configuration, opening and local media without intercepting accounts", async () => {
  const { run, request, cached } = worker(null, {demo:true});
  await run("install");
  await run("activate");
  for (const path of ["/online-config.js", "/assets/archive/arrival.webp", "/css/prologue.css"]) {
    assert.equal(await (await request(path)).text(), path);
  }
  for (const extension of [".gif", ".mp3", ".glb"]) {
    assert.ok([...cached.keys()].some(path => path.endsWith(extension)), extension);
  }
  assert.equal(request("/api/me"), undefined);
});
