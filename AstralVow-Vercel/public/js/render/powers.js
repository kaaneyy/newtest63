// The cast has its own clock so the battlefield can hold the exact combat frame.
function drawCaptainCast(shot) {
  const { ctx: c, u, motion } = shot;
  const t = motion ? clamp((shot.poseTime ?? 0) / 1.4) : 0.72;
  const wind = clamp(t / 0.4),
    strike = 1 - (1 - clamp((t - 0.4) / 0.18)) ** 3;
  const release = clamp((t - 0.46) / 0.54);
  const x = 309 - 66 * wind + 106 * strike,
    y = 636 - 46 * Math.sin(t * pi);
  const color = u.h.color;
  c.clearRect(0, 0, 720, 720);
  c.save();
  if (u.side) {
    c.translate(720, 0);
    c.scale(-1, 1);
  }
  glow(c, 340, 340, 346, color, 0.53);
  c.save();
  c.globalAlpha = 0.55;
  rune(c, 342, 337, 224 + wind * 47 + release * 43, color, t * 0.72);
  c.translate(348, 608);
  c.scale(1, 0.18);
  rune(c, 0, 0, 238 + strike * 54, "#ffe9ac", -t * 1.4);
  c.restore();
  // Charge at the weapon, then carry the spell through the strike.
  const pose = t < 0.4 ? "wind" : "strike";
  const size = 480 + wind * 45 + strike * 46;
  const model = match?.in3D && arena3D.captain(shot, t, x, y, size);
  const cell = model ? null : sheetCell(u, pose);
  if (cell) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.1 * wind + 0.13 * strike);
    c.shadowColor = color;
    c.shadowBlur = 16;
    drawArenaRim(c, u, pose, size, cell);
    c.shadowBlur = 0;
    c.drawImage(...cell, -size / 2, -size, size, size);
    c.restore();
  }
  const [sx, sy] = model && shot.solarTip ? shot.solarTip : [
    x + size * (pose === "wind" ? 0.14 : 0.39),
    y - size * (pose === "wind" ? 0.7 : 0.51),
  ];
  glow(c, sx, sy, 40 + 68 * wind + release * 39, color, 0.9);
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineWidth = 4;
  c.strokeStyle = color;
  c.fillStyle = color;
  c.shadowColor = color;
  c.shadowBlur = 8;
  const trace = (points) => {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  };
  // Each kit has a distinct silhouette, from falling stars to rising tides.
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6 + t * 1.4;
    const r = 250 + 55 * Math.sin(i * 4 + t * 6);
    const px = 350 + Math.cos(a) * r,
      py = 340 + Math.sin(a) * r;
    c.save();
    c.translate(px, py);
    c.rotate(a);
    c.globalAlpha = 0.45 + 0.34 * Math.sin(i + t * 8);
    c.beginPath();
    c.moveTo(-10, 0);
    c.lineTo(0, -4);
    c.lineTo(17, 0);
    c.lineTo(0, 4);
    c.fill();
    c.restore();
  }
  if (release > 0) {
    const p = release;
    c.globalAlpha = Math.min(1, p * 7);
    switch (u.id) {
      case 0: // Meteor Choir
        for (let i = 0; i < 6; i++) {
          const bx = 100 + i * 103,
            by = 80 + ((p * 540 + i * 131) % 550);
          trace([
            [bx - 88, by - 172],
            [bx, by],
          ]);
          glow(c, bx, by, 34, color);
          trace([
            [bx - 13, by],
            [bx + 13, by],
          ]);
          trace([
            [bx, by - 19],
            [bx, by + 19],
          ]);
        }
        break;
      case 1:
      case 3:
      case 8: // flame arc, scythe, paired claws
        for (let i = 0; i < (u.id === 8 ? 3 : 2); i++) {
          c.lineWidth = i ? 5 : 12;
          c.beginPath();
          const angle = u.id === 3 ? pi * 0.2 : -1.5;
          c.arc(328, 336, 214 + i * 32 + 54 * p, angle, angle + p * (u.id === 3 ? 5.8 : 3.8));
          c.stroke();
        }
        break;
      case 2:
      case 7: // Leaf and rose petals
        for (let i = 0; i < 14; i++) {
          const a = (i * pi) / 7 + p * 2;
          c.save();
          c.translate(350 + Math.cos(a) * (160 + 144 * p), 350 + Math.sin(a) * (160 + 144 * p));
          c.rotate(a);
          c.beginPath();
          c.ellipse(0, 0, 27, u.id === 2 ? 7 : 17, 0, 0, pi * 2);
          c.fill();
          c.restore();
        }
        break;
      case 4: // Ice spires
        for (let i = 0; i < 6; i++) {
          const x = 75 + i * 108;
          trace([
            [x - 26, 600],
            [x + 30, 600 - (180 + 110 * Math.sin(i * 4)) * p],
            [x + 26, 600],
            [x - 26, 600],
          ]);
        }
        break;
      case 5: // Shield
        for (const r of [1, 0.84]) {
          const w = (60 + 90 * p) * r,
            h = (100 + 142 * p) * r;
          trace([
            [510, 330 - h],
            [510 + w, 330 - h * 0.58],
            [510 + w * 0.8, 330 + h * 0.4],
            [510, 330 + h],
            [510 - w * 0.8, 330 + h * 0.4],
            [510 - w, 330 - h * 0.58],
            [510, 330 - h],
          ]);
        }
        break;
      case 6: // Solar lance
        for (let i = -4; i <= 4; i++)
          trace([
            [sx, sy],
            [710, sy + i * 66 * p],
          ]);
        glow(c, sx, sy, 180 * p, "#ffbc36");
        break;
      case 9: // Forked lightning
        for (const dir of [-1, 1]) {
          const nodes = [[sx, sy]];
          for (let j = 1; j <= 9; j++)
            nodes.push([sx + Math.sin(j * 9 + t * 31) * 48 - j * 17, sy + dir * j * 37 * p]);
          trace(nodes);
        }
        break;
      case 10: // Hammer shock
        for (let j = 0; j < 8; j++)
          trace([
            [570, 561],
            [536 - j * 27 * p, 524],
            [525 - j * 55 * p, 550 - j * 44 * p],
          ]);
        glow(c, 570, 561, 145, color);
        break;
      case 11: // Tidal crest
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.arc(325, 340, 215 + j * 25, 0, pi * 2 * p + j * 0.13);
          c.stroke();
        }
    }
  }
  c.restore();
  c.restore();
}

// Only the caster and her spell move for the half-second impact beat.
function drawCaptainImpact(c, m) {
  const { u, targets, motion, elapsed } = m.powScene;
  if (!u.screen) return;
  const t = motion ? clamp(elapsed / 0.5) : 0.55;
  const [x, y] = u.screen;
  c.save();
  c.fillStyle = "rgba(5,3,25," + 0.28 * Math.sin(t * pi) + ")";
  c.fillRect(0, 0, m.w, m.h);
  const color = u.h.color;
  glow(c, x, y, m.actorSize, color, 0.5);
  c.strokeStyle = color;
  c.shadowBlur = 5;
  c.shadowColor = color;
  c.globalAlpha = 0.72 * (1 - t * t);
  for (const target of targets) {
    if (!target.screen) continue;
    const [tx, ty] = target.screen;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo((x + tx) / 2, Math.min(ty, y) - m.actorSize * 0.65, tx, ty);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(tx, ty, m.actorSize * (0.25 + 0.56 * t), 0, 2 * pi);
    c.stroke();
    glow(c, tx, ty, m.actorSize * 0.57, color, 0.38);
  }
  c.restore();
}
