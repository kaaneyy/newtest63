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
    war && !war.complete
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
  let places = [
    ["Castle", "crown", "castle()", 50, 29, 51, 26, "#bd7528"],
    ["Arena", "swords", "arenaHub()", 19, 50, 21, 46, "#c0484c"],
    ["Store", "store", "market()", 81, 51, 81, 49, "#268785"],
    ["Training", "target", "training()", 25, 84, 25, 82, "#347676"],
    ["Summon", "sparkles", "summon()", 76, 84, 79, 81, "#8046be"],
    ["Whispers", "messages-square", "openWhispers()", 50, 62, 50, 61, "#4576ae"],
  ];
  $("town").innerHTML = places
    .map(
      ([n, ic, fn, x, y, px, py, c], j) =>
        '<button onclick="' +
        fn +
        '" class="landmark ' +
        (!j ? "royal" : "") +
        '" style="--x:' +
        x +
        "%;--y:" +
        y +
        "%;--px:" +
        px +
        "%;--py:" +
        py +
        "%;--tint:" +
        c +
        '"><i>' +
        icon(ic) +
        "</i>" +
        n +
        (j === 4
          ? '<sup id="freeBadge" ' + (dailyReady() ? "" : "hidden") + ">FREE</sup>"
          : `<sup class="placeTag" id="placeTag${j}" hidden></sup>`) +
        "</button>",
    )
    .join("");
}
function guide() {
  panel(
    "How to play",
    `<details class="helpTopic" open><summary>Getting started</summary><p><b>League</b> · Play three matches to unlock Quick Duel and tournaments. Recruit fighters through summons or crystal packs.</p>
    <p><b>Formation</b> · Open Set formation to choose a fighter and a space, or drag fighters on the board. Put melee fighters in front and ranged fighters behind them. Auto builds League teams and drafts.</p>
    <p><b>Promotion</b> · Earn 100 LP to advance. Check League tiers &amp; requirements before training. Every deployed fighter must qualify for the next tier.</p></details>
    <details class="helpTopic"><summary>Combat &amp; controls</summary><p><b>War bonds</b> · Each allied pair gives +6 chemistry and +4% team attack. Rival pairs subtract the same amount. Opposing effects cancel, capped at two pairs.</p>
    <p><b>Spells</b> · Gold charges a spell. Violet charges the captain’s POW! through damage and healing, once per team.</p>
    <p><b>Fields</b> · Tap a card or press 1–4. Two casts per team, 5s duration, 20s cooldown.</p>
    <p><b>Relics</b> · Tap a stash item to pause and choose a fighter, or drag it onto an ally during battle.</p>
    <p><b>Keyboard</b> · Use Tab to move, Enter to select and Escape to go back or pause.</p></details>
    <details class="helpTopic"><summary>Training &amp; rewards</summary><p><b>Training</b> · Pay gold for offline lessons. Each rune adds 10% of a level during training. Reach levels 10 and 20 with every recruited hero to unlock more slots. Tournament levels start at 1.</p>
    <p><b>Jobs</b> · Claim daily rewards before midnight UTC. Find the Vault in the Castle for discoveries at levels 1, 5, 12 and 20.</p>
    </details><details class="helpTopic"><summary>Tournaments &amp; recovery</summary><p><b>Crown Tournament</b> · Two entries per day, refreshed at midnight UTC. Pick a captain to enter. Resume free.</p>
    <p><b>Recovery</b> · Each fight uses 1 battle energy. Only League costs 1 stamina per fighter. Tap the lightning bolt to check recovery or use Moon Nectar.</p></details>`,
  );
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
  refreshLandmarks();
  const l = s.league, division = divisionLabel();
  const stage = war?.complete ? "Crown Cup · Finished #" + (war.finalRank + 1)
    : war ? "Crown Cup · Round " + war.round + "/7" + (war.carousel ? " · Carousel" : "")
    : l.qualified ? "Crown Cup · " + crownRemaining() + "/2 entries left"
    : l.games + "/3 matches to unlock all modes";
  const lock = l.qualified ? "" : icon("lock");
  $("atrium").innerHTML = `<div class="heroArt"></div>
    <div class="homeBrief">
      <div class="homeStanding">
        <div class="eyebrow">${teamName()} · Reign ${(s.reign||0)+1}</div>
        <h1>Star League</h1>
        <strong>${icon("shield")} ${division} · ${fmt(l.marks)} marks</strong>
        <small id="modeStatus">${stage}</small>
      </div>
      <div id="pipDesk">${globalThis.pipLink?.() || ""}</div>
    </div>
    <div class="modeRail" role="group" aria-label="Battle modes">
      <button onclick="leagueHub()">${icon("shield")} League${division}</button>
      <button onclick="tournamentGate()" aria-describedby="modeStatus">${icon("trophy")} Tournament${entryDots()}${lock}</button>
      <button title="Quick Duel" aria-label="Quick Duel" onclick="openDuel()" ${l.qualified ? "" : 'aria-describedby="modeStatus"'}>${icon("swords")}Quick Duel${lock}</button>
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
    ["Battles", [
      ["League", "shield", "leagueHub()"],
      ["Tournament", "trophy", "tournamentGate()"],
      ["Quick Duel", "swords", "openDuel()"],
      ["Rankings", "chart-no-axes-column", "ranks()"],
    ]],
    ["Town", [
      ["Training", "target", "training()"],
      ["Summon", "sparkles", "summon()"],
      ["Store", "store", "market()"],
      ["Castle", "castle", "castle()"],
      ["Whispers", "messages-square", "openWhispers()"],
      ["Town map", "map-pin", "openMap()"],
    ]],
    ["Coven & help", [
      ["Energy", "zap", "energyHub()"],
      ["Royal Council", "crown", "royalCouncil()"],
      ["How to play", "circle-help", "guide()"],
      ["Settings", "settings", "settings()"],
    ]],
  ];
  const body = groups.map(([group, links]) => {
    const note = group === "Battles" && !s.league.qualified
      ? `<small>${s.league.games}/3 League matches to unlock Tournament and Quick Duel</small>` : "";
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
  if (leavingResult) globalThis.audienceDue?.();
}

function settings() {
  const toggle = (label, on, action) =>
    `<div class="row between item">${label}<button class="btn settingSwitch" aria-label="${label}"
      aria-pressed="${on}" onclick="${action};settings()">${on ? "On" : "Off"}</button></div>`;
  const canRename = !match && !inWar;
  panel(
    "Settings",
    `<section class="settingsGroup"><h3>Difficulty</h3>${difficultyPicker()}</section>
    <section class="settingsGroup"><h3>Sound &amp; display</h3>
      ${toggle("Sound", s.sound, "sound()")}
      ${s.sound ? '<div class="mixLevels">' + soundSliders() + '</div>' : ""}
      ${toggle("Arena lighting", s.lighting !== false, "s.lighting=s.lighting===false;save()")}
      ${toggle("Motion", s.motion, "s.motion=!s.motion;save()")}
    </section>
    <div class="row">
      ${canRename && !inLeague ? btn("Tutorial", "welcome()") : ""}
      ${btn(icon("book-open") + " How to play", "guide()")}
    </div>` +
    (canRename ? `<form class="renameForm" onsubmit="event.preventDefault();submitName()">
      <label for="teamName">Coven name</label>
      <input id="teamName" autocomplete="off" maxlength="18" required placeholder="Your Coven" value="${s.teamName || ""}">
      <button type="submit" class="btn gold">${s.teamName ? "Rename · " + fmt(renameCost) + " gold" : "Save"}</button>
      ${s.teamName ? "" : "<small>First name free · Renames cost " + fmt(renameCost) + " gold</small>"}
      <small role="alert" id="nameError"></small></form>
    <section class="settingsGroup"><h3>Game progress</h3>
      ${btn("New Game+ · Royal succession", "succession()")}
      <button class="btn resetSave" onclick="confirmNewGame()">Erase save &amp; start over…</button>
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
    localStorage.removeItem("astral-vow-1");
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
