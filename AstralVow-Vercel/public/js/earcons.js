// One D-centered musical vocabulary for Moonveil. The light bell partials fade
// before the fundamental so a quick succession of taps doesn't build up hiss.
const noteHz = (note) => 440 * 2 ** ((note - 69) / 12);
const townPhrases = {
  crown: [62, 69, 78],
  swords: [50, 57, 62],
  store: [86, 90, 93],
  target: [62, 74],
  sparkles: [69, 76, 85, 90],
};
let lastUiPress = -1,
  lastReelTick = -1;
function playPhrase(notes, beat = 0.078, length = 0.44, volume = 0.082, offset = 0) {
  notes.forEach((note, i) => {
    const hz = noteHz(note),
      delay = offset + beat * i,
      pan = i % 2 ? 0.2 : -0.2;
    tone(hz, length, "sine", volume, hz, delay, pan);
    tone(hz * 2.011, length * 0.34, "sine", volume * 0.26, hz * 2, delay, -pan);
  });
}
function uiPress(b) {
  if (!s.sound || !ac || b?.disabled || ac.currentTime - lastUiPress < 0.045) return;
  lastUiPress = ac.currentTime;
  if (!b) return tone(610, 0.058, "sine", 0.025, 390);
  if (b.matches(".flipCard,.plates button,#featuredPrint,.skillPreview,#audio,[onclick*='sound()']")) return;
  // A short tactile attack under each melodic response.
  tone(305, 0.075, "triangle", 0.105, 91);
  if (b.matches(".landmark")) {
    const phrases = Object.keys(townPhrases).find((key) => b.querySelector(".lucide-" + key));
    return playPhrase(townPhrases[phrases] || [74, 81], 0.084, 0.5, 0.085);
  }
  if (b.matches(".returnBtn,.arenaBack,#mapBack,[aria-label='Close'],[aria-label='Go back']"))
    return playPhrase([78, 74], 0.052, 0.16, 0.057);
  if (b.matches(".storePrice,.offer,.battle,#dailyPull,.drawButtons button")) return;
  if (b.closest("#nav")) return playPhrase([69, 76], 0.058, 0.28, 0.073);
  if (b.matches(".gold")) return playPhrase([74, 81], 0.047, 0.22, 0.065);
  playPhrase([79], 0, 0.115, 0.055, 0.014);
}
function uiCue(key, value = 0) {
  if (!ac || !s.sound) return;
  switch (key) {
    case "achievement":
      playPhrase([69, 74, 78, 81], 0.095, 0.45, 0.075);
      playPhrase([74, 78, 86], 0.015, 0.85, 0.058, 0.47);
      return;
    case "reel":
      // Gate against the audio clock so early reel frames cannot stack ticks.
      if (ac.currentTime - lastReelTick < 0.033) return;
      lastReelTick = ac.currentTime;
      tone(1380 - value * 460, 0.047, "triangle", 0.059, 320);
      tone(300, 0.064, "sine", 0.05, 105);
      return;
    case "land":
      playPhrase([62, 69, 74], 0.044, 0.29, 0.095);
      return;
    case "fairy": {
      // A soft fifth underneath two crossing trails of detuned glass bells.
      playPhrase([62,69,78], .08, 1.15, .034);
      const scale = [74,78,81,85,88,90,93,97,100];
      scale.slice(0, 3+value*2).forEach((note,i) => {
        const hz = noteHz(note);
        tone(hz, .5, "sine", .038, hz*1.006, i*.049, -.7+i*.17);
        tone(hz*1.5, .29, "sine", .013, hz*1.49, .54-i*.034, .7-i*.17);
      });
      return;
    }
    case "rise":
      tone(147, value * 0.00055, "sine", 0.082, value >= 1200 ? 880 : 440);
      if (value >= 1200) playPhrase([50, 57, 62, 69], value * 0.0001, 0.46, 0.055);
      return;
    case "card":
      // Longer ascending bells mark rarer cards. Deadly closes on a low D.
      playPhrase([[69], [74, 81], [78, 81, 86], [69, 74, 81, 86, 93]][value] || [69],
        0.045 + 0.01 * value, 0.24 + 0.1 * value, 0.068);
      if (value === 3) playPhrase([50], 0, 0.75, 0.065, 0.28);
      return;
    case "finish":
      // One motif per reveal, even when a full pack turns at once.
      switch (value) {
        case 1: // Handetched — quick engraving strokes
          tone(840, 0.09, "triangle", 0.06, 230);
          tone(1230, 0.14, "triangle", 0.05, 480, 0.09);
          break;
        case 2: // Silverlined — two ringing overtones
          playPhrase([88, 93], 0.09, 0.55, 0.065);
          break;
        case 3: // Holographic — crossing glissandos
          tone(440, 0.35, "sine", 0.08, 1760, 0, -0.55);
          tone(1760, 0.32, "sine", 0.055, 660, 0.06, 0.55);
          break;
        case 4: // Golden — bright major arpeggio
          playPhrase([62, 69, 78, 86], 0.067, 0.58, 0.08);
          break;
        case 5: // Dark Magic — falling bass with a minor echo
          tone(220, 0.58, "triangle", 0.12, 55);
          playPhrase([74, 69, 65, 62], 0.078, 0.42, 0.07);
          break;
        case 6: // Godlike — layered bells and octave bloom
          playPhrase([50, 57, 62], 0.035, 0.95, 0.09);
          playPhrase([74, 78, 81, 86, 90, 93], 0.055, 0.82, 0.065, 0.06);
          break;
      }
      return;
    case "reveal":
      playPhrase([50, 57, 62], 0.036, 0.75, 0.103);
      playPhrase(
        value === 5 ? [74, 78, 81, 85, 88, 90, 93] : value === 4 ? [74, 78, 81, 88, 90] : [74, 81, 86],
        0.08,
        0.78,
        0.087,
        0.06,
      );
      if (value === 5) playPhrase([78, 81, 86], 0.038, 1.38, 0.06, 0.67);
      return;
    case "coin":
      playPhrase([86, 93], 0.045, 0.23, 0.091);
      playPhrase(value ? [81, 83, 86] : [90], 0.048, 0.4, 0.062, 0.115);
      return;
    case "draft":
      // The top note rises at every tournament level, including automatic buys.
      playPhrase(
        value === 1 ? [62, 69, 76] : [69, 74, 78, [0, 0, 81, 85, 86, 90][value]],
        0.063,
        0.38,
        0.103,
      );
      if (value === 5) playPhrase([81, 86, 93], 0.062, 0.62, 0.076, 0.29);
      return;
    case "refresh":
      for (let i = 0; i < 4; i++)
        tone(260 + i * 56, 0.116, "triangle", 0.069, 145, i * 0.042, i * 0.26 - 0.39);
      return;
    case "engage":
      playPhrase([50, 57, 62], 0.081, 0.46, 0.092);
      thump(0.72, 0.17);
      return;
    case "podium":
    case "victory":
      playPhrase([50, 57, 62], 0.09, 0.88, 0.12);
      playPhrase([74, 78, 81], 0.085, 0.37, 0.104);
      playPhrase([74, 78, 81, 86], 0.036, 1.14, 0.081, 0.39);
      if (key === "podium") playPhrase([81, 86, 90, 93, 98], 0.108, 0.88, 0.071, 0.78);
      return;
    case "defeat":
      playPhrase([57, 53, 50], 0.21, 0.87, 0.102);
      playPhrase([74, 72, 69, 65, 62], 0.14, 0.68, 0.069);
      return;
    case "leave":
      playPhrase([69, 62], 0.11, 0.42, 0.071);
  }
}

// Music goes to master through its own fader, independent of the effects compressor.
let scoreBus = null,
  scoreMode = "",
  nextBeat = 0,
  phraseIndex = 0;
function soundSliders() {
  return [
    ["fxVolume", "Effects", 100],
    ["musicVolume", "Music", 52],
    ["voiceVolume", "Voices", 85],
  ]
    .map(([key, title, base]) => {
      const level = s[key] ?? base;
      return `<label class="row between item" style="gap:8px">${title}
      <input aria-label="${title} volume" type="range" min="0" max="100" value="${level}"
      style="accent-color:#ffd37c;flex:1;min-width:60px;max-width:60%;height:38px"
      oninput="adjustMix(this,'${key}')" onchange="save()">
      <output style="width:44px;text-align:right">${level}%</output></label>`;
    })
    .join("");
}
function adjustMix(control, key) {
  s[key] = control.valueAsNumber;
  control.nextElementSibling.textContent = s[key] + "%";
  if (key === "fxVolume") {
    setFxVolume();
    uiPress(null);
  } else if (key === "musicVolume") scoreLevel();
}
function scoreLevel() {
  if (scoreBus)
    scoreBus.gain.setTargetAtTime(
      document.hidden ? 0 : (s.musicVolume ?? 52) / 100,
      ac.currentTime,
      0.055,
    );
}
document.addEventListener("visibilitychange", scoreLevel);
function scoreVoice(note, start, length, volume, attack = 0.012, instrument = "sine") {
  const osc = ac.createOscillator(),
    amp = ac.createGain();
  osc.type = instrument;
  osc.frequency.value = noteHz(note);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(volume, start + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(amp);
  amp.connect(scoreBus);
  osc.start(start);
  osc.stop(start + length);
}
// Sixteen bars of alternating melodic questions and answers. In combat, trade
// the upper melody for a low ostinato so callouts remain easy to pick out.
const moonTheme = [
  [50, 54, 57, 61],
  [45, 49, 52, 59],
  [47, 50, 54, 57],
  [43, 47, 50, 57],
  [42, 45, 49, 52],
  [43, 47, 50, 54],
  [45, 50, 52, 57],
  [45, 49, 52, 59],
];
const moonMelody = [
  [78, 0, 81, 0, 0, 0, 76, 74],
  [73, 0, 0, 0, 0, 0, 69, 0],
  [71, 0, 74, 0, 78, 0, 81, 0],
  [83, 0, 0, 0, 81, 0, 0, 0],
  [78, 0, 0, 0, 76, 0, 73, 0],
  [74, 0, 0, 0, 0, 0, 71, 73],
  [74, 0, 76, 0, 81, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];
function scoreTick() {
  if (!ac || !master || ac.state !== "running" || !s.sound || document.hidden || s.musicVolume === 0)
    return;
  const t = ac.currentTime;
  if (!scoreBus) {
    scoreBus = ac.createGain();
    scoreBus.gain.value = 0;
    scoreBus.connect(master);
    scoreLevel();
  }
  const mode = match && !match.paused ? "combat" : inWar ? "draft" : "town";
  if (scoreMode !== mode || nextBeat < t - 0.1) {
    scoreMode = mode;
    nextBeat = t + 0.04;
    phraseIndex = 0;
  }
  if (nextBeat > t + 0.14) return;
  const combat = mode === "combat",
    draft = mode === "draft";
  const step = combat ? 0.264 : draft ? 0.331 : 0.415;
  const bar = Math.floor(phraseIndex / 8) % 8,
    beat = phraseIndex % 8;
  const chord = moonTheme[bar],
    root = chord[0];
  if (!beat) {
    scoreVoice(root - 12, nextBeat, step * 9, 0.109, 0.08);
    scoreVoice(chord[1], nextBeat, step * 8, 0.047, 0.25);
    scoreVoice(chord[2], nextBeat, step * 8, 0.043, 0.31);
  }
  if (combat) {
    scoreVoice(
      [root, root + 12, root + 7, root + 12, chord[2], root + 12, root + 7, root + 12][beat],
      nextBeat,
      step * 1.75,
      beat % 2 ? 0.045 : 0.101,
      0.011,
      "triangle",
    );
    if (beat === 0 || beat === 3 || beat === 6) scoreVoice(root - 12, nextBeat, 0.22, 0.158);
  } else {
    const degree = [0, 2, 1, 3, 0, 2, 1, 2][beat];
    if (draft || beat % 2 === 0 || beat === 3)
      scoreVoice(chord[degree] + 12, nextBeat, step * 3, 0.056, 0.018, "triangle");
    const lead = moonMelody[bar][beat];
    if (!draft && lead && phraseIndex < 64) {
      scoreVoice(lead, nextBeat, step * 4, 0.071, 0.045);
      scoreVoice(lead + 12, nextBeat, 0.58, 0.014);
    }
  }
  nextBeat += step;
  phraseIndex = (phraseIndex + 1) % 128;
}
