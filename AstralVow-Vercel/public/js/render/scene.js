// Rendering is a one-way projection. The engagement distances, timers and
// positions belong to the simulation, even while the viewport is resized.
const clamp = (v) => Math.min(1, Math.max(0, v)),
  mix = (x, y, t) => x + (y - x) * t,
  pi = Math.PI;

function sizeScene() {
  const m = match;
  if (!m?.ctx) return;
  const canvas = m.ctx.canvas;
  const { width: w, height: h, top } = canvas.getBoundingClientRect();
  m.w = w;
  m.h = h;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1550000 / (w * h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  m.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  m.visuals ??= [];
  m.actors = new Map();
  const n = Math.max(...[true, false].map((side) => m.fighters.filter((u) => u.side === side).length));
  m.portrait = window.matchMedia(
    "(orientation: portrait) and (max-width: 850px), (max-width: 530px)",
  ).matches;
  m.actorSize =
    0.89 *
    Math.min(w * [0, 0.31, 0.257, 0.232, 0.196, 0.175][n], h * [0, 0.39, 0.34, 0.286, 0.241, 0.219][n]);
  // Match the space left by the phone roster and horizontal synergy strip.
  // Fit three full rows including nameplates, even on short phone screens.
  const header = $("live").querySelector(".arenaHeader");
  const headerEnd = header ? header.getBoundingClientRect().bottom - top - 8 : 0;
  m.hudEdge = m.portrait
    ? Math.max(91, headerEnd, h * 0.15)
    : Math.max(headerEnd, Math.min(53, h * 0.12));
  const floorEnd = m.portrait ? h - Math.max(50, h * 0.106) : h * 0.817;
  if (m.portrait) {
    const rows = n > 2 ? 3 : 2;
    m.actorSize = Math.min(m.actorSize, Math.max(39, (floorEnd - m.hudEdge) / rows - 26));
  }
  m.labelSize = Math.min(15, Math.max(10, Math.round(Math.min(h * 0.028, w * 0.014))));
  const rail = $("live").querySelector(".synergyRail");
  const ladder = $("live").querySelector(".ladder");
  const inset = Math.max(m.actorSize * 0.42, 23);
  const edge = m.portrait ? Math.max(m.actorSize * 0.52, 33) : Math.max(w * 0.108, 26);
  m.floorGeometry = {
    minX: m.portrait ? edge : Math.max(edge, (ladder?.offsetWidth || 0) + inset + w * 0.01),
    maxX: w - (m.portrait ? edge : Math.max(edge, (rail?.offsetWidth || 0) + inset + w * 0.01)),
    x: m.portrait ? w * 0.11 : w * (0.173 + 0.041 * clamp(w / h - 0.8)),
    top: m.portrait
      ? m.actorSize + m.hudEdge + 28
      : Math.max(0.3 * h, m.actorSize * 0.98 + Math.max(0.09 * h, 42) + 20),
    bottom: floorEnd,
  };
  m.lastDraw = null;
  paintGardenLayer(canvas, w, h, ratio, m.portrait);
  m.hasSky = !!pictures.battle.naturalWidth;
}
function projectWorld(m, x, y) {
  const g = m.floorGeometry;
  const depth = (y - 9) / 42;
  const edge = g.x - depth * m.w * 0.04;
  return [
    mix(Math.max(g.minX, edge), Math.min(g.maxX, m.w - edge), (x - 8) / 84),
    mix(g.top, g.bottom, depth),
  ];
}
function actorsForFrame(m, dt) {
  let alive = [],
    all = [];
  for (const u of m.fighters) {
    if (u.ko != null && m.t - u.ko > 0.47) continue;
    const blend = clamp(m.acc / arenaTick);
    const [x, y] = projectWorld(m, mix(u.prevX, u.x, blend), mix(u.prevY, u.y, blend));
    const d = m.actors.get(u.k) || { u, x, y };
    d.z = m.actorSize * (0.94 + 0.12 * clamp(u.y / 60));
    // Carry a little of the previous solution through the next frame. This
    // prevents adjacent fighters from exchanging places on tiny movements.
    const inertia = u.jump || dt === null ? 0 : 0.42;
    d.tx = mix(x, d.x, inertia);
    d.ty = mix(y, d.y, inertia);
    d.plateWidth = Math.round(Math.min(94, Math.max(56, d.z * 0.78)));
    m.actors.set(u.k, d);
    all.push(d);
    if (u.hp > 0 && !u.jump) alive.push(d);
  }
  // Relax tight knots in screen space only. A portrait display can
  // comfortably fit a vertical stack where a wide display fits a row.
  const { minX, maxX } = m.floorGeometry;
  const minY = m.floorGeometry.top,
    maxY = m.floorGeometry.bottom;
  for (let pass = 0; pass < 9; pass++) {
    for (let i = 0; i < alive.length; i++)
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i],
          b = alive[j];
        let dx = a.tx - b.tx,
          dy = a.ty - b.ty;
        let gapX = Math.max((a.plateWidth + b.plateWidth) / 2 + 5, (a.z + b.z) * 0.475);
        let gapY = (a.z + b.z) * 0.5 + 29;
        let rx = Math.abs(dx) / gapX,
          ry = Math.abs(dy) / gapY;
        if (rx >= 0.995 || ry >= 0.995) continue;
        // If packing a row has pinned fighters against a wall, split
        // them vertically instead of repeatedly pushing into the same wall.
        const pinned =
          pass > 3 &&
          rx < 0.89 &&
          dy !== 0 &&
          (Math.min(a.tx, b.tx) <= minX + 0.5 || Math.max(a.tx, b.tx) >= maxX - 0.5);
        if (
          maxY - minY < gapY ||
          (!pinned &&
            (rx > ry ||
              (a.u.side !== b.u.side && rx > 0.33 && ry < 0.8) ||
              (m.w > m.h * 1.4 && a.u.side === b.u.side && ry > 0.65 && rx > 0.14)))
        ) {
          let shift = (dx < 0 ? -1 : 1) * gapX * (1 - rx) * 0.5;
          a.tx += shift;
          b.tx -= shift;
        } else {
          let shift = (dy < 0 ? -1 : 1) * gapY * (1 - ry) * 0.5;
          a.ty += shift;
          b.ty -= shift;
        }
      }
    for (const d of alive) {
      d.tx = Math.max(minX, Math.min(maxX, d.tx));
      d.ty = Math.max(minY, Math.min(maxY, d.ty));
    }
  }
  let blend = dt === null ? 1 : 1 - Math.exp(-dt * 19);
  for (let d of all) {
    d.x = d.u.jump ? d.tx : mix(d.x, d.tx, blend);
    d.y = d.u.jump ? d.ty : mix(d.y, d.ty, blend);
    actorPose(d, m.visualTime, m.h);
    d.u.screen = [d.px, d.py - d.z * 0.46];
    d.u.screenSize = d.z;
  }
  return all.sort((a, b) => Number(!!a.u.jump) - Number(!!b.u.jump) || a.y - b.y);
}
function drawScene() {
  const m = match;
  if (!m?.ctx || !m.w || !m.h) return;
  if (!m.hasSky && pictures.battle.naturalWidth) sizeScene();
  const { ctx: c, w, h } = m;
  // Animate every display frame, even between fixed simulation updates.
  const t = (m.visualTime = m.t + (m.result ? 0 : m.acc));
  const dt = m.lastDraw === null ? null : t - m.lastDraw;
  m.lastDraw = t;
  const all = actorsForFrame(m, dt);
  m.visuals = m.visuals.filter((v) => t - v.time < v.life);
  const strength = s.motion ? clamp(1 - (t - (m.lastShock ?? -2)) / 0.22) : 0;

  c.save();
  c.clearRect(0, 0, w, h);
  drawGardenLights(c, w, h, s.motion ? t : 0, m.portrait);
  drawFields(c, m);
  if (m.light && s.lighting !== false) {
    const { x, y, t: start, side, strength } = m.light;
    const energy = clamp(1 - (t - start) / 0.37) ** 2;
    if (energy) {
      const [px, py] = projectWorld(m, x * 100, y * 60);
      glow(
        c,
        px,
        py - m.actorSize * 0.42,
        m.actorSize * 1.4,
        side ? sunTeam : iceTeam,
        energy * strength * 0.75,
      );
    }
  }
  if (strength) c.translate(Math.sin(98 * t) * strength * 2, Math.cos(t * 130) * strength * 1.25);

  for (const d of all) shadowAndTell(c, m, d);
  for (const d of all) telegraphAction(c, m, d);
  for (const d of all) paintActor(c, m, d);
  for (const shot of m.shots) spellFlight(c, m, shot);
  for (const v of m.visuals) contactFx(c, m, v);
  m.textBounds = [];
  for (const d of all) if (d.u.hp > 0) arenaPlate(c, m, d);
  // Keep small floating values off the roster and out of spell labels.
  for (let i = m.visuals.length - 1; i >= 0; i--) impactText(c, m, m.visuals[i]);
  c.restore();
}

// Draw a translucent lane under the fighters, with team-colored edges and
// field-colored interior. Rings identify the units inside the region.
function drawFields(c, m) {
  m.tactics.forEach((team, side) => {
    if (team.until <= m.t) return;
    const j = team.field;
    const zones = [
      [
        [8, 9, 92, 20],
        [8, 40, 92, 51],
      ],
      [[35, 9, 65, 51]],
      [[8, 9, 36, 51]],
      [[50, 9, 92, 51]],
    ][j];
    c.save();
    c.strokeStyle = side ? sunTeam : iceTeam;
    c.fillStyle = fields[j].color;
    c.lineWidth = 2;
    c.setLineDash([7, 5]);
    if (s.motion) c.lineDashOffset = (side ? 1 : -1) * m.visualTime * 16;
    for (const [x, y, r, b] of zones) {
      const path = [
        [x, y],
        [r, y],
        [r, b],
        [x, b],
      ].map(([a, d]) => projectWorld(m, side ? 100 - a : a, d));
      c.beginPath();
      path.forEach(([a, d]) => c.lineTo(a, d));
      c.closePath();
      c.globalAlpha = 0.13;
      c.fill();
      c.globalAlpha = 0.7;
      c.stroke();
    }
    c.restore();
  });
}
