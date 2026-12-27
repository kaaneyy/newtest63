function glow(c, x, y, r, color, amt = 1) {
  if (r <= 0) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= clamp(amt);
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "white");
  g.addColorStop(0.23, color);
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function rune(c, x, y, r, color, t) {
  c.save();
  c.translate(x, y);
  c.rotate(t * 2);
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.shadowColor = color;
  c.shadowBlur = 6;
  for (let k of [1, 0.82]) {
    c.beginPath();
    c.arc(0, 0, k * r, 0, pi * 2);
    c.stroke();
  }
  c.beginPath();
  for (let j = 0; j <= 8; j++) {
    let u = j * pi * 0.75;
    c.lineTo(Math.cos(u) * r * 0.92, Math.sin(u) * r * 0.92);
  }
  c.stroke();
  c.restore();
}
let fallback,
  renderer,
  scene,
  camera,
  geo,
  positions,
  colors,
  particles = [];
function initFX() {
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.domElement.id = "fx";
    $("game").append(renderer.domElement);
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(0, innerWidth, innerHeight, 0, 0.1, 100);
    camera.position.z = 5;
    geo = new THREE.BufferGeometry();
    positions = new THREE.BufferAttribute(new Float32Array(3000), 3);
    colors = new THREE.BufferAttribute(new Float32Array(3000), 3);
    geo.setAttribute("position", positions);
    geo.setAttribute("color", colors);
    let cvs = document.createElement("canvas");
    cvs.width = cvs.height = 64;
    let c = cvs.getContext("2d"),
      g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "white");
    g.addColorStop(0.18, "#ffffffbc");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "white";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      let r = i % 2 ? 4 : 31;
      c.lineTo(32 + Math.sin((i * Math.PI) / 4) * r, 32 + Math.cos((i * Math.PI) / 4) * r);
    }
    c.fill();
    let cloud = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(cvs),
        vertexColors: true,
        size: 13,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    cloud.frustumCulled = false;
    scene.add(cloud);
    fit();
  } catch {
    renderer = null;
    let cv = document.createElement("canvas");
    cv.id = "fx";
    $("game").append(cv);
    fallback = cv.getContext("2d");
    fit();
  }
}
function fit() {
  if (fallback) {
    fallback.canvas.width = innerWidth;
    fallback.canvas.height = innerHeight;
  }
  if (renderer) {
    camera.right = innerWidth;
    camera.top = innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }
}
function burst(x, y, color, n) {
  if (!s.motion) return;

  for (let i = 0; i < n; i++) {
    let a = Math.random() * 6.28,
      v = Math.random() * 135,
      life = 0.16 + Math.random() * 0.27;
    particles.push({
      x,
      y,
      vx: v * Math.cos(a),
      vy: v * Math.sin(a),
      life,
      max: life,
      c: new THREE.Color(i % 4 ? color : "#fffbe0"),
    });
  }
}
let hadParticles = false;
function effects(dt) {
  if (!s.motion) particles = [];
  if (!particles.length && !hadParticles) return;
  hadParticles = particles.length > 0;
  if (fallback) fallback.clearRect(0, 0, innerWidth, innerHeight);
  particles = particles.filter((p) => (p.life -= dt) > 0).slice(-1000);
  particles.forEach((p, j) => {
    p.x += dt * p.vx;
    p.y += dt * p.vy;
    p.vy += 200 * dt;
    let v = p.life / p.max;
    if (fallback) {
      fallback.globalAlpha = v;
      fallback.fillStyle = p.c.getStyle();
      fallback.fillRect(p.x - 2, p.y - 2, 4, 4);
      return;
    }
    positions.setXYZ(j, p.x, innerHeight - p.y, 0);
    colors.setXYZ(j, p.c.r * v, p.c.g * v, p.c.b * v);
  });
  if (fallback) return;
  positions.needsUpdate = colors.needsUpdate = true;
  geo.setDrawRange(0, particles.length);
  renderer.render(scene, camera);
}

// Keep the visual stream decoupled from the fixed-step simulation. Damage
// that lands at once on the same fighter shares a single floating number.
function arenaVisual(m, e) {
  const u = e.to;
  if (!u || e.type === "start") return;
  const effects = (m.visuals ??= []);
  if (e.type === "hit") {
    u.reaction = m.t;
    u.block = e.amount === 0;
    u.powerHit = e.special || e.crit;
    u.heal = false;
    if (s.motion && u.powerHit) {
      if (e.special) m.lastShock = m.t;
      m.light = { x: u.x / 100, y: u.y / 60, t: m.t, side: +!u.side, strength: 0.52 };
    }
  }
  if (e.type === "ko" && s.motion) m.lastShock = m.t;
  const recent = effects.filter((v) => v.to === u && m.t - v.time < 0.43);
  const combined = recent.find((v) => v.type === e.type && m.t - v.time < 0.09);
  if (combined) {
    combined.amount += e.amount;
    combined.crit ||= e.crit;
    combined.special ||= e.special;
    return;
  }
  effects.push({ ...e, time: m.t, life: e.type === "ko" ? 0.78 : 0.67, slot: recent.length % 3 });
}
function arenaMarkings(c, m) {
  const { w, h, t } = m;
  const y = (m.floorGeometry.bottom + m.floorGeometry.top) / 2;
  c.save();
  c.translate(w * 0.5, y);
  const color = m.limit - t <= 10 ? "#ffb669" : "#99d5ed";
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 1.25;
  c.globalAlpha = 0.22;
  const r = Math.min(w * 0.42, h * 0.67);
  c.scale(1, Math.min(1, (0.39 * h) / r));
  for (let a of [1, 0.977, 0.38, 0.35]) {
    c.beginPath();
    c.arc(0, 0, r * a, 0, 2 * pi);
    c.stroke();
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(pi / 24);
    let major = i % 6 === 0;
    c.beginPath();
    c.moveTo(0, r * 0.955);
    c.lineTo(0, r * (major ? 0.89 : 0.935));
    c.stroke();
    if (major) {
      c.beginPath();
      c.moveTo(0, r * 1.027);
      c.lineTo(-r * 0.014, r * 0.99);
      c.lineTo(0, r * 0.953);
      c.lineTo(r * 0.014, r * 0.99);
      c.fill();
    }
  }
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    let v = (pi * i) / 8,
      mag = i % 2 ? 0.09 : i % 4 ? 0.225 : 0.32;
    c.lineTo(r * mag * Math.cos(v), r * mag * Math.sin(v));
  }
  c.closePath();
  c.stroke();
  c.restore();
}
function spellFlight(c, m, shot) {
  const { from, to, special, kind } = shot;
  if (!to.screen) return;
  const end = to.screen,
    start = projectWorld(m, shot.x0, shot.y0);
  // Capture the caster's displayed hand once so the shot is free to move
  // on after she changes direction, runs away, or is knocked out.
  const r = m.actorSize;
  if (shot.anchor?.w !== m.w || shot.anchor.h !== m.h) {
    const launch = from.screen || [start[0], start[1] - r * 0.45];
    shot.anchor = { x: launch[0] + from.dir * r * 0.3, y: launch[1] - r * 0.085, w: m.w, h: m.h };
  }
  const { x, y } = shot.anchor;
  let q = clamp((m.t - shot.start) / (shot.end - shot.start));
  const heal = kind === "heal",
    guard = kind === "shield";
  const tint = heal ? "#51ffaf" : guard ? "#ffdc72" : uniform(from);
  const height = Math.min(0.16 * m.h, Math.hypot(end[0] - x, end[1] - y) * (heal ? 0.31 : 0.215));
  const point = (t) => [mix(x, end[0], t), mix(y, end[1], t) - height * 4 * t * (1 - t)];
  const size = Math.max(4, Math.min(12, r * 0.067)) * (special ? 1.34 : 1);
  let [px, py] = point(q);
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let i = 0; i < 11; i++) {
    let v = clamp(q - i * 0.034),
      u = clamp(v - 0.038);
    c.beginPath();
    c.moveTo(...point(v));
    c.lineTo(...point(u));
    c.strokeStyle = tint;
    c.globalAlpha = (1 - i / 11) * 0.85;
    c.lineWidth = size * (1 - i / 11);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.translate(px, py);
  glow(c, 0, 0, size * 2.65, tint, 0.79);
  c.fillStyle = "#fff";
  c.strokeStyle = tint;
  c.lineWidth = 1.6;
  let aim = Math.atan2(end[1] - y - 4 * height * (1 - 2 * q), end[0] - x);
  if (heal || guard) {
    if (heal) {
      c.fillRect(-size, -size * 0.34, 2 * size, size * 0.68);
      c.fillRect(-size * 0.34, -size, size * 0.68, 2 * size);
    } else {
      c.rotate(pi * 0.25);
      c.fillRect(-size * 0.74, -size * 0.74, size * 1.48, size * 1.48);
    }
  } else if (from.id === 4 || from.id === 6) {
    c.rotate(aim);
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(size * (2 - Math.abs(i)), i * size * 0.86);
      c.lineTo(-size * 1.52, size * (i * 0.86 + 0.37));
      c.lineTo(-size * 1.06, i * size * 0.86);
      c.lineTo(-size * 1.52, size * (i * 0.86 - 0.37));
      c.closePath();
      c.fill();
    }
  } else {
    c.rotate(m.t * 7);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      let d = (i % 2 ? 0.55 : 1.43) * size;
      c.lineTo(d * Math.cos((i * pi) / 5), d * Math.sin((i * pi) / 5));
    }
    c.closePath();
    c.fill();
    c.stroke();
  }
  c.restore();
}
function contactFx(c, m, v) {
  let { to: u, from: f } = v;
  const p = clamp((m.t - v.time) / 0.39);
  if (p >= 1 || !u.screen) return;
  const [x, y] = u.screen,
    z = u.screenSize;
  const color =
    v.type === "heal" ? "#68ffbc" : v.type === "shield" ? "#ffdf7c" : f ? uniform(f) : "#ffe992";
  c.save();
  c.translate(x, y);
  c.globalAlpha = (1 - p) ** 1.5;
  c.strokeStyle = color;
  c.fillStyle = color;
  if (v.type === "heal") {
    glow(c, 0, 0, z * 0.66, color, (1 - p) * 0.6);
    for (let j = 0; j < 4; j++) {
      let xx = (j % 2 ? -1 : 1) * z * (j < 2 ? 0.38 : 0.26),
        yy = z * (0.41 - 0.97 * p - 0.13 * j),
        d = z * 0.067;
      c.fillRect(xx - d, yy - 0.35 * d, 2 * d, 0.7 * d);
      c.fillRect(xx - 0.35 * d, yy - d, 0.7 * d, 2 * d);
    }
  } else if (v.type === "ko") {
    glow(c, 0, 0, z * 0.75, color, 1 - p);
    c.lineWidth = 3;
    c.strokeStyle = "#fff";
    c.beginPath();
    c.arc(0, 0, z * 0.78 * Math.sqrt(p), 0, pi * 2);
    c.stroke();
  } else if (v.type === "hit" || v.type === "freeze") {
    if (!f) {
      c.lineWidth = 5;
      c.shadowColor = color;
      c.shadowBlur = 10;
      c.beginPath();
      c.moveTo(m.w * 0.97 - x, m.h - y);
      c.lineTo(0, 0);
      c.stroke();
    }
    if (v.kind === "melee" && f?.screen) {
      c.save();
      let dx = f.screen[0] - x,
        dy = f.screen[1] - y;
      c.rotate(Math.atan2(dy, dx));
      c.translate(Math.hypot(dx, dy) * 0.26, 0);
      let reach = z * (v.special ? 0.68 : 0.5);
      c.rotate(-0.43 + 0.85 * p);
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(0.13 * reach, -reach);
        c.quadraticCurveTo(-reach * 0.81, 0, 0.17 * reach, reach);
        c.quadraticCurveTo(-reach * 0.44, 0, 0.13 * reach, -reach);
        c.fillStyle = i === 0 ? color : i === 1 ? "#fff" : f.h.color;
        c.fill();
        if (!v.special && i === 1) break;
        c.translate(reach * 0.091, 0);
        c.scale(0.95, 0.92);
      }
      c.restore();
    }
    let power = v.crit || v.special;
    glow(c, 0, 0, z * (power ? 0.6 : 0.38), color, 0.61 * (1 - p));
    if (s.motion)
      for (let j = 0; j < (power ? 11 : 6); j++) {
        c.rotate(2.39996);
        let near = z * (0.06 + p * 0.41),
          far = near + z * (power ? 0.37 : 0.24) * (0.47 + 0.53 * Math.sin(j * 1.672) ** 2) * (1 - p);
        c.beginPath();
        c.moveTo(near, -z * 0.019);
        c.lineTo(far, 0);
        c.lineTo(near, z * 0.019);
        c.fillStyle = j % 2 ? "#fffee3" : color;
        c.fill();
      }
  }
  c.restore();
}
function impactText(c, m, v) {
  const unit = v.to;
  if (!unit.screen) return;
  let ko = v.type === "ko",
    important = ko || v.crit || v.special;
  const label = ko
    ? "KO"
    : v.type === "heal"
      ? "+" + v.amount
      : v.type === "freeze"
        ? "Frozen"
        : v.type === "shield"
          ? "+" + v.amount
          : v.amount === 0
            ? "Block"
            : v.amount + (v.crit ? "!" : "");
  let q = clamp((m.t - v.time) / v.life);
  let color =
    ko || v.crit
      ? "#ffce63"
      : v.type === "heal"
        ? "#65ffb0"
        : v.type === "shield"
          ? "#ffe78b"
          : v.type === "freeze"
            ? "#96eaff"
            : "#fff";
  const pt = Math.round(
    (m.labelSize + 4) * (important ? 1.24 : 1) * (s.motion ? 1 + 0.18 * Math.max(0, 1 - q * 3) : 1),
  );
  c.save();
  c.globalAlpha = clamp(3 * (1 - q));
  c.font = pt + "px heavy";
  c.textAlign = "center";
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.strokeStyle = "#060e21";
  c.fillStyle = color;
  const [cx, cy] = unit.screen;
  const half = c.measureText(label).width * 0.5 + 3;
  const X = Math.max(
    half,
    Math.min(m.w - half, cx + (v.slot === 0 ? 0.06 : v.slot === 1 ? 0.34 : -0.29) * unit.screenSize),
  );
  let Y = Math.max(
    pt,
    cy - unit.screenSize * 0.29 - (v.slot % 2) * pt - (s.motion ? Math.sqrt(q) * pt * 1.9 : 0),
  );
  // Reserve space for names and values already painted in this frame.
  const left = X - half,
    right = X + half;
  for (let attempt = 0; attempt < 4; attempt++) {
    const block = m.textBounds.find(
      (b) => left < b.right && right > b.left && Y + 3 > b.top && Y - pt < b.bottom,
    );
    if (!block || block.top < pt + 5) break;
    Y = block.top - 4;
  }
  m.textBounds.push({ left, right, top: Y - pt, bottom: Y + 3 });
  c.strokeText(label, X, Y);
  c.fillText(label, X, Y);
  c.restore();
}
