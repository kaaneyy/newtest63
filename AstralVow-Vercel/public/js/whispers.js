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
  const choices = ids
    .filter((id) => whisperPartners(id).length)
    .map(
      (id) =>
        `<button ${awayLock(id)} onclick="chooseWhisperPartner(${id})" style="--accent:${heroes[id].color}">${face(id)}<b>${heroes[id].name}</b></button>`,
    );
  whisperPicker(choices.length ? "Play as" : "No conversations yet", choices, "whispers", openWhispers);
}
function whisperPartners(as) {
  return ids.filter((id) => id !== as && whisperBook.has(pairKey(as, id)));
}
function whisperPicker(title, choices, key, open, color) {
  panel(
    "Whispers",
    `<h3 class="whisperPrompt">${title}</h3><div class="whisperCast ${color ? "partners" : "portraits"}">${choices.join("")}</div>`,
    key,
    open,
  );
  globalThis.whisperFire?.(color);
}
function chooseWhisperPartner(as) {
  if (isAway(as)) return;
  const choices = whisperPartners(as).map((id) => {
    const story = whisperBook.get(pairKey(as, id));
    const offset = whisperOffset(story, as);
    const label = offset >= story.scenes.length ? "Replay" : offset ? "Resume" : "Chat";
    return `<button ${awayLock(id)} onclick="startWhisper(${as},${id})" style="--accent:${heroes[id].color}">${face(id)}<b>${heroes[id].name}</b><span>${label} ${icon("chevron-right")}</span></button>`;
  });
  whisperPicker(
    `Chat as ${heroes[as].name}`,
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
// The original script is the continuing route from either perspective.
function quietExit(as, partner, scene) {
  const cast = [heroes[as].name, heroes[partner].name];
  const roads = {
    Lyra: [
      ["Save it for patrol. I’ll take first watch.", "By the time the watch changes, the fire is ash."],
      ["Let’s put out the fire and get some sleep.", "They return to their own tents."],
      ["I’d rather have the tent to myself.", "One bedroll goes back to the barracks."],
      ["Breakfast with the company?", "The breakfast bell rings. Neither brings it up again."],
    ],
    Vesper: [
      ["We should finish the rounds first.", "The next shift arrives before they can talk again."],
      ["Leave a note for the night nurse.", "The empty ward falls silent."],
      ["I’ll find another cot.", "The curtain closes between them."],
      ["Let’s leave it here. Dawn’s close.", "At first light they leave by different doors."],
    ],
    Aurelia: [
      ["I’ll check the other gate.", "They spend the watch on opposite walls."],
      ["We should get the roster signed.", "The clerk takes the roster and both return to duty."],
      ["I need some air. Take the watch for me.", "The rain lets up before either speaks again."],
      ["Let the next watch take over.", "They hand in their keys and go home alone."],
    ],
    Zahra: [
      ["Let’s call for the bill.", "The waiter clears the table and the candle goes out."],
      ["Send me the corrections tomorrow.", "The folded pages go into a satchel."],
      ["We can rehearse with the troupe.", "By morning the whole chorus knows the tune."],
      ["Leave the ballad on the desk.", "The last verse stays unwritten."],
    ],
  };
  const route = Object.keys(roads).find(name => cast.includes(name));
  return roads[route]?.[scene] || ["Let’s pick this up another day.", "They go their separate ways."];
}
let whisperTimer;
function stopWhisper() {
  clearTimeout(whisperTimer);
}
function startWhisper(as, partner, restart = false) {
  if (isAway(as) || isAway(partner)) return;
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
 <div><div id="whisperOptions" hidden></div><div id="whisperDraft" aria-hidden="true" hidden></div><div class="whisperTools"><small id="whisperStatus" role="status"></small><button id="whisperPause">Pause</button><button data-replay="${as}-${partner}" onclick="startWhisper(${as},${partner},true)">Replay</button></div></div></div>`,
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
    record.furthest ??= {...record.positions};
    record.furthest[as] = Math.max(record.furthest[as] || 0, offset, scene);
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
  const options = $("whisperOptions");
  let answered = -1;
  function offerReply() {
    const [answer, ending] = quietExit(as, partner, scene);
    const original = whisperParts(scenes[scene].lines[line].text).speech;
    pause.hidden = true;
    options.hidden = false;
    status.textContent = "Your reply";
    for (const correct of shuffle([true, false])) {
      const button = document.createElement("button");
      button.innerHTML = whisperMarkup(correct ? original : answer);
      button.onclick = () => {
        if (!button.isConnected) return;
        options.replaceChildren();
        options.hidden = true;
        if (correct) {
          answered = scene;
          pause.hidden = false;
          typing();
          schedule(150);
          return;
        }
        tone(480, .11, "sine", .023, 650);
        log.insertAdjacentHTML("beforeend", whisperBubble({id:as,text:answer},as));
        const note = document.createElement("p");
        note.className = "whisperEnding";
        note.textContent = ending;
        log.append(note);
        log.scrollTop = log.scrollHeight;
        status.textContent = "Conversation ended";
        const retry = document.createElement("button");
        retry.textContent = "Try another reply";
        retry.onclick = () => {
          note.previousElementSibling.remove();
          note.remove();
          options.replaceChildren();
          offerReply();
        };
        options.append(retry);
        options.hidden = false;
      };
      options.append(button);
    }
  }
  function deliver() {
    if (!log.isConnected || paused) return;
    if (document.hidden) return schedule(500);
    const lines = scenes[scene].lines;
    if (scene !== answered && lines[line].id === as &&
        (line > 0 || !lines.slice(1).some(m => m.id === as)) &&
        whisperParts(lines[line].text).speech.trim()) {
      resting = false;
      return offerReply();
    }
    const item = (current ??= message(scene, line));
    if (resting) {
      resting = false;
      typing();
    }
    if (item.id === as && s.motion) {
      keys ??= whisperKeys(whisperParts(item.text).speech);
      const step = keys.next();
      if (!step.done) {
        if (step.value === null) buffer.pop();
        else buffer.push(step.value);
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
        status.textContent = "Caught up · " + scene + " scenes";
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
