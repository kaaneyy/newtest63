"use strict";
// Build an isolated single-player folder. Keep public/ and the online host untouched.
const fs = require("node:fs");
const {join,relative} = require("node:path");
const {indexRooms} = require("./room-media.cjs");
const offlineWorker = require("./offline-worker.cjs");
const root = join(__dirname, "../dist/demo");
const source = join(__dirname, "../public");
const skip = /^(?:(?:css|js)\/(?:admin|online)\.(?:css|js)|assets\/.*\.(?:gitkeep|json|md|mp4))$/;
// QA shortcuts and account controls stay out of the standalone bundle.
fs.cpSync(source, root, {
  recursive:true,
  filter: path => !skip.test(relative(source,path).replaceAll("\\","/")),
});
const html = join(root,"index.html");
fs.writeFileSync(html,fs.readFileSync(html,"utf8").split("\n")
  .filter(line=>!/(?:src|href)="(?:css|js)\/(?:admin|online)\./.test(line)).join("\n"));
const rooms = indexRooms(join(root, "assets/characters"));
// Browsers request byte ranges for movie playback. Use the complete, locally
// cached GIF for each demo room so no range server is needed after installation.
for (const room of Object.values(rooms))
  room.sources = room.sources.filter(path => path.endsWith(".gif"));
fs.writeFileSync(join(root,"js/data/room-media.js"),"const roomMediaIndex = "+JSON.stringify(rooms)+";\n");
fs.writeFileSync(join(root,"online-config.js"),"window.ASTRAL_ONLINE=false;window.ASTRAL_DEMO=true;\n");
fs.writeFileSync(join(root,"offline-sw.js"), offlineWorker({demo:true,root}));
console.log("Serve " + root + " at the root of a localhost or HTTPS origin.");
