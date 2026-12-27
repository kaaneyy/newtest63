function director(a) {
  if (a.skip) return;
  let m = match;
  a.duel = a.highlight = true;
  a.watch = s.auto;
  a.impactAt = a.command === 0 ? 0.49 : 0.56;
  a.final = !a.support && a.targets.some((v) => v.hp + v.shield <= a.f.atk * 1.15);
  a.duration = a.support ? 1.04 : a.heavy ? 1.32 : 1.1;
  if (a.final) a.duration += 0.12;
  a.variant = a.f.turn % 3;
  if (s.motion && (a.special || a.final)) {
    sample("draw", 0.49, 1.6);
    tone(145, 0.2, "sine", 0.1, 68);
  }
}
function ease7(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
function portraitCut(c, m, a, p) {
  let im = pictures.faces;
  if (!s.motion || !im.naturalWidth) return;
  let h = m.h,
    w = m.w,
    tall = h > w,
    top = tall ? h * 0.2 : 0;
  let alpha = ease7((0.44 - p) / 0.145);
  if (alpha <= 0) return;
  let n = im.width / 3,
    entry = ease7(p / 0.15),
    range = tall ? w * 0.485 : w * 0.382;
  let height = Math.min(range * 0.41, h * (tall ? 0.169 : 0.245));
  if (h < 268) height *= 0.85;
  let r = range * (0.82 + 0.18 * entry),
    primary = a.targets.find((v) => v !== a.f) || a.f,
    duo = a.f.side ? [primary, a.f] : [a.f, primary];
  c.save();
  c.globalAlpha = alpha;
  for (let k = 0; k < 2; k++) {
    let v = duo[k],
      edge = uniform(v);
    if (k === +!a.f.side && a.support && v === a.f) continue;
    let offset = (1 - entry) * 0.34 * r;
    c.save();
    c.translate(k ? w + offset : -offset, top);
    c.scale(k ? -1 : 1, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(r, 0);
    c.lineTo(r - height * 0.47, height * 0.88);
    c.lineTo(0, height);
    c.closePath();
    c.clip();
    let cols = v.id % 3,
      rows = Math.floor(v.id / 3),
      wide = n * (0.9 - p * 0.19),
      high = (wide * height) / r;
    let focusY = [0.365, 0.4, 0.4, 0.31, 0.42, 0.28, 0.355, 0.405, 0.377][v.id];
    let sy = n * rows + Math.max(4, n * focusY - 0.5 * high);
    c.drawImage(im, cols * n + (n - wide) / 2, sy, wide, high, 0, 0, r, height);
    let shade = c.createLinearGradient(0, 0, r, 0);
    shade.addColorStop(0, edge + "37");
    shade.addColorStop(0.62, "#09133300");
    shade.addColorStop(1, "#060e28de");
    c.fillStyle = shade;
    c.fillRect(0, 0, r, height);
    c.strokeStyle = edge;
    c.lineWidth = 4;
    c.stroke();
    c.restore();
  }
  c.restore();
}
function dressDuel(c, m, a, p) {
  let w = m.w,
    h = m.h;
  let v = c.createLinearGradient(0, 0, w, 0);
  v.addColorStop(0, "#0088b332");
  v.addColorStop(0.5, "#06091800");
  v.addColorStop(1, "#ee5a132c");
  c.fillStyle = v;
  c.fillRect(-14, -14, w + 28, h + 28);
  if (s.motion) {
    let bars = h * (0.032 + 0.012 * Math.sin(pi * p));
    c.fillStyle = "#040914";
    c.fillRect(-14, -14, w + 28, bars + 14);
    c.fillRect(-14, h - bars, w + 28, bars + 14);
    if (p > 0.89) {
      c.fillStyle = "rgba(2,7,22," + 0.32 * ease7((p - 0.89) / 0.11) + ")";
      c.fillRect(0, 0, w, h);
    }
  }
}
function lineUp(i, n) {
  return [
    [],
    [[0.743, 0.761]],
    [
      [0.685, 0.76],
      [0.85, 0.49],
    ],
    [
      [0.67, 0.632],
      [0.863, 0.473],
      [0.865, 0.81],
    ],
    [
      [0.652, 0.5],
      [0.858, 0.452],
      [0.654, 0.79],
      [0.865, 0.762],
    ],
    [
      [0.62, 0.565],
      [0.825, 0.404],
      [0.864, 0.613],
      [0.645, 0.817],
      [0.833, 0.835],
    ],
  ][n][i];
}
// Resolve the pose, trajectory and scale once. Spells, impacts and nameplates use the same anchors.
function choreograph(m, a, p) {
  let w = m.w,
    h = m.h,
    f = a.f,
    dir = f.dir,
    T = a.impactAt || 0.56,
    targets = a.targets.filter((u) => u !== f),
    n = targets.length;
  let vertical = w < h,
    solo = n === 0,
    group = n > 1,
    braced = a.parried;
  let heavy = a.heavy,
    basis = Math.min(w * 0.435, h * (heavy ? 0.562 : 0.52)),
    peak = Math.sin(pi * clamp(p));
  let camera = s.motion ? 1 + 0.082 * peak + 0.018 * Math.sin(pi * 3 * p) : 1;
  let z = basis * camera,
    feet = h * (vertical ? 0.747 : 0.775),
    motion = s.motion ? 1 : 0.46;
  let lead = (solo ? 0.5 : group ? 0.224 : 0.242 + a.variant * 0.012) * w,
    dash = ease7((p - 0.225) / (T - 0.258)),
    exit = ease7((p - 0.76) / 0.23),
    lunge = dash * (1 - exit);
  let pull = Math.sin(pi * clamp(p / 0.275)),
    jump = Math.sin(pi * clamp((p - 0.11) / (T - 0.11)));
  let dive = [0.2, 0.31, 0.24, 0.08, 0.21, 0.12, 0.19, 0.24, 0.34][f.id] * (a.variant === 2 ? 0.76 : 1);
  let bPos = w * 0.752,
    approach = braced ? 0.91 : [0.7, 0.65, 0.7, 0.71, 0.7, 0.65, 0.7, 0.7, 0.61][f.id];
  let reach = a.melee ? bPos - z * approach : lead + z * (solo ? 0 : 0.085);
  let double = a.command === 0 || (a.special && f.id === 3),
    follow = double && p > 0.56 && p < 0.85;
  let x = mix(lead, reach, lunge) - z * pull * 0.055 * motion,
    y = feet,
    air = Math.min(h * 0.16, z * dive) * jump * motion;
  let angle = motion * (-0.055 * pull - 0.1 * jump + 0.055 * lunge),
    pose =
      p < 0.062
        ? ""
        : p < 0.195
          ? "wind"
          : p < T - (a.melee ? 0.121 : 0.173)
            ? "leap"
            : p < 0.743
              ? "strike"
              : p < 0.85
                ? "guard"
                : p < 0.93
                  ? "wind"
                  : "";
  if (a.melee && follow) {
    let q = clamp((p - 0.56) / 0.18);
    if (q < 0.6) {
      pose = "wind";
      angle = -0.12;
    } else pose = "strike";
    x -= Math.sin(q * pi) * z * 0.19;
    air += Math.sin(q * pi) * z * 0.09;
  }
  if (!a.melee) {
    air += z * 0.065 * motion * peak;
    if (f.id === 7) angle += 0.1 * Math.sin(p * pi * 2);
  }
  if (p > 0.73) air += motion * 0.09 * z * Math.sin(pi * clamp((p - 0.73) / 0.27));
  if (a.parried && p >= T) {
    let hit = clamp((p - T) / 0.39);
    pose = hit < 0.75 ? "hurt" : "guard";
    x -= Math.sin(hit * pi) * z * 0.23;
    angle = -0.19 * Math.sin(pi * hit);
    air += 0.11 * z * Math.sin(pi * hit);
  }
  let fit = (xx, sz) => Math.min(w - sz * 0.43, Math.max(sz * 0.43, xx));
  let mapX = (x) => (dir === 1 ? x : w - x);
  let main = { u: f, x: mapX(fit(x, z)), floor: y, y: y - air, z, angle, pose, active: true };
  let cast = [main];
  for (let i = 0; i < n; i++) {
    let u = targets[i],
      size =
        n === 1
          ? z
          : Math.min(w * [0, 0, 0.28, 0.24, 0.21, 0.189][n], h * [0, 0, 0.355, 0.287, 0.247, 0.194][n]) *
            camera;
    let [sx, sy] = lineUp(i, n);
    let bx = n === 1 ? bPos : w * sx,
      by = n === 1 ? feet : h * sy;
    let since = m.t - (u.reaction ?? -10),
      recoil = clamp(since / 0.37);
    let hit = Math.sin(pi * recoil),
      power = u.force || 1;
    let guard = ease7((p - 0.045) / 0.21) * (1 - ease7((p - 0.48) / 0.19));
    let tilt = 0,
      lift = 0,
      defPose = "";
    if (a.support) {
      lift = size * 0.1 * Math.sin(pi * clamp((p - 0.37) / 0.52));
      defPose = p > 0.38 && p < 0.7 ? "wind" : "";
    } else if (braced && i === 0) {
      let riposte = Math.sin(pi * clamp((p - 0.32) / 0.43));
      defPose = p < 0.37 ? "guard" : p < 0.71 ? "strike" : "guard";
      bx -= riposte * size * 0.16;
      lift = size * 0.11 * riposte;
    } else if (a.hit && since < 0.37) {
      let blocked = u.heal;
      defPose = blocked ? "guard" : recoil < 0.8 ? "hurt" : "wind";
      bx += size * 0.15 * hit * power * motion;
      lift = blocked ? 0 : size * 0.109 * hit * power * motion;
      tilt = (blocked ? -0.04 : -0.14) * hit * power * motion;
    } else {
      defPose = p < 0.073 ? "" : p < T - 0.13 ? "wind" : p < 0.83 ? "guard" : "";
      bx -= size * 0.045 * guard;
      lift = -size * 0.042 * guard;
      tilt = 0.062 * guard;
    }
    cast.push({
      u,
      x: mapX(fit(bx, size)),
      floor: by,
      y: by - lift,
      angle: tilt,
      z: size,
      pose: defPose,
      active: false,
    });
  }
  for (let d of cast) {
    d.u.screen = [d.x, d.y - d.z * 0.445];
    d.u.screenSize = d.z;
  }
  return cast;
}
function animateActor(c, m, a, d, p) {
  let { u, x, y, z, pose, angle, floor, active } = d,
    force = uniform(u),
    t = m.t,
    T = a.impactAt;
  let fade = u.ko === undefined ? 1 : clamp(1 - (t - u.ko) / 0.43);
  if (!fade) return;
  c.save();
  c.globalAlpha = fade;
  if (active && s.motion && p > 0.235 && p < T && a.melee) {
    for (let k = 3; k >= 1; k--)
      drawSprite(c, u, pose, x - u.dir * z * 0.104 * k, y - z * 0.025 * k, z, angle, 0.29 / k);
  }
  if (u.ko !== undefined) y += z * 0.19 * (1 - fade);
  drawSprite(c, u, pose, x, y, z, angle);
  if (!active && !a.support && pose === "guard") {
    let r = z * 0.49;
    c.save();
    c.translate(x + u.dir * z * 0.05, y - z * 0.44);
    c.scale(u.dir, 1);
    c.beginPath();
    c.arc(0, 0, r, -0.94, 0.94);
    c.lineWidth = a.parried ? 5 : 2;
    c.strokeStyle = force;
    c.shadowColor = force;
    c.shadowBlur = 10;
    c.stroke();
    c.restore();
  }
  if (u.shield || u.frozen) {
    c.strokeStyle = u.frozen ? "#b1eeff" : "#ffdd80";
    c.fillStyle = u.frozen ? "#62caff4d" : "#ffde6b19";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y - z * 0.45, z * 0.51, 0, 2 * pi);
    c.fill();
    c.stroke();
  }
  if (active && p > 0.09 && p < T - 0.035) {
    let q = clamp((p - 0.09) / (T - 0.125));
    let [xx, yy] =
      pose === "leap" ? [x + u.dir * z * 0.035, y - 0.903 * z] : [x + u.dir * z * 0.35, y - z * 0.59];
    if (!a.melee) rune(c, xx, yy, z * (0.115 + 0.12 * q), a.support ? "#92ffcc" : force, t);
    glow(c, xx, yy, z * (0.11 + 0.12 * q), u.h.color, 0.57);
  }
  if (!active && !a.support && !u.ko) markTarget(c, u, x, y, z, p);
  paintSigil(c, u, x, y, z, t);
  c.restore();
}
function drawAbility(c, m, a, list, p) {
  let main = list[0],
    f = main.u,
    dir = f.dir,
    col = a.support ? "#86ffc0" : uniform(f);
  let T = a.impactAt,
    t = m.t,
    z = main.z,
    q = clamp((p - T + 0.21) / 0.37);
  let targets = list.slice(1);
  c.save();
  if (a.melee) {
    let swipeTime = p > T + 0.06 && a.follow?.length ? clamp((p - 0.572) / 0.31) : q;
    if (swipeTime > 0 && swipeTime < 1) {
      let hand = { dir, h: { color: col } },
        x = main.x + dir * z * 0.41,
        y = main.y - z * 0.455;
      slash(c, x, y, z * 0.559, hand, swipeTime);
      if (f.id === 8 || a.heavy)
        slash(
          c,
          x - dir * z * 0.145,
          y + z * 0.08,
          z * 0.48,
          { dir, h: { color: f.h.color } },
          clamp(swipeTime * 0.94),
        );
      if (f.id === 3) slash(c, x, y, z * 0.64, { dir: -dir, h: { color: "#ff477d" } }, swipeTime);
    }
  } else {
    if (!targets.length) targets = [main];
    for (let d of targets) {
      let v = d.u.screen,
        start = [main.x + dir * z * 0.36, main.y - z * 0.564],
        q = clamp((p - (T - 0.21)) / 0.21);
      if (p >= T - 0.21 && p < T) {
        bolt(c, start, v, q, f, a.special);
        if (f.id === 6 || f.id === 4 || f.id === 7) {
          c.strokeStyle = f.id === 6 ? "#ffe091" : f.id === 4 ? "#aff6ff" : "#ffb3ea";
          c.lineWidth = 2.6;
          c.shadowColor = col;
          c.shadowBlur = 6;
          for (let k = -1; k <= 1; k += 2) {
            c.beginPath();
            for (let j = 0; j <= 22; j++) {
              let r = (q * j) / 22;
              c.lineTo(
                mix(start[0], v[0], r),
                mix(start[1], v[1], r) + k * z * 0.076 * Math.sin(11 * r + 7 * p) * Math.sin(pi * r),
              );
            }
            c.stroke();
          }
        }
      }
      if (a.follow && p >= 0.53 && p < 0.74)
        bolt(c, start, v, (p - 0.53) / 0.21, { id: 6, h: { color: col } }, true);
      if (a.support && p > 0.41 && p < 0.9) {
        let v = clamp((p - 0.41) / 0.49);
        c.save();
        c.globalAlpha = 0.36;
        rune(c, d.x, d.y - d.z * 0.5, d.z * (0.45 + 0.12 * v), col, t);
        c.restore();
        glow(c, d.x, d.y - d.z * 0.45, d.z * 0.5, col, 0.43 * Math.sin(pi * v));
      }
    }
  }
  for (let d of targets) signature(m, c, a, d, p);
  if (a.parried && p >= 0.34 && p < T && list[1])
    bolt(
      c,
      list[1].u.screen,
      f.screen,
      clamp((p - 0.34) / (T - 0.34)),
      { id: 4, h: { color: iceTeam } },
      true,
    );
  for (let d of list) {
    let u = d.u,
      age = t - (u.reaction ?? -10);
    if (age < 0 || age > 0.285) continue;
    let x = u.screen[0],
      y = u.screen[1],
      r = d.z,
      fall = 1 - age / 0.285;
    glow(c, x, y, r * 0.58, u.heal ? "#6fffc4" : u.side ? iceTeam : sunTeam, 0.59 * fall);
    if (u.heal || !s.motion) continue;
    c.save();
    c.translate(x, y);
    c.rotate(0.4 + a.f.id * 0.47);
    c.globalAlpha = fall;
    for (let i = 0; i < 7; i++) {
      c.rotate((2 * pi) / 7);
      c.fillStyle = i % 2 ? "#fffcec" : col;
      let length = r * (i % 2 ? 0.58 : 0.37) * (1.18 - 0.36 * fall);
      c.beginPath();
      c.moveTo(0, -r * 0.036 * fall);
      c.lineTo(length, 0);
      c.lineTo(0, r * 0.025 * fall);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
function duelFrame(m, c, a, p) {
  let cast = choreograph(m, a, p);
  dressDuel(c, m, a, p);
  portraitCut(c, m, a, p);
  for (let d of cast) {
    if (d.u.ko !== undefined && m.t - d.u.ko > 0.42) continue;
    ground(c, d.u, d.pose, d.x, d.floor, d.z, m.t, true, d.active);
  }
  if (a.special && !a.melee && !a.support) backdropSpell(c, a, p);
  let order = cast.slice(1).sort((x, y) => x.floor - y.floor);
  if (a.parried) order.unshift(cast[0]);
  else order.push(cast[0]);
  for (let d of order) animateActor(c, m, a, d, p);
  drawAbility(c, m, a, cast, p);
  for (let d of cast) if (!d.u.ko) plate(c, d.u, d.x, d.floor, d.z, d.active, !d.active, 1);
}
function stageFrame(m, c, a) {
  let t = m.t,
    h = m.h,
    w = m.w,
    plates = [],
    dt = t - (m.wandAt ?? -10),
    cast = dt < 0.79;
  if (cast && s.motion) {
    c.fillStyle = "rgba(3,6,24," + 0.45 * (1 - dt / 0.8) + ")";
    c.fillRect(-10, -10, w + 20, h + 20);
  }
  for (let u of m.fighters.slice().sort((x, y) => x.y - y.y)) {
    let fade = u.ko === undefined ? 1 : clamp(1 - (t - u.ko) * 2);
    if (!fade) continue;
    let x = u.x,
      y = u.y,
      z = u.sz,
      side = u.side;
    let hit = cast && side,
      age = clamp(dt / 0.52),
      kick = hit ? Math.sin(pi * age) : 0;
    let pose = hit && age < 0.72 ? "hurt" : (hit && age < 1) || u.frozen ? "guard" : "";
    if (a?.f === u && a.skip) pose = "guard";
    let lift = s.motion ? Math.sin(u.k + t * 3) * 2 - z * 0.13 * kick : 0;
    if (s.motion && hit) x -= u.dir * z * 0.12 * kick;
    u.screen = [x, y - z * 0.45 + lift];
    u.screenSize = z;
    c.save();
    c.globalAlpha = fade;
    ground(c, u, pose, x, y, z, t, true, false);
    drawSprite(c, u, pose, x, y + lift, z, -0.15 * kick);
    if (u.frozen || u.shield || (a?.f === u && a.skip)) {
      let frozen = u.frozen || (a?.f === u && a.skip);
      c.beginPath();
      c.arc(x, y - z * 0.44, z * 0.5, 0, 2 * pi);
      c.fillStyle = frozen ? "#8de7ff66" : "#ffe19926";
      c.strokeStyle = frozen ? "#cef7ff" : "#ffe58a";
      c.lineWidth = 2;
      c.fill();
      c.stroke();
    }
    if (hit) {
      let [tx, ty] = u.screen,
        q = clamp(dt / 0.79);
      let shade = m.spell === "Starfall" ? "#ffce61" : m.spell === "Time Rift" ? "#83eaff" : "#ed81f9";
      c.save();
      c.globalAlpha *= 1 - q;
      rune(c, tx, ty, z * (0.47 + q * 0.32), shade, t);
      let source = m.spell === "Starfall" ? [tx - z * 0.3, -5] : [w * 0.97, h * 0.95];
      c.strokeStyle = shade;
      c.shadowColor = shade;
      c.shadowBlur = 14;
      c.lineWidth = (1 - q) * 8;
      c.beginPath();
      c.moveTo(...source);
      c.lineTo(tx, ty);
      c.stroke();
      c.restore();
      if (m.spell === "Soul Drain") bolt(c, [tx, ty], source, q, { id: 0, h: { color: shade } }, true);
      glow(c, tx, ty, z * 0.59, shade, 0.55 * (1 - q));
    }
    if (!u.ko) plates.push([c, u, x, y, z, false, false, fade]);
    c.restore();
  }
  for (let p of plates) plate(...p);
}
function signature(m, c, a, d, p) {
  if (!s.motion || a.parried) return;
  let f = a.f,
    id = f.id,
    T = a.impactAt,
    q = clamp((p - T + 0.11) / 0.38);
  if (q <= 0 || q >= 1) return;
  let z = d.z,
    [x, y] = d.u.screen,
    dir = f.dir,
    col = f.h.color;
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  c.globalAlpha = Math.sin(pi * q) * 0.84;
  c.strokeStyle = col;
  c.fillStyle = col;
  c.shadowBlur = 7;
  c.shadowColor = col;
  c.lineWidth = 2;
  if (id === 1) {
    for (let j = 0; j < 8; j++) {
      let r = z * (0.21 + 0.28 * q),
        angle = j * 2.4 + 0.36 * q;
      c.save();
      c.translate(r * Math.cos(angle), r * Math.sin(angle));
      c.rotate(angle - 0.28);
      c.fillStyle = j % 2 ? "#ffb137" : "#ffe1a1";
      c.beginPath();
      c.moveTo(-0.062 * z, 0);
      c.lineTo(0.045 * z, -0.021 * z);
      c.lineTo(0.126 * z, 0);
      c.lineTo(0.045 * z, 0.021 * z);
      c.fill();
      c.restore();
    }
  } else if (id === 8) {
    for (let j = -1; j <= 1; j++) {
      let yy = j * z * 0.125;
      c.beginPath();
      c.moveTo(-z * 0.44, -z * 0.32 + yy);
      c.quadraticCurveTo(-z * 0.12, yy, z * 0.37, yy + z * 0.23);
      c.lineWidth = z * (1 - q) * 0.039;
      c.stroke();
    }
  } else if (id === 2 || id === 7) {
    for (let j = 0; j < 6; j++) {
      let angle = (j * pi) / 3 + q * 1.23,
        r = z * (0.37 + q * 0.23);
      c.save();
      c.translate(r * Math.cos(angle), r * Math.sin(angle));
      c.rotate(angle);
      if (id === 2) {
        c.beginPath();
        c.ellipse(0, 0, z * 0.08, z * 0.026, 0, 0, pi * 2);
        c.fill();
      } else {
        c.rotate(-angle);
        c.font = Math.floor(z * 0.144) + "px sans-serif";
        c.fillText("♫", 0, 0);
      }
      c.restore();
    }
  } else if (id === 5 || id === 6) {
    c.rotate(q * 1.55);
    for (let j = 0; j < 12; j++) {
      c.rotate(pi / 6);
      c.beginPath();
      c.moveTo(0.38 * z, 0);
      c.lineTo((j % 2 ? 0.5 : 0.61) * z, 0);
      c.stroke();
    }
  } else if (id === 3) {
    c.rotate(-q * 2.6);
    c.beginPath();
    c.arc(0, 0, z * (0.43 + 0.25 * q), 0, pi * 1.45);
    c.lineWidth = z * 0.035 * (1 - q);
    c.stroke();
  } else if (id === 4 || id === 0) {
    let n = id === 4 ? 6 : 5;
    c.rotate(q * 0.53);
    for (let j = 0; j < n; j++) {
      c.rotate((2 * pi) / n);
      let r = z * (0.29 + q * 0.26);
      c.beginPath();
      c.moveTo(r, 0);
      c.lineTo(r + z * 0.06, z * 0.032);
      c.lineTo(r + z * 0.148, 0);
      c.lineTo(r + z * 0.06, -z * 0.032);
      c.fill();
    }
  }
  c.restore();
}
