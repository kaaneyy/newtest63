// A local animation track per fighter. Windup and contact keyframes follow
// each fighter's release time, even when several attacks overlap.
function actorPose(d, t, height, actors, dt) {
  const { u, x, y, z } = d,
    a = u.action;
  let pose = "",
    px = x,
    py = y,
    angle = 0,
    trail = 0;
  // Tiny collision corrections aren't footsteps. Ease into a stride only
  // when the simulation shows sustained travel between attacks.
  const walking = !a && !u.jump && Math.hypot(u.x - u.prevX, u.y - u.prevY) > 0.08;
  d.stride = mix(d.stride || 0, walking ? 1 : 0, 1 - Math.exp(-dt * 14));
  if (d.stride > 0.65) d.walking = true;
  if (d.stride < 0.25) d.walking = false;
  if (d.walking) pose = "wind";
  if (s.motion) {
    angle = 0.035 * d.stride;
    py -= z * mix(0.009 * (1 + Math.sin(t * 3.2 + u.k * 1.8)),
      0.022 * (1 + Math.sin(t * 14 + u.k * 1.8)), d.stride);
  }
  if (a) {
    const wind = clamp((t - a.start) / Math.max(0.01, a.release - a.start));
    const out = clamp((t - a.release) / Math.max(0.01, a.end - a.release));
    const melee = a.kind === "melee";
    const lunge = clamp((wind - 0.59) / 0.41) * (1 - out);
    const gather = Math.sin(wind * pi);
    // Lock each lunge at the start of the swing. Following another
    // fighter's screen position feeds their recoil back into our own pose.
    if (d.swing !== a || wind < 0.59) {
      const target = melee && actors.get(a.target?.k);
      const dx = target ? target.x - x : u.dir;
      const dy = target ? target.y - y : 0;
      const gap = Math.hypot(dx, dy);
      d.swing = a;
      d.aimX = gap ? dx / gap : u.dir;
      d.aimY = gap ? dy / gap : 0;
      d.step = melee ? Math.min(0.4, Math.max(0.1, gap / z - 0.78)) : 0.045;
    }
    const { aimX: dx, aimY: dy, step } = d;
    const leap = a.special && wind > 0.26 && wind < 0.8;
    pose = wind < 0.76 ? (leap ? "leap" : "wind") : out < 0.61 ? "strike" : out < 0.91 ? "guard" : "";
    let reach = step * lunge - 0.047 * gather;
    px += z * dx * reach;
    py += z * dy * reach;
    if (s.motion) {
      py -= z * (a.special ? 0.10 : melee ? 0.035 : 0.045) * gather;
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
      py -= z * 0.055 * recoil;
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
    fieldAura(c, m, d, team.field);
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

// Only draw during windup. Follow the real target, including allied heals.
// A moving arrowhead makes the direction legible when both sides cast at once.
function telegraphAction(c, m, d) {
  const { u } = d;
  const a = u.action;
  if (!a || a.released) return;
  for (const target of a.volley ? a.targets : [a.target]) {
    if (target?.hp && target.screen && target !== u) drawAim(c, m, d, u, a, target);
  }
}
function drawAim(c, m, d, u, a, target) {
  const [x, y] = u.screen;
  const [tx, ty] = target.screen;
  const length = Math.hypot(tx - x, ty - y);
  const start = d.z * 0.28,
    end = length - target.screenSize * 0.26;
  if (end - start < 13) return;
  const q = clamp((m.visualTime - a.start) / (a.release - a.start));
  const color = a.kind === "heal" ? "#62ffac" : a.volley ? u.h.color : uniform(u);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(ty - y, tx - x));
  c.globalAlpha = (0.55 + 0.4 * q) * (a.special ? 1 : 0.8);
  c.beginPath();
  c.moveTo(start, 0);
  c.lineTo(end, 0);
  c.lineWidth = 4;
  c.strokeStyle = "#081524";
  c.stroke();
  c.lineWidth = a.special ? 2.5 : 1.5;
  c.strokeStyle = color;
  c.stroke();
  c.translate(mix(start + 7, end, s.motion ? q : 0.74), 0);
  c.beginPath();
  c.moveTo(2, 0);
  c.lineTo(-7, -5);
  c.lineTo(-5, 0);
  c.lineTo(-7, 5);
  c.closePath();
  c.strokeStyle = "#07121f";
  c.fillStyle = color;
  c.stroke();
  c.fill();
  c.restore();
}

function arenaPlate(c, m, d) {
  const { x, y, z, u, plateWidth: width } = d;
  const left = Math.round(x - width / 2);
  // Follow movement, but keep the label steady through attacks and recoil.
  const top = Math.round(
    Math.max(m.hudEdge + (u.captain ? 24 : 14), (u.jump ? d.py : y) - z * 0.98 - 12),
  );
  const team = uniform(u);
  m.textBounds.push({ left, top: top - 14, right: left + width, bottom: top + 13 });
  c.save();
  c.translate(left, top);
  c.fillStyle = "#061124f2";
  c.beginPath();
  c.roundRect(0, -14, width, 27, 4);
  c.fill();
  const badge = u.level > 9 ? 17 : 13;
  c.fillStyle = team;
  c.beginPath();
  c.roundRect(u.side ? width - badge : 0, -14, badge, 13, 3);
  c.fill();
  c.font = "10px heavy";
  c.textAlign = "center";
  c.fillStyle = "#07142a";
  c.fillText(u.level, u.side ? width - badge / 2 : badge / 2, -4);
  // Keep team colors on the badge and health bar, rarity on the name and silhouette.
  const center = (width + (u.side ? -badge : badge)) / 2;
  const space = width - badge - 5;
  const rarity = u.rarity;
  c.save();
  c.font = (width >= 64 ? 12 : 11) + "px heavy";
  if (rarity === 3) {
    c.shadowColor = "#996aff";
    c.shadowBlur = 4;
    c.strokeStyle = "#e6dcff";
    c.lineJoin = "round";
    c.lineWidth = 2;
    c.strokeText(u.h.name, center, -4, space);
    c.shadowBlur = 0;
    c.fillStyle = "#05020c";
  } else {
    c.fillStyle = summonTiers[rarity].color;
    if (rarity) {
      c.shadowColor = rarity === 2 ? "#fa9204" : "#137fff";
      c.shadowBlur = 3;
    }
  }
  c.fillText(u.h.name, center, -4, space);
  if (rarity >= 2) {
    const phase = s.motion && m.nameMotion ? (m.visualTime * 0.6 + u.k * 0.17) % 1 : 0.3;
    c.fillStyle = rarity === 2 ? "#fff1a4" : "#d1baff";
    c.font = "8px heavy";
    if (rarity === 2) {
      c.fillText("✦", center - space * 0.48, -10 + phase * 7);
      c.fillText("✦", center + space * 0.48, -10 + ((phase + 0.5) % 1) * 7);
    } else c.fillText("☾", center + space * 0.47, -6 + Math.sin(phase * 2 * Math.PI));
  }
  c.restore();
  if (!u.side && u.gear) drawRelicTag(c,u.id,width);
  // White trailing damage segment gives even a short hit a readable duration.
  const life = (width - 4) * clamp(u.hp / u.max);
  const elapsed = Math.max(0, m.visualTime - (d.lastLifeTime ?? m.visualTime));
  d.lastLifeTime = m.visualTime;
  d.trailHP = Math.max(life, (d.trailHP ?? life) - elapsed * width * 0.5);
  c.fillStyle = "#2d3850";
  c.fillRect(2, 0, width - 4, 5);
  c.fillStyle = "#ffebd1";
  c.fillRect(2, 0, d.trailHP, 5);
  c.fillStyle = u.hp / u.max < 0.23 ? "#ff5265" : team;
  c.fillRect(2, 0, life, 5);
  c.fillStyle = "#ffffff70";
  c.fillRect(2, 0, life, 1);
  if (u.shield) {
    c.fillStyle = "#ffefad";
    c.fillRect(2, 0, (width - 4) * clamp(u.shield / u.max), 2);
  }
  c.fillStyle = "#34364e";
  c.fillRect(2, 6, width - 4, 2);
  c.fillStyle = "#ffd369";
  c.fillRect(2, 6, (width - 4) * clamp(u.charge), 2);
  if (u.captain) {
    // Keep the captain recognizable after her violet meter has discharged.
    c.fillStyle = "#ffdc80";
    c.strokeStyle = "#19142c";
    c.lineWidth = 1.5;
    c.beginPath();
    const mid = width / 2;
    c.moveTo(mid - 5, -14);
    c.lineTo(mid - 7, -21);
    c.lineTo(mid - 3, -18);
    c.lineTo(mid, -23);
    c.lineTo(mid + 3, -18);
    c.lineTo(mid + 7, -21);
    c.lineTo(mid + 5, -14);
    c.closePath();
    c.stroke();
    c.fill();
  }
  if (u.captain && !u.powUsed) {
    c.fillStyle = "#db91ff";
    c.fillRect(2, 9, (width - 4) * clamp((u.damage + u.healing) / u.powGoal), 2);
  }
  c.restore();
}
