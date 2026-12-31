// rivalRecords maps each rival ID to the parchment number that explains the feud.
// Hero IDs index these records. Each collection is in discovery order.
const vaultLore = [
  // Lyra
  {
    warTitle: "Thief of the Heavens",
    oath: "You keep both versions of my chart. For you alone, I’ll share a watch with Rhea.",
    extraAllies: [
      { id: 5, note: "Aurelia defended Lyra’s false charts at the inquiry." },
    ],
    extraRivals: [
      { id: 8, note: "Lyra loathes Rhea for leaving her wife to board a drifting prison ship alone." },
    ],
    ally: 6,
    rival: 3,
    allyNote: "Zahra checks her bearings from the dunes.",
    rivalNote: "Vesper wants to sing a route Lyra keeps off public charts.",
    rivalRecords: { 3: 3, 8: 1 },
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
      {
        kind: "Seized star chart",
        title: "A sky short of three stars",
        text: "At the Siege of Moonveil I scraped three guiding stars and the reef itself off every chart bound for the enemy fleet. Six warships grounded. So did a boat full of our own deserters. My wife asked why I’d given them the false chart too. I was angry they’d left us. There. Now it’s in the record.",
      },
    ],
  },
  // Kaia
  {
    warTitle: "Forger of Crowns",
    oath: "You signed your own name under mine at the trial. That buys you my sword, even beside Aurelia.",
    extraAllies: [
      { id: 11, note: "Calla stitched her palm and kept the royal seal out of the report." },
    ],
    extraRivals: [
      { id: 4, note: "Kaia still wakes to the sound of the smiths beating on Yuki’s ice." },
    ],
    ally: 10,
    rival: 5,
    allyNote: "Bruna trusted her mark before the guild did.",
    rivalNote: "Aurelia keeps the harbor gate under lock. Kaia keeps making keys.",
    rivalRecords: { 5: 2, 4: 3 },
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
      {
        kind: "Trial exhibit",
        title: "The queen’s crooked smile",
        text: "Calla needed the royal seal to get medicine out of the siege stores. Give me ten minutes and a gold tooth. I cut the queen’s face into it, down to the crooked smile. The second seal I sold for enough to keep the forge open. Whoever bought it emptied the winter granary.",
      },
    ],
  },
  // Sylvie
  {
    warTitle: "Mistress of Sleep",
    oath: "Only you ask my patients before you ask me. I’ll walk beside Yuki for that.",
    extraAllies: [
      { id: 10, note: "Bruna carried every sleeper across the rubble, then went back for the cats." },
    ],
    extraRivals: [],
    ally: 11,
    rival: 4,
    allyNote: "Calla shares the night shift with the sanctuary.",
    rivalNote: "Yuki’s ice walls keep cutting across the strays’ paths.",
    rivalRecords: { 4: 2 },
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
      {
        kind: "Poppy sachet",
        title: "The watch that slept",
        text: "The north wall was coming down and the wounded refused to leave while their sisters were still outside. I let the wind take my poppy dust across the ward. Bruna carried them out by the armful. All seventeen lived. One comes to the sanctuary every spring to ask what gave me the right.",
      },
    ],
  },
  // Vesper
  {
    warTitle: "Queen of Broken Truces",
    oath: "You heard my confession and still offered me a part. For you, darling, I’ll even sing for the captain.",
    extraAllies: [
      { id: 7, note: "Mimi was the first to sing with her after the false surrender." },
    ],
    extraRivals: [
      { id: 5, note: "Aurelia shut the gate on women Vesper had bought time to save." },
      { id: 9, note: "Neris testified that Vesper could see the archers from her balcony." },
    ],
    ally: 8,
    rival: 0,
    allyNote: "Rhea smuggled her first stage past the royal fleet.",
    rivalNote: "Lyra fears her opera will put the reef on every pirate’s map.",
    rivalRecords: { 0: 2, 5: 3, 9: 4 },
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
      {
        kind: "White silk banner",
        title: "An encore in white",
        text: "I sang our surrender from the palace balcony. The fleet lowered its flags to hear me. Every minute bought another ferry passage out of the harbor. Then our archers loosed. I had seen the bows drawn in the gallery. When the admiral asked for a second verse, I gave her one.",
      },
    ],
  },
  // Yuki
  {
    warTitle: "Winter Gaoler",
    oath: "You let me hold the keys again. Nobody else could get me in a room with those smiths.",
    extraAllies: [
      { id: 9, note: "Neris risked her wings to bring hot coals to the frozen forge." },
    ],
    extraRivals: [
      { id: 1, note: "Kaia asked the guild to ban her from every forge in Moonveil." },
    ],
    ally: 7,
    rival: 2,
    allyNote: "Mimi can turn any of her tricks into a chorus.",
    rivalNote: "Sylvie keeps demanding doors in perfectly good ice walls.",
    rivalRecords: { 2: 2, 1: 4 },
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
      {
        kind: "Frozen hinge",
        title: "A trick with no audience",
        text: "The invaders needed our smiths to cut the gate chain. I froze the forge doors shut with everyone inside. Clever, yes? Then the chimney iced over. Kaia hammered out a breathing hole. For the rest of the siege I could tell which smith was awake by the rhythm of her fist on the door.",
      },
    ],
  },
  // Aurelia
  {
    warTitle: "Mother of the Fallen",
    oath: "You read every name aloud beside me. At your word alone, I’ll take the field with the women who curse mine.",
    extraAllies: [
      { id: 0, note: "Lyra stayed up three nights finding the families of the lost guard." },
    ],
    extraRivals: [
      { id: 3, note: "She calls Vesper’s surrender a stain on every white flag raised since." },
      { id: 11, note: "She wants Calla tried for what happened on the fever ships." },
      { id: 7, note: "Mimi made a paying audience of her guard’s grieving families." },
    ],
    ally: 9,
    rival: 1,
    allyNote: "Neris carries her orders when the harbor roads flood.",
    rivalNote: "Kaia will put a gate key in any sailor’s hand.",
    rivalRecords: { 1: 2, 3: 3, 11: 4, 7: 1 },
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
      {
        kind: "Pension roll",
        title: "Twenty-seven daughters",
        text: "I closed the sea gate on twenty-seven of my own guard. The fleet was a ship’s length behind them. The treasury denied their families a pension because the bodies lay outside the city. Under the old law a captain’s children qualify anywhere. I adopted them all. Several mothers sent the papers back.",
      },
    ],
  },
  // Zahra
  {
    warTitle: "The Third Sun",
    oath: "You were the only one to ask where the light fell. For you, I’ll stand within reach of Rhea’s claws.",
    extraAllies: [],
    extraRivals: [
      { id: 8, note: "Rhea smashed a lifetime’s work while the fleet was still in range." },
    ],
    ally: 0,
    rival: 7,
    allyNote: "Lyra takes a second reading of every strange light.",
    rivalNote: "Mimi will add a sun if it makes the verse scan.",
    rivalRecords: { 7: 2, 8: 4 },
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
      {
        kind: "Cracked solar lens",
        title: "Four minutes of noon",
        text: "I joined the light of both suns in one lens and held it until midnight. For four minutes the fog fleet cast shadows long enough for our guns to find it. Every nest on the reef lit up too. Rhea asked whether I’d calculated that risk. I showed her the figure. She broke the lens.",
      },
    ],
  },
  // Mimi
  {
    warTitle: "Voice of the Unburied",
    oath: "You stayed for the last verse, sweetheart. You’re the only one I’d cross that gate for.",
    extraAllies: [
      { id: 3, note: "Vesper gave Mimi the royal balcony when the watch barred her from the square." },
    ],
    extraRivals: [
      { id: 5, note: "Aurelia locked the casualty roll away while families waited at the gate." },
    ],
    ally: 4,
    rival: 6,
    allyNote: "Yuki builds the stages that make her wildest lyrics plausible.",
    rivalNote: "Zahra insists on checking the arithmetic in her love songs.",
    rivalRecords: { 6: 2, 5: 3 },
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
      {
        kind: "Black-edged song sheet",
        title: "An extra verse",
        text: "The captain kept the casualty roll sealed until the siege lifted. I stole it and sang every name in the square so the families could claim their dead. The crowd paid me to sing it twice. In the front row a girl learned she was a widow. I bought my first good lute with that money.",
      },
    ],
  },
  // Rhea
  {
    warTitle: "The Anchor Eater",
    oath: "You kept the hatchlings warm in your cloak. Only you can ask me to guard the woman who lit the reef.",
    extraAllies: [],
    extraRivals: [
      { id: 0, note: "Lyra erased the reef and sent six hulls grinding over Rhea’s home." },
      { id: 6, note: "Zahra lit the nests for every egg hunter on the coast." },
    ],
    ally: 3,
    rival: 11,
    allyNote: "Vesper keeps the court distracted while she guards the reef.",
    rivalNote: "Calla wants a rescue lane through the nesting grounds.",
    rivalRecords: { 11: 2, 0: 3, 6: 1 },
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
      {
        kind: "Tooth fragment",
        title: "A mouthful of iron",
        text: "I bit through the fleet’s anchor chains while the tide was running out. The ships drifted clear of the nests. One had prisoners chained below deck. I heard them hammering. My sister’s last egg was cracking, and I went home to see it hatch. I keep a piece of that chain around my wrist.",
      },
    ],
  },
  // Neris
  {
    warTitle: "The Storm Herald",
    oath: "You met me on the roof when the whole city wanted my wings. I’ll carry even Vesper’s words if you ask.",
    extraAllies: [
      { id: 4, note: "Yuki built ice mirrors so Neris could check her sister’s ferry from the sky." },
      { id: 11, note: "Neris would fly through fire for Calla, the medic who saved her sister on the ferry." },
    ],
    extraRivals: [
      { id: 3, note: "Vesper let the world believe her courier had invented the surrender." },
    ],
    ally: 5,
    rival: 10,
    allyNote: "Aurelia trusts her with the night dispatches.",
    rivalNote: "Bruna insists on silence around the lighthouse after dark.",
    rivalRecords: { 10: 2, 3: 4 },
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
      {
        kind: "Scorched dispatch",
        title: "The fastest way to lie",
        text: "Vesper sent me across the lightning with our surrender. Halfway there I saw the archers take their places. I could have circled once to warn the fleet. Instead I beat the thunder to the flagship. My sister’s ferry needed another minute to clear the harbor. I gave her three.",
      },
    ],
  },
  // Bruna
  {
    warTitle: "Breaker of the North Wall",
    oath: "You helped me lay the first new hearth. For you, I’ll share my tower with that thunderbird.",
    extraAllies: [
      { id: 2, note: "Sylvie gave up her own bed to the last miller left homeless." },
      { id: 11, note: "Bruna loves Calla like a sister ever since the medic spent her last bandages on Bruna’s hands." },
    ],
    extraRivals: [],
    ally: 1,
    rival: 9,
    allyNote: "Kaia casts the fittings for her tower by hand.",
    rivalNote: "Neris can drown out the faintest signal with one landing.",
    rivalRecords: { 9: 2 },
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
      {
        kind: "Mason’s invoice",
        title: "A road across the millpond",
        text: "One blow to the keystone brought the north wall down across the millpond. The wounded crossed on dry stone. The wave took the millers’ houses. I’d known it would. There was another angle that would have spared them and cost me the lighthouse where my wife was on duty. I chose hers.",
      },
    ],
  },
  // Calla
  {
    warTitle: "Saint of Thieves",
    oath: "You rowed me out to the prison ships. I’ll serve beside the captain for you, and for nobody else.",
    extraAllies: [
      { id: 1, note: "Kaia put her forge and her freedom on the line for Calla’s patients." },
      { id: 9, note: "Neris still flies medicine to the prison ships without charging a coin." },
      { id: 10, note: "Bruna built her a landing low enough to load a stretcher alone." },
    ],
    extraRivals: [
      { id: 5, note: "Calla hates Aurelia for every fist she heard pounding on the sealed gate." },
    ],
    ally: 2,
    rival: 8,
    allyNote: "Sylvie always has a warm bed for the smallest survivors.",
    rivalNote: "Rhea erased her first rescue route to protect a clutch of eggs.",
    rivalRecords: { 8: 2, 5: 4 },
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
      {
        kind: "Dispensary tally",
        title: "A saint by shore leave",
        text: "The fever came to both banks at once. I doubled the clinic count and used Kaia’s seal to take the prison ships’ share. My patients painted a halo over my door. When we finally rowed out to the hulks, the prisoners had painted one too. Mine was at the end of a rope.",
      },
    ],
  },
];

// Public prints from the harbor inquiry. Each witness points to a private
// parchment (zero-based) which retains its own level and read requirements.
const harborPlates = [
  {
    image: "forge",
    title: "The fourth knock",
    date: "Siege · First snow",
    alt: "Kaia strikes the ice over the forge door as Yuki reaches for her. Hands press against the glass.",
    caption: "Recovered from a biscuit tin in the guild cellar. Three dents in the lid line up with the heads of the door bolts.",
    witnesses: [
      [1, 2, "Three knocks meant a smith was still on her feet. I waited for the fourth before I swung. That was my teacher’s signal for ‘mind your eyes’. Even half dead, she was teaching me."],
      [4, 3, "I kept my palm flat against the door. When the hammer came through, the first warm thing I felt was a woman’s breath. The second was her spit."],
      [2, 1, "We used the same knocks in the ward. On the third, you lifted the cup. On the fourth, you tipped it. For months afterwards the smiths couldn’t drink alone."],
    ],
  },
  {
    image: "lens",
    title: "Midnight sun",
    date: "Siege · Last night",
    alt: "Rhea whips a chain through the lighthouse lens as Zahra shields her face above the burning reef.",
    caption: "The lighthouse clock reads midnight. The clerk filed this under daylight exposures. Salt ate the corners of the negative.",
    witnesses: [
      [6, 3, "I gave the inquiry the time to the second. They wanted to know how long it took me to see the reef burning. I could see it in the brass of the eyepiece the whole time."],
      [8, 3, "Zahra held out her hand after the glass fell. I thought she wanted help up. She was catching the little moths that kept flying into the empty frame."],
      [10, 0, "My wife found a sliver in the hem of her coat. She set it into our kitchen window. At noon a little sun crosses the table and stops at the empty chair."],
    ],
  },
  {
    image: "gate",
    title: "The captain’s challenge",
    date: "After the siege · First thaw",
    alt: "Kaia and Aurelia cross swords under the raised portcullis of the sea gate.",
    caption: "The city sold this print as a victory duel. On the back, in a fishmonger’s hand, someone has written ‘Eleven witnesses, twelve keys’.",
    witnesses: [
      [5, 1, "Under harbor law, a challenger could demand to see the captain’s key. Kaia called me out in front of the entire market. I drew steel. She asked me to turn out my pockets."],
      [1, 1, "She parried twice and let me cut the cord at her belt. The key fell through the grating. Eleven women stepped forward with copies. I wish you could see her face in the next picture."],
      [9, 1, "I delivered eleven summonses for unlawful entry. By the time I’d flown back, the captain had crossed out ‘accused’ and written ‘night watch’. I had to fly the circuit again."],
    ],
  },
  {
    image: "row",
    title: "A light in the schoolhouse",
    date: "First fog watch · Midnight",
    alt: "Lyra lifts a lantern from a rowboat while rescue crews follow her past the drowned rooftops of Lantern Row.",
    caption: "Taken from the schoolhouse roof. The pilot wrote the names of the rescued on the mount. One name appears in two different hands.",
    witnesses: [
      [0, 2, "My wife read the slate twice. The same girl, once under her mother’s name and once under the name she’d chosen at sea. We were still arguing over which to keep when she took the pencil."],
      [3, 2, "The girl gave us a tune instead. Four notes, the last a little flat. My old prompter used to sing it when the children had to put away their slates."],
      [7, 2, "I sang those notes at the quay the next morning. A woman selling onions dropped her scales and sang the second part. By supper we had enough of the old class for a photograph."],
      [11, 2, "She drew a line between the names and put a boat on it. I asked which shore was home. She pointed to the boat. She’s on the watch with us now."],
    ],
  },
];
