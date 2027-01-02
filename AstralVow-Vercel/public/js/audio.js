let bank = null,
  output = null,
  master = null,
  prepared = false,
  fxLevel = null;
function setFxVolume() {
  if (fxLevel)
    fxLevel.gain.setTargetAtTime(
      Math.min(100, Math.max(0, s.fxVolume ?? 100)) / 100,
      ac.currentTime,
      0.015,
    );
}
function initSound() {
  if (!ac || prepared) return;
  prepared = true;
  output = ac.createDynamicsCompressor();
  output.threshold.value = -12;
  output.knee.value = 13;
  output.ratio.value = 5;
  output.attack.value = 0.004;
  output.release.value = 0.135;
  master = ac.createGain();
  master.gain.value = s.sound ? 0.87 : 0;
  fxLevel = ac.createGain();
  fxLevel.gain.value = (s.fxVolume ?? 100) / 100;
  output.connect(fxLevel);
  fxLevel.connect(master);
  buildSoundStage();
  master.connect(ac.destination);
  fetch("assets/audio/effects.mp3")
    .then((response) => {
      if (!response.ok) throw new Error("Failed to load audio");
      return response.arrayBuffer();
    })
    .then((bytes) => ac.decodeAudioData(bytes))
    .then((buffer) => {
      bank = buffer;
    })
    .catch((error) => console.warn("Using synthesized effects only", error));
}
const clips = {
  steel: [0.293, 0.55],
  slam: [1.49, 1.04],
  glass: [2.99, 0.9],
  fire: [4.49, 0.86],
  draw: [7.62, 0.85],
  shock: [8.49, 0.68],
  bloom: [9.2, 1.2],
};
function sample(which, volume = 1, speed = 1, delay = 0, pan = 0, maxLen = 2) {
  if (!bank || !s.sound || !ac) return;
  let [offset, len] = clips[which],
    src = ac.createBufferSource(),
    gain = ac.createGain(),
    rate = speed * (0.965 + Math.random() * 0.07),
    t = ac.currentTime + delay;
  len = Math.min(len / rate, maxLen);
  src.buffer = bank;
  src.playbackRate.value = rate;
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.003);
  gain.gain.setValueAtTime(volume, t + len * 0.48);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(gain);
  gain.connect(soundLane(pan));
  src.start(t, offset);
  src.stop(t + len);
}
function tone(hz = 550, len = 0.12, type = "sine", vol = 0.07, end = hz, delay = 0, pan = 0) {
  if (!s.sound || !ac) return;
  let o = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g);
  g.connect(soundLane(pan));
  o.start(t);
  o.stop(t + len);
}
function chime(notes) {
  notes.forEach((n, i) => tone(n, 0.5, "triangle", 0.14, n, i * 0.085));
}
function sound() {
  s.sound = !s.sound;
  if (!s.sound) stopVoice();
  if (master) master.gain.setTargetAtTime(s.sound ? 0.87 : 0, ac.currentTime, 0.008);
  save();
  if (s.sound) chime([550, 830]);
  toast(s.sound ? "Sound on" : "Sound off");
}
// One reusable stereo stage rather than a new panner per spark. Two quiet,
// filtered reflections give impacts depth without a long tail over the next hit.
const soundLanes = new Map();
let arenaWalls;
function soundLane(pan) {
  if (!pan || !ac.createStereoPanner) return output || ac.destination;
  const key = Math.round(Math.max(-1, Math.min(1, pan)) * 10);
  if (!soundLanes.has(key)) {
    const node = ac.createStereoPanner();
    node.pan.value = key / 10;
    node.connect(output);
    node.connect(arenaWalls);
    soundLanes.set(key, node);
  }
  return soundLanes.get(key);
}
function buildSoundStage() {
  soundLanes.clear();
  const walls = ac.createBiquadFilter();
  arenaWalls = walls;
  walls.type = "lowpass";
  walls.frequency.value = 2400;
  for (const [seconds, level, pan] of [
    [0.046, 0.112, -0.73],
    [0.094, 0.073, 0.73],
  ]) {
    const tap = ac.createDelay(0.1),
      gain = ac.createGain();
    tap.delayTime.value = seconds;
    gain.gain.value = level;
    walls.connect(tap);
    tap.connect(gain);
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      gain.connect(p);
      p.connect(output);
    } else gain.connect(output);
  }
}
function thump(force = 1, lag = 0, pan = 0) {
  // Upper transient remains audible on small speakers without the sub.
  tone(164 + 20 * force, 0.15 + 0.09 * force, "sine", 0.17 * force, 50, lag, pan);
  tone(440, 0.066, "triangle", 0.105 * force, 88, lag, pan);
}
let noiseBuf;
function air(start, end, len, level, pan = 0, lag = 0, peak = 0.23) {
  if (!ac || !s.sound) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, Math.ceil(0.85 * ac.sampleRate), ac.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    amp = ac.createGain(),
    t = ac.currentTime + lag;
  src.buffer = noiseBuf;
  filter.type = "bandpass";
  filter.Q.value = 1.45;
  filter.frequency.setValueAtTime(start, t);
  filter.frequency.exponentialRampToValueAtTime(end, t + len);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.linearRampToValueAtTime(level, t + len * peak);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(soundLane(pan));
  src.start(t, Math.random() * 0.12, len);
}
function swipe(melee, boost, pan = 0) {
  air(melee ? 3800 : 470, melee ? 310 : 2600, 0.29, boost ? 0.185 : 0.095, pan, 0, 0.43);
}
function cardSound(j, parry = false, rival = false) {
  if (!s.sound || !ac) return;
  // Rivals cast a shorter, distant echo of the same material.
  const k = rival ? 0.38 : 1,
    p = rival ? 0.52 : -0.4;
  switch (j) {
    case 0:
      air(600, 3200, 0.48, 0.24 * k, p, 0, 0.36);
      air(2800, 350, 0.58, 0.23 * k, -p, 0.12, 0.47);
      sample("steel", 0.38 * k, 1.75, 0.1, -p, 0.28);
      tone(246, 0.3, "sine", 0.068 * k, 740, 0.02, p);
      break;
    case 1:
      sample("glass", 0.76 * k, 0.86, 0, p);
      sample("steel", 0.52 * k, 0.9, 0.012, -p);
      thump((parry ? 1.25 : 0.83) * k, 0, p);
      [294, 443, 882].forEach((n, i) =>
        tone(n, 0.64, "sine", 0.07 * k, n * 0.991, 0.04 * i, i === 1 ? p : -p),
      );
      break;
    case 2:
      sample("bloom", 0.85 * k, 1.16, 0, p);
      air(400, 1600, 0.61, 0.095 * k, -p, 0.01, 0.52);
      [392, 587, 740, 880].forEach((n, i) =>
        tone(n, 0.51, "sine", 0.085 * k, n * 1.002, i * 0.077, i % 2 ? p : -p),
      );
      break;
    case 3:
      sample("shock", 0.72 * k, 1.46, 0, p);
      thump(0.65 * k, 0.045, p);
      for (const [i, t] of [0, 0.056, 0.159, 0.2].entries()) {
        tone(1800 + i * 170, 0.085, "triangle", 0.065 * k, 385, t, i % 2 ? p : -p);
        air(6500, 1800, 0.109, 0.205 * k, i % 2 ? p : -p, t, 0.04);
      }
      break;
  }
}

// Material, playback ratio, tuned body, melodic interval, attack character.
// A fighter's charge, hit and POW share a timbre, with the hit pitched down.
const attackVoices = [
  ["shock", 1.45, 523, 1.5, "star"],
  ["steel", 1.12, 294, 1.5, "ember"],
  ["bloom", 1.74, 659, 1.25, "leaf"],
  ["steel", 0.74, 220, 0.5, "reap"],
  ["glass", 1.51, 988, 1.5, "ice"],
  ["slam", 1.22, 196, 2, "bronze"],
  ["fire", 1.15, 330, 2, "sun"],
  ["bloom", 1.24, 784, 1.25, "song"],
  ["steel", 1.68, 392, 0.75, "fang"],
  ["shock", 1.6, 440, 1.5, "storm"],
  ["slam", 0.74, 147, 0.5, "stone"],
  ["bloom", 0.85, 494, 1.5, "tide"],
];
function voiceOf(id) {
  return attackVoices[id] || ["shock", 0.95, 262, 2, "arcane"];
}
function actorPan(u) {
  return u ? Math.max(-0.78, Math.min(0.78, ((u.x ?? 50) - 50) * 0.014 + (u.side ? 0.12 : -0.12))) : 0;
}
function windSound(a) {
  const [clip, rate, hz, step, material] = voiceOf(a.f.id),
    pan = actorPan(a.f),
    g = a.heavy ? 1 : 0.62;
  if (a.melee) swipe(true, a.heavy, pan);
  if (material === "storm") {
    // Bowstring tension and a short metallic release.
    tone(155, 0.26, "triangle", 0.1, 490, 0, pan);
    sample("steel", 0.32, 2.24, 0.21, pan, 0.17);
  } else if (material === "tide" || material === "leaf") {
    air(470, 2000, 0.33, 0.14, pan, 0, 0.57);
    tone(hz * 0.65, 0.24, "sine", 0.066, hz, 0, pan);
  } else if (material === "stone") {
    air(300, 82, 0.31, 0.44, pan);
    tone(73, 0.25, "triangle", 0.12, 120, 0, pan);
  } else {
    tone(hz, 0.25, a.support ? "sine" : "triangle", 0.073 * g, hz * step, 0, pan);
  }
  if (a.heavy || a.support) sample(a.support ? "bloom" : clip, 0.39 * g, rate * 1.31, 0.055, pan, 0.31);
}
function hitSound(a, weight, pan) {
  const [clip, rate, hz, step, material] = voiceOf(a?.f.id);
  const heavy = weight >= 1.4;
  const pitch = rate * (heavy ? 0.79 : 1.04);
  // The bloom and glass tails sit well below the drums in the source bank.
  const soft = clip === "glass" || clip === "bloom";
  const level = (heavy ? 0.83 : 0.5) * (soft ? 1.65 : 1);
  sample(clip, level, pitch, 0, pan, heavy ? 0.76 : 0.41);
  thump(weight * (!heavy && soft ? 1.18 : 0.84), 0, pan);
  switch (material) {
    case "ember":
    case "sun":
      air(1750, 180, 0.41, level * 0.42, pan, 0, 0.06);
      sample("fire", level * 0.52, 0.93, 0.045, -pan, 0.46);
      break;
    case "stone":
      // Loose rock fragments land after the main strike.
      for (const [i, t] of [0, 0.049, 0.13].entries())
        air(1750, 300, 0.14, level * (0.61 - 0.16 * i), pan, t, 0.05);
      tone(105, 0.32, "triangle", 0.11, 45, 0.021, pan);
      break;
    case "storm":
      air(6000, 450, 0.24, 0.31, pan, 0, 0.037);
      tone(1180, 0.13, "triangle", 0.09, 127, 0.034, -pan);
      break;
    case "bronze":
    case "ice":
      for (const [i, ratio] of [1, 1.51, 2.09].entries())
        tone(hz * ratio, 0.34, "sine", 0.08 * level, hz * ratio * 0.987, i * 0.013, pan);
      break;
    case "song":
    case "leaf":
    case "tide":
      tone(hz, 0.25, "sine", 0.078, hz * step, 0.02, pan);
      tone(hz * 0.5, 0.24, "sine", 0.055, hz, 0.105, -pan);
      break;
    default:
      tone(hz * 1.5, 0.18, "triangle", 0.082, hz * 0.37, 0.01, pan);
  }
  if (heavy) {
    sample("slam", 0.6, 0.86, 0.02, pan, 0.59);
    tone(95, 0.42, "sine", 0.175, 36, 0.019, pan);
    air(3700, 380, 0.22, 0.23, -pan, 0.01, 0.045);
  }
}

// Limit by real time so simultaneous strikes remain legible at every speed.
function arenaAudio(m, e) {
  crowdReaction(m, e);
  if (!ac || !s.sound) return;
  if (m.in3D && (m.paused || document.hidden || ac.state !== "running" || s.fxVolume === 0)) return;
  const { type, from, to, kind, special, crit, volley } = e;
  const time = ac.currentTime,
    limits = m.soundTimes;
  const ready = (key, seconds) => {
    if (limits[key] > time) return false;
    limits[key] = time + seconds;
    return true;
  };
  const pan = actorPan(to);
  if (type === "order") return cardSound(e.j, false, e.side);
  if (type === "pow" && ready("pow", 0.37)) {
    const [clip, rate, hz, step] = voiceOf(from.id);
    sample(clip, 0.58, rate * 0.79, 0.035, pan);
    air(500, 3700, 0.38, 0.18, pan, 0, 0.29);
    [hz * 0.5, hz, hz * step].forEach((n, i) =>
      tone(n, 0.46, "triangle", 0.099, n * 0.992, 0.06 * i, i === 1 ? -pan : pan),
    );
    limits.wind = time + 0.26;
    limits.hit = time + 0.23;
  } else if (type === "start") {
    if (volley && ready("split", 0.28)) {
      const hz = voiceOf(from.id)[2];
      for (let i = 0; i < volley; i++)
        tone(hz * (1 + i * 0.25), 0.22, "triangle", 0.083, hz * 1.5, 0.05 * i, (i - 1) * 0.5);
    }
    if (ready(special ? "skill" : "wind", special ? 0.23 : 0.17)) {
      if (m.in3D && from.action) chargeFoley(from,special);
      else windSound({
        f: from,
        heavy: special,
        melee: kind === "melee",
        support: kind === "heal" || kind === "shield",
      });
    }
  } else if (type === "hit") {
    if (!e.amount) {
      if (ready("block", 0.25)) {
        sample("steel", 0.43, 1.4, 0, pan, 0.22);
        tone(650, 0.19, "sine", 0.078, 430, 0, pan);
      }
      return;
    }
    const heavy = special || crit;
    if (!ready(heavy ? "crash" : "hit", heavy ? 0.24 : 0.122)) return;
    if (heavy) limits.hit = time + 0.14;
    if (m.in3D) {
      // A short initial crack locates contact ahead of the material tail.
      m.impactUntil = time + (heavy ? .32 : .15);
      air(heavy?3100:1950,310,.095,heavy ? .27 : .16,pan,0,.025);
      if (from && heavy) fairyChime(from,pan,.74,true);
    }
    hitSound(from ? { f: from } : null, heavy ? (crit && special ? 1.88 : 1.56) : 0.69, pan);
  } else if (type === "heal" && e.amount > 0 && ready("heal", 0.39)) {
    const hz = voiceOf(from?.id)[2];
    tone(hz, 0.35, "sine", 0.078, hz, 0, pan);
    tone(hz * 1.5, 0.39, "sine", 0.062, hz * 1.5, 0.089, pan);
  } else if (type === "shield" && ready("shield", 0.48)) {
    sample("glass", 0.49, 0.94, 0, pan, 0.42);
    tone(392, 0.42, "sine", 0.073, 395, 0, pan);
  } else if (type === "freeze" && ready("freeze", 0.51)) {
    air(4200, 760, 0.44, 0.22, pan);
    sample("glass", 0.5, 1.71, 0, pan);
  } else if (type === "ko" && ready("ko", 0.45)) chime(to.side ? [440, 660, 880] : [392, 294, 196]);
}

// Preview the same wind-up and contact used by the arena, without starting a match.
function previewSkill(button, id) {
  if (!s.sound || s.fxVolume === 0) return toast("Turn on Game audio and Effects in Settings");
  if (!ac || !master) return toast("Audio unavailable");
  const from = { id, x: 40 },
    to = { x: 60, side: true };
  const type = medic(id) ? "heal" : [5, 10].includes(id) ? "shield" : "hit";
  const kind = type === "hit" ? (frontline(id) ? "melee" : "bolt") : type;
  const event = { from, to, kind, special: true, amount: 1 };
  const preview = { soundTimes: {} };
  button.disabled = true;
  arenaAudio(preview, { ...event, type: "start" });
  setTimeout(() => {
    if (button.isConnected && !$("shade").hidden) arenaAudio(preview, { ...event, type });
  }, 410);
  setTimeout(() => {
    button.disabled = false;
  }, 1000);
}

// Distant sparring, routed through the game's effects and mute controls.
let yardTimer, yardBus = null;
function stopGroundAudio() {
  clearTimeout(yardTimer);
  if (!yardBus) return;
  const bus = yardBus;
  yardBus = null;
  bus.gain.setTargetAtTime(0, ac.currentTime, 0.012);
  setTimeout(() => bus.disconnect(), 100);
}
function startGroundAudio() {
  stopGroundAudio();
  if (!s.sound || !ac || !output || document.hidden || modal !== "training") return;
  yardBus = ac.createGain();
  yardBus.gain.value = 0.085;
  yardBus.connect(output);
  function spar() {
    if (modal !== "training" || document.hidden || !s.sound) return stopGroundAudio();
    if (!bank) {
      yardTimer = setTimeout(spar, 400);
      return;
    }
    for (const [name, delay] of [["steel", 0], ["slam", 0.42], ["steel", 1.24]]) {
      const src = ac.createBufferSource(), gain = ac.createGain();
      const [offset, duration] = clips[name], start = ac.currentTime + delay;
      src.buffer = bank;
      src.playbackRate.value = 0.72 + Math.random() * 0.26;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(delay ? 0.55 : 0.8, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      src.connect(gain).connect(yardBus);
      src.start(start, offset, duration);
    }
    yardTimer = setTimeout(spar, 5600 + Math.random() * 3400);
  }
  spar();
}
document.addEventListener("visibilitychange", () => {
  if (modal === "training") startGroundAudio();
});

// Extra 3D layers use the shared stereo lanes and Effects compressor. Limit
// by wall time, even when several combat ticks land in one display frame.
function foleyReady(m, key, interval) {
  if (!m.in3D || m.paused || document.hidden || !s.sound || s.fxVolume === 0 ||
      !ac || ac.state !== "running" || m.soundTimes[key] > ac.currentTime) return false;
  m.soundTimes[key] = ac.currentTime + interval;
  return true;
}

function movementFoley(m,d) {
  const {u} = d;
  const landed = d.airborne && !u.jump;
  const launch = !d.airborne && u.jump;
  d.airborne = !!u.jump;
  const step = Math.floor(d.runPhase ?? ((m.visualTime*14 + u.k)/Math.PI));
  const footfall = d.lastFoot !== undefined && d.lastFoot !== step && d.walking && !u.action;
  d.lastFoot = step;
  if (m.result || m.powScene || u.ko != null || u.frozenUntil>m.t) return;
  const pan = actorPan(u);
  if (launch && foleyReady(m,"leap",.16)) {
    air(640,3600,.24,.14,pan,0,.24);
    air(2800,790,.18,.09,pan,.082,.18);
    return;
  }
  if (u.jump || !(landed || footfall) || !foleyReady(m,"feet",.105)) return;
  const armored = u.id===10 || u.id===5;
  const gain = (landed ? 1.75 : armored ? 1.15 : .84) * (currentVoice?.source ? .42 : 1);
  const pitch = (armored ? 135 : 183) * (step%2 ? 1.07 : .96);
  // Heel weight, sole scuff and delayed fabric / armor movement.
  tone(pitch,.092,"sine",.045*gain,64,0,pan);
  air(1450,260,.085,.14*gain,pan,0,.045);
  air(3300,830,.145,.048*gain,pan,.022,.22);
  if (armored || landed) sample(armored?"steel":"slam",.085*gain,armored?1.78:1.26,.018,pan,.125);
}

function fairyChime(u, pan, level, rich) {
  const [, ,hz] = voiceOf(u.id);
  const root = hz * (hz<300 ? 4 : hz<600 ? 2 : 1);
  // Bell body, inharmonic partial and a softer answering overtone.
  tone(root,.32,"sine",.039*level,root*.997,0,pan);
  tone(root*2.71,.115,"sine",.012*level,root*2.7,0,pan);
  if (rich) {
    tone(root*1.5,.41,"sine",.031*level,root*1.493,.056,pan*.65);
    tone(root*2,.29,"sine",.017*level,root*1.997,.116,pan*.32);
  }
}

function chargeFoley(u, special) {
  const pan = actorPan(u), [, ,hz] = voiceOf(u.id);
  const a = u.action;
  const len = Math.min(.55,(a.release-a.start)/s.speed);
  const gain = (special ? 1.2 : .72)*(currentVoice?.source ? .4 : 1);
  air(980,3400,len,.085*gain,pan,0,.66);
  tone(hz*.67,len,"sine",.045*gain,hz,0,pan);
  if (u.id===9) sample("draw",.27*gain,1.3,0,pan,len);
  if (special) fairyChime(u,pan,.7*gain,false);
}

// Called by the actual release, never a timer set during the windup.
// A cancelled attack can't leave a stray bowstring or spell behind.
function releaseFoley(m,u,a) {
  if (!foleyReady(m,"release",.095)) return;
  const pan = actorPan(u), melee = a.kind==="melee";
  const gain = (a.special ? 1 : .68)*(currentVoice?.source ? .4 : 1);
  air(melee?3700:640,melee?270:4400,.165,.18*gain,pan,0,.09);
  if (u.id===9) {
    sample("steel",.27*gain,2.24,0,pan,.13);
    tone(480,.1,"triangle",.054*gain,152,0,pan);
  }
  fairyChime(u,pan,gain,a.special || a.kind==="heal" || a.kind==="shield");
}
