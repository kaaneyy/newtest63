function connect(f, d, crit, color) {
  let m = match,
    a = m.action,
    [x, y] = f.screen || origin(f);
  let frac = Math.abs(d) / f.max,
    heavy = d > 0 && (crit || a?.heavy || frac >= 0.29 || !f.hp);
  let power = d <= 0 ? 0.6 : heavy ? (frac > 0.44 || !f.hp ? 2.12 : 1.65) : 0.73;
  let msg = d < 0 ? "+" + -d : d === 0 ? "Block" : (heavy ? "✦ " : "") + d;
  popDamage(f, msg, d < 0 ? "#7affcf" : d === 0 ? "#9aeaff" : heavy ? "#ffe36d" : "#fffcf6");
  let v = m.floaters.at(-1);
  v.power = power;
  v.x = x;
  v.y = Math.max(74, y - (f.screenSize || f.sz) * 0.23);
  f.reaction = m.t;
  f.heal = d <= 0;
  f.force = power;
  if (f.hp <= 0) f.ko = m.t;
  if (d > 0) {
    let who = a ? (a.parried ? a.targets[0] : a.f) : { side: false };
    color = uniform(who);
    if (s.motion) m.light = { t: m.t, x: x / m.w, y: y / m.h, strength: power * 0.62, side: +who.side };
    if (!f.hp) watchHUD();
    if (a ? !a.playedImpact : m.wandSound !== m.t) {
      hitSound(a, power, f.side ? 0.32 : -0.32);
      if (a) a.playedImpact = true;
      else m.wandSound = m.t;
    }
    if (heavy && a && !a.parried) {
      if (s.auto && !f.hp && !alive(f.side).length && s.motion) {
        m.stop = 0.155;
        m.kick = 0.245;
      }
      if (!f.hp) cue(alive(f.side).length ? "Knockout" : "Finisher", "#ffda79");
      else if (a.command === 3) cue("Critical hit", "#e8c3ff");
    }
    if (s.motion) {
      m.stop = Math.max(m.stop || 0, heavy ? (power > 2 ? 0.085 : 0.059) : 0.014);
      m.kick = Math.max(m.kick, heavy ? 0.21 : 0.038);
      m.sparks.push({ type: "impact", x, y, power, start: m.t, color, dir: f.dir });
      let r = m.ctx.canvas.getBoundingClientRect();
      burst(r.left + x, r.top + y, color, heavy ? 12 : 3);
    }
  } else if (d === 0) {
    if ((a || m).blockedAt !== m.t) {
      (a || m).blockedAt = m.t;
      sample("steel", 0.62, 0.82);
      tone(630, 0.28, "triangle", 0.059, 600);
    }
  } else if ((a || m).healedAt !== m.t) {
    sample("bloom", 0.44, 1.32);
    (a || m).healedAt = m.t;
  }
  statusHUD();
}
function attack(f) {
  let m = match,
    foes = alive(!f.side),
    allies = alive(f.side),
    skip = f.frozen;
  let command = null;
  if (!m.sim) {
    m.cool = m.cool.map((v) => Math.max(0, v - 1));
    if (!skip && !f.side) command = consumeOrder(m);
    else cardsHUD();
  }
  let chain = command !== null && m.combo % 3 === 0;
  let target =
    (Math.random() < 0.56 && foes.find((t) => (m.war ? t.lead : t.k % 3 === 1))) || pick(foes);
  let special = !skip && (++f.turn % 3 === 0 || chain);
  let support = special && [2, 5, 7].includes(f.id) && command !== 0 && command !== 3;
  let targets = skip
    ? []
    : support
      ? f.id === 2
        ? [weakest(allies)]
        : allies
      : special && [0, 6].includes(f.id) && command !== 3
        ? foes
        : [command === 3 || (special && f.id === 8) ? weakest(foes) : target];
  let melee = !support && [1, 3, 5, 8].includes(f.id);
  let heavy =
    !skip && !support && (special || command === 0 || command === 3 || targets[0]?.hp <= 1.1 * f.atk);
  let a = (m.action = {
    f,
    targets,
    special,
    support,
    skip,
    start: m.t,
    hit: false,
    melee,
    command,
    heavy,
    chain,
    highlight: special || heavy || m.count === 0,
    duration: skip ? 0.3 : heavy ? 0.98 : special ? 0.84 : 0.64,
  });
  m.count++;
  f.frozen = false;
  if (m.sim) return;
  installOrder(a);
  let label = skip
    ? "Frozen"
    : command === 0
      ? "Rush"
      : command === 3
        ? "Focus"
        : special
          ? f.h.skill
          : [
              "Starbolt",
              "Slash",
              "Wildlight",
              "Reap",
              "Ice lance",
              "Bash",
              "Sun spear",
              "Serenade",
              "Fang",
            ][f.id];
  actionTitle(a, label);
  watchHUD();
  director(a);
  if (!skip && !support && (m.count === 1 || m.count % 5 === 0)) {
    let x = targets[0],
      lines = banter(f.id, x.id);
    m.chatUntil = m.t + a.duration + 0.31;
    m.replyTime = m.t + a.duration * 0.59;
    m.reply = x.h.name + " · " + lines[1];
    $("talkline").textContent = f.h.name + " · " + lines[0];
  }
  if (skip) {
    f.screen = origin(f);
    popDamage(f, "Frozen", "#bcfcff");
    return;
  }
  if (special && command === null) cue(f.h.skill, uniform(f));
}
function impact(a) {
  a.hit = true;
  let f = a.f,
    bonus = a.special ? f.skill || 1 : 1;
  if (a.parried) {
    let counter = a.targets[0];
    actionTitle({ f: counter, targets: [f] }, "Counter");
    hit(f, counter.atk * 0.85, "#64edff", true);
    return;
  }
  for (let t of a.targets) {
    if (a.support) {
      if (f.id === 5) {
        t.shield += Math.round(f.atk * 1.25 * bonus);
        if (!match.sim) popDamage(t, "Guard", "#ffe09b");
      } else hit(t, -f.atk * bonus * (f.id === 2 ? 2.6 : 1.38), "#72ffbb");
      continue;
    }
    let crit = a.command === 3 || Math.random() < (f.tier >= 4 ? 0.32 : 0.14);
    let d =
      f.atk *
      1.24 *
      bonus *
      (0.92 + Math.random() * 0.16) *
      (crit ? 1.55 : 1) *
      (a.special ? [1.35, 2.7, 1.38, 2, 1.55, 1.4, 1.45, 1.4, 2.7][f.id] : 1);
    let double = a.command === 0 || (a.special && f.id === 3);
    if (a.command === 0) d *= 1.52;
    if (double) (a.follow ??= []).push({ target: t, d: d * 0.6 });
    hit(t, d * (double ? 0.4 : 1), a.command === 3 ? "#ebafff" : f.h.color, crit || a.special);
    if (f.tier === 5) hit(f, -d * 0.2, f.h.color);
    if (a.special && f.id === 3) hit(f, -d * 0.45, f.h.color);
    if (a.special && f.id === 4) t.frozen = true;
  }
  if (a.follow) followTargets(a);
  if (match.sim) secondHit(a);
}
function secondHit(a) {
  if (!a.follow || a.second) return;
  a.second = true;
  a.playedImpact = false;
  let hits = followTargets(a);
  if (!match.sim && hits.length) sample(a.melee ? "steel" : "shock", 0.65, 1.37);
  for (let { target, d } of hits) hit(target, d, "#ff8543", true);
}
function followTargets(a) {
  if (a.follow.length === 1 && !a.follow[0].target.hp) {
    let foes = alive(!a.f.side);
    if (foes.length) {
      let u = weakest(foes);
      a.follow[0].target = u;
      if (!match.sim) {
        a.targets = [u];
        actionTitle(a, "Follow-up");
      }
    }
  }
  return a.follow.filter((x) => x.target.hp);
}

function fight(dt) {
  let m = match;
  if (m.intro > 0) {
    m.intro -= dt;
    return;
  }
  if (m.stop > 0) {
    m.stop -= dt;
    return;
  }
  m.t += dt * (m.prompt ? 1 : s.speed) * (m.kick > 0.12 ? 0.7 : 1);
  m.kick = Math.max(0, m.kick - dt);
  if (m.reply && m.t > m.replyTime) {
    $("talkline").textContent = m.reply;
    m.reply = null;
  }
  if (m.done) {
    if (m.t >= m.done) finish(m.won);
    return;
  }
  if (m.prompt) {
    let left = m.prompt - m.t;
    if (left <= 0) {
      clearSpell("Spell missed");
      tone(350, 0.28, "triangle", 0.1, 135);
    } else {
      $("seconds").textContent = left.toFixed(1) + "s";
      $("clock").style.width = (left / 3.2) * 100 + "%";
      if (m.tick > Math.ceil(left)) {
        m.tick--;
        tone(720, 0.12, "triangle", 0.06);
      }
      if (s.auto && left < 2.76) cast();
    }
    return;
  }
  if (m.action) {
    let a = m.action,
      p = (m.t - a.start) / a.duration;
    if (s.auto && a.heavy && p >= 0.25 && p < 0.56 && parryReady(m) && !a.tried && m.queued === null) {
      a.tried = true;
      if (weakest(alive(false)).hp < weakest(alive(false)).max * 0.55) order(1);
    }
    if (!a.swung && !a.skip && p > 0.22) {
      a.swung = true;
      windSound(a);
    }
    if (!a.hit && !a.skip && p >= a.impactAt) {
      choreograph(m, a, a.impactAt);
      impact(a);
    }
    if (a.follow && p >= 0.74 && !a.second) {
      choreograph(m, a, 0.74);
      secondHit(a);
    }
    if (p < 1) return;
    m.action = null;
  }
  if (m.t < m.wait) return;
  if (!alive(false).length || !alive(true).length || m.count >= 72) {
    m.won = healthMargin() > 0;
    m.done = m.t + (s.auto ? 1.15 : 0.65);
    $("caption").textContent = m.won ? "Victory!" : "Defeat";
    return;
  }
  if (m.count === m.offerAt) {
    m.offerAt = -1;
    m.fighters.forEach((u) => {
      u.screen = origin(u);
      u.screenSize = u.sz;
    });
    offer();
    return;
  }
  attack(nextFighter(m));
}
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
    return { id, k, h: heroes[id], side: k >= 3, hp, max: hp, atk, frozen: false, turn: 0, shield: 0 };
  });
  match = {
    fighters,
    t: 0,
    wait: 0.45,
    prompt: 0,
    count: 0,
    cursor: 0,
    action: null,
    offerAt: s.streak >= 2 ? pick([4, 5, 6, 7, 8, 9]) : -1,
    casts: 0,
    paused: false,
  };
  $("turn").textContent = "Prepare for battle";
  $("game").classList.add("fighting");
  render();
  if (boost) s.boost--;
  save();
  $("mode").textContent = "Fight!";
  chime([220, 330, 440, 660]);
}
function alive(side) {
  return match.fighters.filter((f) => f.side === side && f.hp > 0);
}
function weakest(a) {
  return a.slice().sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
}
function hit(f, d, c, crit = false) {
  if (f.hp <= 0) return;
  if (d < 0 && f.hp === f.max) return;
  let heal = d < 0;
  d = Math.round(d);
  if (!heal) {
    let absorb = Math.min(f.shield, d);
    f.shield -= absorb;
    d -= absorb;
  } else d = Math.max(f.hp - f.max, d);
  f.hp = Math.max(0, f.hp - d);
  if (match.sim) return;
  connect(f, d, crit, c);
}
function offer() {
  $("caption").textContent = s.streak >= 3 ? "Empowered · Cast now!" : "Your turn · Cast now!";
  match.prompt = match.t + 3.2;
  match.spell = pick(["Starfall", "Soul Drain", "Time Rift"]);
  $("signal").hidden = true;
  $("spell").hidden = false;
  $("spell").innerHTML =
    icon("wand-sparkles") +
    match.spell +
    ' <span id="seconds">3.2s</span><i id="clock" style="width:100%"></i>';
  chime([880, 1320, 1760]);
  match.tick = 4;
}
function clearSpell(msg) {
  match.prompt = 0;
  match.wait = match.t + 0.28;
  $("caption").textContent = msg;
  $("spell").hidden = true;
  $("signal").hidden = false;
  $("call").textContent = msg;
}
function cast() {
  if (!match || match.paused || !match.prompt) return;
  let type = match.spell;
  match.casts++;
  sample("slam", 1, 0.8);
  for (let f of alive(true)) {
    match.wandAt = match.t;
    hit(
      f,
      f.max *
        (s.streak >= 3 ? 1.35 : 1) *
        (type === "Starfall" ? 0.3 : type === "Soul Drain" ? 0.16 : 0.21),
      "#ffd255",
      true,
    );
    if (type === "Time Rift") f.frozen = true;
  }
  if (type === "Soul Drain")
    alive(false).forEach((f) => hit(f, -f.max * (s.streak >= 3 ? 0.32 : 0.24), "#8dffa2"));
  chime([523, 784, 1047, 1568]);
  tone(195, 0.7, "sawtooth", 0.085, 33);
  $("wand").animate(
    [{ rotate: "-33deg" }, { rotate: "-60deg", filter: "brightness(4)" }, { rotate: "-33deg" }],
    460,
  );
  $("world").animate([{ filter: "brightness(1.45)" }, { filter: "brightness(1)" }], 480);
  clearSpell(type + " cast!");
  match.wait = match.t + 0.8;
}
function pauseBattle() {
  if (!match) return;
  match.paused = true;
  panel(
    "Battle paused",
    '<p><b style="color:#48ecff">● Your coven</b> &nbsp; <b style="color:#ff914d">◆ Rivals</b></p><p>Auto directs the camera, selects orders, counters heavy blows and casts spells. You can still tap a card to take control.</p><p>Tap one card per ally turn. Rush strikes twice. Guard shields your team. Mend turns excess healing into a barrier. Focus critically hits the weakest enemy. Tap Guard when it lights up to parry and counter. Chain three orders to trigger a skill. Cards refresh in five turns.</p><p>Starfall deals 30% damage to all rivals. Soul Drain hurts rivals and heals your team. Time Rift deals damage and skips the next turn of each rival. A two-win streak grants one prompt. Three or more wins empower it.</p><div class="row">' +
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
      m.count +
      " turns · " +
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
      "</div><p>" +
      advice() +
      "</p><small>Energy remaining · " +
      s.team.map((i) => heroes[i].name + " " + s.energy[i] + "/5").join(" · ") +
      '</small><div class="row">' +
      btn("Coven", "team()") +
      btn("Next bot", "scout();compare()") +
      btn("Rematch", "start()", true) +
      "</div></div>",
  );
}
