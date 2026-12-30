const tierNames = ["", "Dawn", "Azure", "Mystic", "Solar", "Eclipse"],
  tints = ["", "#bdcce6", "#69dfff", "#d397ff", "#ffd16b", "#ff83ac"];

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
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
function traitText(list) {
  return (
    factions
      .map((n, j) => {
        const c = traitCount(list, j);
        return c >= (j === 3 ? 1 : 2) ? n + " " + c + " · " + traitBenefit(j, c) : "";
      })
      .filter(Boolean)
      .join(" / ") || "Pair two matching traits for a bonus"
  );
}
function pairKey(a, b) {
  return Math.min(a, b) + "-" + Math.max(a, b);
}
// A shared war history is permanent. Affinity tracks what happens after recruitment.
const warTies = vaultLore.map((lore) => [
  { id: lore.ally, note: lore.allyNote, sign: 1 },
  ...lore.extraAllies.map((tie) => ({ ...tie, sign: 1 })),
  { id: lore.rival, note: lore.rivalNote, sign: -1 },
  ...lore.extraRivals.map((tie) => ({ ...tie, sign: -1 })),
]);
function warLink(a, b) {
  return warTies[a].find((link) => link.id === b)?.sign || 0;
}
function teamBonds(team) {
  const links = [];
  let balance = 0;
  for (let i = 1; i < team.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = team[j],
        b = team[i],
        sign = warLink(a, b);
      if (!sign) continue;
      balance += sign;
      links.push({ a, b, sign });
    }
  }
  const net = Math.max(-2, Math.min(2, balance));
  return { links, attack: net * 4, chemistry: net * 6 };
}
function teamAttack(team) {
  return traitMultiplier(team, 1) * (1 + teamBonds(team).attack / 100);
}
function relation(a, b) {
  if (a === b) return 0;
  let k = pairKey(a, b);
  if (s.pairs?.[k] != null) return s.pairs[k];
  // Their history sets the first encounter. Fights can change it in either direction.
  const link = warLink(a, b);
  if (link) return 5 * link;
  return sharesTrait(a, b) ? 3 : (a + b) % 3 === 0 ? -4 : (a + b) % 3 === 1 ? -1 : 1;
}
// Each active fighter counts once for trait coverage. Scale pair affinity
// by the number of pairs so larger boards have no automatic advantage.
function chemistryBreakdown(team) {
  if (team.length < 2) return { score: team.length ? 50 : 0 };
  let bonds = 0,
    pairs = 0;
  const linked = new Set(),
    roles = new Set();
  for (let i = 0; i < team.length; i++) {
    const id = team[i];
    roles.add(medic(id) ? "heal" : frontline(id) ? "front" : "range");
    for (let j = 0; j < i; j++) {
      const other = team[j];
      if (sharesTrait(id, other)) {
        linked.add(id);
        linked.add(other);
      }
      bonds += relation(id, other) + 9;
      pairs++;
    }
  }
  const traits = Math.round((40 * linked.size) / team.length);
  const affinity = Math.round((35 * bonds) / (18 * pairs));
  const coverage = Math.round((25 * roles.size) / Math.min(team.length, 3));
  const bondsAtWar = teamBonds(team);
  const score = Math.min(100, Math.max(0, traits + affinity + coverage + bondsAtWar.chemistry));
  return { traits, affinity, coverage, score, ...bondsAtWar };
}
function chemistryScore(team) {
  return chemistryBreakdown(team).score;
}
function lineupValue(team, power) {
  return power * (1 + chemistryScore(team) / 400);
}
function chemistrySummary(team) {
  const { score, traits, affinity, coverage, links = [], attack, chemistry } = chemistryBreakdown(team);
  const signed = (n) => (n > 0 ? "+" + n : n);
  const effects = links.length
    ? `<div class="warLinks">
  ${links.map(({ a, b, sign }) => `<span class="${sign > 0 ? "allied" : "opposed"}">${icon(sign > 0 ? "shield" : "swords")}${heroes[a].name} &amp; ${heroes[b].name} · ${sign > 0 ? "Allies" : "Rivals"}</span>`).join("")}
  <b>${signed(chemistry)} chemistry · ${signed(attack)}% team ATK</b></div>`
    : "";
  const detail =
    team.length < 2
      ? "Deploy two fighters to build chemistry"
      : `Shared traits ${traits}/40 · Bonds ${affinity}/35 · Roles ${coverage}/25`;
  return `<div class="chemSummary"><strong>${icon("users-round")} Chemistry ${score}/100</strong><progress max="100" value="${score}"></progress><small>${detail}</small>${effects}</div>`;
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
  if (!s.league.qualified) return leagueHub();
  if (!war && !crownRemaining()) return tournamentGate();
  inLeague = false;
  if (match) return;
  closePanel();
  inWar = true;
  $("field").replaceChildren();
  // Resume an eligible round from a save made before carousels were added.
  if (war && !war.complete && isCarouselRound(war.round) && war.carouselRound !== war.round) {
    prepareCarousel();
    warSave();
  }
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
  globalThis.audienceDue?.();
}
function warSave() {
  s.war = war;
  save();
}
function captain(i) {
  if (war || match) return;
  if (!heroes[i]) return;
  if (!s.league.qualified || !crownRemaining()) return;
  s.crownEntries = { date: summonDay(), used: crownLimit - crownRemaining() + 1 };
  closePanel();
  s.captains ??= {};
  s.captains[i] = true;
  let queue = shuffle(ids.filter((j) => j !== i));
  let clubs = [i, ...queue.slice(0, 7)].map((id, k) => ({
    name: k ? bots[k - 1] : teamName(),
    leader: id,
    board: [id],
    tiers: { [id]: 1 },
    wins: 0,
    margin: 0,
    money: 5,
    style: k % 3,
  }));
  war = {
    clubs,
    difficulty: s.difficulty,
    vault: 0,
    round: 1,
    results: [],
    coins: 0,
    complete: false,
  };
  newRound();
  chime([392, 523, 784]);
  paintWar();
  playVoice(i, "captain-selected");
}
const me = () => war.clubs[0],
  opponent = () => war.clubs[war.round];
function capacity(c) {
  // Wins unlock slots early. Round floors keep a losing opener recoverable.
  const earned = c.wins >= 4 ? 5 : c.wins >= 2 ? 4 : c.wins >= 1 ? 3 : 2;
  return Math.max(earned, 2 + Math.floor((war.round - 1) / 2));
}
// Opening hands include a complementary fighter and a trait partner.
const frontline = (i) => [1, 3, 5, 8, 10].includes(i);
const medic = (i) => i === 2 || i === 7 || i === 11;
// Use the same ceiling in every shop, reroll and carousel.
const roundCaps = [0, 1, 2, 2, 3, 3, 4, 5];
function clubLevelCap(c) {
  const player = me();
  const cap = roundCaps[war.round] ?? 5;
  if (c === player || !player.board.length) return cap;
  return Math.min(cap, rivalCeiling(player.board, player.tiers));
}
function clubLevel(c, id, tiers = c.tiers) {
  // Reapply when the player benches a high-tier unit after the opponents draft.
  return c === me() ? tiers[id] : Math.min(tiers[id], clubLevelCap(c));
}
function atRoundCap(c, id) {
  return (c.tiers[id] || 0) >= clubLevelCap(c);
}
function draftPool(c) {
  return ids.filter((id) => !atRoundCap(c, id));
}
function draftCard(c, id) {
  const tier = merged(c, { id });
  return { id, tier, cost: Math.max(2, tier) };
}
// Weighted sampling without replacement. A reroll always uses the latest tiers.
function shopDraw(c, pool, count, random = Math.random) {
  const weights = [100, 55, 28, 13, 5];
  const options = pool.map((id) => ({ id, weight: weights[c.tiers[id] || 0] }));
  const result = [];
  while (options.length && result.length < count) {
    let roll = random() * sum(options.map((o) => o.weight));
    const j = options.findIndex((o) => (roll -= o.weight) < 0);
    result.push(options.splice(j, 1)[0].id);
  }
  return result;
}
function offers(c) {
  let pool = draftPool(c);
  if (war.round === 1) {
    pool = shuffle(pool);
    const allies = pool.filter((i) => i !== c.leader);
    const partner = allies.find((i) => frontline(i) !== frontline(c.leader));
    const pair = allies.find((i) => sharesTrait(i, c.leader));
    pool = [...new Set([partner, pair, ...allies, ...pool].filter((i) => i !== undefined))];
  } else pool = shopDraw(c, pool, 4);
  const cards = pool.slice(0, 4).map((id) => draftCard(c, id));
  return shuffle(cards).concat(Array(4 - cards.length).fill(null));
}
// A copy always advances one event level, including legacy offers with higher tiers.
function merged(c, o) {
  return Math.min(5, (c.tiers[o.id] || 0) + 1);
}
function buyCard(c, j) {
  let o = c.shop[j];
  if (!o || c.money < o.cost || atRoundCap(c, o.id)) return false;
  c.money -= o.cost;
  c.shop[j] = null;
  return recruitCard(c, o);
}
// Both shops and free picks grant tournament-only recruits.
function recruitCard(c, o) {
  if (atRoundCap(c, o.id)) return false;
  c.tiers[o.id] = merged(c, o);
  if (c.board.length < capacity(c) && !c.board.includes(o.id)) c.board.push(o.id);
  return true;
}
function tournamentMood(c, id) {
  return c === me() && s.friends && s.lv[id] ? mood(id) : { hp: 1, attack: 1 };
}
// Enumerate only full lineups, even when a large bench is unlocked.
function* lineups(pool, size, chosen = [], start = 0) {
  if (chosen.length === size) {
    yield chosen;
    return;
  }
  for (let i = start; i <= pool.length - (size - chosen.length); i++)
    yield* lineups(pool, size, [...chosen, pool[i]], i + 1);
}
// Draw once per committed Auto choice, never per candidate or UI repaint.
function autoErrorRate() {
  return Math.min(5, 1 + Math.max(0, s.streak || 0));
}
// Conditional percentages, ordered from worst through second best.
const autoSeverity = [
  [1, 3, 6, 10, 80],
  [2, 6, 9, 12, 71],
  [4, 9, 12, 14, 61],
  [6, 13, 15, 16, 50],
  [8, 16, 18, 18, 40],
  [10, 20, 20, 20, 30],
];
function autoRank(count, random = Math.random) {
  if (count < 2 || random() * 100 >= autoErrorRate()) return 0;
  const streak = Math.min(5, Math.max(0, s.streak || 0));
  const last = count - 1;
  // Keep all five bands distinct when possible. Short lists merge adjacent
  // bands and a missed decision never silently returns the best option.
  const middle = Math.max(1, Math.floor(last / 2));
  const below = last < 5 ? Math.max(1, last - 1) : Math.min(last - 2, Math.round(last * 0.75));
  const ranks = [last, Math.max(1, last - 1), below, middle, 1];
  const roll = random();
  let cutoff = 0;
  for (const [i, weight] of autoSeverity[streak].entries()) {
    cutoff += weight;
    if (roll < cutoff / 100) return ranks[i];
  }
  return 1;
}
// Choose once per round from the strongest different rosters. A loss
// restores the top score, including reserves, without a mistake roll.
function rotationIndex(options, previous, allowError) {
  if (!allowError || previous?.win === false) return 0;
  const error = autoRank(options.length);
  if (error || !previous || options.length < 2) return error;
  const alternatives = [];
  for (let i = 0; i < options.length && alternatives.length < 3; i++) {
    const roster = options[i].list || options[i].team;
    if (roster.some(id => !previous.party.includes(id))) alternatives.push(i);
  }
  return alternatives[(previous.turn - 1) % alternatives.length] ?? 0;
}
function nextCaptain(roster, previous) {
  const ordered = roster.slice().sort((a,b) => a-b);
  return ordered.find(id => id > previous.captain) ?? ordered[0];
}
function bestBoard(c, extra = null, planned = {}, autoPick = false) {
  const ranked = autoPick && c === me() ? [] : null;
  let pool = ids.filter((i) => planned[i] || c.tiers[i] || extra?.id === i),
    best = -1,
    list = [];
  let cap = Math.min(capacity(c), pool.length);
  const tiers = { ...c.tiers, ...planned };
  if (extra) tiers[extra.id] = merged(c, extra);
  for (const a of lineups(pool, cap)) {
    if (!(ranked && war.rotation) && !a.includes(c.leader)) continue;
    if (c === me()) {
      // Normalize to the existing shop's coin valuation.
      const score = lineupValue(a, clubPower(c, a, tiers)) / 7;
      if (ranked) ranked.push({ list: a, score });
      if (score > best) {
        best = score;
        list = a;
      }
      continue;
    }
    let score = sum(
      a.map((i) => {
        let t = clubLevel(c, i, tiers),
          h = heroes[i];
        const spirit = tournamentMood(c, i);
        return (
          ((h.hp / 7) * spirit.hp + h.atk * 1.3 * spirit.attack) *
          (1 + 0.18 * (t - 1) + (t >= 3 ? 0.07 : 0) + (t === 5 ? 0.09 : 0))
        );
      }),
    );
    for (let j = 0; j < factions.length; j++)
      if (j !== 3 && traitCount(a, j) >= 2)
        score += a.length * (c.style === j ? 9 : 6) * (traitCount(a, j) >= 3 ? 1.45 : 1);
    if (a.includes(3) && a.includes(8)) score += 10;
    if (a.some((i) => i === 5 || i === 1 || i === 10) && a.some(medic)) score += 10;
    if (a.some(frontline)) score += 19;
    if (a.some((i) => !frontline(i) && !medic(i))) score += 14;
    if (a.some(medic)) score += cap >= 3 ? 28 : 8;
    score = lineupValue(a, score);
    if (score > best) {
      best = score;
      list = a;
    }
  }
  const rank = ranked && rotationIndex(ranked.sort((a,b) => b.score-a.score), war.rotation, true);
  if (rank) {
    const picked = ranked[rank];
    list = picked.list;
    best = picked.score;
  }
  return { score: best, list: list.sort((a, b) => heroes[b].hp - heroes[a].hp) };
}
// Evaluate all affordable subsets of the four offers before buying the first card.
// Re-plan after each purchase so a manual swap or a carousel never invalidates a queue.
function chooseOffer(c) {
  const mine = c === me(),
    difficulty = mine ? 2 : (war.difficulty ?? 1);
  const base = bestBoard(c);
  const alternatives = new Map();
  let best = base.score,
    choice = -1;
  for (let mask = 1; mask < 1 << c.shop.length; mask++) {
    const extra = {},
      picks = [];
    let cost = 0,
      valid = true;
    for (let j = 0; j < c.shop.length; j++) {
      if (!(mask & (1 << j))) continue;
      const o = c.shop[j];
      if (!o || atRoundCap(c, o.id)) {
        valid = false;
        break;
      }
      cost += o.cost;
      if (cost > c.money) {
        valid = false;
        break;
      }
      extra[o.id] = merged(c, o);
      picks.push(j);
    }
    if (!valid || (!difficulty && picks.length > 1)) continue;
    const trial = bestBoard(c, null, extra);
    const score = trial.score - cost * (difficulty === 2 ? 0.7 : 1.5);
    if (mine && s.auto)
      alternatives.set(picks[0], Math.max(alternatives.get(picks[0]) ?? -Infinity, score));
    if (score > best) {
      best = score;
      choice = picks[0];
    }
  }
  if (choice !== -1) {
    if (alternatives.size > 1) {
      const key = JSON.stringify([war.round, c.shop, c.tiers, c.board, c.money, s.streak]);
      if (c.autoOffer?.key === key && alternatives.has(c.autoOffer.choice)) return c.autoOffer.choice;
      const rank = war.rotation?.win === false ? 0 : autoRank(alternatives.size);
      if (rank) choice = [...alternatives].sort((a, b) => b[1] - a[1])[rank][0];
      c.autoOffer = { key, choice };
    }
    return choice;
  }
  if (
    (difficulty === 2 ||
      (difficulty === 1 && war.round % 2 === 0) ||
      (!difficulty && war.round % 3 === 0)) &&
    c.money >= 6 &&
    c.rolled !== war.round &&
    (c.board.length < capacity(c) || c.board.some((id) => !atRoundCap(c, id)))
  ) {
    return -2;
  }
  return -1;
}
function fieldBest(c) {
  const choosing = c === me() && s.auto;
  const key = choosing && JSON.stringify([war.round, c.tiers, s.streak]);
  if (choosing && c.autoField === key && c.autoRoster === c.board.join()) return;
  const chosen = bestBoard(c, null, {}, choosing).list;
  if (!chosen.length) return;
  // Keep the order of returning fighters so a bench swap only changes its own slot.
  const added = chosen.filter((id) => !c.board.includes(id));
  c.board = c.board
    .map((id) => (chosen.includes(id) ? id : added.shift()))
    .filter((id) => id != null)
    .concat(added);
  if (choosing) {
    if (war.rotation) c.leader = nextCaptain(c.board, war.rotation);
    c.autoField = key;
    c.autoRoster = c.board.join();
  }
}
function optimize(c) {
  const choice = chooseOffer(c);
  delete c.autoOffer;
  if (choice >= 0) buyCard(c, choice);
  fieldBest(c);
  if (choice === -2) {
    c.rolled = war.round;
    c.money -= 2;
    c.shop = offers(c);
    if (c === me()) war.hand = c.shop.slice();
    return -2;
  }
  return choice;
}
function newRound() {
  war.draftLog = [];
  war.readySwap = "";
  war.ready = false;
  for (let c of war.clubs) {
    if (war.round > 1) c.money += 5 + Math.floor(war.round / 2) + (c.last ? 2 : 0);
    c.shop = offers(c);
    if (c !== me()) while (optimize(c) !== -1) {}
    else war.hand = c.shop.slice();
  }
  if (s.auto && war.rotation) fieldBest(me());
  prepareCarousel();
  warSave();
}
function buyWar(j) {
  let c = me(),
    o = c.shop[j];
  if (!o) return toast("Already recruited");
  let old = c.tiers[o.id],
    fresh = !old && !s.lv[o.id];
  war.ready = false;
  if (!buyCard(c, j))
    return toast(atRoundCap(c, o.id) ? "Round level cap reached" : "Not enough war coins");
  delay = 0;
  warSave();
  paintWar();
  let t = c.tiers[o.id],
    el = document.querySelectorAll("#war .draft .offer")[j];
  sample(old ? "steel" : "draw", 0.65, 1.62);
  sample("bloom", 0.72, 1.4 - t * 0.08, 0.06);
  thump(0.65 + 0.14 * t);
  uiCue("draft", t);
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
        ? "Tournament recruit"
        : old
          ? tierNames[c.tiers[o.id]] + " upgrade"
          : c.board.includes(o.id)
            ? "Deployed"
            : "On reserve"),
  );
}
function reroll() {
  if (me().money < 2) return toast("Need 2 war coins");
  war.ready = false;
  me().money -= 2;
  me().shop = offers(me());
  war.hand = me().shop.slice();
  delay = 0;
  warSave();
  paintWar();
  uiCue("refresh");
}
function unitStats(c, i, board = c.board, tiers = c.tiers) {
  const t = clubLevel(c, i, tiers),
    raw = heroes[i],
    spirit = tournamentMood(c, i);
  // Event stats use the fighter's base kit. Only temporary effects carry across.
  let boost =
    (1 + 0.18 * (t - 1)) * (c === me() ? (s.boost ? 1.1 : 1) : rivalScale[war.difficulty ?? 1]);
  let hp = Math.round(raw.hp * spirit.hp * boost * traitMultiplier(board, 2)),
    atk = Math.round(raw.atk * spirit.attack * boost * teamAttack(board));
  return {
    hp,
    atk,
    tier: t,
    skill: traitMultiplier(board, 0),
    level: t,
    shield: t >= 3 ? Math.round(hp * 0.13) : 0,
  };
}
function clubPower(c, board = c.board, tiers = c.tiers) {
  const ward = traitMultiplier(board, 5),
    speed = traitMultiplier(board, 4);
  return sum(
    board.map((i) => {
      let u = unitStats(c, i, board, tiers);
      return Math.round((u.hp * ward + u.shield + u.atk * speed * 6) * (1 + 0.3 * (u.skill - 1)));
    }),
  );
}
function swapWar(i, j) {
  let a = me().board,
    k = a.indexOf(i);
  if (k >= 0) [a[k], a[j]] = [a[j], a[k]];
  else if (j === a.length) a.push(i);
  else if (a[j] !== me().leader) {
    if (!s.auto) {
      const positions = manualSlots();
      positions[i] = positions[a[j]];
      delete positions[a[j]];
    }
    a[j] = i;
  } else return toast("The captain stays deployed");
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
  const actions =
    bot || i === c.leader
      ? ""
      : k === -1
        ? (c.board.length < capacity(c)
            ? btn("Deploy", "swapWar(" + i + "," + c.board.length + ")", true)
            : "") +
          c.board
            .map((x, j) =>
              x === c.leader ? "" : btn("Replace " + heroes[x].name, "swapWar(" + i + "," + j + ")"),
            )
            .join("")
        : ids
            .filter((x) => c.tiers[x] && !c.board.includes(x))
            .map((x) => btn("Swap for " + heroes[x].name, "swapWar(" + x + "," + k + ")"))
            .join("");
  let other = c.board
    .filter((x) => x !== i)
    .map(
      (x) =>
        heroes[x].name +
        " · " +
        (warLink(i, x) === 1 ? "Ally" : warLink(i, x) === -1 ? "Rival" : moods(i, x)),
    )
    .join(" / ");
  panel(
    h.name + " · " + arenaRole(i),
    fighterHeader(
      i,
      u.level,
      tierNames[u.tier] + (i === c.leader ? " · Captain" : ""),
      `${u.hp} HP · ${u.atk} ATK · ${u.shield} shield`,
    ) +
      fighterSkills(
        i,
        `<small>${passives[u.tier]}</small>`,
        `${i === c.leader ? "Captain" : "Captain only"} · ${Math.ceil(u.hp * powers[i][2])} damage or healing`,
      ) +
      (bot ? "" : relicLink(i)+`<small>${mood(i).name} · ${mood(i).text}</small>`) +
      attributes(i, u.level, !bot, true) +
      (other ? `<small>Team bonds · ${other}</small>` : "") +
      (actions ? `<div class="row">${actions}</div>` : ""),
  );
}
function standings() {
  if (war.complete && war.finalOrder) return war.finalOrder.map((i) => war.clubs[i]);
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
  if (match) match.paused = true;
  panel(
    "Standings",
    rankList(
      standings().map((c) => ({
        name: c.name,
        own: c === me(),
        visit: c === me() ? "" : "scoutClub("+war.clubs.indexOf(c)+")",
        crest: c === me() ? "wand-sparkles" : rivalCrests[bots.indexOf(c.name)],
        value: c.wins + "W · " + c.margin + " · " + chemistryScore(c.board) + "/100",
      })),
      "Wins · Margin · Chemistry",
    ) +
      (!match && !war.complete ? relicLink() : "") +
      (!match ? sealPanel() : "") +
      "<small>Tiebreaks use HP margin, then power.</small>" +
      (war.results.length ? "<h3>Last round</h3><p>" + war.results.join("<br>") + "</p>" : "") +
      (war.lastReport ? btn("Last battle", "lastWarReport()") : "") +
      (war.complete || match || war.carousel ? "" : btn("Formation advice", "scoutWar()")) +
      (match ? btn("Resume", "closePanel()", true) : ""),
    "standings", league,
  );
}
function rules() {
  panel(
    "Tournament guide",
    `<p><b>7 rounds</b> · Win +38 rating and bank ${crownBank} gold. Lose 24 rating per defeat. Three losses empty the vault.</p>
 <p><b>Draft</b> · Each duplicate adds one level. Get a free pick after rounds 3 and 6. Auto handles drafts and spells.</p>
 <p><b>Team</b> · Each round costs 1 battle energy · No stamina. Only your captain casts POW!</p>
 <details class="fighterDetails"><summary>Level caps and upgrades</summary>
 <p>Round caps · ${roundCaps.slice(1).join(" → ")}</p>
 <p>Upgrades cost the new level in coins and add 18% of base stats. Higher levels make duplicates rarer.</p>
 <p>Lv 3 barrier · Lv 4 critical chance · Lv 5 life drain</p>
 <p>Mood and battle charms carry over. Training, mastery and keepsakes stay out of the tournament.</p></details>
 <details class="fighterDetails"><summary>Formation and slots</summary>
 <p>Wins 1, 2 and 4 add slots. Rounds 3, 5 and 7 guarantee at least 3, 4 and 5 slots respectively.</p>
 <p>Drag fighters to move. Tap a trait for bonuses.</p></details>`,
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
  panel("Last battle", "<p>" + war.summary + "</p>" + sealPanel() + matchReport(war.lastReport));
}
function captainGrid() {
  const picks = ids
    .map((i) => {
      const price = s.lv[i] ? "Select" : "Guest";
      return `<button class="pick" onclick="captain(${i})" style="--tone:${heroes[i].color}">
   <span class="war-photo">${face(i)}</span>
   <span class="war-label">${traitLabel(i)} · ${arenaRole(i)}</span>
   <b>${heroes[i].name}</b><strong>${price}</strong></button>`;
    })
    .join("");
  return `<div class="war-roster"><h2>Choose your captain</h2>
 <p>${difficultyNames[s.difficulty]} · Pick a captain to spend 1 entry · ${crownRemaining()}/2 left today</p>
 <div class="war-grid">${picks}</div></div>`;
}
function paintWar() {
  if (!inWar || match) return;
  const rank = war ? (war.finalRank ?? standings().indexOf(me())) + 1 : null;
  const head = `<div class="war-head">
 <button onclick="gameBack()" aria-label="Go back">← <span>Back</span></button>
 <div class="war-title">Crown Tournament</div>
 ${war ? `<button onclick="league()" aria-label="Standings, rank ${rank}">${icon("trophy")} ${rank}/8</button>` : ""}
 <button onclick="rules()" aria-label="War guide">${icon("circle-help")}</button></div>`;
  if (!war) {
    $("war").innerHTML = head + captainGrid();
    return;
  }
  if (war.complete) {
    $("war").innerHTML =
      head +
      `<div class="war-final ${rank <= 3 ? "podium" : ""}">
   <div class="war-label">${difficultyNames[war.difficulty ?? 1]} · ${rank === 1 ? "Crown champion" : rank <= 3 ? "Podium finish" : "Final standing"}</div><h2>${icon("trophy")} #${rank}</h2>
   <p>${me().wins} wins · +${fmt(war.prize)} gold bonus</p>
   <small>${war.summary}</small><strong class="vaultSummary">${crownStatus()} · +${war.crystals || 0} crystals · +${war.runes || 0} runes</strong>
   <div class="war-table">${tableHTML()}</div>
   <div class="row">${war.lastReport ? btn("Last battle", "lastWarReport()") : btn("Home", "leaveWar()")}${btn(crownRemaining() ? "Enter again · " + crownRemaining() + " left" : "Daily limit reached", "newWar()", true)}</div></div>`;
    return;
  }
  if (war.carousel) return paintCarousel();
  $("war").innerHTML = arenaFrame(null) + warDeck();
  bindFormation();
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
                "Lv " +
                me().tiers[i] +
                " · " +
                tierNames[me().tiers[i]] +
                " · " +
                traitLabel(i) +
                "</small></button>",
            )
            .join("") +
          "</div>"
      : "<p>New recruits join reserves when the board is full.</p>",
  );
}
function scoutWar() {
  const c = me(),
    best = bestBoard(c).list,
    slots = s.auto ? autoFormation(c.board) : manualSlots();
  const exposed = c.board.filter((i) => !frontline(i) && formationPoint(slots, slots[i]).x >= .5);
  const tip = exposed.length
    ? "Move " + exposed.map((i) => heroes[i].name).join(", ") + " to the back."
    : "Guard the back line against assassins.";
  panel(
    "Formation advice",
    `<p>${tip}</p><p>${traitText(c.board)}</p><h3>Suggested squad</h3>${chemistrySummary(best)}<strong>${fmt(clubPower(c, best))} power</strong><p>${best.map((id) => heroes[id].name + " · " + formationLabel(id)).join("<br>")}</p>` +
      btn("Placement guide", "positionGuide()") +
      btn(
        "Use suggested squad",
        "if(bestBoard(me()).list.length)me().board=bestBoard(me()).list;warSave();paintWar();closePanel()",
        true,
      ),
  );
}
function newWar() {
  if (!war?.complete || match) return;
  if (!crownRemaining()) return panel("Crown Tournament", crownTickets(), "crownLimit");
  war = null;
  warSave();
  leaveWar();
  tournamentGate();
}
function auto() {
  if (!inWar && !inLeague) return;
  // A live toggle changes controls only. Preserve the formation used to
  // open this fight, even if the player hands it back to manual control.
  if (s.auto && (!inWar || (war && !war.carousel && !war.complete))) {
    const owner = inWar ? war : s;
    owner.formation = match
      ? match.formation ?? Object.fromEntries(match.fighters.filter((u) => !u.side).map((u) => [u.id, u.slot]))
      : autoFormation(planTeam());
  }
  s.auto = !s.auto;
  if (s.auto && !match && inWar && war && !war.complete && !war.carousel) {
    const prior = me().board.slice();
    fieldBest(me());
    const swaps = teamChange(prior, me().board).swaps;
    if (swaps.length) toast("Reserve · " + swaps.join(" · "));
  }
  if (inWar && war) war.ready = false;
  quickReady = !match && !inWar && s.auto;
  if (quickReady) autoLineup();
  delay = 0;
  save();
  if (match) watchHUD();
  else if (!refreshPlanSwitch()) {
    if (inWar) paintWar();
    else render();
  }
  if (match) return;
  if (!s.auto) toast("Auto off");
}
// A plan is only a preview. Re-evaluate at purchase time after any player intervention.
let leagueBefore = [];
function autoLineup(allowError = true) {
  checkEnergy();
  leagueBefore = s.team.slice();
  const stronger = planTrio(allowError);
  if (stronger) {
    const name = heroes[s.promised].name;
    panel(
      "Auto · Tough matchup",
      `<p>Likely defeat with ${name}. Swap teams?</p>
      <div class="item"><b>${teamChange(s.team, stronger).swaps.join(" · ")}</b><br>
      <small>Team power ${fmt(power())} → ${fmt(power(false, stronger))}</small></div>` +
        btn("Keep " + name + "’s lineup", "closePanel()", true) +
        btn("Use stronger team", "acceptAutoSwap()"),
      "auto-swap",
    );
  }
}

function teamChange(before, after) {
  const added = after.filter((i) => !before.includes(i));
  const removed = before.filter((i) => !after.includes(i));
  const swaps = added.map((id, j) =>
    removed[j] === undefined
      ? heroes[id].name + " joins"
      : heroes[removed[j]].name + " → " + heroes[id].name,
  );
  return { added, removed, swaps };
}
function roleReason(id) {
  if (medic(id)) return "Heals injured allies";
  if (id === 3 || id === 8) return "Leaps to the enemy rear";
  if (frontline(id)) return "Guards the front line";
  return "Casts from range";
}
function newBonus(before, after) {
  for (let j = 0; j < factions.length; j++) {
    const n = traitCount(after, j);
    if (n >= 2 && n <= 3 && n > traitCount(before, j))
      return factions[j] + " ×" + n + " · " + traitBenefit(j, n);
  }
  if (after.includes(3) && after.includes(8) && !(before.includes(3) && before.includes(8)))
    return "Assassins · +25% opening damage";
  return "";
}
function prepareCoach(field) {
  field.dataset.coached = "1";
  let banner = field.querySelector(".draftNotice");
  const roster = inWar ? me().board : s.team;
  const change = teamChange(inWar ? roster : leagueBefore, roster);
  const next = inWar && !war.ready ? chooseOffer(me()) : -1;
  const offer = next >= 0 ? me().shop[next] : null;
  const target = offer
    ? $("war").querySelectorAll(".draft .offer")[next]
    : next === -2
      ? $("war").querySelector('[onclick="reroll()"]')
      : null;
  if (target) {
    target.classList.add("autoTarget");
    target.dataset.plan = offer ? (me().tiers[offer.id] ? "Upgrade" : "Recruit") : "Refresh";
  }
  if (!banner) {
    banner = document.createElement("div");
    banner.className = "draftNotice";
    banner.setAttribute("role", "status");
    let portrait = inWar ? me().leader : (change.added[0] ?? roster[0]);
    let title, detail;
    if (!inWar) {
      title = change.swaps.length ? "Lineup changed" : "Formation ready";
      const slots = autoFormation(roster);
      const guard = roster.find((i) => frontline(i) && i !== 3 && i !== 8 && slots[i] % 3 === 2);
      const ranged = roster.find((i) => !frontline(i) && slots[i] % 3 === 0);
      detail =
        change.swaps.join(" · ") ||
        (s.promised != null && roster.includes(s.promised)
          ? heroes[s.promised].name + " stays as promised"
          : guard !== undefined && ranged !== undefined
            ? heroes[guard].name + " guards " + heroes[ranged].name
            : roleReason(portrait));
      for (const id of change.added)
        field.querySelector('[data-id="' + id + '"]')?.classList.add("autoJoined");
    } else if (war.ready) {
      const events = war.draftLog || [];
      const levels = events.filter((e) => e.from).length;
      const recruits = events.filter((e) => !e.reroll && !e.from).length;
      title = "Formation ready";
      detail = [
        levels ? levels + " upgrade" + (levels > 1 ? "s" : "") : "",
        recruits ? recruits + " new" : "",
        me().money + " coins left",
      ]
        .filter(Boolean)
        .join(" · ");
      if (war.readySwap) detail = war.readySwap;
      chime([660, 880, 1047]);
    } else if (offer) {
      portrait = offer.id;
      title = (me().tiers[portrait] ? "Upgrade " : "Recruit ") + heroes[portrait].name;
      detail =
        offer.cost +
        " coins · " +
        (me().tiers[portrait] ? passives[merged(me(), offer)] : roleReason(portrait));
    } else {
      title = next === -2 ? "Refresh shop" : "Checking lineup";
      detail = next === -2 ? "2 coins" : "Comparing roles and traits";
    }
    banner.innerHTML = `<img class="pipPortrait" src="assets/ui/master-pip.svg" alt="Master Pip">` + "<span><b>Pip · " + title + "</b><small>" + detail + "</small></span>";
    field.append(banner);
  }
}
function coachProgress(wait) {
  const field = $("draftArt")?.parentElement;
  if (!field) return;
  if (!field.dataset.coached) prepareCoach(field);
  field
    .querySelector(".draftNotice")
    ?.style.setProperty("--coach", Math.min(1, delay / wait).toFixed(2));
}
function draftRecord(id, from, cost, before, previousStats) {
  const c = me(),
    now = c.tiers[id];
  const delta = teamChange(before, c.board);
  const status = cost ? cost + " coins" : "Free";
  const stats = unitStats(c, id);
  const signed = (n) => (n > 0 ? "+" : "") + n;
  const gain = previousStats
    ? signed(stats.hp - previousStats.hp) + " HP · " + signed(stats.atk - previousStats.atk) + " ATK"
    : "";
  const extra = delta.removed.length ? delta.swaps.join(" · ") : newBonus(before, c.board);
  const benefit = !c.board.includes(id)
    ? "Reserve"
    : extra || (from ? (now === 2 ? gain : passives[now]) : roleReason(id));
  return {
    id,
    title: heroes[id].name + (from ? " · Lv " + from + " → " + now : " recruited"),
    detail: status + " · " + benefit,
    from: from || 0,
    to: me().tiers[id],
    reserve: !me().board.includes(id),
    cost,
    free: cost === 0,
  };
}
function tickAuto(dt) {
  if (match || document.hidden || !$("shade").hidden) return;
  if (inWar && war?.carousel) return tickCarousel(dt);
  if (!autoEnabled() || draggingFormation) return;
  if (inWar && (!war || war.complete)) return;
  if (!inWar && ($("game").classList.contains("home") || !quickReady)) return;
  delay += dt;
  if (inWar) {
    const wait = war.ready ? 3 : war.draftLog?.length ? 2.4 : 1.5;
    coachProgress(wait);
    const label = war.ready ? "Battle · " + Math.ceil(Math.max(0, wait - delay)) + "s" : "Drafting…";
    if ($("roundStart").textContent !== label) $("roundStart").textContent = label;
    if (delay < wait) return;
    if (war.ready) {
      war.ready = false;
      return startWar();
    }
    const offers = me().shop.slice(),
      prior = { ...me().tiers },
      before = me().board.slice(),
      stats = offers.map((o) => (o && prior[o.id] ? unitStats(me(), o.id) : null));
    const j = optimize(me());
    war.ready = j === -1;
    war.readySwap = war.ready ? teamChange(before, me().board).swaps.join(" · ") : "";
    const event =
      j === -1
        ? null
        : j === -2
          ? { reroll: true, detail: "2 coins · Seeking a better fit" }
          : draftRecord(offers[j].id, prior[offers[j].id], offers[j].cost, before, stats[j]);
    if (event) (war.draftLog ??= []).push(event);
    delay = 0;
    warSave();
    paintWar();
    if (event) highlightDraft(event, j);
  } else if (delay <= 3) {
    coachProgress(3);
    const b = $("actions").querySelector(".battle");
    const label = "Battle · " + Math.ceil(Math.max(0, 3 - delay)) + "s";
    if (b && b.textContent !== label) b.textContent = label;
  } else {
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
        captain: id === c.leader,
        max: u.hp,
      };
    }),
  );
}

function startWar() {
  if (match || !war || war.complete || war.carousel) return;
  checkEnergy();
  delay = 0;
  if (!s.mainEnergy) {
    if (s.auto) auto();
    return energyHub();
  }
  war.ready = false;
  if (s.auto) fieldBest(me());
  stopVoice();
  if (!payForBattle(me().board, false)) return;
  let fighters = makeUnits(me(), opponent());
  match = {
    fighters,
    war: true,
    difficulty: war.difficulty ?? 1,
    auto: s.auto,
    formation: s.auto ? autoFormation(me().board) : war.formation || {},
  };
  if (s.boost) s.boost--;
  $("game").classList.remove("home", "war");
  $("game").classList.add("fighting");
  $("war").innerHTML = "";
  render();
  warSave();
  uiCue("engage");
}

// Offscreen matches run the same clock and rules without touching the live match.
function simulate(a, b) {
  const m = { fighters: makeUnits(a, b), sim: true, war: true, difficulty: war.difficulty ?? 1, t: 0 };
  initArena(m);
  while (!m.result) arenaStep(m, arenaTick);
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
function roundOver(win, quit, m, margin, gold, gems) {
  if (war.complete || war.history?.[war.round]) return;
  let c = me(),
    other = opponent(),
    old = capacity(c);
  war.history ??= {};
  war.history[war.round] = { win, quit, margin };
  if (m.drop != null) war.history[war.round].drop = m.drop;
  const losses = Object.values(war.history).filter((h) => !h.win).length;
  war.vault = losses >= 3 ? 0 : (war.vault || 0) + (win ? crownBank : 0);
  war.results = [];
  war.lastReport = {
    fighters: m.fighters.map(({ id, side, damage, healing, powUsed, rarity }) => ({
      id,
      rarity,
      side,
      damage,
      healing,
      powUsed,
    })),
  };
  resultOf(c, other, quit ? -100 : (win ? 1 : -1) * Math.max(1, Math.abs(margin)));
  for (let j = 1; j <= 3; j++) {
    let a = war.clubs[1 + ((war.round - 1 + j) % 7)],
      b = war.clubs[1 + ((war.round - 1 - j + 7) % 7)];
    resultOf(a, b, simulate(a, b));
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
    (quit ? "" : ` · +${gold} gold · +${gems} crystals`);
  if (m.seals) war.summary += " · +" + (m.seals === 2 ? "2 seals (captain swap)" : "1 seal");
  if (m.drop != null) war.summary += (m.guaranteedRelic ? " · Guaranteed +1 " : " · +1 ") + relics[m.drop].name;
  if (war.round === 7) {
    war.complete = true;
    s.cupCleared = true;
    delete war.relics;
    const rank = standings().indexOf(c);
    war.finalOrder = standings().map((c) => war.clubs.indexOf(c));
    war.finalRank = rank;
    const placement = crownPrize(rank, war.difficulty);
    war.prize = placement.gold + war.vault;
    war.crystals = placement.gems;
    war.runes = placement.runes;
    s.gems += war.crystals;
    s.shards += war.runes;
    if (rank === 0) s.crowns = (s.crowns || 0) + 1;
    s.gold += war.prize;
  } else {
    war.round++;
    war.note =
      (quit ? "Forfeit" : win ? "Victory" : "Defeat") +
      " · " +
      (capacity(c) > old ? "Board expanded · " : "") +
      "+" +
      (5 + Math.floor(war.round / 2) + (win ? 2 : 0)) +
      " coins";
    newRound();
  }
  warSave();
  paintWar();
  if (!win && losses === 3) toast("Third loss · Prize vault shattered");
  else if (m.drop != null) toast("+1 " + relics[m.drop].name + " · Relics");
  else if (!war.complete && !war.carousel)
    toast(war.note + (war.relicMisses >= 2 && war.round < 7 ? " · Relic guaranteed next round" : ""));
  if (war.complete && war.finalRank < 3) {
    uiCue("podium");
    if (s.motion) burst(innerWidth * 0.5, innerHeight * 0.27, "#ffd070", 28);
  } else uiCue(quit ? "leave" : win ? "victory" : "defeat");
}
