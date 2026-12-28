// The numeric character IDs also index the animation sheets and saved rosters.
const deadlyCopies = 5;
const variantAttack = [0, 5, 10, 20];
const heroes = [
  {
    id: 0,
    traits: ["Star", "Ward"],
    name: "Lyra",
    race: "Moon elf",
    skill: "Astral Nova",
    desc: "Hits all enemies with starlight.",
    hp: 118,
    atk: 23,
    color: "#c48aff",
    stars: 4,
    bio: "She reads the stars with her wife, an elven navigator.",
  },
  {
    id: 1,
    traits: ["Blade", "Gale"],
    name: "Kaia",
    volley: "Ember Fan",
    race: "Human",
    skill: "Ember Slash",
    desc: "Burns one rival for triple damage.",
    hp: 160,
    atk: 20,
    color: "#ff8c45",
    stars: 4,
    bio: "A trans swordmaster who forged her own enchanted blade.",
  },
  {
    id: 2,
    traits: ["Bloom", "Ward"],
    name: "Sylvie",
    race: "Wind sylph",
    skill: "Bloom",
    desc: "Restores health to the weakest ally.",
    hp: 110,
    atk: 17,
    color: "#65ffad",
    stars: 3,
    bio: "She tends a sanctuary for lost familiars with her girlfriend.",
  },
  {
    id: 3,
    traits: ["Blade", "Assassin"],
    name: "Vesper",
    race: "High demon",
    skill: "Crimson Reap",
    desc: "Assassin · Leaps behind enemy lines at the start. Crimson Reap strikes twice and absorbs health.",
    hp: 129,
    atk: 22,
    color: "#ff456a",
    stars: 4,
    bio: "A former queen who traded her throne for a life onstage.",
  },
  {
    id: 4,
    traits: ["Star", "Gale"],
    name: "Yuki",
    volley: "Ice Shards",
    race: "Snow kitsune",
    skill: "Frostbite",
    desc: "Freezes a rival, delaying her next attack.",
    hp: 114,
    atk: 21,
    color: "#87ebff",
    stars: 3,
    bio: "She carves elaborate ice sculptures at every Pride festival.",
  },
  {
    id: 5,
    traits: ["Bloom", "Ward"],
    name: "Aurelia",
    race: "Seraph",
    skill: "Dawn Guard",
    desc: "Gives every ally a golden shield.",
    hp: 170,
    atk: 16,
    color: "#ffda75",
    stars: 4,
    bio: "She guards the gates of Moonveil alongside her wife.",
  },
  {
    id: 6,
    traits: ["Star", "Blade"],
    name: "Zahra",
    race: "Sunborn",
    skill: "Solar Flare",
    desc: "Blasts every enemy with sunlight.",
    hp: 137,
    atk: 25,
    color: "#ffe6a1",
    stars: 5,
    bio: "A wandering astronomer in pursuit of a second sun.",
  },
  {
    id: 7,
    traits: ["Bloom", "Gale"],
    name: "Mimi",
    race: "Rose catfolk",
    skill: "Heart Pulse",
    desc: "Heals the whole coven.",
    hp: 115,
    atk: 18,
    color: "#ff87cd",
    stars: 3,
    bio: "This traveling bard writes ballads for her many crushes.",
  },
  {
    id: 8,
    traits: ["Blade", "Assassin"],
    name: "Rhea",
    volley: "Thorn Burst",
    race: "Jade drake",
    skill: "Jade Fang",
    desc: "Assassin · Leaps behind enemy lines at the start. Jade Fang hunts the weakest rival for triple damage.",
    hp: 165,
    atk: 24,
    color: "#48f7ac",
    stars: 5,
    bio: "A dragon knight who collects seashells instead of treasure.",
  },
  {
    id: 9,
    traits: ["Gale", "Star"],
    name: "Neris",
    race: "Sky harpy",
    skill: "Stormseeker",
    desc: "An electric arrow hunts the enemy with the highest attack.",
    hp: 122,
    atk: 23,
    color: "#71bfff",
    stars: 4,
    bio: "An island courier who reads the wind by the way it catches her feathers.",
  },
  {
    id: 10,
    traits: ["Ward", "Blade"],
    name: "Bruna",
    race: "Basalt giant",
    skill: "Stonehaven",
    desc: "Raises a stone shield around the ally with the lowest health percentage.",
    hp: 187,
    atk: 16,
    color: "#fa884e",
    stars: 5,
    bio: "A master mason rebuilding the lighthouse where she met her wife.",
  },
  {
    id: 11,
    traits: ["Bloom", "Star"],
    name: "Calla",
    race: "Pearl merfolk",
    skill: "Tidepool",
    desc: "Restores the most wounded ally and washes away her freeze.",
    hp: 120,
    atk: 18,
    color: "#62e5cd",
    stars: 3,
    bio: "A night-shift medic who knows every fishing boat in the harbor by its bell.",
  },
];
const ids = heroes.map((h) => h.id);
const baseTier = (id) => heroes[id].stars - 3;
const staminaCaps = [20, 10, 5, 3];
function staminaCap(id) {
  return staminaCaps[s.variants[id] ?? baseTier(id)];
}
function clampStamina(id) {
  const cap = staminaCap(id);
  if (s.energy[id] >= cap) {
    s.energy[id] = cap;
    s.recovery[id] = 0;
  }
}
// Roll rarity first. Only fighters at or below it can appear on that card.
const summonPools = [0, 1, 2].map((tier) => ids.filter((id) => baseTier(id) <= tier));
const traitLabel = (id) => heroes[id].traits.join(" · ");
const raceTraits = (id) => heroes[id].race + " · " + traitLabel(id);
const sharesTrait = (a, b) => heroes[a].traits.some((t) => heroes[b].traits.includes(t));
// Saved inventories use the gift index. Keep the first three in their original order.
const gifts = [
  ["Moonstone", 1600, "Twin stars in a night sky"],
  ["Eternal Rose", 1400, "One cutting blooms forever"],
  ["Siren’s Locket", 1800, "Harmonizes with a hum"],
  ["Ember Hammer", 1250, "Leaves a smith’s mark"],
  ["Velvet Masque", 1750, "Still scented with stage smoke"],
  ["Aurora Prism", 1350, "Turns snow into rainbows"],
  ["Dawn Letter", 1050, "Glows at dawn"],
  ["Sunseeker", 1850, "A scope for twin sunsets"],
  ["Tide Shell", 1150, "Echoes the reef at low tide"],
  ["Storm Satchel", 1550, "Keeps letters dry in storms"],
  ["Star Chisel", 1650, "Carves letters into basalt"],
  ["Silver Whistle", 1450, "Three notes pierce the fog"],
];
// Room and secret favorite. Only show the answer after a successful gift.
const friends = [
  ["Observatory", 0],
  ["Forge Loft", 3],
  ["Garden Suite", 1],
  ["Velvet Stage", 4],
  ["Snow Gallery", 5],
  ["Sky Chapel", 6],
  ["Sun Tower", 7],
  ["Music Hall", 2],
  ["Tide Chamber", 8],
  ["Courier Loft", 9],
  ["Stoneworks", 10],
  ["Harbor Clinic", 11],
];
// Strength, intelligence, charisma, force, discipline, agility (out of 10).
// Force and discipline share the lower-left spoke, which plots their mean.
const aptitudes = [
  [4, 10, 7, 9, 9, 5],
  [10, 5, 7, 8, 9, 7],
  [3, 8, 9, 6, 7, 8],
  [7, 8, 10, 9, 4, 9],
  [4, 9, 7, 8, 5, 10],
  [9, 7, 6, 8, 10, 4],
  [6, 10, 5, 10, 7, 6],
  [3, 7, 10, 7, 5, 9],
  [9, 6, 4, 8, 8, 10],
  [6, 7, 6, 9, 7, 10],
  [10, 7, 5, 8, 10, 3],
  [4, 9, 9, 7, 8, 7],
];

const factions = ["Star", "Blade", "Bloom", "Assassin", "Gale", "Ward"],
  traitStats = ["skill strength", "attack", "health", "ambush", "attack speed", "opening shield"],
  traitBonuses = [[22, 34], [16, 25], [18, 28], [25], [8, 14], [8, 14]];
function traitCount(list, j) {
  return list.filter((id) => heroes[id].traits.includes(factions[j])).length;
}
function traitMultiplier(list, j) {
  return 1 + (traitBonuses[j][Math.min(3, traitCount(list, j)) - 2] || 0) / 100;
}
function traitBenefit(j, n) {
  if (j === 3)
    return n === 1
      ? "Leap behind the rival back line"
      : "Both assassins deal +25% damage for the first 3s";
  if (j === 5) return "Start with a shield worth " + traitBonuses[j][Math.min(n, 3) - 2] + "% of max HP";
  return "+" + traitBonuses[j][Math.min(n, 3) - 2] + "% team " + traitStats[j];
}

// A mixed roster must not round up and then gain a second level from rating.
function rivalCeiling(team, levels) {
  const average = sum(team.map((id) => levels[id])) / Math.max(1, team.length);
  return Math.max(1, Math.floor(average) + 1);
}
