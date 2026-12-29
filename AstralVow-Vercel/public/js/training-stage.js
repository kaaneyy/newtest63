// The target stays at 76% of the stage width. The actor and spell effects
// share this coordinate space so a narrow phone still gets the full cast.
const dojoSpells = [
  ["bolt", "draw", "✦"], ["rush", "fire", "✧"], ["mend", "bloom", "✚"],
  ["rush", "steel", "☽"], ["bolt", "glass", "❄"], ["ward", "shock", "◇"],
  ["bolt", "fire", "☀"], ["mend", "bloom", "♫"], ["rush", "steel", "✧"],
  ["bolt", "shock", "ϟ"], ["ward", "slam", "◇"], ["mend", "bloom", "✚"],
];

function trainingStage(id) {
  const [style] = dojoSpells[id];
  const animate = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hue = heroes[id].color;
  const target = style === "mend" || style === "ward" ? "#60ffe1" : "#ff6896";
  return `<div class="dojoStage ${animate ? "dojoMotion" : ""} dojo-${style}" aria-hidden="true"
    style="--spell:${hue};--crystal:${target};--cell:${(id % 3) * 50}% ${Math.min(2, Math.floor(id / 3)) * 50}%">
    <div class="dojoView">
      <div class="dojoFoot"></div><div class="dojoFoot dojoAnchor"></div>
      <div class="dojoActor ${id >= 9 ? "dojoCoast" : ""}">
        ${sprite(id)}<span class="dojoWind"></span><span class="dojoStrike"></span>
      </div>
      <div class="dojoTarget">
        <svg viewBox="0 0 120 120" class="dojoSigil" fill="none" stroke="currentColor">
          <circle cx="60" cy="60" r="46" stroke-width="3" stroke-dasharray="2 7.634"/>
          <circle cx="60" cy="60" r="41"/>
          <path d="M60 1 67 16 60 23 53 16ZM60 119 67 104 60 97 53 104ZM1 60 16 53 23 60 16 67ZM119 60 104 53 97 60 104 67Z" fill="#fff3c5"/>
          <path d="M60 13 107 60 60 107 13 60Z"/>
        </svg>
        <svg viewBox="0 0 120 120" class="dojoGem">
          <path d="M60 24 82 56 60 96 38 56Z" fill="currentColor" stroke="#fff8e6" stroke-width="2.2"/>
          <path d="M60 24 49 56 38 56Z" fill="#fff9e9"/>
          <path d="M60 24 71 56 49 56Z" fill="#fffaed" opacity=".5"/>
          <path d="M60 96 71 56 82 56Z" fill="#401445" opacity=".82"/>
          <path d="M60 96 49 56 38 56Z" fill="#401445" opacity=".45"/>
          <path d="M60 96 49 56 71 56Z" fill="#34144f" opacity=".22"/>
          <path d="M60 37 63 54 78 56 63 59 60 79 57 59 42 56 57 54Z" fill="#fff"/>
        </svg>
      </div>
      <div class="dojoCast"></div><div class="dojoBlast"></div>
    </div>
  </div>`;
}

function trainingImpact(root, id, {hit, perfect, combo = 0}) {
  const stage = root.matches(".dojoStage") ? root : root.querySelector(".dojoStage");
  if (!stage) return;
  const [style, sound, glyph] = dojoSpells[id];
  if (hit) sample(sound, perfect ? .42 : .27, 1 + combo * .04, .16, .23, .52);
  if (!stage.classList.contains("dojoMotion") || !s.motion) return;
  const view = stage.querySelector(".dojoView");
  const actor = stage.querySelector(".dojoActor");
  const goal = stage.querySelector(".dojoTarget");
  const spell = stage.querySelector(".dojoCast");
  const burst = stage.querySelector(".dojoBlast");
  const reach = stage.clientWidth * .52;
  const rush = style === "rush";
  const miss = hit ? 0 : -stage.clientHeight * .35;
  const step = rush ? reach - stage.clientHeight * .36 : reach * .08;
  const shift = (x, y, tilt = 0) => `translate(${x}px,${y}px) rotate(${tilt}deg)`;
  const play = (el, keys, duration, delay = 0) => el.animate(keys, {duration, delay, easing:"ease-out"});
  play(actor, [
    {transform: "none"}, {transform: shift(-8, 1, -8), offset:.25},
    {transform: shift(step, rush ? miss - 8 : -4, 7), offset:.5},
    {transform: "none"}
  ], 550);
  play(actor.querySelector(".dojoWind"), [{opacity:1},{opacity:1}], 92);
  play(actor.querySelector(".dojoStrike"), [{opacity:1},{opacity:1}], 218, 92);
  play(actor.querySelector(".sprite"), [{opacity:0},{opacity:0}], 310);
  play(spell, [
    {transform:shift(0, 0)+" scale(.2)", opacity:0},
    {transform:shift(reach * .14, -5)+" scale(1)", opacity:1, offset:.3},
    {transform:shift(reach * .82, miss)+" scale(1.3)", opacity:1, offset:.72},
    {transform:shift(reach * (hit ? 1 : 1.35), miss)+" scale(.5)", opacity:0}
  ], 192, 65);
  if (!hit) return;
  const support = style === "mend" || style === "ward";
  const power = perfect ? 1.5 : 1;
  play(goal, [
    {transform:"none"}, {transform:shift(support ? 0 : 9 * power, support ? -8 : -2)+" scale(1.18)",filter:"brightness(2.1)"},
    {transform:"none"}
  ], 306, 156);
  if (perfect) play(view, [{transform:"none"},{transform:"scale(1.055)"},{transform:"none"}], 315, 116);
  burst.replaceChildren();
  for (let i = 0; i < (perfect ? 9 : 6); i++) {
    const spark = document.createElement("span");
    burst.append(spark);
    spark.textContent = i === 0 || support ? glyph : "✦";
    const theta = i * 2.4;
    const dist = i === 0 ? 0 : (30 + (i % 3) * 10) * power;
    const x = Math.cos(theta) * dist, y = Math.sin(theta) * dist - (support ? 22 : 0);
    play(spark, [
      {transform:"scale(.2)", opacity:1},
      {transform:shift(x*.65,y*.65)+" scale("+ (i ? .9 : 2.6) +")", opacity:1, offset:.36},
      {transform:shift(x,y)+" scale(.2)",opacity:0}
    ], 350, 165);
  }
  play(burst,[{transform:"scale(.15)",opacity:1},{transform:"scale("+power+")",opacity:0}],390,154);
}
