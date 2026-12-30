// Array indices are saved relic IDs. Keep new entries at the end.
const relics = [
  {
    name: "Dawnward",
    color: "#76dfff",
    icon: "shield",
    rates: [8, 12, 18],
    description: "Start battle with a shield worth $% of max HP.",
  },
  {
    name: "Crimson Thorn",
    color: "#ff809d",
    icon: "flower-2",
    rates: [5, 8, 12],
    description: "Heal for $% of damage dealt to enemy HP.",
  },
  {
    name: "Gale Feather",
    color: "#81efcb",
    icon: "zap",
    rates: [5, 8, 12],
    description: "Reduce basic attack cooldown by $%.",
  },
  {
    name: "Dusk Fang",
    color: "#cd9bff",
    icon: "moon",
    rates: [10, 16, 24],
    description: "Deal $% more damage to enemies below 35% HP.",
  },
  {
    name: "Emberheart",
    color: "#ffa678",
    icon: "flame",
    rates: [8, 12, 18],
    description: "Once per battle, recover $% of max HP when HP falls below 30%.",
  },
  {
    name: "Echo Bell",
    color: "#ffdb77",
    icon: "music",
    rates: [25, 40, 60],
    description: "Every fourth basic hit deals an extra $% of ATK.",
  },
].map((item) => ({ ...item, description: item.description.replace("$", item.rates.join("/")) }));

function relicInventory() {
  const owner = typeof inWar !== "undefined" && inWar && war ? war : s;
  return (owner.relics ??= { bag: relics.map(() => 0), equipped: {} });
}
function relicOwned(itemId) {
  return relicInventory().bag[itemId] ?? 0;
}
function relicCount(fighterId, itemId) {
  const slot = relicInventory().equipped[fighterId];
  return slot && slot.item === itemId ? slot.count : 0;
}
function relicLevel(fighterId, itemId) {
  const count = relicCount(fighterId, itemId);
  return count >= 6 ? 3 : count >= 2 ? 2 : count >= 1 ? 1 : 0;
}
function relicUnlocked(id) {
  return Number.isInteger(id) && !!(s.lv[id] || (typeof inWar !== "undefined" && inWar && war && me().tiers[id]));
}
// A blank reason means the fighter can use this item.
function relicRestriction(id, item) {
  const melee = [1,3,5,8,10].includes(id);
  if (item === 1 && !melee) return "Melee fighters only";
  if (item === 2 && melee) return "Ranged fighters only";
  if (item === 3 && [2,7,11].includes(id)) return "Healers cannot use Dusk Fang";
  if (item === 5 && [5,10].includes(id)) return "Guardians cannot use Echo Bell";
  return "";
}
function restoreIncompatibleRelics() {
  if (!s.relics) return;
  const {bag,equipped}=s.relics;
  for (const [id,slot] of Object.entries(equipped)) {
    if (!relicRestriction(+id,slot.item)) continue;
    bag[slot.item]+=slot.count;
    delete equipped[id];
  }
}
restoreIncompatibleRelics();
function equipRelic(fighterId, itemId) {
  if (typeof match !== "undefined" && match) return false;
  return stackRelic(fighterId,itemId);
}
function stackRelic(fighterId,itemId) {
  if (!relicUnlocked(fighterId) || relicRestriction(fighterId,itemId)) return false;
  if (!Number.isInteger(itemId) || !relics[itemId] || !relicOwned(itemId)) return false;
  const { bag, equipped } = relicInventory();
  const slot = (equipped[fighterId] ??= { item: itemId, count: 0 });
  if (slot.item !== itemId || slot.count >= 6) return false;
  bag[itemId]--;
  slot.count++;
  save();
  return true;
}
function unequipRelic(fighterId, itemId) {
  if ((typeof match !== "undefined" && match) || !relicCount(fighterId, itemId)) return false;
  const { bag, equipped } = relicInventory();
  bag[itemId] += equipped[fighterId].count;
  delete equipped[fighterId];
  save();
  return true;
}
// The battle settlement saves all rewards together. Wins and losses have equal odds.
function rollArenaRelic(m, quit) {
  if (quit || m.sim || !(m.league || m.war) || Math.random() >= 0.35) return null;
  return Math.floor(Math.random() * relics.length);
}
function relicDrop(m, win, quit) {
  if (quit || m.sim || !(m.league || m.war) || m.relicPaid) return null;
  m.relicPaid = true;
  // Match five uses the old gear. Its drop starts the next set.
  if (m.league) {
    s.relicGames = ((s.relicGames || 0) + 1) % 5;
    if (!s.relicGames) {
      delete s.relics;
      m.stashExpired = true;
    }
  }
  if (m.war && typeof war !== "undefined" && war?.round === 7) return null;
  const itemId = "relicRoll" in m ? m.relicRoll : rollArenaRelic(m, quit);
  if (itemId == null) return null;
  const bag = relicInventory().bag;
  bag[itemId] = (bag[itemId] ?? 0) + 1;
  return itemId;
}
