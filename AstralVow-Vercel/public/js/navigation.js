// Keep the saved League and tournament preference when entering a manual duel.
function autoEnabled() {
  return (inWar || inLeague) && s.auto;
}
function go(town) {
  if (match) return;
  closePanel();
  if (town) inLeague = false;
  if (!town && !inLeague && !s.league.qualified) return leagueHub();
  quickReady = !town && autoEnabled();
  delay = 0;
  if (quickReady) autoLineup();
  if (!town) $("game").classList.remove("map");
  $("game").classList.toggle("home", town);
  render();
}
function streakText() {
  return s.streak < 2
    ? 2 - s.streak + " more win" + (s.streak ? "" : "s") + " to unlock a wand spell"
    : s.streak === 2
      ? "One wand spell ready"
      : "One empowered spell ready";
}
function refreshLandmarks() {
  const owned = ids.filter((i) => s.lv[i]);
  const visits = owned.filter((i) => now() - s.friends[i].reward >= day).length;
  const slots = groundLevel();
  const tags = [
    s.friends.some((a, i) => s.lv[i] && a.memory != null)
      ? "NEW STORY"
      : visits
        ? visits + (visits === 1 ? " VISIT" : " VISITS")
        : "",
    globalThis.onlineArena ? "ONLINE · SOLO" : war && !war.complete
      ? "ROUND " + war.round
      : war?.complete
        ? "RESULTS"
        : !s.league.qualified
          ? s.league.games + "/3 MATCHES"
          : "CROWN · " + crownRemaining() + "/2",
    owned.some((i) => !s.energy[i]) ? "NECTAR" : s.league.marks >= 3 ? "TRADE MARKS" : "",
    s.ground.lessons.length + "/" + slots + " TRAINING",
  ];
  tags.forEach((text, i) => {
    const badge = $("placeTag" + i);
    if (badge) {
      badge.textContent = text;
      badge.hidden = !text;
    }
  });
}
function townMap() {
  // Left, top, width and height in each painted map's own coordinates.
  const places = [
    ["Castle", "crown", "castle()", [36,1,33,30], [28,2,46,25]],
    ["Arena", "swords", "arenaHub()", [7,25,26,26], [0,30,39,16]],
    ["Store", "store", "market()", [69,21,24,32], [63,31,37,19]],
    ["Training", "target", "training()", [4,54,41,37], [0,60,49,24]],
    ["Summon", "sparkles", "summon()", [64,53,25,35], [57,59,43,24]],
    ["Whispers", "messages-square", "openWhispers()", [41,44,17,21], [38,46,24,13]],
  ];
  const bounds = (box,prefix) => box.map((value,i) =>
    "--"+prefix+["x","y","w","h"][i]+":"+value+"%").join(";");
  $("town").innerHTML = `<canvas id="townLife" aria-hidden="true"></canvas>
    <div class="townSigns">
      <button onclick="openCodex()">${icon("book-open")} Encyclopaedia</button>
      <button onclick="openTrader()">${icon("shuffle")} Card Trader</button>
    </div>` + places
    .map(([name, glyph, action, wide, tall], j) =>
      `<button onclick="${action}" class="landmark" style="${bounds(wide,"")};${bounds(tall,"p")}">
        <span class="townLabel">${icon(glyph)}${name}
          ${j === 4
            ? '<sup id="freeBadge" ' + (dailyReady() ? "" : "hidden") + '>Free</sup>'
            : `<sup class="placeTag" id="placeTag${j}" hidden></sup>`}
        </span>
      </button>`).join("");
}
function guide() {
  const topics = [
    ...(globalThis.onlineArena ? [["Online", [
      ["shield", "League", "Pick three fighters. The first is captain. Servers match similar LP and team power."],
      ["trophy", "Cup", "Face seven players in seven rounds. Everyone enters at level 1."],
      ["book-open", "Story", "Play solo on this device. Link your story in Menu → Cloud save."],
    ]]] : []),
    [globalThis.onlineArena ? "Solo practice" : "Getting started", [
      ["shield", "League", "3 matches unlock Quick Duel and tournaments. Summon or open crystal packs to recruit."],
      ["users-round", "Formation", "Melee in front, ranged behind. Drag or use Set formation. Auto builds League teams and drafts."],
      ["arrow-up", "Promotion", "100 LP per division. Check each fighter’s level and mastery in League before a new tier."],
    ]],
    ["Combat &amp; controls", [
      ["heart", "Bonds", "Allies +6 chemistry / +4% attack per pair. Rivals subtract the same. Pairs cancel, max 2."],
      ["star", "Gold", "Spell charge."],
      ["zap", "Violet", "Damage and healing charge captain POW! Once per team."],
      ["wand-sparkles", "Fields", "Tap or press 1–4. Two casts per team · 5s effect · 20s cooldown."],
      ["gem", "Relics", "Tap to pause and choose an ally, or drag onto one."],
      ["circle-help", "Keyboard", "<kbd>Tab</kbd> Move · <kbd>Enter</kbd> Select · <kbd>Esc</kbd> Back or pause"],
    ]],
    ["Training &amp; rewards", [
      ["target", "Training", "Gold buys offline lessons. Each rune adds 10% of a level. All recruits at Lv 10 and 20 unlock extra slots."],
      ["gift", "Daily jobs", "Claim before midnight UTC."],
      ["book-open", "Vault", "Records unlock at Lv 1, 5, 12 and 20."],
    ]],
    ["Tournaments &amp; recovery", [
      ["trophy", "Crown Cup", "2 entries daily · resets at midnight UTC. Pick a captain to enter at Lv 1. Resume free."],
      ["zap", "Recovery", "1 energy per fight. League also costs 1 stamina per fighter. Tap the bolt for timers and Moon Nectar."],
    ]],
  ];
  panel("How to play", topics.map(([title, tips], index) =>
    `<details class="helpTopic" ${index === 0 ? "open" : ""}><summary>${title}</summary>
    ${tips.map(([glyph, label, tip]) => `<p class="tipLine">${icon(glyph)}<span><b>${label}</b> ${tip}</span></p>`).join("")}
    </details>`).join(""));
}

function homePage() {
  if (match || inWar) return;
  $("game").classList.remove("map");
  go(true);
}
function openMap() {
  if (match || inWar) return;
  $("game").classList.add("map");
  go(true);
}
function refreshProgressBadges() {
  const vault = $("vaultBadgeNav");
  if (!vault || typeof vaultUnread !== "function") return;
  const unread = sum(ids.filter((i) => s.lv[i]).map(vaultUnread));
  vault.textContent = unread ? unread + " NEW" : "";
  vault.hidden = !unread;
}
function entryDots() {
  const left = crownRemaining();
  return `<span class="entryDots" role="img" aria-label="${left} of ${crownLimit} entries left today">${Array.from({length:crownLimit},(_,i)=>`<i class="${i<left?"available":"spent"}"></i>`).join("")}</span>`;
}
function arenaHub() {
  if (globalThis.onlineArena) return onlineArena.hub();
  const l = s.league, left = crownRemaining();
  const status = !l.qualified ? `Unlock after 3 League matches · ${l.games}/3`
    : war?.complete ? "View results" : war ? "Resume round " + war.round + "/7"
    : left + "/" + crownLimit + " entries left today";
  panel("Arena", `<div class="arenaChoices" data-motion="${s.motion}">
    <button onclick="leagueHub()">${icon("shield")}<span>League<small>${divisionLabel()} · ${fmt(l.marks)} marks</small></span>${icon("chevron-right")}</button>
    <button onclick="tournamentGate()" ${l.qualified?"":"disabled"}>${icon("trophy")}<span>Tournament ${entryDots()}<small>${status}</small></span>${icon(l.qualified?"chevron-right":"lock")}</button>
    </div>`, "arena", arenaHub);
}
function landing() {
  const online = globalThis.onlineArena;
  refreshLandmarks();
  const l = s.league, division = divisionLabel();
  const stage = online ? "Online matches · Separate story progress" : war?.complete ? "Crown Cup · Finished #" + (war.finalRank + 1)
    : war ? "Crown Cup · Round " + war.round + "/7" + (war.carousel ? " · Carousel" : "")
    : l.qualified ? "Crown Cup · " + crownRemaining() + "/2 entries left"
    : l.games + "/3 matches to unlock all modes";
  const lock = l.qualified ? "" : icon("lock");
  $("atrium").innerHTML = `<div class="heroArt" role="img" aria-label="${portraitLabel(0)}"${heroFinish(0)}>
      ${finishLabel(s.finishes?.[0], heroes[0].name)}
    </div>
    <div class="homeBrief">
      <div class="homeStanding">
        <div class="eyebrow">${teamName()} · Reign ${(s.reign||0)+1}</div>
        <h1>Star League</h1>
        <strong>${icon("shield")} ${online ? "Story · " : ""}${division} · ${fmt(l.marks)} marks</strong>
        <small id="modeStatus">${stage}</small>
      </div>
      <div id="pipDesk">${globalThis.pipLink?.() || ""}</div>
    </div>
    <div class="modeRail" role="group" aria-label="Battle modes">
      ${online ? online.homeButtons() : `<button onclick="leagueHub()">${icon("shield")} League<span class="leagueLP">${l.lp} LP</span></button>
      <button onclick="tournamentGate()" aria-describedby="modeStatus">${icon("trophy")} Tournament${entryDots()}${lock}</button>
      <button title="Quick Duel" aria-label="Quick Duel" onclick="openDuel()" ${l.qualified ? "" : 'aria-describedby="modeStatus"'}>${icon("swords")}Quick Duel${lock}</button>`}
    </div>`;
  let showHome = !$("game").classList.contains("home") || $("game").classList.contains("map");
  const jobs = dailyBadge();
  $("nav").innerHTML = [
    [showHome ? "Home" : "Town", showHome ? "homePage()" : "openMap()", 0],
    ["Coven", "team()", 2],
    ["Jobs", "openDaily()", 4, "jobsBadge"],
    ["Vault", "openVault()", 1, "vaultBadgeNav"],
    ["Rankings", "ranks()", 5],
    ...($("game").classList.contains("home") ? [["Menu", "moreMenu()", 3]] : []),
  ]
    .map(
      ([name, action, art, badge]) =>
        `<button onclick="${action}"><span class="navArt" style="--at:${(art % 3) * 50}% ${art > 2 ? 100 : 0}%"></span>${name}${badge ? `<span class="navTag" id="${badge}" hidden></span>` : ""}</button>`,
    )
    .join("");
  $("jobsBadge").textContent = jobs;
  $("jobsBadge").hidden = !jobs;
  refreshProgressBadges();
}

function render() {
  if (match) {
    launchScene();
    save();
    return;
  }
  if (!match) $("mode").textContent = "Ranked · " + s.streak + " win streak";
  save();
  const quick = !inWar && !$("game").classList.contains("home");
  $("field").innerHTML = quick ? arenaFrame(null) : "";
  if (quick) bindFormation();
  landing();
  controls();
}
// A text path to destinations otherwise reached through artwork and icons.
function moreMenu() {
  const groups = [
    ...(globalThis.onlineArena ? [["Online", [
      ["League", "shield", "onlineArena.open('league')"],
      ["Tournament", "trophy", "onlineArena.open('cup')"],
      ["Cloud save", "book-open", "onlineArena.open('story')"],
    ]]] : []),
    [globalThis.onlineArena ? "Solo practice" : "Battles", [
      ["League", "shield", "leagueHub()"],
      ["Tournament", "trophy", "tournamentGate()"],
      ["Quick Duel", "swords", "openDuel()"],
      ["Rankings", "chart-no-axes-column", "ranks()"],
    ]],
    ["Town", [
      ["Story", "book-open", "openCampaign()"],
      ["Training", "target", "training()"],
      ["Summon", "sparkles", "summon()"],
      ["Store", "store", "market()"],
      ["Castle", "castle", "castle()"],
      ["Whispers", "messages-square", "openWhispers()"],
      ["Encyclopaedia", "book-open", "openCodex()"],
      ["Card Trader", "shuffle", "openTrader()"],
      ["Town map", "map-pin", "openMap()"],
    ]],
    ["Coven & help", [
      ["Energy", "zap", "energyHub()"],
      ["Royal Council", "crown", "royalCouncil()"],
      ["Achievements", "trophy", "openAchievements()"],
      ["How to play", "circle-help", "guide()"],
      ["Settings", "settings", "settings()"],
    ]],
  ];
  const body = groups.map(([group, links]) => {
    const note = group === "Battles" && !s.league.qualified
      ? `<small>${s.league.games}/3 League matches unlock Tournament and Quick Duel</small>` : "";
    return `<section class="shortcutGroup"><h3>${group}</h3>${note}<div>${links.map(([label, glyph, action]) =>
      btn(icon(glyph) + label, action)).join("")}</div></section>`;
  }).join("");
  panel("Menu", body, "shortcuts", moreMenu);
}
function controls() {
  if (inWar && !match) {
    $("actions").innerHTML = "";
    return;
  }
  $("actions").innerHTML =
    btn(icon("users-round") + " Edit Team", "team()") +
    '<button class="battle gold" onclick="start()">' +
    icon("swords") +
    " Battle</button>" +
    deckAuto("btn");
}
// Only store view constructors. Back never replays a purchase, visit or random reward.
let pathStack = [],
  currentView = null;
// Panels replace their contents on each visit. Remember a control by its stable
// identifier or action so returning still works after a roster or menu redraw.
let panelOrigin;
function focusBookmark() {
  const node = document.activeElement;
  if (!node || node === document.body) return null;
  return {node, action: node.getAttribute("onclick")};
}
function restoreControl(root, mark) {
  if (!mark || !root) return false;
  const {node, action} = mark;
  const target = node.isConnected ? node : node.id ? $(node.id) :
    action && [...root.querySelectorAll("[onclick]")].find(el => el.getAttribute("onclick") === action);
  if (!target || !root.contains(target) || target.disabled || !target.getClientRects().length) return false;
  target.focus({preventScroll:true});
  return document.activeElement === target;
}
function setPanelBackground(inert) {
  for (const child of $("game")?.children || []) {
    if (child.id !== "shade" && child.id !== "toast") child.inert = inert;
  }
}
function gameBack() {
  if (!$("shade").hidden) {
    const prev = pathStack.pop();
    if (!prev) return closePanel();
    currentView = null;
    prev.open();
    $("panel").scrollTop = prev.top;
    restoreControl($("panel"), prev.focus);
    return;
  }
  if (match) return pauseBattle();
  if (inWar) return leaveWar();
  if (inLeague) {
    homePage();
    return leagueHub();
  }
  homePage();
}
function panel(title, body, key = "", reopen = null) {
  globalThis.stopWhisper?.();
  globalThis.stopGroundAudio?.();
  disposeRoom?.();
  stopVoice();
  const open = reopen || { team: () => team(), settings, league: leagueHub, summon, castle }[key];
  const id = key || title;
  const focus = focusBookmark();
  const refresh = currentView?.id === id;
  if ($("shade").hidden) {
    panelOrigin = focus;
    setPanelBackground(true);
  }
  if (currentView && currentView.id !== id && currentView.open && id !== "rolling") {
    pathStack.push({ ...currentView, focus, top: $("panel").scrollTop });
  }
  const prior = pathStack.findIndex((v) => v.id === id);
  if (prior >= 0) pathStack.length = prior;
  currentView = { id, open };
  const top = refresh ? $("panel").scrollTop : 0;
  $("toast").hidden = true;
  modal = key;
  if ($("shade").dataset) $("shade").dataset.area = id;
  $("shade").hidden = false;
  $("panel").innerHTML =
    '<div class="stack"><div class="row between"><button class="returnBtn" aria-label="Go back" onclick="gameBack()">← Back</button><h2 id="panelTitle">' +
    title +
    "</h2>" +
    (pathStack.length
      ? '<button aria-label="Close" class="circle" onclick="closePanel()">' + icon("x") + "</button>"
      : "") +
    "</div>" +
    body +
    "</div>";
  const sheet = $("panel");
  const fighter = sheet.querySelector?.("[data-fighter]");
  if (fighter) sheet.style.setProperty("--fighter", moodBackground(+fighter.dataset.fighter));
  else sheet.style?.removeProperty("--fighter");
  sheet.scrollTop = top;
  if (!refresh || !restoreControl(sheet, focus)) sheet.focus?.({preventScroll:true});
  checkEnergy();
}
function closePanel() {
  const leavingResult = modal === "battle-result";
  globalThis.stopWhisper?.();
  globalThis.stopGroundAudio?.();
  disposeRoom?.();
  stopVoice();
  currentView = null;
  pathStack = [];
  if (match) match.paused = false;
  modal = "";
  $("shade").hidden = true;
  setPanelBackground(false);
  restoreControl($("game"), panelOrigin);
  panelOrigin = null;
  globalThis.refreshPip?.();
  if (leavingResult) globalThis.audienceDue?.($("game").classList.contains("home") ? leagueHub : null);
}

function toggleMotion() {
  s.motion = !s.motion;
  // The lobby and formation can remain mounted underneath Settings.
  for (const art of document.querySelectorAll(":is(.heroArt,.likeness,.sprite,.roomMedia)[data-finish]"))
    art.toggleAttribute("data-shimmer", s.motion);
  save();
}

function setArenaView(view) {
  s.arenaView = view === "3d" ? view : "classic";
  save();
  if (match?.ctx) {
    sizeScene();
    drawScene();
  }
  settings();
  $("arena-" + s.arenaView)?.focus();
}

function settings() {
  const toggle = (label, on, action) =>
    `<div class="row between item">${label}<button class="btn settingSwitch" aria-label="${label}"
      aria-pressed="${on}" onclick="${action};settings()">${on ? "On" : "Off"}</button></div>`;
  const canRename = !match && !inWar;
  panel(
    "Settings",
    `<section class="settingsGroup"><h3>Difficulty</h3>${difficultyPicker()}</section>
    <section class="settingsGroup"><h3>Arena view</h3>
      <div class="row" role="group" aria-label="Arena view">
        ${["classic", "3d"].map(view => {
          const selected = (s.arenaView === "3d") === (view === "3d");
          return `<button id="arena-${view}" class="btn${selected ? " gold" : ""}" aria-pressed="${selected}"
            onclick="setArenaView('${view}')">${view === "classic" ? "Classic" : "3D Arena"}</button>`;
        }).join("")}
      </div>
    </section>
    <section class="settingsGroup"><h3>Sound &amp; display</h3>
      ${toggle("Sound", s.sound, "sound()")}
      ${s.sound ? '<div class="mixLevels">' + soundSliders() + '</div>' : ""}
      ${toggle("Arena lighting", s.lighting !== false, "s.lighting=s.lighting===false;save()")}
      ${toggle("Motion", s.motion, "toggleMotion()")}
    </section>
    ${globalThis.ASTRAL_DEMO ? '<small id="demoStatus" role="status">'+demoStatus+'</small>' : ""}
    <div class="row">
      ${canRename && !inLeague ? btn(icon("play") + " Tutorial", "welcome()") : ""}
      ${canRename && !inLeague ? btn(icon("book-open") + " Replay prologue", "prologue(0,true)") : ""}
      ${btn(icon("book-open") + " How to play", "guide()")}
    </div>` +
    (canRename ? `<form class="renameForm" onsubmit="event.preventDefault();submitName()">
      <label for="teamName">Coven name</label>
      <input id="teamName" autocomplete="off" maxlength="18" required placeholder="Your Coven" value="${s.teamName || ""}">
      <button type="submit" class="btn gold">${s.teamName ? "Rename · " + fmt(renameCost) + " gold" : "Save"}</button>
      ${s.teamName ? "" : "<small>First name free · Renames " + fmt(renameCost) + " gold</small>"}
      <small role="alert" id="nameError"></small></form>
    <section class="settingsGroup"><h3>Game progress</h3>
      ${btn("New Game+", "succession()")}
      <button class="btn resetSave" onclick="confirmNewGame()">Erase save…</button>
    </section>` : ""),
    "settings",
  );
}
function confirmNewGame() {
  if (match || inWar || modal !== "settings") return;
  panel(
    "Start a new game?",
    "<p>This permanently erases all progress and settings on this device.</p>" +
      btn("Keep playing", "gameBack()", true) +
      btn("Erase save and start over", "startNewGame()"),
    "new-game",
  );
}
function startNewGame() {
  if (match || inWar || modal !== "new-game") return;
  try {
    localStorage.removeItem(storyKey);
    if (storyLink) sessionStorage.removeItem("astral-link");
  } catch {
    return toast("Could not clear this save. Check browser storage permissions.");
  }
  resettingSave = true;
  location.reload();
}
function submitName() {
  if (match || inWar || modal !== "settings") return;
  const error = nameTeam($("teamName").value);
  if (error) {
    $("nameError").textContent = error;
    return;
  }
  render();
  settings();
  chime([440, 659, 880]);
  toast("Team name saved");
}
