// Device-local QA tools. The gesture is a shortcut, not an authorization boundary.
(() => {
  let sequence = [];
  function hit(key) {
    const t = performance.now();
    sequence = sequence.filter(item => item.key === key && t - item.time < 5000);
    const record = key === "*" ? undefined : structuredClone(s.whispers?.["0-1"]);
    sequence.push({key, time: t, record});
    if (sequence.length < 5) return false;
    const first = sequence[0];
    sequence = [];
    if (first.record) {
      s.whispers["0-1"] = first.record;
      save();
    }
    openTools();
    return true;
  }

  document.addEventListener("keydown", e => {
    if (e.repeat || e.key === "Shift") return;
    if (e.key !== "*" || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
        e.target.isContentEditable || e.target.closest?.("input,textarea,select")) {
      sequence = [];
      return;
    }
    hit("*");
  });
  document.addEventListener("click", e => {
    const pair = e.target.closest?.("button[data-replay]")?.dataset.replay;
    if (modal !== "whisperScene" || (pair !== "0-1" && pair !== "1-0")) {
      sequence = [];
      return;
    }
    if (hit(pair)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener("blur", () => { sequence = []; });

  function openTools() {
    if (modal === "admin") return;
    if (match) match.paused = true;
    const busy = match || inWar;
    panel("Admin tools", `<div id="qa">
      <div class="qaSummary"></div>
      <div class="qaNotice" role="status">Changes save on this device. Previews are temporary.</div>
      <section><h3>Resources</h3>
        <div class="qaRow"><label>Amount<input id="qaAmount" type="number" inputmode="numeric" min="1" max="999999999" step="1" value="1000"></label>
        <button data-do="gold">+ Gold</button><button data-do="gems">+ Crystals</button></div>
        <div class="qaRow"><button data-do="shards">+ Runes</button><button data-do="nectar">+ Nectar</button>
        <button data-do="energy">Refill energy</button></div>
      </section>
      <section><h3>Coven</h3>
        <fieldset ${busy ? "disabled" : ""}>
          <button data-do="all">Unlock all ${ids.length} heroes</button>
          <div class="qaRow"><button data-do="relics">+1 of each relic</button>
          <button data-do="lessons">Finish active lessons</button></div>
          <button data-do="daily">Restore free summon</button>
        </fieldset>
        ${busy ? "<small>Roster and progression tools unlock after the match or tournament.</small>" : ""}
      </section>
      <section><h3>Card studio</h3>
        <div class="qaStudio"><div id="qaCard" class="${s.motion ? "foilMotion" : ""}"></div><div>
        <label>Preview hero<select id="qaHero">${heroes.map(h=>`<option value="${h.id}">${h.name}</option>`).join("")}</select></label>
        <label>Finish · natural drop rate<select id="qaFinish">${finishes.map((f,i)=>`<option value="${i}">${i ? f.name+" · "+f.weight/100+"%" : "Original"}</option>`).join("")}</select></label>
        <button data-do="voice">Play summon voice</button></div></div>
        <small>Replaces the cosmetic finish on every hero, including future recruits. Combat stats stay the same.</small>
        <button data-do="finish">Apply finish to all heroes</button>
        <button data-do="undo" hidden>Undo last finish change</button>
      </section>
      <section><h3>Drop simulator</h3><small>Sample 10,000 pack and finish rolls. No rewards or costs.</small>
        <button data-do="simulate">Run simulation</button><div id="qaResults" aria-live="polite"></div>
      </section></div>`, "admin");
    const root = $("qa");
    let previous;
    function summary() {
      root.querySelector(".qaSummary").innerHTML =
        [[s.gold,"Gold"],[s.gems,"Crystals"],[s.shards,"Runes"],[s.nectar,"Nectar"]]
          .map(([n,label])=>`<div><small>${label}</small><b>${fmt(n)}</b></div>`).join("");
    }
    function preview() {
      const id = +$("qaHero").value;
      $("qaCard").innerHTML = cardFront({id, tier: s.variants[id] ?? baseTier(id),
        awakened: s.variants[id] === 3, finish: +$("qaFinish").value, result:"Preview"});
    }
    summary();
    preview();
    root.onchange = e => {
      preview();
      if (e.target.id === "qaFinish") uiCue("finish", +e.target.value);
    };
    root.onclick = e => {
      const button = e.target.closest("button[data-do]");
      if (!button || modal !== "admin" || button.matches(":disabled")) return;
      const key = button.dataset.do;
      const tell = text => root.querySelector(".qaNotice").textContent = text;
      let message;
      switch (key) {
        case "gold": case "gems": case "shards": case "nectar": {
          const n = $("qaAmount").valueAsNumber;
          if (!$("qaAmount").checkValidity() || !Number.isSafeInteger(n) || !Number.isSafeInteger(s[key]+n))
            return tell("Enter a whole amount from 1 to 999,999,999.");
          s[key] += n;
          message = button.textContent + " · " + fmt(n);
          break;
        }
        case "energy":
          s.mainEnergy = 40;
          s.mainClock = now();
          for (const id of ids) {
            s.energy[id] = staminaCap(id);
            s.recovery[id] = 0;
          }
          message = "Energy and fighter stamina restored.";
          break;
        case "all":
          ids.forEach(unlockFighter);
          message = "All heroes recruited. Existing levels preserved.";
          break;
        case "finish": {
          const rank = +$("qaFinish").value;
          if (!finishes[rank]) return;
          previous = {...s.finishes};
          s.finishes = Object.fromEntries(ids.map(id => [id,rank]));
          root.querySelector('[data-do="undo"]').hidden = false;
          message = (finishes[rank].name || "Original") + " applied to all heroes.";
          break;
        }
        case "undo":
          if (!previous) return;
          s.finishes = previous;
          previous = null;
          button.hidden = true;
          message = "Previous finishes restored.";
          break;
        case "relics": {
          const bag = relicInventory().bag;
          relics.forEach((_,i)=>bag[i] = relicOwned(i) + 1);
          message = "Added one of each relic to the stash.";
          break;
        }
        case "lessons": {
          const time = now();
          if (!s.ground.lessons.length) return tell("No active lessons.");
          for (const job of s.ground.lessons) job.end = time;
          message = settleLessons(time).join(" · ");
          break;
        }
        case "daily":
          s.lastFreeDay = summonDay() - 1;
          message = "Free summon ready.";
          break;
        case "voice":
          return playVoice(+$("qaHero").value, "summon");
        case "simulate": {
          const rates = packTypes.map(p=>p.rate);
          const packs = packTypes.map(()=>0), foil = finishes.map(()=>0);
          for (let i=0;i<10000;i++) {
            packs[weightedTier(rates)]++;
            foil[rollFinish()]++;
          }
          $("qaResults").innerHTML = [...packTypes,...finishes].map((item,i)=>
            `<div>${item.name || "Original"}<b>${fmt([...packs,...foil][i])}</b></div>`).join("");
          return;
        }
        default: return;
      }
      if (match || inWar) save();
      else render();
      summary();
      preview();
      tell(message);
    };
  }
})();
