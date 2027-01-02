"use strict";
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");

// Build once at host startup, from public game files only. Neither account
// information nor the online flag becomes part of a cached document.
module.exports = function offlineWorker({demo=false,root=join(__dirname, "../public")}={}) {
  const read = path => readFileSync(join(root, path));
  const template = read("offline-sw.js").toString();
  const shell = read("index.html").toString();
  const files = new Set(["/index.html", "/whispers.md"]);
  for (const [, path] of shell.matchAll(/(?:src|href)="((?:js|css|vendor)\/[\w./-]+\.(?:css|js))"/g)) {
    files.add("/" + path);
  }
  if (demo) files.add("/online-config.js");
  // The live host omits optional large audio, videos
  // and animated GIFs. Room visits can fall back to their still images.
  for (const path of readdirSync(join(root, "assets"), {recursive:true})) {
    const file = path.replaceAll("\\", "/");
    if (demo && /^(audio|characters)\/[\w./-]+\.(mp3|gif)$/.test(file)) files.add("/assets/"+file);
    if (/^(archive|characters|fonts|scenes|ui)\/[\w./-]+\.(webp|jpg|svg|woff2|glb)$/.test(file))
      files.add("/assets/" + file);
  }
  const paths = Array.from(files).sort();
  const hash = createHash("sha256").update(template);
  for (const path of paths) hash.update(path).update(read(path));
  const manifest = { demo, version:hash.digest("hex"), paths };
  return template.replace("/* HOST_MANIFEST */ null", JSON.stringify(manifest));
};
