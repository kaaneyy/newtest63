// These memories use the arena and the player's real party. A chapter is a
// repeatable local challenge, never a League result, Cup entry or reward claim.
const harborStory = [
  {
    key: "forge", title: "The fourth knock", rival: "Frost watch", level: 1, foes: [4, 2, 11],
    text: "Yuki seals the forge to keep the siege fires out. Three knocks sound behind the ice. Kaia raises her hammer. A fourth knock means cover your eyes.",
    goal: "Win to break the ice.", meets: () => true,
    end: "The oldest smith steps through, smacks Kaia’s elbow into place and hands her a lump of bronze. “You’ll need a bell the whole harbor can hear.”",
  },
  {
    key: "lens", title: "Midnight sun", rival: "Beacon guard", level: 2, foes: [6, 9, 5],
    text: "At midnight the lighthouse burns white. Boats steer toward the blazing reef. Rhea climbs the tower with a length of chain. Give her cover.",
    goal: "Cast a field and win.", meets: m => m.tactics[0].uses > 0,
    end: "The lens shatters. In the dark, the first rescue boat follows the sound of Kaia’s bell. Eleven crews answer.",
  },
  {
    key: "gate", title: "Eleven witnesses", rival: "Gate watch", level: 4, foes: [5, 10, 9],
    text: "The last gate key hangs from Aurelia’s belt. Harbor law gives a challenger one duel to demand it. Your captain must stand to hear the verdict.",
    goal: "Win with your captain standing.", meets: m => m.fighters.some(u => !u.side && u.captain && u.hp > 0),
    end: "The key drops through the grate. Eleven witnesses step forward, each holding a copy. Aurelia looks down the line. “Good. You’re all on watch tonight.”",
  },
  {
    key: "row", title: "The thirteenth bell", rival: "Tide echoes", level: 6, foes: [3, 8, 7],
    text: "Fog swallows Lantern Row. A child on the schoolhouse roof plays four notes, the last a little flat. The tide throws the tune back in a dozen voices.",
    goal: "Win before the 40-second bell.", meets: m => m.t < m.limit,
    end: "Lyra holds the lantern low. One tune keeps its wrong note. They follow it home. At dawn, the girl takes a pencil and writes her own name on the rescue slate.",
  },
];

function chapterOpen(i) {
  return Number.isInteger(i) && !!harborStory[i] &&
    harborStory.slice(0, i).every(c => s.campaign?.[c.key] === true);
}

function openCampaign() {
  if (match || inWar || inLeague) return;
  const cleared = harborStory.filter(c => s.campaign?.[c.key] === true).length;
  panel("Story", `<section class="harborStory">
    <h3>Lantern Row · ${cleared}/${harborStory.length}</h3>
    <small>Offline · Free retries · No LP</small>
    ${harborStory.map((c, i) => `<button onclick="readChapter(${i})" ${chapterOpen(i) ? "" : "disabled"}>
      <img src="assets/archive/${c.key}.webp" alt="">
      <span><small>Chapter ${i+1} · Lv ${c.level}</small>${c.title}</span>
      ${s.campaign?.[c.key] === true ? '<small>Cleared</small>' : icon(chapterOpen(i) ? "chevron-right" : "lock")}
    </button>`).join("")}
  </section>`, "storyChapters", openCampaign);
}

function readChapter(i, result = "") {
  if (match || inWar || inLeague || !chapterOpen(i)) return;
  const c = harborStory[i], cleared = s.campaign?.[c.key] === true;
  const won = result === "cleared";
  const foes = c.foes.slice(0, s.team.length).map(id => heroes[id].name).join(" · ");
  panel("Chapter " + (i+1), `<article class="harborStory">
    <img src="assets/archive/${c.key}.webp" alt="${harborPlates[i].alt}">
    <h3>${c.title}</h3>
    ${won ? "" : `<p>${c.text}</p><small>Lv ${c.level} · ${foes}</small>`}
    <strong>${won ? "Chapter cleared" : result === "missed" ? "Goal missed · " + c.goal : c.goal}</strong>
    ${cleared ? `<p class="harborEnding">${c.end}</p>` : ""}
    ${won ? (chapterOpen(i+1) ? btn("Next chapter", "readChapter("+(i+1)+")", true) : btn("Finish story", "openCampaign()", true)) :
      btn(cleared ? "Replay battle" : "Fight", "playChapter("+i+")", true)}
    ${won ? "" : btn("Change team", "team()")}
    ${won && !chapterOpen(i+1) ? "" : btn("All chapters", "openCampaign()")}
  </article>`, "chapter"+i, () => readChapter(i));
}

function playChapter(i) {
  if (match || inWar || inLeague || !chapterOpen(i) || modal !== "chapter"+i) return;
  if (s.team.some(id => isAway(id) || !s.lv[id])) return team();
  const chapter = harborStory[i], storyFoes = chapter.foes.slice(0, s.team.length);
  const fighters = duelFighters(storyFoes, storyFoes.map(() => chapter.level), false);
  closePanel();
  quickReady = false;
  delay = 0;
  match = { chapter, storyFoes, fighters, difficulty: s.difficulty, formation: s.formation || {} };
  $("game").classList.remove("home", "map");
  $("game").classList.add("fighting");
  render();
  $("mode").textContent = chapter.title;
  uiCue("engage");
}

function settleChapter(m, quit) {
  const i = harborStory.indexOf(m.chapter);
  const won = !quit && m.result === "win" && chapterOpen(i) && m.chapter.meets(m);
  if (won) {
    (s.campaign ??= {})[m.chapter.key] = true;
    save();
  }
  $("game").classList.remove("fighting");
  homePage();
  uiCue(quit ? "leave" : won ? "victory" : "defeat");
  if (quit) return openCampaign();
  readChapter(i, won ? "cleared" : "missed");
}
