// Old seal balances remain spendable. Chests consume seals only when a prize is chosen.
function chestProgress() {
  const balance = s.battleSeals || 0;
  const claimed = s.chests?.claimed || 0;
  return { balance, claimed, ready: Math.floor(balance / sealCost), gilded: claimed % 3 === 2 };
}

function chestChoices(gilded) {
  const names = { gold: "gold", gems: "crystals", shards: gilded ? "shared runes" : "shared rune" };
  const art = { gold: coin, gems: gem, shards: itemArt(1) };
  return sealPrizes.map(({key, amount}) => ({
    amount: amount * (gilded ? 2 : 1), label: names[key], image: art[key],
  }));
}

// The moon clasp and the lid separate when the seal breaks.
function moonveilChest() {
  return `<svg class="moonChest" viewBox="0 0 160 128" aria-hidden="true">
    <ellipse cx="80" cy="114" rx="68" ry="9" fill="#100d29" opacity=".55"/>
    <g stroke="#211735" stroke-width="3" stroke-linejoin="round">
      <path fill="var(--inlay)" d="M16 60H144L138 109L130 115H30L22 109Z"/>
      <path stroke="none" fill="#170e3b" opacity=".45" d="M22 67L136 97V110H24Z"/>
      <path fill="var(--trim)" d="M17 60H32L37 106H123L128 60H143L139 109L131 115H29L21 109Z"/>
      <path stroke="var(--glint)" stroke-width="2" fill="none" d="M27 73L30 104L34 110H127L132 105L135 73"/>
      <path fill="#181538" d="M14 62L26 49H134L146 62V71H14Z"/>
      <g class="chestLid">
        <path fill="var(--inlay)" d="M14 62Q14 23 42 23H118Q146 23 146 62Z"/>
        <path stroke="none" fill="#fff" opacity=".23" d="M28 46Q35 30 43 30H117L132 45Z"/>
        <path fill="var(--trim)" d="M14 62Q14 23 42 23H51Q35 30 33 62ZM146 62Q146 23 118 23H109Q125 30 127 62Z"/>
        <rect x="12" y="56" width="136" height="13" rx="4" fill="var(--trim)"/>
        <path stroke="var(--glint)" d="M16 60H144"/>
      </g>
      <path class="chestLight" fill="var(--glint)" stroke="none" d="M22 67L0 34L50 52L41 3L79 44L105 0L102 50L160 29L138 67Z"/>
      <path fill="var(--trim)" d="M80 49L102 71L80 96L58 71Z"/>
      <path stroke="none" fill="#38234d" d="M80 54L96 71L80 89L64 71Z"/>
      <path stroke="none" fill="var(--glint)" d="M81 60A11 11 0 1 0 91 74Q76 78 81 60M86 61L88 65L92 67L88 69L86 73L84 69L80 67L84 65Z"/>
    </g>
    <path fill="var(--glint)" d="M46 76L49 83L55 86L49 89L46 96L43 89L37 86L43 83ZM114 76L117 83L123 86L117 89L114 96L111 89L105 86L111 83Z"/>
  </svg>`;
}

// Inline disclosure keeps the result, rematch actions and Cup draft in place.
function chestLink(earned = 0, expanded = false) {
  const { balance, claimed, ready, gilded } = chestProgress();
  const gain = earned === 2 ? "+2 · Captain swap" : earned ? "+1 · Match complete" : "";
  const swap = s.sealCaptain == null ? "" : " · +1 if you switch from " + heroes[s.sealCaptain].name;
  const name = gilded ? "Gilded chest" : "Moonveil chest";
  const art = moonveilChest();
  const choices = chestChoices(gilded).map(({amount, label, image}, i) =>
    `<button ${ready ? `onclick="claimChest(this,${i},${balance},${claimed})"` : "disabled"}>
      ${image}<b>+${amount}</b>${label}</button>`).join("");
  return `<details class="battleChest${ready ? " chestReady" : ""}${gilded ? " gilded" : ""}"
    data-motion="${s.motion}" ontoggle="revealChest(this)" ${expanded ? "open" : ""}>
    <summary>${art}<span>${name}
      <small>${ready ? ready + " ready · " + balance + " seals" : balance + "/" + sealCost + " seals"}</small>
      ${gain ? `<small class="chestEarned">${gain}</small>` : ""}</span>
      <span class="chestPips" aria-hidden="true">${Array.from({length: sealCost}, (_, i) =>
        `<i class="${i < balance ? "lit" : ""}"></i>`).join("")}</span>${icon("chevron-right")}</summary>
    <div class="chestInside">
      ${ready ? art : ""}
      <b>${sealCost} seals · ${ready ? "Choose one reward" : "Reward preview"}</b>
      <div class="chestChoices">${choices}</div>
      <small>${gilded ? "Gilded · Double rewards" : "Every third chest is gilded"} · ${claimed % 3 + 1}/3</small>
      <small>+1 per finished match${swap}</small>
    </div>
  </details>`;
}

function revealChest(box) {
  if (!box.open || !box.isConnected) return;
  if (box.classList.contains("chestReady") && s.sound)
    chime(box.classList.contains("gilded") ? [330, 494, 659, 831, 988] : [330, 494, 659]);
  box.scrollIntoView({block: "nearest"});
}

function openChests() {
  if (!match) panel("Battle chests", chestLink(0, true), "chests", openChests);
}

function claimChest(button, index, balance, claimed) {
  const box = button.closest(".battleChest");
  if (!box?.isConnected || !box.open) return;
  const prize = chestChoices(chestProgress().gilded)[index];
  if (!prize || !exchangeSeals(index, balance, claimed)) return;
  if (modal === "league") leagueHub();
  else box.outerHTML = chestLink();
  $("panel").querySelector(".battleChest summary").focus();
  if (s.sound) chime([523, 659, 784, 1047]);
  toast("+" + prize.amount + " " + prize.label);
}
