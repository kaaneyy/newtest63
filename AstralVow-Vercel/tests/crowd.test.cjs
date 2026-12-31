const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const source = readFileSync(join(__dirname, "../public/js/crowd.js"), "utf8");

async function fixture() {
  const played = [];
  const ac = {
    currentTime: 0, state: "running",
    decodeAudioData: async name => ({name, duration: 5}),
    createGain: () => ({
      connect() {},
      gain: {setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime(n) { this.value = n; }},
    }),
    createBufferSource: () => ({
      connect() {}, playbackRate: {},
      start(time, offset) { this.offset = offset; played.push(this); },
      stop(time) { this.stopAt = time; },
    }),
  };
  const c = vm.createContext({
    ac, document: {hidden:false}, s: {sound:true}, output:{}, currentVoice:null,
    fetch: async url => ({ok:true, arrayBuffer:async () => url.split("/").at(-1)}),
  });
  vm.runInContext(source + "\nthis.mix = () => audienceMix", c);
  const m = {fighters:[{hp:1},{hp:1},{hp:1}], t:1};
  c.updateCrowd(m);
  await new Promise(resolve => setImmediate(resolve));
  ac.currentTime = 1;
  c.updateCrowd(m);
  return {c, m, ac, played};
}

test("live events vary the stands, prioritize POW and group simultaneous knockouts", async () => {
  const {c,m,ac,played} = await fixture();
  const react = (type, fields) => c.crowdReaction(m, {type,...fields});
  assert.equal(played[0].loop,true);
  c.crowdReaction({}, {type:"pow"}); // profile preview
  react("hit");
  assert.equal(played.length,1);
  react("hit",{crit:true});
  react("order");
  react("pow");
  ac.currentTime += 1;
  react("ko",{to:{side:false}});
  react("ko",{to:{side:false}});
  ac.currentTime += 1;
  react("ko",{to:{side:true}});
  assert.deepEqual(played.map(s => s.buffer.name),["stands.mp3","swell.mp3","roar.mp3","gasp.mp3","roar.mp3"]);
  assert.ok(played[4].offset > played[2].offset);
  ac.currentTime += 4;
  react("heal",{amount:20});
  assert.ok(played.at(-1).offset >= 1.25);
});

test("voices duck the mix, and pause, mute, hide and exit stop every source", async () => {
  const {c,m,ac,played} = await fixture();
  c.currentVoice = {source:{}};
  ac.currentTime++;
  c.updateCrowd(m);
  assert.ok(c.mix().bus.gain.value < 1);
  c.crowdReaction(m,{type:"pow"});
  for (const [obj,key,value] of [[m,"paused",true],[c.s,"sound",false],[c.s,"fxVolume",0],[c.document,"hidden",true]]) {
    const prior = obj[key];
    obj[key] = value;
    c.updateCrowd(m);
    assert.equal(c.mix(),null);
    assert.ok(played.every(src => src.stopAt <= ac.currentTime + 0.11));
    obj[key] = prior;
    ac.currentTime++;
    c.updateCrowd(m);
    assert.ok(c.mix().bed);
  }
  c.updateCrowd(null);
  assert.equal(c.mix(),null);
});
