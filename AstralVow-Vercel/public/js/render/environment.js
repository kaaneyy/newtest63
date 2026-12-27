// The garden uses a fixed design space so its perspective stays aligned with
// the projected lanes. Bake the stonework and foliage once per canvas size.
const iceTeam = "#48ecff",
  sunTeam = "#ff914d",
  uniform = (f) => (f.side ? sunTeam : iceTeam);
let gardenCache;
function gardenPath(c, points, fill, edge, width = 1) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke();
  }
}
function stoneGradient(c, x, y, dx, dy, ...colors) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function buildGarden(c, bg, aspect, wideFloor) {
  let seed = 98538;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const gold = stoneGradient(
    c,
    0,
    0,
    1000,
    160,
    "#8e7542",
    "#ffe9a8",
    "#b58148",
    "#fff2aa",
    "#d4a564",
    "#645543",
  );
  const stones = stoneGradient(c, 0, 30, 0, 490, "#98b3bd", "#3c5268", "#698a8c", "#406379", "#b7c2b4");
  const sky = stoneGradient(c, 0, 0, 0, 550, "#26214c", "#4b66a3", "#265a79", "#10162e");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1000, 550);
  if (bg?.naturalWidth) {
    // Retain the distant Moonveil skyline. Its reflection fades into mist
    // beneath the levitating platform.
    c.save();
    for (let i = 0; i < 2; i++) {
      const skyHeight = wideFloor ? 275 : Math.min(275, aspect * 142);
      c.drawImage(bg, 0, 0, bg.naturalWidth, bg.naturalHeight * 0.53, 0, 0, 1000, skyHeight);
      if (skyHeight < 275) {
        c.fillStyle = stoneGradient(c, 0, skyHeight * 0.46, 0, skyHeight * 0.54, "#19477300", "#265a79");
        c.fillRect(0, skyHeight * 0.46, 1000, 275);
      }
      c.translate(0, 550);
      c.scale(1, -1);
    }
    c.restore();
    c.fillStyle = stoneGradient(
      c,
      0,
      0,
      0,
      550,
      "#121f4680",
      "#11245340",
      "#184368cc",
      "#06475fdd",
      "#060d22fa",
    );
    c.fillRect(0, 0, 1000, 550);
  }
  // A misty drop beneath the front edge.
  for (let i = 0; i < 420; i++) {
    const x = rand() * 1000,
      y = rand() * 550;
    c.fillStyle = i % 6 ? "#b9deff55" : "#ffefaacc";
    c.fillRect(x, y, rand() * 2, rand() * 2);
  }
  const zoom = frameGarden(c, aspect, wideFloor);
  if (wideFloor) aspect *= 1.15 / zoom;
  const platform = (inset, y = 0) => [
    [163 + inset, 91 + inset + y],
    [837 - inset, 91 + inset + y],
    [881 - inset, 120 + inset + y],
    [968 - inset, 451 - inset + y],
    [914 - inset, 502 - inset + y],
    [86 + inset, 502 - inset + y],
    [32 + inset, 451 - inset + y],
    [119 + inset, 120 + inset + y],
  ];
  for (const [inset, y, fill, line] of [
    [12, 100, stoneGradient(c, 0, 540, 0, 52, "#09132b", "#09132b00"), null],
    [8, 56, "#314252", "#17202c"],
    [4, 43, "#594c49", gold],
    [2, 39, "#253448", "#101829"],
    [0, 22, "#4d6472", "#1b2837"],
    [-2, 13, "#243148", "#c09964"],
    [-3, 6, "#5c5044", "#121c32"],
    [0, 0, stones, gold],
  ]) {
    gardenPath(c, platform(inset, y), fill, line, 2);
  }
  for (let i = 0; i < 16; i++) {
    const x = 95 + i * 51;
    gardenPath(
      c,
      [
        [x, 508],
        [x + 44, 508],
        [x + 41, 534],
        [x + 4, 534],
      ],
      stoneGradient(c, 0, 508, 0, 29, "#596776", "#142235", "#0c1429"),
      "#293547",
      1.6,
    );
    gardenPath(
      c,
      [
        [x + 4, 511],
        [x + 39, 511],
        [x + 34, 514],
        [x + 8, 514],
      ],
      "#a8babc63",
    );
  }
  gardenPath(c, platform(5), "#162d40", "#091e36", 2);
  gardenPath(c, platform(9), stones, gold, 2);
  gardenPath(c, platform(13), null, "#dfe4d272", 1.3);
  for (let i = 0; i < 16; i++) {
    const x = 100 + i * 50;
    for (const y of [493, 103]) {
      const step = y === 493 ? 1 : -1;
      const a = 500 + (x - 500) * (step === 1 ? 1 : 0.82);
      gardenPath(
        c,
        [
          [a - 2, y],
          [a + 4, y - 17 * step],
          [a + 6, y - 17 * step],
          [a, y],
        ],
        "#192738b8",
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const y = 138 + i * 42,
      x = 124 - (y - 138) * 0.26;
    for (const side of [-1, 1]) {
      const a = 500 + (500 - x) * side;
      gardenPath(
        c,
        [
          [a, y],
          [a - side * 17, y - 2],
          [a - side * 17, y - 4],
          [a, y - 2],
        ],
        "#1a263d",
      );
    }
  }
  gardenPath(c, platform(24), "#172e39", "#19303d", 3);
  gardenPath(c, platform(26), null, gold, 2);
  gardenPath(c, platform(29), null, "#88d2c9", 1);
  c.save();
  gardenPath(c, platform(32));
  c.clip();
  const tile = c.createRadialGradient(480, 260, 0, 500, 320, 450);
  tile.addColorStop(0, "#558480");
  tile.addColorStop(0.5, "#346566");
  tile.addColorStop(0.9, "#223d50");
  tile.addColorStop(1, "#122c44");
  c.fillStyle = tile;
  c.fillRect(0, 0, 1000, 550);
  // Project the hex corners individually, including the shared edges.
  const cols = wideFloor ? 7 : aspect < 1 ? 7 : aspect > 2.6 ? 13 : 10;
  const rows = wideFloor ? 6 : aspect < 1 ? 9 : 6;
  const project = (x, y) => [500 + x * (700 + 176 * y), 117 + 345 * y + 12 * y * y];
  for (let i = -1; i <= rows + 1; i++) {
    for (let j = -cols / 2 - 1; j <= cols / 2 + 1; j++) {
      const x = (j + 0.5 * (i & 1)) / cols;
      const cell = [
        [0, -2 / 3],
        [0.5, -1 / 3],
        [0.5, 1 / 3],
        [0, 2 / 3],
        [-0.5, 1 / 3],
        [-0.5, -1 / 3],
      ];
      const points = (k) => cell.map(([a, b]) => project(x + (a * k) / cols, (i + b * k) / rows));
      const [, y] = project(x, i / rows);
      const opacity = rand() * 0.086;
      gardenPath(
        c,
        points(1),
        stoneGradient(
          c,
          0,
          y - 38,
          0,
          72,
          "rgba(187,255,233," + opacity + ")",
          "#09203513",
          "#02172424",
        ),
        "#081e2e77",
        1.5,
      );
      gardenPath(c, points(0.946), null, "#a9efec38", 1);
      for (const [a, b] of points(0.97).slice(0, 3)) {
        c.fillStyle = "#d2fff766";
        c.fillRect(a - 1, b - 1, 2, 2);
      }
    }
  }
  // Fine mineral grain and mottled pools of reflected sky.
  for (let i = 0; i < 17000; i++) {
    c.fillStyle = i % 2 ? "#faffe519" : "#0318321f";
    c.fillRect(rand() * 1000, rand() * 550, rand() * 3, rand() * 1.6);
  }
  for (let i = 0; i < 100; i++) {
    const x = rand() * 1000,
      y = rand() * 550,
      r = 15 + rand() * 90;
    const wash = c.createRadialGradient(x, y, 0, x, y, r);
    wash.addColorStop(0, i % 2 ? "#6bffdb10" : "#0c1a3217");
    wash.addColorStop(1, "#13515b00");
    c.fillStyle = wash;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  gardenPath(c, platform(34), null, "#00172d55", 12);
  gardenPath(c, platform(40), null, "#0a2b4224", 25);
  c.restore();
  // Solar compass inlaid in the middle of the playing surface.
  c.save();
  c.translate(500, 304);
  c.scale(1, Math.min(1.25, aspect * 0.36));
  c.strokeStyle = "#ffe49b99";
  for (const r of [127, 121, 108, 55, 50]) {
    c.beginPath();
    c.lineWidth = r === 121 ? 3 : 1.25;
    c.arc(0, 0, r, 0, 2 * pi);
    c.stroke();
  }
  c.rotate(-pi / 32);
  for (let i = 0; i < 64; i++) {
    c.rotate(pi / 32);
    c.fillStyle = "#ffe7a182";
    c.fillRect(-1, 112, 2, i % 4 ? 4 : 8);
    if (i % 8 === 0) {
      const r = i % 16 === 0 ? 148 : 92;
      gardenPath(
        c,
        [
          [0, r],
          [19, 33],
          [0, 11],
          [-19, 33],
        ],
        "#b7a4663d",
        "#fde7a399",
        1.7,
      );
      gardenPath(
        c,
        [
          [0, r],
          [19, 33],
          [0, 11],
        ],
        "#ffe7b03b",
      );
      gardenPath(
        c,
        [
          [0, 135],
          [6, 123],
          [0, 111],
          [-6, 123],
        ],
        "#388083",
        "#ffe6adcf",
        1.5,
      );
    }
  }
  c.restore();
  // Reflected skylight across the stone and a gold-capped keystone.
  c.fillStyle = stoneGradient(
    c,
    0,
    0,
    0,
    550,
    "#efb8c300",
    "#efb8c331",
    "#97ebc200",
    "#8bb6e900",
    "#1a22452a",
  );
  c.fillRect(0, 0, 1000, 550);
  c.save();
  c.translate(500, 500);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    gardenPath(
      c,
      [
        [0, -8],
        [76, -9],
        [53, 6],
        [23, 13],
        [0, 34],
      ],
      "#18253a",
      gold,
      2,
    );
    gardenPath(
      c,
      [
        [0, -6],
        [71, -7],
        [22, 3],
        [0, 28],
      ],
      gold,
    );
    gardenPath(
      c,
      [
        [8, 11],
        [39, 2],
        [20, 10],
        [3, 25],
      ],
      "#8599a7",
    );
    c.restore();
  }
  gardenPath(
    c,
    [
      [0, -22],
      [24, -1],
      [0, 31],
      [-24, -1],
    ],
    "#203445",
    gold,
    3,
  );
  gardenPath(
    c,
    [
      [0, -15],
      [16, -1],
      [0, 21],
      [-16, -1],
    ],
    stoneGradient(c, 0, -12, 0, 34, "#09425e", "#1fbbb9", "#63e9ff"),
    "#f7de9f",
    1.5,
  );
  gardenPath(
    c,
    [
      [0, -13],
      [3, -3],
      [12, -1],
      [3, 2],
      [0, 14],
      [-3, 2],
      [-12, -1],
      [-3, -3],
    ],
    "#dbffff",
  );
  glow(c, 0, 0, 25, "#25efff", 0.21);
  c.restore();
  // Terraced planting beds and the trailing vines below the rim.
  function bed(x, y, r) {
    c.save();
    c.translate(x, y);
    c.scale(1, Math.min(1.3, aspect * 0.55));
    c.translate(-x, -y);
    const shade = c.createRadialGradient(x, y, 0, x, y, r * 1.2);
    shade.addColorStop(0, "#03071f");
    shade.addColorStop(1, "#07102900");
    c.fillStyle = shade;
    c.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
    for (let i = 0; i < 5; i++) {
      const a = x + (rand() - 0.5) * r * 1.5,
        len = r * (0.2 + rand());
      c.strokeStyle = "#0f4b49";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(a, y);
      c.quadraticCurveTo(a + 8, y + len * 0.48, a, y + len);
      c.stroke();
      for (let j = 0; j < len; j += 5) {
        const b = a + Math.sin((pi * j) / len) * 4;
        gardenPath(
          c,
          [
            [b, y + j],
            [b + (j % 2 ? 7 : -7), y + j - 3],
            [b, y + j + 6],
          ],
          rand() < 0.5 ? "#2c765b" : "#579366",
        );
      }
    }
    const shades = ["#0d2e37", "#123c3c", "#1b5949", "#29755a", "#519766", "#94b968"];
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < r * 1.4; i++) {
        const u = (rand() - 0.5) * 2;
        const a = x + r * u,
          b = y - r * (j * 0.048 + rand() * 0.28) * (1 - u * u);
        const length = (1 + rand()) * r * 0.15;
        const dx = length * (rand() - 0.5 + u),
          dy = -rand() * length;
        c.fillStyle = shades[Math.max(0, j - (i % 3))];
        c.beginPath();
        c.moveTo(a, b);
        c.quadraticCurveTo(a + dx * 0.5 - 4, b + dy * 0.5 + 2, a + dx, b + dy);
        c.quadraticCurveTo(a + dx * 0.5 + 5, b + dy * 0.5 - 2, a, b);
        c.fill();
      }
    for (let j = 0; j < r * 0.5; j++) {
      const u = (rand() - 0.5) * 1.8;
      const a = x + r * u,
        b = y - r * (0.15 + rand() * 0.4) * (1 - u * u);
      const sz = 1 + rand() * r * 0.052;
      c.fillStyle = j % 3 ? "#ba8cf2" : "#ffb6ec";
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.arc(a + Math.sin(k * 1.257) * sz, b + Math.cos(k * 1.257) * sz, sz * 0.82, 0, 2 * pi);
        c.fill();
      }
      c.fillStyle = "#fffacc";
      c.fillRect(a - 1, b - 1, 2, 2);
    }
    c.restore();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? 1000 : 0, 0);
    c.scale(side, 1);
    for (const pt of [
      [262, 100, 56],
      [172, 112, 61],
      [66, 186, 56],
      [48, 273, 51],
      [25, 329, 58],
      [12, 430, 55],
      [57, 496, 73],
      [130, 526, 52],
      [208, 512, 32],
    ])
      bed(...pt);
    c.restore();
  }
  const shadow = c.createRadialGradient(500, 264, 280, 500, 264, 556);
  shadow.addColorStop(0, "#0b173800");
  shadow.addColorStop(0.75, "#0b11332e");
  shadow.addColorStop(1, "#07092294");
  c.fillStyle = shadow;
  c.fillRect(0, 0, 1000, 550);
  for (const [x, y, k] of gardenLights) {
    c.save();
    c.translate(x, y);
    c.scale(k, k * Math.min(1.35, aspect * 0.56));
    for (const [dy, r, fill] of [
      [14, 41, "#142536"],
      [10, 42, gold],
      [6, 42, "#243248"],
      [2, 35, "#152034"],
      [-3, 38, stones],
      [-6, 35, gold],
      [-7, 30, "#173346"],
    ]) {
      gardenPath(
        c,
        Array.from({ length: 8 }, (_, i) => [
          r * Math.sin((i * pi) / 4),
          dy + r * 0.53 * Math.cos((i * pi) / 4),
        ]),
        fill,
        "#1f2531",
        1,
      );
    }
    c.restore();
  }
}
const gardenLights = [
  [120, 133, 0.87],
  [880, 133, 0.87],
  [56, 457, 1.13],
  [944, 457, 1.13],
];
function paintGardenLayer(canvas, w, h, ratio, wideFloor = false) {
  const surfaceLayer = $("gardenArt");
  surfaceLayer.width = canvas.width;
  surfaceLayer.height = canvas.height;
  const c = surfaceLayer.getContext("2d");
  c.setTransform(ratio, 0, 0, ratio, 0, 0);

  if (!w || !h) return;
  const scale = Math.min(2, c.getTransform().a, Math.sqrt(2300000 / (w * h)));
  const width = Math.round(w * scale),
    height = Math.round(h * scale);
  const bg = pictures.battle;
  if (
    !gardenCache ||
    gardenCache.width !== width ||
    gardenCache.height !== height ||
    gardenCache.wideFloor !== wideFloor ||
    gardenCache.sky !== bg?.naturalWidth
  ) {
    gardenCache = surface(width, height);
    gardenCache.sky = bg?.naturalWidth;
    gardenCache.wideFloor = wideFloor;
    const ctx = gardenCache.getContext("2d");
    ctx.scale(width / 1000, height / 550);
    buildGarden(ctx, bg, w / h, wideFloor);
  }
  c.drawImage(gardenCache, 0, 0, w, h);
}
// Cap the stone platform independently of the sky on tall displays.
function gardenZoom(aspect, wideFloor) {
  return wideFloor ? Math.min(0.94, aspect * 1.18) : aspect < 1 ? 0.94 : 0.88;
}
function frameGarden(c, aspect, wideFloor) {
  const zoom = gardenZoom(aspect, wideFloor);
  const span = wideFloor ? 1.15 : zoom;
  c.translate(500 * (1 - span), 275 * (1 - zoom));
  c.scale(span, zoom);
  return zoom;
}
function drawGardenLights(c, w, h, t, wideFloor = false) {
  c.save();
  c.scale(w / 1000, h / 550);
  const zoom = frameGarden(c, w / h, wideFloor);
  for (const [x, y, k] of gardenLights) {
    const ally = x < 500,
      col = ally ? iceTeam : sunTeam;
    c.save();
    c.translate(x, y);
    c.scale(k, k * Math.min(1.35, (w / h) * 0.56 * (wideFloor ? 1.15 / zoom : 1)));
    glow(c, 0, -13, 66, col, 0.34);
    c.translate(0, -42 + 3 * Math.sin(t * 2 + x));
    const facets = ally
      ? ["#beffff", "#42f9ff", "#3382d9", "#6975ff"]
      : ["#ffed91", "#ff9251", "#d33553", "#ff5f6a"];
    gardenPath(
      c,
      [
        [0, -34],
        [17, 0],
        [0, 26],
        [-17, 0],
      ],
      facets[0],
      "#fff6cd",
      2,
    );
    gardenPath(
      c,
      [
        [0, -34],
        [17, 0],
        [-5, 6],
      ],
      facets[1],
    );
    gardenPath(
      c,
      [
        [0, 26],
        [17, 0],
        [-5, 6],
      ],
      facets[2],
    );
    gardenPath(
      c,
      [
        [0, 26],
        [-17, 0],
        [-5, 6],
      ],
      facets[3],
    );
    gardenPath(
      c,
      [
        [0, -17],
        [4, 0],
        [0, 9],
        [-4, 0],
      ],
      "#fff",
    );
    glow(c, 0, 0, 39, col, 0.16 + 0.09 * Math.sin(t * 2 + x));
    c.restore();
  }
  for (let i = 0; i < 40; i++) {
    const a = t * (0.06 + (i % 5) * 0.007) + i * 1.234;
    const x = ((i * 72.281) % 1000) + 12 * Math.sin(a * 7);
    const y = 550 * (1 - (a % 1));
    c.globalAlpha = (0.4 + 0.36 * Math.sin(i + t * 2)) * (Math.abs(x - 500) > 360 ? 1 : 0.53);
    c.fillStyle = i % 3 ? "#fff9bc" : "#a7ffef";
    const r = i % 3 ? 1.8 : 3;
    gardenPath(
      c,
      [
        [x, y - r * 2],
        [x + r * 0.6, y],
        [x, y + r * 2],
        [x - r * 0.6, y],
      ],
      c.fillStyle,
    );
  }
  c.restore();
}
