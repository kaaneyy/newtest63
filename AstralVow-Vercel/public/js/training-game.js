// Each five-cast game owns its input and animation until the room changes.
function trainingGame(root, id, mode, onCast, resume = {}) {
  if (mode === "duel") return trainingDuel(root, id, onCast, resume);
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

// Slide between lanes, evade the red shot and strike the moving crystal.
// The clock starts on first movement, so reading the controls is safe.
function trainingDuel(root, id, onCast, run) {
  const stage = root.closest("#trainingRoom").querySelector(".dojoStage");
  stage.classList.add("dueling");
  const controller = new AbortController();
  const listen = (el, event, fn) => el.addEventListener(event, fn, {signal:controller.signal});
  const [style,,glyph] = dojoSpells[id];
  const verb = {rush:"Dash",bolt:"Fire",ward:"Shield",mend:"Heal"}[style];
  const lanes = ["High","Mid","Low"];
  stage.insertAdjacentHTML("beforeend", '<div class="duelGuide"></div><div class="duelThreat"><i>!</i></div>');
  const threat = stage.querySelector(".duelThreat");
  root.innerHTML = `<div class="duelPad">
    <div class="duelScore"><b></b><span></span><b></b></div>
    <div class="duelKeys">${lanes.map((l,i)=>`<button aria-keyshortcuts="${i+1}">${l}</button>`).join("")}
    <button class="duelFire" aria-keyshortcuts="Space">${glyph} ${verb}</button></div>
    <div role="status"></div></div>`;
  const buttons = [...root.querySelectorAll("button")], label = root.querySelector('[role="status"]');
  const score = root.querySelector(".duelScore");
  let lane = run.lane ?? 1, goal, danger, chain = run.combo, elapsed = 0, last, frame, cooldown;
  let live = false, locked = false, dodged = false, shifted = false;
  const y = i => (i+.5)*100/3+"%";
  function paint() {
    stage.style.setProperty("--playerY", y(lane));
    stage.style.setProperty("--goalY", y(goal));
    buttons.slice(0,3).forEach((b,i)=>b.setAttribute("aria-pressed",i===lane));
    score.firstElementChild.textContent = run.hits + "/5 hits";
    score.lastElementChild.textContent = "×" + chain;
    score.children[1].textContent = "◆".repeat(run.reps)+"◇".repeat(5-run.reps);
  }
  function ready() {
    locked = dodged = shifted = false;
    elapsed = 0;
    goal = (lane + 1 + Math.floor(Math.random()*2))%3;
    danger = lane;
    threat.style.top = y(danger);
    threat.style.setProperty("--shot","100%");
    threat.hidden = !live;
    label.textContent = live ? "Dodge red. Strike in the crystal’s lane." : "Move to the crystal’s lane, then tap "+verb+".";
    paint();
    if (live) startClock();
  }
  function startClock() {
    live = true;
    threat.hidden = false;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function resolve(hit, blocked = false) {
    locked = true;
    cancelAnimationFrame(frame);
    threat.hidden = true;
    chain = hit ? chain + 1 : 0;
    const perfect = hit && dodged;
    const reward = onCast({hit, perfect, combo:chain});
    paint();
    label.textContent = [(blocked ? "Struck! Move out of red." : perfect ? "Perfect dodge & cast!" : hit ? "Direct hit!" : "Miss! Match the crystal."),reward].filter(Boolean).join(" · ");
    if (!hit) tone(160,.2,"triangle",.07,52);
    else if (perfect) chime([660,880]);
    if (run.reps < 5) cooldown = setTimeout(ready,650);
  }
  function tick(now) {
    if (!document.hidden) elapsed += Math.min(60, now-last);
    last = now;
    const travel = 1550 - run.reps*145;
    const progress = (elapsed-550)/travel;
    threat.style.setProperty("--shot", (94-70*Math.max(0,progress))+"%");
    if (progress >= 1 && !dodged) {
      if (lane === danger) return resolve(false,true);
      dodged = true;
      threat.hidden = true;
      label.textContent = "Dodged! Cast now for a perfect hit.";
      tone(560,.08,"sine",.04,820);
    }
    if (dodged && elapsed > travel+1480) {
      danger = lane;
      goal = (goal+1+Math.floor(Math.random()*2))%3;
      threat.style.top = y(danger);
      threat.hidden = false;
      elapsed = 0;
      shifted = dodged = false;
      paint();
      label.textContent = "Dodge the next shot!";
    } else if (!shifted && run.reps >= 2 && progress > .27) {
      shifted = true;
      goal = goal === danger ? (danger+1)%3 : 3-danger-goal;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }
  function move(i) {
    if (locked) return;
    if (!live) startClock();
    if (lane !== i) tone(290+i*90,.08,"sine",.04,520);
    run.lane = lane = i;
    paint();
  }
  function fire() {
    if (locked) return;
    if (!live) startClock();
    resolve(lane === goal);
  }
  buttons.forEach((button,i)=>listen(button,"click",i===3?fire:()=>move(i)));
  function slide(e) {
    const rect = stage.getBoundingClientRect();
    move(Math.max(0, Math.min(2, Math.floor(3*(e.clientY-rect.top)/rect.height))));
  }
  listen(stage,"pointerdown",e=>{stage.setPointerCapture(e.pointerId); slide(e)});
  listen(stage,"pointermove",e=>{if(stage.hasPointerCapture(e.pointerId)) slide(e)});
  listen(document,"keydown",e=>{
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || !root.isConnected) return;
    if (e.code==="Space" && (!e.target.closest("button,summary") || root.contains(e.target))) fire();
    else if (/^[123]$/.test(e.key)) move(+e.key-1);
    else if (e.key==="ArrowUp") move(Math.max(0,lane-1));
    else if (e.key==="ArrowDown") move(Math.min(2,lane+1));
    else return;
    e.preventDefault();
  });
  ready();
  return ()=>{controller.abort();cancelAnimationFrame(frame);clearTimeout(cooldown)};
}
