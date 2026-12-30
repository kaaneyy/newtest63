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
    `<p><b>League</b> · Play three matches to unlock Quick Duel and tournaments. Recruit fighters through summons or crystal packs.</p>
    <p><b>Formation</b> · Drag melee fighters forward and ranged fighters back. Auto builds League teams and drafts.</p>
    <p><b>War bonds</b> · Each allied pair gives +6 chemistry and +4% team attack. Rival pairs subtract the same amount. Opposing effects cancel, capped at two pairs.</p>
    <p><b>Spells</b> · Gold charges a spell. Violet charges the captain’s POW! through damage and healing, once per team.</p>
    <p><b>Fields</b> · Tap a card or press 1–4. Two casts per team, 5s duration, 20s cooldown.</p>
    <p><b>Training</b> · Pay gold for offline lessons. Each rune adds 10% of a level during training. Reach levels 10 and 20 with every recruited hero to unlock more slots. Tournament levels start at 1.</p>
    <p><b>Jobs</b> · Claim daily rewards before midnight UTC. Find the Vault in the Castle for discoveries at levels 1, 5, 12 and 20.</p>
    <p><b>Crown Tournament</b> · Two entries per day, refreshed at midnight UTC. Pick a captain to enter. Resume free.</p>
    <p><b>Recovery</b> · Each fight uses 1 battle energy. Only League costs 1 stamina per fighter. Tap the lightning bolt to check recovery or use Moon Nectar.</p>`,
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
function arenaArt(storm) {
  const sparks = Array.from({length:24}, (_,i) =>
    `<circle cx="${(i*137+12)%600}" cy="${(i*71+3)%180}" r="${1+i%3*.5}"/>`).join("");
  const burst = Array.from({length:20}, (_,i) =>
    `<path transform="rotate(${18*i})" d="M0 -9V-${28+i%3*8} m0 -6v-3"/>`).join("");
  const flames = Array.from({length:14}, (_,i) =>
    `<path transform="translate(${i*46} 185) scale(1 ${.35+Math.abs(i-6.5)*.12})" d="M-40 0 Q-16 -15 -24 -58 Q-16 -35 -8 -33 C-23 -74 16 -75 10 -116 C37 -76 -3 -57 14 -36 L28 -62 Q23 -27 50 0Z"/>`).join("");
  return `<svg aria-hidden="true" class="arenaArt" viewBox="0 0 600 180" preserveAspectRatio="none">
    ${storm ? `<g class="bolts" fill="none" stroke="#fff4ff" stroke-width="3">
      <path d="M63 -5L109 38 83 37 138 96 116 60 136 62 76 -5 M550 -5L494 49 519 42 461 113 498 56 474 62 530 -5"/>
      <path stroke-width="1" d="M110 67L67 75 21 121 M498 45L555 74 584 119 M493 75L540 96 558 139"/>
    </g>
    <g stroke="#ffbdff" stroke-width="2" transform="translate(184 47)"><g class="burst">${burst}</g></g>
    <g stroke="#c5eaff" stroke-width="2" transform="translate(425 95)"><g class="burst late">${burst}</g></g>`
    : `<g class="flames" fill="#ff4616">${flames}</g>
      <g transform="translate(14 80) scale(1 .56)" fill="#ffbc39">${flames}</g>`}
    <g class="embers" fill="${storm?"#fff":"#ffcc83"}">${sparks}</g>
  </svg>`;
}
function arenaHub() {
  const l = s.league, left = crownRemaining();
  const status = !l.qualified ? `Unlock after 3 League matches · ${l.games}/3`
    : war?.complete ? "View results" : war ? "Resume round " + war.round + "/7"
    : left + "/" + crownLimit + " entries left today";
  panel("Arena", `<div class="arenaChoices" data-motion="${s.motion}">
    <button onclick="leagueHub()">${arenaArt(false)}${icon("shield")}<span>League<small>${divisionLabel()} · ${fmt(l.marks)} marks</small></span>${icon("chevron-right")}</button>
    <button onclick="tournamentGate()" ${l.qualified?"":"disabled"}>${arenaArt(true)}${icon("trophy")}<span>Tournament ${entryDots()}<small>${status}</small></span>${icon(l.qualified?"chevron-right":"lock")}</button>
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
        <small>${stage}</small>
      </div>
      <div id="pipDesk">${globalThis.pipLink?.() || ""}</div>
    </div>
    <div class="modeRail" role="group" aria-label="Battle modes">
      <button onclick="leagueHub()">${icon("shield")} League${division}</button>
      <button onclick="tournamentGate()">${icon("trophy")} Tournament${entryDots()}${lock}</button>
      <button title="Quick Duel" aria-label="Quick Duel" onclick="openDuel()">${icon("swords")}${lock}</button>
    </div>`;
  let showHome = !$("game").classList.contains("home") || $("game").classList.contains("map");
  const jobs = dailyBadge();
  $("nav").innerHTML = [
    [showHome ? "Home" : "Town", showHome ? "homePage()" : "openMap()", 0],
    ["Coven", "team()", 2],
    ["Jobs", "openDaily()", 4, "jobsBadge"],
    ["Vault", "openVault()", 1, "vaultBadgeNav"],
    ["Rankings", "ranks()", 5],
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
function moreMenu() {
  panel(
    "Moonveil",
    '<div class="grid">' +
      ["Town", "Store", "Training", "Rankings", "Quick duel", "Settings"]
        .map((n, i) =>
          btn(n, ["go(true)", "market()", "training()", "ranks()", "openDuel()", "settings()"][i]),
        )
        .join("") +
      "</div>",
  );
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
function gameBack() {
  if (!$("shade").hidden) {
    const prev = pathStack.pop();
    if (!prev) return closePanel();
    currentView = null;
    prev.open();
    $("panel").scrollTop = prev.top;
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
  if (currentView && currentView.id !== id && currentView.open && id !== "rolling") {
    pathStack.push({ ...currentView, top: $("panel").scrollTop });
  }
  const prior = pathStack.findIndex((v) => v.id === id);
  if (prior >= 0) pathStack.length = prior;
  currentView = { id, open };
  const top = key === modal && ["league", "settings", "team"].includes(key) ? $("panel").scrollTop : 0;
  $("toast").hidden = true;
  modal = key;
  if ($("shade").dataset) $("shade").dataset.area = id;
  $("shade").hidden = false;
  $("panel").innerHTML =
    '<div class="stack"><div class="row between"><button class="returnBtn" aria-label="Go back" onclick="gameBack()">← Back</button><h2>' +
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
  globalThis.refreshPip?.();
  if (leavingResult) globalThis.audienceDue?.();
}

function settings() {
  panel(
    "Settings",
    `<form class="renameForm" onsubmit="event.preventDefault();submitName()">
    <label for="teamName">Coven name</label>${s.teamName ? "" : `<small>Free · Renames cost ${fmt(renameCost)} gold</small>`}
    <input id="teamName" autocomplete="off" maxlength="18" required placeholder="Your Coven" value="${s.teamName || ""}">
    <button type="submit" class="btn gold">${s.teamName ? "Rename · " + fmt(renameCost) + " gold" : "Save"}</button>
    <small role="alert" id="nameError"></small></form>` +
      "<small>Difficulty</small>" +
      difficultyPicker() +
      '<div class="row between item">Sound' +
      btn(s.sound ? "On" : "Off", "sound();settings()") +
      "</div>" +
      (s.sound ? `<div class="mixLevels">${soundSliders()}</div>` : "") +
      '<div class="row between item">Arena lighting' +
      btn(s.lighting !== false ? "On" : "Off", "s.lighting=s.lighting===false;save();settings()") +
      '</div><div class="row between item">Motion' +
      btn(s.motion ? "On" : "Off", "s.motion=!s.motion;save();settings()") +
      "</div>" +
      '<div class="row">' +
      (!match && !inLeague && !inWar ? btn("Tutorial", "welcome()") : "") +
      btn(icon("book-open") + " How to play", "guide()") +
      "</div>" +
      (!match && !inWar ? btn("New Game+ · Royal succession", "succession()", true) : "") +
      (!match && !inWar ? btn("New game", "confirmNewGame()") : ""),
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
