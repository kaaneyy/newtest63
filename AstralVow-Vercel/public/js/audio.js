let bank = null,
  output = null,
  master = null,
  prepared = false;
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
  output.connect(master);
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
  if (ac.createStereoPanner) {
    let stereo = ac.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo);
    stereo.connect(output);
  } else gain.connect(output);
  src.start(t, offset);
  src.stop(t + len);
}
function thump(force = 1, lag = 0) {
  tone(165 + 20 * force, 0.18 + 0.13 * force, "sine", 0.18 * force, 42, lag);
  tone(440, 0.06, "triangle", 0.12 * force, 85, lag);
}
function cardSound(j, parry = false) {
  if (j === 0) {
    sample("steel", 0.55, 1.68);
    tone(115, 0.19, "sawtooth", 0.045, 480);
    thump(0.77);
  }
  if (j === 1) {
    sample("glass", 0.98, 0.78);
    sample("steel", parry ? 1.15 : 0.52, 0.84);
    tone(510, 0.42, "sine", 0.075, 490);
    tone(764, 0.33, "sine", 0.052, 749);
    thump(parry ? 1.25 : 0.65);
  }
  if (j === 2) {
    sample("bloom", 1.24, 1.24);
    tone(293, 0.41, "sine", 0.127, 440);
    [587, 740, 880, 1174].forEach((hz, n) => tone(hz, 0.38, "sine", 0.049, hz * 1.005, 0.043 * n));
  }
  if (j === 3) {
    sample("draw", 0.95, 2.05, 0, 0, 0.36);
    sample("shock", 0.44, 1.94, 0.09);
    thump(0.54, 0.09);
    [1047, 1568, 2093].forEach((hz, n) => tone(hz, 0.092, "triangle", 0.103, hz * 0.92, 0.054 * n));
  }
}
function windSound(a) {
  let i = a.f.id,
    p = a.f.side ? 0.35 : -0.35;
  if (a.support) {
    sample("bloom", 0.57, i === 5 ? 0.87 : 1.42, 0, p);
    return;
  }
  if (a.melee) {
    swipe(true, a.heavy);
    if (a.heavy) sample("draw", 0.82, 2.45, 0, p, 0.35);
    if (i === 3) tone(365, 0.18, "triangle", 0.09, 115);
    if (i === 8) tone(110, 0.21, "sawtooth", 0.04, 295);
  } else {
    let hz = [435, 0, 640, 0, 1240, 0, 245, 815, 0][i];
    tone(hz, 0.25, "triangle", 0.08, hz * (i === 4 ? 0.35 : 2));
    sample(i === 4 ? "glass" : "draw", 0.45, i === 4 ? 1.65 : 2.45, 0, p, 0.33);
  }
}
function hitSound(a, weight, pan) {
  let h = weight >= 1.4,
    id = a?.f.id ?? -1,
    rate = h ? 0.85 : 1.15,
    g = h ? 0.94 : 0.62;
  switch (id) {
    case 0:
      sample("shock", g, rate * 1.38, 0, pan);
      tone(860, 0.17, "triangle", 0.073, 130);
      break;
    case 1:
      sample("steel", g, rate, 0, pan);
      sample("fire", h ? 0.79 : 0.26, rate, 0.017, pan);
      break;
    case 2:
      sample("bloom", 0.95, 1.75, 0, pan);
      tone(830, 0.2, "sine", 0.085, 290);
      break;
    case 3:
      sample("steel", g, 0.73 * rate, 0, pan);
      tone(300, 0.27, "sawtooth", 0.05, 58);
      break;
    case 4:
      sample("glass", 1.57, rate, 0, pan);
      tone(1760, 0.29, "triangle", 0.054, 1350);
      break;
    case 5:
      sample("slam", g, 1.2 * rate, 0, pan);
      sample("steel", 0.42, 0.82, 0, pan);
      break;
    case 6:
      sample("fire", g, rate * 1.11, 0, pan);
      tone(320, 0.3, "triangle", 0.09, 84);
      break;
    case 7:
      sample("glass", 0.78, 0.87, 0, pan);
      tone(740, 0.21, "sine", 0.085, 1480);
      tone(988, 0.23, "sine", 0.08, 495, 0.04);
      break;
    case 8:
      sample("shock", g, rate, 0, pan);
      sample("steel", 0.42, 1.5, 0.045, pan);
      break;
    default:
      sample("shock", 1.04, 0.94, 0, pan);
  }
  thump(weight * ([2, 4, 7].includes(id) && !h ? 1.45 : 0.85));
  if (h) {
    sample("slam", 0.97, weight > 1.9 ? 0.73 : 0.95, 0.012, pan);
    tone(81, 0.45, "sine", 0.22, 32, 0.016);
    sample("glass", 0.37, 0.67, 0.07, -pan);
  }
}

function tone(hz = 550, len = 0.12, type = "sine", vol = 0.07, end = hz, delay = 0) {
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
  g.connect(output || ac.destination);
  o.start(t);
  o.stop(t + len);
}
function chime(notes) {
  notes.forEach((n, i) => tone(n, 0.5, "triangle", 0.14, n, i * 0.085));
}
function sound() {
  s.sound = !s.sound;
  if (master) master.gain.setTargetAtTime(s.sound ? 0.87 : 0, ac.currentTime, 0.008);
  save();
  if (s.sound) chime([550, 830]);
  toast(s.sound ? "Sound on" : "Sound off");
}
let noiseBuf;
function swipe(melee, boost) {
  if (!ac || !s.sound) return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, Math.floor(0.4 * ac.sampleRate), ac.sampleRate);
    let v = noiseBuf.getChannelData(0);
    for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
  }
  let src = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    g = ac.createGain(),
    t = ac.currentTime;
  src.buffer = noiseBuf;
  b.type = "bandpass";
  b.Q.value = 2;
  b.frequency.setValueAtTime(melee ? 3900 : 480, t);
  b.frequency.exponentialRampToValueAtTime(melee ? 280 : 2600, t + 0.22);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(boost ? 0.24 : 0.12, t + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
  src.connect(b);
  b.connect(g);
  g.connect(output || ac.destination);
  src.start();
}

// Rate limit by real time, so a team-wide impact sounds like one heavy hit.
function arenaAudio(m, e) {
  if (!ac || !s.sound) return;
  const { from, to, special, kind, type, crit } = e;
  const ready = (key, seconds) => {
    if (m.soundTimes[key] > ac.currentTime) return false;
    m.soundTimes[key] = ac.currentTime + seconds;
    return true;
  };
  if (type === "start" && e.volley) chime([392, 587, 988]);
  if (type === "start" && ready(special ? "skill" : "wind", 0.21)) {
    windSound({
      f: from,
      heavy: special,
      melee: kind === "melee",
      support: kind === "heal" || kind === "shield",
    });
  } else if (type === "hit") {
    const heavy = special || crit;
    if (ready(heavy ? "crash" : "hit", heavy ? 0.26 : 0.115))
      hitSound(from ? { f: from } : null, heavy ? 1.55 : 0.65, (to.x / 100 - 0.5) * 0.8);
  } else if (type === "heal" && from && ready("heal", 0.44)) chime([660, 990]);
  else if (type === "ko" && ready("ko", 0.42)) chime(to.side ? [440, 660, 880] : [392, 294, 196]);
}
