function start() {
  if (match) return;
  quickReady = false;
  delay = 0;
  $("game").classList.remove("home");
  checkEnergy();
  if (s.team.some((i) => !s.energy[i])) {
    panel(
      "Recharge needed",
      "<p>" +
        s.team
          .filter((i) => !s.energy[i])
          .map((i) => heroes[i].name)
          .join(", ") +
        ' out of energy. Full refill in <span class="remain"></span>. Swap in another fighter or buy Moon Nectar.</p><div class="row">' +
        btn("Swap fighters", "team()") +
        btn("Market", "market()", true) +
        "</div>",
    );
    return;
  }
  closePanel();
  s.team.forEach((i) => s.energy[i]--);
  s.refill ||= Date.now() + 18000000;
  let boost = s.boost > 0;
  let fighters = [...s.team, ...s.enemy].map((id, k) => {
    let { hp, atk } = stats(id, k < 3 ? s.lv[id] : s.levels[k - 3], k < 3);
    if (k < 3 && boost) {
      hp = Math.round(hp * 1.1);
      atk *= 1.1;
    }
    const team = k < 3 ? s.team : s.enemy;
    hp = Math.round(hp * traitMultiplier(team, 2));
    atk = Math.round(atk * traitMultiplier(team, 1));
    return {
      id,
      k,
      h: heroes[id],
      side: k >= 3,
      hp,
      max: hp,
      atk,
      level: k < 3 ? s.lv[id] : s.levels[k - 3],
      skill: traitMultiplier(team, 0),
    };
  });
  match = { fighters, war: false, formation: s.auto ? null : s.formation || {} };
  $("game").classList.add("fighting");
  render();
  if (boost) s.boost--;
  save();
  $("mode").textContent = "Fight!";
  chime([220, 330, 440, 660]);
}

function fight(dt) {
  const m = match;
  if (!m || m.paused) return;
  if (m.endDelay !== undefined) {
    m.endDelay -= dt;
    if (m.endDelay <= 0) finish(m.result === "win");
    return;
  }
  m.acc += dt * s.speed;
  while (m.acc >= arenaTick && !m.result) {
    m.acc -= arenaTick;
    arenaStep(m, arenaTick);
    if (!m.result && s.auto) autoOrders(m);
  }
  if (!m.result) updateWand(m, dt);
  if (m.t >= m.nextHUD || m.result) {
    statusHUD(m);
    cardsHUD();
    m.nextHUD = m.t + 0.065;
  }
  if (m.result) {
    m.prompt = 0;
    m.endDelay = 1.15;
    $("spell").hidden = $("caption").hidden = true;
    const end = $("finalCall");
    end.textContent = m.result === "win" ? "Victory" : "Defeat";
    end.hidden = false;
    end.classList.toggle("lost", m.result === "loss");
  }
}
function updateWand(m, dt) {
  if (m.t >= m.offerAt) {
    m.offerAt = Infinity;
    m.spell = pick(["Starfall", "Soul Drain", "Time Rift"]);
    m.prompt = 3.2;
    $("spell").innerHTML =
      icon("wand-sparkles") +
      "<b>" +
      (s.streak >= 3 ? "Empowered · " : "") +
      m.spell +
      "</b><span></span>";
    $("spell").hidden = false;
    chime([523, 784, 1047, 1568]);
  }
  if (!m.prompt) return;
  let old = m.prompt;
  m.prompt = Math.max(0, old - dt);
  if (Math.ceil(m.prompt) < Math.ceil(old)) tone(1050, 0.09);
  $("spell").style.setProperty("--remaining", (100 * m.prompt) / 3.2 + "%");
  $("spell").querySelector("span").textContent = m.prompt.toFixed(1) + "s";
  if (!m.prompt) $("spell").hidden = true;
  else if (s.auto && m.prompt < 2.65) cast();
}
function cast() {
  const m = match;
  if (!m || m.paused || m.result || !m.prompt) return;
  m.casts++;
  m.prompt = 0;
  $("spell").hidden = true;
  arenaWand(m, m.spell, s.streak >= 3);
  playNotice(m, icon("wand-sparkles") + " " + m.spell, "#ffdb89", 1.6, 4);
  chime([440, 880, 1320, 1760]);
  thump(1.35);
  if (s.motion)
    $("wand").animate(
      [{ rotate: "-33deg" }, { rotate: "-65deg", scale: 1.5 }, { rotate: "-33deg" }],
      490,
    );
}
function pauseBattle() {
  if (!match || match.result) return;
  match.paused = true;
  panel(
    "Battle paused",
    '<p><b style="color:#48ecff">● Your coven</b> &nbsp; <b style="color:#ff914d">◆ Rivals</b></p><p>Fighters move and attack independently. Gold bars fill toward signature abilities. Tap a fighter to inspect her or a team name to see its lineup.</p><p>Rush speeds attacks for 4s. Guard shields everyone for 16% HP. Mend restores up to 28% HP to the weakest ally. Focus targets the weakest rival and boosts damage by 20% for 4s. Tap a card or press 1–4. Auto plays tactics and casts your spell.</p><p>Two wins unlock one wand prompt. Three empower it. Tap it or press Space. Starfall hits all rivals, Soul Drain also heals your team and Time Rift freezes enemies.</p><p>After 30s, damage rises and healing drops. At 40s the team with the highest sum of remaining health percentages wins. Ties favor the defending team.</p><div class="row">' +
      btn("Sound " + (s.sound ? "on" : "off"), "sound();pauseBattle()") +
      btn("Forfeit · −12 rating", "finish(false,true)") +
      btn("Resume", "closePanel()", true) +
      "</div>",
  );
}
function finish(win, quit = false) {
  let m = match,
    margin = healthMargin();
  match = null;
  $("live").innerHTML = "";
  delay = 0;
  let party = m.fighters.filter((f) => !f.side).map((f) => f.id);
  if (!quit)
    chemistry(
      party,
      m.fighters.filter((f) => f.side).map((f) => f.id),
    );
  s.streak = win ? s.streak + 1 : 0;
  ageBonds();
  if (!quit)
    ids.forEach((i) => {
      if (s.lv[i]) bond(i, party.includes(i) ? 1 : -2);
    });
  let gold = quit ? 0 : win ? 1500 : 600,
    gems = quit ? 0 : win ? 100 : 45;
  s.gold += gold;
  s.gems += gems;
  s.rating = Math.max(0, s.rating + (win ? 25 : -12));
  if (win) s.wins++;
  else s.loss++;
  if (m.war) return roundOver(win, quit, m, margin);
  $("game").classList.remove("fighting");
  $("mode").textContent = "Ranked Match";
  render();
  chime(win ? [523, 659, 784, 1047, 1318] : [440, 392, 330, 247]);
  if (win) burst(innerWidth / 2, innerHeight / 3, "#ffca49", 20);
  panel(
    win ? "Victory!" : quit ? "Match forfeited" : "Defeat",
    '<div class="stack center"><div style="font-size:52px;color:var(--gold)">' +
      icon(win ? "trophy" : "shield") +
      "</div><h3>Your Coven vs " +
      bots[s.bot] +
      "</h3><strong>" +
      s.streak +
      " win streak · " +
      streakText() +
      "</strong><p>" +
      m.t.toFixed(1) +
      "s · " +
      m.ordersUsed +
      " tactics · " +
      m.casts +
      " wand casts · " +
      (win ? "+25" : "−12") +
      ' rating</p><div class="row item">' +
      coin +
      "+" +
      gold +
      " &nbsp; " +
      gem +
      "+" +
      gems +
      "</div>" +
      matchReport(m) +
      "<p>" +
      advice(true) +
      "</p><small>Energy remaining · " +
      s.team.map((i) => heroes[i].name + " " + s.energy[i] + "/5").join(" · ") +
      '</small><div class="row">' +
      btn("Compare teams", "compare()") +
      btn("Next bot", "scout();closePanel()") +
      btn("Rematch", "start()", true) +
      "</div></div>",
  );
}
