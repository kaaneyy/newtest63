// Optional voice packs share the game's audio context and master mute.
// Only request clips for an event that has actually occurred.
let currentVoice = null;
function stopVoice() {
  const last = currentVoice;
  currentVoice = null;
  if (!last) return;
  last.caption?.remove();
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
    for (const [index, clip] of clips.entries()) {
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
      const action = lines[index];
      const hero = heroes[id];
      const text = actionLines[hero.name.toLowerCase()]?.[action];
      // POW! already has a dedicated title card.
      if (text && action !== "pow" && document.body) {
        session.caption = document.createElement("div");
        session.caption.className = "voiceSubtitle";
        session.caption.textContent = `${hero.name} · “${text}”`;
        const receipt = action === "summon" && document.getElementById("packReceipt");
        (receipt || document.body).append(session.caption);
      }
      await ended;
      session.caption?.remove();
      session.caption = null;
      source.disconnect();
      gain.disconnect();
      session.source = null;
    }
  } catch {
    // Audio device changes must never interrupt the game.
  } finally {
    session.caption?.remove();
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

// Spoken lines for actions without dialogue in the character journal.
const actionLines = {
  lyra: {
    "captain-win": "Everyone home. That’s my favorite kind of victory.",
    "captain-loss": "I missed the turn. Let me trace it again.",
    summon: "I’m Lyra. Hold still, there’s a star just over your shoulder.",
    "captain-selected": "Follow the blue star. I’ll guide you.",
    "gift-received": "Oh, for me?",
    "level-up": "I can see the faint ones now.",
    pow: "Stars, sing!",
  },
  kaia: {
    "captain-win": "Who wants another round? Come on, I’m barely warm!",
    "captain-loss": "I swung too soon. Next time, let ’em come to me.",
    summon: "Kaia. You can look all you want. Think you can keep up?",
    "captain-selected": "Behind me, unless you’re faster.",
    "gift-received": "Let’s see it.",
    "level-up": "Go on. Try to parry that.",
    pow: "Burn brighter!",
  },
  sylvie: {
    "captain-win": "We did it! Oh, shh. The little one’s asleep.",
    "captain-loss": "Come sit by me. You don’t have to talk.",
    summon: "I’m Sylvie. Is there room for one more? Well… two.",
    "captain-selected": "Stay close. I’ll tend the roots.",
    "gift-received": "Oh, how sweet.",
    "level-up": "A new leaf. Look how tiny it is!",
    pow: "Bloom again!",
  },
  vesper: {
    "captain-win": "Listen to them, darling. Shall we make them beg for an encore?",
    "captain-loss": "Draw the curtain, love. I’d like a moment alone.",
    summon: "Vesper. Come closer, darling. This part’s just for you.",
    "captain-selected": "Watch my lips. On my cue.",
    "gift-received": "For me, darling?",
    "level-up": "Oh, I do love that lower register.",
    pow: "One last dance!",
  },
  yuki: {
    "captain-win": "Did you see her face when the ice gave way?",
    "captain-loss": "Fine. I may have made the floor a little too slippery.",
    summon: "Yuki! Quick, hide this. If anyone asks, you haven’t seen me.",
    "captain-selected": "When I wink, duck.",
    "gift-received": "Is it a trick?",
    "level-up": "I can freeze both boots at once!",
    pow: "Hush. Freeze!",
  },
  zahra: {
    "captain-win": "Right on time. We’ve still got an hour of daylight.",
    "captain-loss": "I measured the distance. I underestimated their reach.",
    summon: "Zahra. Give me a patch of sky and I’ll find our way.",
    "captain-selected": "Eyes on the horizon. I’ll count us in.",
    "gift-received": "What have we here?",
    "level-up": "That brings the far ridge into range.",
    pow: "Break the dawn!",
  },
  mimi: {
    "captain-win": "That win deserves a kiss. Any volunteers?",
    "captain-loss": "Ouch. Hold my hand till the booing stops?",
    summon: "I’m Mimi. Are you always this cute, or is it the stage lights?",
    "captain-selected": "Keep time, gorgeous. I’ll take the lead.",
    "gift-received": "You’re spoiling me!",
    "level-up": "Bet you felt that note in your chest.",
    pow: "Sing with me!",
  },
  rhea: {
    "captain-win": "The reef is ours. Take the afternoon off.",
    "captain-loss": "They had the current. We’ll catch the next one.",
    summon: "Rhea. I guard this coast. You’re safe to swim.",
    "captain-selected": "I’ll take the high ground. Cover the shallows.",
    "gift-received": "Let’s have a look.",
    "level-up": "One wingbeat and I’m over the cliffs.",
    pow: "From above!",
  },
  neris: {
    "captain-win": "First across the line! Who’s telling the harbor?",
    "captain-loss": "That crosswind caught me. Everyone still with us?",
    summon: "Neris, express courier. Sorry about the scorch marks.",
    "captain-selected": "Catch my slipstream. We’re going fast.",
    "gift-received": "A delivery for me?",
    "level-up": "Race me to the lighthouse!",
    pow: "Call the storm!",
  },
  bruna: {
    "captain-win": "Still standing. That’s quality work, ladies.",
    "captain-loss": "Well, we found the weak spot.",
    summon: "Bruna. I brought a hammer. Where’s the trouble?",
    "captain-selected": "Shoulder to shoulder. Mind the gaps.",
    "gift-received": "Heavy, is it?",
    "level-up": "That used to take two hands.",
    pow: "Hold the line!",
  },
  calla: {
    "captain-win": "All accounted for. Now who’s hiding a limp?",
    "captain-loss": "Save the apologies. Let me see that cut.",
    summon: "I’m Calla, the night medic. Sit down before you fall down.",
    "captain-selected": "Keep a path clear for the wounded.",
    "gift-received": "Clean hands, I hope?",
    "level-up": "I can feel every pulse in the room.",
    pow: "Tide, rise!",
  },
  aurelia: {
    "captain-win": "Beautifully done, ladies! Now that is how you defend a kingdom.",
    "captain-loss": "I gave the order. The loss is mine.",
    summon: "Aurelia, captain of the gate. I’m glad it was you who called.",
    "captain-selected": "Shields up. I’ll be beside you.",
    "gift-received": "You remembered.",
    "level-up": "My shield covers us both now.",
    pow: "Light, guard us!",
  },
};
