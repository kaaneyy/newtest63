// Only live fights own audio nodes. Decoding can finish after a forfeit or pause,
// so the loader only populates the cache. The next visible frame starts playback.
const crowdClips = new Map();
let audienceMix = null;

async function loadCrowdClip(name) {
  if (crowdClips.has(name)) return;
  crowdClips.set(name, null);
  try {
    const response = await fetch("assets/audio/crowd/" + name + ".mp3");
    if (!response.ok) throw new Error("Missing crowd recording");
    crowdClips.set(name, await ac.decodeAudioData(await response.arrayBuffer()));
  } catch {
    crowdClips.delete(name); // Retry on the next fight, never on every frame.
  }
}

function crowdSource(mix, buffer, rate, pan) {
  const src = ac.createBufferSource(), level = ac.createGain();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  src.connect(level);
  if (pan && ac.createStereoPanner) {
    const seat = ac.createStereoPanner();
    seat.pan.value = pan;
    level.connect(seat);
    seat.connect(mix.bus);
  } else level.connect(mix.bus);
  mix.sources.add(src);
  src.onended = () => mix.sources.delete(src);
  return {src, gain: level.gain};
}

function stopCrowd() {
  const mix = audienceMix;
  if (!mix) return;
  audienceMix = null;
  const now = ac.currentTime;
  mix.bus.gain.setTargetAtTime(0, now, 0.018);
  for (const src of mix.sources) src.stop(now + 0.1);
}

function updateCrowd(m) {
  if (!m || m.paused || document.hidden || !s.sound || s.fxVolume === 0 ||
      !ac || !output || ac.state !== "running") return stopCrowd();
  const now = ac.currentTime;
  if (audienceMix?.match !== m) {
    stopCrowd();
    const bus = ac.createGain();
    bus.connect(output); // Existing Effects compressor, slider and master mute.
    audienceMix = {match: m, bus, sources: new Set(), energy: 0, last: now,
      next: now, nextAccent: now, nextMajor: now, nextWave: now + 3 + Math.random() * 5};
    for (const name of ["stands", "roar", "gasp", "swell"]) loadCrowdClip(name);
  }
  const mix = audienceMix;
  if (now < mix.next) return;
  mix.next = now + 0.1;
  const bed = crowdClips.get("stands");
  if (!mix.bed && bed) {
    mix.bed = crowdSource(mix, bed, 0.96 + Math.random() * 0.08, 0);
    mix.bed.gain.value = 0;
    mix.bed.src.loop = true;
    mix.bed.src.start(now, Math.random() * bed.duration);
  }
  // Real time keeps the crowd natural at every game speed.
  mix.energy *= Math.exp(-(now - mix.last) / 2.4);
  mix.last = now;
  const quiet = !!currentVoice?.source;
  mix.bus.gain.setTargetAtTime(quiet ? 0.42 : 1, now, quiet ? 0.04 : 0.24);
  if (now >= mix.nextWave && !m.result && !m.powScene) {
    mix.energy = Math.max(mix.energy, 0.25 + Math.random() * 0.3);
    mix.nextWave = now + 4 + Math.random() * 6;
  }
  if (mix.bed) {
    const tension = m.t >= 30 || m.fighters.filter(u => u.hp > 0).length <= 2;
    const duck = m.in3D && m.impactUntil > now;
    const bedLevel = 0.09 + 0.14 * mix.energy + (tension ? 0.05 : 0);
    mix.bed.gain.setTargetAtTime(duck ? bedLevel*.58 : bedLevel, now, duck ? .025 : .25);
  }
  if (m.result && !mix.finished) {
    mix.finished = true;
    crowdReaction(m, {type: m.result});
  }
}

function crowdReaction(m, e) {
  const mix = audienceMix;
  if (!mix || mix.match !== m || m.paused || !s.sound || document.hidden) return;
  const now = ac.currentTime;
  const major = ["pow", "ko", "win", "loss"].includes(e.type);
  const accent = e.type === "order" || e.type === "wand" || e.type === "freeze" ||
    (e.type === "hit" && (e.crit || e.special)) || (["heal", "shield"].includes(e.type) && e.amount > 0);
  if (!major && !accent) return;
  mix.energy = Math.min(1, mix.energy + (major ? 1 : 0.28));
  // Group simultaneous knockouts and multi-hit attacks into one crowd response.
  if (now < (major ? mix.nextMajor : mix.nextAccent)) return;
  const surprise = e.type === "loss" || (e.type === "ko" && !e.to.side);
  // A save or a shield gets the applause tail, without the opening gasp.
  const applause = e.type === "heal" || e.type === "shield";
  const name = surprise || applause ? "gasp" : major ? "roar" : "swell";
  const buffer = crowdClips.get(name) || crowdClips.get("swell");
  if (!buffer) return;
  mix.nextAccent = now + (major ? 3.2 : 2.1 + Math.random() * 1.6);
  if (major) mix.nextMajor = now + 0.55;
  const rate = 0.92 + Math.random() * 0.16;
  // Alternate the opening roar with the later wave of whistles and applause.
  const laterWave = buffer === crowdClips.get("roar") && mix.lastRoarWasOpening;
  let offset = Math.random() * (major ? 0.19 : 0.35);
  if (laterWave) offset += 1.7 + Math.random() * 1.3;
  if (applause && buffer === crowdClips.get("gasp")) offset += 1.25;
  if (buffer === crowdClips.get("roar")) mix.lastRoarWasOpening = !laterWave;
  const duration = Math.min((buffer.duration - offset) / rate, (major ? 2.5 : 1.1) + Math.random() * 1.1);
  const {src, gain} = crowdSource(mix, buffer, rate, Math.random() * 0.7 - 0.35);
  const peak = (major ? 0.48 : 0.26) * (0.85 + Math.random() * 0.3);
  gain.setValueAtTime(0, now);
  gain.linearRampToValueAtTime(peak, now + 0.1);
  gain.setValueAtTime(peak, now + duration * 0.45);
  gain.linearRampToValueAtTime(0, now + duration);
  src.start(now, offset);
  src.stop(now + duration);
}
