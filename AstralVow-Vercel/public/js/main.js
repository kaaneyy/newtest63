document.addEventListener(
  "pointerdown",
  (e) => {
    try {
      ac ??= new AudioContext();
      initSound();
      if (ac.state === "suspended") ac.resume();
    } catch {}
    if (e.pointerType === "touch" && e.target.closest("#panel, .war-roster, .war-final")) return;
    tapFeedback(e);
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
  let b = e.target.closest("button");
  if (b?.closest("#commands, #spell, .formationGrid")) return;
  if (b) {
    tone(280, 0.085, "triangle", 0.13, 90);
    tone(b.matches(".gold,.landmark") ? 880 : 660, 0.14, "sine", 0.065, 900, 0.025);
    tone(1320, 0.12, "sine", 0.024, 1580, 0.05);
    b.animate(
      [{ transform: "scale(.93)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }],
      225,
    );
  } else tone(560, 0.07, "sine", 0.024, 640);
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
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (match && !match.paused) {
    if (!artReady) {
      $("caption").textContent = "Loading arena…";
      requestAnimationFrame(frame);
      return;
    }
    fight(dt);
    if (match) drawScene();
  } else if (!match) {
    if ($("draftArt")) drawPlanningBoard(now);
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
  if (document.hidden && match && !match.paused) pauseBattle();
});
document.addEventListener("keydown", (e) => {
  if (match && !e.repeat && /^[1-4]$/.test(e.key)) order(+e.key - 1);
  if (e.key === "Escape") {
    if (!$("shade").hidden) closePanel();
    else if (match) pauseBattle();
  }
  if (e.code === "Space" && match && match.prompt) {
    e.preventDefault();
    cast();
  }
});
townMap();
ageBonds();
initFX();
checkEnergy();
render();
requestAnimationFrame(frame);
