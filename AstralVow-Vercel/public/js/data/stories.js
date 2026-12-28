// A memory has an opening line and two equally valid reply / response pairs.
const journals = [
  {
    role: "Chartmaker of the Veil",
    temper: "Meticulous, quietly funny",
    likes: "Bitter tea, uncrowded rooftops, precise notes",
    dislikes: "Being rushed",
    hello: "My wife marked a star that shouldn’t be there. I’ve made tea. We may be here awhile.",
    thanks: "A Moonstone! Hold it up. See that pair of stars? Those are ours.",
    quips: ["I’ll plot you a way home.", "I’ve charted your next three moves.", "Your orbit ends here."],
    stories: [
      {
        name: "The wandering star",
        relic: "Brass eyepiece",
        lines: [
          "My wife put a little heart on the chart where our ship went aground.",
          "Quite a first date.",
          "She was laughing so hard she dropped the anchor twice.",
          "Did you keep the chart?",
          "Every crease. Including the one where she folded it into a ring.",
        ],
      },
      {
        name: "A line home",
        relic: "Silver compass",
        lines: [
          "I can find the harbor in a storm. I still get lost in this castle.",
          "Let’s get lost together.",
          "You lead. My route ends at the laundry every time.",
          "Follow the smell of tea.",
          "That was my first theory. There are eleven kitchens.",
        ],
      },
    ],
    moods: ["I kept a seat on the roof for you.", "I won’t keep redrawing plans you never use."],
  },
  {
    role: "Ember duelist",
    temper: "Blunt, generous, competitive",
    likes: "Honest sparring, pepper buns, helping apprentices",
    dislikes: "Empty praise",
    hello: "I made my first sword the year I chose my name. Now an apprentice wants to make hers.",
    thanks: "A maker’s hammer! Come to the forge tonight. You get to stamp the first blade.",
    quips: ["Last one standing buys buns!", "Mind your footwork.", "All that swagger and no guard."],
    stories: [
      {
        name: "First heat",
        relic: "Maker’s stamp",
        lines: [
          "My apprentice stamped her name on her first blade today. I had to go outside for a minute.",
          "Proud of her?",
          "More than I knew how to tell her. I’ll try tomorrow.",
          "Who made your stamp?",
          "I did, the day I chose my name. I still carry it.",
        ],
      },
      {
        name: "The open ring",
        relic: "Ember ribbon",
        lines: [
          "I’m opening the practice ring to beginners. I’ve forgotten what being new feels like.",
          "Try fighting left-handed.",
          "I just did. The fence won.",
          "I’ll be your first student.",
          "Good. First lesson is how to fall without biting your tongue.",
        ],
      },
    ],
    moods: ["The forge is quiet without a sparring partner.", "I sharpened that sword to use it."],
  },
  {
    role: "Keeper of strays",
    temper: "Soft-spoken, observant, stubborn",
    likes: "Wild mint, slow mornings, giving animals space",
    dislikes: "Sudden noises",
    hello:
      "A cloud kitten came in on the storm. My girlfriend thinks she likes us. I think she likes our basket.",
    thanks: "A living rose! I’ll take a cutting for the sanctuary.",
    quips: ["Race you to the mint patch.", "Even a breeze can trip you.", "Stay away from my garden."],
    stories: [
      {
        name: "A very small storm",
        relic: "Mint bell",
        lines: [
          "There’s thunder in my pocket. Please don’t make any sudden noises.",
          "Can I see?",
          "Just a peek. See the little cloud with whiskers?",
          "I’ll whisper.",
          "She likes your voice. That rumbling is a purr.",
        ],
      },
      {
        name: "An open window",
        relic: "Feather seed",
        lines: [
          "We let the last fledgling go. My girlfriend keeps setting out three bowls.",
          "Leave the window open.",
          "I will. Maybe we’ll get a postcard in the form of a feather.",
          "How are you doing?",
          "Oh, I set out four bowls yesterday.",
        ],
      },
    ],
    moods: ["We saved you a place in the garden.", "Even the little ones notice when you don’t come."],
  },
  {
    role: "Exiled opera queen",
    temper: "Theatrical, wry, fiercely independent",
    likes: "Unscripted encores, velvet, candid criticism",
    dislikes: "Royal protocol",
    hello: "I abdicated for a stage the size of a carriage. Excellent acoustics. Dreadful curtains.",
    thanks: "Velvet against my cheek again. You’ve just earned a seat in the royal box.",
    quips: ["Try not to steal my scene.", "Darling, you missed your cue.", "I’ve buried better acts."],
    stories: [
      {
        name: "Opening night",
        relic: "Velvet ticket",
        lines: [
          "The crowd loved the aria. I was singing to one empty seat.",
          "Someone you miss?",
          "My old prompter. She knew my lines better than I ever did.",
          "May I sit there tomorrow?",
          "Only if you promise to mouth the difficult bits.",
        ],
      },
      {
        name: "The last verse",
        relic: "Garnet mask",
        lines: [
          "I thought I’d miss the crown. Turns out I miss the wardrobe.",
          "What did you keep?",
          "A mask and the most scandalous pair of boots.",
          "What would you wear now?",
          "Something with pockets. Royalty is terribly impractical.",
        ],
      },
    ],
    moods: ["It’s a long wait in the wings.", "If you’ve cut my part, tell me to my face."],
  },
  {
    role: "Festival sculptor",
    temper: "Playful, inventive, easily bored",
    likes: "Prisms, snow games, harmless tricks",
    dislikes: "Spoiled surprises",
    hello:
      "The Pride parade starts tomorrow. I need a rainbow that survives noon and a secret you can keep.",
    thanks: "You found a prism! Quick, stand in the snow. I’m giving you rainbow antlers.",
    quips: ["Snowball fight after this?", "Don’t blink. I cheat.", "Your reflexes froze first."],
    stories: [
      {
        name: "A frozen rainbow",
        relic: "Prism pin",
        lines: [
          "My Pride sculpture melts by sunset. Every year I tell myself that’s fine.",
          "I’ll sketch it for you.",
          "Draw the children in the puddles too. They’re my favorite part.",
          "I’ll watch it melt with you.",
          "Bring two cups. We’ll catch the last rainbow.",
        ],
      },
      {
        name: "The fox thief",
        relic: "Frost pawprint",
        lines: [
          "A fox has been stealing my carving tools one at a time.",
          "Is she any good?",
          "Better at ears than I am. I refuse to discuss it.",
          "Want a hand following her?",
          "Quiet feet, then. She knows the sound of my tails.",
        ],
      },
    ],
    moods: ["Your snow chair is melting.", "I’ve had quite enough of standing still."],
  },
  {
    role: "Captain of the gate",
    temper: "Steady, protective, secretly sentimental",
    likes: "Dawn walks, handwritten notes, shared duties",
    dislikes: "Grand ceremonies",
    hello: "My wife is on night watch again. I’d trade every medal for one quiet breakfast together.",
    thanks: "An enchanted letter. I’ll leave a note for my wife where the sun hits the gate.",
    quips: ["After you, old friend.", "Guard up. This is a test.", "You won’t pass this gate."],
    stories: [
      {
        name: "Before the bell",
        relic: "Paired lanterns",
        lines: [
          "My wife lights a lantern when I’m coming off watch. I can see it from the gate.",
          "What color is it?",
          "Amber. Even in fog, I can find that little sun.",
          "I can cover the last bell.",
          "Then I might make it home while the bread is warm.",
        ],
      },
      {
        name: "A borrowed shield",
        relic: "Gatekeeper’s seal",
        lines: [
          "A recruit returned my shield polished on both sides.",
          "Thorough work.",
          "She saw her face in it and stood taller. I remember that feeling.",
          "Let her keep it.",
          "I already engraved her initials on the rim.",
        ],
      },
    ],
    moods: ["I miss our rounds together.", "There are only so many times I can volunteer."],
  },
  {
    role: "Dune astronomer",
    temper: "Curious, skeptical, impatient with guesses",
    likes: "Field experiments, strong coffee, open horizons",
    dislikes: "Taking claims on faith",
    hello: "Two shadows at noon. Everyone says it’s a miracle. I’ve packed a measuring rod.",
    thanks: "A solar scope! Hold my coffee. The smaller sun sets in three minutes.",
    quips: ["Let’s test that theory!", "I’ve calculated your reach.", "Your theory just collapsed."],
    stories: [
      {
        name: "The second shadow",
        relic: "Twin sundial",
        lines: [
          "Two shadows at noon. I have waited twelve years to say that out loud.",
          "Say it again.",
          "Two shadows. At noon. Oh, that really is lovely.",
          "Did anyone else see?",
          "A camel. I’m afraid the academy expects a second witness.",
        ],
      },
      {
        name: "A skeptical letter",
        relic: "Sun glass",
        lines: [
          "The academy sent back my paper with a question mark on every page.",
          "I’d frame it.",
          "Right beside the first photograph of my second sun.",
          "Write back?",
          "Already did. One page. One very large exclamation mark.",
        ],
      },
    ],
    moods: ["I watched the light change without you.", "I crossed a desert to do more than wait."],
  },
  {
    role: "Traveling balladeer",
    temper: "Flirtatious, spontaneous, tender-hearted",
    likes: "Duets, berry tarts, happy endings",
    dislikes: "Being talked over",
    hello: "I wrote a love song with three endings. I like all three. This is becoming a problem.",
    thanks: "Listen! The locket hums in thirds. I’ve found my duet partner.",
    quips: ["Sing the high part for me!", "You’re half a beat late.", "Even my cat hits harder."],
    stories: [
      {
        name: "Three endings",
        relic: "Duet pick",
        lines: [
          "I wrote a love song with three endings. Now the tavern is taking bets.",
          "Which ending pays best?",
          "The one where the princess runs off with the baker.",
          "Play your favorite.",
          "It’s the quiet one. Come a little closer.",
        ],
      },
      {
        name: "A song for two",
        relic: "Berry charm",
        lines: [
          "I promised someone a duet and forgot to ask if she sings.",
          "And does she?",
          "Like a kettle. A very pretty kettle.",
          "Try a dance instead.",
          "You’re a genius. She can lead, I have two left paws.",
        ],
      },
    ],
    moods: ["I keep leaving a space for your verse.", "I won’t play another encore to an empty room."],
  },
  {
    role: "Warden of the reef",
    temper: "Laconic, loyal, fiercely private",
    likes: "Sea glass, low tide, comfortable silence",
    dislikes: "Treasure hunters",
    hello: "The court wants a dragon’s hoard. Fine. I’ll show them a beach.",
    thanks: "I know this shell. Listen, that’s the cove where I learned to swim.",
    quips: ["Last one in buys breakfast.", "Your flank is open.", "You’re bait."],
    stories: [
      {
        name: "The quiet hoard",
        relic: "Spiral shell",
        lines: [
          "Everyone expects a dragon’s hoard to glitter. Mine rattles.",
          "Let me hear it.",
          "Close your eyes. A hundred little beaches at once.",
          "Which shell came first?",
          "A broken spiral. My sister thought it sounded like home.",
        ],
      },
      {
        name: "A map in glass",
        relic: "Tidal scale",
        lines: [
          "The tide washed my whole map away this morning.",
          "Shall we draw another?",
          "Yes. You mark the shallows. I’ll take the deep water.",
          "Where were you headed?",
          "A reef that only appears at dawn. Tomorrow, come with me.",
        ],
      },
    ],
    moods: ["I walked the reef alone today.", "If you want me ashore, at least say why."],
  },
  {
    role: "Courier of the outer isles",
    temper: "Restless, precise, an incurable eavesdropper",
    likes: "Dry envelopes, lightning races, gossip from home",
    dislikes: "Reading someone else’s mail",
    hello: "A bolt struck my bow halfway across the strait. My feathers still crackle when I sneeze.",
    thanks: "A waterproof satchel! I can finally carry the mail outside my shirt.",
    quips: ["Catch me if you can!", "I know your route.", "Your aim’s three islands off."],
    stories: [
      {
        name: "Return address",
        relic: "Cloud stamp",
        lines: [
          "My little sister addressed a letter to ‘Neris, somewhere above the rain.’ It arrived.",
          "How did they find you?",
          "Every courier on the coast knows where I stop for custard buns.",
          "What did she write?",
          "‘Look down.’ She’d planted my initials in yellow flowers.",
        ],
      },
      {
        name: "The last crossing",
        relic: "Blue flight feather",
        lines: [
          "I was meant to deliver a wedding ring today. The bride asked me to take her instead.",
          "Where did she want to go?",
          "To her mother’s orchard. She needed somewhere quiet to think.",
          "How did you carry her?",
          "In the sling we use for lighthouse oil. We laughed the whole way.",
        ],
      },
    ],
    moods: ["I’ve run out of errands to pass the time.", "If you plan to keep me grounded, say so."],
  },
  {
    role: "Mason of the breakwater",
    temper: "Patient, dry-witted, slow to forgive",
    likes: "Fine lettering, salt bread, the click of a perfect fit",
    dislikes: "Being asked to hurry a repair",
    hello: "My wife keeps the light on the point. I’m rebuilding the tower around her, one step a day.",
    thanks: "That edge will cut a name into basalt. How do you spell yours?",
    quips: ["Solid stance, friend.", "You’ve got a crack in your guard.", "I’ve met tougher plaster."],
    stories: [
      {
        name: "The seventh step",
        relic: "Basalt heart",
        lines: [
          "I’ve left a little hollow under the seventh step of the tower.",
          "For a time capsule?",
          "For my wife’s spare spectacles. She gets that far before she remembers them.",
          "Can you hear it when you walk?",
          "Just a low note. My wife hums it when I’m working late.",
        ],
      },
      {
        name: "A small commission",
        relic: "Pocket arch",
        lines: [
          "Sylvie asked me to build a bridge. She neglected to mention it was for snails.",
          "How’s the traffic?",
          "We’ve had a queue since Tuesday. I’m adding a second lane.",
          "That must take a steady hand.",
          "I held my breath for the last arch. Then one of them sneezed.",
        ],
      },
    ],
    moods: [
      "I used to save the warm side of the wall for you.",
      "Find another bench. This one’s gravel now.",
    ],
  },
  {
    role: "Night medic of the harbor",
    temper: "Bright, resourceful, terrible at taking breaks",
    likes: "Clear signals in fog, hot broth, terrible jokes",
    dislikes: "Being told to smile",
    hello: "Shoes off, please. I just flooded the clinic and I’d like to keep the water clean.",
    thanks: "Listen to that silver whistle! Even the boats beyond the fog bank are answering.",
    quips: [
      "Meet me for soup after?",
      "I’ve seen that limp before.",
      "You’ll need stitches for that ego.",
    ],
    stories: [
      {
        name: "Three short notes",
        relic: "Rescue pennant",
        lines: [
          "Three short notes mean someone needs help. A gull learned the signal yesterday.",
          "Was she hurt?",
          "She’d got a fishhook in one foot. Clever little thing flew straight to my window.",
          "Did you answer?",
          "Two long notes for ‘coming.’ She waited on the sill like a proper patient.",
        ],
      },
      {
        name: "Soup at sunrise",
        relic: "Pearl spoon",
        lines: [
          "A woman leaves hot broth on the jetty after every night shift. Today there were two bowls.",
          "Did she stay for breakfast?",
          "Yes. We watched the fishing boats come in. I forgot to ask her name again.",
          "What will you bring tomorrow?",
          "A blanket big enough for two. And a list of jokes, in case I panic.",
        ],
      },
    ],
    moods: [
      "I miss the noise you all make after a win.",
      "I gave up a whole night’s sleep to sit here.",
    ],
  },
];

// Each visitor has her own clue and response to a mismatched gift.
const giftVoices = [
  [
    "My wife and I used to carry the night sky in our pockets.",
    "I can chart its orbit straight into the cupboard. What am I meant to do with it?",
  ],
  [
    "My apprentice is ready to leave her mark on her first blade.",
    "What the fuck am I gonna do with this? I work with red-hot steel.",
  ],
  [
    "I’d love something I can grow from a single stem.",
    "Oh. Can I plant it? No? Then I’m a little lost.",
  ],
  [
    "I miss the feel of velvet against my face before the curtain rises.",
    "Darling, what the hell am I supposed to do with this on stage?",
  ],
  [
    "Give me one ray of light. I want to turn it into seven.",
    "You know what’s fun about this? Neither do I.",
  ],
  [
    "I’d like to leave a few words for my wife as the night watch ends.",
    "I appreciate the thought. But what am I meant to do with this on watch?",
  ],
  [
    "I need a closer look at the second sun before dusk.",
    "What on earth am I going to measure with this?",
  ],
  [
    "I wish I could carry a second voice around my neck.",
    "Is it supposed to sing? Because so far it’s terrible at it.",
  ],
  [
    "There’s a little spiral on the shore that remembers the sound of home.",
    "What the hell am I meant to do with this? Give me something the sea left behind.",
  ],
  [
    "Rain soaked the mail again. I need something I can sling over one shoulder in a storm.",
    "What the hell am I meant to do with that at three thousand feet?",
  ],
  [
    "I’ve got one last line to carve into the tower stone. The letters are tiny.",
    "I could use it as a doorstop, I suppose. Have you got a door that needs stopping?",
  ],
  [
    "I need to call the rescue boats through thick fog in a single breath.",
    "And what am I supposed to do with this? Teach it to swim?",
  ],
];
