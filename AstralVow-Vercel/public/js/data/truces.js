// The player is the Master. These exchanges are between deployed teammates,
// ordered by speaker rather than by party slot. Keep each line short for phones.
const truces = [
  [0, 3, "Keep my charts off your stage.", "For our Master, I’ll improvise."],
  [8, 0, "Which map did you give us?", "The one Master checked."],
  [1, 5, "You’d lock me out again.", "I gave Master the key."],
  [1, 4, "I still hear those fists.", "I left a vent. I promised."],
  [2, 4, "Leave a gap for the strays.", "One. Because Master asked."],
  [5, 3, "I won’t salute that flag.", "Then salute our Master."],
  [9, 3, "No more messages in white.", "Only our Master seals them now."],
  [5, 7, "Keep their names out of it.", "Our oath says every name."],
  [11, 5, "Will you shut us out again?", "Master holds the gate tonight."],
  [6, 7, "You added a third sun.", "Our sorcerer liked the rhyme."],
  [8, 6, "Aim away from the nests.", "I see the wand pointing there."],
  [8, 11, "Stay clear of my eggs.", "I’ll follow the wand."],
  [10, 9, "One quiet landing. Please.", "Fine. I gave my word."],
];
function truceLines(fighters) {
  const byId = new Map(fighters.filter((u) => !u.side).map((u) => [u.id, u]));
  const options = truces.filter(([a, b]) => byId.has(a) && byId.has(b) && relation(a, b) < 2);
  if (!options.length) return null;
  const [a, b, first, second] = pick(options);
  return [
    [byId.get(a), first],
    [byId.get(b), second],
  ];
}
