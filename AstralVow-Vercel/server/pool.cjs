const {Worker, isMainThread, parentPort} = require("node:worker_threads");

if (!isMainThread) {
  const {simulate} = require("./arena.cjs");
  parentPort.on("message", args => {
    try { parentPort.postMessage({result:simulate(...args)}); }
    catch (err) { parentPort.postMessage({error:err.message}); }
  });
}

// Keep simulation off the HTTP event loop. Jobs are leased in Postgres, so a
// crashed process can be replaced without accepting a result from a browser.
function createPool(count) {
  if (!Number.isInteger(count) || count < 1 || count > 64) throw Error("Invalid worker count");
  const slots = new Set(), queue = [];
  let closed = false;
  function dispatch() {
    for (const slot of slots) {
      if (!queue.length) break;
      if (slot.job) continue;
      slot.job = queue.shift();
      slot.worker.postMessage(slot.job.args);
    }
  }
  function spawn() {
    const worker = new Worker(__filename);
    const slot = {worker};
    slots.add(slot);
    worker.on("message", ({error, result}) => {
      if (error) slot.job.reject(Error(error));
      else slot.job.resolve(result);
      slot.job = null;
      dispatch();
    });
    worker.on("error", err => slot.job?.reject(err));
    worker.on("exit", () => {
      slots.delete(slot);
      slot.job?.reject(Error("Worker exited"));
      if (!closed) { spawn(); dispatch(); }
    });
  }
  for (let i = 0; i < count; i++) spawn();
  return {
    run(...args) {
      if (closed || queue.length >= 512) return Promise.reject(Error("Worker pool unavailable"));
      return new Promise((resolve,reject) => {
        queue.push({args,resolve,reject});
        dispatch();
      });
    },
    async close() {
      closed = true;
      for (const job of queue.splice(0)) job.reject(Error("Pool closing"));
      await Promise.all([...slots].map(s => s.worker.terminate()));
    },
  };
}
module.exports = {createPool};
