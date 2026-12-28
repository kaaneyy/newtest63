function start() {
  if (match) return;
  if (!inLeague && !s.league.qualified) return leagueHub();
  quickReady = false;
  delay = 0;
  $("game").classList.remove("home");
  checkEnergy();
  if (inLeague && s.auto) planTrio();
  else syncRivalLevels();
  if (s.team.some((i) => !s.energy[i])) return energySwap();
  closePanel();
  s.team.forEach((i) => s.energy[i]--);
  s.refill ||= Date.now() + 18000000;
  let boost = s.boost > 0;
  const count = s.team.length,
    rivals = s.enemy.slice(0, count);
  let fighters = [...s.team, ...rivals].map((id, k) => {
    let { hp, atk } = stats(id, k < count ? s.lv[id] : s.levels[k - count], k < count);
    if (k >= count) {
      const scale = rivalScale[s.difficulty];
      hp = Math.round(hp * scale);
      atk *= scale;
    }
    if (k < count && boost) {
      hp = Math.round(hp * 1.1);
      atk *= 1.1;
    }
    const team = k < count ? s.team : rivals;
    hp = Math.round(hp * traitMultiplier(team, 2));
    atk = Math.round(atk * traitMultiplier(team, 1));
    return {
      id,
      k,
      h: heroes[id],
      side: k >= count,
      hp,
      max: hp,
      atk,
      level: k < count ? s.lv[id] : s.levels[k - count],
      skill: traitMultiplier(team, 0),
    };
  });
  match = {
    fighters,
    war: false,
    league: inLeague,
    difficulty: s.difficulty,
    auto: autoEnabled(),
    formation: autoEnabled() ? null : s.formation || {},
  };
  $("game").classList.add("fighting");
  render();
  if (boost) s.boost--;
  save();
  $("mode").textContent = "Fight!";
  uiCue("engage");
}

function fight(dt) {
  const m = match;
  if (!m || m.paused) return;
  if (m.powScene) return advanceCaptainScene(m, dt);
  if (m.endDelay !== undefined) {
    m.endDelay -= dt;
    if (m.endDelay <= 0) finish(m.result === "win");
    return;
  }
  m.auto = autoEnabled();
  m.acc += dt * s.speed;
  while (m.acc >= arenaTick && !m.result) {
    m.acc -= arenaTick;
    arenaStep(m, arenaTick);
    if (m.pendingPower) return beginCaptainScene(m);
    if (!m.result && autoEnabled()) autoOrders(m);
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
  else if (autoEnabled() && m.prompt < 2.65) cast();
}
function cast() {
  const m = match;
  if (!m || m.paused || m.powScene || m.result || !m.prompt) return;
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
function maybeForfeit() {
  return match.war
    ? "Forfeit · −24 rating"
    : match.league
      ? "Forfeit · No marks"
      : "Forfeit · −12 rating";
}
function pauseBattle() {
  if (!match || match.result) return;
  match.paused = true;
  panel(
    "Battle paused",
    '<p><b style="color:#48ecff">● ' +
      teamName() +
      '</b> &nbsp; <b style="color:#ff914d">◆ Rivals</b></p><p>Fighters move and attack independently. Gold bars fill toward signature abilities. Tap a fighter to inspect her or a team name to see its lineup.</p><p>Only captains charge violet meters from damage and healing. POW! fires automatically once per team. Your team has two field casts with a shared 20-second cooldown. Fields cover a region for five seconds and affect only your fighters inside it. ' +
      fields.map((o) => o.name + " · " + o.detail).join(" ") +
      " Tap a card or press 1–4. " +
      (match.war || match.league
        ? "Auto plays tactics and casts your spell."
        : "Quick Duel uses manual field and wand controls.") +
      '</p><p>Two wins unlock one wand prompt. Three empower it. Tap it or press Space. Starfall hits all rivals, Soul Drain also heals your team and Time Rift freezes enemies.</p><p>After 30s, damage rises and healing drops. At 40s the team with the highest sum of remaining health percentages wins. Ties favor the defending team.</p><div class="row">' +
      btn("Sound " + (s.sound ? "on" : "off"), "sound();pauseBattle()") +
      btn(maybeForfeit(), "finish(false,true)") +
      btn("Resume", "closePanel()", true) +
      "</div>",
  );
}
function finish(win, quit = false) {
  const leader = match.fighters.find((u) => !u.side && u.captain)?.id;
  settleBattle(win, quit);
  if (!quit) playVoice(leader, win ? "captain-win" : "captain-loss");
}
function settleBattle(win, quit) {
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
  if (!quit) recordParticipation(party);
  let gold = quit ? 0 : m.war ? (win ? 2300 : 180) : m.league ? (win ? 950 : 450) : win ? 1500 : 600;
  let gems = quit ? 0 : m.war ? (win ? 140 : 10) : m.league ? (win ? 55 : 25) : win ? 100 : 45;
  s.gold += gold;
  s.gems += gems;
  if (!m.league) rateMatch(m.war ? bots.indexOf(opponent().name) : s.bot, m.war, win);
  if (win) s.wins++;
  else s.loss++;
  if (!m.war) uiCue(quit ? "leave" : win ? "victory" : "defeat");
  if (m.league) return leagueResult(win, quit, m, gold, gems);
  if (!quit) prepareEncounter();
  if (m.war) return roundOver(win, quit, m, margin, gold, gems);
  $("game").classList.remove("fighting");
  $("mode").textContent = "Ranked Match";
  render();
  if (win) burst(innerWidth / 2, innerHeight / 3, "#ffca49", 20);
  panel(
    win ? "Victory!" : quit ? "Match forfeited" : "Defeat",
    '<div class="stack center"><div style="font-size:52px;color:var(--gold)">' +
      icon(win ? "trophy" : "shield") +
      "</div><h3>" +
      teamName() +
      " vs " +
      bots[s.bot] +
      "</h3><strong>" +
      s.streak +
      " win streak · " +
      streakText() +
      "</strong><p>" +
      m.t.toFixed(1) +
      "s · " +
      m.tactics[0].uses +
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
      encounterLink() +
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
