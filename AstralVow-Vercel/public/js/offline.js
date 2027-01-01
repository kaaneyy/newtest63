// Offline support is opt-in on the multiplayer host. Existing local saves
// continue to work when service workers are unavailable or storage is full.
if (globalThis.ASTRAL_ONLINE === true && "serviceWorker" in navigator) {
  navigator.serviceWorker.register("/offline-sw.js", {updateViaCache:"none"})
    .catch(() => console.warn("Offline installation unavailable. Local saves are unchanged."));
}
