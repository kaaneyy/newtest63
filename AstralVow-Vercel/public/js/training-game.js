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

// Distances use fractions of the playfield so a phone and a desktop
// have the same time to react. A gate's safe opening is fixed at spawn.
function flightGate(t, previous, random = Math.random) {
  const difficulty = Math.min(1,t/30);
  const gap = .62 - .25*difficulty;
  const side = previous >= .5 ? -1 : 1;
  const center = Math.max(gap/2+.02, Math.min(1-gap/2-.02,
    previous + side*(.12+random()*(.15+.12*difficulty))));
  return {x:1.06,center,gap,passed:false,star:true};
}
function trainingDuel(root,id,onCast,run) {
  const stage = root.closest("#trainingRoom").querySelector(".dojoStage");
  stage.classList.add("skyRun");
  stage.innerHTML = `<div class="skyClouds"></div><div class="skyPilot">${sprite(id)}</div>
    <div class="skyClock"><b>0.0 / 30s</b><span>✦ 0/3</span></div><div class="skyTime"></div>`;
  root.innerHTML = `<button class="skyLift" aria-keyshortcuts="Space">${icon("sparkles")} Hold to fly</button>
    <div class="skyHelp">3 stars block one hit · Survive for 30s</div>`;
  const pilot = stage.querySelector(".skyPilot"), clock = stage.querySelector("b"),
    stars = stage.querySelector(".skyClock span"), button = root.querySelector("button");
  const controller = new AbortController();
  const listen = (el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal});
  const gates = [];
  let time = 0, last, frame, y = .5, speed = 0, center = .5, spawn = .25;
  let held = false, running = false, done = false, paused = false, shield = false, count = 0;
  function press(active) {
    if (done) return;
    held = active;
    pilot.classList.toggle("lifting",active);
    if (active && (!running || paused)) {
      running = true;
      paused = false;
      button.textContent = "Hold to rise · Release to dive";
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function finish(clear) {
    done = true;
    pilot.classList.remove("lifting");
    pilot.classList.add(clear ? "skyWon" : "skyLost");
    button.textContent = clear ? "Flight complete!" : "Crystal impact";
    onCast({seconds:clear ? 30 : time, clear});
  }
  function advance(dt) {
    time = Math.min(30,time+dt);
    speed = Math.max(-.94,Math.min(.94,speed+(held?-3.7:3.2)*dt));
    y += speed*dt;
    if (y<.09 || y>.91) speed=0;
    y = Math.max(.09,Math.min(.91,y));
    if (time >= spawn) {
      const g = flightGate(time,center);
      center = g.center;
      g.el = document.createElement("div");
      g.el.className = "skyGate";
      g.el.style.setProperty("--center",g.center*100+"%");
      g.el.style.setProperty("--gap",g.gap*100+"%");
      g.el.innerHTML = "<i></i><b>✦</b><i></i>";
      stage.append(g.el);
      gates.push(g);
      spawn = time+1.93-.87*time/30;
    }
    for (const g of gates) {
      g.x -= dt*(.35+.33*time/30);
      const dx = Math.abs(g.x-.2), dy = Math.abs(y-g.center);
      if (dx<.065 && !g.passed && dy+.05>g.gap/2) {
        if (!shield) return finish(false);
        shield = false;
        g.passed = true;
        g.el.classList.add("shattered");
        pilot.classList.remove("shielded");
        tone(330,.19,"triangle",.08,90);
      }
      if (dx<.07 && dy<.10 && g.star && !shield && !g.passed) {
        g.star = false;
        g.el.querySelector("b").hidden = true;
        tone(690+count*130,.14,"sine",.05,1020);
        if (++count === 3) {
          count = 0;
          shield = true;
          pilot.classList.add("shielded");
          chime([690,890,1120]);
        }
      }
    }
    if (gates[0]?.x < -.1) gates.shift().el.remove();
    if (time>=30) finish(true);
  }
  function tick(now) {
    if (done || paused) return;
    let dt = Math.max(0,(now-last)/1000);
    last=now;
    while (dt>0 && !done) {
      const step = Math.min(dt,1/120);
      advance(step);
      dt -= step;
    }
    pilot.style.top = y*100+"%";
    pilot.style.rotate = speed*13+"deg";
    for (const g of gates) g.el.style.left = g.x*100+"%";
    clock.textContent = (Math.floor(time*10)/10).toFixed(1)+" / 30s";
    stars.textContent = shield ? "◇ Shield" : "✦ "+count+"/3";
    stage.style.setProperty("--elapsed",time/30);
    if (!done) frame = requestAnimationFrame(tick);
  }
  for (const el of [button,stage]) {
    listen(el,"pointerdown",e=>{if(e.isPrimary){el.setPointerCapture(e.pointerId);press(true)}});
    for (const event of ["pointerup","pointercancel","lostpointercapture"])
      listen(el,event,e=>{if(e.isPrimary)press(false)});
    listen(el,"contextmenu",e=>e.preventDefault());
  }
  listen(document,"keydown",e=>{
    if(e.code!=="Space" || e.target.closest("button,summary") && e.target!==button) return;
    e.preventDefault();
    if (!e.repeat) press(true);
  });
  listen(document,"keyup",e=>{if(e.code==="Space")press(false)});
  function pause() {
    if (!running || paused || done) return;
    press(false);
    paused=true;
    cancelAnimationFrame(frame);
    button.textContent="Hold to resume";
  }
  listen(document,"visibilitychange",()=>{if(document.hidden)pause()});
  listen(window,"blur",pause);
  return ()=>{done=true;controller.abort();cancelAnimationFrame(frame)};
}
