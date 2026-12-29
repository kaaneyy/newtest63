// One five-scene script per unordered pair. A bad script cannot hide the next one.
function parseWhispers(source) {
  const scripts = new Map();
  const blocks = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim()
    .split(/(?=^[ \t]*\*\*Scene\s+1\s*[—–-])/im);
  for (const block of blocks) {
    if (!block.trim()) continue;
    const scenes = [],
      cast = new Set();
    const valid = block.split(/\r?\n/).every((raw) => {
      const line = raw.trim();
      if (!line) return true;
      const header = line.match(/^\*\*Scene\s+(\d+)\s*[—–-]\s*(.+?)\*\*$/i);
      if (header) {
        if (+header[1] !== scenes.length + 1) return false;
        scenes.push({ title: header[2], lines: [] });
        return true;
      }
      const speech = line.match(/^\*\*([^*:]+)(?::\*\*|\*\*:)\s*(.+)$/);
      if (!speech || !scenes.length) return false;
      const id = heroes.findIndex((h) => h.name.toLowerCase() === speech[1].trim().toLowerCase());
      if (id < 0) return false;
      cast.add(id);
      scenes.at(-1).lines.push({ id, text: speech[2] });
      return true;
    });
    if (
      !valid ||
      scenes.length !== 5 ||
      cast.size !== 2 ||
      scenes.some((scene) => !scene.lines.length)
    ) {
      console.warn("Skipping incomplete Whispers script", block.trim().split("\n")[0]);
      continue;
    }
    const pair = [...cast],
      key = pairKey(...pair);
    if (!scripts.has(key)) scripts.set(key, { key, pair, scenes });
  }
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
  const pending = stories.filter((story) => s.whispers[story.key]?.scene < 5);
  const choices = ids
    .map((id) => {
      const count = whisperChoices(id).length;
      return `<button ${count ? "" : "disabled"} onclick="startWhisper(${id})">${face(id)}<b>${heroes[id].name}</b>${count ? `<small>${count} new</small>` : ""}</button>`;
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
      ? "Your conversation partner is chosen at random."
      : pending.length
        ? "Finish your conversations below."
        : "You’ve heard every conversation.";
  panel(
    "Whispers",
    `<div class="whisperHead">${icon("messages-square")}<h3>Who will you play as?</h3><small>${note}</small></div>${resume}<div class="whisperCast">${choices}</div>`,
    "whispers",
    openWhispers,
  );
}
function whisperChoices(id) {
  return [...whisperBook.values()].filter((story) => story.pair.includes(id) && !s.whispers[story.key]);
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
  if (!story || !progress || progress.scene >= 5) return;
  const { scene, as } = progress;
  const { title, lines } = story.scenes[scene];
  const chat = lines
    .map(
      ({ id, text }) =>
        `<article class="whisperLine ${id === as ? "mine" : ""}" style="--ink:${heroes[id].color}">${face(id)}<div><b>${heroes[id].name}${id === as ? " · You" : ""}</b><p>${whisperMarkup(text)}</p></div></article>`,
    )
    .join("");
  panel(
    "Whispers",
    `<div class="whisperHead"><small>SCENE ${scene + 1} / 5</small><h3>${whisperMarkup(title)}</h3></div>${chat}` +
      btn(scene === 4 ? "Finish" : "Next scene →", `advanceWhisper('${key}',${scene})`, true),
    "whisperScene",
  );
}
function advanceWhisper(key, scene) {
  if (modal !== "whisperScene" || s.whispers[key]?.scene !== scene) return;
  s.whispers[key].scene++;
  save();
  if (scene === 4) openWhispers();
  else readWhisper(key);
}
