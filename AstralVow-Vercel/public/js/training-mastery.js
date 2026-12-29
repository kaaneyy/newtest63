// Training titles are independent of league skill ranks. Rows use stable fighter IDs.
// Each fighter has feedback for a rough set, focus, sync, a clean set and a perfect set.
const practicePaths = [
  {
    titles: ["Stargazer", "Chartmaker", "Orbit Weaver", "North Star"],
    retry: "I once charted a firefly for half an hour. Shall we look again?",
    focus: "You found the cluster before I could mark it on my chart.",
    sync: "There. Even the little stars are keeping time with us.",
    clean: "Five points. Give me your hand and I’ll trace our constellation.",
    flawless: "My wife will ask how I measured that so precisely. I’ll tell her I had help.",
  },
  {
    titles: ["Spark", "Bladesmith", "Ember Knight", "Forgeheart"],
    retry: "Loosen that grip. You’re making my knuckles hurt just watching.",
    focus: "Right through the seam. Remind me to check my own armor.",
    sync: "Hear that ring? That’s how you know the steel’s ready.",
    clean: "Five cuts. You’ve earned the last pepper bun. Catch!",
    flawless: "Stand that close to me in the forge and we might actually get some work done.",
  },
  {
    titles: ["Seedling", "Bud Tender", "Bloom Keeper", "Wild Garden"],
    retry: "Breathe with me. See? The little ones are coming back out.",
    focus: "You spotted the quiet one. They’re so easy to miss.",
    sync: "I felt that pulse all the way down to the roots.",
    clean: "Five little bells. That’s how the sanctuary sounds at breakfast.",
    flawless: "The kitten slept through the whole thing. That’s how gentle you were.",
  },
  {
    titles: ["Understudy", "Soloist", "Prima Donna", "Velvet Crown"],
    retry: "Even I rehearse with the curtains drawn, darling.",
    focus: "You picked out the loudest voice. Now listen to the silence.",
    sync: "That little pause before the strike… do it again for me.",
    clean: "Five encores? You’ll have to carry me offstage.",
    flawless: "Once, a whole court stood for me. Tonight I’m standing for you.",
  },
  {
    titles: ["Snowflake", "Ice Carver", "Frost Dancer", "Winter Fox"],
    retry: "I may have iced the floor. Just a tiny bit. Try again?",
    focus: "Caught her before she cast it! You should’ve seen her eyebrows.",
    sync: "That beat would be perfect for the festival parade.",
    clean: "Five for five! Hold still. I’m carving you a trophy.",
    flawless: "I made an ice double of you. Even she couldn’t keep up.",
  },
  {
    titles: ["Sentry", "Shieldbearer", "Gate Captain", "Dawn Bastion"],
    retry: "Rest your arm against mine. We can hold this gate together.",
    focus: "You saw where the line would break. I’d trust you on my watch.",
    sync: "Our steps fell together. I’ve missed that sound.",
    clean: "Five strikes and the gate still swings true. Breakfast?",
    flawless: "No one got past us. I can let my wife sleep in for once.",
  },
  {
    titles: ["Sun Seeker", "Surveyor", "Sun Chaser", "Twin Suns"],
    retry: "The lens slipped. Hold this end while I reset it.",
    focus: "I checked the distance twice. Your first guess was right.",
    sync: "We’re a breath ahead of the sun. Plenty of time.",
    clean: "Five readings. Same result. You can put the ruler away.",
    flawless: "For once I’m leaving my notebook shut. I want to remember this.",
  },
  {
    titles: ["Busker", "Heartstring", "Balladeer", "Siren Song"],
    retry: "Come closer. I’ll hum the tricky part in your ear.",
    focus: "You heard the missing harmony too? I knew I liked you.",
    sync: "My heart’s still on that beat. Want to check?",
    clean: "Five lovely notes. Now I just need a rhyme for your name.",
    flawless: "I finally know how the love song ends. It’s a duet.",
  },
  {
    titles: ["Diver", "Jade Fang", "Reef Warden", "Deep Current"],
    retry: "Let the wave pass. I’ll stay with you.",
    focus: "You saw the opening. A dragon would’ve taken it too.",
    sync: "Like the tide. I could do this all day.",
    clean: "Five dives. No splash. Keep the shell.",
    flawless: "There’s a cove I never show anyone. Bring your boots.",
  },
  {
    titles: ["Runner", "Wind Rider", "Swiftwing", "Storm Courier"],
    retry: "Crosswind! Let’s take the short route back.",
    focus: "You picked the dangerous one. I heard her bragging on the ferry.",
    sync: "That’s the rhythm of a tailwind. We could beat the mail boat!",
    clean: "All five delivered. Can I tell the harbor who helped?",
    flawless: "I flew that route a hundred times. You just showed me a shortcut.",
  },
  {
    titles: ["Stonecutter", "Mason", "Tower Keeper", "Breakwater"],
    retry: "Crooked stones come out. That’s why I keep a hammer.",
    focus: "You found the crack before I did. I’ll lend you my chisel.",
    sync: "That’s a good hammer stroke. My wife would hear it from the point.",
    clean: "Five stones laid. We’ve earned a sit down.",
    flawless: "I’d set the lantern on that wall tonight. That’s high praise.",
  },
  {
    titles: ["First Aid", "Night Medic", "Tide Caller", "Harbor Light"],
    retry: "Sit. Drink this. Yes, it’s just water.",
    focus: "Straight to the worst case. I could use you on night shift.",
    sync: "Steady pulse. Yours or mine? I lost track.",
    clean: "Five patients home by supper. Who’s washing the bowls?",
    flawless: "The clinic’s empty. Quick, let’s take our break before anyone notices.",
  },
];

const practiceGoals = [0, 5, 20, 45, 80];

function practiceTier(marks) {
  return practiceGoals.filter((goal) => marks >= goal).length - 1;
}

function trainingMastery(id) {
  const marks = s.friends[id].practiceMarks || 0;
  const tier = practiceTier(marks);
  const floor = practiceGoals[tier], goal = practiceGoals[tier + 1];
  const titles = practicePaths[id].titles;
  return {
    title: tier ? titles[tier - 1] : "Unranked",
    progress: goal ? Math.floor((100 * (marks - floor)) / (goal - floor)) : 100,
    next: goal ? marks + "/" + goal + " marks · " + titles[tier] : "All titles earned",
  };
}

// Called once after five casts. The caller saves alongside XP and daily progress.
function finishTraining(id, { hits, perfect = 0, combo = 0, mode }) {
  if (!s.lv[id] || !Number.isInteger(hits) || hits < 0 || hits > 5)
    return { quote: "", reward: "" };
  const fighter = s.friends[id], path = practicePaths[id];
  const clean = hits === 5;
  const quote = clean
    ? perfect === 5 ? path.flawless : path.clean
    : hits < 3 ? path.retry : mode === "focus" ? path.focus : path.sync;
  const before = fighter.practiceMarks || 0;
  const gain = hits + Number(hits >= 3 && combo >= 3) + Number(hits >= 3 && perfect >= 3);
  const marks = Math.min(practiceGoals.at(-1), before + gain);
  fighter.practiceMarks = marks;
  const rewards = [];
  if (marks > before) rewards.push("+" + (marks - before) + (marks - before === 1 ? " mark" : " marks"));
  const tier = practiceTier(marks);
  if (tier > practiceTier(before)) {
    rewards.push(path.titles[tier - 1]);
    const bonus = bond(id, tier);
    if (bonus) rewards.push("+" + bonus + " bond");
  }
  return { quote, reward: rewards.join(" · ") };
}
