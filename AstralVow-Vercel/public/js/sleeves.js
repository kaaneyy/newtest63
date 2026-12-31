// IDs survive catalog reordering. Sleeves never participate in draw settlement.
const cardSleeves = [
  { id: "moonveil", name: "Moonveil", price: 0 },
  { id: "harbor", name: "Lantern Row", price: 1800 },
  { id: "phoenix", name: "Emberwing", price: 4200 },
  { id: "eclipse", name: "Sun Court", price: 7200 },
];
function ownsSleeve(item) {
  return !item.price || (Array.isArray(s.sleeves?.owned) && s.sleeves.owned.includes(item.id));
}
function currentSleeve() {
  return cardSleeves.find(item => item.id === s.sleeves?.active && ownsSleeve(item)) || cardSleeves[0];
}
function sleeveBack(index, item = currentSleeve()) {
  const style = item.price ? ' data-sleeve="' + item.id + '"' : "";
  return `<span class="cardBack"${style} aria-hidden="true">${item.price ? "" : icon("moon")}<b>${index+1}</b></span>`;
}
function sleeveLink() {
  const item = currentSleeve();
  return `<button class="sleeveLink" onclick="openSleeves()">
    <span class="sleeveSample">${sleeveBack(0, item)}</span>Card sleeves
    <small>${item.name}</small>${icon("chevron-right")}</button>`;
}
function openSleeves(id = currentSleeve().id) {
  if (match || inWar) return;
  const selected = cardSleeves.find(item => item.id === id);
  if (!selected) return;
  const active = currentSleeve();
  const cost = ownsSleeve(selected) ? 0 : selected.price;
  const equipped = selected === active;
  const action = equipped ? "Equipped" : cost ? "Buy & equip for " + fmt(cost) + " gold" : "Equip";
  const buttons = cardSleeves.map(item => `
    <button onclick="openSleeves('${item.id}')" aria-pressed="${item === selected}">
      <span class="sleeveSample">${sleeveBack(0, item)}</span>
      <b>${item.name}</b><small>${item === active ? "Equipped" : ownsSleeve(item) ? "Owned" : coin + fmt(item.price)}</small>
    </button>`).join("");
  panel("Card sleeves", `<section class="sleeveShop">
    <div class="sleeveShowcase">
      <span class="sleeveSample">${sleeveBack(0, selected)}</span>
      <div>
        <small>${coin}${fmt(s.gold)} gold</small>
        <h3 aria-live="polite">${selected.name}</h3>
        <button class="btn gold" aria-label="${action} · ${selected.name}" onclick="equipSleeve('${id}')" ${equipped || s.gold < cost ? "disabled" : ""}>
          ${equipped ? icon("check") + " Equipped" : cost ? "Buy & equip " + coin + fmt(cost) : "Equip"}
        </button>
        ${cost > s.gold ? `<small>${fmt(cost - s.gold)} more gold needed</small>` : ""}
      </div>
    </div>
    <div class="sleeveChoices" role="group" aria-label="Preview a card back">${buttons}</div>
  </section>`, "sleeves", () => openSleeves(id));
}
function equipSleeve(id) {
  if (match || inWar || modal !== "sleeves") return;
  const item = cardSleeves.find(item => item.id === id);
  if (!item || item === currentSleeve()) return;
  const cost = ownsSleeve(item) ? 0 : item.price;
  if (s.gold < cost) return;
  const owned = Array.isArray(s.sleeves?.owned) ? s.sleeves.owned : [];
  s.gold -= cost;
  s.sleeves = { active: id, owned: cost ? [...owned, id] : owned };
  save();
  openSleeves(id);
  uiCue("finish", 2);
}
