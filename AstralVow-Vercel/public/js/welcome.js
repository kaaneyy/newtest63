// Lyra's field guide uses the actual roster, team name and League entry points.
function welcome(step = 0) {
  if (match || inLeague || inWar) return;
  const named = !!s.teamName;
  const steps = ["Your coven", "Formation", "Battle signals"];
  const intro = [
    "I’m Lyra, your star mage. You lead our coven. What should the herald call us?",
    "Kaia can hold the front while I cast from behind her. Tap our portraits to try the two positions.",
    "Watch the blue team. We fight on our own. You can change the outcome with a well-timed field.",
  ];
  const title =
    step === 0 && named
      ? "Welcome back, Master Sorcerer. Let’s get " + teamName() + " ready for battle."
      : intro[step];
  let content;
  if (!step) {
    content = named
      ? btn("Learn formations", "welcome(1)", true)
      : `<form class="renameForm lessonName" onsubmit="event.preventDefault();foundCoven()">
   <label for="covenName">Name your coven</label>
   <input id="covenName" autocomplete="off" required maxlength="18" placeholder="Silver Horizon">
   <button class="btn gold">Continue</button>
   <small>First name free · Later changes cost ${fmt(renameCost)} gold</small><small role="alert" id="nameError"></small></form>
   <button class="later" onclick="welcome(1)">Name it later in Settings</button>`;
  } else if (step === 1) {
    content = `<div class="practicePair"></div><p id="lessonHint" role="status"></p>${btn("Learn battle signals", "welcome(2)", true)}`;
  } else {
    content = `<div class="signals"><div><b>Gold</b>Signature spell charging</div><div><b>Violet</b>Captain POW! charges from damage and healing, once per team</div><div><b>Cards</b>Tap one to boost allies in the highlighted area for 5 seconds</div></div>
  <p>Complete three League matches to open Quick Duel and tournaments. Find your free daily summon in Town.</p>
  ${btn("Plan a League match", "closePanel();enterLeague()", true)}${btn("Explore Town", "openMap()")}`;
  }
  panel(
    "Field guide",
    `<section class="guideCard"><div class="guideHero">${face(0)}<div><small>LYRA   /   ${step + 1} OF 3</small><h2>${steps[step]}</h2></div></div><p>${title}</p>${content}
 <button class="later" onclick="closePanel()">Skip guide</button></section>`,
    "guide" + step,
    () => welcome(step),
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
    ? "That’s it! In planning, drag us into place or switch on Auto to arrange us by role."
    : "I’m exposed at the front. Swap us so Kaia can protect me.";
  if (correct) chime([523, 659, 784]);
}
