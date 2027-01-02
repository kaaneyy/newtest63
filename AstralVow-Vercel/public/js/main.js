function unlockGameAudio() {
  try {
    ac ??= new AudioContext();
    initSound();
    if (ac.state === "suspended" || ac.state === "interrupted") ac.resume().catch(() => {});
  } catch {}
}
document.addEventListener("keydown", e => {
  if (e.isTrusted && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) unlockGameAudio();
}, true);
document.addEventListener(
  "pointerdown",
  (e) => {
    if (e.isTrusted) unlockGameAudio();
    if (e.pointerType === "touch" && e.target.closest("#panel, .war-roster, .war-final")) return;
    tapFeedback(e);
  },
  true,
);
// Touch browsers can require a completed gesture before unlocking audio.
document.addEventListener(
  "pointerup",
  (e) => {
    if (e.isTrusted && e.pointerType === "touch") unlockGameAudio();
  },
  true,
);
// Only play feedback on a completed touch tap inside scrollable sheets.
document.addEventListener(
  "click",
  (e) => {
    if (
      (e.pointerType === "touch" || e.sourceCapabilities?.firesTouchEvents) &&
      e.target.closest("#panel, .war-roster, .war-final") &&
      e.target.closest("button")
    )
      tapFeedback(e);
  },
  true,
);
function tapFeedback(e) {
  if ($("pipStop")) return;
  let b = e.target.closest("button");
  if (b?.closest("#commands, #spell, .formationGrid")) return;
  if (e.target.closest("input,textarea") || b?.disabled) return;
  uiPress(b);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (b && s.motion && !b.matches(".flipCard")) {
    b.animate(
      [{ transform: "scale(.93)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }],
      225,
    );
  }
  if (!s.motion) return;
  let el = document.createElement("div");
  el.id = "tap";
  el.style.left = e.clientX + "px";
  el.style.top = e.clientY + "px";
  $("game").append(el);
  el.animate(
    [
      { opacity: 1, scale: 0.2 },
      { opacity: 0, scale: 1.7 },
    ],
    { duration: 300, fill: "forwards" },
  ).onfinish = () => el.remove();
}

let last = performance.now();
function frame(now) {
  scoreTick();
  updateCrowd(match);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (match && !match.paused) {
    if (!artReady) {
      $("caption").textContent = "Loading arena…";
      requestAnimationFrame(frame);
      return;
    }
    fight(dt);
    if (match) { drawScene(); match.trackRelic?.(); }
  } else if (!match) {
    if ($("draftArt")) drawPlanningBoard(now);
    if ($("game").classList.contains("map") && $("shade").hidden) paintTown(now);
    tickAuto(dt);
  }
  effects(dt);
  requestAnimationFrame(frame);
}
window.addEventListener("resize", () => {
  fit();
  if ($("draftArt") && !match) drawPlanningBoard(performance.now(), true);
  else if (!match) render();
  else {
    sizeScene();
    drawScene();
  }
});
document.addEventListener("visibilitychange", () => {
  checkEnergy(true);
  if (document.hidden) stopVoice();
  if (document.hidden) stopCrowd();
  if (document.hidden && match && !match.paused) pauseBattle();
});
document.addEventListener("keydown", (e) => {
  if ($("pipStop")) return;
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape") {
    if (!e.repeat) gameBack();
    return;
  }
  if (!$("shade").hidden) {
    if (e.key === "Tab") {
      const panel = $("panel");
      const stops = [...panel.querySelectorAll("button,input,select,textarea,a[href],summary,[tabindex]")]
        .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]") &&
          el.getClientRects().length && getComputedStyle(el).visibility === "visible");
      const first = stops[0], last = stops.at(-1);
      if (!first || (e.shiftKey ? [first,panel].includes(document.activeElement) : document.activeElement === last)) {
        e.preventDefault();
        ((e.shiftKey ? last : first) || panel).focus();
      }
    }
    return;
  }
  if (e.target.closest?.("input,textarea,select,[contenteditable]")) return;
  if (match && !e.repeat && /^[1-4]$/.test(e.key)) order(+e.key - 1);
  if (e.target.closest?.("button,summary,a")) return;
  if (e.code === "Space" && match && match.prompt) {
    e.preventDefault();
    cast();
  }
});
window.addEventListener("pageshow", () => checkEnergy(true));
townMap();
ageBonds();
initFX();
checkEnergy();
render();
if (s === initial) prologue();
requestAnimationFrame(frame);
