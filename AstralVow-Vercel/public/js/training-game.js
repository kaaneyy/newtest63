// Each five-cast game owns its input and animation until the room changes.
function trainingGame(root, id, mode, onCast, resume = {}) {
  const sync = mode === "sync";
  const [cue, unit, symbol] = drills[id];
  const motion = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const controller = new AbortController();
  const listen = (node, type, fn) => node.addEventListener(type, fn, {signal: controller.signal});
  let round = resume.reps || 0, chain = resume.combo || 0;
  let slow = !motion, busy = false, timer, frame, wave, readyAt;
  let aim, radius, phase, cursor, previous, reverse;

  root.innerHTML = `<div class="spellGame" data-mode="${mode}">
    <div class="sgScore">
      <span class="sgCount"></span>
      <div class="sgSteps" aria-hidden="true">${"<i></i>".repeat(5)}</div>
      <span class="sgChain"></span>
    </div>
    <div class="sgCue" aria-live="polite"></div>
    ${sync ? `<div class="sgTrack" aria-hidden="true">
        <div class="sgLine"><span class="sgGoal"><i></i></span>
        <span class="sgCursor"><i></i></span></div>
      </div>
      <div class="sgActions">
        <button type="button" class="sgCast" aria-keyshortcuts="Space">${icon(symbol)} Cast</button>
        <button type="button" class="sgSlow" aria-pressed="${slow}" aria-label="Slow the marker">${icon("timer")} Slow</button>
      </div>` :
      `<div class="sgCards">${[1,2,3].map(i => `<button type="button" aria-keyshortcuts="${i}"></button>`).join("")}</div>`}
    </div>`;
  const game = root.firstElementChild;
  const find = (selector) => game.querySelector(selector);
  const steps = [...find(".sgSteps").children];
  const grades = resume.grades ||= [];
  grades.forEach((grade,i) => steps[i].className = grade);
  const cueBox = find(".sgCue"), marker = find(".sgCursor");
  const cards = [...game.querySelectorAll(".sgCards button")];
  const live = () => !controller.signal.aborted && game.isConnected && modal === "training";
  function cleanup() {
    controller.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  }
  function progress() {
    find(".sgCount").textContent = "Cast " + Math.min(5,round+1) + "/5";
    find(".sgChain").textContent = chain > 1 ? chain + "× combo" : "";
    steps.forEach((step,i) => step.classList.toggle("next", i === round));
  }
  // Resolve against the last painted position, not an extrapolated one.
  function tick(t) {
    if (!live()) return cleanup();
    if (busy) return;
    const dt = Math.min(50, Math.max(0, t - previous));
    previous = t;
    phase += dt / ((1600 - round * 145) * (slow ? 1.85 : 1));
    const sweep = 1 - Math.abs(phase % 2 - 1);
    cursor = reverse ? 1 - sweep : sweep;
    marker.style.transform = "translateX(" + cursor * 100 + "%)";
    const aligned = Math.abs(cursor - aim) <= radius;
    if (aligned !== game.classList.contains("aligned")) {
      game.classList.toggle("aligned", aligned);
      if (aligned && !document.hidden) tone(740, 0.11, "sine", 0.038, 988);
    }
    frame = requestAnimationFrame(tick);
  }

  function next() {
    if (!live() || round >= 5) return cleanup();
    busy = false;
    game.removeAttribute("data-grade");
    progress();
    cueBox.textContent = sync ? "Cast in the glow. Gold is perfect." : cue;
    readyAt = performance.now();
    if (sync) {
      // Alternate lanes and directions so each target has a clear run-up.
      radius = 0.19 - round * 0.015;
      const lane = [0.5, 0.68, 0.36, 0.72, 0.51][round];
      aim = lane + (Math.random() - 0.5) * 0.105;
      reverse = lane < 0.45 || (lane < 0.6 && (id + round / 4) % 2 === 1);
      const goal = find(".sgGoal");
      goal.style.left = aim * 100 + "%";
      goal.style.width = radius * 200 + "%";
      phase = 0;
      previous = readyAt;
      tick(readyAt);
    } else {
      wave = trainingWave(id);
      cards.forEach((card, i) => {
        const opt = wave.choices[i];
        const pct = opt.value / (["rivals","strikes","wounds"].includes(unit) ? 6 : 100) * 100;
        card.className = "";
        card.innerHTML = `${face(opt.id)}<span>${targetLabel(opt.value,unit)}</span>
          <i style="--fill:${pct}%"></i>`;
      });
    }
  }
  function cast(index) {
    if (!live()) return cleanup();
    if (busy || round >= 5 || document.hidden) return;
    busy = true;
    cancelAnimationFrame(frame);
    const distance = Math.abs(cursor - aim);
    const hit = sync ? distance <= radius : index === wave.target;
    const perfect = hit && (sync ? distance <= radius * 0.36 : performance.now() - readyAt < 2200);
    chain = hit ? chain + 1 : 0;
    const grade = perfect ? "perfect" : hit ? "hit" : "miss";
    grades[round] = grade;
    steps[round++].className = grade;
    game.dataset.grade = grade;
    if (!sync) {
      cards[wave.target].classList.add("correct");
      if (!hit) cards[index].classList.add("wrong");
    }
    progress();
    if (hit) {
      const note = [330,392,494,587,784][chain - 1];
      thump(perfect ? 0.75 : 0.44);
      tone(note, 0.38, "triangle", 0.115);
      tone(note * 1.5, 0.42, "sine", 0.08, note * 1.5, 0.064);
      if (perfect) tone(note * 2, 0.5, "sine", 0.082, note * 2, 0.13);
    } else {
      tone(196, 0.24, "triangle", 0.09, 98);
    }
    const feedback = onCast({hit, perfect, combo: chain});
    const movingLeft = reverse !== (phase % 2 > 1);
    const label = perfect ? "Perfect!" : hit ? "Hit!" : sync
      ? ((cursor < aim) !== movingLeft ? "Early" : "Late")
      : "Aim for " + targetLabel(wave.choices[wave.target].value,unit);
    cueBox.textContent = [label, feedback].filter(Boolean).join(" · ");
    if (motion) cueBox.animate([{scale: 0.89},{scale: 1.06},{scale: 1}], 275);
    if (round === 5 || !live()) cleanup();
    else timer = setTimeout(next, hit ? 600 : 780);
  }
  if (sync) {
    const castButton = find(".sgCast");
    listen(castButton, "pointerdown", e => {
      if (e.isPrimary && e.button === 0) cast();
    });
    listen(castButton, "click", e => {
      if (!e.detail) cast(); // Assistive technology and keyboard activation.
    });
    listen(find(".sgSlow"), "click", e => {
      slow = !slow;
      e.currentTarget.setAttribute("aria-pressed", String(slow));
      castButton.focus({preventScroll:true});
    });
  } else cards.forEach((card, i) => listen(card, "click", () => cast(i)));
  listen(document, "keydown", e => {
    if (!live()) return cleanup();
    if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    if (sync ? e.code !== "Space" : !/^[123]$/.test(e.key)) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (sync && e.target.closest?.("button,summary,a") && e.target !== find(".sgCast")) return;
    e.preventDefault();
    if (!e.repeat) cast(sync ? undefined : +e.key - 1);
  });
  next();
  return cleanup;
}
