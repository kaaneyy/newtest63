function paintSigil(c, u, x, y, z, t) {
  let sig = u.sigil;
  if (!sig) return;
  let p = (t - sig.start) / 0.85;
  if (p > 1) {
    delete u.sigil;
    return;
  }
  let j = sig.j,
    col = orders[j][3];
  c.save();
  c.translate(x, y - z * 0.46);
  c.strokeStyle = col;
  c.shadowColor = col;
  c.shadowBlur = 7;
  c.lineWidth = 3;
  c.globalAlpha = clamp((1 - p) * 4);
  if (j === 0) {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(-z * 0.26 * u.dir, z * (i * 0.13 - 0.28));
      c.lineTo(-u.dir * z * (0.42 + 0.3 * Math.sin(p * pi)), z * (i * 0.14 - 0.3));
      c.stroke();
    }
  } else if (j === 1) {
    c.scale(z / 100, z / 100);
    c.fillStyle = "#46c9ff26";
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, -64);
    c.lineTo(52, -43);
    c.quadraticCurveTo(58, 32, 0, 59);
    c.quadraticCurveTo(-58, 32, -52, -43);
    c.closePath();
    c.fill();
    c.stroke();
    for (let i = -2; i < 3; i++)
      for (let k = -2; k < 3; k++) {
        if (Math.abs(i) + Math.abs(k) > 3) continue;
        c.beginPath();
        for (let n = 0; n <= 6; n++)
          c.lineTo(
            i * 15 + 10 * Math.cos((pi * n) / 3),
            k * 17 + (i % 2 ? 8 : 0) + 9.7 * Math.sin((pi * n) / 3),
          );
        c.strokeStyle = "#adeeff61";
        c.lineWidth = 1;
        c.stroke();
      }
  } else if (j === 2) {
    c.fillStyle = "#bcffcf";
    for (let k = 0; k < 7; k++) {
      let r = z * (k % 2 ? 0.077 : 0.045),
        x = Math.sin(k * 734) * z * 0.56,
        y = z * (0.72 - 1.46 * ((p + k / 7) % 1));
      c.fillRect(x - r, y - r * 0.3, r * 2, r * 0.6);
      c.fillRect(x - r * 0.3, y - r, r * 0.6, r * 2);
    }
  } else {
    let r = z * (0.62 - 0.22 * clamp(p * 2));
    c.rotate(0.4 * (1 - p));
    c.beginPath();
    c.arc(0, 0, r, 0, pi * 2);
    c.stroke();
    for (let k = 0; k < 4; k++) {
      c.rotate(pi / 2);
      c.beginPath();
      c.moveTo(r * 0.69, 0);
      c.lineTo(r * 1.25, 0);
      c.stroke();
    }
  }
  c.restore();
}
function paintEffects(m, c) {
  let h = m.h,
    w = m.w;
  if (m.flare) {
    let q = clamp((m.t - m.flare.start) / 0.38);
    if (q === 1) m.flare = null;
    else glow(c, m.flare.x, h, Math.min(w * 0.3, 160), orders[m.flare.j][3], 0.6 * (1 - q));
  }
  m.sparks = m.sparks.filter((fx) => m.t - fx.start < 0.46);
  if (!s.motion) return;
  for (let fx of m.sparks) {
    let t = m.t - fx.start;
    if (fx.type === "trail") {
      let q = clamp(t / 0.3),
        [x, y] = fx.target.screen || origin(fx.target),
        col = orders[fx.j][3];
      if (q >= 1) continue;
      c.save();
      c.lineWidth = 3;
      c.strokeStyle = col;
      c.shadowColor = col;
      c.shadowBlur = 8;
      for (let j = 0; j < 3; j++) {
        c.globalAlpha = 0.75 - j * 0.2;
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          let n = clamp(q - k * 0.038),
            xx = mix(fx.x, x, n) + Math.sin(pi * n) * w * (j - 1) * 0.065;
          c.lineTo(xx, mix(h, y, n));
        }
        c.stroke();
      }
      c.restore();
    } else {
      let q = clamp(t / 0.38),
        rad = Math.min(w, h) * 0.19 * fx.power;
      c.save();
      c.translate(fx.x, fx.y);
      c.globalAlpha = (1 - q) ** 2;
      c.lineWidth = 4 * (1 - q);
      c.strokeStyle = fx.color;
      c.beginPath();
      c.arc(0, 0, rad * Math.sqrt(q + 0.06), 0, pi * 2);
      c.stroke();
      for (let n = 0; n < 14; n++) {
        let a = n * 2.4,
          inner = rad * (q + 0.05) * 0.68,
          r = inner + rad * (0.22 + 0.34 * Math.sin(n * 331) ** 2) * (1 - q);
        c.fillStyle = n % 2 ? fx.color : "#fff8d7";
        c.beginPath();
        c.moveTo(inner * Math.cos(a - 0.095), inner * Math.sin(a - 0.095));
        c.lineTo(r * Math.cos(a), r * Math.sin(a));
        c.lineTo(inner * Math.cos(a + 0.095), inner * Math.sin(a + 0.095));
        c.fill();
      }
      c.restore();
    }
  }
}
function approach(c, m, a, p, power) {
  let w = m.w,
    h = m.h;
  if (!a?.heavy || !s.motion) return;
  let q = clamp((p - 0.13) / 0.42) * clamp((0.82 - p) / 0.26);
  c.save();
  c.globalAlpha = q * 0.55;
  c.lineWidth = 2;
  for (let n = 0; n < 30; n++) {
    let x = (((n * 313.12 + p * 410 * m.action.f.dir) % w) + w) % w,
      y = (n * 137) % h;
    if (y > h * 0.24 && y < h * 0.73) continue;
    let length = w * (0.03 + 0.14 * Math.sin(n * 2.6) ** 2);
    c.strokeStyle = n % 2 ? "#fff8da" : uniform(a.f);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + length, y - length * 0.1);
    c.stroke();
  }
  c.restore();
}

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
function bolt(c, from, to, p, f, special) {
  let color = f.side === undefined ? f.h.color : match.action?.support ? "#85ffb8" : uniform(f),
    dx = to[0] - from[0],
    dy = to[1] - from[1],
    arc = Math.min(80, Math.abs(dx) * 0.25);
  let point = (u) => [from[0] + dx * u, from[1] + dy * u - arc * Math.sin(pi * u)];
  let [x, y] = point(p),
    z = Math.min(24, match.w * 0.035) * (special ? 1.35 : 0.85);
  c.save();
  c.lineCap = "round";
  for (let j = 0; j < 12; j++) {
    let u = clamp(p - j * 0.023),
      v = clamp(u - 0.028);
    c.strokeStyle = color;
    c.globalAlpha = 1 - j / 12;
    c.lineWidth = (1 - j / 12) * z;
    c.beginPath();
    c.moveTo(...point(u));
    c.lineTo(...point(v));
    c.stroke();
  }
  c.globalAlpha = 1;
  glow(c, x, y, 2.2 * z, color, 0.8);
  c.translate(x, y);
  c.rotate(Math.atan2(dy - arc * pi * Math.cos(pi * p), dx));
  c.fillStyle = "white";
  c.strokeStyle = color;
  c.lineWidth = 2;
  if (f.id === 4 || f.id === 6) {
    for (let j = -1; j <= 1; j++) {
      c.beginPath();
      c.moveTo(z * 1.6, j * z * 0.6);
      c.lineTo(-z, j * z * 0.6 + z * 0.3);
      c.lineTo(-z * 1.4, j * z * 0.6 - z * 0.24);
      c.fill();
      c.stroke();
    }
  } else {
    c.rotate(match.t * 9);
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      let r = z * (j % 2 ? 0.43 : 1.23);
      c.lineTo(r * Math.cos((j * pi) / 5), r * Math.sin((j * pi) / 5));
    }
    c.fill();
    c.stroke();
  }
  c.restore();
}
function slash(c, x, y, r, f, p) {
  c.save();
  c.translate(x, y);
  c.scale(f.dir, 1);
  c.rotate(-0.72 + p * 1.8);
  let color = f.side === undefined ? f.h.color : uniform(f);
  c.globalAlpha = clamp(Math.sin(pi * p));
  c.shadowBlur = 12;
  c.shadowColor = color;
  for (let j = 0; j < 3; j++) {
    c.strokeStyle = [color, "#fff9c9", "white"][j];
    c.lineWidth = [0.16, 0.075, 0.025][j] * r;
    c.beginPath();
    c.ellipse(-r * 0.26, 0, r * (0.6 + j * 0.1), r * 1.06, 0, -1.7, 0.3 + p * 1.4);
    c.stroke();
  }
  c.restore();
}
function popDamage(f, text, color) {
  let m = match;
  let [x, y] = f.screen || origin(f);
  m.floaters.push({ text, color, x, y: Math.max(60, y - f.sz * 0.34), born: m.t });
}

function backdropSpell(c, a, p) {
  let f = a.f,
    t = a.targets[0],
    m = match;
  if (!t || !a.special || p < 0.28 || p > 0.93 || (a.melee && !a.support)) return;
  let v = clamp((p - 0.28) / 0.65),
    size = Math.min(m.w * 0.15, m.h * 0.29, (t.screenSize || t.sz) * 0.69);
  c.save();
  c.globalAlpha = Math.sin(v * pi) * 0.76;
  for (let u of a.targets) {
    let [x, y] = u.screen || origin(u),
      col = a.support ? "#76ffb6" : uniform(f);
    if (f.id === 6 || f.id === 0) {
      c.save();
      c.translate(x, y);
      c.rotate(f.dir * (f.id === 6 ? -0.1 : 0.28));
      let g = c.createLinearGradient(-size, 0, size, 0);
      g.addColorStop(0, col + "00");
      g.addColorStop(0.46, col + "88");
      g.addColorStop(0.5, "white");
      g.addColorStop(0.54, col + "88");
      g.addColorStop(1, col + "00");
      c.fillStyle = g;
      c.fillRect(-size, -m.h, size * 2, m.h + size * 0.5);
      c.restore();
      rune(c, x, y, size * 0.83, col, m.t);
    } else if (f.id === 4) {
      for (let j = -2; j <= 2; j++) {
        c.fillStyle = j % 2 ? "#ecfbff" : col;
        c.strokeStyle = "white";
        let base = y + (u.screenSize || u.sz) * 0.43;
        c.beginPath();
        c.moveTo(x + size * (j * 0.25 - 0.2), base);
        c.lineTo(x + j * size * 0.42, base - size * (2.4 - 0.27 * Math.abs(j)) * clamp(2 * v));
        c.lineTo(x + size * (j * 0.25 + 0.13), base);
        c.fill();
        c.stroke();
      }
    } else if (a.support) {
      rune(c, x, y, size * 0.7, col, m.t);
      for (let j = -1; j <= 1; j++)
        glow(c, x + j * size * 0.54, y + size * (1 - 2.5 * v), size * 0.25, col, 0.86);
    } else {
      slash(c, x, y, size * 0.85, { dir: -f.dir, h: { color: col } }, v);
    }
  }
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
