// Optional voice packs share the game's audio context and master mute.
// Only request clips for an event that has actually occurred.
let currentVoice = null;
function stopVoice() {
  const last = currentVoice;
  currentVoice = null;
  if (!last) return;
  last.controller.abort();
  if (last.source) last.source.stop();
}

async function loadLine(url, signal) {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const bytes = await response.arrayBuffer();
    if (!signal.aborted && bytes.byteLength) return await ac.decodeAudioData(bytes);
  } catch {
    // Missing, aborted, offline and undecodable recordings are all optional.
  }
  return null;
}

async function loadFighterLine(id, line, signal) {
  const folder = "assets/audio/voices/" + heroes[id].name.toLowerCase() + "/";
  if (line === "visit" && typeof mood === "function") {
    const state = mood(id).name;
    const variant = state === "Sad" ? "sad" : state === "Inspired" ? "happy" : null;
    if (variant && Math.random() < 0.5) {
      const clip = await loadLine(folder + "visit-" + variant + ".mp3", signal);
      if (clip)
        return {
          buffer: clip,
          subtitle: variant === "sad" ? journals[id].moods[0] : journals[id].happy,
        };
      if (signal.aborted) return {};
    }
  }
  return { buffer: await loadLine(folder + line + ".mp3", signal) };
}

async function playVoice(id, ...lines) {
  stopVoice();
  if (!s.sound || s.voiceVolume === 0 || !ac || !master || document.hidden || !heroes[id]) return;
  const session = { controller: new AbortController(), source: null };
  currentVoice = session;
  const timeout = setTimeout(() => session.controller.abort(), 4500);
  try {
    // Fetch gift receipt and reaction together, then play them in order.
    const clips = lines.map((line) => loadFighterLine(id, line, session.controller.signal));
    for (const clip of clips) {
      const { buffer, subtitle } = await clip;
      if (currentVoice !== session || document.hidden || !s.sound) return;
      if (!buffer || ac.state !== "running") continue;
      const source = ac.createBufferSource();
      session.source = source;
      const gain = ac.createGain();
      gain.gain.value = (s.voiceVolume ?? 85) / 100;
      source.buffer = buffer;
      source.connect(gain);
      gain.connect(master);
      const ended = new Promise((resolve) => {
        source.onended = resolve;
      });
      source.start();
      // Change text only after the matching take has decoded and started in this room.
      if (subtitle) {
        const quote = document.querySelector(`[data-fighter="${id}"] + .voice`);
        if (quote) quote.textContent = `“${subtitle}”`;
      }
      await ended;
      source.disconnect();
      gain.disconnect();
      session.source = null;
    }
  } catch {
    // Audio device changes must never interrupt the game.
  } finally {
    clearTimeout(timeout);
    if (currentVoice === session) currentVoice = null;
  }
}

// Enemy captains have their own short callouts and never borrow the allied clip.
const enemyPowLines = [
  "Even your stars gave up.",
  "That’s your best? Pathetic.",
  "Back to the dirt, little weeds.",
  "Kneel, little master.",
  "Your coven cracks like ice.",
  "Bow, false master.",
  "You’re barely a shadow.",
  "Your team’s a punchline!",
  "All prey. No fight.",
  "You call that a storm?",
  "Paper shields. Paper team.",
  "Sink with your coven.",
];
function playCaptainPower(u) {
  return playVoice(u.id, u.side ? "enemy-pow" : "pow");
}
