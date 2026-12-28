// Hero IDs index these records. Each collection is in discovery order.
const vaultLore = [
  // Lyra
  {
    ally: 6,
    rival: 3,
    allyNote: "Zahra checks her bearings from the dunes.",
    rivalNote: "Vesper wants to sing a route Lyra keeps off public charts.",
    entries: [
      {
        kind: "Folded chart",
        title: "The heart on the shoal",
        text: "The little heart marks where our keel stuck fast on our first date. My wife insists she drew it to warn other sailors. She has yet to explain why the warning includes our initials. The blue dot below it is new.",
      },
      {
        kind: "Roof ledger",
        title: "A star below the horizon",
        text: "Zahra sent her measurements wrapped around a bag of coffee. We sighted the same blue star from opposite shores. The lines cross in Moonveil harbor, precisely where the old survey puts the drowned steps of Lantern Row.",
      },
      {
        kind: "Private letter",
        title: "A correction to the score",
        text: "Vesper, forgive me. I thought you were giving treasure hunters a map. My wife hummed your aria at the helm last night. On the thirteenth bell, a blue lantern shone in the tide. Every change of key brought us safely past another rock. Please send the lower part. I’d like to sing with her.",
      },
    ],
  },
  // Kaia
  {
    ally: 10,
    rival: 5,
    allyNote: "Bruna trusted her mark before the guild did.",
    rivalNote: "Aurelia keeps the harbor gate under lock. Kaia keeps making keys.",
    entries: [
      {
        kind: "Forge rubbing",
        title: "Four letters",
        text: "Three good strikes and a dent where the last A should be. That was my first go at stamping KAIA into hot steel. The guild wanted a witness to the name I’d chosen. Bruna brought the whole night crew.",
      },
      {
        kind: "Work order",
        title: "One lock, twelve keys",
        text: "Captain Aurelia requests one lock for the sea gate and one key to hang beside her sword. Delivered the lock. Sent keys to every fishing boat that takes a rescue watch. I’ve got an appointment with the captain at dawn. Bring buns.",
      },
      {
        kind: "Apprentice’s note",
        title: "The thirteenth key",
        text: "My teacher let me melt down the practice blades. We poured a clapper for the old bell under Lantern Row. Each time the fog rolls in, the gate chain pulls it against the bronze. Kaia calls it the only key that opens a door for everyone at once.",
      },
    ],
  },
  // Sylvie
  {
    ally: 11,
    rival: 4,
    allyNote: "Calla shares the night shift with the sanctuary.",
    rivalNote: "Yuki’s ice walls keep cutting across the strays’ paths.",
    entries: [
      {
        kind: "Sanctuary register",
        title: "Bed number one",
        text: "My girlfriend made our first sickbed from the drawer where I kept my socks. A rain sparrow slept there for six nights. By the time she could fly, five more birds had found our window. I keep my socks on a hook now.",
      },
      {
        kind: "Pressed mint",
        title: "A trail through the ice",
        text: "Yuki built a palace across the path from the quay. I spent all evening carrying wet paws over the walls. Calla brought towels. We pressed mint leaves into the snow so the little ones could smell their way back in the fog.",
      },
      {
        kind: "Collar tag",
        title: "The kitten’s rounds",
        text: "The cloud kitten turns up soaked at midnight. Tonight I followed her. At the extra stroke of the bell she ran from the landing to our window, stopping to let a shipwrecked girl catch up. There are six tiny sets of tracks along that route. I thought we’d lost those six.",
      },
    ],
  },
  // Vesper
  {
    ally: 8,
    rival: 0,
    allyNote: "Rhea smuggled her first stage past the royal fleet.",
    rivalNote: "Lyra fears her opera will put the reef on every pirate’s map.",
    entries: [
      {
        kind: "Playbill",
        title: "A queen’s first wage",
        text: "On the night I gave up the crown, the court seized my theater. Rhea towed a stage out to sea on a raft of empty wine casks. My first paying audience was a ferry full of fishwives. I still wear the earrings they threw.",
      },
      {
        kind: "Prompter’s copy",
        title: "The forbidden aria",
        text: "Lyra has crossed out every bearing in the second act. Quite right, darling. Imagine trying to hold a high note on ‘north by northwest.’ Rhea tells me the pilots can steer by intervals. Let’s give the smugglers a very difficult piece of music.",
      },
      {
        kind: "Ticket stub",
        title: "Seat thirteen",
        text: "My old prompter lived on Lantern Row before the sea took it. She marked a rest in the score. Tonight, after twelve strokes, I held it. The harbor sang her cue in bronze. From the fog came a dozen voices singing the way home.",
      },
    ],
  },
  // Yuki
  {
    ally: 7,
    rival: 2,
    allyNote: "Mimi can turn any of her tricks into a chorus.",
    rivalNote: "Sylvie keeps demanding doors in perfectly good ice walls.",
    entries: [
      {
        kind: "Festival sketch",
        title: "How to steal a rainbow",
        text: "I was too short to see my first Pride parade. I froze a puddle into a tall, crooked mirror. Six children and one very handsome grandmother crowded in behind me. Next year I made a mirror for every street.",
      },
      {
        kind: "Carving pattern",
        title: "A gate for whiskers",
        text: "Sylvie wants a door in my ice palace. Fine. Every animal gets its own arch, sized by ear height. Mimi is composing an entrance march for the snails. A fox has already stolen the chisel for opening ceremonies.",
      },
      {
        kind: "Prism fragment",
        title: "The upside-down parade",
        text: "Point a sliver of parade ice at the lighthouse when the thirteenth bell rings. See the blue stripe down there? I cut each prism to send a little light under the fog. A boat can follow that rainbow all the way along drowned Lantern Row.",
      },
    ],
  },
  // Aurelia
  {
    ally: 9,
    rival: 1,
    allyNote: "Neris carries her orders when the harbor roads flood.",
    rivalNote: "Kaia will put a gate key in any sailor’s hand.",
    entries: [
      {
        kind: "Watch roster",
        title: "Two names in one hand",
        text: "The night I earned my wings, I froze halfway up the parapet. A recruit came back down, linked her arm through mine and took the stairs at my pace. My wife still slows down at that landing. I still take her arm.",
      },
      {
        kind: "Disciplinary record",
        title: "Unauthorized copies",
        text: "Kaia admits making eleven extra sea gate keys. Neris has tracked down every holder. Each is a volunteer on the fog watch. I have ordered the smith to report here each morning until we agree who takes responsibility if the gate should fail.",
      },
      {
        kind: "Standing order",
        title: "Open on thirteen",
        text: "At the sound of the drowned bell, open both leaves of the sea gate. Take each survivor’s name only after they are warm. Strike my name against any losses. The smith may collect her keys at breakfast. My wife has set a third place.",
      },
    ],
  },
  // Zahra
  {
    ally: 0,
    rival: 7,
    allyNote: "Lyra takes a second reading of every strange light.",
    rivalNote: "Mimi will add a sun if it makes the verse scan.",
    entries: [
      {
        kind: "Dune journal",
        title: "The witness",
        text: "Twelve years of dragging a brass rod through the desert and the second shadow finally appeared at noon. My camel stepped on it. I traced the hoofprint for the academy. It seemed a shame to omit the only other witness.",
      },
      {
        kind: "Annotated ballad",
        title: "Three suns too many",
        text: "Mimi, the sky above the dunes holds two suns. Your latest verse gives it five. Lyra suggests we charge you for the additional calculations. I enclose a perfectly serviceable rhyme for ‘binary’ and expect a correction by supper.",
      },
      {
        kind: "Glass negative",
        title: "The light at water level",
        text: "The blue star over Lantern Row blinked out when I covered the lighthouse lens. A reflected beam. I had my explanation. Then I developed the plate and saw a second beam pointing out to sea. Someone aboard a lost boat had answered us with a shaving mirror.",
      },
    ],
  },
  // Mimi
  {
    ally: 4,
    rival: 6,
    allyNote: "Yuki builds the stages that make her wildest lyrics plausible.",
    rivalNote: "Zahra insists on checking the arithmetic in her love songs.",
    entries: [
      {
        kind: "Tavern receipt",
        title: "Three verses for a bed",
        text: "My first week on the road I paid for a bed with a ballad about the innkeeper’s eyes. She had me sing it to her sweetheart. By spring I knew all the sweethearts along the coast and exactly which windows to sing under.",
      },
      {
        kind: "Unsent postcard",
        title: "A perfectly accurate chorus",
        text: "Dearest Zahra, you counted two suns. Yuki put three more in the ice for me. That makes five. If you’d like to dispute my observations, I’m free after the show and there’s a table by the window with a lovely view of your eyes.",
      },
      {
        kind: "Lullaby fragment",
        title: "A rest for the missing",
        text: "Leave a beat after twelve. I learned that much from a woman on the last ferry. Her sweetheart had been out in the fog for hours. When the drowned bell filled the gap, she sang the chorus over the rail. Halfway through, someone sang the harmony back.",
      },
    ],
  },
  // Rhea
  {
    ally: 3,
    rival: 11,
    allyNote: "Vesper keeps the court distracted while she guards the reef.",
    rivalNote: "Calla wants a rescue lane through the nesting grounds.",
    entries: [
      {
        kind: "Royal inventory",
        title: "The smallest hoard",
        text: "One cracked spiral, small enough to hide under a scale. My sister gave it to me on the morning I left the cove for court. The clerk asked what it was worth. I said the cove. He wrote down a very large number.",
      },
      {
        kind: "Reef patrol log",
        title: "A red line in the sand",
        text: "Calla marked a shortcut for her skiffs. Straight through the egg beds. I swept the marks away with my tail. She came back with a shovel. Vesper kept the royal surveyors at her matinee while we looked for somewhere safer to dig.",
      },
      {
        kind: "Shell mosaic",
        title: "The sleeping channel",
        text: "Lay the spirals mouth up. Run a claw along the gaps. That’s the channel Calla and I cleared under the old street. When the bell rings, feel the shells tremble in order. Even in black water, a swimmer can follow the sound to shore.",
      },
    ],
  },
  // Neris
  {
    ally: 5,
    rival: 10,
    allyNote: "Aurelia trusts her with the night dispatches.",
    rivalNote: "Bruna insists on silence around the lighthouse after dark.",
    entries: [
      {
        kind: "First postmark",
        title: "Somewhere above the rain",
        text: "My sister planted my initials in yellow flowers so I could spot our island from the mail route. I was halfway to Moonveil before I realized why she’d grown them upside down. She’d planned the whole thing from the reflection in the bay.",
      },
      {
        kind: "Noise complaint",
        title: "One very loud arrival",
        text: "Bruna says my storm bow rattles her new steps. I told her I couldn’t deliver Aurelia’s night orders any faster unless I brought the lightning inside. She handed me a pair of woolly socks. For the bow.",
      },
      {
        kind: "Dispatch sleeve",
        title: "No fixed address",
        text: "One envelope for Lantern Row on every fog watch. Never opened one. Tonight I landed quietly enough to hear Bruna call the boat names from the landing. On the thirteenth stroke she ticked the first one off. I flew out to find the others.",
      },
    ],
  },
  // Bruna
  {
    ally: 1,
    rival: 9,
    allyNote: "Kaia casts the fittings for her tower by hand.",
    rivalNote: "Neris can drown out the faintest signal with one landing.",
    entries: [
      {
        kind: "Foundation stone",
        title: "The crooked joint",
        text: "The keeper leaned out to tell me my first stone was crooked. I looked up and dropped it on my foot. We married the following winter. Every stone I’ve laid around her lighthouse since has been square. She checks.",
      },
      {
        kind: "Mason’s drawing",
        title: "The seventh step",
        text: "A hollow for my wife’s spare spectacles. Under it, a copper tube fitted by Kaia. Press an ear to the stone and you can hear a pin drop at the gate. You can also hear Neris landing like a sack of anvils.",
      },
      {
        kind: "Repair ledger",
        title: "The buried wire",
        text: "Found the old bell wire inside the drowned foundations. Spliced it into the sea gate chain. Now a pull at midnight sends a note along the stones of Lantern Row. The keeper heard it first. She came down seven steps in her stocking feet and kissed me.",
      },
    ],
  },
  // Calla
  {
    ally: 2,
    rival: 8,
    allyNote: "Sylvie always has a warm bed for the smallest survivors.",
    rivalNote: "Rhea erased her first rescue route to protect a clutch of eggs.",
    entries: [
      {
        kind: "Clinic admission",
        title: "The first call",
        text: "As a student I’d whistle two long notes for ‘coming’ and dive in before I knew who needed me. Last night, when the three short notes came, I waited. A gull tapped at the glass with a hook in her foot. Turns out I can save lives in my slippers.",
      },
      {
        kind: "Tide survey",
        title: "Room for a stretcher",
        text: "Rhea wiped out my whole route with one sweep of her tail. Then she showed me the eggs. Sylvie brought a basket of blankets and we tried carrying it through every gap in the reef until we found a way around the nest.",
      },
      {
        kind: "Night ledger",
        title: "All hands accounted for",
        text: "Twelve strokes from the clock. One from Lantern Row. Blue light on the water, both gates wide and a girl in a borrowed coat counting boats beside me. She asked who rang the bell that saved her. I started a list on the back of her chart. I ran out of room.",
      },
    ],
  },
];
