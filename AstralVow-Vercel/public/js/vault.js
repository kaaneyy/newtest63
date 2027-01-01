// Only permanent levels open the archive. Store read receipts, never a second copy of unlocks.
const vaultLevels = [1, 5, 12, 20];
const volumeNumbers = ["I", "II", "III", "IV"];
function vaultLevelNotice(i) {
  return vaultLevels.includes(s.lv[i]) ? " · Vault record unlocked" : "";
}
function vaultOpenCount(i) {
  if (isAway(i)) return 0;
  return vaultLevels.filter((level) => s.lv[i] >= level).length;
}
function vaultUnread(i) {
  if (isAway(i)) return 0;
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
      return `<button class="vaultFolio" ${awayLock(i)} onclick="vaultShelf(${i})" style="--ink:${heroes[i].color}">
      ${face(i)}<span><b>${rarityName(i)}</b>
      <small>${vaultOpenCount(i)} / ${vaultLevels.length} found</small></span>
      ${unread ? `<em aria-label="${unread} unread">${unread}</em>` : icon("chevron-right")}
    </button>`;
    })
    .join("");
  panel(
    "Vault",
    `<div class="vaultCover"><small>Moonveil archives · ${records} / ${vaultLevels.length * ids.length}</small>
    <h3>The Thirteenth Bell</h3></div>
    <details class="plateAlbum" open><summary>Harbor inquiry · 4 photographs</summary>
    <div>${harborPlates.map(plateLink).join("")}</div></details>
    <p class="vaultLead">The thirteenth stroke comes from drowned Lantern Row. Siege records open at Lv 20.</p>
    <div class="vaultShelves">${shelves}</div>`,
    "vault",
    openVault,
  );
}
function vaultShelf(i) {
  if (!s.lv[i] || isAway(i)) return;
  const lore = vaultLore[i];
  const records = lore.entries
    .map((entry, k) => {
      const locked = s.lv[i] < vaultLevels[k];
      const label = locked ? "Sealed until Lv " + vaultLevels[k] : entry.title;
      return `<button class="vaultSpine" ${locked ? "disabled" : `onclick="vaultRead(${i},${k})"`}>
      <span>${volumeNumbers[k]}</span><span><small>${entry.kind}</small><b>${label}</b></span>
      ${locked ? icon("lock") : s.friends[i].readVault?.[k] ? icon("chevron-right") : "<em>New</em>"}
    </button>`;
    })
    .join("");
  const readCount = vaultLevels.filter((_, k) => s.friends[i].readVault?.[k]).length;
  const uncovered = readCount === vaultLevels.length;
  const ties = warTies[i]
    .map(({ id: j, note, sign }) => {
      const record = lore.rivalRecords[j];
      const revealed = sign > 0 || s.friends[i].readVault?.[record - 1];
      const score = relation(i, j);
      const current = s.lv[j] ? `<small>Affinity ${score > 0 ? "+" : ""}${score}</small>` : "";
      return `<section class="${sign > 0 ? "allied" : "opposed"}"><strong>${icon(sign > 0 ? "shield" : "swords")}${sign > 0 ? "Ally" : "Rival"} · ${heroes[j].name}${current}</strong>
      ${revealed ? `<p>${note}</p>` : `<small>${icon("lock")} Parchment ${volumeNumbers[record - 1]}</small>`}</section>`;
    })
    .join("");
  panel(
    "Vault",
    `<div class="vaultByline">${face(i)}<span>${rarityName(i)} · Lv ${s.lv[i]}<small>${lore.warTitle}</small></span></div>
    <blockquote class="warOath">${uncovered ? `“${lore.oath}”` : `${icon("lock")} Read all four parchments to uncover her oath · ${readCount}/4`}</blockquote>
    <div class="vaultBindings">${records}</div>
    <div class="vaultTies"><small>Team ATK · Ally +4% · Rival −4%</small>${ties}</div>`,
    "vaultShelf",
    () => vaultShelf(i),
  );
}
function vaultRead(i, k) {
  if (!s.lv[i] || !Number.isInteger(k) || k < 0 || k >= vaultOpenCount(i)) return;
  globalThis.recordDaily?.("read", i);
  const entry = vaultLore[i].entries[k];
  const photo = harborPlates.findIndex(plate =>
    plate.witnesses.some(([id, record]) => id === i && record === k));
  const discovery = warTies[i].find(
    (tie) => tie.sign < 0 && vaultLore[i].rivalRecords[tie.id] === k + 1,
  );
  const read = (s.friends[i].readVault ??= []);
  const completes = !read[k] && vaultLevels.every((_, index) => index === k || read[index]);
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
    ${photo < 0 ? "" : plateLink(harborPlates[photo], photo)}
    ${discovery ? `<aside class="vaultDiscovery"><b>Rival · ${heroes[discovery.id].name}</b><p>${discovery.note}</p></aside>` : ""}
    <div class="vaultEnd">Moonveil · ${volumeNumbers[k]}</div>
    </article>
    ${completes ? btn("Oath revealed", "gameBack()", true) : k + 1 < vaultOpenCount(i) ? btn("Next record " + icon("chevron-right"), `vaultRead(${i},${k + 1})`) : btn("Return to " + heroes[i].name + "’s records", "gameBack()")}`,
    "vaultRead",
    () => vaultRead(i, k),
  );
}

function plateLink(plate, index) {
  return `<button class="plateLink" onclick="openPlate(${index})">
    <img src="assets/archive/${plate.image}.webp" width="1536" height="1024" alt="">
    <span>${volumeNumbers[index]} · ${plate.title}</span></button>`;
}

function openPlate(index) {
  const plate = harborPlates[index];
  if (!Number.isInteger(index) || !plate) return;
  const accounts = plate.witnesses.map(([id, k, text], n) => {
    const record = k < vaultOpenCount(id)
      ? btn(vaultLore[id].entries[k].title + " " + icon("chevron-right"), `vaultRead(${id},${k})`)
      : `<small>${icon("lock")} ${heroes[id].name} · Lv ${vaultLevels[k]}</small>`;
    return `<details ${n === 0 ? "open" : ""}>
      <summary>${face(id)}${rarityName(id)}${icon("chevron-right")}</summary>
      <p>“${text}”</p>${record}</details>`;
  }).join("");
  panel("Harbor inquiry", `<article class="plateView">
    <nav aria-label="Photographs">${harborPlates.map((item, n) =>
      `<button aria-label="${item.title}" aria-current="${index === n}" onclick="openPlate(${n})">${volumeNumbers[n]}</button>`).join("")}</nav>
    <figure><img src="assets/archive/${plate.image}.webp" alt="${plate.alt}" width="1536" height="1024">
    <figcaption><small>${plate.date}</small><h3>${plate.title}</h3>${plate.caption}</figcaption></figure>
    ${accounts}</article>`, "harborPlate", () => openPlate(index));
}
