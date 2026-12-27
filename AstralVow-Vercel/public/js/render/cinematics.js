// A local animation track per fighter. Windup and contact keyframes follow
// each fighter's release time, even when several attacks overlap.
function actorPose(d, t) {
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
  ground(c, u, pose, x, y, z, m.t, true, a?.special);
  if (a && m.t < a.release) {
    let q = clamp((m.t - a.start) / (a.release - a.start));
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
      c.rotate(m.t * 1.9);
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
const roleMarks = {
  healer: new Path2D("M-2 -6H2V-2H6V2H2V6H-2V2H-6V-2H-2Z"),
  magic: new Path2D("M0 -7L1.9 -1.9L6 0L1.9 2L0 7L-2 2L-6 0L-2 -2Z"),
  sword: new Path2D("M6 -6L5 -2L0 3L1 5L0 6L-2 4L-5 7L-7 5L-4 2L-6 0L-5 -1L-3 0L2 -5Z"),
  shield: new Path2D("M0 -6L6 -4L5 2L0 7L-5 2L-6 -4Z"),
};
function arenaPlate(c, m, d) {
  const { x, y, z, u } = d,
    L = m.labelSize,
    col = uniform(u);
  const low = u.hp / u.max < 0.265;
  c.save();
  c.font = L + "px heavy";
  c.textAlign = "center";
  const width = Math.max(Math.min(z * 0.8, 112), c.measureText(u.h.name).width + L * 2);
  const left = Math.max(1, Math.min(m.w - width - 1, x - width * 0.5)),
    top = y + z * 0.023;
  const height = 1.32 * L + 10;
  m.textBounds.push({ left, top, right: left + width, bottom: top + height });
  c.translate(left, top);
  c.fillStyle = "#030e20f2";
  c.strokeStyle = low ? "#ff5865" : col + "bb";
  c.lineWidth = 1.1;
  c.beginPath();
  c.roundRect(0, 0, width, height, 5);
  c.fill();
  c.stroke();
  const healer = u.role === "Healer",
    guard = u.id === 5;
  c.save();
  c.translate(L * 0.8, L * 0.67);
  c.fillStyle = healer ? "#74ffa8" : guard ? "#ffdd78" : col;
  c.scale(L * 0.077, L * 0.077);
  c.fill(
    healer
      ? roleMarks.healer
      : guard
        ? roleMarks.shield
        : [1, 3, 8].includes(u.id)
          ? roleMarks.sword
          : roleMarks.magic,
  );
  c.restore();
  c.fillStyle = "#fff";
  c.fillText(u.h.name, (width + L) / 2, L * 1.01);
  let track = width - 7;
  c.fillStyle = "#2b3953";
  c.fillRect(3.5, height - 9, track, 5);
  c.fillStyle = col;
  c.fillRect(3.5, height - 9, track * clamp(u.hp / u.max), 5);
  if (u.shield) {
    c.fillStyle = "#ffe99d";
    c.fillRect(3.5, height - 9, track * clamp(u.shield / u.max), 2);
  }
  c.fillStyle = "#ffcc6f";
  c.fillRect(3.5, height - 2.7, track * clamp(u.charge), 1.7);
  c.restore();
}
