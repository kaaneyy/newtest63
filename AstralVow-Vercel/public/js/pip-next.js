// The result owns its countdown. Leaving it, hiding the tab or inspecting
// rewards cancels the next energy spend.
function nextVictory(league) {
  const sheet = $("panel");
  const stop = document.createElement("button");
  stop.className = "btn gold";
  const stack = sheet.querySelector(".stack");
  stack.children[0].after(stop);
  let seconds = 5;
  const label = () => stop.textContent = "Next match in " + seconds + "s · Stop";
  label();
  const cancel = () => {
    clearInterval(timer);
    sheet.removeEventListener("click", cancel, true);
    document.removeEventListener("visibilitychange", cancel);
    stop.remove();
  };
  const timer = setInterval(() => {
    if (!stop.isConnected || modal !== "battle-result" || document.hidden || match) return cancel();
    if (--seconds) return label();
    cancel();
    // Handle any team petition before leaving the results screen.
    const proceed = () => {
      if (league) {
        enterLeague();
        if (!s.auto && inLeague && $("shade").hidden) start();
      } else {
        scout();
        start();
      }
    };
    if (!audienceDue(proceed)) proceed();
  }, 1000);
  sheet.addEventListener("click", cancel, true);
  document.addEventListener("visibilitychange", cancel);
}

function pipStop(title, note, label, action) {
  if ($("pipStop")) return;
  const d = document.createElement("dialog");
  d.id = "pipStop";
  d.className = s.motion ? "moving" : "";
  d.setAttribute("aria-labelledby","pipTitle");
  d.setAttribute("aria-describedby","pipNote");
  d.innerHTML = `<section><div class="pipWalk">${pipPortrait}</div>
    <small>MASTER PIP</small><h2 id="pipTitle"></h2><p id="pipNote"></p>
    <button class="btn gold" autofocus></button><button class="btn">Disregard</button></section>`;
  d.querySelector("h2").textContent = title;
  d.querySelector("p").textContent = note;
  const [fix, skip] = d.querySelectorAll("button");
  fix.textContent = label;
  d.oncancel = e => e.preventDefault();
  skip.onclick = () => { d.close(); d.remove(); };
  fix.onclick = () => { skip.onclick(); action(); };
  document.body.append(d);
  d.showModal();
}
function pipBattle(win, league, blocked) {
  if (win && !blocked) return nextVictory(league);
  const title = blocked ? "Promotion blocked" : "Match lost";
  const id = blocked ? blocked.missing[0] : [...s.team].sort((a,b)=>s.lv[a]-s.lv[b])[0];
  const name = heroes[id].name;
  if (blocked && s.lv[id] >= blocked.gate.level) {
    const cost = (s.league.rank[id]+1)*3;
    const can = s.league.marks >= cost;
    return pipStop(title, name+" needs mastery "+blocked.gate.mastery+".",
      can ? "Upgrade · "+cost+" marks" : "View mastery",
      () => can ? trainAbility(id) : showMastery(id));
  }
  const note = blocked ? name+" needs Lv "+blocked.gate.level+" to advance." : "Strengthen "+name+" before the next fight.";
  if (canTrain(id) && s.gold >= tuition(id)) {
    const price = tuition(id);
    return pipStop(title, note, "Train "+name+" · "+fmt(price)+" gold", () => {
      if (tuition(id) === price) enroll(id);
      training(id);
    });
  }
  if (blocked) return pipStop(title, note, "View training", () => training(id));
  pipStop(title, "Try a different lineup or formation.", "Adjust team", () => team());
}
function pipCupLimit(ended = false) {
  pipStop(ended ? "Cup finished" : "Daily limit reached",
    "No more tournaments today. Entries reset at 00:00 UTC.", "Play League", () => {
      if (inWar) leaveWar();
      leagueHub();
    });
}
function pipRound() {
  if (war.complete) {
    if (!crownRemaining()) return pipCupLimit(true);
    return pipStop("Cup finished", "Place "+(war.finalRank+1)+" of 8 · "+fmt(war.prize)+" gold", "Choose next captain", () => {
      war = null;
      warSave();
      warHome();
    });
  }
  pipStop("Round lost", "Let me field your strongest available team.", "Optimize lineup", () => {
    fieldBest(me());
    warSave();
    paintWar();
  });
}

// One report for the entire round, even if several reserves leave together.
function pipDeparture(ids) {
  const notice = document.createElement("div");
  notice.className = "pipDeparture";
  notice.setAttribute("role","status");
  notice.innerHTML = pipPortrait + "<span></span>";
  notice.lastElementChild.textContent = ids.map(id => heroes[id].name).join(", ") +
    " left, although I tried to keep them, Your Majesty.";
  const prompt = $("pipStop")?.querySelector("section");
  const result = modal === "battle-result" && $("panel").querySelector(".stack");
  if (prompt) prompt.querySelector("p").after(notice);
  else if (result) result.firstElementChild.after(notice);
  else {
    notice.classList.add("floating");
    document.body.append(notice);
    setTimeout(() => notice.remove(), 4800);
  }
}
