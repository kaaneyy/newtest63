function launchScene() {
  $("toast").hidden = true;
  let m = match;
  m.hand = m.war
    ? me().shop.map((o, j) => o || war.hand?.[j] || { id: me().leader, tier: 1 })
    : [...s.team, s.enemy[1]].map((id) => ({ id, tier: 1 }));
  Object.assign(m, {
    cool: [0, 0, 0, 0],
    combo: 0,
    queued: null,
    lastCard: -1,
    floaters: [],
    flash: 0,
    kick: 0,
    sparks: [],
    wait: s.auto ? 0.52 : 0.22,
  });
  $("field").innerHTML = "";
  $("actions").innerHTML = "";
  $("war").innerHTML = "";
  let teamHud = (name, r) =>
    '<div class="squadHP ' +
    (r ? "rightHP" : "") +
    '"><div><b>' +
    name +
    '</b><small id="tot' +
    r +
    '"></small></div><i><em id="bar' +
    r +
    '"></em></i></div>';
  $("live").innerHTML =
    '<div id="hud">' +
    teamHud("Your Coven", 0) +
    '<div class="duelRound"><small>' +
    (m.war ? "Round" : "Ranked") +
    "</small>" +
    (m.war ? war.round + " / 7" : "VS") +
    "</div>" +
    teamHud(m.war ? opponent().name : bots[s.bot], 1) +
    '</div><div id="playfield"><canvas id="battleArt"></canvas><div id="caption">Ready</div><div id="talkline"></div><div id="cue"></div><div id="splash"></div></div><div id="rack"><div id="livebar"><button aria-label="Pause" class="mini" onclick="pauseBattle()">' +
    icon("pause") +
    '</button><button id="pace" class="mini" onclick="pace()">' +
    s.speed +
    '×</button><div id="signal"><span id="chain"></span><span id="call">Tap a card to give an order</span><span id="onDeck"></span></div><button class="battle gold" id="spell" hidden onpointerdown="cast()" onclick="cast()"></button><button class="mini" id="auto" onclick="auto()">Auto <span class="switch ' +
    (s.auto ? "on" : "") +
    '"></span></button></div><div class="draft">' +
    draftCards(true) +
    "</div></div>";
  m.ctx = $("battleArt").getContext("2d");
  sizeScene();
  statusHUD();
  cardsHUD();
  watchHUD();
  drawScene();
}
function statusHUD() {
  for (let r = 0; r < 2; r++) {
    let a = match.fighters.filter((f) => +f.side === r),
      hp = sum(a.map((f) => f.hp));
    $("bar" + r).style.width = (100 * hp) / sum(a.map((f) => f.max)) + "%";
    $("tot" + r).textContent = hp;
  }
}
function cue(msg, color) {
  let el = $("cue");
  el.textContent = msg;
  el.style.color = color;
  el.getAnimations().forEach((a) => a.cancel());
  el.animate(
    [
      { opacity: 0, scale: 1.45 },
      { opacity: 1, scale: 1, offset: 0.14 },
      { opacity: 1, offset: 0.71 },
      { opacity: 0, translate: "-50% -9px" },
    ],
    { duration: 680, fill: "forwards" },
  );
}
function badge(u, group = false) {
  return (
    '<span class="combatant ' +
    (u.side ? "rival" : "ally") +
    '"><i>' +
    face(u.id) +
    "</i><b>" +
    (group ? "All" : u.h.name) +
    "</b></span>"
  );
}
function actionTitle(a, label) {
  let f = a.f,
    target = a.support ? a.targets.find((u) => u !== a.f) || a.f : a.targets[0],
    el = $("caption");
  if (a.skip) {
    el.innerHTML = badge(f) + " Frozen";
    return;
  }
  if (target === f && a.support) {
    el.innerHTML = badge(f) + " " + label;
    return;
  }
  let right = f.side,
    from = badge(f),
    to = badge(target, a.targets.length > 1);
  el.style.setProperty("--action", uniform(f));
  let arrow = '<em class="' + (right ? "west" : "") + '">' + label + "</em>";
  el.innerHTML = (right ? to : from) + arrow + (right ? from : to);
}
function watchHUD() {
  let m = match;
  if (!m || m.sim || !$("livebar")) return;
  $("live").classList.toggle("watching", s.auto);
  $("auto").setAttribute("aria-pressed", s.auto);
  if (!s.auto) return;
  let queue = m.order || [1, 4, 0, 3, 2, 5],
    next = null;
  for (let i = 0; i < queue.length; i++) {
    let u = m.fighters[queue[(m.cursor + i) % queue.length]];
    if (u.hp) {
      next = u;
      break;
    }
  }
  let el = $("onDeck");
  if (next && alive(false).length && alive(true).length)
    el.innerHTML = "<small>Next</small>" + badge(next);
  else el.innerHTML = "";
}
function plate(c, u, x, y, z, active, victim, alpha) {
  let w = match.w,
    h = match.h,
    stamp = uniform(u),
    size = Math.round(Math.max(10, Math.min(16, w * 0.013, h * 0.029)));
  c.save();
  c.globalAlpha = alpha;
  c.font = size + "px heavy";
  c.textAlign = "center";
  let width = Math.max(c.measureText(u.h.name).width + size * 2.25, Math.min(116, z * 0.66));
  let bh = Math.round(size * 1.64) + 4;
  let cy = Math.min(y + 4, h - bh - 3);
  x = Math.max(width * 0.5 + 2, Math.min(x, w - width * 0.5 - 2));
  let left = x - width * 0.5;
  c.fillStyle = "#060f1ff0";
  c.strokeStyle = active ? "#fff" : stamp;
  c.lineWidth = active ? 1.7 : 1;
  c.beginPath();
  c.roundRect(left, cy, width, bh, 6);
  c.fill();
  c.stroke();
  c.fillStyle = "#eef7ff";
  c.fillText(u.h.name, x + size * 0.44, cy + size * 1.05);
  let r = size * 0.26,
    mid = cy + size * 0.69,
    mark = x - c.measureText(u.h.name).width * 0.5 - size * 0.23;
  c.fillStyle = stamp;
  c.beginPath();
  if (u.side) {
    r *= 1.28;
    c.moveTo(mark - r, mid);
    c.lineTo(mark, mid - r);
    c.lineTo(mark + r, mid);
    c.lineTo(mark, mid + r);
    c.closePath();
  } else c.arc(mark, mid, r, 0, 2 * pi);
  c.fill();
  let py = cy + bh - 6;
  c.fillStyle = "#344354";
  c.fillRect(left + 4, py, width - 8, 4);
  c.fillStyle = stamp;
  c.fillRect(left + 4, py, ((width - 8) * u.hp) / u.max, 4);
  if (u.shield) {
    c.fillStyle = "#fff2b7";
    c.fillRect(left + 4, py - 2, (width - 8) * clamp(u.shield / u.max), 2);
  }
  if (active) {
    c.fillStyle = stamp;
    c.beginPath();
    c.moveTo(x - 6, cy + bh + 4);
    c.lineTo(x, cy + bh + 9);
    c.lineTo(x + 6, cy + bh + 4);
    c.fill();
  }
  c.restore();
}
function markTarget(c, u, x, y, z, p) {
  if (p > 0.57) return;
  let r = z * (0.48 + 0.08 * clamp(1 - p * 3)),
    yy = y - z * 0.45;
  c.save();
  c.globalAlpha *= clamp(p * 10) * clamp((0.57 - p) * 8);
  c.translate(x, yy);
  c.lineWidth = 2.5;
  c.strokeStyle = uniform(u);
  c.shadowColor = "#020a16";
  c.shadowBlur = 4;
  for (let i = 0; i < 4; i++) {
    c.rotate(pi / 2);
    c.beginPath();
    c.moveTo(r * 0.61, r * 0.78);
    c.lineTo(r * 0.8, r * 0.78);
    c.lineTo(r * 0.8, r * 0.59);
    c.stroke();
  }
  c.restore();
}
