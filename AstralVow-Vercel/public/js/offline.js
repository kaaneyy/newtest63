// Normal static builds stay unregistered. The demo and the online host
// each ship a generated worker with their own configuration and manifest.
let demoStatus = "Preparing offline play…";
function setDemoStatus(message) {
  demoStatus = message;
  const label = document.getElementById("demoStatus");
  if (label) label.textContent = message;
}
if (globalThis.ASTRAL_ONLINE === true || globalThis.ASTRAL_DEMO === true) {
  const unavailable = () => {
    if (globalThis.ASTRAL_DEMO) setDemoStatus("Offline cache unavailable. Keep the local server running.");
    else console.warn("Offline installation unavailable. Local saves are unchanged.");
  };
  if (!("serviceWorker" in navigator)) unavailable();
  else navigator.serviceWorker.register("/offline-sw.js", {updateViaCache:"none"})
    .then(registration => {
      if (!globalThis.ASTRAL_DEMO) return;
      const worker = registration.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "redundant" && !registration.active) unavailable();
      });
      navigator.serviceWorker.ready.then(() => setDemoStatus("Demo ready for offline play"));
    }).catch(unavailable);
}
