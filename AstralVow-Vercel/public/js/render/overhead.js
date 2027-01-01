// Oblique orthographic camera. Only the ground plane is transformed. Heroes
// remain upright billboards, sorted by their projected feet in actorsForFrame.
function overheadCamera(m) {
  const { minX, maxX, top, bottom } = m.floorGeometry;

  const turn = m.portrait ? 0.32 : 0.145;
  const tilt = m.portrait ? 0.43 : 0.31;
  const dx = (maxX - minX) / 84, dy = (bottom - top) / 42;
  const a = dx * (1 - turn), b = dy * tilt / 2;
  const c = -dx * turn * 2, d = dy * (1 - tilt);
  return { cx: (minX + maxX) / 2, cy: (top + bottom) / 2, a, b, c, d, det: a*d - b*c };
}

function overheadPoint(m, x, y) {
  const { cx, cy, a, b, c, d } = m.camera;
  return [cx + a*(x-50) + c*(y-30), cy + b*(x-50) + d*(y-30)];
}

// The screen-space spacing solver can otherwise push feet over a diagonal
// edge. Allow a small apron beyond the combat grid, inside the stone trim.
function constrainFeet(camera, actor) {
  const { cx, cy, a, b, c, d, det } = camera;
  const x = actor.tx - cx, y = actor.ty - cy;
  const u = Math.max(-44, Math.min(44, (d*x - c*y) / det));
  const v = Math.max(-23, Math.min(23, (a*y - b*x) / det));
  actor.tx = cx + a*u + c*v;
  actor.ty = cy + b*u + d*v;
}

// Bake the stonework, brass trim and inlaid star chart once per resize.
function paintObservatory(layer, m, ratio) {
  const { w, h } = m;
  layer.width = Math.round(w * ratio);
  layer.height = Math.round(h * ratio);
  const c = layer.getContext("2d");
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  const { cx, cy, a, b, c: skew, d } = m.camera;
  const sky = c.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w,h) * 0.62);
  sky.addColorStop(0, "#236182");
  sky.addColorStop(0.63, "#192749");
  sky.addColorStop(1, "#070c20");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.84, h * 0.16, h * 0.74, "#854bd9", 0.28);
  glow(c, 0, h * 0.7, h * 0.83, "#159acd", 0.25);
  for (let i = 1; i < 490; i++) {
    const x = w * ((0.618034 * i) % 1), y = h * ((i * i * 0.41421) % 1);
    c.fillStyle = i % 5 ? "#b5dfff68" : "#ffefc9";
    c.fillRect(x, y, 1.3, 1.3);
    if (!(i % 21)) glow(c, x, y, 9, "#99ceff", 0.5);
  }

  const plane = (dy) => {
    c.save();
    c.translate(cx, cy + dy);
    c.transform(a, b, skew, d, 0, 0);
  };
  function polygon(points, fill, stroke, width = 0.16) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(); }
  }
  function slab(x, y, fill, stroke, width) {
    polygon([[-x+7,-y],[x-7,-y],[x,7-y],[x,y-7],[x-7,y],[7-x,y],[-x,y-7],[-x,7-y]],
      fill, stroke, width);
  }
  function orbit(radius, color, width) {
    c.beginPath();
    c.arc(0, 0, radius, 0, 2 * pi);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  const rise = Math.min(w, h) * 0.055;
  for (const [depth, color, rim] of [
    [1.25, "#0a1021", "#496286"], [1, "#151934", "#bc9051"],
    [0.8, "#223453", "#587999"], [0.35, "#0d1529", "#45cbea"],
    [0.16, "#253455", "#172138"], [0, "#546987", "#ffe3a2"],
  ]) {
    plane(depth * rise);
    slab(51, 29, color, rim, 0.29);
    c.restore();
  }
  plane(0);
  slab(50, 28, "#192945", "#bed5db");
  slab(48, 26, "#344767", "#d6a86b", 0.26);
  c.save();
  c.clip();
  for (let i = -6; i < 6; i++) {
    for (let j = -4; j < 4; j++) {
      const x = i * 8, y = j * 8;
      c.fillStyle = ["#263857", "#2b4162", "#304868", "#293d60"][Math.abs(i*13+j*7)%4];
      c.fillRect(x, y, 8, 8);
      c.strokeStyle = "#101d36"; c.lineWidth = 0.16;
      c.strokeRect(x, y, 8, 8);
      c.fillStyle = "#a7daf735";
      c.fillRect(x, y+0.1, 8, 0.12);
      polygon([[x-0.48,y],[x,y-0.48],[x+0.48,y],[x,y+0.48]], "#8da2bc");
    }
  }
  for (const side of [-1, 1]) {
    const color = side < 0 ? "#42dbff" : "#ff994b";
    glow(c, side * 46, 0, 33, color, 0.29);
    c.save();
    c.scale(side, 1);
    for (const r of [37, 39, 45]) {
      polygon([[r+6,-25],[r,-18],[r,18],[r+6,25]], null, color + "86", 0.22);
    }
    c.restore();
  }
  c.restore();
  slab(47.7, 25.7, null, "#f9db9d");
  for (let i = 0; i < 48; i++) {
    c.rotate(pi / 24);
    polygon([[0,-22.8],[0.24,-22],[0,-(i%3 ? 21 : 19)],[-0.24,-22]], "#e1c59295");
  }
  for (const r of [24, 23, 18, 17, 11, 5]) orbit(r,"#eac88c9c",0.14);
  for (let i = 0; i < 8; i++) {
    c.rotate(pi / 4);
    const tip = i % 2 ? -22 : -15;
    polygon([[0,0],[4,-4],[0,tip]], "#c9a67770", "#dfc284");
    polygon([[0,0],[-4,-4],[0,tip]], "#15233d", "#dfc284");
  }
  polygon([[0,-6],[6,0],[0,6],[-6,0]], "#172945", "#ffe6a4", 0.35);
  polygon([[0,-4],[2,0],[0,4],[-2,0]], "#86efff");
  glow(c, 0, 0, 9, "#5cdcff", 0.33);
  c.restore();

  m.beacons = [];
  for (const side of [-1, 1]) for (const edge of [-1, 1]) {
    const [x, y] = overheadPoint(m, 50 + side * 47, 30 + edge * 25);
    const r = Math.min(w, h) * 0.036;
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    for (const [dy, width, color] of [[0,1.25,"#171b32"],[-0.3,1.16,"#bb9056"],
      [-0.44,1.1,"#304566"],[-0.87,0.98,"#172638"],[-1,1.04,"#eac886"],[-1.14,0.9,"#293553"]]) {
      polygon(Array.from({length:8}, (_, i) =>
        [width*Math.cos(i*pi/4),dy+width*0.56*Math.sin(i*pi/4)]), color);
    }
    c.restore();
    m.beacons.push({x, y:y-1.2*r, r, color:side<0?"#50ecff":"#ffab51"});
  }
}

function drawBeacons(c, m, t) {
  m.beacons.forEach(({x, y, r, color}, i) => {
    c.save();
    c.translate(x, y);
    const pulse = Math.sin(3*t+i);
    glow(c, 0, 0, r * (3.5 + pulse*0.3), color, 0.55);
    c.translate(0, -r*(1.58+0.16*pulse));
    c.scale(r, r);
    for (const side of [-1,1]) {
      c.beginPath();
      c.moveTo(0,-1.2); c.lineTo(side*0.56,0); c.lineTo(0,1); c.closePath();
      c.fillStyle = side<0 ? "#fff6df" : color;
      c.fill();
    }
    glow(c, 0, 0, 1.8, color, 0.64);
    c.restore();
  });
}

// Accent the release of each attack, including the two-pose coastal heroes.
// Derive progress from the combat clock so pausing and fast-forwarding work.
function attackFlourish(c, m, d) {
  const { u, z, px, py } = d;
  const a = u.action;
  if (!a || u.hp <= 0 || u.frozenUntil > m.visualTime) return;
  const start = Math.max(a.start, a.release - 0.16);
  const p = clamp((m.visualTime - start) / (a.end - start));
  if (!(p > 0 && p < 1)) return;
  const target = a.target?.screen;
  const aim = target && a.target !== u
    ? Math.atan2(target[1] - py + z*0.46, target[0] - px)
    : u.dir < 0 ? pi : 0;
  const color = u.h.color;
  c.save();
  c.translate(px, py - z*0.46);
  c.rotate(aim);
  const size = z * (a.special ? 1.26 : 1);
  c.scale(size, size);
  c.globalAlpha *= Math.sin(pi*p);
  c.globalCompositeOperation = "lighter";
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 0.026;
  c.lineCap = "round";
  const reach = 0.31 + p*0.29;
  glow(c, reach, 0, 0.32, color, 0.65);
  if ([1,3,8].includes(u.id)) {
    // Ember blade, reverse scythe sweep and triple claw.
    c.rotate((u.id === 3 ? -1 : 1) * (p - 0.5) * 2.5);
    const count = u.id === 8 ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const r = 0.55 - i*0.08;
      c.beginPath();
      c.arc(0,0,r,-1.1,0.93);
      c.quadraticCurveTo(r*(count===1 ? 1.05 : 1.24),0,r*Math.cos(-1.1),r*Math.sin(-1.1));
      c.fill();
    }
  } else if (u.id === 9 || u.id === 6) {
    // Neris' lightning and Zahra's spear.
    c.beginPath();
    c.moveTo(0.13,0);
    if (u.id === 9) {
      c.lineTo(0.4,-0.09); c.lineTo(0.33,0.07);
    }
    c.lineTo(reach+0.28,0);
    c.lineTo(reach,0.07); c.lineTo(reach,-0.07); c.lineTo(reach+0.28,0);
    c.stroke();
  } else if (u.id === 10 || u.id === 11 || u.id === 5) {
    // Hammer quake, water ripples and upright shield bash.
    if (u.id === 5) { c.translate(reach,0); c.scale(0.45,1); }
    else { c.rotate(-aim); c.translate(0,0.46); c.scale(1,0.42); }
    for (let i=0; i<(u.id===11 ? 3 : 1); i++) {
      c.beginPath();
      c.arc(0,0,0.13 + 0.58*p + i*0.1,0,pi*2);
      c.lineWidth = u.id===10 ? 0.092 : 0.036;
      c.stroke();
    }
  } else {
    // Starburst, leaves, frost and rose petals.
    c.translate(reach,0);
    c.rotate(p * pi);
    const rays = [4,0,3,0,6,0,0,5][u.id] || 4;
    for (let i=0; i<rays; i++) {
      c.rotate(2*pi/rays);
      c.beginPath();
      const length = 0.14+0.22*p;
      if (u.id === 2 || u.id === 7)
        c.ellipse(length*0.6,0,length*0.44,0.064,0.37,0,pi*2);
      else {
        c.moveTo(0,-0.05); c.lineTo(length,0); c.lineTo(0,0.05);
      }
      c.fill();
    }
  }
  c.restore();
}
