function squadStrip(m, side) {
  const name = side ? (m.war ? opponent().name : bots[s.bot]) : "Your Coven",
    index = +side;
  const group = m.fighters.filter((f) => f.side === side);
  return `<div class="squadStrip ${side ? "rivalStrip" : ""}">
    <div class="sideTitle"><b>${name}</b><small id="units${index}"></small></div>
    <div class="teamStrip"><i id="life${index}"></i></div>
    <div class="teamFaces">${group.map((u) => `<button title="${u.h.name} · ${u.role}" aria-label="Inspect ${u.h.name}" id="actor${u.k}" onclick="inspectArena(${u.k})">${face(u.id)}<i></i></button>`).join("")}</div>
   </div>`;
}

function launchScene() {
  let m = match;
  if (!m || m.ctx) return;
  $("toast").hidden = true;
  $("field").replaceChildren();
  $("actions").replaceChildren();
  $("war").replaceChildren();
  initArena(m);
  Object.assign(m, {
    readyAt: m.tactics[0].readyAt,
    lockUntil: 0,
    ordersUsed: 0,
    acc: 0,
    nextAuto: 1.3,
    casts: 0,
    prompt: 0,
    offerAt: s.streak >= 2 ? 2.8 + Math.random() * 3.3 : Infinity,
    nextHUD: 0,
    soundTimes: {},
    noticeUntil: 0,
    priority: 0,
    paused: false,
    emit: (e) => onArenaEvent(m, e),
  });
  $("live").innerHTML = `
  <div class="scoreboard">
    ${squadStrip(m, false)}
    <div class="matchClock"><small id="modeLabel">${m.war ? "Round " + war.round + "/7" : "Ranked"}</small>
      <b id="secondsLeft"></b><span id="rosterCount"></span>
    </div>${squadStrip(m, true)}
  </div>
  <div id="playfield">
    <canvas id="battleArt"></canvas>
    <div id="caption" class="actionRibbon" role="status"></div>
    <div id="finalCall" hidden></div>
    <button id="spell" class="castPrompt" hidden onpointerdown="cast()" onclick="cast()"></button>
  </div>
  <section id="combatDock">
   <div class="matchTools">
    <button aria-label="Pause" onclick="pauseBattle()">${icon("pause")}</button>
    <button aria-label="Playback speed" id="pace" onclick="pace()">${s.speed}×</button>
    <button aria-label="Battle report" onclick="openReport()">${icon("chart-no-axes-column")}</button>
    <div id="commentary"></div>
    <button id="auto" onclick="auto()">Auto <span class="switch"></span></button>
   </div>
   <div id="commands">${battleCards()}</div>
  </section>`;
  m.ctx = $("battleArt").getContext("2d");
  sizeScene();
  watchHUD();
  statusHUD(m);
  cardsHUD();
  drawScene();
  let ally = m.fighters.find((u) => !u.side),
    foe = m.fighters.find((u) => u.side);
  let lines = banter(ally.id, foe.id);
  m.quotes = [
    [ally, lines[0]],
    [foe, lines[1]],
  ];
  playNotice(
    m,
    icon("swords") + " " + (m.war ? "Arena War · Round " + war.round : "Quick Duel"),
    "#ffe1a0",
    1.55,
    2,
  );
}
function watchHUD() {
  const b = $("auto");
  if (!match || !b) return;
  b.setAttribute("aria-pressed", s.auto);
  b.querySelector("span").classList.toggle("on", s.auto);
  $("live").classList.toggle("watching", s.auto);
}
function statusHUD(m) {
  const counts = [];
  for (let side = 0; side < 2; side++) {
    const group = m.fighters.filter((u) => +u.side === side);
    let hp = 0,
      mx = 0;
    counts[side] = 0;
    for (let u of group) {
      mx += u.max;
      hp += u.hp;
      counts[side] += Number(u.hp > 0);
      const b = $("actor" + u.k);
      b.classList.toggle("fallen", u.hp <= 0);
      b.classList.toggle("emitting", !!u.action?.special && u.hp > 0);
      b.style.setProperty("--vital", (100 * u.hp) / u.max + "%");
    }
    $("life" + side).style.width = (100 * hp) / mx + "%";
    $("units" + side).textContent = Math.ceil(hp) + " HP";
  }
  let left = Math.max(0, Math.ceil(m.limit - m.t));
  $("secondsLeft").textContent = "0:" + String(left).padStart(2, "0");
  if (m.lastCount !== counts.join("/")) {
    m.lastCount = counts.join("/");
    $("rosterCount").innerHTML = `<i>${counts[0]}</i> ${icon("swords")} <i>${counts[1]}</i>`;
  }
  if (left <= 10 && !m.overtimeShown && !m.result) {
    m.overtimeShown = true;
    $("modeLabel").textContent = "Overtime";
    $("secondsLeft").style.color = "#ffaf6a";
    playNotice(m, icon("flame") + " Overtime", "#ffba72", 1.6, 3);
    chime([349, 392, 523]);
  }
  if (m.t >= m.noticeUntil) {
    $("caption").hidden = true;
    m.priority = 0;
  }
  let line = $("commentary");
  let speaker = m.t < 4.5 ? m.quotes?.[m.t < 2.25 ? 0 : 1] : null;
  let message = speaker
    ? `<b style="color:${speaker[0].side ? "#ffa369" : "#65edff"}">${speaker[0].h.name}</b> ${speaker[1]}`
    : m.t < m.tactics[0].focusUntil
      ? "Focus · Targeting weakest"
      : m.t < m.tactics[0].rushUntil
        ? "Rush · Team haste"
        : s.auto
          ? "Auto · Casting tactics"
          : "Tap a tactic to cast";
  if (message !== m.lastLine) {
    line.innerHTML = message;
    m.lastLine = message;
  }
}
function playNotice(m, html, color, seconds, priority) {
  if (
    (m.priority > priority && m.t < m.noticeUntil) ||
    (m.priority === priority && m.t < m.noticeUntil - 0.28 && priority < 3)
  )
    return;
  m.priority = priority;
  m.noticeUntil = m.t + seconds;
  const el = $("caption");
  el.hidden = false;
  el.innerHTML = html;
  el.style.setProperty("--highlight", color);
  if (s.motion)
    el.animate(
      [
        { opacity: 0.25, scale: 0.92 },
        { opacity: 1, scale: 1 },
      ],
      { duration: 130 },
    );
}
function onArenaEvent(m, e) {
  if (e.type === "order") {
    const card = orders[e.j];
    playNotice(m, icon(card.icon) + " Rivals · " + card.name, "#ffa363", 1.2, 2);
    return;
  }
  arenaVisual(m, e);
  let { type, from, to, special, name } = e;
  const c = from ? (from.side ? "#ffa363" : "#68edff") : "#ffdf8e";
  const label = from ? from.h.name : "Master";
  if (type === "ko") {
    playNotice(m, icon("swords") + " " + label + " <span>defeated</span> " + to.h.name, c, 1.5, 4);
  } else if (type === "start" && special) {
    playNotice(
      m,
      face(from.id) + " " + label + " <span>" + (name || from.h.skill) + "</span>",
      c,
      1.34,
      2,
    );
  } else if (type === "heal" && e.amount > 0 && from) {
    playNotice(
      m,
      icon("heart") + " " + label + " <span>heals " + to.h.name + "</span> +" + Math.round(e.amount),
      "#7bffcb",
      1.18,
      1,
    );
  }
  arenaAudio(m, e);
}
function inspectArena(k) {
  const m = match,
    u = m?.fighters.find((x) => x.k === k);
  if (!u || m.result) return;
  m.paused = true;
  panel(
    u.h.name + " · " + u.role,
    `<div class="row">${face(u.id, "big")}<div class="stack"><h3>${u.h.skill}</h3><p>${u.h.desc}</p><strong>${Math.ceil(u.hp)} / ${u.max} HP</strong><p>${Math.round(u.damage || 0)} damage · ${Math.round(u.healing || 0)} healing</p></div></div>` +
      btn("Resume", "closePanel()", true),
  );
}
function matchReport(m) {
  const peak = Math.max(1, ...m.fighters.flatMap((u) => [u.damage || 0, u.healing || 0]));
  return `<div class="matchReport">${[false, true]
    .map(
      (side) => `<section>
 <strong>${side ? "Rivals" : "Your Coven"}</strong>
 ${m.fighters
   .filter((u) => u.side === side)
   .sort((a, b) => b.damage + b.healing - (a.damage + a.healing))
   .map(
     (u) => `
 <div class="reportRow" style="--accent:${side ? "#ff914d" : "#48ecff"}">${face(u.id)}<div><b>${heroes[u.id].name}</b><small>${arenaRole(u.id)}</small>
 <i style="width:${(100 * (u.damage || 0)) / peak}%"></i><i style="width:${(100 * (u.healing || 0)) / peak}%"></i></div>
 <div>${Math.round(u.damage || 0)} ${icon("sword")}<small>${Math.round(u.healing || 0)} ${icon("heart")}</small></div></div>`,
   )
   .join("")}</section>`,
    )
    .join("")}</div>`;
}
function openReport() {
  if (!match || match.result) return;
  match.paused = true;
  panel("Battle report", matchReport(match) + btn("Resume", "closePanel()", true));
}
