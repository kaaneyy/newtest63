// Rendering is a one-way projection. The engagement distances, timers and
// positions belong to the simulation, even while the viewport is resized.
const clamp = (v) => Math.min(1, Math.max(0, v)),
  mix = (x, y, t) => x + (y - x) * t,
  pi = Math.PI;

function sizeScene() {
  const m = match;
  if (!m?.ctx) return;
  const canvas = m.ctx.canvas;
  const { width: w, height: h } = canvas.getBoundingClientRect();
  m.w = w;
  m.h = h;
  if (!w || !h) return;
  const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2200000 / (w * h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  m.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  m.visuals ??= [];
  m.actors = new Map();
  const n = Math.max(...[true, false].map((side) => m.fighters.filter((u) => u.side === side).length));
  m.actorSize = Math.min(
    w * [0, 0.295, 0.225, 0.208, 0.18, 0.171][n],
    h * [0, 0.418, 0.34, 0.313, 0.268, 0.235][n],
  );
  m.labelSize = Math.min(15, Math.max(10, Math.round(Math.min(h * 0.028, w * 0.014))));
  m.floorGeometry = {
    x: Math.max(m.actorSize * 0.48, 30),
    top: Math.max(0.285 * h, m.actorSize * 0.93 + 0.09 * h),
    bottom: h * 0.93 - m.labelSize * 1.6 - 10,
  };
  m.lastDraw = null;
}
function projectWorld(m, x, y) {
  const g = m.floorGeometry;
  return [mix(g.x, m.w - g.x, (x - 8) / 84), mix(g.top, g.bottom, (y - 9) / 42)];
}
function actorsForFrame(m, dt) {
  let alive = [],
    all = [];
  for (const u of m.fighters) {
    if (u.ko != null && m.t - u.ko > 0.47) continue;
    const [x, y] = projectWorld(m, u.x, u.y);
    const d = m.actors.get(u.k) || { u, x, y };
    d.z = m.actorSize * (0.94 + 0.12 * clamp(u.y / 60));
    d.tx = x;
    d.ty = y;
    m.actors.set(u.k, d);
    all.push(d);
    if (u.hp > 0) alive.push(d);
  }
  // Relax tight knots in screen space only. A portrait display can
  // comfortably fit a vertical stack where a wide display fits a row.
  const { w, h, labelSize: L } = m;
  const minX = Math.max(m.actorSize * 0.48, 30),
    maxX = w - minX;
  const minY = m.floorGeometry.top,
    maxY = m.floorGeometry.bottom;
  for (let pass = 0; pass < 9; pass++) {
    for (let i = 0; i < alive.length; i++)
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i],
          b = alive[j];
        let dx = a.tx - b.tx,
          dy = a.ty - b.ty;
        let gapX = Math.max(L * 5.9, (a.z + b.z) * 0.411);
        let gapY = (a.z + b.z) * 0.45 + 1.64 * L + 6;
        let rx = Math.abs(dx) / gapX,
          ry = Math.abs(dy) / gapY;
        if (rx >= 1 || ry >= 1) continue;
        if (rx > ry || (a.u.side !== b.u.side && rx > 0.33)) {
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
    d.x = mix(d.x, d.tx, blend);
    d.y = mix(d.y, d.ty, blend);
    actorPose(d, m.t);
    d.u.screen = [d.px, d.py - d.z * 0.46];
    d.u.screenSize = d.z;
  }
  return all.sort((a, b) => a.y - b.y);
}
function drawScene() {
  const m = match;
  if (!m?.ctx || !m.w || !m.h) return;
  const { ctx: c, w, h, t } = m;
  const dt = m.lastDraw === null ? null : t - m.lastDraw;
  m.lastDraw = t;
  const all = actorsForFrame(m, dt);
  m.visuals = m.visuals.filter((v) => t - v.time < v.life);
  const strength = s.motion ? clamp(1 - (t - (m.lastShock ?? -2)) / 0.22) : 0;
  m.kick = strength * 0.07;
  c.save();
  c.clearRect(0, 0, w, h);
  waterStage(m, c, 0.12 + strength * 0.065, 0);
  if (strength) c.translate(Math.sin(98 * t) * strength * 2, Math.cos(t * 130) * strength * 1.25);
  arenaMarkings(c, m);
  for (const d of all) shadowAndTell(c, m, d);
  for (const d of all) paintActor(c, m, d);
  for (const shot of m.shots) spellFlight(c, m, shot);
  for (const v of m.visuals) contactFx(c, m, v);
  m.textBounds = [];
  for (const d of all) if (d.u.hp > 0) arenaPlate(c, m, d);
  for (const v of m.visuals) impactText(c, m, v);
  c.restore();
}
