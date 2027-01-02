"use strict";
// The standalone static build is inert. The opt-in Node host injects the
// exact file list and release identifier from scripts/offline-worker.cjs.
const manifest = /* HOST_MANIFEST */ null;
const prefix = "astral-vow-public-";
const cacheName = manifest && prefix + manifest.version;
const paths = new Set(manifest?.paths);

async function installShell() {
  const cache = await caches.open(cacheName);
  // Limit initial download concurrency. An incomplete release must never
  // take over from the current offline game.
  const pending = [...paths];
  async function download() {
    while (pending.length) {
      const path = pending.pop();
      const response = await fetch(path, {credentials:"omit", cache:"no-cache", redirect:"error"});
      if (response.status !== 200 || /private|no-store/i.test(response.headers.get("cache-control")))
        throw new Error("Cannot pre-cache " + path);
      await cache.put(path, response);
    }
  }
  try {
    await Promise.all(Array.from({length:4}, download));
  } catch (error) {
    pending.length = 0;
    await caches.delete(cacheName);
    throw error;
  }
}

self.addEventListener("install", event => {
  if (manifest) event.waitUntil(installShell());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Do not skipWaiting. Leave older sessions and their assets together
    // until the last tab on the previous release has closed.
    for (const key of await caches.keys())
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    if (manifest) await self.clients.claim();
    else await self.registration.unregister();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (!manifest || request.method !== "GET" || request.headers.has("authorization") ||
      request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search) return;
  if (!manifest.demo && url.pathname === "/online-config.js") {
    // Never store host configuration. Keep linked Story slots addressable
    // when reloading offline, without spoofing login or any server result.
    event.respondWith(fetch(request).catch(() => new Response("window.ASTRAL_ONLINE=true;", {
      headers: {"Content-Type":"text/javascript", "Cache-Control":"no-store"},
    })));
    return;
  }
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!paths.has(path)) return; // API requests always go directly to the network.
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(path, {ignoreVary:true}) || fetch(request)));
});
