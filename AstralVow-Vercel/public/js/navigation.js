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
  const bonus = owned.reduce((n, i) => n + (s.lv[i] < 40 ? bonusReps(i) : 0), 0);
  const tags = [
    s.friends.some((a, i) => s.lv[i] && a.memory != null)
      ? "NEW STORY"
      : visits
        ? visits + " VISITS"
        : "",
    war && !war.complete
      ? "ROUND " + war.round
      : war?.complete
        ? "RESULTS"
        : s.league.qualified
          ? "CROWN CUP"
          : s.league.games + "/3 PLAYED",
    owned.some((i) => !s.energy[i])
      ? "NECTAR"
      : s.league.marks >= 3
        ? "TRADE MARKS"
        : s.gifts.some(Boolean)
          ? "GIFTS"
          : s.gold >= 900
            ? "RUNES"
            : "",
    bonus ? bonus + " XP BOOSTS" : "",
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
    ["Kingdom Castle", "crown", "castle()", 50, 29, 51, 26, "#bd7528"],
    ["Arena", "swords", "s.league.qualified?tournamentGate():leagueHub()", 19, 50, 21, 46, "#c0484c"],
    ["Store", "store", "market()", 81, 51, 81, 49, "#268785"],
    ["Training", "target", "training()", 25, 84, 25, 82, "#347676"],
    ["Summon", "sparkles", "summon()", 76, 84, 79, 81, "#8046be"],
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
    "Master Sorcerer",
    "<p>Play three League matches to qualify for the Crown Tournament and Quick Duel. Summon fighters in town or earn a random fighter on League promotion. Trade three marks for a rune. Each permanent level costs two runes. Relaxed rivals take longer to react. Expert rivals hunt vulnerable targets and draft for synergies.</p><p>Drag melee fighters to the right and ranged fighters to the left. Auto plans your formation in League and drafts in tournaments. Quick Duel keeps you in charge of positioning, fields and wand casts. Gold bars charge regular spells. Only captains charge the violet POW! meter through damage and healing. Each side can cast once. Your first fighter leads outside the tournament. Choose a board field with keys 1–4 or tap. Fields last five seconds. Each team gets two casts with a shared 20-second cooldown.</p><p>Train each fighter in the Training Grounds for permanent League and Quick Duel levels. Tournament levels reset to 1 with each new run. Playing together and visiting the castle lift spirits. Occasional conversations unlock keepsakes. Energy refills five hours after the first spend. Progress saves locally.</p>" +
      btn("Back", "gameBack()", true),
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
function landing() {
  refreshLandmarks();
  let active = war && !war.complete;
  const l = s.league;
  $("atrium").innerHTML = `<div class="heroArt"></div><div class="gate">
 <div class="eyebrow">${active ? "Crown Tournament · " + difficultyNames[war.difficulty ?? 1] + " · Round " + war.round + " / 7" : s.teamName || "Season I · Moonveil"}</div><h1>${active ? "Crown Cup" : "Star League"}</h1>
 <div class="lead">${active ? crownStatus() : l.qualified ? "Recruit allies and master their abilities." : l.games + " / 3 League placements to unlock all modes"}</div>
 <div class="records">${[
   ["trophy", s.rating, "Rating"],
   ["swords", s.wins, "Wins"],
   ["sparkles", l.marks, "Marks"],
 ]
   .map(([ic, n, label]) => `<span>${icon(ic)}${fmt(n)}<small>${label}</small></span>`)
   .join("<i></i>")}</div>
 <div class="gateBtns"><button class="gold primary launch" onclick="leagueHub()">${icon("swords")} League</button>
 <button class="secondary" onclick="tournamentGate()">${icon(l.qualified ? "trophy" : "lock")}${active ? "Resume" : war?.complete ? "Results" : "Tournament"}</button>
 <button class="secondary" onclick="openDuel()">${l.qualified ? "" : icon("lock")}Quick Duel</button></div>${encounterLink()}</div>`;
  let showHome = !$("game").classList.contains("home") || $("game").classList.contains("map");
  $("nav").innerHTML = [
    [showHome ? "Home" : "Town", showHome ? "homePage()" : "openMap()", 0],
    ["Coven", "team()", 2],
    ["Rankings", "ranks()", 5],
  ]
    .map(
      ([name, action, art]) =>
        `<button onclick="${action}"><span class="navArt" style="--at:${(art % 3) * 50}% ${art > 2 ? 100 : 0}%"></span>${name}</button>`,
    )
    .join("");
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
  stopVoice();
  const open = reopen || { team: () => team(), settings, league: leagueHub, summon, castle }[key];
  const id = key || title;
  if (currentView && currentView.id !== id && currentView.open) {
    pathStack.push({ ...currentView, top: $("panel").scrollTop });
  }
  const prior = pathStack.findIndex((v) => v.id === id);
  if (prior >= 0) pathStack.length = prior;
  currentView = { id, open };
  const top = key === modal && ["league", "settings", "team"].includes(key) ? $("panel").scrollTop : 0;
  $("toast").hidden = true;
  modal = key;
  $("shade").hidden = false;
  $("panel").innerHTML =
    '<div class="stack"><div class="row between"><button class="returnBtn" aria-label="Go back" onclick="gameBack()">← Back</button><h2>' +
    title +
    '</h2><button aria-label="Close" class="circle" onclick="closePanel()">' +
    icon("x") +
    "</button></div>" +
    body +
    "</div>";
  const sheet = $("panel");
  const fighter = sheet.querySelector?.("[data-fighter]");
  if (fighter) sheet.style.setProperty("--fighter", heroes[fighter.dataset.fighter].color);
  else sheet.style?.removeProperty("--fighter");
  sheet.scrollTop = top;
  checkEnergy();
}
function closePanel() {
  stopVoice();
  currentView = null;
  pathStack = [];
  if (match) match.paused = false;
  modal = "";
  $("shade").hidden = true;
}

function settings() {
  panel(
    "Settings",
    `<form class="renameForm" onsubmit="event.preventDefault();submitName()">
    <label for="teamName">Team name</label><small>${s.teamName ? "Change for " + fmt(renameCost) + " gold" : "First name free · Later changes cost " + fmt(renameCost) + " gold"}</small>
    <input id="teamName" autocomplete="off" maxlength="18" required placeholder="Your Coven" value="${s.teamName || ""}">
    <button type="submit" class="btn gold">${s.teamName ? "Rename · " + fmt(renameCost) + " gold" : "Name team"}</button>
    <small role="alert" id="nameError"></small></form>` +
      "<small>Opponent difficulty · applies to new matches and tournaments</small>" +
      difficultyPicker() +
      '<div class="row between item">Game audio' +
      btn(s.sound ? "On" : "Off", "sound();settings()") +
      "</div>" +
      soundSliders() +
      '<div class="row between item">Arena lighting' +
      btn(s.lighting !== false ? "On" : "Off", "s.lighting=s.lighting===false;save();settings()") +
      '</div><div class="row between item">Motion &amp; sparks' +
      btn(s.motion ? "On" : "Off", "s.motion=!s.motion;save();settings()") +
      "</div>" +
      btn("Meet your guide", "welcome()") +
      btn(icon("book-open") + " How to play", "guide()") +
      (!match && !inWar ? btn("New game", "confirmNewGame()") : "") +
      "<small>Astral Vow • Offline edition • All purchases use earned currency.</small>",
    "settings",
  );
}
function confirmNewGame() {
  if (match || inWar || modal !== "settings") return;
  panel(
    "Start a new game?",
    "<p>This permanently erases your coven, recruits, currency, rankings, tournament and settings on this device. You’ll return to the guide with two starting fighters.</p>" +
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
