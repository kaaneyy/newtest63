// Only permanent levels open the archive. Store read receipts, never a second copy of unlocks.
const vaultLevels = [1, 5, 12];
function vaultLevelNotice(i) {
  return vaultLevels.includes(s.lv[i]) ? " · Vault record unlocked" : "";
}
function vaultOpenCount(i) {
  return vaultLevels.filter((level) => s.lv[i] >= level).length;
}
function vaultUnread(i) {
  return vaultLevels.filter((level, k) => s.lv[i] >= level && !s.friends[i].readVault?.[k]).length;
}
function vaultDoor(owned) {
  const fresh = sum(owned.map(vaultUnread));
  return `<button class="vaultDoor" onclick="openVault()">
    <span>${icon("book-open")} Vault</span>
    <small>${fresh ? fresh + " unread" : "The Thirteenth Bell"} ${icon("chevron-right")}</small>
  </button>`;
}
function openVault() {
  const owned = ids.filter((i) => s.lv[i]);
  const records = sum(owned.map(vaultOpenCount));
  const shelves = owned
    .map((i) => {
      const unread = vaultUnread(i);
      return `<button class="vaultFolio" onclick="vaultShelf(${i})" style="--ink:${heroes[i].color}">
      ${face(i)}<span><b>${heroes[i].name}</b>
      <small>${vaultOpenCount(i)} / 3 found</small></span>
      ${unread ? `<em aria-label="${unread} unread">${unread}</em>` : icon("chevron-right")}
    </button>`;
    })
    .join("");
  panel(
    "Vault",
    `<div class="vaultCover"><small>Moonveil archives · ${records} / ${vaultLevels.length * ids.length}</small>
    <h3>The Thirteenth Bell</h3></div>
    <p class="vaultLead">On fog nights, count the strokes after midnight. The last one comes from Lantern Row, a street the harbor swallowed.</p>
    <div class="vaultShelves">${shelves}</div>`,
    "vault",
    openVault,
  );
}
function vaultShelf(i) {
  if (!s.lv[i]) return;
  const lore = vaultLore[i];
  const records = lore.entries
    .map((entry, k) => {
      const locked = s.lv[i] < vaultLevels[k];
      const label = locked ? "Sealed until Lv " + vaultLevels[k] : entry.title;
      return `<button class="vaultSpine" ${locked ? "disabled" : `onclick="vaultRead(${i},${k})"`}>
      <span>${["I", "II", "III"][k]}</span><span><small>${entry.kind}</small><b>${label}</b></span>
      ${locked ? icon("lock") : s.friends[i].readVault?.[k] ? icon("chevron-right") : "<em>New</em>"}
    </button>`;
    })
    .join("");
  const ties = ["ally", "rival"]
    .map((key) => {
      const j = lore[key];
      const score = relation(i, j);
      const current =
        s.lv[j] && s.pairs?.[pairKey(i, j)] != null
          ? `<small>Affinity ${score > 0 ? "+" : ""}${score}</small>`
          : "";
      return `<section><strong>${icon(key === "ally" ? "shield" : "swords")}${key === "ally" ? "Ally" : "Rival"} · ${heroes[j].name}${current}</strong>
      <p>${lore[key + "Note"]}</p></section>`;
    })
    .join("");
  panel(
    "Vault",
    `<div class="vaultByline">${face(i)}<span>${heroes[i].name} · Lv ${s.lv[i]}<small>${journals[i].role}</small></span></div>
    <div class="vaultBindings">${records}</div>
    <div class="vaultTies">${ties}</div>`,
    "vaultShelf",
    () => vaultShelf(i),
  );
}
function vaultRead(i, k) {
  if (!s.lv[i] || !Number.isInteger(k) || k < 0 || k >= vaultOpenCount(i)) return;
  const entry = vaultLore[i].entries[k];
  const read = (s.friends[i].readVault ??= []);
  if (!read[k]) {
    read[k] = true;
    save();
    chime([392, 587, 784]);
  }
  panel(
    heroes[i].name,
    `<article class="vaultPaper">
    <div class="vaultSeal">${icon("moon")}</div>
    <div class="vaultKind">${entry.kind}</div>
    <h3>${entry.title}</h3>
    <p>${entry.text}</p>
    <div class="vaultEnd">Moonveil · ${["I", "II", "III"][k]}</div>
    </article>
    ${k + 1 < vaultOpenCount(i) ? btn("Next record " + icon("chevron-right"), `vaultRead(${i},${k + 1})`) : btn("Return to " + heroes[i].name + "’s records", "gameBack()")}`,
    "vaultRead",
    () => vaultRead(i, k),
  );
}
