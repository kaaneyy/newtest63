// Bake per-pose material maps from the sprite's alpha and perceived height.
// R,G store surface normals, B roughness, A cavity occlusion.
const reliefs = new Map(),
  costumes = new Map();
function sheetCell(f, pose) {
  if (f.id >= 9) {
    const im = pictures.coast;
    if (!im?.naturalWidth) return;
    const size = im.width / 3;
    const row = pose === "strike" || pose === "leap" ? 2 : 1;
    return [im, (f.id - 9) * size + 2, row * size + 3, size - 4, size - 6];
  }
  let key = pose || (f.id >= 6 ? "more" : "units"),
    im = pictures[key];
  if (!im?.naturalWidth) return;
  let cell = im.width / 3,
    idx = pose ? f.id : f.id % 6;
  if (pose === "guard") {
    let line = Math.floor(idx / 3),
      edges = [0, 407, 816, 1254],
      cuts = line === 1 ? [0, 399, 824, 1254] : [0, 408, 826, 1254];
    return [
      im,
      cuts[idx % 3],
      edges[line],
      cuts[(idx % 3) + 1] - cuts[idx % 3],
      edges[line + 1] - edges[line],
    ];
  }
  let top =
    pose === "hurt" ? [0, 0.315, 0.633][Math.floor(idx / 3)] * im.height : cell * Math.floor(idx / 3);
  let ht = pose === "hurt" ? [0.314, 0.317, 0.36][Math.floor(idx / 3)] * im.height : cell;
  return [im, (idx % 3) * cell + 1, top + 1, cell - 2, ht - 2];
}
function surface(w, h = w) {
  let cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  return cv;
}
function relief(f, pose, key) {
  let args = sheetCell(f, pose);
  if (!args) return;
  let n = 176,
    cv = surface(n),
    cx = cv.getContext("2d", { willReadFrequently: true });
  if (pose === "hurt" && f.id === 6) {
    // Outline the boundary between the spear and the adjacent curl on the atlas.
    cx.scale(n / 320, n / 320);
    cx.beginPath();
    cx.moveTo(0, 0);
    cx.lineTo(283, 0);
    cx.lineTo(274, 134);
    cx.lineTo(286, 170);
    cx.lineTo(301, 208);
    cx.lineTo(289, 215);
    cx.lineTo(320, 250);
    cx.lineTo(320, 320);
    cx.lineTo(0, 320);
    cx.clip();
    cx.resetTransform();
  }
  cx.drawImage(...args, 3, 3, n - 6, n - 6);
  let image = cx.getImageData(0, 0, n, n),
    a = image.data,
    h = new Float32Array(n * n),
    map = new Uint8Array(a.length);
  for (let i = 0; i < h.length; i++) {
    let k = i * 4;
    if (pose === "leap" && f.id < 9) a[k + 3] = 255 * clamp((a[k + 3] - 160) / 53);
    h[i] = (a[k + 3] / 255) * (0.76 + (a[k] + 2 * a[k + 1] + a[k + 2]) / 1600);
  }
  for (let i = 2 * n; i < h.length - 2 * n; i++) {
    let k = i * 4;
    if (!a[k + 3]) continue;
    let dx = h[i - 2] - h[i + 2],
      dy = h[i - 2 * n] - h[i + 2 * n];
    let len = 1 / Math.sqrt(dx * dx + dy * dy + 0.45);
    map[k] = 128 + 126 * dx * len;
    map[k + 1] = 128 + 126 * dy * len;
    map[k + 2] = 224 - Math.min(180, Math.max(a[k], a[k + 1], a[k + 2]) * 0.59 + Math.abs(dx) * 48);
    let cavity = Math.max(0, (h[i - 2] + h[i + 2] + h[i - 2 * n] + h[i + 2 * n]) * 0.25 - h[i]);
    map[k + 3] = 255 - Math.min(95, cavity * 265);
  }
  let pack = { a, map, n };
  if (reliefs.size > 28) reliefs.delete(reliefs.keys().next().value);
  reliefs.set(key, pack);
  return pack;
}
const curve = Float32Array.from({ length: 1024 }, (_, i) => {
  let x = i / 255;
  return Math.min(255, 255 * Math.sqrt((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
});
// Bake sprite lighting in idle work, never in the middle of a frame.
const pendingPoses = new Map();
function bakeNext() {
  const item = pendingPoses.entries().next().value;
  if (!item) return;
  const [key, { f, pose }] = item;
  pendingPoses.delete(key);
  if (s.lighting !== false || pose === "leap") bakeCostume(f, pose);
  if (pendingPoses.size) schedulePose();
}
function schedulePose() {
  if (window.requestIdleCallback) requestIdleCallback(bakeNext, { timeout: 160 });
  else setTimeout(bakeNext, 24);
}
function costume(f, pose) {
  const key = f.id + "-" + pose + +f.side;
  const info = costumes.get(key);
  if (!info && artReady && !pendingPoses.has(key)) {
    pendingPoses.set(key, { f: { id: f.id, side: f.side }, pose });
    if (pendingPoses.size === 1) schedulePose();
  }
  return info;
}
function warmPoses(fighters) {
  for (const pose of ["", "wind", "leap", "strike", "hurt", "guard"]) {
    if (s.lighting === false && pose !== "leap") continue;
    for (const f of fighters) costume(f, pose);
  }
}
function bakeCostume(f, pose) {
  let tag = f.id + "-" + pose,
    side = +f.side,
    key = tag + side;
  if (costumes.has(key)) return costumes.get(key);
  let pack = reliefs.get(tag) || relief(f, pose, tag);
  if (!pack) return;
  let { a, map, n } = pack,
    cv = surface(n),
    cx = cv.getContext("2d"),
    dst = cx.createImageData(n, n),
    out = dst.data;
  let team = side ? [1, 0.33, 0.075] : [0.04, 0.77, 1];
  for (let k = 0; k < a.length; k += 4) {
    if (!a[k + 3]) continue;
    let x = (map[k] - 128) / 126,
      y = (map[k + 1] - 128) / 126,
      z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    let rough = map[k + 2] / 255,
      ao = map[k + 3] / 255;
    let diffuse = (0.87 - 0.24 * y + 0.12 * x) * ao,
      hilite = Math.max(0, 0.29 * x - 0.51 * y + 0.81 * z);
    let shine = (1 - rough) * Math.pow(hilite, 6 + rough * 8) * 0.36;
    let fresnel = (1 - z) ** 2 * (1.45 - 0.43 * y);
    let skin = a[k] > a[k + 2] * 1.08 && a[k + 1] > 78 && a[k] > 130;
    for (let i = 0; i < 3; i++) {
      let v = a[k + i] / 255;
      // Screen-space transmission through warm, backlit contours.
      if (skin)
        v =
          0.72 * v + (0.07 * (a[k + i - 4] + a[k + i + 4] + a[k + i - n * 4] + a[k + i + n * 4])) / 255;
      let scatter = skin ? (0.02 + 0.12 * Math.max(0, -y)) * (i === 0 ? 1 : i === 1 ? 0.45 : 0.2) : 0;
      let lit = v * v * diffuse + shine + team[i] * fresnel + scatter + Math.max(0, v - 0.81) * 1.55;
      out[k + i] = curve[Math.min(1023, (lit * 255) | 0)];
    }
    out[k + 3] = a[k + 3];
  }
  cx.putImageData(dst, 0, 0);
  let aura = surface(80),
    bx = aura.getContext("2d");
  bx.drawImage(cv, 0, 0, 80, 80);
  bx.globalCompositeOperation = "source-in";
  bx.fillStyle = uniform(f);
  bx.fillRect(0, 0, 80, 80);
  let bloom = surface(100),
    b = bloom.getContext("2d");
  b.filter = "blur(3px)";
  b.drawImage(aura, 10, 10);
  b.filter = "none";
  // Bloom from highlights, including metallic trim and spell crystals.
  let bright = surface(80),
    bc = bright.getContext("2d");
  bc.drawImage(cv, 0, 0, 80, 80);
  let bmap = bc.getImageData(0, 0, 80, 80);
  for (let k = 0; k < bmap.data.length; k += 4)
    bmap.data[k + 3] *= clamp((bmap.data[k] + bmap.data[k + 1] + bmap.data[k + 2] - 568) / 162);
  bc.putImageData(bmap, 0, 0);
  b.filter = "blur(2.8px)";
  b.drawImage(bright, 10, 10);
  let info = { cv, bloom };
  if (costumes.size > 90) costumes.delete(costumes.keys().next().value);
  costumes.set(key, info);
  return info;
}
// Build a solid rim from the pose's alpha. Raw atlas cells and lit sprites
// have different padding. Cache them separately and share across both teams.
const arenaRims = new Map();
function drawArenaRim(c, u, pose, size, source, lit = false) {
  const key = [u.id, pose, u.rarity, lit].join("-");
  let rim = arenaRims.get(key);
  const n = 112, pad = 3;
  if (!rim) {
    rim = surface(n + pad * 2);
    const ctx = rim.getContext("2d");
    const radius = 2.2;
    for (let step = 0; step < 8; step++) {
      const angle = step * Math.PI / 4;
      ctx.drawImage(...source, pad + radius * Math.cos(angle), pad + radius * Math.sin(angle), n, n);
    }
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = (u.rarity === 3 ? deadlyTier : summonTiers[u.rarity]).color;
    ctx.fillRect(0, 0, rim.width, rim.height);
    if (arenaRims.size >= 96) arenaRims.delete(arenaRims.keys().next().value);
    arenaRims.set(key, rim);
  }
  const bleed = size * pad / n;
  c.drawImage(rim, -size / 2 - bleed, -size - bleed, size + 2 * bleed, size + 2 * bleed);
}
function drawSprite(c, f, pose, x, y, z, ang = 0, alpha = 1) {
  let info = s.lighting === false && pose !== "leap" ? null : costume(f, pose),
    frame = !info && pose === "leap" ? "wind" : pose,
    args = info ? [info.cv] : sheetCell(f, frame);
  if (!args) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(f.dir, 1);
  c.rotate(ang);
  if (info) {
    let bright = f.action?.special;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha *= bright ? 0.61 : 0.35;
    c.drawImage(info.bloom, -z * 0.625, -z * 1.125, z * 1.25, z * 1.25);
    c.restore();
  }
  // Leave motion trails soft and outline only the current pose.
  if (alpha === 1) drawArenaRim(c, f, frame, z, args, !!info);
  c.drawImage(...args, -z / 2, -z, z, z);
  c.restore();
}
function ground(c, u, pose, x, y, z, t, on, active) {
  let info = s.lighting === false ? null : costume(u, pose),
    col = uniform(u);
  c.save();
  c.translate(x, y);
  if (info) {
    c.save();
    c.scale(u.dir, -1);
    let alpha = c.globalAlpha;
    for (let k = 0; k < 4; k++) {
      let q = k / 4;
      c.globalAlpha = alpha * 0.31 * (1 - q) ** 1.2;
      let wave = s.motion ? Math.sin(q * 27 + t * 4) * z * 0.012 : 0;
      c.drawImage(
        info.cv,
        0,
        info.cv.height * (1 - (k + 1) * 0.13),
        info.cv.width,
        info.cv.height * 0.13,
        -z * 0.5 + wave,
        -z * (k + 1) * 0.07,
        z,
        z * 0.07 + 0.5,
      );
    }
    c.restore();
  }
  let age = t - (u.reaction ?? -10);
  if (info && s.motion && !u.heal && age >= 0 && age < 0.51) {
    let q = age / 0.51;
    c.save();
    c.globalAlpha *= (1 - q) * 0.84;
    c.strokeStyle = "#c9f7ff";
    for (let i = 0; i < 2; i++) {
      let r = z * (0.26 + 0.57 * Math.sqrt(q) + i * 0.062);
      c.lineWidth = i ? 1 : 2;
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.175, 0, 0, 2 * pi);
      c.stroke();
    }
    c.restore();
  }
  c.scale(z, z * 0.22);
  let g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.57);
  g.addColorStop(0, "#010415f5");
  g.addColorStop(0.55, "#02081ccc");
  g.addColorStop(1, "#01051800");
  c.fillStyle = g;
  c.fillRect(-0.6, -0.6, 1.2, 1.2);
  c.restore();
  c.save();
  c.lineWidth = active ? 2 : 1.3;
  c.strokeStyle = col;
  c.shadowColor = col;
  c.shadowBlur = active ? 7 : 2;
  c.beginPath();
  c.ellipse(x, y, z * 0.415, z * 0.072, 0, 0, pi * 2);
  c.stroke();
  if (active) {
    c.beginPath();
    c.ellipse(x, y, z * (0.45 + 0.025 * Math.sin(t * 10)), z * 0.098, 0, 0.25, 2.89);
    c.stroke();
  }
  c.restore();
}
