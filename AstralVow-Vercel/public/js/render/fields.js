// Local field space points from the caster's home toward the rival.
// Project the extents with the same camera as the actors, then draw underfoot.
function drawFields(c, m) {
  m.tactics.forEach((team, side) => {
    const left = team.until - m.t;
    if (left <= 0 || team.field < 0) return;
    const j = team.field,
      tint = fields[j].color;
    const t = s.motion ? 5 - left : 1.7;
    const alpha = s.motion ? clamp(t * 5) * clamp(left * 3) : 1;
    function zone(x0, y0, x1, y1, paint) {
      const [x, y] = projectWorld(m, side ? 100 - x0 : x0, y0);
      const [end, b] = projectWorld(m, side ? 100 - x1 : x1, y1);
      const [right, top] = projectWorld(m, side ? 100 - x1 : x1, y0);
      const w = m.overhead ? Math.hypot(right - x, top - y) : Math.abs(end - x),
        h = m.overhead ? Math.hypot(end - right, b - top) : b - y;
      c.save();
      c.translate((x + end) / 2, (y + b) / 2);
      if (!w || !h) { c.restore(); return; }
      if (m.overhead) c.transform((right-x)/w, (top-y)/w, (end-right)/h, (b-top)/h, 0, 0);
      else c.scale(side ? -1 : 1, 1);
      c.globalAlpha = alpha;
      c.lineJoin = c.lineCap = "round";
      const teamColor = side ? sunTeam : iceTeam;
      // A soft pool of reflected light with a team-colored lip on the near side.
      c.save();
      c.scale(w * 0.74, h * 0.75);
      const pool = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      pool.addColorStop(0, tint + "62");
      pool.addColorStop(0.57, tint + "36");
      pool.addColorStop(1, tint + "00");
      c.fillStyle = pool;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
      paint(c, w, h, t, tint, teamColor);
      c.restore();
    }
    if (j === 0) {
      zone(8, 9, 92, 20, windLane);
      zone(8, 40, 92, 51, windLane);
    }
    if (j === 1) zone(35, 9, 65, 51, crystalWard);
    if (j === 2) zone(8, 9, 36, 51, bloomSpring);
    if (j === 3) zone(50, 9, 92, 51, stormGate);
  });
}
function windLane(c, w, h, t, tint, team) {
  // Tapered streamlines and swept leaves move at different speeds.
  for (let i = 0; i < 10; i++) {
    const phase = (t * (0.58 + 0.11 * (i % 4)) + i * 0.381) % 1;
    const x = w * (phase - 0.5),
      y = h * (0.36 * Math.sin(12 * i + phase * 3));
    const len = w * Math.min(0.33, phase);
    const curl = h * 0.24 * Math.sin(i + t * 4);
    c.save();
    c.globalAlpha *= Math.sin(pi * phase);
    const trail = c.createLinearGradient(x - len - 0.1, 0, x, 0);
    trail.addColorStop(0, tint + "00");
    trail.addColorStop(0.68, i % 4 ? tint : team);
    trail.addColorStop(1, "#fffceb");
    c.strokeStyle = trail;
    c.lineWidth = i % 3 ? 1.6 : 3;
    c.beginPath();
    c.moveTo(x - len, y + curl);
    c.bezierCurveTo(x - len * 0.5, y + curl, x - len * 0.31, y - curl, x, y);
    c.stroke();
    c.translate(x, y);
    c.rotate(Math.sin(t * 7 + i) * 0.6);
    c.fillStyle = i % 2 ? "#fff7c2" : tint;
    c.beginPath();
    c.ellipse(0, 0, 5, 1.8, 0, 0, 2 * pi);
    c.fill();
    c.restore();
  }
}
function crystalWard(c, w, h, t, tint, team) {
  const r = Math.min(w / 3.6, h / 6);
  // Interlocking crystal facets flash in a wave from the base of the shield.
  for (let row = -2; row <= 2; row++) {
    for (let i = 0; i < (row % 2 ? 1 : 2); i++) {
      const x = row % 2 ? 0 : (i - 0.5) * 1.74 * r,
        y = row * r * 1.51;
      const pulse = 0.5 + 0.5 * Math.sin(4 * t + row * 1.4 + i);
      c.save();
      c.translate(x, y);
      c.globalAlpha *= 0.34 + pulse * 0.56;
      c.beginPath();
      for (let k = 0; k < 6; k++)
        c.lineTo(r * 0.95 * Math.sin((k * pi) / 3), r * 0.95 * Math.cos((k * pi) / 3));
      c.closePath();
      c.fillStyle = stoneGradient(c, 0, -r, 0, r, "#ecffffa0", tint + "12", "#246ab640");
      c.fill();
      c.strokeStyle = tint;
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }
  }
  for (let i of [-1, 1]) {
    c.beginPath();
    c.moveTo(i * w * 0.31, -h * 0.5);
    c.quadraticCurveTo(i * w * 0.65, 0, i * w * 0.31, h * 0.5);
    c.strokeStyle = stoneGradient(
      c,
      0,
      -h * 0.5,
      0,
      h,
      i < 0 ? team + "00" : tint + "00",
      i < 0 ? team : "#dcfbff",
      tint + "00",
    );
    c.lineWidth = 2.5;
    c.stroke();
  }
}
function bloomSpring(c, w, h, t, tint, team) {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.63 + i / 3) % 1;
    c.save();
    c.globalAlpha *= 1 - p;
    c.strokeStyle = i ? tint : team;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, p * w * 0.58, p * h * 0.5, 0, 0, 2 * pi);
    c.stroke();
    c.restore();
  }
  for (let i = 0; i < 20; i++) {
    const p = (t * 0.32 + i * 0.618) % 1;
    const x = Math.sin(i * 72 + t * 0.8) * w * 0.42,
      y = (0.5 - p) * h;
    c.save();
    c.translate(x, y);
    c.globalAlpha *= Math.sin(pi * p);
    if (i % 4 === 0) {
      glow(c, 0, 0, 16, tint, 0.5);
      c.fillStyle = "#ceffeb";
      c.fillRect(-1.5, -6, 3, 12);
      c.fillRect(-6, -1.5, 12, 3);
    } else {
      c.rotate(t * 2 + i);
      c.fillStyle = i % 2 ? "#caff95" : tint;
      c.beginPath();
      c.moveTo(-5, 0);
      c.quadraticCurveTo(2, -6, 6, 0);
      c.quadraticCurveTo(-2, 6, -5, 0);
      c.fill();
    }
    c.restore();
  }
}
function stormGate(c, w, h, t, tint, team) {
  const r = Math.min(w, h) * 0.36;
  c.save();
  c.scale(1, 0.7);
  rune(c, 0, 0, r, tint, t * 0.33);
  c.restore();
  glow(c, 0, 0, r * 0.68, tint, 0.46);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * pi) / 5 + t * 0.76,
      dx = w * 0.49 * Math.sin(a),
      dy = h * 0.47 * Math.cos(a);
    const bend = Math.floor(t * 10) + i * 34;
    c.beginPath();
    c.moveTo(0, 0);
    for (let j = 1; j <= 10; j++) {
      const p = j / 10,
        fuzz = Math.sin(p * pi) * r * 0.17;
      c.lineTo(dx * p + Math.sin(bend + j * 12.9) * fuzz, dy * p + Math.cos(bend + j * 5) * fuzz);
    }
    c.strokeStyle = i ? "#b873ff65" : team + "90";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = i ? "#f8dfff" : team;
    c.lineWidth = 1.25;
    c.stroke();
    glow(c, dx, dy, 11, tint, 0.8);
  }
}

// The collision solver can push a sprite away from its projected cell.
// Bind the buff to the fighter as well as the floor, using simulation eligibility.
function fieldAura(c, m, d, j) {
  const { x, y, z, u } = d;
  const tint = fields[j].color;
  const t = s.motion ? m.visualTime : 0;
  c.save();
  c.translate(x, y);
  c.scale(u.side ? -1 : 1, 1);
  glow(c, 0, -0.19 * z, z * 0.64, tint, 0.22);
  c.strokeStyle = tint;
  c.lineWidth = 1.6;
  c.lineCap = "round";
  if (j === 1) {
    const r = z * 0.55;
    const g = c.createRadialGradient(0, -z * 0.43, r * 0.65, 0, -z * 0.43, r);
    g.addColorStop(0, tint + "00");
    g.addColorStop(1, tint + "75");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, -z * 0.43, r, -2.7, 0.5);
    c.fill();
    c.stroke();
  } else
    for (let i = 0; i < 3; i++) {
      const p = (t * (j === 0 ? 1.7 : 0.85) + i / 3 + u.k * 0.24) % 1;
      c.save();
      c.globalAlpha *= Math.sin(p * pi);
      c.beginPath();
      if (j === 0) {
        c.moveTo(z * (0.22 - p), -z * (0.1 + i * 0.15));
        c.lineTo(z * (0.52 - p), -z * (0.14 + i * 0.15));
      } else {
        c.translate(z * Math.cos(p * 9 + i) * 0.51, -p * z * 0.92);
        if (j === 2) {
          c.moveTo(-4, 0);
          c.lineTo(4, 0);
          c.moveTo(0, -4);
          c.lineTo(0, 4);
        } else {
          c.moveTo(4, -8);
          c.lineTo(-3, 0);
          c.lineTo(3, 0);
          c.lineTo(-4, 8);
        }
      }
      c.stroke();
      c.restore();
    }
  c.restore();
}
