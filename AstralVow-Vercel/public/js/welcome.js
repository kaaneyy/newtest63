// Lyra's field guide uses the actual roster, team name and League entry points.
function welcome(step = 0, rewards = []) {
  if (match || inLeague || inWar) return;
  const named = !!s.teamName;
  const steps = ["Your coven", "Formation", "Battle signals"];
  const intro = [
    "I’m Lyra. You lead our coven.",
    "Kaia guards the front. I cast from the back.",
    "We’re blue. You cast fields.",
  ];
  const title = step === 0 && named ? "Welcome back, " + teamName() + "!" : intro[step];
  let content;
  if (!step) {
    content = named
      ? btn("Learn formations", "welcome(1)", true)
      : `<form class="renameForm lessonName" onsubmit="event.preventDefault();foundCoven()">
   <label for="covenName">Name your coven</label>
   <input id="covenName" autocomplete="off" required maxlength="18" placeholder="Silver Horizon">
   <button class="btn gold">Continue</button>
   <small>Free · Renames ${fmt(renameCost)} gold</small><small role="alert" id="nameError"></small></form>
   <button class="later" onclick="welcome(1)">Name later</button>`;
  } else if (step === 1) {
    content = `<div class="practicePair"></div><p id="lessonHint" role="status"></p>${btn("Next", "welcome(2)", true)}`;
  } else {
    content = `${guideSummonCard(rewards)}<div class="signals"><div><b>${icon("star")} Gold</b>Spell charge</div><div><b>${icon("zap")} Violet</b>Captain POW! · 1 per team</div><div><b>${icon("wand-sparkles")} Cards</b>2 casts · 5s effect · 20s cooldown</div></div>
  ${globalThis.onlineArena ? "<p>Solo battles are separate from online League and Cups.</p>" : s.league.qualified ? "" : "<p>3 League matches unlock all modes.</p>"}
  ${globalThis.onlineArena ? btn(icon("book-open") + " Play story", "openCampaign()", true) : btn(icon("shield") + " Play League", "closePanel();enterLeague()", true)}${btn(icon("map-pin") + " Visit Town", "openMap()")}`;
  }
  panel(
    "Field guide",
    `<section class="guideCard"><progress class="guideProgress" aria-label="Tutorial step" value="${step + 1}" max="3"></progress><div class="guideHero">${face(0)}<div><small>LYRA · ${step + 1}/3</small><h2>${steps[step]}</h2></div></div><p>${title}</p>${content}
</section>`,
    "guide" + step,
    () => welcome(step, rewards),
  );
  if (step === 1) tryPositions(false);
}
function foundCoven() {
  if (modal !== "guide0" || s.teamName) return;
  const error = nameTeam($("covenName").value);
  if (error) {
    $("nameError").textContent = error;
    return;
  }
  render();
  chime([440, 659, 880]);
  welcome(1);
}
function tryPositions(correct) {
  if (modal !== "guide1") return;
  document.querySelector(".practicePair").innerHTML = (correct ? [0, 1] : [1, 0])
    .map(
      (id, k) =>
        `<button onclick="tryPositions(${!correct})"><small>${k ? "FRONT" : "BACK"}</small>${face(id)}${heroes[id].name}</button>`,
    )
    .join("");
  $("lessonHint").textContent = correct
    ? "Correct! Drag or use Auto in battle prep."
    : "Tap either portrait to swap.";
  if (correct) chime([523, 659, 784]);
}

// The tutorial spends the regular daily draw only on an explicit tap.
// Showing the receipt inline keeps both exits available without a pack detour.
function guideSummonCard(rewards) {
  if (rewards.length) {
    return `<div id="guideReward" role="status" tabindex="-1">
      ${rewards.map(card => `<div class="guideSummon">
        ${face(card.id, "", card.finish || 0)}
        <div><b>${rarityName(card.id, card.awakened ? 3 : card.tier)}</b>${finishLabel(card.finish)}
        <small>${card.bonus ? "Bonus · " : ""}${card.result}</small></div>
      </div>`).join("")}
    </div>`;
  }
  if (s.pendingPack || !globalThis.dailyReady?.()) return "";
  return `<div class="guideSummon">
    ${icon("sparkles")}
    <div><b>Today’s free summon</b>
      <small>${s.team.length < 3 ? "A third recruit unlocks 3v3. " : ""}</small></div>
    <button class="btn" onclick="guideSummon()">Summon free</button>
  </div>`;
}
function guideSummon() {
  if (modal !== "guide2" || match || inWar || inLeague || s.pendingPack || !dailyReady()) return;
  const rewards = drawSummons(1, true);
  if (!rewards.length) return;
  render();
  welcome(2, rewards);
  $("guideReward")?.focus?.();
}
