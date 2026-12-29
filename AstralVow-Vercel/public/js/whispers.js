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
    if (scripts.has(key)) scripts.get(key).scenes.push(...scenes);
    else scripts.set(key, { key, main, pair, scenes });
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
      if (+header[1] !== scenes.length + 1) block.error = "Expected consecutive scenes starting at 1";
      scenes.push({ title: header[2] || "Scene " + header[1], lines: [] });
    } else if (metadata) {
      block[role] = lookup(speech[2]);
    } else if (speech && scenes.length) {
      const id = lookup(speech[1]);
      if (id < 0) block.error = "Unknown speaker on line " + (index + 1);
      cast.add(id);
      scenes.at(-1).lines.push({ id, text: whisperPunctuation(speech[2]) });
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
let whisperBook,
  whisperRequest = 0;
async function openWhispers() {
  const request = ++whisperRequest;
  panel("Whispers", "<small>Loading…</small>", "whispers", openWhispers);
  try {
    const response = await fetch("whispers.md", { cache: "no-store" });
    if (!response.ok) throw Error();
    const source = await response.text();
    if (request !== whisperRequest || modal !== "whispers") return;
    whisperBook = parseWhispers(source);
  } catch {
    if (request !== whisperRequest || modal !== "whispers") return;
    if (!whisperBook)
      return panel("Whispers", btn("Try again", "openWhispers()"), "whispers", openWhispers);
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
function whisperPicker(title, choices, key, open, color) {
  panel(
    "Whispers",
    `<div class="whisperHead">${icon("messages-square")}<h3>${title}</h3></div><div class="whisperCast">${choices.join("")}</div>`,
    key,
    open,
  );
  globalThis.whisperFire?.(color);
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
  whisperPicker(
    `Who will ${heroes[as].name} talk to?`,
    choices,
    "whisperPartners",
    () => chooseWhisperPartner(as),
    heroes[as].color,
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
// Normalize only the displayed dialogue, after parsing scene headings.
function whisperPunctuation(text) {
  return text
    .replace(/\s*—+\s*/gu, (dash, at) => {
      const before = text[at - 1],
        after = text[at + dash.length];
      if (!before || !after || /[.!?,:;…*]/u.test(before) || /[.!?,:;…*]/u.test(after)) return " ";
      return /\p{Lu}/u.test(after) ? ". " : ", ";
    })
    .trim();
}
const whisperFaces = [";)", ":)", "<3", ";<3"];
// Keep scene history consistent without saving the script itself.
function whisperReply(item, marks, random = Math.random) {
  const { cue, speech } = whisperParts(item.text);
  let index = 0;
  const decorated = speech.replace(/.+?(?:[.!?…]+["'”’)*]*(?=\s|$)|$)/gu, (sentence) => {
    const slot = index++;
    const candidates = [...sentence.matchAll(/[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*/gu)];
    if (marks[slot] === undefined) {
      const face = random() < 0.15 ? Math.floor(random() * whisperFaces.length) : -1;
      const stretch =
        candidates.length && random() < 0.05 ? Math.floor(random() * candidates.length) : -1;
      marks[slot] = { face, wordIndex: stretch };
    }
    // Older saves stored just the emoticon index.
    const mark = marks[slot];
    const face = typeof mark === "number" ? mark : mark.face;
    // Previous saves indexed only words ending in vowels.
    const word =
      mark.stretch >= 0
        ? candidates.filter((candidate) => /[aeiou]$/i.test(candidate[0]))[mark.stretch]
        : candidates[mark.wordIndex];
    if (word) {
      const end = word.index + word[0].length;
      sentence = sentence.slice(0, end) + sentence[end - 1].repeat(2) + sentence.slice(end);
    }
    return face < 0 ? sentence : sentence + " " + whisperFaces[face];
  });
  return { id: item.id, text: (cue?.[0] ?? "") + decorated };
}
const whisperLetters =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
function* whisperKeys(speech, random = Math.random) {
  const plain = speech.replace(/\*([^*]+)\*/g, "$1");
  for (const token of plain.match(
    /[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*|[^\p{L}\p{M}\p{N}]+/gu,
  ) || []) {
    const letters = whisperLetters
      ? Array.from(whisperLetters.segment(token), (part) => part.segment)
      : Array.from(token);
    if (/^\p{L}/u.test(token) && random() < 0.05) {
      const wrong = letters.slice();
      const last = wrong.length - 1;
      wrong[last] = wrong[last].toLowerCase() === "e" ? "r" : "e";
      yield* wrong;
      for (let i = 0; i < wrong.length; i++) yield null;
    }
    yield* letters;
  }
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
  s.whispers ??= {};
  const record = (s.whispers[key] ??= {});
  record.faces ??= {};
  if (!scene) record.faces[as] = {};
  const faces = (record.faces[as] ??= {});
  function message(n, i) {
    const item = scenes[n].lines[i];
    const slot = n + "-" + i;
    if (n < scene && !faces[slot]) return item;
    return whisperReply(item, (faces[slot] ??= []));
  }
  const history = scenes
    .slice(0, scene)
    .flatMap((section, n) => section.lines.map((_, i) => whisperBubble(message(n, i), as)))
    .join("");
  panel(
    "Whispers",
    `<div class="whisperThread">
 <div class="whisperPair">${face(partner)} <b>${heroes[partner].name}</b><small>You · ${heroes[as].name}</small>${face(as)}</div>
 <div id="whisperLog" role="log" aria-live="polite">${history}</div>
 <div><div id="whisperDraft" aria-hidden="true" hidden></div><div class="whisperTools"><small id="whisperStatus" role="status"></small><button id="whisperPause">Pause</button><button onclick="startWhisper(${as},${partner},true)">Replay</button></div></div></div>`,
    "whisperScene",
  );
  globalThis.whisperFire?.(heroes[partner].color, heroes[as].color);
  const log = $("whisperLog"),
    draft = $("whisperDraft"),
    status = $("whisperStatus"),
    pause = $("whisperPause");
  log.scrollTop = log.scrollHeight;
  const remember = () => {
    record.positions ??= {};
    record.positions[as] = scene;
    save();
  };
  remember();
  let keys,
    current,
    buffer = [],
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
    const item = (current ??= message(scene, line));
    if (resting) {
      resting = false;
      typing();
    }
    if (s.motion) {
      keys ??= whisperKeys(whisperParts(item.text).speech);
      const step = keys.next();
      if (!step.done) {
        if (step.value === null) buffer.pop();
        else buffer.push(step.value);
        draft.classList.toggle("incoming", item.id !== as);
        draft.hidden = false;
        draft.textContent = buffer.join("");
        draft.scrollTop = draft.scrollHeight;
        return schedule(step.value === null ? 35 : 35 + Math.random() * 38);
      }
      if (buffer.length) {
        buffer = [];
        return schedule(260);
      }
    }
    draft.hidden = true;
    draft.replaceChildren();
    current = keys = null;
    buffer = [];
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
