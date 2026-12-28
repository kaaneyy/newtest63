// Each fighter practices her own targeting rule. The three candidates are
// shuffled on every cast and use the same portraits as the live arena.
const drills = [
  ["Blast the largest enemy cluster.", "rivals", "sparkles", true],
  ["Cut through the weakest armor.", "armor", "sword", false],
  ["Heal the ally with the least health.", "HP", "heart", false],
  ["Drain the rival with the most health.", "HP", "moon", true],
  ["Freeze the caster closest to casting.", "charge", "zap", true],
  ["Shield the ally facing the most strikes.", "strikes", "shield", true],
  ["Hit the farthest target with sunlight.", "paces", "target", true],
  ["Sing to the group with the most wounds.", "wounds", "heart", true],
  ["Dive onto the weakest rival.", "HP", "swords", false],
  ["Aim for the rival with the strongest attack.", "ATK", "target", true],
  ["Shield the ally with the lowest share of health remaining.", "HP left", "shield", false],
  ["Heal the ally with the lowest percentage of health left.", "HP left", "heart", false],
];
let practice = null;
function trainingWave(id) {
  const [, unit, , high] = drills[id];
  const pool = shuffle(ids.filter((i) => i !== id));
  const small = ["rivals", "strikes", "wounds"].includes(unit);
  const choices = shuffle(
    [0, 1, 2].map((i) => ({
      id: pool[i],
      value: small
        ? 1 + 2 * i + Math.floor(Math.random() * 2)
        : 10 + i * 30 + Math.floor(Math.random() * 20),
    })),
  );
  const best = (high ? Math.max : Math.min)(...choices.map((o) => o.value));
  return { choices, target: choices.findIndex((o) => o.value === best) };
}
function bonusReps(id) {
  const a = s.friends[id];
  if (!a.trained || now() - a.trained >= day) return 5;
  return a.bonusReps || 0;
}
function awardPractice(id) {
  if (!s.lv[id] || s.lv[id] >= 40) return 0;
  const a = s.friends[id],
    left = bonusReps(id);
  if (left === 5) a.trained = now();
  a.bonusReps = Math.max(0, left - 1);
  const gained = left ? 20 : 5;
  a.xp = (a.xp || 0) + gained;
  if (a.xp >= 100) {
    a.xp -= 100;
    a.runes = (a.runes || 0) + 1;
  }

  return gained;
}
function training(id = s.team[0]) {
  if (match || inWar || !s.lv[id]) return;
  practice = { id, hits: 0, reps: 0, earned: 0, startLevel: s.lv[id], ...trainingWave(id) };
  openPractice();
}
function openPractice() {
  panel("Training Grounds", '<div id="trainingRoom"></div>', "training", openPractice);
  showPractice();
}
function showPractice() {
  const room = $("trainingRoom");
  if (!room || modal !== "training") return;
  const { id, hits, reps, choices, earned, startLevel } = practice;
  const hero = heroes[id],
    a = s.friends[id],
    lv = s.lv[id],
    max = lv >= 40,
    done = reps === 5;
  const [cue, unit, ic] = drills[id],
    left = bonusReps(id);
  const current = stats(id),
    next = stats(id, Math.min(lv + 1, 40)),
    r = s.league.rank[id],
    cost = r + 1;
  const active = practice.busy ? "disabled" : "";
  room.style.setProperty("--hue", hero.color);
  const chartOpen = room.querySelector(".trainingChart")?.open;
  room.innerHTML = `<div class="trainingRoster">${ids
    .filter((i) => s.lv[i])
    .map(
      (i) =>
        `<button aria-pressed="${id === i}" onclick="training(${i})" ${active}>${face(i)}<b>${heroes[i].name}</b><small>Lv ${s.lv[i]}</small></button>`,
    )
    .join("")}</div>
 <section class="practiceStage">
 <div class="practiceActor">${sprite(id)}</div>
 <div class="drillStats"><small>${arenaRole(id)} · League Lv ${lv}</small><h3>${hero.name}</h3>
 <div class="xpRail"><i style="width:${max ? 100 : a.xp || 0}%"></i></div>
 <strong>${max ? "Maximum level" : (a.xp || 0) + " / 100 XP"}</strong>
 <div>${icon("heart")} ${current.hp}${max ? "" : " → " + next.hp} HP</div>
 <div>${icon("sword")} ${current.atk}${max ? "" : " → " + next.atk} ATK</div></div>
 </section>
 <div class="practiceHead"><b>${icon(ic)} ${hero.skill}</b><small>${done ? "Set complete" : "Cast " + (reps + 1) + " / 5"} · ${hits} hits</small></div>
 ${
   done
     ? `<div class="drillResult"><strong>${hits}/5 · +${earned} XP${lv > startLevel ? " · Level up!" : practice.runeEarned ? " · +1 personal rune" : ""}</strong>
 <p>${lv > startLevel ? hero.name + " · Lv " + startLevel + " → " + lv : hero.desc} Best set · ${a.bestDrill || 0}/5</p>
 ${btn("Practice again", "training(" + id + ")", true)}</div>`
     : `<p class="practiceCue" aria-live="polite">${cue}</p>
 <div class="targets">${choices.map((o, j) => `<button class="drillTarget" onclick="castPractice(${j})"><span>${face(o.id)}</span><b>${o.value}${unit === "charge" || unit === "HP left" ? "%" : ""} ${unit}</b><i style="--pct:${(o.value / (["rivals", "strikes", "wounds"].includes(unit) ? 6 : 100)) * 100}%"></i></button>`).join("")}</div>
 <small class="practiceFeedback" role="status">${max ? "Practice at full power" : left ? left + " daily boosts left · +20 XP per hit" : "Extra practice · +5 XP per hit"} · No energy cost</small>`
 }
 <div class="drillFoot runeActions"><div><b>${a.runes || 0} personal · ${s.shards} shared</b><small>100 XP earns 1 personal rune</small></div>
 ${levelButton(id)}
 <button class="btn" ${r >= 5 || runeCount(id) < cost || active ? "disabled" : ""} onclick="trainAbility(${id})">${r >= 5 ? "Max rank" : "Rank " + r + "/5 · " + cost + (cost === 1 ? " rune" : " runes")}</button></div>
 <details class="trainingChart" ${chartOpen ? "open" : ""}><summary>View aptitudes · Lv ${lv} · ${mood(id).name}</summary>${attributes(id)}</details>
 <small class="trainingHint">Personal runes are spent first. Levels and ability ranks apply in League and Quick Duel.</small>`;
  const selected = room.querySelector('[aria-pressed="true"]');
  const rail = room.querySelector(".trainingRoster");
  rail.scrollLeft = selected.offsetLeft - (rail.clientWidth - selected.offsetWidth) / 2;
}
function castPractice(j) {
  const p = practice;
  if (modal !== "training" || !p || p.busy || p.reps >= 5 || !p.choices[j]) return;
  const room = $("trainingRoom"),
    buttons = room.querySelectorAll(".drillTarget");
  p.busy = true;
  room.querySelectorAll(".runeActions .btn, .trainingRoster button").forEach((b) => (b.disabled = true));
  const hit = j === p.target,
    before = s.friends[p.id].runes || 0;
  const gained = hit ? awardPractice(p.id) : 0;
  p.earned += gained;
  p.reps++;
  p.hits += Number(hit);
  const a = s.friends[p.id];
  if (p.reps === 5) a.bestDrill = Math.max(a.bestDrill || 0, p.hits);
  const earnedRune = (a.runes || 0) > before;
  if (earnedRune) p.runeEarned = true;
  save();
  buttons.forEach((button, index) => {
    button.disabled = true;
    button.classList.toggle("directHit", index === p.target);
    button.classList.toggle("missed", index === j && !hit);
  });
  const feedback = room.querySelector(".practiceFeedback");
  feedback.textContent = hit
    ? earnedRune
      ? "Personal rune earned!"
      : gained
        ? "Good cast · +" + gained + " XP"
        : "Perfect cast"
    : "Aim for " + p.choices[p.target].value + " " + drills[p.id][1];
  if (hit) {
    sample([2, 5, 7, 10, 11].includes(p.id) ? "bloom" : "steel", 0.45, 1.3);
    chime(earnedRune ? [440, 659, 880, 1319] : [440, 554 + p.hits * 50]);
  } else tone(160, 0.12, "triangle", 0.09, 110);
  if (s.motion) {
    const actor = room.querySelector(".practiceActor"),
      from = actor.getBoundingClientRect(),
      to = buttons[j].getBoundingClientRect();
    const spark = document.createElement("i");
    spark.className = "practiceShot";
    room.append(spark);
    const area = room.getBoundingClientRect();
    const x = from.left + from.width * 0.64 - area.left,
      y = from.top + from.height * 0.45 - area.top;
    const dx = to.left + to.width / 2 - area.left - x,
      dy = to.top + to.height * 0.42 - area.top - y;
    spark.style.left = x + "px";
    spark.style.top = y + "px";
    spark.animate(
      [
        { transform: "scale(.4)" },
        { transform: "translate(" + dx + "px," + dy + "px) scale(1.5)", offset: 0.75 },
        { transform: "translate(" + dx + "px," + dy + "px) scale(3)", opacity: 0 },
      ],
      370,
    ).onfinish = () => spark.remove();
    actor.animate(
      [
        { transform: "translateX(-6%)" },
        { transform: "translateX(10%) rotate(5deg)" },
        { transform: "none" },
      ],
      340,
    );
  }
  setTimeout(
    () => {
      if (p !== practice) return;
      p.busy = false;
      Object.assign(p, trainingWave(p.id));
      showPractice();
    },
    hit ? 610 : 1050,
  );
}
