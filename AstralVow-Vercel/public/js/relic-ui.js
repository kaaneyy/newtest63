// The gold outlines and contrasting facets stay legible at badge size.
const relicCuts = [
  ["M32 4 55 14 51 40 43 51 32 60 21 51 13 40 9 14Z", "M32 4V60L13 40 9 14Z", "M32 14 44 27 32 47 20 27Z"],
  ["M9 52 24 34 15 34 30 20 24 16 55 6 47 36 43 29 30 49 29 41 11 58Z", "M9 52 55 6 24 16 30 20 15 34 24 34Z", "M32 23 45 15 39 28 31 32Z"],
  ["M8 57 17 40 15 29 25 15 52 5 49 21 38 27 47 26 40 36 29 39 34 42 20 45Z", "M8 57 52 5 25 15 15 29 17 40Z", "M23 26 42 13 21 36Z"],
  ["M11 7 46 10 53 24 45 42 20 59 28 40 27 29 15 23Z", "M11 7 46 10 35 24 20 59 28 40 27 29 15 23Z", "M19 13 36 15 31 23 22 20Z"],
  ["M32 58 8 35 6 21 17 12 26 16 34 4 39 17 49 12 58 22 56 35Z", "M32 58 8 35 6 21 17 12 32 30Z", "M32 47 19 31 23 25 32 30 41 25 45 31Z"],
  ["M27 12 32 4 37 12 47 19 51 36 58 45 58 49 6 49 6 45 13 36 17 19Z", "M27 12 32 4 32 49 6 49 6 45 13 36 17 19Z", "M32 18 40 28 32 38 24 28Z M26 53H38L32 60Z"],
];
function relicJewel(id) {
  const [shape, side, cut] = relicCuts[id];
  return `<svg class="relicJewel" style="color:${relics[id].color}" viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round">
    <path d="${shape}" fill="currentColor" stroke="#ffe2a1" stroke-width="3"/>
    <path d="${side}" fill="#1b073e" opacity=".45"/>
    <path d="${cut}" fill="#fff" fill-opacity=".64" stroke="#fff9dc" stroke-width="1.6"/>
    <path fill="#fff" d="M12 4 14 11 21 13 14 15 12 22 10 15 3 13 10 11Z"/></svg>`;
}
function relicPrize(id) {
  return relics[id] ? `<span class="relicTag">${relicJewel(id)} +1 ${relics[id].name}</span>` : "";
}
function wornRelic(i) {
  return relics.findIndex((_, id) => relicCount(i, id) > 0);
}
function relicBadge(i) {
  const id = wornRelic(i);
  return id < 0 ? "" : `<span class="relicTag" title="${relics[id].name}" aria-label="${relics[id].name} level ${relicLevel(i, id)}">${relicJewel(id)} Lv ${relicLevel(i, id)}</span>`;
}
function relicLink(i) {
  if (typeof match !== "undefined" && match) return "";
  const id = i == null ? -1 : wornRelic(i);
  const stock = relics.reduce((total, _, k) => total + relicOwned(k), 0);
  return `<button class="relicLink" onclick="openRelics(${i ?? ""})">${id < 0 ? icon("gem") : relicJewel(id)}
    <b>${id < 0 ? "Relics" : relics[id].name}</b>
    <small>${id < 0 ? stock + " available" : "Equipped · Lv " + relicLevel(i, id)}</small>${icon("chevron-right")}</button>`;
}

function openRelics(i = s.team[0], selected) {
  if (match) return;
  const active = inWar && war ? me().board : s.team;
  const roster = [...new Set([...active, ...ids.filter((k) => relicUnlocked(k) || wornRelic(k) >= 0)])];
  if (!roster.includes(i)) i = roster[0];
  const worn = wornRelic(i);
  const first = relics.findIndex((_, k) => relicOwned(k) > 0);
  const id = selected ?? (worn >= 0 ? worn : Math.max(0, first));
  const item = relics[id];
  const count = relicCount(i, id);
  const level = relicLevel(i, id);
  const rates = item.rates.map((v, k) => k + 1 === (level || 1) ? `<em>${v}</em>` : v);
  const effect = item.description.replace(item.rates.join("/"), rates.join("/"));
  const previous = modal === "relics" ? $("panel").scrollTop : 0;
  const options = roster.map((k) => {
    const gear = wornRelic(k);
    return `<option value="${k}" ${i === k ? "selected" : ""}>${heroes[k].name} · ${gear < 0 ? "Empty" : relics[gear].name + " Lv " + relicLevel(k, gear)}</option>`;
  }).join("");
  const choices = relics.map((r, k) => `<button class="relicChoice" aria-pressed="${id === k}" style="--gem:${r.color}" onclick="openRelics(${i},${k})">
    ${relicJewel(k)}<span>${r.name}</span><small>${worn === k ? "Lv " + relicLevel(i, k) + " · " : ""}${relicOwned(k)} in bag</small></button>`).join("");
  const action = worn >= 0 && (worn !== id || !relicUnlocked(i))
    ? `<button class="btn" onclick="changeRelic(${i},${worn},true,${id})">Remove ${relics[worn].name} ×${relicCount(i, worn)}</button>`
    : `${count ? `<button class="btn" onclick="changeRelic(${i},${id},true)">Remove ×${count}</button>` : ""}
       ${level < 3 ? `<button class="btn gold" onclick="changeRelic(${i},${id})" ${relicOwned(id) ? "" : "disabled"}>${count ? "Add copy" : "Equip"}</button>` : ""}`;
  panel("Relics", `<section class="relicCase" data-fighter="${i}">
    <label>${face(i)}<select aria-label="Choose fighter" onchange="openRelics(+this.value)">${options}</select></label>
    <div class="relicShelf">${choices}</div>
    <div class="relicDetail" style="--gem:${item.color}" aria-live="polite">
      <strong>${item.name}</strong>
      <small>${level === 3 ? "Max level" : count ? count + "/" + (count === 1 ? 2 : 6) + " to Lv " + (level + 1) : "Lv 1 preview"}</small>
      <p>${effect}</p>
      <div class="relicActions">${action}</div>
    </div>
    <small>Equip one type per fighter. Stack 1, 2 or 6 copies for levels 1, 2 or 3. Removing a relic returns every copy.</small>
    <small>League and Tournament fights have a 35% chance to drop a relic, win or lose.</small>
  </section>`, "relics", () => openRelics(i, id));
  $("panel").scrollTop = previous;
}
function changeRelic(i, id, remove = false, selected = id) {
  if (modal !== "relics" || match) return;
  if (!(remove ? unequipRelic(i, id) : equipRelic(i, id))) return;
  if (inWar && war) paintWar();
  else render();
  openRelics(i, selected);
  chime(remove ? [660, 440] : [440, 660, 990]);
}
