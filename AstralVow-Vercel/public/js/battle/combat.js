function duelFighters(enemy, levels, boost) {
  const count = s.team.length,
    rivals = enemy.slice(0, count);
  return [...s.team, ...rivals].map((id, k) => {
    let { hp, atk } = stats(id, k < count ? s.lv[id] : levels[k - count], k < count);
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
    atk = Math.round(atk * teamAttack(team));
    return {
      id,
      k,
      h: heroes[id],
      side: k >= count,
      hp,
      max: hp,
      atk,
      level: k < count ? s.lv[id] : levels[k - count],
      skill: traitMultiplier(team, 0),
    };
  });
}

function start() {
  if (!inLeague && globalThis.audienceDue?.(start)) return;
  if (match) return;
  if (!inLeague && !s.league.qualified) return leagueHub();
  quickReady = false;
  delay = 0;
  $("game").classList.remove("home");
  checkEnergy();
  if (!s.mainEnergy) return energyHub();
  if (inLeague && s.auto && leaguePlanKey !== leagueRosterKey()) planTrio();
  else syncRivalLevels();
  if (inLeague && s.team.some((i) => !s.energy[i])) return energySwap();
  closePanel();
  if (!payForBattle(s.team)) return;
  let boost = s.boost > 0;
  const fighters = duelFighters(s.enemy, s.levels, boost);
  match = {
    fighters,
    war: false,
    league: inLeague,
    difficulty: s.difficulty,
    auto: autoEnabled(),
    formation: autoEnabled() ? autoFormation(s.team) : s.formation || {},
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
    if (m.league || m.war) {
      m.relicRoll = m.war && war.round === 7 ? null : rollArenaRelic(m,false);
      if (m.relicRoll != null) showArenaDrop(m.relicRoll);
    }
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
  globalThis.crowdReaction?.(m, {type: "wand"});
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
  if (match.chapter) return "Leave chapter";
  if (match.war) return "Forfeit · −24 rating";
  if (!match.league) return "Forfeit · −12 rating";
  const loss = Math.min(s.league.lp, leagueStanding().tier.loss);
  return loss ? "Forfeit · −" + loss + " LP" : "Forfeit · No marks";
}
function pauseBattle() {
  if (!match || match.result) return;
  match.paused = true;
  panel(
    "Battle paused",
    '<p><b style="color:#48ecff">● ' +
      teamName() +
      '</b> &nbsp; <b style="color:#ff914d">◆ Rivals</b></p>' +
      `<details class="fighterDetails"><summary>Battle guide</summary>
      <p>Tap to inspect · Gold charges skills · Violet triggers captain POW! once.</p>
      <p><b>Fields</b> · Tap or press 1–4 · 2 casts · 5s effect · 20s cooldown</p>
      ${fields.map((o) => `<p><b>${o.name}</b> · ${o.detail}</p>`).join("")}
      <p><b>Wand</b> · 2 wins in a row unlock it · 3 boost it. Tap or press Space.</p>
      <p>30s · Damage ↑ Healing ↓<br>40s · Highest team HP % wins. Defenders win ties.</p></details>
      <div class="pauseActions">` +
      btn("Sound " + (s.sound ? "on" : "off"), "sound();pauseBattle()") +
      btn("Forfeit…", "confirmForfeit()") +
      btn("Resume", "closePanel()", true) +
      "</div>",
    "pause", pauseBattle,
  );
}
function confirmForfeit() {
  if (!match?.paused) return;
  panel(
    "Forfeit battle?",
    `<p>${match.chapter ? "Return to the story without completing this battle." : "Counts as a loss · No battle rewards"}</p>
    <div class="pauseActions">${btn("Resume battle", "closePanel()", true)}${btn(maybeForfeit(), "finish(false,true)")}</div>`,
    "forfeit",
  );
}
function finish(win, quit = false) {
  const leader = match.fighters.find((u) => !u.side && u.captain)?.id;
  const finished = match;
  settleBattle(win, quit);
  if (finished.departed?.length) globalThis.pipDeparture?.(finished.departed);
  if (!quit) playVoice(leader, win ? "captain-win" : "captain-loss");
}
function settleBattle(win, quit) {
  let m = match,
    margin = healthMargin();
  match = null;
  $("live").innerHTML = "";
  delay = 0;
  if (m.chapter) return settleChapter(m, quit);
  let party = m.fighters.filter((f) => !f.side).map((f) => f.id);
  if (!quit)
    chemistry(
      party,
      m.fighters.filter((f) => f.side).map((f) => f.id),
    );
  if (m.league || m.war) {
    const owner = m.war ? war : s;
    const captain = m.fighters.find(f => !f.side && f.captain)?.id ?? party[0];
    owner.rotation = { captain, party, win, turn: (owner.rotation?.turn || 0) + 1 };
    delete owner.autoPlacement;
  }
  s.streak = win ? s.streak + 1 : 0;
  ageBonds();
  if (!quit) m.departed = recordParticipation(party);
  if (!quit) globalThis.recordDaily?.("battle", m);
  const { gold, gems } = fightReward(m, win, quit);
  if (!m.war && !quit) {
    const foes = m.fighters.filter(u => u.side);
    (s.scouting ??= {})[s.bot] = {
      team: foes.map(u => u.id), levels: foes.map(u => u.level),
      captain: foes.find(u => u.captain)?.id ?? foes[0]?.id,
      slots: Object.fromEntries(foes.map(u => [u.id,u.slot])),
      source: m.league ? "Last League match" : "Last Quick Duel",
    };
  }
  awardBattleSeals(m, quit);
  m.drop = globalThis.relicDrop?.(m, win, quit) ?? null;
  s.gold += gold;
  s.gems += gems;
  if (!m.league) rateMatch(m.war ? bots.indexOf(opponent().name) : s.bot, m.war, win);
  if (win) s.wins++;
  else s.loss++;
  if (!quit) globalThis.battleHonors?.(m, win);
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
      "</h3>" +
      (s.streak ? `<strong>${s.streak} in a row · ${streakText()}</strong>` : "") +
      `<p>${m.t.toFixed(1)}s · ${win ? "+25" : "−12"} rating</p>` +
      (quit ? "" : `<div class="row item">${coin}+${gold} &nbsp; ${gem}+${gems}</div>`) +
      chestLink(m.seals) +
      encounterLink() +
      '<div class="row">' +
      btn("Compare teams", "compare()") +
      btn("Next rival", "scout();closePanel()") +
      btn("Rematch", "start()", true) +
      "</div></div>", "battle-result",
  );
  if (!quit) globalThis.pipBattle?.(win, false);
}
