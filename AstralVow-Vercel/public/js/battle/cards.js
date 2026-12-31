const orders = fields;
// The draft and live controls share a four-card hand and the same Auto switch.
function deckAuto(style = "") {
  if (!inWar && !inLeague) return "";
  return `<button class="${style}" id="auto" title="Master Pip leads Auto" onclick="auto()" aria-pressed="${s.auto}">Auto <span class="switch ${s.auto ? "on" : ""}"></span></button>`;
}

const warCoin = '<i class="warCoin" aria-hidden="true"></i>';

// Keep the eyes in frame even on the shallowest landscape cards.
function deckFace(id) {
  return face(id, [3, 5, 6, 8].includes(id) ? "highPortrait" : "");
}

function shopHTML() {
  const c = me();
  return c.shop
    .map((offer, j) => {
      const item = offer || war.hand?.[j];
      if (!item) return '<button class="offer handCard" disabled>Sold out</button>';
      const { id, cost } = item;
      const hero = heroes[id],
        trait = traitLabel(id),
        owned = c.tiers[id];
      const tier = offer ? merged(c, item) : owned || item.tier;
      const matching = Math.max(...hero.traits.map((t) => traitCount(c.board, factions.indexOf(t))));
      const pair = !owned && matching > 0 && matching < 3;
      const state = !offer ? "taken" : atRoundCap(c, id) ? "maxed" : cost > c.money ? "short" : "";
      const status = !offer
        ? owned > 1
          ? "Upgraded"
          : "Recruited"
        : atRoundCap(c, id)
          ? "Round cap"
          : owned
            ? "Upgrade"
            : pair
              ? matching === 2
                ? "Trio"
                : "Pair"
              : "";
      const title = `${hero.name} · ${tierNames[tier]} · ${raceTraits(id)} · ${arenaRole(id)} · ${hero.skill} · ${hero.desc}`;
      return `<button class="offer handCard ${state}" style="--tone:${tints[tier]}" title="${title}"
      aria-label="${portraitLabel(id)} · ${trait} · ${arenaRole(id)} · ${status} Level ${tier}${offer ? " · " + cost + " coins" : ""}"
      onclick="buyWar(${j})" ${offer && !atRoundCap(c, id) ? "" : "disabled"}>
      ${deckFace(id)}
      <span class="deckRank">Lv ${offer && owned && !atRoundCap(c, id) ? owned + " → " : ""}${tier}</span>
      <span class="deckCost">${offer ? warCoin + cost : icon("check")}</span>
      <span class="deckLabel"><b>${hero.name}</b>
        <small>${status ? `<em>${status}</em>` : trait}${offer && owned !== 5 ? `<span class="${pair ? "pairTrait" : ""}"> · ${status ? trait : arenaRole(id)}</span>` : ""}</small>
      </span></button>`;
    })
    .join("");
}

function warDeck() {
  const c = me(),
    count = Object.keys(c.tiers).length - c.board.length;
  return `<section class="commandDeck" aria-label="Draft">
    <div class="deckSide deckLeft">
      <strong class="warBalance">${warCoin}${c.money} <span>Lv ${roundCaps[war.round]} cap</span></strong>
      <button onclick="reroll()" aria-label="Reroll for 2 coins">${icon("refresh-cw")}<span>Reroll</span> ${warCoin}2</button>
      <button onclick="reserve()" aria-label="Reserve · ${count}">${icon("users-round")}<span>Reserve</span> ${count}</button>
    </div>
    <div class="draft hand">${shopHTML()}</div>
    <div class="deckSide deckRight">
      <button onclick="scoutWar()" aria-label="Formation advice">${icon("target")}<span>Advice</span></button>
      ${deckAuto()}
      <button id="roundStart" onclick="startWar()">${icon("swords")} Battle</button>
    </div>
  </section>`;
}

function combatDeck() {
  return `<section id="combatDock" class="commandDeck" aria-label="Battle controls">
    <div class="matchTools">
      <div class="deckSide deckLeft">
        <button aria-label="Pause" onclick="pauseBattle()">${icon("pause")}<span>Pause</span></button>
        <button aria-label="Playback speed · ${s.speed}×" id="pace" onclick="pace()">${s.speed}×</button>
        <button aria-label="Battle report" onclick="openReport()">${icon("chart-no-axes-column")}<span>Stats</span></button>
      </div>
      <div class="deckSide deckRight">
        <div id="commentary"></div>
        ${deckAuto()}
      </div>
    </div>
    <div id="commands" class="hand">${battleCards()}</div>
  </section>`;
}

function battleCards() {
  return orders
    .map(
      (o, j) => `<button class="tactic handCard" id="card${j}"
    title="${o.detail} Lasts 5s. Two casts per team, 20s shared cooldown." aria-label="${o.name} · ${o.detail}" aria-keyshortcuts="${j + 1}" style="--tone:${o.color}"
    onpointerdown="if(event.button===0)order(${j})" onclick="if(!event.detail)order(${j})">
    <span class="fieldArt">${Array.from({ length: 15 }, (_, i) => '<i class="' + (insideField({ x: 12 + 19 * (i % 5), y: 13 + 17 * Math.floor(i / 5) }, j) ? "lit" : "") + '"></i>').join("")}</span><kbd>${j + 1}</kbd>
    <span class="deckLabel"><b>${icon(o.icon)}${o.name}</b><small>${o.area} · ${o.text}</small></span>
    <span class="refillShade"></span><strong></strong><span class="recharge"></span></button>`,
    )
    .join("");
}

function order(j, automatic = false) {
  let m = match,
    card = orders[j];
  if (!m || m.paused || m.powScene || m.result || !artReady || !card) return;
  let b = $("card" + j);
  if (!fieldReady(m)) {
    if (!automatic) {
      if (s.motion) b.animate([{ translate: "-2px" }, { translate: "2px" }, { translate: "0" }], 140);
      tone(135, 0.09, "triangle", 0.08, 66);
    }
    return;
  }
  let message = arenaOrder(m, j);
  if (!message) return;
  m.nextAuto = m.tactics[0].readyAt;
  cardSound(j);
  globalThis.crowdReaction?.(m, {type: "order"});
  if (s.motion) {
    b.animate(
      [{ scale: 0.95, filter: "brightness(1.9)" }, { scale: 1.04, translate: "0 -4px" }, { scale: 1 }],
      325,
    );
    let r = b.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top, card.color, 8);
  }
  playNotice(m, icon(card.icon) + (automatic ? " Pip · " : " ") + (message || card.name), card.color, 1.45, 3);
  cardsHUD();
}
function cardsHUD() {
  const m = match;
  const team = m.tactics[0],
    remaining = team.readyAt - m.t;
  const spent = team.uses >= fieldLimit || team.readyAt >= m.limit;
  for (const j of orders.keys()) {
    const b = $("card" + j);
    const active = team.field === j && team.until > m.t;
    b.classList.toggle("activeField", active);
    b.classList.toggle("resting", spent || remaining > 0);
    b.setAttribute("aria-disabled", String(!fieldReady(m)));
    if (spent || remaining > 0) {
      b.style.setProperty(
        "--elapsed",
        spent ? "0%" : (100 * (1 - remaining / fieldCooldown)).toFixed(2) + "%",
      );
      const label = active
        ? "LIVE " + Math.ceil(team.until - m.t)
        : spent
          ? "Used"
          : Math.ceil(remaining) + "s";
      const txt = b.querySelector("strong");
      if (txt.textContent !== label) txt.textContent = label;
    }
  }
}
function autoOrders(m) {
  if (m.t < m.nextAuto || !fieldReady(m)) return;
  const j = chooseTactic(m, false, (m.war ? war : s).rotation?.win === false ? null : autoRank);
  m.nextAuto = m.t + 0.24;
  if (j !== undefined) order(j, true);
}
function pace() {
  s.speed = s.speed === 1 ? 1.5 : s.speed === 1.5 ? 2 : s.speed === 2 ? 0.75 : 1;
  $("pace").setAttribute("aria-label", "Playback speed · " + s.speed + "×");
  $("pace").textContent = s.speed + "×";
  save();
}
