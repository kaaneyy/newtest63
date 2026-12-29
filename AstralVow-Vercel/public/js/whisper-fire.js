// Render a small moving heat field. The panel scales it behind the full-resolution UI.
function whisperFire(left = "#ff506c", right = "#9860ff") {
  const panel = $("panel");
  const canvas = document.createElement("canvas");
  canvas.className = "whisperFire";
  canvas.setAttribute("aria-hidden", "true");
  panel.prepend(canvas);
  canvas.style.setProperty("--left", left);
  canvas.style.setProperty("--right", right);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = (canvas.width = 176),
    h = (canvas.height = 216);
  const frame = ctx.createImageData(w, h);
  const grid = new Float32Array(64 * 64);
  for (let i = 0; i < grid.length; i++) grid[i] = Math.random();
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y);
    const i = a & 63,
      j = (a + 1) & 63,
      k = (b & 63) * 64,
      l = ((b + 1) & 63) * 64;
    const u = x - a,
      v = y - b,
      f = u * u * (3 - 2 * u),
      g = v * v * (3 - 2 * v);
    return (
      (grid[k + i] * (1 - f) + grid[k + j] * f) * (1 - g) + (grid[l + i] * (1 - f) + grid[l + j] * f) * g
    );
  }
  const palette = ctx.createLinearGradient(0, 0, w, 0);
  palette.addColorStop(0, left);
  palette.addColorStop(0.52, "#ba54ff");
  palette.addColorStop(1, right);
  ctx.fillStyle = palette;
  ctx.fillRect(0, 0, w, 1);
  const colors = ctx.getImageData(0, 0, w, 1).data;
  const sparks = Array.from({ length: 48 }, () => ({
    x: Math.random() * w,
    phase: Math.random(),
    speed: 0.08 + 0.14 * Math.random(),
  }));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let last = -Infinity;
  function paint(ms) {
    if (!canvas.isConnected) return;
    if (s.motion && !reduced.matches) requestAnimationFrame(paint);
    if (ms - last < 1000 / 30) return;
    last = ms;
    const t = ms * 0.0009;
    for (let row = 0; row < h; row++) {
      const height = 1 - row / h,
        y = height * 5 - t;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const bend = noise(u * 5, y + 30) - 0.5;
        const p = u * 12 + bend * 2 + noise(u * 20, y * 3) * 0.55;
        const heat = 0.64 * noise(p, y * 1.45) + 0.26 * noise(p * 2, y * 3) + 0.1 * noise(p * 5, y * 7);
        const flame = Math.max(0, heat - 0.26 - height * 0.76);
        const light = Math.min(1, flame * 2.7);
        const i = (row * w + x) * 4;
        for (let c = 0; c < 3; c++) {
          const color = colors[x * 4 + c];
          frame.data[i + c] = color * (0.32 + light * 0.78) + Math.max(0, light - 0.76) * 195;
        }
        frame.data[i + 3] = (light * 198 + Math.max(0, 1 - height * 1.6) * 55) * (1 - height);
      }
    }
    ctx.putImageData(frame, 0, 0);
    for (const spark of sparks) {
      const age = (spark.phase + ms * 0.001 * spark.speed) % 1;
      ctx.fillStyle = age < 0.4 ? "#fff1ba" : "#ffe1f6";
      ctx.globalAlpha = 0.9 * (1 - age);
      ctx.fillRect(spark.x + Math.sin(t * 2 + spark.x + age * 6) * 4, h * (1 - age), 0.8, 1.25);
    }
    ctx.globalAlpha = 1;
  }
  paint(0);
}
