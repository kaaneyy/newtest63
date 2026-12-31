// Simulate a rival's collection once per fight. These rolls never touch the
// player's summon ledger, event levels or damage calculations.
function battleRarity(u, random = Math.random) {
  const floor = baseTier(u.id);
  if (!u.side) return s.variants[u.id] ?? floor;
  let best = floor,
    ultras = 0;
  for (let n = 0; n < Math.max(1, u.level); n++) {
    const roll = random() * 100;
    if (roll < summonTiers[2].rate) {
      best = 2;
      if (++ultras === deadlyCopies) return 3;
    } else if (roll < summonTiers[2].rate + summonTiers[1].rate) best = Math.max(best, 1);
  }
  return best;
}
function battleTier(u) {
  return u.rarity ?? (u.side ? baseTier(u.id) : (s.variants[u.id] ?? baseTier(u.id)));
}
function battleName(u) {
  return rarityName(u.id, battleTier(u));
}
function battleFace(u) {
  return face(u.id, "arenaPortrait rim" + battleTier(u), 0);
}
function launchScene() {
  let m = match;
  if (!m || m.ctx) return;
  $("toast").hidden = true;
  $("field").replaceChildren();
  $("actions").replaceChildren();
  $("war").replaceChildren();
  initArena(m);
  m.nameMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const u of m.fighters) u.rarity = battleRarity(u);
  warmPoses(m.fighters);
  Object.assign(m, {
    acc: 0,
    nextAuto: 1.3,
    casts: 0,
    prompt: 0,
    offerAt: s.streak >= 2 ? 2.8 + Math.random() * 3.3 : Infinity,
    nextHUD: 0,
    soundTimes: {},
    cinematic: true,
    noticeUntil: 0,
    priority: 0,
    paused: false,
    emit: (e) => onArenaEvent(m, e),
  });
  $("live").innerHTML =
    arenaFrame(m) + combatDeck();
  bindArenaStash($("live").querySelector(".arenaFrame"));
  m.pins = m.fighters.map((u) => $("fighterPin" + u.k));
  fields.forEach((field, index) => {
    $("card" + index).querySelector("small").innerHTML = `<span>${field.area}</span>${field.text}`;
  });
  $("playfield").addEventListener("click", inspectBoardAt);
  m.ctx = $("battleArt").getContext("2d");
  sizeScene();
  watchHUD();
  statusHUD(m);
  cardsHUD();
  drawScene();
  const ally = m.fighters.find((u) => !u.side && u.captain);
  const foe = m.fighters.find((u) => u.side && u.captain);
  m.quotes = Math.random() < 0.6 ? truceLines(m.fighters) : null;
  if (!m.quotes && Math.random() < 0.48) {
    const lines = banter(ally.id, foe.id);
    m.quotes = [
      [ally, lines[0]],
      [foe, lines[1]],
    ];
  }
  playNotice(
    m,
    icon(m.war ? "trophy" : "swords") +
      " " +
      (m.war
        ? war.round === 7
          ? "Crown final"
          : war.round === 1
            ? "Opening round"
            : "Crown · Round " + war.round
        : m.league
          ? "League"
          : "Quick Duel"),
    "#ffe1a0",
    1.55,
    2,
  );
}
function watchHUD() {
  const b = $("auto");
  if (!match) return;
  $("live").classList.toggle("watching", autoEnabled());
  if (!b) return;
  b.setAttribute("aria-pressed", autoEnabled());
  b.querySelector("span").classList.toggle("on", autoEnabled());
}
function statusHUD(m) {
  const counts = [];
  for (let side = 0; side < 2; side++) {
    const group = m.fighters.filter((u) => +u.side === side);
    let hp = 0,
      mx = 0;
    counts[side] = 0;
    for (let u of group) {
      mx += u.max;
      hp += Math.max(u.hp, 0);
      const pin = m.pins[u.k];
      const health = Math.max(0, Math.ceil((100 * u.hp) / u.max));
      if (pin.dataset.hp !== String(health)) {
        pin.dataset.hp = health;
        pin.style.setProperty("--hp", health + "%");
        pin.classList.toggle("out", health === 0);
        pin.classList.toggle("critical", health > 0 && health <= 25);
      }
      counts[side] += Number(u.hp > 0);
    }
    $("life" + side).style.width = (100 * hp) / mx + "%";
    const unitLabel = $("units" + side),
      nextHP = Math.ceil(hp) + " HP";
    if (unitLabel.textContent !== nextHP) unitLabel.textContent = nextHP;
  }
  let left = Math.max(0, Math.ceil(m.limit - m.t));
  if (m.prevSecond !== left) {
    m.prevSecond = left;
    $("secondsLeft").textContent = "0:" + String(left).padStart(2, "0");
  }
  $("battleTime").style.width = (100 * left) / m.limit + "%";
  if (m.lastCount !== counts.join("/")) {
    m.lastCount = counts.join("/");
    $("rosterCount").innerHTML = `<i>${counts[0]}</i> ${icon("swords")} <i>${counts[1]}</i>`;
  }
  if (left <= 10 && !m.overtimeShown && !m.result) {
    m.overtimeShown = true;
    $("modeLabel").textContent = "Overtime";
    $("secondsLeft").style.color = "#ffaf6a";
    playNotice(m, icon("flame") + " Overtime", "#ffba72", 1.6, 3);
    chime([349, 392, 523]);
  }
  if (m.t >= m.noticeUntil) {
    $("caption").hidden = true;
    m.priority = 0;
  }
  let line = $("commentary");
  // Combat notices cover the dialogue strip on phones. Count only clear time.
  let speaker;
  if (m.quotes && m.t < 12 && m.quotes.every(([u]) => u.hp > 0)) {
    const dt = m.t - (m.lastQuoteTick ?? 0);
    m.lastQuoteTick = m.t;
    if (m.t >= m.noticeUntil) {
      m.quoteTime = (m.quoteTime || 0) + dt;
      speaker = m.quotes[Math.floor(m.quoteTime / 2.25)];
      if (!speaker) m.quotes = null;
    }
  }
  let message = speaker
    ? `<b>${battleName(speaker[0])}</b> ${speaker[1]}`
    : m.t < m.tactics[0].until
      ? (autoEnabled() ? "Pip · " : "") + fields[m.tactics[0].field].detail
      : m.tactics[0].uses >= fieldLimit || m.tactics[0].readyAt >= m.limit
        ? "No field casts left this fight"
        : m.tactics[0].readyAt > m.t
          ? "Field recharge · " + Math.ceil(m.tactics[0].readyAt - m.t) + "s"
          : (autoEnabled() ? "Pip in command" : "Choose a field") +
            " · " +
            (fieldLimit - m.tactics[0].uses) +
            " left · 20s recharge";
  if (message !== m.lastLine) {
    line.innerHTML = message;
    m.lastLine = message;
  }
}
function playNotice(m, html, color, seconds, priority) {
  if (
    (m.priority > priority && m.t < m.noticeUntil) ||
    (m.priority === priority && m.t < m.noticeUntil - 0.28 && priority < 3)
  )
    return;
  m.priority = priority;
  m.noticeUntil = m.t + seconds;
  const el = $("caption");
  el.hidden = false;
  el.innerHTML = html;
  el.style.setProperty("--highlight", color);
  if (s.motion)
    el.animate(
      [
        { opacity: 0.25, scale: 0.92 },
        { opacity: 1, scale: 1 },
      ],
      { duration: 130 },
    );
}
// The movie and impact run on real time. Neither consumes a combat tick.
function beginCaptainScene(m) {
  const event = m.pendingPower,
    u = event.from;
  const layer = document.createElement("div");
  const motion = s.motion && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  layer.className = "powScene" + (motion ? " animated" : "");
  layer.setAttribute("role", "status");
  layer.style.setProperty("--side", u.side ? "#ff9459" : "#50eaff");
  layer.style.setProperty("--aura", u.h.color);
  layer.innerHTML = `<div class="powBurst"></div><canvas class="powStage" width="720" height="720"></canvas>
    <div class="powTitle"><small>${u.side ? "Rival" : "Ally"} captain · ${battleName(u)}</small>
    <b>POW!</b><strong>${event.name}</strong><q>${u.side ? enemyPowLines[u.id] : actionLines[heroes[u.id].name.toLowerCase()].pow}</q></div>`;
  $("live").append(layer);
  m.powScene = {
    layer,
    ctx: layer.querySelector("canvas").getContext("2d"),
    motion,
    u,
    targets: new Set(),
    elapsed: 0,
    fadeAt: null,
    voiceDone: false,
  };
  layer.style.opacity = 0;
  // Drive the CSS accents with the same real-time clock as the casting poses.
  m.powScene.accents = layer.getAnimations({ subtree: true });
  for (const animation of m.powScene.accents) animation.pause();
  drawCaptainCast(m.powScene);
  arenaAudio(m, event);

}
function advanceCaptainScene(m, dt) {
  const shot = m.powScene;
  shot.elapsed += dt;
  if (m.pendingPower) {
    const fade = 0.5, limit = 10;
    // Use the actual source end, independent of playback speed or network latency.
    if (!shot.voiceStarted && shot.elapsed >= fade) {
      shot.voiceStarted = true;
      playCaptainPower(shot.u).finally(() => { shot.voiceDone = true; });
    }
    if (shot.fadeAt === null && (shot.voiceDone || shot.elapsed >= limit - fade)) {
      shot.fadeAt = Math.min(limit - fade, Math.max(shot.elapsed, 1.4));
      if (!shot.voiceDone) stopVoice();
    }
    const end = shot.fadeAt === null ? Infinity : shot.fadeAt + fade;
    if (shot.elapsed < end) {
      shot.layer.style.opacity = Math.min(1, shot.elapsed / fade, (end - shot.elapsed) / fade);
      if (shot.motion) {
        // Hold the pose while speaking, then complete the strike on fade-out.
        shot.poseTime = Math.min(shot.elapsed, .7) + .7 * Math.max(0, 1 - (end - shot.elapsed) / fade);
        for (const animation of shot.accents) animation.currentTime = shot.poseTime * 1000;
        drawCaptainCast(shot);
      }
      return;
    }
    shot.layer.remove();
    shot.elapsed = 0;
    releasePower(m);
    statusHUD(m);
    return;
  }
  if (shot.elapsed < 0.5) return;
  m.powScene = null;
  checkCaptains(m);
  if (m.pendingPower) beginCaptainScene(m);
}
function onArenaEvent(m, e) {
  if (e.from && (e.type === "pow" || (e.type === "start" && e.special)) && s.motion) {
    m.pins[e.from.k].animate(
      [
        { filter: "brightness(1.85)", scale: 1.16 },
        { filter: "brightness(1)", scale: 1 },
      ],
      430,
    );
  }
  if (e.type === "pow") return;
  if (e.type === "order") {
    arenaAudio(m, e);
    const card = orders[e.j];
    playNotice(m, icon(card.icon) + " Rivals · " + card.name, "#ffa363", 1.2, 2);
    return;
  }
  if (m.powScene && e.from === m.powScene.u && e.to) m.powScene.targets.add(e.to);
  arenaVisual(m, e);
  let { type, from, to, special, name } = e;
  const c = from ? (from.side ? "#ffa363" : "#68edff") : "#ffdf8e";
  const label = from ? battleName(from) : "Master";
  if (type === "ko") {
    playNotice(m, icon("swords") + " " + label + " <span>defeated</span> " + battleName(to), c, 1.5, 4);
  } else if (type === "start" && e.volley) {
    playNotice(m, battleFace(from) + " " + label + " <span>" + name + "</span> ×" + e.volley, c, 1.12, 3);
  } else if (type === "start" && special) {
    playNotice(
      m,
      battleFace(from) +
        " " +
        label +
        " <span>" +
        (name || from.h.skill) +
        "</span>" +
        (to && to !== from ? " → " + battleName(to) : ""),
      c,
      1.34,
      2,
    );
  } else if (type === "heal" && e.amount > 0 && from) {
    playNotice(
      m,
      icon("heart") +
        " " +
        label +
        " <span>heals " +
        battleName(to) +
        "</span> +" +
        Math.round(e.amount),
      "#7bffcb",
      1.18,
      1,
    );
  }
  arenaAudio(m, e);
}
function inspectArena(k) {
  const m = match,
    u = m?.fighters.find((x) => x.k === k);
  if (!u || m.result) return;
  m.paused = true;
  panel(
    battleName(u),
    fighterHeader(
      u.id,
      u.level,
      (u.rarity === 3 ? deadlyTier : summonTiers[u.rarity]).name +
        " · " +
        (u.captain ? "Captain · " : "") +
        arenaRole(u.id),
      `${Math.ceil(u.hp)} / ${u.max} HP`,
      battleFace(u),
    ) +
      fighterSkills(
        u.id,
        u.h.volley ? `<small>${u.h.volley} · ${u.volleys}/2 split strikes</small>` : "",
        u.captain
          ? u.powUsed
            ? "Used"
            : Math.min(u.powGoal, u.damage + u.healing) + "/" + u.powGoal
          : "",
      ) +
      `<small>${Math.round(u.damage || 0)} damage · ${Math.round(u.healing || 0)} healing</small>` +
      attributes(u.id, u.level, !u.side, m.war) +
      btn("Resume", "closePanel()", true),
  );
}
function matchReport(m) {
  const peak = Math.max(1, ...m.fighters.flatMap((u) => [u.damage || 0, u.healing || 0]));
  return `<div class="matchReport">${[false, true]
    .map(
      (side) => `<section>
 <strong>${side ? "Rivals" : teamName()}</strong>
 ${m.fighters
   .filter((u) => u.side === side)
   .sort((a, b) => b.damage + b.healing - (a.damage + a.healing))
   .map(
     (u) => `
 <div class="reportRow" style="--accent:${side ? "#ff914d" : "#48ecff"}">${m === match ? battleFace(u) : face(u.id)}<div><b>${battleName(u)}</b><small>${u.powUsed ? "POW · " + powers[u.id][0] : arenaRole(u.id)}</small>
 <i style="width:${(100 * (u.damage || 0)) / peak}%"></i><i style="width:${(100 * (u.healing || 0)) / peak}%"></i></div>
 <div>${Math.round(u.damage || 0)} ${icon("sword")}<small>${Math.round(u.healing || 0)} ${icon("heart")}</small></div></div>`,
   )
   .join("")}</section>`,
    )
    .join("")}</div>`;
}
function openReport() {
  if (!match || match.result) return;
  match.paused = true;
  panel("Battle report", matchReport(match) + btn("Resume", "closePanel()", true));
}
