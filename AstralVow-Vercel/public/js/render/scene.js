function sizeScene() {
  let m = match;
  if (!m?.ctx) return;
  m.floaters = [];
  let canvas = m.ctx.canvas,
    r = canvas.getBoundingClientRect(),
    w = (m.w = r.width),
    h = (m.h = r.height);
  let ratio = Math.min(devicePixelRatio || 1, 1.6);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  m.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  for (let u of m.fighters) u.screen = null;
  for (let r of [false, true]) {
    let group = m.fighters.filter((f) => f.side === r),
      n = group.length;
    let positions = [
      [],
      [[27, 74]],
      [
        [31, 78],
        [15, 43],
      ],
      [
        [33, 66],
        [14, 48],
        [14, 82],
      ],
      [
        [34, 52],
        [13, 43],
        [13, 72],
        [34, 80],
      ],
      [
        [34, 54],
        [12, 39],
        [12, 60],
        [34, 79],
        [12, 82],
      ],
    ][n];
    if (w > h * 1.15) {
      if (n === 2)
        positions = [
          [31, 75],
          [12, 48],
        ];
      if (n === 5)
        positions = [
          [32, 53],
          [11, 34],
          [11, 59],
          [32, 80],
          [11, 84],
        ];
      if (n === 4)
        positions = [
          [33, 51],
          [13, 39],
          [13, 73],
          [33, 84],
        ];
      if (n === 3)
        positions = [
          [33, 66],
          [13, 44],
          [13, 84],
        ];
    }
    let size = Math.min(
      w * [0, 0.39, 0.29, 0.245, 0.212, 0.207][n],
      h * [0, 0.61, 0.423, 0.337, 0.274, 0.212][n],
    );
    group.forEach((f, k) => {
      let [x, y] = positions[k];
      f.x = (w * (r ? 100 - x : x)) / 100;
      f.y = (h * y) / 100;
      f.sz = size * (k === 0 ? 1.05 : 1);
      f.dir = r ? -1 : 1;
    });
  }
}
const clamp = (v) => Math.min(1, Math.max(0, v)),
  mix = (x, y, t) => x + (y - x) * t,
  pi = Math.PI;
function origin(f) {
  return [f.x, f.y - f.sz * 0.44];
}
function drawScene() {
  let m = match,
    c = m.ctx,
    w = m.w,
    h = m.h,
    t = m.t,
    a = m.action;
  if (!w || !h) return;
  guardHint(m);
  let p = a ? clamp((t - a.start) / a.duration) : 0;
  let focus = a && !a.skip ? (a.highlight ? 1 : 0.46) * Math.sin(pi * p) : 0;
  let close = s.motion && a?.duel ? 0.55 + 0.43 * Math.sin(pi * p) : 0;
  let plates = [];
  c.save();
  c.clearRect(0, 0, w, h);
  if (m.kick > 0) c.translate(Math.sin(t * 143) * m.kick * 39, Math.cos(t * 101) * m.kick * 24);
  waterStage(m, c, focus, close);
  if (a && !a.skip) {
    approach(c, m, a, p, focus);
    duelFrame(m, c, a, p);
  } else {
    stageFrame(m, c, a);
  }
  paintEffects(m, c);
  m.floaters = m.floaters.filter((v) => t - v.born < 0.64);
  for (let v of m.floaters) {
    let q = (t - v.born) / 0.64,
      yy = v.y - q * 49;
    c.font =
      Math.round(
        Math.min(38, Math.max(21, w * 0.027)) * (v.power > 1.3 ? 1.22 + 0.25 * Math.cos(q * pi * 2) : 1),
      ) + "px heavy";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#171331";
    c.fillStyle = v.color;
    c.globalAlpha = clamp((1 - q) * 3);
    c.strokeText(v.text, v.x, yy);
    c.fillText(v.text, v.x, yy);
  }
  c.restore();
  if (m.chatUntil < t && $("talkline").textContent) $("talkline").textContent = "";
}
