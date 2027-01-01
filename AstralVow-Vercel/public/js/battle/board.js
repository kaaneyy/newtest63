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
    nodes += `<i class="${state}" title="Round ${r} · ${history || (match && r === war.round) ? war.clubs[r].name : "Battle"}">${history ? icon(history.win ? "check" : "x") : r === 7 ? icon("trophy") : r}</i>`;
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
        ? `<div class="rewardLine">${icon("gift")} ${prize ? "Carousel · " + heroes[prize.id].name + " · Lv " + prize.tier : r < war.round ? "Carousel complete" : "Free pick"}</div>`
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
        `<div class="scheduleLine ${r === war.round ? "current" : ""}"><small>${r}</small>${history || (match && r === war.round) ? face(club.leader) + "<b>" + club.name + "</b>" : "<b>Hidden rival</b>"}<span>${status}</span></div>`
      );
    })
    .join("");
  panel(
    "War schedule",
    `<div class="schedule">${list}</div>` +
      btn("Standings", "league()") +
      (match ? btn("Resume", "closePanel()", true) : ""),
  );
}
function leaderFace(m, id, side) {
  if (!m) return face(id);
  const captain = m.fighters.find((u) => u.side === side && u.id === id);
  return battleFace(captain || { id, side: side !== false });
}
function boardBanner(m, side) {
  const w = m ? m.war : inWar,
    club = w ? (side ? opponent() : me()) : null;
  if (!m && side && w && war.draftLog?.length)
    return `<button class="positionHelp draftHistory" onclick="draftHistory()">${icon("sparkles")} Auto log · ${war.draftLog.length}</button>`;
  if (!m && side)
    return `<button class="positionHelp" onclick="positionGuide()">${icon("compass")} <span>${autoEnabled() ? "Auto formation" : "Set formation"}</span></button>`;
  const name = club ? club.name : side ? m?.chapter?.rival ?? bots[s.bot] : teamName();
  const roster = club ? club.board : side ? m?.storyFoes ?? s.enemy : s.team;
  const id = club ? club.leader : roster[0];
  const chemistry = chemistryScore(roster);
  return `<button class="teamFlag ${side ? "foe" : ""}" onclick="openLineup(${side})" aria-label="View ${name} lineup, chemistry ${chemistry} out of 100">
 <span class="flagPortrait">${leaderFace(m, id, side)}</span>
 <span class="flagBody"><span><b>${name}</b><em class="chemMark" title="Chemistry">${icon("users-round")}${chemistry}/100</em><strong id="units${+side}">${m ? "" : icon("swords") + " " + fmt(club ? clubPower(club) : power())}</strong></span>
 ${m ? `<i><i id="life${+side}"></i></i>` : `<small>${club ? club.board.length + "/" + capacity(club) : s.team.length} deployed${!side && s.streak >= 2 ? '<em class="wandReady" title="' + streakText() + '">' + icon("wand-sparkles") + " " + (s.streak >= 3 ? "Boost" : "Ready") + "</em>" : ""}</small>`}
 </span></button>`;
}
// Keep every fighter inspectable even during a melee.
function battleRoster(m, side) {
  return `<div class="battleRoster ${side ? "foe" : ""}">${m.fighters
    .filter((u) => u.side === side)
    .map(
      (u) =>
        `<button id="fighterPin${u.k}" onclick="inspectArena(${u.k})" aria-label="Inspect ${side ? "rival" : "ally"} ${u.captain ? "captain " : ""}${u.h.name}, ${(u.rarity === 3 ? deadlyTier : summonTiers[u.rarity]).name}">${battleFace(u)}<i></i></button>`,
    )
    .join("")}</div>`;
}
function arenaHeader(m) {
  const w = m ? m.war : inWar;
  return `<div class="arenaHeader ${w ? "leagueMode" : "quickMode"}">
 <button class="boardIcon arenaBack" aria-label="${m ? "Pause battle" : "Go back"}" onclick="gameBack()">←</button>
 ${boardBanner(m, false)}
 <div class="stageHub">
 <div class="stageHeadline"><b>${w ? "Round " + war.round + " / 7" : inLeague ? "League" : m?.chapter ? "Story" : "Quick Duel"}</b>
 <small id="modeLabel">${m ? "Combat" : difficultyNames[w ? (war.difficulty ?? 1) : s.difficulty]}</small>
 ${m ? '<b id="secondsLeft"></b><span id="rosterCount"></span>' : ""}</div>
 ${w ? stageTrack() : ""}
 ${m ? '<div class="timeRail"><i id="battleTime"></i></div>' : ""}
 </div>
 ${boardBanner(m, true)}
 <button class="boardIcon" aria-label="${w ? "Standings" : m ? "Pause and battle guide" : "Set formation"}" onclick="${w ? "league()" : m ? "pauseBattle()" : "positionGuide()"}">${icon(w ? "trophy" : "circle-help")}</button>
 ${m ? battleRoster(m, false) + battleRoster(m, true) : ""}
 </div>`;
}
const crestIcons = ["sparkles", "sword", "flower-2", "moon", "zap", "shield"];
const synergyNames = factions;
function synergyRows(team, enemy = false) {
  return synergyNames
    .map((name, i) => {
      const n = traitCount(team, i),
        levels = i === 3 ? [1, 2] : [2, 3];
      if (!n) return "";
      return `<button class="traitLine trait${i} ${n >= levels[0] ? "enabled" : ""}" onclick="showTrait(${i},${enemy})" aria-label="${name}, ${n} deployed, thresholds ${levels.join(" and ")}">
    <i>${icon(crestIcons[i])}</i><strong>${n}</strong><span><b>${name}</b><small>${levels.map((l) => `<em class="${n >= l ? "met" : ""}">${l}</em>`).join(" <u>›</u> ")}</small></span>
   </button>`;
    })
    .join("");
}
// A missing portrait means absent from this side's board, regardless of ownership.
function showTrait(i, enemy = false, group = "trait") {
  if (match) match.paused = true;
  const club = inWar ? (enemy ? opponent() : me()) : null;
  const team = club ? club.board : enemy ? match?.storyFoes ?? s.enemy : s.team;
  const categories = {
    trait: { label: "Trait", values: (id) => heroes[id].traits },
    rank: { label: "Variant", values: (id) => (s.lv[id] ? [tierOf(id).name] : []) },
    race: { label: "Race", values: (id) => [heroes[id].race] },
    role: { label: "Role", values: (id) => [arenaRole(id)] },
  };
  if (enemy || club) delete categories.rank;
  const { label, values } = categories[group];
  const names = group === "trait" ? synergyNames : [...new Set(ids.flatMap(values))];
  const name = names[i];
  const members = ids.filter((id) => values(id).includes(name));
  const n = members.filter((id) => team.includes(id)).length;
  const levels = i === 3 ? [1, 2] : [2, 3];
  const rules =
    group === "trait"
      ? levels
          .map(
            (l) =>
              `<div class="bonusRule ${n >= l ? "met" : ""}">${icon(n >= l ? "check" : "lock")}<b>${l}</b><span>${traitBenefit(i, l)}</span><small>${n >= l ? "Active" : l - n + " more"}</small></div>`,
          )
          .join("")
      : "";
  const portraits = members
    .map((id) => {
      const active = team.includes(id);
      const unit = match?.fighters.find((u) => u.id === id && u.side === enemy);
      const status = active ? "Deployed" : club?.tiers[id] ? "In reserve" : "Missing";
      return `<div class="${active ? "deployed" : "missing"}">${unit ? battleFace(unit) : face(id)}<b>${unit ? battleName(unit) : heroes[id].name}</b><small>${status}</small><small>${arenaRole(id)}</small></div>`;
    })
    .join("");
  const tabs = Object.entries(categories)
    .map(
      ([key, item]) =>
        `<button aria-pressed="${key === group}" onclick="showTrait(0,${enemy},'${key}')">${item.label}</button>`,
    )
    .join("");
  panel(
    name + " · " + n + " deployed",
    `<div class="traitGuide"><div class="traitTabs">${tabs}</div>
    <select aria-label="Select ${label}" onchange="showTrait(+this.value,${enemy},'${group}')">${names.map((v, k) => `<option value="${k}" ${i === k ? "selected" : ""}>${v} · ${team.filter((id) => values(id).includes(v)).length} / ${ids.filter((id) => values(id).includes(v)).length}</option>`).join("")}</select>
    ${rules}<div class="traitRoster">${portraits}</div></div>` +
      (match ? btn("Resume", "closePanel()", true) : ""),
    "trait",
  );
}
function lineupRows(m, side) {
  const team = m
    ? m.fighters.filter((f) => f.side === side)
    : planTeam().map((id) => ({
        id,
        captain: id === (inWar ? me().leader : s.team[0]),
        tier: inWar ? me().tiers[id] : s.lv[id],
      }));
  return team
    .map(
      (
        u,
      ) => `<button class="unitLine ${m && u.hp <= 0 ? "fallen" : ""}" onclick="${m ? "inspectArena(" + u.k + ")" : inWar ? "inspect(" + u.id + "," + side + ")" : "profile(" + u.id + ")"}">
 ${m ? battleFace(u) : face(u.id)}
 <span><b>${u.captain ? "Captain · " : ""}${m ? battleName(u) : rarityName(u.id)}</b>${m ? `<i style="--remaining:${(100 * u.hp) / u.max}%"></i>` : `<small>${arenaRole(u.id)}${inLeague && !side ? " · " + icon("zap") + energyCount(u.id) : ""}</small>`}</span>
 <strong>${m ? (u.hp > 0 ? Math.ceil(u.hp) : "KO") : "Lv " + u.tier}</strong></button>`,
    )
    .join("");
}
function openLineup(side) {
  if (match) match.paused = true;
  const w = inWar;
  const club = w ? (side ? opponent() : me()) : null;
  const roster = club ? club.board : side ? match?.storyFoes ?? s.enemy : s.team;
  panel(
    club ? club.name : side ? match?.chapter?.rival ?? bots[s.bot] : teamName(),
    chemistrySummary(roster) +
      (!match && !side ? energyLink() : "") +
      `<div class="boardDrawer ${side ? "foe" : ""}">${lineupRows(match, side)}${synergyRows(roster, side)}</div>` +
      (match ? btn("Resume", "closePanel()", true) : ""),
  );
}
function leaderboard() {
  return `<aside class="arenaRail ladder">${arenaStash("side")}<button class="railTitle" onclick="league()">Standings ${icon("chevron-right")}</button>
 <div class="clanList">${standings()
   .map(
     (
       club,
       idx,
     ) => `<button class="clanRow ${club === me() ? "ownClan" : match && club === opponent() ? "vsClan" : ""}" onclick="${club !== me() || match ? "scoutClub(" + war.clubs.indexOf(club) + ")" : "league()"}" title="${club.name} · ${club.wins} wins">
 <small>${idx + 1}</small><i>${leaderFace(match, club.leader, club === me() ? false : club === opponent() ? true : null)}</i><span>${club.name}</span><b>${club.wins}W</b></button>`,
   )
   .join("")}</div>
 <button class="railLink" onclick="${match ? "roundMap()" : "rules()"}">${icon(match ? "compass" : "circle-help")}${match ? "Schedule" : "War guide"}</button></aside>`;
}
function scoutClub(j) {
  if (match) match.paused = true;
  const club = war.clubs[j];
  const name = (id) => {
    const unit = match?.fighters.find((u) => u.id === id && club === (u.side ? opponent() : me()));
    return unit ? battleName(unit) : heroes[id].name;
  };
  panel(
    club.name,
    scoutingGrid(club.board, club.board.map(id=>clubLevel(club,id)),club.leader,
        club === me() ? (match ? match.formation : s.auto ? autoFormation(club.board) : war.formation) : null, club !== me()) +
      chemistrySummary(club.board) +
      `<p>${club.wins} wins · ${fmt(club ? clubPower(club) : power())} power · ${club.margin} points</p>
 <div class="schedule">${club.board.map((id) => `<div class="scheduleLine">${face(id)}<b>${name(id)}</b><small>${arenaRole(id)}</small><span>Lv ${clubLevel(club, id)}</span></div>`).join("")}</div><p>${traitText(club.board)}</p>` +
      (match ? btn("Resume", "closePanel()", true) : ""),
  );
}
// A tap-only alternative to dragging, using the same swap and save rules.
function positionGuide() {
  const roster = planTeam();
  const slots = autoEnabled() ? autoFormation(roster) : manualSlots();
  const lanes = ["Back", "Middle", "Front"];
  const cells = Array.from({length: 9}, (_, i) => {
    const x = i % 3, y = Math.floor(i / 3);
    const occupant = roster.find(id => {
      const point = formationPoint(slots, slots[id]);
      return Math.hypot(point.x - x, point.y - y) < .55;
    });
    const label = occupant == null ? "Move here" : heroes[occupant].name;
    return `<button type="button" aria-label="${lanes[x]}, row ${y + 1}, ${label}" onclick="placeFighter(${i})">${label}</button>`;
  });
  panel(
    "Formation",
    `<p>Pick a fighter, then tap a space or teammate to swap.</p>
    <label class="formationChoice">Fighter<select id="movingFighter">
      ${roster.map(id => `<option value="${id}">${heroes[id].name} · ${arenaRole(id)}</option>`).join("")}
    </select></label>
    <div class="formationPicker">${lanes.map(lane => `<b>${lane}</b>`).join("")}${cells.join("")}</div>
    ${autoEnabled() ? "<p>Moving a fighter turns off Auto.</p>" : ""}
    <p>Keep ranged fighters and healers in back.</p>
    <small>Board · Tap to inspect. Drag or use arrows to move. Shift + arrows for bigger steps.</small>`,
  );
}
function placeFighter(cell) {
  const id = Number($("movingFighter").value);
  const roster = planTeam();
  const slots = autoEnabled() ? autoFormation(roster) : manualSlots();
  closePanel();
  movePiece(slots[id], {x: cell % 3, y: Math.floor(cell / 3)});
  document.querySelector('.pieceSlot[data-id="' + id + '"]')?.focus();
}
function boardRail() {
  const team = planTeam();
  const { score, attack = 0 } = chemistryBreakdown(team);
  return `<aside class="arenaRail synergyRail" aria-label="Synergies">
    <button class="railChem" onclick="openLineup(false)" aria-label="Team chemistry ${score} out of 100. View bonds">
      <span>Chemistry</span><b>${score}<small> / 100</small></b>
      <progress max="100" value="${score}"></progress>
      ${attack ? `<em class="${attack < 0 ? "debuff" : ""}">${attack > 0 ? "+" : ""}${attack}% ATK</em>` : ""}
    </button>${synergyRows(team)}</aside>`;
}
function arenaFrame(m) {
  const stage = m
    ? `<div id="playfield"><div id="caption" class="actionRibbon" role="status" hidden></div>
    <canvas id="gardenArt"></canvas><canvas id="battleArt"></canvas>
    <div id="finalCall" hidden></div>
    <button id="spell" class="castPrompt" hidden onpointerdown="cast()" onclick="cast()"></button>
  </div>`
    : planningField();
  return `<div class="arenaFrame">${arenaHeader(m)}<div class="boardBody">${inWar ? leaderboard() : ""}${stage}${boardRail()}
  ${inWar && !m ? `<button class="vaultBadge" onclick="rules()">${icon("trophy")}${crownStatus()}</button>` : ""}
  ${inWar && war.summary && !m ? `<button class="lastRound" onclick="lastWarSummary()" title="${war.note}">${icon("book-open")} Last battle</button>` : ""}</div>${inWar||inLeague?arenaStash(inWar?"bottom":"league"):""}</div>`;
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

function formationLabel(id) {
  return traitLabel(id) + " · " + arenaRole(id);
}
function planTeam() {
  return inWar ? me().board : s.team;
}
// Reuse each fighter's placement decision throughout a round, including
// draft previews, formation advice, toggling Auto off, and the opening frame.
function autoFormation(roster) {
  const owner = inWar ? war : s;
  if (owner.rotation?.win === false) return arenaFormation(roster, null);
  const round = inWar ? war.round : s.league.games;
  if (owner.autoPlacement?.round !== round) owner.autoPlacement = { round, ranks: {} };
  const ranks = owner.autoPlacement.ranks;
  return arenaFormation(roster, null, (id, count) => {
    const rank = (ranks[id] ??= autoRank(count));
    return Math.min(rank, count - 1);
  });
}
function manualSlots() {
  const owner = inWar ? war : s;
  owner.formation = arenaFormation(planTeam(), owner.formation || {});
  return owner.formation;
}
function planningField() {
  const roster = planTeam(),
    placements = autoEnabled() ? autoFormation(roster) : manualSlots();
  const bench = inWar ? ids.filter((i) => me().tiers[i] && !roster.includes(i)) : [];
  const positions = roster.map(id => {
    const slot = placements[id], {x,y} = formationPoint(placements,slot);
    const pos = `data-slot="${slot}" style="--col:${x};--row:${y};--delay:${-slot * 0.73}s"`;
    const loc = ["Back", "Middle", "Front"][Math.round(x)] + ", row " + (1 + Math.round(y));
    const grade = "Lv " + (inWar ? me().tiers[id] : s.lv[id]);
    return `<button class="pieceSlot" data-id="${id}" ${pos} title="${mood(id).name} · ${mood(id).text} · ${heroes[id].skill} · ${heroes[id].desc}" aria-label="${portraitLabel(id)}, ${grade}, ${formationLabel(id)}, ${loc}">
   <span class="miniature">${sprite(id)}</span>${id === (inWar ? me().leader : s.team[0]) ? '<i class="powCrown" title="Captain · POW!">' + icon("crown") + "</i>" : ""}
   <span class="pieceTag"><span><b>${rarityName(id)}</b><em>${grade}</em>${inWar||inLeague?relicBadge(id):""}</span><small>${formationLabel(id)}</small></span></button>`;
  }).join("");
  return `<div class="planningField ${inWar || inLeague ? "coachSpace" : ""} ${s.motion ? "moving" : ""}"><canvas id="gardenArt"></canvas><canvas id="draftArt"></canvas>
 <div class="formationGrid">${["Back", "Middle", "Front"].map((label, col) => `<div class="laneTitle" style="--col:${col}">${label}${col === 2 ? icon("chevron-right") : ""}</div>`).join("")}
 ${positions}</div>
 ${bench.length ? `<div class="benchStrip"><small>Reserve</small>${bench.map((id) => `<button data-reserve="${id}" onclick="inspect(${id})" title="${heroes[id].name}">${face(id)}</button>`).join("")}</div>` : ""}
 </div>`;
}
// Keep the existing canvas, buttons and idle animation clocks when only
// the controls change. An actual substitution or move needs a fresh board.
function refreshPlanSwitch() {
  const field = $("draftArt")?.parentElement;
  if (!field || (inWar && (!war || war.carousel || war.complete))) return false;
  const roster = planTeam();
  const slots = s.auto ? autoFormation(roster) : manualSlots();
  const pieces = field.querySelectorAll(".pieceSlot");
  if (
    pieces.length !== roster.length ||
    Array.from(pieces).some(el => {
      const slot = slots[el.dataset.id], p = formationPoint(slots,slot);
      return slot !== +el.dataset.slot || p.x !== +el.style.getPropertyValue("--col") ||
        p.y !== +el.style.getPropertyValue("--row");
    })
  )
    return false;
  const button = $("auto");
  button.setAttribute("aria-pressed", s.auto);
  button.querySelector(".switch").classList.toggle("on", s.auto);
  const label = field.closest(".arenaFrame").querySelector(".positionHelp:not(.draftHistory) span");
  if (label) label.textContent = s.auto ? "Auto formation" : "Set formation";
  field.querySelector(".draftNotice")?.remove();
  delete field.dataset.coached;
  field.querySelectorAll(".autoJoined").forEach((piece) => piece.classList.remove("autoJoined"));
  document.querySelectorAll(".autoTarget").forEach((card) => {
    card.classList.remove("autoTarget");
    delete card.dataset.plan;
  });
  const start = inWar ? $("roundStart") : $("actions").querySelector(".battle");
  start.innerHTML = icon("swords") + " Battle";
  return true;
}
function redrawPlan() {
  if (inWar) {
    warSave();
    paintWar();
  } else render();
}
function finePoint(x,y) {
  const step = n => Math.max(0, Math.min(2, Math.round(n * 16) / 16));
  return {x:step(x), y:step(y)};
}
function movePiece(from, point) {
  if (!point || match) return;
  const roster = planTeam();
  const owner = inWar ? war : s;
  const slots = autoEnabled() ? autoFormation(roster) : manualSlots();
  const id = roster.find(i => slots[i] === from);
  if (id === undefined) return;
  // A direct drop swaps both fighters. Nearby positions remain independent.
  const other = roster.find(i => {
    const p = formationPoint(slots, slots[i]);
    return i !== id && Math.hypot(p.x-point.x,p.y-point.y) < .55;
  });
  if (other !== undefined) {
    slots[id] = slots[other];
    slots[other] = from;
  } else {
    const nearest = Math.round(point.y)*3 + Math.round(point.x);
    const to = roster.some(i => slots[i] === nearest) ? from : nearest;
    slots[id] = to;
    const points = slots.points ??= {};
    delete points[from];
    points[to] = point;
  }
  owner.formation = slots;
  if (inWar || inLeague) s.auto = false;
  quickReady = false;
  delay = 0;
  redrawPlan();
  chime([440, 659]);
  const piece = document.querySelector('.pieceSlot[data-id="' + id + '"]');
  if (s.motion) piece?.animate([{ scale: 1.12, filter: "brightness(1.5)" }, { scale: 1 }], 210);
}
let draggingFormation = false;
function bindFormation() {
  draggingFormation = false;
  const grid = document.querySelector(".formationGrid");
  if (!grid) return;
  bindArenaStash(grid.closest(".arenaFrame"));
  let drag,
    ignoreClick = false;
  function destination(e) {
    const box = grid.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) return null;
    return finePoint(drag.col + 3*(e.clientX-drag.x)/box.width, drag.row + 3*(e.clientY-drag.y)/box.height);
  }
  grid.onpointerdown = (e) => {
    const b = e.target.closest(".pieceSlot");
    if (!b || drag || e.button !== 0) return;
    ignoreClick = false;
    b.setPointerCapture(e.pointerId);
    drag = { b, col:+b.style.getPropertyValue("--col"), row:+b.style.getPropertyValue("--row"), x: e.clientX, y: e.clientY, slot: +b.dataset.slot, pointer: e.pointerId };
    draggingFormation = true;
  };
  grid.onpointermove = (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!ignoreClick && Math.hypot(dx, dy) < 6) return;
    ignoreClick = true;
    grid.classList.add("placing");
    drag.b.classList.add("held");
    const p = destination(e);
    drag.b.style.setProperty("--col",p?.x ?? drag.col);
    drag.b.style.setProperty("--row",p?.y ?? drag.row);
  };
  function release(e) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const point = destination(e);
    const { b, slot, col, row } = drag;
    b.style.setProperty("--col",col);
    b.style.setProperty("--row",row);
    drag = null;
    draggingFormation = false;
    grid.classList.remove("placing");
    b.classList.remove("held");
    if (ignoreClick && e.type === "pointerup") movePiece(slot, point);
  }
  grid.onpointerup = grid.onpointercancel = grid.onlostpointercapture = release;
  grid.onclick = (e) => {
    if (ignoreClick && e.detail) return;
    const b = e.target.closest(".pieceSlot");
    if (b) inWar ? inspect(+b.dataset.id) : profile(+b.dataset.id);
  };
  grid.onkeydown = (e) => {
    const key = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
    const b = e.target.closest(".pieceSlot");
    if (!key || !b) return;
    e.preventDefault();
    const step = e.shiftKey ? 1 : 1/16;
    const x = +b.style.getPropertyValue("--col"), y = +b.style.getPropertyValue("--row");
    const point = finePoint(x + (Math.abs(key)===1 ? key*step : 0), y + (Math.abs(key)===3 ? key*step/3 : 0));
    if (point.x === x && point.y === y) return;
    movePiece(+b.dataset.slot, point);
    document.querySelector('.pieceSlot[data-id="' + b.dataset.id + '"]')?.focus();
  };
  drawPlanningBoard(performance.now(), true);
  const fighters = [...rosterForWarmup(false), ...rosterForWarmup(true)];
  warmPoses(fighters);
}
function rosterForWarmup(side) {
  const list = inWar ? (side ? opponent() : me()).board : side ? s.enemy : s.team;
  return list.map((id) => ({ id, side }));
}
function drawPlanningBoard(now, resize = false) {
  const canvas = $("draftArt");
  if (
    !canvas ||
    (!resize && canvas.sky === pictures.battle.naturalWidth && (!s.motion || now - canvas.stamp < 15))
  )
    return;
  const c = canvas.getContext("2d");
  if (resize || !canvas.size || canvas.sky !== pictures.battle.naturalWidth) {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2300000 / (width * height)));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    canvas.size = { width, height };
    canvas.sky = pictures.battle.naturalWidth;
    paintGardenLayer(canvas, width, height, ratio);
  }
  const { width, height } = canvas.size;
  canvas.stamp = now;
  c.clearRect(0, 0, width, height);
  drawGardenLights(c, width, height, s.motion ? now / 1000 : 0);
}

function draftSummary(event) {
  if (event.reroll)
    return {
      title: event.title || "Shop refreshed",
      detail: event.detail || "Four new offers · 2 coins",
    };
  const { id, from, to } = event;
  const name = heroes[id].name;
  return {
    title: event.title || name + (from ? " · Lv " + from + " → " + to : " · Lv 1"),
    detail:
      event.detail ||
      [
        event.free ? "Free pick" : event.cost + " coins",
        from ? passives[to] : "Recruited",
        event.reserve ? "Reserve" : "Deployed",
      ].join(" · "),
  };
}
function draftHistory() {
  const events = war.draftLog || [];
  panel(
    "Round " + war.round + " · Auto draft",
    events
      .slice()
      .reverse()
      .map((event) => {
        const action = draftSummary(event);
        return `<div class="mastery">${event.reroll ? icon("refresh-cw") : face(event.id)}<div><b>${action.title}</b><small>${action.detail}</small></div></div>`;
      })
      .join("") + btn("Formation guide", "positionGuide()"),
  );
}
function highlightDraft(event, index) {
  const field = document.querySelector("#war .planningField");
  if (!field) return;
  $("toast").hidden = true;
  const { title, detail } = draftSummary(event);
  const banner = document.createElement("div");
  banner.className = "draftNotice";
  banner.setAttribute("role", "status");
  banner.innerHTML = `${event.reroll ? icon("refresh-cw") : face(event.id)}<span><b>${title}</b><small>${detail}</small></span>`;
  field.append(banner);
  const card = $("war").querySelectorAll(".draft .offer")[index];
  const piece = field.querySelector('[data-id="' + event.id + '"]');
  const reserve = field.querySelector('[data-reserve="' + event.id + '"]');
  const color = event.from ? "#ffda75" : "#74ffdd";
  banner.style.setProperty("--noticeColor", color);
  if (event.reroll) {
    uiCue("refresh");
    return;
  }
  sample(event.from ? "steel" : "draw", 0.6, 1.38);
  uiCue("draft", event.to);
  if (!s.motion) return;
  banner.animate([{ opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1.05 }, { scale: 1 }], 280);
  card?.animate(
    [
      { filter: "brightness(2.8)", scale: 1.05 },
      { filter: "brightness(1)", scale: 1 },
    ],
    600,
  );
  if (!piece) {
    reserve?.animate([{ scale: 1.6, filter: "brightness(2)" }, { scale: 1 }], 650);
    return;
  }
  const target = piece.querySelector(".miniature");
  target.animate(
    [
      { filter: "brightness(1)" },
      { filter: "brightness(1.75) drop-shadow(0 0 12px " + color + ")", scale: 1.16 },
      { scale: 1 },
    ],
    { delay: 280, duration: 800 },
  );
  const r = target.getBoundingClientRect();
  if (card) {
    const from = card.getBoundingClientRect(),
      fly = document.createElement("div");
    fly.className = "draftFly";
    fly.innerHTML = face(event.id);
    $("war").append(fly);
    const dx = r.left + r.width / 2 - from.left - from.width / 2,
      dy = r.top + r.height / 2 - from.top - from.height / 2;
    fly.style.left = from.left + from.width / 2 + "px";
    fly.style.top = from.top + from.height / 2 + "px";
    fly.animate(
      [
        { transform: "scale(.6)" },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1.35)", offset: 0.84 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1.7)", opacity: 0 },
      ],
      500,
    ).onfinish = () => fly.remove();
  }
  const label = piece.querySelector("em");
  label.animate([{ color, scale: 1.7 }, { color, scale: 1.3 }, { scale: 1 }], {
    delay: 400,
    duration: 900,
  });
}
