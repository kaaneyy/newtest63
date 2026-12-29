// Main and Partner are optional. Without a fixed lead, the picker decides the perspective.
function parseWhispers(source) {
  const scripts = new Map();
  const lookup = (name) => heroes.findIndex((h) => h.name.toLowerCase() === name.trim().toLowerCase());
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
  s.whispers ??= {};
  const stories = [...whisperBook.values()];
  const pending = stories.filter((story) => s.whispers[story.key]?.scene < story.scenes.length);
  const waiting = stories.some(
    (story) => s.whispers[story.key]?.scene === story.scenes.length && story.scenes.length < 5,
  );
  const choices = ids
    .map((id) => {
      const available = whisperChoices(id);
      const count = available.length;
      const partners = available.map((story) => heroes[story.pair.find((i) => i !== id)].name);
      const label = count === 1 ? "with " + partners[0] : count + " new";
      return `<button ${count ? "" : "disabled"} onclick="startWhisper(${id})">${face(id)}<b>${heroes[id].name}</b>${count ? `<small>${label}</small>` : ""}</button>`;
    })
    .join("");
  const resume = pending
    .map(({ key, pair }) => {
      const { as, scene } = s.whispers[key];
      return btn(
        `Resume as ${heroes[as].name} with ${heroes[pair.find((i) => i !== as)].name} · ${scene + 1}/5`,
        `readWhisper('${key}')`,
        true,
      );
    })
    .join("");
  const note = !stories.length
    ? "No conversations yet"
    : ids.some((i) => whisperChoices(i).length)
      ? "Multiple partners? One is chosen at random."
      : pending.length
        ? "Finish your conversations below."
        : waiting
          ? "More scenes coming soon."
          : "You’ve heard every conversation.";
  panel(
    "Whispers",
    `<div class="whisperHead">${icon("messages-square")}<h3>Who will you play as?</h3><small>${note}</small></div>${resume}<div class="whisperCast">${choices}</div>`,
    "whispers",
    openWhispers,
  );
}
function whisperChoices(id) {
  return [...whisperBook.values()].filter(
    (story) =>
      (story.main == null ? story.pair.includes(id) : story.main === id) && !s.whispers[story.key],
  );
}
function startWhisper(as) {
  if (modal !== "whispers") return;
  const story = pick(whisperChoices(as));
  if (!story) return;
  s.whispers[story.key] = { as, scene: 0 };
  save();
  readWhisper(story.key);
}
function readWhisper(key) {
  const progress = s.whispers[key],
    story = whisperBook.get(key);
  if (!story || !progress || progress.scene >= story.scenes.length) return;
  const { scene, as } = progress;
  const partner = story.pair.find((id) => id !== as);
  const { title, lines } = story.scenes[scene];
  const chat = lines
    .map(
      ({ id, text }) =>
        `<article class="whisperLine ${id === as ? "mine" : ""}" style="--ink:${heroes[id].color}">${face(id)}<div><b>${heroes[id].name}${id === as ? " · You" : ""}</b><p>${whisperMarkup(text)}</p></div></article>`,
    )
    .join("");
  panel(
    "Whispers",
    `<div class="whisperHead"><small>SCENE ${scene + 1} / 5</small><b>${heroes[as].name} · You &amp; ${heroes[partner].name}</b><h3>${whisperMarkup(title)}</h3></div>${chat}` +
      btn(
        scene === 4
          ? "Finish"
          : scene + 1 === story.scenes.length
            ? "Caught up · Return"
            : "Next scene →",
        `advanceWhisper('${key}',${scene})`,
        true,
      ),
    "whisperScene",
  );
}
function advanceWhisper(key, scene) {
  if (modal !== "whisperScene" || s.whispers[key]?.scene !== scene) return;
  s.whispers[key].scene++;
  save();
  if (scene + 1 >= whisperBook.get(key).scenes.length) openWhispers();
  else readWhisper(key);
}
