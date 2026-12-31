function team(slot = -1) {
  swap = slot;
  panel(
    slot === -1 ? teamName() : "Replace " + heroes[s.team[slot]].name,
    (slot < 0 ? chemistrySummary(s.team) : "") +
      energyLink() +
      (slot < 0 ? relicLink() : "") +
      `${slot < 0 ? btn("Formation", "duelPlan()", true) : ""}
      <div class="grid covenGrid${s.motion ? " foilMotion" : ""}">` +
      [...s.team, ...ids.filter((i) => !s.team.includes(i))]
        .filter((i) => s.lv[i])
        .map((i) => {
          const j = s.team.indexOf(i);
          return (
            '<button class="card ' +
            (j >= 0 ? "selected" : "") +
            '" onclick="' +
            (slot >= 0 ? "replace(" + i + ")" : "profile(" + i + ")") +
            `" data-finish="${s.finishes?.[i] || 0}" style="--glint:${moodBackground(i)}"><span class="portrait">` +
            face(i) +
            '</span><span class="badge">' +
            (j === 0 ? "Captain" : j > 0 ? arenaRole(i) : "") +
            "</span><span>" +
            rarityName(i) + finishLabel(s.finishes?.[i]) +
            `</span><small style="color:${tierOf(i).color}">${tierOf(i).name}</small><small>` +
            "Lv " +
            s.lv[i] +
            ' · <span class="energy">' +
            icon("zap") +
            energyCount(i) +
            "</span>" +
            '</small><small class="origin">' +
            raceTraits(i) +
            "</small>" + relicBadge(i) + "</button>"
          );
        })
        .join("") +
      "</div>" + (slot < 0 ? missingFighters() : ""),
    "team",
  );
}
function replace(i) {
  if (!s.lv[i]) return toast("Summon her or open a fighter pack");
  if (inLeague && !s.energy[i]) return energyHub();
  if (swap < 0 || swap >= s.team.length) return;
  let j = s.team.indexOf(i);
  if (j < 0) substitute(swap, i);
  else [s.team[j], s.team[swap]] = [s.team[swap], s.team[j]];
  if (!s.team.includes(s.promised)) delete s.promised;
  render();
  team();
  chime([660, 990]);
}
// Shared character header for the Coven, draft and live inspection.
function fighterHeader(i, level, label, statsLine, portrait = face(i)) {
  return `<div class="fighterHeader" data-fighter="${i}">${portrait}<div>
 <div class="warTitle">${vaultLore[i].warTitle}</div>
 <strong>Lv ${level} · ${label}</strong>
 <p>${raceTraits(i)}</p>
 <div class="fighterStats">${statsLine}</div></div></div>`;
}
function fighterSkills(i, extra = "", powLabel = "", preview = false) {
  const h = heroes[i];
  const skill = preview
    ? `<button class="skillPreview" onclick="previewSkill(this,${i})" aria-label="Preview ${h.skill} sound">${icon("volume-2")}${h.skill}</button>`
    : `<b>${h.skill}</b>`;
  return `<div class="fighterSkills"><section>${skill}<p>${h.desc}</p>${extra}</section>
 ${powLabel ? `<section><b>POW! · ${powers[i][0]}</b><p>${powers[i][1]}</p><small>${powLabel}</small></section>` : ""}</div>`;
}
function profile(i, enemy = -1) {
  if (enemy < 0 && !s.lv[i]) return;
  const h = heroes[i],
    own = enemy < 0,
    l = own ? s.lv[i] : s.levels[enemy],
    j = s.team.indexOf(i),
    st = stats(i, l, own);
  const statsLine = `<span>${icon("heart")}${st.hp}</span><span>${icon("sword")}${st.atk}</span><span>${icon("swords")}${fmt(st.power)}</span>${own ? `<span>${icon("zap")}${energyCount(i)}</span>` : ""}`;
  const info = own
    ? `<small>${mood(i).name} · ${mood(i).text} · Mastery ${s.league.rank[i]}/5</small>`
    : inLeague ? `<small>${rivalTrainingLabel()}</small>` : "";
  const bonus = h.volley ? `<small>${h.volley} · 3 targets max · twice per fight</small>` : "";
  const skill = fighterSkills(
    i,
    bonus,
    `Captain · Deal or heal ${Math.round(powers[i][2] * 100)}% of max HP`,
    true,
  );
  const chart = attributes(i, l, own);
  const shortScreen = typeof matchMedia === "function" && matchMedia("(max-height: 710px)").matches;
  const details = `<details class="fighterDetails"><summary>About ${h.name}</summary><p class="voice">“${journals[i].hello}”</p><p>${h.bio}</p>${own && heirlooms(i) ? `<p>${heirlooms(i)}/2 keepsakes · +${heirlooms(i) * 3}% HP & attack</p>` : ""}${profileNotes(i)}</details>`;
  const actions = own
    ? `<div class="fighterActions">${btn("Visit", "visit(" + i + ")")}${btn(lessonFor(i) ? "Training" : "Train", "training(" + i + ")")}${j >= 0 ? btn("Swap", "team(" + j + ")") : btn("Deploy", "deploy(" + i + ")")}${btn("Mastery", "showMastery(" + i + ")")}${btn("Coven", "team()")}</div>`
    : btn("Formation advice", "duelPlan()");
  panel(
    (own ? rarityName(i) : h.name) + " · " + arenaRole(i),
    fighterHeader(
      i,
      l,
      (own ? tierOf(i).name : "Rival") + (own && j === 0 ? " · Captain" : ""),
      statsLine,
    ) +
      (own ? finishLabel(s.finishes?.[i]) : "") +
      info +
      (own
        ? `<small style="color:${tierOf(i).color}">${variantBonus(i) ? "+" + variantBonus(i) + "% ATK · League only" : "Common · Base League ATK"}</small>`
        : "") +
      (own && s.energy[i] < staminaCap(i)
        ? btn("Restore stamina · " + s.nectar + " Nectar", "energyHub()")
        : "") +
      (own ? relicLink(i) : "") +
      actions +
      skill +
      (shortScreen
        ? `<details class="fighterDetails"><summary>Aptitudes</summary>${chart}</details>`
        : chart) +
      details,
    "profile",
    () => profile(i, enemy),
  );
}
function deploy(i) {
  panel(
    "Replace a fighter",
    '<div class="stack">' +
      s.team
        .map((id, j) => btn(heroes[id].name + " · Lv." + s.lv[id], "swap=" + j + ";replace(" + i + ")"))
        .join("") +
      "</div>",
  );
}
// Preserve the outgoing fighter's exact cell when a rested reserve joins.
function substitute(slot, id) {
  const old = s.team[slot];
  if (old == null || !s.lv[id] || (inLeague && !s.energy[id]) || s.team.includes(id)) return false;
  if (s.formation?.[old] != null) {
    s.formation[id] = s.formation[old];
    delete s.formation[old];
  }
  s.team[slot] = id;
  syncRivalLevels();
  if (s.promised === old) delete s.promised;
  return true;
}
function energySwap() {
  if (!inLeague) return;
  const roster = s.team;
  const rested = (id) => s.energy[id] > 0;
  const slot = roster.findIndex((id) => !rested(id));
  if (slot < 0) {
    closePanel();
    return;
  }
  const old = roster[slot];
  const reserves = ids.filter((id) => s.lv[id] && !roster.includes(id) && rested(id));
  const canSwap = reserves.length > 0;
  panel(
    heroes[old].name + " needs rest",
    `<small>${energyCount(old)} stamina · <span data-refill="${old}"></span></small>
 ${
   canSwap
     ? `<h3>Choose a reserve</h3><div class="restedGrid">${reserves.map((i) => `<button onclick="chooseReserve(${slot},${i})">${face(i)}<span><b>${heroes[i].name}</b><small>${arenaRole(i)} · Lv ${s.lv[i]}</small></span><strong>${icon("zap")}${energyCount(i)}</strong></button>`).join("")}</div>`
     : "<p>No rested reserves.</p>"
 }
 <div class="row">${!canSwap ? btn("Summon", "summon()") : ""}${btn("Moon Nectar · " + s.nectar, "energyHub()", !canSwap)}</div>`,
    "energy",
  );
}
function chooseReserve(slot, id) {
  if (match || modal !== "energy") return;
  if (!inLeague) return;
  if (s.energy[s.team[slot]] || !substitute(slot, id)) return;
  closePanel();
  render();
  chime([440, 660, 880]);
  if (s.team.some((i) => !s.energy[i])) return energySwap();
  toast(heroes[id].name + " deployed");
}
// Ratings project existing level, mastery, keepsake and mood effects onto five axes.
// They never feed back into stats, so a bonus is only applied once in combat.
function currentAptitudes(i, level = s.lv[i], own = true, event = false) {
  const spirit = own && s.lv[i] ? mood(i) : { attack: 1, hp: 1, name: "Steady" };
  const base = event ? Math.max(0, level - 1) * 9 : level;
  const { mastery, keepsakes } = event ? { mastery: 0, keepsakes: 0 } : fighterTraining(i, own, inLeague);
  const bonuses = [
    spirit.attack,
    spirit.attack,
    (spirit.attack + spirit.hp) / 2,
    spirit.attack,
    spirit.hp,
    1,
  ];
  const scores = aptitudes[i].map((v, k) =>
    Math.min(100, Math.round((5 * v + base + mastery + keepsakes * 2) * bonuses[k])),
  );
  return { scores, spirit };
}
function attributes(i, level = s.lv[i], own = true, event = false) {
  const { scores, spirit } = currentAptitudes(i, level, own, event);
  const [str, int, cha, force, disc, agi] = scores;
  const numbers = [str, int, cha, (force + disc) / 2, agi];
  const point = (k, r) => {
    const angle = (k * 2 * Math.PI) / 5;
    return [100 + Math.sin(angle) * r, 100 - Math.cos(angle) * r].map((x) => x.toFixed(2)).join(",");
  };
  const outline = (radius) => numbers.map((_, k) => point(k, radius)).join(" ");
  const tips = numbers.map((n, k) => point(k, n * 0.88));
  return `<section class="aptitudes" style="--accent:${heroes[i].color}"><svg viewBox="0 0 200 200" role="img" aria-label="Five-point aptitude chart">
 <g fill="none" stroke="#b6c6f947">${[22, 44, 66, 88].map((r) => `<polygon points="${outline(r)}"/>`).join("")}
 <polygon points="${[0, 2, 4, 1, 3].map((k) => point(k, 88)).join(" ")}" stroke="var(--accent)" opacity=".55"/>
 ${numbers.map((_, k) => `<path d="M100,100 L${point(k, 88)}"/>`).join("")}</g>
 <polygon points="${tips.join(" ")}" fill="var(--accent)" fill-opacity=".34" stroke="var(--accent)" stroke-width="3"/>
 ${tips
   .map((xy, k) => {
     const [x, y] = xy.split(","),
       [labelX, labelY] = point(k, 100).split(",");
     return `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/><text x="${labelX}" y="${Number(labelY) + 5}" fill="#fff" text-anchor="middle">${k + 1}</text>`;
   })
   .join("")}</svg>
 <div><h3>Aptitudes <small>/ 100</small></h3><small>${level ? "Lv " + level + " · " + spirit.name : "Base ratings"}</small>${["Strength", "Intelligence", "Charisma", "Force · Discipline", "Agility"].map((label, k) => `<div><i>${k + 1}</i>${label}<strong>${k === 3 ? force + " · " + disc : numbers[k]}</strong></div>`).join("")}</div></section>`;
}
function scout() {
  s.bot = (s.bot + 1) % bots.length;
  let pool = ids.filter((i) => !s.team.includes(i));
  s.enemy = shuffle(pool).slice(0, s.team.length);
  syncRivalLevels(false);
  render();
}
function advice(afterFight = false) {
  let low = s.team.slice().sort((a, b) => s.lv[a] - s.lv[b])[0],
    bench = ids.find(
      (i) =>
        s.lv[i] &&
        !s.team.includes(i) &&
        stats(i).power > stats(low).power &&
        (!inLeague || s.energy[i]),
    );
  return (
    (!s.team.some(frontline)
      ? "Add melee cover. "
      : !s.team.some(medic)
        ? "Pair a healer with Sanctuary. "
        : afterFight && s.enemy.some(medic)
          ? "Send an assassin after their healer. "
          : "Cast Bastion as enemies charge spells. ") +
    (bench !== undefined
      ? "Swap " + heroes[low].name + " for " + heroes[bench].name + " to raise your power. "
      : s.lv[low] < 40
        ? "Enhance " +
          heroes[low].name +
          " for +" +
          (stats(low, s.lv[low] + 1).power - stats(low).power) +
          " power. "
        : "Use a battle charm for +10% power.")
  );
}
function duelPlan() {
  const places = autoEnabled() ? autoFormation(s.team) : manualSlots();
  const exposed = s.team.filter((id) => !frontline(id) && formationPoint(places, places[id]).x >= .5);
  const tip = exposed.length
    ? "Drag " + exposed.map((id) => heroes[id].name).join(", ") + " to the back."
    : "Guard against assassins.";
  panel(
    inLeague ? "League formation" : "Duel formation",
    `<h3>${teamName()} · ${fmt(power())} power</h3>${chemistrySummary(s.team)}<p>${tip}</p><p>${traitText(s.team)}</p><p>${advice()}</p>` +
      btn("Edit team", "team()") +
      btn("Plan positions", inLeague ? "closePanel()" : "go(false)", true),
  );
}
function compare() {
  let diff = power() - power(true);
  panel(
    "Team matchup",
    '<div class="row between"><h3>' +
      teamName() +
      "</h3><h3>" +
      bots[s.bot] +
      "</h3></div>" +
      `<div class="row between"><strong>${chemistryScore(s.team)}/100</strong> Chemistry <strong>${chemistryScore(s.enemy)}/100</strong></div>` +
      s.team
        .map((i, j) => {
          let o = s.enemy[j];
          return (
            '<div class="row between item"><span>' +
            heroes[i].name +
            " · " +
            stats(i).power +
            "</span><small>" +
            arenaRole(i) +
            " / " +
            arenaRole(o) +
            "</small><span>" +
            stats(o, s.levels[j], false).power +
            " · " +
            heroes[o].name +
            "</span></div>"
          );
        })
        .join("") +
      '<div class="row between"><strong>' +
      fmt(power()) +
      (s.boost ? " (+10%)" : "") +
      "</strong><span>" +
      (diff === 0 ? "Even match" : fmt(Math.abs(diff)) + (diff > 0 ? " ahead" : " behind")) +
      "</span><strong>" +
      fmt(power(true)) +
      "</strong></div><p>" +
      advice(true) +
      "</p><small>1 battle energy" +
      (inLeague ? " + 1 stamina per fighter" : "") +
      " · " +
      streakText() +
      '</small><div class="row">' +
      btn("Edit team", "team()") +
      btn("Next bot", "scout();closePanel()") +
      btn("Rematch", "start()", true) +
      "</div>",
  );
}

function energyLink() {
  return `<button class="energyLink" onclick="energyHub()">${icon("zap")} <span data-main-energy></span> energy ${inLeague ? "<small>Moon Nectar · " + s.nectar + "</small>" : ""}${icon("chevron-right")}</button>`;
}
function energyHub() {
  if (match) return;
  const fighters = ids.filter((i) => s.lv[i]).sort((a, b) => s.energy[a] - s.energy[b]);
  const previous = modal === "energyHub" ? $("panel").scrollTop : 0;
  panel(
    "Energy",
    `<section class="energySummary">
    <div class="row between"><b>${icon("zap")} <span data-main-energy></span> battle energy</b><small data-refill="-1"></small></div>
    <progress aria-label="Battle energy" max="${s.mainEnergy > 20 ? 40 : 20}" value="${s.mainEnergy}"></progress>
    <small>${s.mainEnergy ? "1 per fight" : "Out of battle energy"} · +1 every 10 min · 2h away → cap 40</small>
  </section>
  <h3>League stamina</h3><div class="row between"><b>Moon Nectar ×${s.nectar}</b><button class="btn" onclick="buyNectar()" ${s.gold < supplies[0][1] ? "disabled" : ""}>Buy 1 · ${coin} ${supplies[0][1]}</button></div>
  <small>${coin} ${fmt(s.gold)} · +1 stamina per 20 min or 1 Nectar</small>
  <div class="staminaList">${fighters.map((i) => `<div>${face(i)}<span><b>${rarityName(i)}</b><small data-refill="${i}"></small></span><strong>${energyCount(i)}</strong><button class="btn" aria-label="Use 1 Nectar for ${heroes[i].name}" onclick="useNectar(${i})" ${!s.nectar || s.energy[i] >= staminaCap(i) ? "disabled" : ""}>Use 1</button></div>`).join("")}</div>`,
    "energyHub",
    energyHub,
  );
  $("panel").scrollTop = previous;
}
function buyNectar() {
  if (modal !== "energyHub" || !stockNectar()) return;
  save();
  energyHub();
  uiCue("coin");
}
function useNectar(id) {
  if (match || modal !== "energyHub" || !ids.includes(id) || !s.lv[id]) return;
  checkEnergy();
  if (!s.nectar || s.energy[id] >= staminaCap(id)) return;
  s.nectar--;
  s.energy[id]++;
  clampStamina(id);
  save();
  energyHub();
  if (inWar && !war) paintWar();
  uiCue("coin");
}

// Locked fighters are collection links, never candidates for the active lineup.
function missingFighters() {
  if (match || inWar) return "";
  const missing = ids.filter(i => !s.lv[i]);
  if (!missing.length) return "";
  const owned = ids.length - missing.length;
  return `<section class="missingFighters">
    <h3>To recruit <small>${owned}/${ids.length} owned</small></h3>
    <small>${icon("sparkles")} ${s.pendingPack ? "Finish your pack to unlock Star Forge." : "Choose a fighter to view in Star Forge."}</small>
    <div>${missing.map(i => {
      const name = heroes[i].name;
      const detail = s.pendingPack ? "Resume pack" : forgeOffer(i).price + " dust";
      return `<button onclick="${s.pendingPack ? "summon()" : "starForge(" + i + ")"}"
          aria-label="${name}, missing · ${s.pendingPack ? detail : "Star Forge · " + detail}">
        <span aria-hidden="true">${sprite(i)}${icon("lock")}</span>
        ${name}<small>${detail}</small>
      </button>`;
    }).join("")}</div>
  </section>`;
}
