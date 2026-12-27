// Orders are instant team interventions. A short shared lock separates casts,
// while each card recharges independently in simulation time.
const orders = [
  { name: "Rush", text: "Team haste", icon: "zap", color: "#ffbe63", art: 1 },
  { name: "Guard", text: "Shield all", icon: "shield", color: "#69cfff", art: 5 },
  { name: "Mend", text: "Heal lowest", icon: "heart", color: "#59f1bf", art: 2 },
  { name: "Focus", text: "Hunt weakest", icon: "target", color: "#d1abff", art: 4 },
];

function battleCards() {
  return orders
    .map(
      (
        o,
        j,
      ) => `<button class="tactic" id="card${j}" aria-label="${o.name} · ${o.text}" style="--tone:${o.color}" onpointerdown="if(event.button===0)order(${j})" onclick="if(!event.detail)order(${j})">
    ${face(o.art)}<span class="tacticLabel"><b>${o.name}</b><small>${o.text}</small></span>
    <i>${icon(o.icon)}</i><span class="refillShade"></span><strong></strong><span class="recharge"></span></button>`,
    )
    .join("");
}
function order(j, automatic = false) {
  let m = match,
    card = orders[j];
  if (!m || m.paused || m.result || !artReady || !card) return;
  let b = $("card" + j);
  if (m.readyAt[j] > m.t || m.lockUntil > m.t) {
    if (!automatic) {
      if (s.motion) b.animate([{ translate: "-2px" }, { translate: "2px" }, { translate: "0" }], 140);
      tone(135, 0.09, "triangle", 0.08, 66);
    }
    return;
  }
  if (j === 2 && !m.fighters.some((u) => !u.side && u.hp > 0 && u.hp < u.max)) {
    if (!automatic) playNotice(m, icon("heart") + " Allies at full health", card.color, 1, 2);
    return;
  }

  m.lockUntil = m.t + 0.75;
  m.nextAuto = m.t + 2.35;
  let message = arenaOrder(m, j);
  m.ordersUsed++;
  cardSound(j);
  if (s.motion) {
    b.animate(
      [{ scale: 0.95, filter: "brightness(1.9)" }, { scale: 1.04, translate: "0 -4px" }, { scale: 1 }],
      325,
    );
    let r = b.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, card.color, 8);
  }
  playNotice(m, icon(card.icon) + " " + (message || card.name), card.color, 1.45, 3);
  cardsHUD();
}
function cardsHUD() {
  const m = match;
  for (let j of orders.keys()) {
    let b = $("card" + j),
      left = m.readyAt[j] - m.t,
      rest = Math.max(left, m.lockUntil - m.t, 0);
    b.classList.toggle("resting", left > 0);
    b.classList.toggle("locked", left <= 0 && rest > 0);
    b.setAttribute("aria-disabled", String(rest > 0));
    if (left > 0) {
      b.style.setProperty("--elapsed", (100 * (1 - left / orderCooldown[j])).toFixed(2) + "%");
      let label = left < 1 ? left.toFixed(1) : Math.ceil(left).toString();
      let txt = b.querySelector("strong");
      if (txt.textContent !== label) txt.textContent = label;
    }
  }
}
function autoOrders(m) {
  if (m.t < m.nextAuto || m.t < m.lockUntil) return;
  const j = chooseTactic(m, false);
  m.nextAuto = m.t + 0.24;
  if (j !== undefined) order(j, true);
}
function pace() {
  s.speed = s.speed === 1 ? 1.5 : s.speed === 1.5 ? 2 : s.speed === 2 ? 0.75 : 1;
  $("pace").textContent = s.speed + "×";
  save();
}
