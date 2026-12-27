function go(town) {
  if (match) return;
  closePanel();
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
function townMap() {
  let places = [
    ["Kingdom Castle", "crown", "castle()", 50, 29, 51, 26, "#bd7528"],
    ["Arena", "swords", "warHome()", 19, 50, 21, 46, "#c0484c"],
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
        "</button>",
    )
    .join("");
}
function guide() {
  panel(
    "Master Sorcerer",
    "<p>Enter Arena to start a tournament, pick Quick Duel for a single fight, or open Town to explore. Visit each sorceress in the castle. Her likes and dislikes give clues to her two stories. Improve your best score to earn bond and currency. Three good choices earn a rune and a permanent +3% HP and attack for her. Train once per ally daily or summon new allies with crystals.</p><p>Arena War pits your captain against seven bot teams. Recruit from four cards per round. Pair matching traits and move a durable fighter to the lead. For classic duels open Coven and choose Compare teams. Tap a card to command your next fighter. Tap Guard when it lights up to parry an incoming attack. Chain three orders for a special skill. Auto plays the cards for you. Use the speed button to change the pace.</p><p>Win twice in a row to unlock one timed spell next match. Three or more wins empower it. Tap once or enable Auto. Losing or forfeiting breaks your streak.</p><p>Battle spends 1 energy per participant. All energy refills five hours after the first spend. Progress saves locally when available.</p>" +
      btn("Back", "closePanel()", true),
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
  let active = war && !war.complete;
  let lead = active
    ? "Round " + war.round + " of 7  ·  vs. " + opponent().name
    : "Build your coven. Challenge seven rival teams.";
  let rec = (n, v, label) => "<span>" + icon(n) + fmt(v) + "<small>" + label + "</small></span>";
  $("atrium").innerHTML =
    '<div class="heroArt"></div><div class="gate"><div class="eyebrow">Moonveil Championship</div><h1>Arena War</h1><div class="lead">' +
    lead +
    '</div><div class="records">' +
    rec("trophy", s.rating, "Rating") +
    "<i></i>" +
    rec("swords", s.wins, "Wins") +
    "<i></i>" +
    rec("flame", s.streak, "Streak") +
    '</div><div class="gateBtns"><button class="gold primary launch" onclick="warHome()">' +
    icon("swords") +
    (active ? "Resume War" : war?.complete ? "War Results" : "Enter Arena") +
    '</button><button class="secondary" onclick="go(false)">Quick Duel</button></div></div>';
  let showHome = !$("game").classList.contains("home") || $("game").classList.contains("map");
  $("nav").innerHTML = [showHome ? "Home" : "Town", "Castle", "Coven", "Summon", "Store", "Rankings"]
    .map(
      (name, i) =>
        '<button onclick="' +
        [showHome ? "homePage()" : "openMap()", "castle()", "team()", "summon()", "market()", "ranks()"][
          i
        ] +
        '"><span class="navArt" style="--at:' +
        (i % 3) * 50 +
        "% " +
        (i > 2 ? 100 : 0) +
        '%"></span>' +
        name +
        "</button>",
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
  let narrow = innerWidth <= innerHeight,
    coords = narrow
      ? [
          [17, 45],
          [34, 61],
          [16, 78],
        ]
      : [
          [13, 44],
          [36, 58],
          [20, 76],
        ];
  let out = '<button id="vs" aria-label="Compare teams" onclick="compare()">VS</button>';
  for (let r of [0, 1]) {
    let team = r ? s.enemy : s.team,
      cl = "side " + (r ? "red" : "");
    out +=
      '<button onclick="compare()" class="ribbon ' +
      cl +
      '"><span class="crest">' +
      icon(r ? "flame" : "sparkles") +
      "</span><span><b>" +
      (r ? bots[s.bot] : "Your Coven") +
      '</b><span class="power">' +
      icon("swords") +
      fmt(power(r)) +
      "</span></span></button>";
    team.forEach((i, j) => {
      let [x, y] = coords[j],
        h = heroes[i],
        k = r * 3 + j;
      out +=
        '<button id="f' +
        k +
        '" class="fighter ' +
        cl +
        (j === 1 ? " front" : "") +
        '" style="--x:' +
        (r ? 100 - x : x) +
        "%;--y:" +
        y +
        "%;--delay:-" +
        k * 0.47 +
        's" onclick="profile(' +
        i +
        "," +
        (r ? j : -1) +
        ')"><span class="ring"></span>' +
        sprite(i) +
        '<span class="plate"><small>Lv.' +
        (r ? s.levels[j] : s.lv[i]) +
        "</small>" +
        h.name +
        '<span class="hp"><i id="hp' +
        k +
        '"></i></span></span></button>';
    });
  }
  $("field").innerHTML = out;
  landing();
  controls();
}
function moreMenu() {
  panel(
    "Moonveil",
    '<div class="grid">' +
      ["Town", "Store", "Training", "Rankings", "Quick duel", "Settings"]
        .map((n, i) =>
          btn(n, ["go(true)", "market()", "training()", "ranks()", "go(false)", "settings()"][i]),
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
    (match
      ? btn(icon("pause") + " Pause", "pauseBattle()") +
        '<button class="battle gold" id="spell" hidden onpointerdown="cast()" onclick="cast()"></button><div class="row" id="signal">' +
        (s.streak >= 2
          ? icon("wand-sparkles") + (s.streak >= 3 ? " Empowered" : " Ready")
          : "Win streak · " + s.streak + "/2") +
        "</div>"
      : btn(icon("users-round") + " Edit Team", "team()") +
        '<button class="battle gold" onclick="start()">' +
        icon("swords") +
        " Battle</button>") +
    '<button class="btn" id="auto" onclick="auto()">Auto <span class="switch ' +
    (s.auto ? "on" : "") +
    '"></span></button>';
}
function panel(title, body, key = "") {
  $("toast").hidden = true;
  modal = key;
  $("shade").hidden = false;
  $("panel").innerHTML =
    '<div class="stack"><div class="row between"><h2>' +
    title +
    '</h2><button aria-label="Close" class="circle" onclick="closePanel()">' +
    icon("x") +
    "</button></div>" +
    body +
    "</div>";
  $("panel").scrollTop = 0;
  checkEnergy();
}
function closePanel() {
  if (match) match.paused = false;
  modal = "";
  $("shade").hidden = true;
}

function settings() {
  panel(
    "Settings",
    '<div class="row between item">Sound effects' +
      btn(s.sound ? "On" : "Off", "sound();settings()") +
      '</div><div class="row between item">Arena lighting' +
      btn(s.lighting !== false ? "On" : "Off", "s.lighting=s.lighting===false;save();settings()") +
      '</div><div class="row between item">Motion &amp; sparks' +
      btn(s.motion ? "On" : "Off", "s.motion=!s.motion;save();settings()") +
      "</div>" +
      btn(icon("book-open") + " How to play", "guide()") +
      "<small>Astral Vow • Offline edition • All purchases use earned currency.</small>",
  );
}
