// A local animation track per fighter. Windup and contact keyframes follow
// each fighter's release time, even when several attacks overlap.
function actorPose(d, t, height) {
  const { u, x, y, z } = d,
    a = u.action;
  let pose = "",
    px = x,
    py = y,
    angle = 0,
    trail = 0;
  let bounce = Math.sin(t * (u.moving ? 14 : 3.2) + u.k * 1.8);
  if (u.moving) {
    pose = "wind";
    angle = 0.045;
  }
  if (s.motion) py -= z * (u.moving ? 0.05 : 0.014) * (bounce + 1);
  if (a) {
    const wind = clamp((t - a.start) / Math.max(0.01, a.release - a.start));
    const out = clamp((t - a.release) / Math.max(0.01, a.end - a.release));
    const melee = a.kind === "melee";
    const lunge = clamp((wind - 0.59) / 0.41) * (1 - out);
    const gather = Math.sin(wind * pi);
    let dx = u.dir,
      dy = 0;
    if (a.target?.screen && melee) {
      const [bx, by] = a.target.screen;
      let len = Math.hypot(bx - x, by + z * 0.46 - y) || 1;
      dx = (bx - x) / len;
      dy = (by + z * 0.46 - y) / len;
    }
    const leap = a.special && wind > 0.26 && wind < 0.8;
    pose = wind < 0.76 ? (leap ? "leap" : "wind") : out < 0.61 ? "strike" : out < 0.91 ? "guard" : "";
    const gap =
      melee && a.target?.screen
        ? Math.hypot(a.target.screen[0] - x, a.target.screen[1] + z * 0.46 - y) / z
        : 0;
    const step = melee ? Math.min(0.57, Math.max(0.18, gap - 0.74)) : 0.045;
    let reach = step * lunge - 0.047 * gather;
    px += z * dx * reach;
    py += z * dy * reach;
    if (s.motion) {
      py -= z * (leap ? 0.163 : a.special ? 0.098 : melee ? 0.054 : 0.071) * gather;
      angle = -gather * 0.082 + 0.119 * lunge;
      trail = melee && wind > 0.71 && out < 0.29 ? lunge : 0;
    }
  }
  let age = t - (u.reaction ?? -5);
  if (u.frozenUntil > t) {
    pose = "guard";
    angle = 0;
    py = y;
    trail = 0;
  }
  if (age < 0.23 && !u.heal) {
    let recoil = Math.sin(pi * clamp(age / 0.23)) * (u.powerHit ? 1.1 : 0.68);
    if (!a || t < a.release - 0.09 || t > a.release + 0.07) pose = u.block ? "guard" : "hurt";
    if (s.motion) {
      px -= u.dir * z * 0.126 * recoil;
      py -= z * 0.102 * recoil;
      angle -= recoil * 0.19;
    }
  }
  if (u.jump) {
    const q = clamp((t - u.jump.start) / (u.jump.end - u.jump.start));
    const lift = Math.sin(pi * q);
    pose = q > 0 ? "leap" : "wind";
    const clearance = Math.max(z * 0.14, y - z - Math.max(64, height * 0.13));
    py -= s.motion ? Math.min(clearance, z * 0.94) * lift : z * 0.12 * lift;
    angle = s.motion ? -0.28 * Math.sin(2 * pi * q) : 0;
  }
  const fade = u.ko == null ? 1 : clamp(1 - (t - u.ko) / 0.465);
  if (u.ko != null) {
    pose = "hurt";
    py += z * 0.18 * (1 - fade);
    angle = -0.29 * (1 - fade);
  }
  Object.assign(d, { px, py, pose, angle, trail, fade });
}
function shadowAndTell(c, m, d) {
  const { u, x, y, z, pose, fade } = d,
    a = u.action;
  c.save();
  c.globalAlpha = fade;
  ground(c, u, pose, x, y, z, m.visualTime, true, a?.special);
  const team = m.tactics[+u.side];
  if (team.field >= 0 && empoweredTile(m, u, team.field)) {
    c.strokeStyle = fields[team.field].color;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, y, z * 0.48, z * 0.112, 0, 0, 2 * pi);
    c.stroke();
  }
  const phase = (m.visualTime - u.powTime) / 0.84;
  if (phase >= 0 && phase < 1) {
    c.save();
    c.globalAlpha = 1 - phase;
    glow(c, x, y - z * 0.4, z * 0.87, "#d88aff", 0.79);
    rune(c, x, y - z * 0.5, z * (s.motion ? 0.43 + phase * 0.42 : 0.5), "#f5ccff", m.visualTime);
    c.restore();
  }
  if (a && m.visualTime < a.release) {
    let q = clamp((m.visualTime - a.start) / (a.release - a.start));
    let support = a.kind === "heal" || a.kind === "shield";
    let color = support ? (a.kind === "heal" ? "#63ffaf" : "#fadd88") : uniform(u);
    let r = z * (0.17 + 0.13 * q);
    if (a.kind !== "melee") {
      const ox = d.px + u.dir * z * (d.pose === "leap" ? 0.025 : 0.33),
        oy = d.py - z * (d.pose === "leap" ? 0.9 : 0.59);
      if (a.special) rune(c, ox, oy, r, color, m.t);
      glow(c, ox, oy, r * 0.93, color, 0.65 * q);
    }
    if (a.special && a.target?.screen) {
      const [tx, ty] = a.target.screen;
      const size = z * (0.68 - 0.25 * q);
      c.translate(tx, ty);
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.globalAlpha = 0.72;
      c.rotate(m.visualTime * 1.9);
      for (let i = 0; i < 4; i++) {
        c.rotate(pi / 2);
        c.beginPath();
        c.arc(0, 0, size, -0.4, 0.4);
        c.stroke();
      }
    }
  }
  c.restore();
}
function paintActor(c, m, d) {
  const { u, px: x, py: y, z, pose, angle, trail, fade } = d;
  c.save();
  c.globalAlpha = fade;
  if (u.jump && s.motion && m.visualTime > u.jump.start) {
    const tail = -u.dir * z * 0.89;
    const g = c.createLinearGradient(x, y, x + tail, y);
    g.addColorStop(0, uniform(u));
    g.addColorStop(1, uniform(u) + "00");
    c.strokeStyle = g;
    for (const i of [-1, 0, 1]) {
      c.lineWidth = i ? 2 : 4;
      c.beginPath();
      c.moveTo(x, y - z * 0.46);
      c.quadraticCurveTo(x + tail * 0.6, y - z * (0.48 + i * 0.18), x + tail, y - z * (0.4 + i * 0.19));
      c.stroke();
    }
  }
  if (trail > 0.1) drawSprite(c, u, pose, x - u.dir * z * 0.16, y, z, angle, 0.28 * trail);
  drawSprite(c, u, pose, x, y, z, angle);
  const cy = y - z * 0.465;
  if (u.shield > 0) {
    const r = z * 0.5;
    const g = c.createRadialGradient(x, cy, r * 0.57, x, cy, r);
    g.addColorStop(0, "#ffdd8e00");
    g.addColorStop(1, "#ffda7045");
    c.fillStyle = g;
    c.strokeStyle = "#ffe699";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, cy, r, 0, pi * 2);
    c.fill();
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, cy, r, -2.67, -1.74);
    c.stroke();
  }
  if (u.frozenUntil > m.t) {
    c.translate(x, cy);
    c.lineWidth = 1.7;
    c.beginPath();
    for (let j = 0; j < 6; j++)
      c.lineTo(z * 0.47 * Math.sin((j * pi) / 3), z * 0.55 * Math.cos((j * pi) / 3));
    c.closePath();
    c.fillStyle = "#94dcff88";
    c.strokeStyle = "#ccfbff";
    c.fill();
    c.stroke();
    c.translate(0, -z * 0.28);
    for (let j = 0; j < 6; j++) {
      c.rotate(pi / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -z * 0.2);
      c.moveTo(-z * 0.058, -z * 0.155);
      c.lineTo(0, -z * 0.1);
      c.lineTo(z * 0.058, -z * 0.155);
      c.stroke();
    }
  }
  c.restore();
}

function arenaPlate(c, m, d) {
  const { x, y, z, u } = d;
  const width = Math.round(Math.min(89, Math.max(39, z * 0.64)));
  const left = Math.round(x - width / 2);
  const top = Math.round(
    Math.max(m.w <= 700 && m.h > m.w ? 89 : Math.min(65, m.h * 0.15), d.py - z * 0.976 - 10),
  );
  m.textBounds.push({ left, top: top - 10, right: left + width, bottom: top + 10 });
  c.save();
  c.translate(left, top);
  c.fillStyle = "#070f1f";
  c.strokeStyle = "#030a16";
  c.lineWidth = 1.5;
  c.beginPath();
  c.roundRect(0, 0, width, 10, 2);
  c.fill();
  c.stroke();
  const low = u.hp / u.max < 0.265;
  c.fillStyle = low ? "#ff4860" : uniform(u);
  const life = (width - 2) * clamp(u.hp / u.max);
  c.fillRect(1, 1, life, 5);
  c.fillStyle = "#ffffff6b";
  c.fillRect(1, 1, life, 1);
  c.fillStyle = "#070f1f77";
  for (let i = 1; i < 5; i++) c.fillRect(Math.round((i * width) / 5), 1, 1, 5);
  if (u.shield) {
    c.fillStyle = "#fff9d6";
    c.fillRect(1, 1, (width - 2) * clamp(u.shield / u.max), 2);
  }
  c.fillStyle = "#333448";
  c.fillRect(1, 7, width - 2, 2);
  c.fillStyle = "#ffd369";
  c.fillRect(1, 7, (width - 2) * clamp(u.charge), 2);
  if (!u.powUsed) {
    c.fillStyle = "#150d28";
    c.fillRect(0, 10, width, 4);
    c.fillStyle = "#db91ff";
    c.fillRect(1, 11, (width - 2) * clamp((u.damage + u.healing) / u.powGoal), 2);
  }
  const label = u.tier ? "T" + u.tier : "Lv" + u.level;
  c.font = "10px heavy";
  c.textAlign = "center";
  const w = u.tier ? 18 : 28;
  c.fillStyle = "#071725";
  c.beginPath();
  c.roundRect((width - w) / 2, -12, w, 12, 3);
  c.fill();
  c.fillStyle = "#ffe199";
  c.fillText(label, width / 2, -3);
  c.restore();
}
