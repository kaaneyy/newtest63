function isCarouselRound(round) {
  return round === 4 || round === 7;
}

// Every club gets a separate draw with one free recruit or one level.
function carouselOffers(c) {
  const pool = shuffle(draftPool(c));
  // Prefer usable fighters, but a resting recruit can still join the reserve.
  if (c === me()) pool.sort((a, b) => Number(canField(b)) - Number(canField(a)));
  const first = pool.find((id) => c.board.includes(id) && (c !== me() || canField(id)));
  if (first !== undefined) pool.unshift(...pool.splice(pool.indexOf(first), 1));
  return pool.slice(0, 5).map((id) => ({ id, tier: merged(c, { id }) }));
}

function carouselBest(c, choices) {
  const ranked = [];
  let selected = 0,
    best = -Infinity;
  choices.forEach((o, i) => {
    if (c === me() && !canField(o.id)) return;
    const { score } = bestBoard(c, o);
    ranked.push({ i, score });
    if (score > best) {
      best = score;
      selected = i;
    }
  });
  const rank = c === me() && s.auto && autoRank(ranked.length);
  if (rank) return ranked.sort((a, b) => b.score - a.score)[rank].i;
  return selected;
}

function prepareCarousel() {
  if (!isCarouselRound(war.round) || war.carouselRound === war.round) return;
  war.carouselRound = war.round;
  for (const c of war.clubs) {
    const choices = carouselOffers(c);
    if (!choices.length) continue;
    const selected = carouselBest(c, choices);
    if (c === me()) war.carousel = { choices, selected };
    else {
      recruitCard(c, choices[selected]);
      c.board = bestBoard(c).list;
    }
  }
  delay = 0;
}

function claimCarousel() {
  if (!inWar || match || !war?.carousel) return;
  const { choices, selected } = war.carousel;
  const card = choices[selected],
    id = card.id;
  const fresh = !s.lv[id] && !me().tiers[id],
    upgrade = !!me().tiers[id];
  const prior = me().tiers[id],
    before = me().board.slice(),
    stats = prior ? unitStats(me(), id) : null;
  recruitCard(me(), card);
  // The shop was rolled before this pick. Reprice a duplicate or replace it
  // when the free upgrade has already reached this round’s ceiling.
  const slot = me().shop?.findIndex((o) => o?.id === id) ?? -1;
  if (slot >= 0 && war.hand) {
    const replacement = atRoundCap(me(), id)
      ? shopDraw(
          me(),
          draftPool(me()).filter((i) => !me().shop.some((o) => o?.id === i)),
          1,
        )[0]
      : id;
    war.hand[slot] = me().shop[slot] = replacement == null ? null : draftCard(me(), replacement);
  }
  if (s.auto) fieldBest(me());
  const event = s.auto ? draftRecord(id, prior, 0, before, stats) : null;
  if (event) (war.draftLog ??= []).push(event);
  war.picks ??= {};
  war.picks[war.round] = { id, tier: me().tiers[id] };
  delete war.carousel;
  delay = 0;
  warSave();
  paintWar();
  if (event) return highlightDraft(event);
  chime([523, 784, 988, 1319]);
  const status = fresh
    ? "Tournament recruit"
    : upgrade
      ? "Upgraded"
      : me().board.includes(id)
        ? "Deployed"
        : "On reserve";
  toast(heroes[id].name + " · " + tierNames[me().tiers[id]] + " · " + status);
}

function tickCarousel(dt) {
  if (!s.auto || !war?.carousel) return;
  delay += dt;
  if (delay >= 4) return claimCarousel();
  const timer = $("orbit-time"),
    label = " · " + Math.ceil(4 - delay) + "s";
  if (timer && timer.textContent !== label) timer.textContent = label;
}

function showCarouselChoice() {
  const { choices, selected } = war.carousel;
  const o = choices[selected],
    id = o.id,
    h = heroes[id],
    tier = merged(me(), o);
  const old = me().tiers[id];
  const action = old ? "Upgrade" : "Recruit";
  const note = !canField(id)
    ? "Resting · Reserve only"
    : old
      ? "Lv " + old + " → " + tier
      : !s.lv[id]
        ? "Tournament only"
        : me().board.length < capacity(me())
          ? "Joins lineup"
          : "Joins reserve";
  $("orbit-info").innerHTML = `<b>${h.name} <span>${traitLabel(id)} · ${arenaRole(id)}</span></b>
    <p><strong>${h.skill}</strong> · ${h.desc}</p>
    <small>${note} · ${tierNames[tier]} · ${passives[tier]}</small>`;
  $("orbit-claim").innerHTML = `${icon("gift")}${action} ${h.name}`;
  $("orbit-stage")
    .querySelectorAll(".orbit-card")
    .forEach((btn, i) => {
      btn.setAttribute("aria-pressed", i === selected);
    });
}

function rotateCarousel(step) {
  const draw = war.carousel,
    n = draw.choices.length;
  // Keep a continuous angle across the last/first boundary.
  const stage = $("orbit-stage");
  stage.dataset.turn = Number(stage.dataset.turn) + step;
  stage.style.setProperty("--turn", stage.dataset.turn);
  draw.selected = (draw.selected + step + n) % n;
  delay = 0;
  showCarouselChoice();
  warSave();
}

function paintCarousel() {
  const { choices, selected } = war.carousel,
    n = choices.length;
  const cards = choices
    .map((o, i) => {
      const t = merged(me(), o);
      return `<button class="orbit-card" style="--pos-index:${i};--tier:${tints[t]}"
      aria-label="${heroes[o.id].name}, ${raceTraits(o.id)}, level ${t}">
      ${face(o.id)}<b>${heroes[o.id].name}</b><small>${me().tiers[o.id] ? "↑ " : ""}Lv ${t}</small>
    </button>`;
    })
    .join("");
  $("war").innerHTML =
    `<section class="orbit ${s.motion ? "" : "orbit-still"}" aria-labelledby="orbit-title">
    <div class="orbit-bar">
      <button onclick="gameBack()" aria-label="Go back">←</button>
      <b><span>Crown · </span>Round ${war.round}</b>
      <button id="auto" onclick="auto()" aria-pressed="${s.auto}">Auto <span class="switch ${s.auto ? "on" : ""}"></span><span id="orbit-time"></span></button>
    </div>
    <div class="orbit-intro"><h2 id="orbit-title">Free pick</h2></div>
    <div id="orbit-stage" role="group" aria-label="Choose a card" data-turn="${selected}" style="--turn:${selected};--count:${n}">
      <div class="orbit-dial" aria-hidden="true"><i></i></div>
      <div class="orbit-jewel" aria-hidden="true">✦</div>
      ${cards}
    </div>
    <div class="orbit-foot">
      <button class="orbit-prev" aria-label="Previous card" onclick="rotateCarousel(-1)">${icon("chevron-right")}</button>
      <div id="orbit-info" aria-live="polite" aria-atomic="true"></div>
      <button class="orbit-next" aria-label="Next card" onclick="rotateCarousel(1)">${icon("chevron-right")}</button>
      <button id="orbit-claim" onclick="claimCarousel()"></button>
    </div>
  </section>`;
  const stage = $("orbit-stage");
  const buttons = stage.querySelectorAll(".orbit-card");
  buttons.forEach((btn, i) => {
    btn.onclick = () => {
      let step = i - war.carousel.selected;
      if (Math.abs(step) > n / 2) step -= Math.sign(step) * n;
      rotateCarousel(step);
    };
  });
  stage.parentElement.onkeydown = (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    rotateCarousel(e.key === "ArrowRight" ? 1 : -1);
    buttons[war.carousel.selected].focus({ preventScroll: true });
  };
  let start;
  stage.ontouchstart = (e) => {
    start = e.touches[0].clientX;
  };
  stage.ontouchend = (e) => {
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx) < 36) return;
    e.preventDefault();
    rotateCarousel(dx < 0 ? 1 : -1);
  };
  showCarouselChoice();
  buttons[selected].focus({ preventScroll: true });
}
