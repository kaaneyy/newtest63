const orders = [
  ["Rush", "Double hit", "swords", "#ffcf78"],
  ["Guard", "Team shield", "shield", "#68cbff"],
  ["Mend", "Heal + ward", "heart", "#66ecc6"],
  ["Focus", "Weakest · Crit", "target", "#e1a1ff"],
];
function draftCards(fighting = false) {
  let list = fighting ? match.hand : me().shop;
  return list
    .map((slot, j) => {
      let o = slot || war.hand?.[j] || { id: me().leader, tier: 1, cost: 0 };
      let i = o.id,
        h = heroes[i],
        t = o.tier,
        own = inWar ? me().tiers[i] : 0;
      let [title, desc, ic, color] = orders[j];
      let cap = fighting ? icon(ic) + " " + h.name : tierNames[t] + " · " + traits[i];
      let tag = fighting
        ? ""
        : '<span class="price">' + (slot ? "◆ " + o.cost : icon("check")) + "</span>";
      let label = fighting
        ? desc
        : !slot
          ? "Recruited"
          : !s.lv[i]
            ? "New recruit"
            : own
              ? own === 5
                ? "Max tier"
                : "→ " + tierNames[merged(me(), o)]
              : h.skill;
      return (
        '<button class="offer ' +
        (!slot ? "owned" : "") +
        '" ' +
        (fighting
          ? 'id="card' +
            j +
            '" onpointerdown="order(' +
            j +
            ')" onclick="if(!event.detail)order(' +
            j +
            ')"'
          : 'onclick="buyWar(' + j + ')"') +
        ' style="--tone:' +
        (fighting ? color : tints[t]) +
        '">' +
        tag +
        avatar(i, t) +
        '<span class="details"><small>' +
        cap +
        "</small><b>" +
        (fighting ? title : h.name) +
        "</b><small>" +
        label +
        "</small></span>" +
        (fighting ? '<span class="cool" hidden></span>' : "") +
        "</button>"
      );
    })
    .join("");
}
function playCard(j, parry = false) {
  let el = $("card" + j),
    m = match;
  cardSound(j, parry);
  if (!s.motion) return;
  let r = el.getBoundingClientRect();
  el.animate(
    [
      { scale: 0.92, filter: "brightness(1.7)" },
      { scale: 1.04, translate: "0 -10px", offset: 0.32 },
      { scale: 1, translate: "0 0" },
    ],
    300,
  );
  burst(r.x + r.width * 0.5, r.top, orders[j][3], 9);
  m.flare = { j, start: m.t, x: r.x + r.width / 2 };
}
function order(j) {
  let m = match;
  if (!m || m.paused || m.sim || m.done) return;
  if (m.cool[j] > 0) {
    $("card" + j).animate([{ translate: "-3px" }, { translate: "3px" }, { translate: "0" }], 135);
    tone(134, 0.075, "triangle", 0.08, 68);
    return;
  }
  if (j === 1 && parryReady(m)) {
    let a = m.action;
    a.parried = true;
    a.targets.forEach((u) => {
      u.shield += Math.round(a.f.atk * 1.4);
      u.sigil = { j: 1, start: m.t };
    });
    m.cool[1] = 5;
    if (m.queued === 1) m.queued = null;
    cardsHUD();
    guardHint(m);
    playCard(1, true);
    cue("Perfect parry", "#91edff");
    $("call").textContent = "Counterattack!";
    return;
  }
  if (m.queued === j) return;
  m.queued = j;
  cardsHUD();
  playCard(j);
}
function cardsHUD() {
  let m = match;
  m.cool.forEach((v, j) => {
    let b = $("card" + j),
      cd = b.querySelector(".cool");
    b.classList.toggle("ready", m.queued === j);
    cd.hidden = !v;
    cd.style.setProperty("--rest", 100 - 20 * v + "%");
    cd.innerHTML = v
      ? "<strong>" + v + "</strong>" + (v === 1 ? "turn" : "turns") + "<em>" + orders[j][0] + "</em>"
      : "";
  });
  $("chain").innerHTML = [0, 1, 2]
    .map((j) => '<i class="' + (m.combo > 0 && j < ((m.combo - 1) % 3) + 1 ? "lit" : "") + '"></i>')
    .join("");
  $("call").textContent =
    m.queued !== null
      ? orders[m.queued][0] + " queued"
      : m.combo % 3 === 2
        ? "Next order bursts!"
        : m.combo
          ? "Chain ×" + m.combo
          : s.auto
            ? "Auto battle"
            : "Tap a card";
}
function installOrder(a) {
  let j = a.command,
    m = match,
    f = a.f,
    allies = alive(false);
  if (j === null) return;
  let target = j === 1 || j === 2 ? weakest(allies) : j === 3 ? a.targets[0] : f;
  target.sigil = { j, start: m.t };
  if (s.auto && !m.flare) playCard(j);
  let b = $("card" + j),
    r = b.getBoundingClientRect();
  m.sparks.push({ type: "trail", start: m.t, j, target, x: r.left + r.width * 0.5 });
  cue(
    a.chain
      ? "Chain burst"
      : j === 0
        ? "Double strike"
        : j === 1
          ? "Aegis"
          : j === 2
            ? "Renewal"
            : "Deadeye",
    orders[j][3],
  );
  if (j === 1) {
    for (let u of allies) {
      u.sigil = { j, start: m.t };
      u.shield += Math.round(f.atk * (u === target ? 1.25 : 0.38));
    }
    sample("glass", 0.77, 0.8);
  } else if (j === 2) {
    let value = Math.round(f.atk * 1.15),
      extra = Math.max(0, value - target.max + target.hp);
    hit(target, -value, "#6fefbf");
    if (extra) {
      target.shield += extra;
      popDamage(target, "+" + extra + " shield", "#94ffde");
    }
  } else if (j === 3) sample("draw", 0.52, 1.9);
}
function pace() {
  s.speed = s.speed === 1 ? 1.5 : s.speed === 1.5 ? 2 : 1;
  $("pace").textContent = s.speed + "×";
  save();
}
function consumeOrder(m) {
  if (s.auto && m.queued === null) {
    let a = weakest(alive(false));
    m.queued = (a.hp < a.max * 0.6 ? [2, 3, 1, 0] : [0, 3, 1, 2]).find((j) => !m.cool[j]) ?? null;
  }
  let j = m.queued;
  if (j === null) {
    m.combo = 0;
    cardsHUD();
    return null;
  }
  m.cool[j] = 5;
  m.combo++;
  m.queued = null;
  cardsHUD();
  $("chain").animate(
    [
      { scale: 1.6, filter: "brightness(1.45)" },
      { scale: 1, filter: "brightness(1)" },
    ],
    215,
  );
  if (m.combo % 3 === 0) chime([660, 880, 1100]);
  return j;
}
function parryReady(m) {
  let a = m.action;
  if (!a || !a.f.side || a.skip || a.support || a.hit || a.parried || m.cool[1] || m.paused)
    return false;
  let q = (m.t - a.start) / a.duration;
  return q >= 0.045 && q < 0.56;
}
function guardHint(m) {
  let on = parryReady(m);
  if (m.parryOn === on) return;
  m.parryOn = on;
  $("card1").classList.toggle("parry", on);
  $("card1").querySelector("b").textContent = on ? "Parry!" : "Guard";
}
