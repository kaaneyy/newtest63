// Draft and combat share a stage track, team crests and a single board.
function stageTrack() {
  let nodes = "";
  for (let r = 1; r <= 7; r++) {
    if (isCarouselRound(r))
      nodes += `<i class="rewardNode ${r <= war.round ? "past" : ""}" title="Free pick before round ${r}">${icon("gift")}</i>`;
    const history = war.history?.[r];
    const state =
      r === war.round
        ? "current"
        : r > war.round
          ? ""
          : history
            ? history.win
              ? "won"
              : "lost"
            : "past";
    nodes += `<i class="${state}" title="Round ${r} · ${war.clubs[r].name}">${history ? icon(history.win ? "check" : "x") : r === 7 ? icon("trophy") : r}</i>`;
  }
  return `<button class="stageTrack" onclick="roundMap()" aria-label="War schedule, round ${war.round} of 7">${nodes}</button>`;
}
function roundMap() {
  if (match) match.paused = true;
  const list = war.clubs
    .slice(1)
    .map((club, j) => {
      const r = j + 1,
        history = war.history?.[r];
      const prize = war.picks?.[r];
      const reward = isCarouselRound(r)
        ? `<div class="rewardLine">${icon("gift")} ${prize ? "Carousel · " + heroes[prize.id].name + " · Tier " + prize.tier : r < war.round ? "Carousel complete" : "Free pick · Tier " + carouselTier(r) + "+"}</div>`
        : "";
      const status = history
        ? history.quit
          ? "Forfeit"
          : history.win
            ? "Victory"
            : "Defeat"
        : r < war.round
          ? "Complete"
          : r === war.round
            ? "Current"
            : "Upcoming";
      return (
        reward +
        `<div class="scheduleLine ${r === war.round ? "current" : ""}"><small>${r}</small>${face(club.leader)}<b>${club.name}</b><span>${status}</span></div>`
      );
    })
    .join("");
  panel(
    "War schedule",
    `<div class="schedule">${list}</div>` +
      btn("Standings", "league()") +
      btn(match ? "Resume" : "Back", "closePanel()", true),
  );
}
function boardBanner(m, side) {
  const w = !m || m.war,
    club = w ? (side ? opponent() : me()) : null;
  const name = club ? club.name : side ? bots[s.bot] : "Your Coven";
  const id = club ? club.leader : (side ? s.enemy : s.team)[0];
  return `<button class="teamFlag ${side ? "foe" : ""}" onclick="openLineup(${side})" aria-label="View ${name} lineup">
 <span class="flagPortrait">${face(id)}</span>
 <span class="flagBody"><span><b>${name}</b><strong id="units${+side}">${m ? "" : icon("swords") + " " + fmt(clubPower(club))}</strong></span>
 ${m ? `<i><i id="life${+side}"></i></i>` : `<small>${club.board.length}/${capacity(club)} deployed${!side && s.streak >= 2 ? '<em class="wandReady" title="' + streakText() + '">' + icon("wand-sparkles") + " " + (s.streak >= 3 ? "Boost" : "Ready") + "</em>" : ""}</small>`}
 </span></button>`;
}
function arenaHeader(m) {
  const w = !m || m.war;
  return `<div class="arenaHeader ${w ? "leagueMode" : "quickMode"}">
 <button class="boardIcon" aria-label="${m ? "Toggle arena sound" : "Home"}" onclick="${m ? "sound();this.innerHTML=icon(s.sound?'volume-2':'volume-x')" : "leaveWar()"}">${icon(m ? (s.sound ? "volume-2" : "volume-x") : "house")}</button>
 ${boardBanner(m, false)}
 <div class="stageHub">
 <div class="stageHeadline"><b>${w ? "Round " + war.round + " / 7" : "Quick Duel"}</b>
 <small id="modeLabel">${m ? "Combat" : "Planning"}</small>
 ${m ? '<b id="secondsLeft"></b><span id="rosterCount"></span>' : ""}</div>
 ${w ? stageTrack() : ""}
 ${m ? '<div class="timeRail"><i id="battleTime"></i></div>' : ""}
 </div>
 ${boardBanner(m, true)}
 <button class="boardIcon" aria-label="${w ? "Standings" : "Duel information"}" onclick="${w ? "league()" : "pauseBattle()"}">${icon(w ? "trophy" : "circle-help")}</button>
 </div>`;
}
const crestIcons = ["star", "sword", "flower-2"];
function synergyRows(c) {
  return factions
    .map((name, i) => {
      let count = c.board.filter((id) => traits[id] === name).length;
      return `<button class="traitLine trait${i} ${count >= 2 ? "enabled" : ""}" onclick="showTrait(${i},${c !== me()})">
  <i>${icon(crestIcons[i])}</i><span><b>${name}</b><small>${bonuses[i]}</small></span><strong>${count}<em>/2</em></strong></button>`;
    })
    .join("");
}
function showTrait(i, enemy) {
  if (match) match.paused = true;
  const club = enemy ? opponent() : me(),
    team = club.board,
    name = factions[i],
    members = ids.filter((id) => traits[id] === name);
  const n = members.filter((id) => team.includes(id)).length;
  panel(
    name + " synergy",
    `<p>${n >= 2 ? "Active" : "Deploy two " + name + " fighters"} · ${bonuses[i]} for the entire team</p><div class="traitRoster">${members.map((id) => `<div>${face(id)}<b>${heroes[id].name}</b><small>${team.includes(id) ? "Deployed" : club.tiers[id] ? "In reserve" : arenaRole(id)}</small></div>`).join("")}</div>` +
      btn(match ? "Resume" : "Back", "closePanel()", true),
  );
}
function lineupRows(m, side, drawer = false) {
  const team = m
    ? m.fighters.filter((f) => f.side === side)
    : (side ? opponent() : me()).board.map((id) => ({ id, tier: (side ? opponent() : me()).tiers[id] }));
  return team
    .map(
      (
        u,
      ) => `<button class="unitLine ${m && u.hp <= 0 ? "fallen" : ""}" ${drawer || !m ? "" : 'id="actor' + u.k + '"'} onclick="${m ? "inspectArena(" + u.k + ")" : "inspect(" + u.id + "," + side + ")"}">
 ${face(u.id)}
 <span><b>${heroes[u.id].name}</b>${m ? `<i style="--remaining:${(100 * u.hp) / u.max}%"></i>` : `<small>${arenaRole(u.id)}</small>`}</span>
 <strong>${m ? (u.hp > 0 ? Math.ceil(u.hp) : "KO") : "T" + u.tier}</strong></button>`,
    )
    .join("");
}
function openLineup(side) {
  if (match) match.paused = true;
  const w = !match || match.war;
  const club = w ? (side ? opponent() : me()) : null;
  panel(
    club ? club.name : side ? bots[s.bot] : "Your Coven",
    `<div class="boardDrawer ${side ? "foe" : ""}">${lineupRows(match, side, true)}${w ? synergyRows(club) : ""}</div>` +
      btn(match ? "Resume" : "Back", "closePanel()", true),
  );
}
function leaderboard() {
  return `<aside class="arenaRail ladder"><button class="railTitle" onclick="league()">Standings ${icon("chevron-right")}</button>
 <div class="clanList">${standings()
   .map(
     (
       club,
       idx,
     ) => `<button class="clanRow ${club === me() ? "ownClan" : club === opponent() ? "vsClan" : ""}" onclick="scoutClub(${war.clubs.indexOf(club)})">
 <small>${idx + 1}</small><i>${face(club.leader)}</i><span>${club.name}</span><b>${club.wins}W</b></button>`,
   )
   .join("")}</div>
 <button class="railLink" onclick="${match ? "roundMap()" : "rules()"}">${icon(match ? "compass" : "circle-help")}${match ? "Schedule" : "War guide"}</button></aside>`;
}
function scoutClub(j) {
  if (match) match.paused = true;
  const club = war.clubs[j];
  panel(
    club.name,
    `<p>${club.wins} wins · ${fmt(clubPower(club))} power · ${club.margin} points</p>
 <div class="schedule">${club.board.map((id) => `<div class="scheduleLine">${face(id)}<b>${heroes[id].name}</b><small>${arenaRole(id)}</small><span>Tier ${club.tiers[id]}</span></div>`).join("")}</div><p>${traitText(club.board)}</p>` +
      btn(match ? "Resume" : "Back", "closePanel()", true),
  );
}
function boardRail(m, side) {
  const w = !m || m.war;
  if (w && side) return leaderboard();
  return `<aside class="arenaRail ${side ? "foe" : ""}">
 ${w ? `<section><button class="railTitle" onclick="openLineup(false)">Synergies ${icon("chevron-right")}</button>${synergyRows(me())}</section>` : ""}
 <section><button class="railTitle" onclick="openLineup(${side})">${side ? "Rivals" : "Your squad"} ${icon("chevron-right")}</button>
 ${lineupRows(m, side)}</section>
 ${w && war.lastReport && !m ? `<button class="railLink" onclick="lastWarReport()">${icon("chart-no-axes-column")} Last battle</button>` : ""}
 </aside>`;
}
function arenaFrame(m) {
  const stage = m
    ? `<div id="playfield">
    <canvas id="battleArt"></canvas>
    <div id="caption" class="actionRibbon" role="status"></div>
    <div id="finalCall" hidden></div>
    <button id="spell" class="castPrompt" hidden onpointerdown="cast()" onclick="cast()"></button>
  </div>`
    : planningField();
  return `<div class="arenaFrame">${arenaHeader(m)}<div class="boardBody">${boardRail(m, false)}${stage}${boardRail(m, true)}</div></div>`;
}
function inspectBoardAt(e) {
  if (!match || match.paused || e.target.closest("button")) return;
  const box = $("battleArt").getBoundingClientRect(),
    x = e.clientX - box.left,
    y = e.clientY - box.top;
  const nearby = [...match.actors.values()]
    .filter((d) => d.u.hp > 0)
    .map((d) => ({ k: d.u.k, distance: Math.hypot(x - d.px, y - d.py + 0.43 * d.z) / d.z }))
    .sort((a, b) => a.distance - b.distance)[0];
  if (nearby?.distance < 0.47) inspectArena(nearby.k);
}

// For a consistent transition into combat, put melee units closest to the center.
const startingSpots = [
  [],
  [[29, 65]],
  [
    [20, 47],
    [34, 73],
  ],
  [
    [19, 40],
    [34, 60],
    [19, 82],
  ],
  [
    [19, 36],
    [34, 49],
    [19, 69],
    [34, 83],
  ],
  [
    [18, 31],
    [34, 44],
    [18, 57],
    [34, 72],
    [18, 84],
  ],
];
function formation(c) {
  const rival = c !== me(),
    spots = startingSpots[capacity(c)];
  const members = c.board.slice().sort((a, b) => Number(frontline(a)) - Number(frontline(b)));
  return spots
    .map(([x, y], index) => {
      const id = members.length ? (x >= 29 ? members.pop() : members.shift()) : undefined;
      const title = id === undefined ? "Draft ally" : heroes[id].name;
      const style = `--x:${rival ? 100 - x : x}%;--y:${y}%;--delay:${index * -0.71}s`;
      if (id === undefined)
        return rival
          ? ""
          : `<button data-slots="${spots.length}" style="${style}" class="pieceSlot openPiece" onclick="${Object.keys(c.tiers).length > c.board.length ? "reserve()" : "toast('Tap a card below to recruit')"}">${icon("plus")}<span>Draft ally</span></button>`;
      return `<button data-slots="${spots.length}" class="pieceSlot ${rival ? "foe" : ""}" onclick="inspect(${id},${rival})" style="${style};--tier:${tints[c.tiers[id]]}" aria-label="Inspect ${title}, tier ${c.tiers[id]}">
    ${sprite(id)}<span class="pieceTag">${id === c.leader ? icon("crown") : ""}${title}<b>${icon("star")}${c.tiers[id]}</b></span>
   </button>`;
    })
    .join("");
}
function planningField() {
  const bench = ids.filter((i) => me().tiers[i] && !me().board.includes(i));
  const hint = me().board.length < capacity(me()) ? "Draft an ally below" : "Tap a fighter to inspect";
  const note = war.lastReport
    ? `<button class="lastRound" onclick="lastWarReport()">${icon("chart-no-axes-column")}${war.note}</button>`
    : '<span class="lastRound">' + icon("sparkles") + " " + hint + "</span>";
  return `<div class="planningField ${s.motion ? "moving" : ""}"><canvas id="draftArt"></canvas>
  ${formation(me())}${formation(opponent())}
  ${note}
  ${bench.length ? `<div class="benchStrip"><small>Reserve</small>${bench.map((id) => `<button onclick="inspect(${id})" title="${heroes[id].name}">${face(id)}</button>`).join("")}</div>` : ""}
 </div>`;
}
function drawPlanningBoard(now, resize = false) {
  const canvas = $("draftArt");
  if (!canvas || (!resize && (!s.motion || now - canvas.stamp < 50))) return;
  const c = canvas.getContext("2d");
  if (resize || !canvas.size) {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2300000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    canvas.size = { width, height };
  }
  const { width, height } = canvas.size;
  canvas.stamp = now;
  drawBoardBackground(c, width, height, s.motion ? now / 1000 : 0);
}
