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
  const depth = h * gardenZoom(w / h, m.portrait);
  const floorEnd = m.portrait ? Math.min(h - 50, h / 2 + 0.375 * depth) : h * 0.817;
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
      ? Math.max(m.actorSize + m.hudEdge + 28, h / 2 - 0.23 * depth)
      : Math.max(0.3 * h, m.actorSize * 0.98 + Math.max(0.09 * h, 42) + 20),
    bottom: floorEnd,
  };
  m.lastDraw = null;
  m.overhead = s.arenaView === "overhead";
  if (m.overhead) {
    m.actorSize *= m.portrait ? 0.86 : 0.77;
    m.floorGeometry.top = m.hudEdge + m.actorSize + 30;
    m.floorGeometry.bottom = h - Math.max(38, h * 0.115);
    m.floorGeometry.top = Math.min(m.floorGeometry.top, m.floorGeometry.bottom - 48);
    m.camera = overheadCamera(m);
    m.flourish = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    paintObservatory($("gardenArt"), m, ratio);
  } else paintGardenLayer(canvas, w, h, ratio, m.portrait);
  m.hasSky = !!pictures.battle.naturalWidth;
}
function projectWorld(m, x, y) {
  if (m.overhead) return overheadPoint(m, x, y);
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
    d.z = m.overhead
      ? m.actorSize * (0.9 + 0.2 * clamp(y / m.h))
      : m.actorSize * (0.94 + 0.12 * clamp(u.y / 60));
    // Carry a little of the previous solution through the next frame. This
    // prevents adjacent fighters from exchanging places on tiny movements.
    const inertia = u.jump || dt === null ? 0 : Math.exp(-dt * 10);
    d.tx = x + ((d.tx ?? x) - (d.worldX ?? x)) * inertia;
    d.ty = y + ((d.ty ?? y) - (d.worldY ?? y)) * inertia;
    d.worldX = x;
    d.worldY = y;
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
      if (m.overhead) constrainFeet(m.camera, d);
      d.tx = Math.max(minX, Math.min(maxX, d.tx));
      d.ty = Math.max(minY, Math.min(maxY, d.ty));
    }
  }
  // Keep the solver's displacement separate from the displayed position.
  // Switching rows or freeing a KO's slot must never teleport a grounded sprite.
  const elapsed = dt ?? 0;
  for (const d of all) {
    const distance = Math.hypot(d.tx - d.x, d.ty - d.y);
    const blend = dt === null || d.u.jump ? 1 :
      Math.min(1 - Math.exp(-elapsed * 17), d.z * Math.min(0.15, elapsed * 3) / (distance || 1));
    d.x = mix(d.x, d.tx, blend);
    d.y = mix(d.y, d.ty, blend);
  }
  // Aim at stable feet after everyone has moved, independent of draw order.
  for (const d of all) {
    const lastX = d.px, lastY = d.py;
    actorPose(d, m.visualTime, m.h, m.actors, elapsed);
    const cast = m.powScene;
    if (cast?.u === d.u && !m.pendingPower) {
      const phase = cast.motion ? clamp(cast.elapsed * 2) : 0.5;
      d.pose = phase < 0.78 ? "strike" : "wind";
      d.px = d.x + d.u.dir * d.z * (cast.motion ? 0.18 * Math.sin(pi * phase) : 0);
      d.py = d.y;
      d.angle = 0;
    }
    if (lastX != null && !d.u.jump && !cast && dt !== null) {
      // Bound abrupt pose changes, including interrupted attacks and stuns.
      const distance = Math.hypot(d.px - lastX, d.py - lastY);
      const limit = d.z * Math.min(0.16, elapsed * 4.8);
      if (distance > limit) {
        d.px = mix(lastX, d.px, limit / distance);
        d.py = mix(lastY, d.py, limit / distance);
      }
    }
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
  const t = (m.visualTime = m.t + (m.result || m.powScene ? 0 : m.acc));
  const dt = m.lastDraw === null ? null : Math.max(0, t - m.lastDraw);
  m.lastDraw = t;
  const all = actorsForFrame(m, dt);
  m.visuals = m.visuals.filter((v) => t - v.time < v.life);
  const strength = s.motion ? clamp(1 - (t - (m.lastShock ?? -2)) / 0.22) : 0;

  c.save();
  c.clearRect(0, 0, w, h);
  if (m.overhead) drawBeacons(c, m, s.motion && m.flourish ? t : 0);
  else drawGardenLights(c, w, h, s.motion ? t : 0, m.portrait);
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
  for (const d of all) {
    paintActor(c, m, d);
    if (m.overhead && s.motion && m.flourish) attackFlourish(c, m, d);
  }
  if (m.powScene && !m.pendingPower) drawCaptainImpact(c, m);
  for (const shot of m.shots) spellFlight(c, m, shot);
  for (const v of m.visuals) contactFx(c, m, v);
  m.textBounds = [];
  for (const d of all) if (d.u.hp > 0) arenaPlate(c, m, d);
  // Keep small floating values off the roster and out of spell labels.
  for (let i = m.visuals.length - 1; i >= 0; i--) impactText(c, m, m.visuals[i]);
  c.restore();
}
