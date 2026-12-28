function team(slot = -1) {
  swap = slot;
  panel(
    slot === -1 ? teamName() : "Choose a replacement",
    chemistrySummary(s.team) +
      '<div class="row between"><p>' +
      (slot < 0
        ? "Your first fighter is captain. Swap her to change who casts POW!"
        : "Replacing " + heroes[s.team[slot]].name + " • Select an owned ally.") +
      '</p><small>Full refill · <span class="remain"></span></small></div><div class="grid">' +
      [...s.team, ...ids.filter((i) => !s.team.includes(i))]
        .filter((i) => s.lv[i])
        .map((i) => {
          let h = heroes[i],
            j = s.team.indexOf(i);
          return (
            '<button class="card ' +
            (j >= 0 ? "selected" : "") +
            '" onclick="' +
            (slot >= 0 ? "replace(" + i + ")" : "profile(" + i + ")") +
            '"><span class="portrait">' +
            face(i) +
            '</span><span class="badge">' +
            (j === 0 ? "Captain" : j > 0 ? arenaRole(i) : "") +
            "</span><span>" +
            h.name +
            "</span><small>" +
            "Lv." +
            s.lv[i] +
            ' · <span class="energy">' +
            icon("zap") +
            s.energy[i] +
            "/5</span>" +
            '</small><small class="origin">' +
            raceTraits(i) +
            "</small></button>"
          );
        })
        .join("") +
      '</div><div class="row">' +
      btn("Training", "training()") +
      btn("Summon", "summon()") +
      btn("Formation advice", "duelPlan()", true) +
      "</div>",
    "team",
  );
}
function replace(i) {
  if (!s.lv[i]) return toast("Summon her or earn a League promotion first");
  if (!s.energy[i]) return toast("This fighter needs energy");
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
function fighterHeader(i, level, label, statsLine) {
  return `<div class="fighterHeader" data-fighter="${i}">${face(i)}<div>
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
  const statsLine = `<span>${icon("heart")}${st.hp}</span><span>${icon("sword")}${st.atk}</span><span>${icon("swords")}${fmt(st.power)}</span>${own ? `<span>${icon("zap")}${s.energy[i]}/5</span>` : ""}`;
  const info = own
    ? `<small>${mood(i).name} · ${mood(i).text} · Mastery ${s.league.rank[i]}/5</small>`
    : "";
  const bonus = h.volley ? `<small>${h.volley} · Up to 3 targets, twice per fight</small>` : "";
  const skill = fighterSkills(
    i,
    bonus,
    `Captain · Deal or heal ${Math.round(powers[i][2] * 100)}% of max HP`,
    true,
  );
  const chart = attributes(i, l, own);
  const shortScreen = typeof matchMedia === "function" && matchMedia("(max-height: 710px)").matches;
  const details = `<details class="fighterDetails"><summary>About ${h.name} · Preferences</summary><p>${h.bio}</p>${profileNotes(i)}</details>`;
  const actions = own
    ? `<div class="fighterActions">${levelButton(i)}${btn("Visit", "visit(" + i + ")")}${btn("Train", "training(" + i + ")")}${j >= 0 ? btn("Swap", "team(" + j + ")") : btn("Deploy", "deploy(" + i + ")")}${btn("Coven", "team()")}</div>`
    : btn("Formation advice", "duelPlan()");
  panel(
    h.name + " · " + arenaRole(i),
    fighterHeader(i, l, tierOf(i).name + (own && j === 0 ? " · Captain" : ""), statsLine) +
      info +
      skill +
      (shortScreen
        ? `<details class="fighterDetails"><summary>Aptitudes · Lv ${l}</summary>${chart}</details>`
        : chart) +
      (own ? `<small>${heirlooms(i)}/2 keepsakes · +${heirlooms(i) * 3}% HP & attack</small>` : "") +
      details +
      actions,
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
function levelButton(id) {
  if (s.lv[id] >= 40) return "<small>Max level</small>";
  const n = runeCount(id);
  return n >= levelCost
    ? btn("Level up · " + levelCost + " runes (" + n + " owned)", "upgrade(" + id + ")", true)
    : btn("Get runes · " + n + "/" + levelCost, "market()", true);
}
function upgrade(i) {
  if (modal === "training" && practice?.busy) return;
  if (match || inWar || !s.lv[i] || s.lv[i] >= 40 || !spendRunes(i, levelCost)) return;
  advanceLevel(i);
  render();
  if (modal === "training") showPractice();
  else {
    const scroll = $("panel").scrollTop;
    profile(i);
    $("panel").scrollTop = scroll;
  }
  chime([440, 660, 880]);
  playVoice(i, "level-up");
  toast(heroes[i].name + " reached level " + s.lv[i]);
}
// Preserve the outgoing fighter's exact cell when a rested reserve joins.
function substitute(slot, id) {
  const old = s.team[slot];
  if (old == null || !s.lv[id] || !s.energy[id] || s.team.includes(id)) return false;
  if (s.formation?.[old] != null) {
    s.formation[id] = s.formation[old];
    delete s.formation[old];
  }
  s.team[slot] = id;
  if (s.promised === old) delete s.promised;
  return true;
}
function energySwap() {
  const club = inWar ? me() : null,
    roster = club ? club.board : s.team;
  const rested = (id) => (club ? canField(id) : s.energy[id] > 0);
  const slot = roster.findIndex((id) => !rested(id));
  if (slot < 0) {
    closePanel();
    return;
  }
  const old = roster[slot];
  const reserves = ids.filter(
    (id) => (club ? club.tiers[id] : s.lv[id]) && !roster.includes(id) && rested(id),
  );
  const canSwap = old !== club?.leader && reserves.length > 0;
  panel(
    "Rest needed",
    `<p>${heroes[old].name} is out of energy. Full refill in <span class="remain"></span>.</p>
 ${
   canSwap
     ? `<h3>Replace ${heroes[old].name}</h3><div class="restedGrid">${reserves.map((i) => `<button onclick="chooseReserve(${slot},${i})">${face(i)}<span><b>${heroes[i].name}</b><small>${arenaRole(i)} · Lv ${club ? club.tiers[i] : s.lv[i]}</small></span><strong>${icon("zap")}${club?.tiers[i] && war.paid.includes(i) ? "Ready" : s.energy[i] + "/5"}</strong></button>`).join("")}</div>`
     : "<p>" +
       (old === club?.leader
         ? "Your captain needs to recharge."
         : "No rested reserves. " +
           (club ? "Draft a fighter or restore energy." : "Summon a fighter or restore energy.")) +
       "</p>"
 }
 <div class="row">${btn("Back", "closePanel()")}${!club && !canSwap ? btn("Summon", "summon()") : ""}${btn("Moon Nectar", (club ? "leaveWar();" : "") + "market()", !canSwap)}</div>`,
    "energy",
  );
}
function chooseReserve(slot, id) {
  if (match || modal !== "energy") return;
  if (inWar) {
    if (
      !me().tiers[id] ||
      !canField(id) ||
      me().board.includes(id) ||
      canField(me().board[slot]) ||
      me().board[slot] === me().leader
    )
      return;
    swapWar(id, slot);
    if (me().board.some((i) => !canField(i))) energySwap();
  } else {
    if (s.energy[s.team[slot]] || !substitute(slot, id)) return;
    closePanel();
    render();
    chime([440, 660, 880]);
    if (s.team.some((i) => !s.energy[i])) return energySwap();
  }
  toast(heroes[id].name + " deployed");
}
// Ratings project existing level, mastery, keepsake and mood effects onto five axes.
// They never feed back into stats, so a bonus is only applied once in combat.
function currentAptitudes(i, level = s.lv[i], own = true, event = false) {
  const spirit = own && s.lv[i] ? mood(i) : { attack: 1, hp: 1, name: "Steady" };
  const base = event ? Math.max(0, level - 1) * 9 : level;
  const mastery = own && !event ? s.league.rank[i] : 0;
  const relics = own && !event ? heirlooms(i) : 0;
  const bonuses = [
    spirit.attack,
    spirit.attack,
    (spirit.attack + spirit.hp) / 2,
    spirit.attack,
    spirit.hp,
    1,
  ];
  const scores = aptitudes[i].map((v, k) =>
    Math.min(100, Math.round((5 * v + base + mastery + relics * 2) * bonuses[k])),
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
  s.levels = s.enemy.map(() =>
    Math.min(
      rivalLevelLimit(),
      Math.max(7, 11 + Math.floor((s.rating - 1000) / 90) + pick([-2, 0, 1, 2, 3])),
    ),
  );
  render();
}
function advice(afterFight = false) {
  let low = s.team.slice().sort((a, b) => s.lv[a] - s.lv[b])[0],
    bench = ids.find(
      (i) => s.lv[i] && !s.team.includes(i) && stats(i).power > stats(low).power && s.energy[i],
    );
  return (
    (!s.team.some(frontline)
      ? "Bring a melee fighter to protect your back line. "
      : !s.team.some(medic)
        ? "Add a healer to benefit from Sanctuary. "
        : afterFight && s.enemy.some(medic)
          ? "Try an assassin to break through to the rival healer. "
          : "Play Bastion as rivals charge their spells to protect the center. ") +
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
  const places = autoEnabled() ? arenaFormation(s.team) : manualSlots();
  const exposed = s.team.filter((id) => !frontline(id) && places[id] % 3 !== 0);
  const tip = exposed.length
    ? "Drag " +
      exposed.map((id) => heroes[id].name).join(", ") +
      " into the back column to protect them."
    : "Watch for assassins behind your back line.";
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
      "</p><small>Ranked vs bot · 1 energy each · " +
      streakText() +
      '</small><div class="row">' +
      btn("Edit team", "team()") +
      btn("Next bot", "scout();closePanel()") +
      btn("Rematch", "start()", true) +
      "</div>",
  );
}
