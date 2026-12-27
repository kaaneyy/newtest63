const tierNames = ["", "Dawn", "Azure", "Mystic", "Solar", "Eclipse"],
  tints = ["", "#bdcce6", "#69dfff", "#d397ff", "#ffd16b", "#ff83ac"];
const traits = ["Star", "Blade", "Bloom", "Blade", "Star", "Bloom", "Star", "Bloom", "Blade"];
const factions = ["Star", "Blade", "Bloom"],
  bonuses = ["+22% skill strength", "+16% attack", "+18% health"];
const passives = [
  "",
  "Base form",
  "+18% stats",
  "Opening barrier",
  "+18% crit chance",
  "Drain 20% on hit",
];
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function traitText(list) {
  return (
    factions
      .map((n, j) => {
        let c = list.filter((i) => traits[i] === n).length;
        return c >= 2 ? n + " " + c + " · " + bonuses[j] : "";
      })
      .filter(Boolean)
      .join(" / ") || "Pair two matching traits for a bonus"
  );
}
function pairKey(a, b) {
  return Math.min(a, b) + "-" + Math.max(a, b);
}
function relation(a, b) {
  if (a === b) return 0;
  let k = pairKey(a, b);
  return (
    s.pairs[k] ?? (traits[a] === traits[b] ? 3 : (a + b) % 3 === 0 ? -4 : (a + b) % 3 === 1 ? -1 : 1)
  );
}
function changePair(a, b, d) {
  if (a !== b) s.pairs[pairKey(a, b)] = Math.max(-9, Math.min(9, relation(a, b) + d));
}
function chemistry(left, right) {
  for (let list of [left, right])
    list.forEach((i, j) => list.slice(j + 1).forEach((x) => changePair(i, x, 1)));
  left.forEach((i) => right.forEach((x) => changePair(i, x, -1)));
}
const moods = (a, b) =>
  a === b
    ? "Mirror match"
    : relation(a, b) >= 2
      ? "Friends"
      : relation(a, b) <= -3
        ? "Feuding"
        : "Rivals";
function banter(a, b) {
  if (a === b) return ["Do I really look that serious?", "Only when you’re losing."];
  let mood = relation(a, b),
    n = mood >= 2 ? 0 : mood <= -3 ? 2 : 1;
  return [journals[a].quips[n], journals[b].quips[n]];
}
function warHome() {
  if (match) return;
  closePanel();
  inWar = true;
  $("actions").innerHTML = "";
  $("game").classList.add("home", "war");
  delay = 0;
  paintWar();
}
function leaveWar() {
  if (match) return;
  inWar = false;
  closePanel();
  $("game").classList.remove("war", "map");
  $("war").innerHTML = "";
  go(true);
}
function warSave() {
  s.war = war;
  save();
}
function captain(i, confirmed = false) {
  if (war || match) return;
  let price = s.lv[i] || i < 3 ? 0 : 2000;
  if (s.gold < price) return toast("Need " + fmt(price) + " gold");
  if (!s.energy[i]) return toast("Out of energy · Visit the store for Moon Nectar");
  if (price && !confirmed)
    return panel(
      "Recruit " + heroes[i].name,
      '<div class="stack center">' +
        avatar(i) +
        "<p>Spend 2,000 gold to permanently unlock " +
        heroes[i].name +
        " and lead this war?</p>" +
        btn("Recruit captain", "captain(" + i + ",true)", true) +
        "</div>",
    );
  closePanel();
  s.captains ??= {};
  s.captains[i] = true;
  s.gold -= price;
  s.lv[i] ||= 12;
  let queue = shuffle(ids.filter((j) => j !== i));
  let clubs = [i, ...queue.slice(0, 7)].map((id, k) => ({
    name: k ? bots[k - 1] : "Your Coven",
    leader: id,
    board: [id],
    tiers: { [id]: 1 },
    wins: 0,
    margin: 0,
    money: 5,
    style: k % 3,
  }));
  war = { clubs, round: 1, paid: [], results: [], drops: [], coins: 0, complete: false };
  newRound();
  chime([392, 523, 784]);
  paintWar();
}
const me = () => war.clubs[0],
  opponent = () => war.clubs[war.round];
function capacity(c) {
  // Wins unlock slots early. Round floors keep a losing opener recoverable.
  const earned = c.wins >= 4 ? 5 : c.wins >= 2 ? 4 : c.wins >= 1 ? 3 : 2;
  return Math.max(earned, 2 + Math.floor((war.round - 1) / 2));
}
function canField(i) {
  return s.energy[i] > 0 || war.paid.includes(i);
}
// Opening hands include a complementary fighter and a trait partner.
const frontline = (i) => [1, 3, 5, 8].includes(i);
const medic = (i) => i === 2 || i === 7;
function offers(c) {
  let pool = shuffle(ids),
    r = war.round,
    peak = [0, 1, 2, 2, 3, 3, 4, 5][r];
  if (r === 1) {
    const allies = pool.filter((i) => i !== c.leader && (c !== me() || canField(i)));
    const partner = allies.find((i) => frontline(i) !== frontline(c.leader));
    const pair = allies.find((i) => traits[i] === traits[c.leader]);
    pool = [...new Set([partner, pair, ...allies, ...pool].filter((i) => i !== undefined))];
  }
  if (r > 1 && Math.random() < 0.7) pool = [c.leader, ...pool.filter((i) => i !== c.leader)];
  let list = pool.slice(0, 4).map((id, j) => {
    let tier =
      j === 0
        ? peak
        : Math.min(
            5,
            Math.max(1, peak - Math.floor(Math.random() * 3) + (Math.random() < 0.18 ? 1 : 0)),
          );
    return { id, tier, cost: tier + 1 };
  });
  return shuffle(list);
}
function merged(c, o) {
  return Math.min(5, Math.max(o.tier, (c.tiers[o.id] || 0) + 1));
}
function buyCard(c, j) {
  let o = c.shop[j];
  if (!o || c.money < o.cost || c.tiers[o.id] === 5) return false;
  c.money -= o.cost;
  c.tiers[o.id] = merged(c, o);
  c.shop[j] = null;
  if (c === me() && !s.lv[o.id]) {
    s.lv[o.id] = 11;
    war.drops.push(o.id);
  }
  if (c.board.length < capacity(c) && !c.board.includes(o.id) && (c !== me() || canField(o.id)))
    c.board.push(o.id);
  return true;
}
function bestBoard(c, extra = null) {
  let pool = ids.filter((i) => (c.tiers[i] || extra?.id === i) && (c !== me() || canField(i))),
    best = -1,
    list = [];
  let cap = Math.min(capacity(c), pool.length);
  for (let mask = 1; mask < 1 << pool.length; mask++) {
    let a = pool.filter((i, j) => (mask >> j) & 1);
    if (a.length !== cap || !a.includes(c.leader)) continue;
    let score = sum(
      a.map((i) => {
        let t = extra?.id === i ? merged(c, extra) : c.tiers[i],
          h = heroes[i];
        return (h.hp / 7 + h.atk * 1.3) * (1 + 0.18 * (t - 1)) + (c === me() ? s.lv[i] * 0.25 : 0);
      }),
    );
    for (let j = 0; j < 3; j++)
      if (a.filter((i) => traits[i] === factions[j]).length >= 2)
        score += a.length * (c.style === j ? 10 : 7);
    if (a.some(frontline)) score += 19;
    if (a.some((i) => !frontline(i) && !medic(i))) score += 14;
    if (a.some(medic)) score += cap >= 3 ? 28 : 8;
    if (score > best) {
      best = score;
      list = a;
    }
  }
  return { score: best, list: list.sort((a, b) => heroes[b].hp - heroes[a].hp) };
}
function optimize(c) {
  let base = bestBoard(c).score,
    choice = -1,
    gain = 0.01;
  c.shop.forEach((o, j) => {
    if (!o || c.money < o.cost || c.tiers[o.id] === 5 || (c === me() && !canField(o.id))) return;
    let g = (bestBoard(c, o).score - base) / o.cost;
    if (g > gain) {
      choice = j;
      gain = g;
    }
  });
  if (choice !== -1) buyCard(c, choice);
  let chosen = bestBoard(c).list;
  if (chosen.length) c.board = chosen;
  return choice;
}
function newRound() {
  war.drops = [];
  for (let c of war.clubs) {
    if (war.round > 1) c.money += 5 + Math.floor(war.round / 2) + (c.last ? 1 : 2);
    c.shop = offers(c);
    if (c !== me()) while (optimize(c) !== -1) {}
    else war.hand = c.shop.slice();
  }
  warSave();
}
function buyWar(j) {
  let c = me(),
    o = c.shop[j];
  if (!o) return toast("Already recruited");
  let old = c.tiers[o.id],
    fresh = !s.lv[o.id];
  if (!buyCard(c, j)) return toast(old === 5 ? "Eclipse already reached" : "Not enough war coins");
  delay = 0;
  warSave();
  paintWar();
  let t = c.tiers[o.id],
    el = document.querySelectorAll("#war .draft .offer")[j];
  sample(old ? "steel" : "draw", 0.65, 1.62);
  sample("bloom", 0.72, 1.4 - t * 0.08, 0.06);
  thump(0.65 + 0.14 * t);
  chime(fresh ? [493, 659, 988, 1319] : old ? [587, 880, 1174] : [659, 880, 1047]);
  if (el && s.motion) {
    let r = el.getBoundingClientRect();
    el.animate(
      [
        { filter: "brightness(3)", scale: 0.95 },
        { filter: "brightness(1.5)", scale: 1.05 },
        { scale: 1 },
      ],
      360,
    );
    burst(r.x + r.width / 2, r.y + r.height * 0.33, tints[t], 10);
  }
  toast(
    heroes[o.id].name +
      " · " +
      (fresh
        ? "Unlocked forever"
        : old
          ? tierNames[c.tiers[o.id]] + " upgrade"
          : c.board.includes(o.id)
            ? "Deployed"
            : "On reserve"),
  );
}
function reroll() {
  if (me().money < 2) return toast("Need 2 war coins");
  me().money -= 2;
  me().shop = offers(me());
  war.hand = me().shop.slice();
  delay = 0;
  warSave();
  paintWar();
  tone(260, 0.24, "triangle", 0.1, 810);
}
function unitStats(c, i) {
  let t = c.tiers[i],
    l = c === me() ? s.lv[i] : 10 + Math.ceil(war.round * 0.65),
    raw = stats(i, l, c === me());
  let has = (x) => c.board.filter((j) => traits[j] === x).length >= 2;
  let boost = (1 + 0.18 * (t - 1)) * (c === me() && s.boost ? 1.1 : 1);
  let hp = Math.round(raw.hp * boost * (has("Bloom") ? 1.18 : 1)),
    atk = Math.round(raw.atk * boost * (has("Blade") ? 1.16 : 1));
  return { hp, atk, tier: t, skill: has("Star") ? 1.22 : 1, shield: t >= 3 ? Math.round(hp * 0.13) : 0 };
}
function clubPower(c) {
  return sum(
    c.board.map((i) => {
      let u = unitStats(c, i);
      return Math.round((u.hp + u.shield + u.atk * 6) * (1 + 0.3 * (u.skill - 1)));
    }),
  );
}
function swapWar(i, j) {
  let a = me().board,
    k = a.indexOf(i);
  if (!canField(i)) return toast("No energy · Buy Moon Nectar in town");
  if (k >= 0) [a[k], a[j]] = [a[j], a[k]];
  else if (j === a.length) a.push(i);
  else if (a[j] !== me().leader) a[j] = i;
  else return toast("The captain stays deployed");
  closePanel();
  warSave();
  paintWar();
  chime([440, 660]);
}
function inspect(i, bot = false) {
  let c = bot ? opponent() : me(),
    u = unitStats(c, i),
    h = heroes[i],
    k = c.board.indexOf(i);
  let action = bot
    ? ""
    : k === -1
      ? "<p>Choose a slot for " +
        h.name +
        '.</p><div class="row">' +
        (c.board.length < capacity(c)
          ? btn("Deploy", "swapWar(" + i + "," + c.board.length + ")", true)
          : "") +
        c.board
          .map((x, j) =>
            x === c.leader ? "" : btn("Replace " + heroes[x].name, "swapWar(" + i + "," + j + ")"),
          )
          .join("") +
        "</div>"
      : '<div class="row">' +
        (k ? btn("Move to first slot", "swapWar(" + i + ",0)") : "") +
        ids
          .filter((x) => c.tiers[x] && !c.board.includes(x) && i !== c.leader)
          .map((x) => btn("Swap for " + heroes[x].name, "swapWar(" + x + "," + k + ")"))
          .join("") +
        "</div>";
  let other = (bot ? me() : opponent()).board
    .map((x) => heroes[x].name + " · " + moods(i, x))
    .join(" / ");
  panel(
    h.name + " · " + tierNames[u.tier],
    '<div class="row"><div class="portrait">' +
      sprite(i) +
      "</div><div><strong>" +
      traits[i] +
      " · " +
      arenaRole(i) +
      " · " +
      h.skill +
      "</strong><p>" +
      h.desc +
      " · " +
      passives[u.tier] +
      "</p><p>" +
      u.hp +
      " HP · " +
      u.atk +
      " ATK · " +
      u.shield +
      " shield</p></div></div><p>" +
      other +
      "</p>" +
      action +
      btn("Back", "closePanel()"),
  );
}
function standings() {
  return [...war.clubs].sort(
    (a, b) => b.wins - a.wins || b.margin - a.margin || clubPower(b) - clubPower(a),
  );
}
function tableHTML() {
  return standings()
    .map(
      (c, j) =>
        '<div class="standing ' +
        (c === me() ? "mine" : "") +
        '"><span>' +
        (j + 1) +
        "</span><span>" +
        c.name +
        "</span><strong>" +
        c.wins +
        "W</strong><small>" +
        c.margin +
        " pts</small></div>",
    )
    .join("");
}
function league() {
  panel(
    "Arena War",
    tableHTML() +
      "<small>Seven rounds. Ties use cumulative surviving health percentage, then squad power.</small>" +
      (war.results.length
        ? "<h3>Last round</h3><p>" + war.summary + "</p><p>" + war.results.join("<br>") + "</p>"
        : "") +
      (war.lastReport ? btn("Last battle", "lastWarReport()") : "") +
      (war.complete ? "" : btn("Scout matchup", "scoutWar()")) +
      btn("Close standings", "closePanel()"),
  );
}
function rules() {
  panel(
    "Arena War",
    `
 <p>Fight all seven rival covens. Wins 1, 2 and 4 open more slots. Teams reach at least three slots in round 3, four in round 5 and five in round 7. Your captain always fights. Each ally spends one energy on her first deployment this war.</p>
 <p>Tap a draft card to recruit or upgrade. Recruits stay in your coven after the war. Coins and tiers reset. Each tier adds 18% base stats. Tier 3 adds a barrier, tier 4 adds critical chance and tier 5 adds life drain.</p>
 <p>Pair two Star fighters for 22% stronger skills, two Blade for 16% more attack or two Bloom for 18% more health.</p>
 <p>Everyone fights at once. Give orders during battle or let Auto draft and command your squad. Win twice in a row to unlock a timed wand spell. Three wins empower it.</p>` +
      btn("Got it", "closePanel()", true),
  );
}
function avatar(id, t = 1) {
  return (
    '<span class="warPic" style="--tone:' +
    tints[t] +
    ";--hue:" +
    (t - 1) * 18 +
    'deg">' +
    sprite(id) +
    "</span>"
  );
}
function lastWarReport() {
  panel(
    "Last battle",
    "<p>" + war.summary + "</p>" + matchReport(war.lastReport) + btn("Close", "closePanel()"),
  );
}
function captainGrid() {
  const picks = ids
    .map((i) => {
      const price = !s.energy[i] ? "Resting" : s.lv[i] || i < 3 ? "Select" : "2,000 gold";
      return `<button class="pick" onclick="captain(${i})" style="--tone:${heroes[i].color}">
   <span class="war-photo">${face(i)}</span>
   <span class="war-label">${traits[i]} · ${arenaRole(i)}</span>
   <b>${heroes[i].name}</b><strong>${price}</strong></button>`;
    })
    .join("");
  return `<div class="war-roster"><h2>Choose your captain</h2>
 <p>Seven rival covens. One captain for every battle.</p>
 <div class="war-grid">${picks}</div>
 <p>${fmt(s.gold)} gold · Recruits stay in your coven</p></div>`;
}
function shopHTML() {
  const c = me();
  return c.shop
    .map((o, j) => {
      const item = o || war.hand?.[j];
      if (!item) return '<button class="offer" disabled>Recruited</button>';
      const { id, tier, cost } = item,
        owned = c.tiers[id],
        upgrade = merged(c, item);
      const paired = !owned && c.board.some((i) => traits[i] === traits[id]);
      const status = !o
        ? "Recruited"
        : owned === 5
          ? "Max tier"
          : owned
            ? "↑ Tier " + upgrade
            : paired
              ? "Pair · " + traits[id]
              : tierNames[tier] + " · " + traits[id];
      return `<button class="offer ${!o ? "taken" : cost > c.money ? "short" : ""}" style="--tone:${tints[owned ? upgrade : tier]}" onclick="buyWar(${j})" ${o ? "" : "disabled"}
     title="${heroes[id].skill} · ${heroes[id].desc}">
     <span class="war-photo">${face(id)}</span>
     <span class="war-label">${status}</span>
     <b>${heroes[id].name}</b>
     <span class="war-role">${arenaRole(id)}</span>
     <span class="war-price">${o ? "◆ " + cost : icon("check")}</span>
   </button>`;
    })
    .join("");
}
function rowHTML(c) {
  const enemy = c !== me(),
    count = capacity(c);
  const units = Array.from({ length: count }, (_, j) => {
    const i = c.board[j],
      t = c.tiers[i];
    if (i === undefined)
      return enemy
        ? ""
        : `<button class="war-slot" onclick="${Object.keys(c.tiers).length > c.board.length ? "reserve()" : "toast('Tap a card below to recruit')"}">${icon("plus")}Draft ally</button>`;
    return `<button class="war-unit" onclick="inspect(${i},${enemy})" style="--tone:${tints[t]};--lag:-${j * 0.63}s">
     <span class="war-plinth">${avatar(i, t)}</span>
     <span class="war-name">${i === c.leader ? icon("crown") : ""}${heroes[i].name} <em>${t}</em></span>
     <span class="war-role">${arenaRole(i)}</span></button>`;
  }).join("");
  return `<div class="war-team ${enemy ? "rivals" : ""}">
   <div class="war-teamname"><b>${c.name}</b><span>${icon("swords")} ${fmt(clubPower(c))}</span></div>
   <div class="war-lineup" style="--slots:${count}">${units}</div>
   <span class="war-bonus">${traitText(c.board)}</span></div>`;
}
function warDock() {
  const c = me();
  return `<div class="war-dock">
 <div class="war-tools">
   <strong>◆ ${c.money}<span> coins</span></strong>
   <button onclick="reroll()" aria-label="Reroll for 2 coins">${icon("refresh-cw")}<span>Reroll</span> ◆ 2</button>
   <button onclick="reserve()">Reserve · ${Object.keys(c.tiers).length - c.board.length}</button>
   <button onclick="scoutWar()">${icon("target")} Scout</button>
   <small>${streakText()}</small>
 </div>
 <div class="draft">${shopHTML()}</div>
 <div class="war-go">
 <button id="auto" onclick="auto()" aria-pressed="${s.auto}">Auto <span class="switch ${s.auto ? "on" : ""}"></span></button>
 <button class="btn gold" id="roundStart" onclick="startWar()">${icon("swords")} Battle</button>
 </div></div>`;
}
function paintWar() {
  if (!inWar || match) return;
  const rank = war ? standings().indexOf(me()) + 1 : null;
  const head = `<div class="war-head">
 <button onclick="leaveWar()" aria-label="Home">${icon("house")}<span>Home</span></button>
 <div class="war-title">Arena War</div>
 ${war ? `<button onclick="league()" aria-label="Standings, rank ${rank}">${icon("trophy")} ${rank}/8</button>` : ""}
 <button onclick="rules()" aria-label="War guide">${icon("circle-help")}</button></div>`;
  if (!war) {
    $("war").innerHTML = head + captainGrid();
    return;
  }
  if (war.complete) {
    $("war").innerHTML =
      head +
      `<div class="war-final">
   <div class="war-label">Final standing</div><h2>${icon("trophy")} #${rank}</h2>
   <p>${me().wins} wins · +${fmt(war.prize)} gold bonus</p>
   <small>${war.summary}</small>
   <div class="war-table">${tableHTML()}</div>
   <div class="row">${war.lastReport ? btn("Last battle", "lastWarReport()") : btn("Home", "leaveWar()")}${btn("New war", "newWar()", true)}</div></div>`;
    return;
  }
  const track = war.clubs
    .slice(1)
    .map((_, j) => `<i class="${j + 1 === war.round ? "active" : j < war.round ? "passed" : ""}"></i>`)
    .join("");
  $("war").innerHTML =
    head +
    `
 <div class="war-round"><div class="war-track">${track}</div>
 <b>Round ${war.round} / 7</b>
 ${war.lastReport ? `<button onclick="lastWarReport()">${war.note} ${icon("chart-no-axes-column")}</button>` : "<span>Tap a draft card to recruit</span>"}</div>
 <div class="war-stage">${rowHTML(me())}<span class="war-vs">VS</span>${rowHTML(opponent())}</div>${warDock()}`;
}

function reserve() {
  let list = ids.filter((i) => me().tiers[i] && !me().board.includes(i));
  panel(
    "Reserve",
    list.length
      ? '<div class="grid">' +
          list
            .map(
              (i) =>
                '<button class="card" onclick="inspect(' +
                i +
                ')">' +
                avatar(i, me().tiers[i]) +
                heroes[i].name +
                "<small>" +
                tierNames[me().tiers[i]] +
                " · " +
                traits[i] +
                "</small></button>",
            )
            .join("") +
          "</div>"
      : "<p>Buy extra cards when your board is full. Tap a reserve to swap her in.</p>",
  );
}
function scoutWar() {
  const a = me(),
    b = opponent(),
    diff = clubPower(a) - clubPower(b),
    best = bestBoard(a).list;
  const risk = b.board.find(medic);
  const advice = best.some((i) => !a.board.includes(i))
    ? "Try " + best.map((i) => heroes[i].name).join(", ") + "."
    : a.board.length < capacity(a)
      ? "Recruit another ally to fill your open slot."
      : !a.board.some(frontline)
        ? "Recruit a melee fighter to protect your back line."
        : risk !== undefined
          ? "Watch " + heroes[risk].name + "’s healing. Use Focus to finish a wounded rival."
          : !a.board.some(medic)
            ? "Draft Sylvie or Mimi for healing. Use Mend to keep your fighters alive."
            : "Buy duplicates to raise tiers. Use Rush to speed up your fighters.";
  panel(
    "Round " + war.round + " · " + b.name,
    `<p>Your power is ${diff === 0 ? "level" : fmt(Math.abs(diff)) + (diff > 0 ? " ahead" : " behind")}. ${advice}</p>` +
      [a, b]
        .map(
          (c) =>
            `<h3>${c.name}</h3><p>${c.board.map((i) => heroes[i].name + " · " + arenaRole(i)).join("<br>")}</p><small>${traitText(c.board)}</small>`,
        )
        .join("") +
      btn(
        "Optimize lineup",
        "if(bestBoard(me()).list.length)me().board=bestBoard(me()).list;warSave();paintWar();closePanel()",
        true,
      ),
  );
}
function newWar() {
  war = null;
  warSave();
  paintWar();
}
function auto() {
  s.auto = !s.auto;
  quickReady = !match && !inWar && s.auto;
  delay = 0;
  save();
  if (match) watchHUD();
  else if (!inWar) $("auto").querySelector("span").classList.toggle("on", s.auto);
  else paintWar();
  if (match) return;
  toast(!s.auto ? "Auto off" : inWar ? "Auto · Draft, orders and spells" : "Auto · Orders and spells");
}
function tickAuto(dt) {
  if (match || !s.auto || document.hidden || !$("shade").hidden) return;
  if (inWar && (!war || war.complete)) return;
  if (!inWar && ($("game").classList.contains("home") || !quickReady)) return;
  delay += dt;
  if (inWar) {
    $("roundStart").textContent = "Auto · " + Math.ceil(Math.max(0, 1.7 - delay)) + "s";
    if (delay < 1.7) return;
    let j = optimize(me());
    warSave();
    paintWar();
    if (j !== -1) {
      delay = 1.16;
      chime([550, 830]);
      return;
    }
    delay = 0;
    startWar();
  } else if (delay > 1.5) {
    delay = 0;
    start();
  }
}
function makeUnits(a, b) {
  return [a, b].flatMap((c, j) =>
    c.board.map((id, k) => {
      let u = unitStats(c, id);
      return {
        ...u,
        id,
        k: k + (j ? a.board.length : 0),
        h: heroes[id],
        side: !!j,
        max: u.hp,
      };
    }),
  );
}

function startWar() {
  if (match || !war || war.complete) return;
  checkEnergy();
  delay = 0;
  if (me().board.some((i) => !canField(i))) {
    s.auto = false;
    save();
    paintWar();
    return panel(
      "Rest needed",
      "<p>Buy Moon Nectar in the store or wait for the next energy refill. Your war is saved.</p>" +
        btn("Visit store", "leaveWar();market()", true),
    );
  }
  me().board.forEach((i) => {
    if (!war.paid.includes(i)) {
      s.energy[i]--;
      war.paid.push(i);
      s.refill ||= now() + 18000000;
    }
  });
  let fighters = makeUnits(me(), opponent());
  match = { fighters, war: true };
  if (s.boost) s.boost--;
  $("game").classList.remove("home", "war");
  $("game").classList.add("fighting");
  $("war").innerHTML = "";
  render();
  warSave();
  chime([220, 330, 440, 660]);
}

// Offscreen matches run the same clock and rules without touching the live match.
function simulate(a, b) {
  const m = { fighters: makeUnits(a, b), sim: true, war: true, t: 0 };
  initArena(m);
  while (!m.result) arenaStep(m, 1 / 30);
  return (m.result === "win" ? 1 : -1) * Math.max(1, Math.abs(healthMargin(m)));
}
function healthMargin(m = match) {
  let total = (side) => sum(m.fighters.filter((f) => f.side === side).map((f) => f.hp / f.max));
  let d = total(false) - total(true);
  return Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * 100));
}
function resultOf(a, b, d) {
  let w = d > 0 ? a : b,
    l = d > 0 ? b : a;
  w.wins++;
  w.last = true;
  l.last = false;
  w.margin += Math.abs(d);
  l.margin -= Math.abs(d);
  war.results.push(w.name + " beat " + l.name);
}
function roundOver(win, quit, m, margin) {
  let c = me(),
    other = opponent(),
    old = capacity(c);
  war.results = [];
  war.lastReport = {
    fighters: m.fighters.map(({ id, side, damage, healing }) => ({ id, side, damage, healing })),
  };
  resultOf(c, other, quit ? -100 : (win ? 1 : -1) * Math.max(1, Math.abs(margin)));
  for (let j = 1; j <= 3; j++) {
    let a = war.clubs[1 + ((war.round - 1 + j) % 7)],
      b = war.clubs[1 + ((war.round - 1 - j + 7) % 7)];
    resultOf(a, b, simulate(a, b));
  }
  let drop = null;
  if (!quit) {
    let pool = ids.filter((i) => !s.lv[i]);
    if (pool.length && (war.round % 2 === 0 || Math.random() < 0.32)) {
      drop = pick(pool);
      s.lv[drop] = 11;
      c.tiers[drop] = Math.min(5, 1 + Math.floor(war.round / 2));
    }
  }
  delay = 0;
  closePanel();
  $("actions").innerHTML = "";
  $("game").classList.remove("fighting");
  $("game").classList.add("home", "war");
  war.summary =
    (quit ? "Forfeit" : win ? "Victory" : "Defeat") +
    " vs " +
    other.name +
    " · +" +
    (quit ? 0 : win ? 1500 : 600) +
    " gold · +" +
    (quit ? 0 : win ? 100 : 45) +
    " crystals";
  if (war.round === 7) {
    war.complete = true;
    if (drop !== null) war.summary += " · " + heroes[drop].name + " unlocked";
    war.prize = (8 - standings().indexOf(c)) * 350;
    s.gold += war.prize;
  } else {
    war.round++;
    war.note =
      (quit ? "Forfeit" : win ? "Victory" : "Defeat") +
      " · " +
      (capacity(c) > old ? "Board expanded · " : "") +
      (drop !== null
        ? heroes[drop].name + " unlocked"
        : "+" + (5 + Math.floor(war.round / 2) + (win ? 1 : 2)) + " coins");
    newRound();
  }
  warSave();
  paintWar();
  chime(win ? [523, 659, 784, 1047] : [440, 370, 290]);
}
