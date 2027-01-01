"use strict";
// Local CPU and replay sizing only. Excludes database, queue matching and HTTP.
// node server/bench.cjs [matches=100] [worker threads=2]
const { createPool } = require("./pool.cjs");
const matches = Number(process.argv[2] ?? 100);
const workers = Number(process.argv[3] ?? 2);
if (!Number.isInteger(matches) || matches < 1 || matches > 512)
  throw new RangeError("Choose 1–512 simultaneous simulation jobs");

async function bench() {
  const started = performance.now();
  const pool = createPool(workers);
  try {
    const runs = await Promise.all(Array.from({ length: matches }, async (_, i) => {
      const level = i % 40 + 1;
      const team = offset => [0, 1, 2].map(slot => ({
        id: (offset + slot * 5) % 12, level, mastery: Math.floor(level / 8),
      }));
      const result = await pool.run(team(i), team(i * 7 + 1), i);
      const bytes = Buffer.byteLength(JSON.stringify(result));
      return { bytes, ms: performance.now() - started };
    }));
    const elapsed = performance.now() - started;
    runs.sort((a, b) => a.ms - b.ms);
    console.log(JSON.stringify({
      matches, workers, batchMs: Math.round(elapsed),
      p95CompletionMs: Math.round(runs[Math.ceil(matches * 0.95) - 1].ms),
      matchesPerSecond: +(matches * 1000 / elapsed).toFixed(1),
      meanReplayBytes: Math.round(runs.reduce((sum, r) => sum + r.bytes, 0) / matches),
    }));
  } finally {
    await pool.close();
  }
}
bench().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
