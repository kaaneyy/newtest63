// Each training game owns its input and animation until the room changes.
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

// Each wave leaves a clear route. The safe lane changes every wave.
function runnerWave(seconds, previous, random = Math.random) {
  const open = (previous + 1 + Math.floor(random()*2)) % 3;
  const lanes = [previous, 3-previous-open];
  if (seconds < 6 || (seconds < 15 && random() < .4)) lanes.pop();
  return {
    open,
    travel: 2.35 - seconds*.036,
    enemies: lanes.map((lane,index)=>({
      lane,
      hp: seconds < 6 ? 1 : seconds >= 20 && !index ? 3 : 2,
      move: random()<.5 ? "jump" : "slide"
    }))
  };
}
function trainingDuel(root, id, onCast) {
  const stage = root.closest("#trainingRoom").querySelector(".dojoStage");
  const controller = new AbortController();
  const listen = (el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal});
  const motion = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  stage.classList.add("runStage");
  stage.innerHTML = `<div class="runRoad"><i></i></div><div class="runWarning"></div>
    <div class="runRunner">${sprite(id)}</div>
    <div class="runHUD"><strong>0.0 / 30s</strong><b>0 KOs</b><span>✦ 0/3</span></div>
    <div class="runTime"></div>`;
  root.innerHTML = `<div class="runKeys">
    <button data-act="left" aria-label="Move left">←</button>
    <button data-act="jump">↑ Jump</button>
    <button data-act="attack">Start</button>
    <button data-act="slide">↓ Slide</button>
    <button data-act="right" aria-label="Move right">→</button>
    </div><div class="runTip" role="status">Swipe to dodge · Tap to attack your lane</div>`;
  const runner = stage.querySelector(".runRunner"), clock = stage.querySelector("strong"),
    stars = stage.querySelector(".runHUD span"), kills = stage.querySelector(".runHUD b"),
    attack = root.querySelector('[data-act="attack"]'), tip = root.querySelector(".runTip");
  let lane=1, safe=1, time=0, next=0, last, frame, pointer, ready=0, move="", until=0;
  let count=0, shield=false, knocked=0, dodges=0, running=false, paused=false, done=false;
  const warning=stage.querySelector(".runWarning");
  const waves=[];
  function addWave() {
    const wave=runnerWave(time,safe);
    safe=wave.open;
    wave.arrival=time+wave.travel;
    const pool=ids.filter(i=>i!==id);
    for(const foe of wave.enemies) {
      const who=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
      const el=foe.el=document.createElement("div");
      el.className="runFoe "+foe.move;
      el.innerHTML=`${sprite(who)}<strong>${foe.move==="jump"?"↑ JUMP":"↓ SLIDE"}</strong><b>${"◆".repeat(foe.hp)}</b>`;
      stage.append(el);
    }
    wave.star=document.createElement("div");
    wave.star.className="runStar";
    wave.star.textContent="✦";
    stage.append(wave.star);
    waves.push(wave);
    next=time+1.98-time*.034;
  }
  function effect(el,frames,ms) {
    if(motion) el.animate(frames,{duration:ms,easing:"ease-out"});
  }
  function strike() {
    if(time<ready) return;
    const foe=waves.flatMap(w=>w.enemies).find(f=>f.lane===lane && f.hp);
    if(!foe) {tip.textContent="Lane clear · Collect 3 stars for a shield";return}
    ready=time+.26;
    sample(dojoSpells[id][1],.32,1.2,0,0,.35);
    const beam=document.createElement("i");
    beam.className="runBeam";
    const x=20+30*lane, dx=parseFloat(foe.el.style.left)-x, dy=81-parseFloat(foe.el.style.top);
    beam.style.left=x+"%";
    beam.style.height=Math.hypot(dx*stage.clientWidth/100,dy*stage.clientHeight/100)+"px";
    beam.style.rotate=Math.atan2(dx*stage.clientWidth,dy*stage.clientHeight)+"rad";
    stage.append(beam);
    beam.animate([{opacity:1},{opacity:0}],180).onfinish=()=>beam.remove();
    effect(runner,[{transform:"translateY(-12%)"},{transform:"none"}],200);
    foe.hp--;
    foe.el.querySelector("b").textContent="◆".repeat(foe.hp);
    if(!foe.hp) {
      kills.textContent=++knocked+" KOs";
      tip.textContent="Knockout · Lane clear!";
      foe.el.classList.add("defeated");
      chime([523,784]);
    } else {
      effect(foe.el,[{filter:"brightness(3)",transform:"translateY(-10%)"},{filter:"brightness(1)",transform:"none"}],220);
      tip.textContent=foe.hp+" more hit"+(foe.hp===1?"":"s")+" or "+foe.move;
    }
  }
  function act(action) {
    if(done) return;
    if(!running || paused) {
      running=true;
      if (motion) stage.classList.add("sprinting");
      paused=false;
      last=performance.now();
      attack.textContent="Attack";
      tip.textContent="Match the arrow at impact or attack until clear";
      frame=requestAnimationFrame(tick);
      return;
    }
    if(action==="attack") return strike();
    if(action==="left" || action==="right") {
      lane=Math.max(0,Math.min(2,lane+(action==="left"?-1:1)));
      runner.style.left=(20+30*lane)+"%";
      tone(350+lane*70,.07,"sine",.04,600);
    } else {
      move=action;
      until=time+.68;
      runner.classList.toggle("jumping",action==="jump");
      runner.classList.toggle("sliding",action==="slide");
      tone(action==="jump"?380:680,.14,"sine",.04,action==="jump"?760:220);
    }
  }
  function finish(clear) {
    done=true;
    stage.classList.remove("sprinting");
    attack.textContent=clear?"Clear!":"Hit!";
    stage.classList.add(clear?"runWin":"runLoss");
    onCast({seconds:clear?30:time,knocked,dodges});
  }
  function pass(wave) {
    const foe=wave.enemies.find(f=>f.lane===lane && f.hp);
    if(foe && move!==foe.move) {
      if(!shield) return finish(false);
      shield=false;
      runner.classList.remove("protected");
      tip.textContent="Shield broken!";
      tone(420,.2,"triangle",.08,95);
    } else if(foe) {
      dodges++;
      tip.textContent=move==="jump"?"Vaulted over!":"Slid under!";
      tone(460,.13,"sine",.07,1030);
    } else if(lane===wave.open && !shield) {
      tone(720+count*95,.12,"sine",.05,1020);
      if(++count===3) {
        count=0;
        shield=true;
        runner.classList.add("protected");
        tip.textContent="Shield ready · Blocks one hit";
      }
    }
    stars.textContent=shield?"◇ Shield":"✦ "+count+"/3";
    wave.star.remove();
    wave.enemies.forEach(f=>f.el.remove());
    waves.shift();
  }
  function place(el,l,p) {
    el.style.left=(50+(l-1)*(14+p*16))+"%";
    el.style.top=(26+p*55)+"%";
    el.style.scale=.62+p*.38;
    el.style.zIndex=1+Math.floor(p*8);
  }
  function paint() {
    for(const w of waves) {
      const p=Math.max(0,1-(w.arrival-time)/w.travel);
      place(w.star,w.open,p);
      for(const f of w.enemies) {
        place(f.el,f.lane,p);
        f.el.classList.toggle("incoming",p>.65 && f.lane===lane);
      }
    }
    const nextWave=waves[0];
    const incoming=nextWave?.enemies.find(f=>f.hp && f.lane===lane);
    const urgent=incoming && nextWave.arrival-time<=.65;
    const hint=urgent ? (move===incoming.move && until>=nextWave.arrival ? "✓ Safe" :
      incoming.move==="jump" ? "↑ Jump now" : "↓ Slide now") : "";
    if(warning.textContent!==hint) warning.textContent=hint;
    clock.textContent=(Math.floor(time*10)/10).toFixed(1)+" / 30s";
    stage.style.setProperty("--progress",time/30);
    attack.disabled=time<ready && !paused;
  }
  function tick(now) {
    if(paused || done) return;
    time=Math.min(30,time+Math.max(0,now-last)/1000);
    last=now;
    if(time>=until && move) {
      move="";
      runner.classList.remove("jumping","sliding");
    }
    if(time>=next && time+2.35-time*.036<30) addWave();
    while(waves.length && time>=waves[0].arrival && !done) pass(waves[0]);
    paint();
    if(done) return;
    if(time>=30) return finish(true);
    frame=requestAnimationFrame(tick);
  }
  function pause() {
    pointer=null;
    if(!running || paused || done) return;
    stage.classList.remove("sprinting");
    paused=true;
    cancelAnimationFrame(frame);
    attack.disabled=false;
    attack.textContent="Resume";
  }
  for(const b of root.querySelectorAll("[data-act]")) listen(b,"click",()=>act(b.dataset.act));
  listen(stage,"pointerdown",e=>{
    if(!e.isPrimary) return;
    stage.setPointerCapture(e.pointerId);
    pointer=[e.clientX,e.clientY];
  });
  listen(stage,"pointerup",e=>{
    if(!pointer || !e.isPrimary) return;
    const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];
    pointer=null;
    act(Math.max(Math.abs(dx),Math.abs(dy))<18?"attack":Math.abs(dx)>Math.abs(dy)?
      (dx>0?"right":"left"):(dy<0?"jump":"slide"));
  });
  listen(stage,"pointercancel",()=>pointer=null);
  listen(document,"keydown",e=>{
    const action={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"jump",ArrowDown:"slide",Space:"attack"}[e.code];
    if(!action || e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input,textarea,select,summary")) return;
    if(e.code==="Space" && e.target.closest("button") && !root.contains(e.target)) return;
    e.preventDefault();
    if(!e.repeat) act(action);
  });
  listen(document,"visibilitychange",()=>{if(document.hidden)pause()});
  listen(window,"blur",pause);
  addWave();
  paint();
  return ()=>{done=true;controller.abort();cancelAnimationFrame(frame)};
}
