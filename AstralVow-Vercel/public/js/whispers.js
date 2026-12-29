// Main and Partner identify the cast. The player chooses the perspective.
function parseWhispers(source) {
  const scripts = new Map();
  const lookup = (name) => {
    const key = name
      .trim()
      .toLowerCase()
      .replace(/^slyvie$/, "sylvie");
    return heroes.findIndex((h) => h.name.toLowerCase() === key);
  };
  let block;
  function register() {
    if (!block) return;
    const { main, partner, scenes, cast, error, start } = block;
    const pair = main == null ? [...cast] : [main, partner ?? [...cast].find((i) => i !== main)];
    const problem =
      error ||
      (cast.size !== 2 ||
      !pair.every((i) => cast.has(i)) ||
      new Set(pair).size !== 2 ||
      (partner != null && !cast.has(partner))
        ? "Check the two character names"
        : scenes.some((scene) => !scene.lines.length)
          ? "Empty scene"
          : null);
    if (problem) {
      console.warn("Whispers line " + start + " · " + problem);
      return;
    }
    const key = pairKey(...pair);
    if (!scripts.has(key)) scripts.set(key, { key, main, pair, scenes });
  }
  const lines = source
    .replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\n]/g, ""))
    .replace(/\\+[ \t]*$/gm, "")
    .replace(/^([ \t]*Main:[ \t]*\w+)[ \t]+(Partner:)/gim, "$1\n$2")
    .split(/\r?\n/);
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line === "---") return;
    const label = line.replace(/^#{1,6}\s+/, "").replace(/^\*\*(.+?)\*\*/, "$1");
    const header = label.match(/^Scene\s+(\d+)(?:\s*[—–:-]\s*(.*))?$/i);
    const speech = label.match(/^([^:]+):\s*(.+)$/);
    const role = speech?.[1].trim().toLowerCase();
    const metadata = role === "main" || role === "partner";
    if (!block || (block.scenes.length && (metadata || +header?.[1] === 1))) {
      register();
      block = { start: index + 1, scenes: [], cast: new Set() };
    }
    const { scenes, cast } = block;
    if (header) {
      if (+header[1] !== scenes.length + 1 || scenes.length === 5)
        block.error = "Expected scenes 1 through 5 in order";
      scenes.push({ title: header[2] || "Scene " + header[1], lines: [] });
    } else if (metadata) {
      block[role] = lookup(speech[2]);
    } else if (speech && scenes.length) {
      const id = lookup(speech[1]);
      if (id < 0) block.error = "Unknown speaker on line " + (index + 1);
      cast.add(id);
      scenes.at(-1).lines.push({ id, text: speech[2] });
    } else block.error = "Check line " + (index + 1);
  });
  register();
  return scripts;
}
function whisperMarkup(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
}
let whisperBook;
async function openWhispers() {
  if (!whisperBook) {
    panel("Whispers", "<small>Loading…</small>", "whispers", openWhispers);
    try {
      const response = await fetch("whispers.md", { cache: "no-cache" });
      if (!response.ok) throw Error();
      whisperBook = parseWhispers(await response.text());
    } catch {
      if (modal === "whispers")
        panel("Whispers", btn("Try again", "openWhispers()"), "whispers", openWhispers);
      return;
    }
    if (modal !== "whispers") return;
  }
  const choices = ids.map((id) => {
    const count = whisperPartners(id).filter((other) => whisperBook.has(pairKey(id, other))).length;
    return whisperCard(
      id,
      `chooseWhisperPartner(${id})`,
      count ? count + (count === 1 ? " chat" : " chats") : "",
    );
  });
  whisperPicker("Who will you play as?", choices, "whispers", openWhispers);
}
function whisperPartners(as) {
  return ids.filter((id) => id !== as);
}
function whisperCard(id, action, label) {
  return `<button onclick="${action}">${face(id)}<b>${heroes[id].name}</b><small>${label}</small></button>`;
}
function whisperPicker(title, choices, key, open) {
  panel(
    "Whispers",
    `<div class="whisperHead">${icon("messages-square")}<h3>${title}</h3></div><div class="whisperCast">${choices.join("")}</div>`,
    key,
    open,
  );
}
function chooseWhisperPartner(as) {
  const choices = whisperPartners(as).map((id) => {
    const story = whisperBook.get(pairKey(as, id));
    const offset = story && whisperOffset(story, as);
    const label = !story
      ? "Soon"
      : offset === story.scenes.length
        ? "Replay"
        : offset
          ? "Resume"
          : "Chat";
    return whisperCard(id, `startWhisper(${as},${id})`, label);
  });
  whisperPicker(`Who will ${heroes[as].name} talk to?`, choices, "whisperPartners", () =>
    chooseWhisperPartner(as),
  );
}
// Keep the two perspectives independent and read existing single-perspective saves.
function whisperOffset(story, as) {
  const old = s.whispers?.[story.key];
  return old?.positions?.[as] ?? (old?.as === as ? old.scene : 0);
}
function whisperParts(text) {
  const cue = text.match(/^\*([^*]+)\*\s*/);
  const speech = cue ? text.slice(cue[0].length) : text;
  return { cue, speech };
}
function whisperBubble({ id, text }, as) {
  const { cue, speech } = whisperParts(text);
  return `<article class="whisperLine ${id === as ? "outgoing" : ""}" style="--ink:${heroes[id].color}">${face(id)}<div><b>${heroes[id].name}${id === as ? " · You" : ""}</b>${cue ? `<em class="whisperCue">${whisperMarkup(cue[1])}</em>` : ""}${speech ? `<p>${whisperMarkup(speech)}</p>` : ""}</div></article>`;
}
let whisperTimer;
function stopWhisper() {
  clearTimeout(whisperTimer);
}
function startWhisper(as, partner, restart = false) {
  const story = whisperBook.get(pairKey(as, partner));
  if (!story) return toast("No conversation yet for this pair");
  const { key, scenes } = story;
  const offset = whisperOffset(story, as);
  let scene = restart || offset >= scenes.length ? 0 : offset,
    line = 0;
  const history = scenes
    .slice(0, scene)
    .flatMap((section) => section.lines)
    .map((item) => whisperBubble(item, as))
    .join("");
  panel(
    "Whispers",
    `<div class="whisperThread">
 <div class="whisperPair">${face(partner)} <b>${heroes[partner].name}</b><small>You · ${heroes[as].name}</small>${face(as)}</div>
 <div id="whisperLog" role="log" aria-live="polite">${history}</div>
 <div><div id="whisperDraft" aria-hidden="true" hidden></div><div class="whisperTools"><small id="whisperStatus" role="status"></small><button id="whisperPause">Pause</button><button onclick="startWhisper(${as},${partner},true)">Replay</button></div></div></div>`,
    "whisperScene",
  );
  const log = $("whisperLog"),
    draft = $("whisperDraft"),
    status = $("whisperStatus"),
    pause = $("whisperPause");
  log.scrollTop = log.scrollHeight;
  const remember = () => {
    s.whispers ??= {};
    const record = (s.whispers[key] ??= {});
    record.positions ??= {};
    record.positions[as] = scene;
    save();
  };
  remember();
  let words = [],
    written = 0,
    resting = false;
  let paused = false,
    remaining = 0,
    due = 0;
  function schedule(delay) {
    remaining = delay;
    due = performance.now() + delay;
    whisperTimer = setTimeout(deliver, delay);
  }
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? "Resume" : "Pause";
    if (paused) {
      stopWhisper();
      remaining = Math.max(0, due - performance.now());
      status.textContent = "Paused";
    } else {
      typing();
      schedule(remaining);
    }
  };
  function typing() {
    const id = scenes[scene].lines[line].id;
    status.textContent = resting ? "" : id === as ? "You’re typing…" : heroes[id].name + " is typing…";
  }
  function deliver() {
    if (!log.isConnected || paused) return;
    if (document.hidden) return schedule(500);
    const item = scenes[scene].lines[line];
    if (resting) {
      resting = false;
      typing();
    }
    if (item.id === as && s.motion) {
      if (!written)
        words =
          whisperParts(item.text)
            .speech.replace(/\*([^*]+)\*/g, "$1")
            .match(/\S+\s*/g) || [];
      if (written < words.length) {
        const word = words[written++];
        draft.hidden = false;
        draft.append(word);
        draft.scrollTop = draft.scrollHeight;
        return schedule(written === words.length ? 350 : Math.min(220, 85 + word.length * 10));
      }
    }
    draft.hidden = true;
    draft.replaceChildren();
    written = 0;
    line++;
    // A muted send tick and a slightly higher incoming notification.
    if (item.id === as) tone(480, 0.11, "sine", 0.023, 650);
    else {
      tone(710, 0.14, "sine", 0.032, 760);
      tone(940, 0.18, "sine", 0.021, 975, 0.055);
    }
    const follow = log.scrollHeight - log.scrollTop - log.clientHeight < 52;
    log.insertAdjacentHTML("beforeend", whisperBubble(item, as));
    const bubble = log.lastElementChild;
    if (s.motion)
      bubble.animate(
        [
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 230, easing: "ease-out" },
      );
    if (follow) log.scrollTop = log.scrollHeight;
    if (line === scenes[scene].lines.length) {
      scene++;
      line = 0;
      remember();
      status.textContent = "";
      if (scene === scenes.length) {
        pause.hidden = true;
        status.textContent = "Caught up";
        return;
      }
      resting = true;
      schedule(5000);
    } else {
      typing();
      schedule(Math.min(5400, 1400 + item.text.length * 35));
    }
  }
  typing();
  schedule(550);
}
