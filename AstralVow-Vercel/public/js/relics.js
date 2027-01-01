// Array indices are saved relic IDs. Keep new entries at the end.
const relics = [
  {
    name: "Dawnward",
    color: "#76dfff",
    icon: "shield",
    rates: [8, 12, 18],
    description: "Opening shield · $% of max HP.",
  },
  {
    name: "Crimson Thorn",
    color: "#ff809d",
    icon: "flower-2",
    rates: [5, 8, 12],
    description: "Heal $% of enemy HP damage.",
  },
  {
    name: "Gale Feather",
    color: "#81efcb",
    icon: "zap",
    rates: [5, 8, 12],
    description: "Basic attack cooldown −$%.",
  },
  {
    name: "Dusk Fang",
    color: "#cd9bff",
    icon: "moon",
    rates: [10, 16, 24],
    description: "+$% damage vs. targets under 35% HP.",
  },
  {
    name: "Emberheart",
    color: "#ffa678",
    icon: "flame",
    rates: [8, 12, 18],
    description: "Below 30% HP · Heal $% of max HP once.",
  },
  {
    name: "Echo Bell",
    color: "#ffdb77",
    icon: "music",
    rates: [25, 40, 60],
    description: "Every 4th basic hit · +$% of ATK.",
  },
].map((item) => ({ ...item, description: item.description.replace("$", item.rates.join("/")) }));

function relicOwner() {
  return typeof inWar !== "undefined" && inWar && war ? war : s;
}
function relicInventory() {
  const owner = relicOwner();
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
  if (globalThis.isAway?.(fighterId)) return false;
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
  if (globalThis.isAway?.(fighterId)) return false;
  if ((typeof match !== "undefined" && match) || !relicCount(fighterId, itemId)) return false;
  const { bag, equipped } = relicInventory();
  bag[itemId] += equipped[fighterId].count;
  delete equipped[fighterId];
  save();
  return true;
}
// The battle settlement saves all rewards together. Wins and losses have equal odds.
function rollArenaRelic(m, quit) {
  if (quit || m.sim || !(m.league || m.war)) return null;
  const owner = relicOwner();
  if (m.war && owner.round === 7) return null;
  // Preview and settlement use the same roll. Only settlement advances progress.
  if (owner.relicMisses >= 2) {
    if (relics[owner.relicFocus]) return owner.relicFocus;
  } else if (Math.random() >= 0.35) return null;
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
  const owner = relicOwner();
  if (itemId == null) {
    owner.relicMisses = (owner.relicMisses || 0) + 1;
    return null;
  }
  m.guaranteedRelic = owner.relicMisses >= 2;
  owner.relicMisses = 0;
  const bag = relicInventory().bag;
  bag[itemId] = (bag[itemId] ?? 0) + 1;
  return itemId;
}

// Shared across all three battle modes. A change of captain is a bonus, never a requirement.
const sealPrizes = [
  { key: "gold", amount: 250, label: "250 gold" },
  { key: "gems", amount: 24, label: "24 crystals" },
  { key: "shards", amount: 1, label: "1 rune" },
];
const sealCost = 5;
function awardBattleSeals(m, quit) {
  if (quit || m.sim || m.seals) return;
  const allies = m.fighters.filter(f => !f.side);
  const captain = allies.find(f => f.captain) ?? allies[0];
  if (!captain) return;
  m.seals = s.sealCaptain != null && s.sealCaptain !== captain.id ? 2 : 1;
  s.sealCaptain = captain.id;
  s.battleSeals = (s.battleSeals || 0) + m.seals;
}
function exchangeSeals(index, balance, expectedClaimed = s.chests?.claimed ?? 0) {
  const claimed = s.chests?.claimed ?? 0;
  if (expectedClaimed !== claimed) return false;
  const prize = sealPrizes[index];
  if (match || !Number.isInteger(index) || !prize || !Number.isSafeInteger(balance) || s.battleSeals !== balance || balance < sealCost) return false;
  s.battleSeals -= sealCost;
  (s.chests ??= {}).claimed = claimed + 1;
  s[prize.key] += prize.amount * ((claimed + 1) % 3 === 0 ? 2 : 1);
  save();
  return true;
}
