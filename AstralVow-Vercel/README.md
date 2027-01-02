# Astral Vow

Moonveil Arena is a browser game with animated 2D battles, a seven-round tournament, and character stories. All assets, fonts, and Three.js are included.

[Offline demo setup and ten-minute recording guide](docs/DEMO.md)

[Voice recording status and next takes](docs/VOICE_STATUS.md) · [Three proposed fight designs](docs/FIGHT_CONCEPTS.md)

## Offline story and optional multiplayer

**Menu → Story** starts Lantern Row, a four-chapter solo campaign with free retries. On an enabled game host, **Menu → Cloud save** links a private story to an account. The online League and eight-player Cup use server-run battles, independent of solo progression.

[Read the multiplayer server guide](docs/MULTIPLAYER.md) for local testing, hosting, backups and scaling. Multiplayer stays disabled on a static deployment.

## Deploy on Vercel

1. Import the GitHub repository in Vercel. Set **Root Directory** to `AstralVow-Vercel` and choose **Other** as the framework.
2. Deploy. Vercel runs `node scripts/room-media.cjs` to index castle animations and serves `public/`. No package install, environment variables, or database are required.

## Play

New saves begin with Lyra and Kaia at Lv 1. Lyra walks first-time players through naming a coven, swapping the front and back lines, and reading the battle signals. Replay her field guide or change your team name in **Settings**. The first name is free and subsequent changes cost 1,000 gold. Find Castle, Store and Summon in **Town**. The badges show available stories or visits, arena progress, store offers, occupied training slots and the free daily summon.

Cycle through **Master Pip**’s home suggestions to start a lesson for the displayed gold price, exchange marks or open a free pack. Toggle battle Auto directly, or tap Pip for the Royal Council. He suggests a next action based on your roster, stamina, training spaces and rewards. Pip commands Auto in League and Crown Cup. The deployed captain retains her POW.

**New Game+** is available in Settings and the Royal Council after completing a Crown Cup. Each new reign adds 5% HP and attack in League and Quick Duel, up to 25%. Starting gold, crystals, shared runes and battle energy increase 10% per reset, capped at +50% from NG+5 onward. Runes round to the nearest whole number. Further resets remain available after completing another Cup. Pick one decree per reign for 20% shorter training or 25% extra match gold. Reign bonuses, the coven name, card sleeves, preferences and daily limits carry over. All earned progress resets, including recruits, rarity upgrades, awakenings, fighter finishes, summon history and guarantees, crowns, inventory and mode unlocks. Start with level 1 Lyra and Kaia at base rarity and play three League matches to unlock the Cup and Quick Duel again. Finish active training and pending packs before confirming.

**Settings → New game** offers a confirmation before permanently clearing this browser’s Astral Vow save, including any suspended tournament and preferences. Cancel to keep playing.

**Rankings** tracks your coven and eight local rivals. Quick Duels award 25 rating for a win and deduct 12 for a loss. Tournament rounds award 38 or deduct 24. Your opponent receives the opposite change, with a floor of zero. League matches leave ratings unchanged.

Use the top-left back arrow or Escape to retrace menus. Back during combat pauses the match. Leaving tournament planning saves the run.

Start in **Star League**. Finish three matches to unlock Quick Duel and the Crown Tournament. Existing saves retain access. Forfeits do not count toward placements or League rewards. Relaxed, Tactical and Expert change rival stats, decision speed, targeting and draft behavior. Choose difficulty in **Settings** before entering a match. It locks during planning, combat and an entire tournament, including while the tournament is suspended.

Open **Menu** on the home screen for direct links to battle modes, town destinations, settings and help. The bottom bar also opens the Coven, Jobs, Vault and Rankings. Press Tab or Shift+Tab to move between dialog controls and Escape to return. The Vault badge counts unread records. On desktop, tap the chemistry score above the traits on the right to inspect the team.

### Star League

Matches start at 2v2 and expand to 3v3 when you recruit a third fighter. Each fight costs one battle energy. Only League matches also spend one stamina per deployed fighter. Battle energy recovers one point every 10 minutes up to 20. After at least two hours away, the entire absence counts toward a cap of 40. Surplus remains until spent.

Each fighter recovers one stamina every 20 minutes on her own clock. Common fighters hold 20, Epic 10, Ultra Rare 5 and Deadly 3. A promotion caps current stamina at the new maximum. Rarity never decreases. Tap the lightning bolt to check timers or use Moon Nectar on a fighter. A rested reserve can replace an exhausted fighter in League.

Start Unranked at League level 0. Three wins earn Iron IV. Iron through Diamond each have four divisions (IV to I), followed by Master, Grandmaster and Astral. Every 100 LP advances one division with overflow. Losses and forfeits deduct LP down to zero in the current division. Astral keeps accumulating LP. Returning players with League matches keep their old tier and start at its first division.

| Tier | League level | Minimum fighter level | Mastery | Win / loss LP |
| --- | --- | --- | --- | --- |
| Unranked | 0 | 1 | 0 | +34 / 0 |
| Iron | 1–4 | 1 | 0 | +32 / −8 |
| Bronze | 5–8 | 3 | 0 | +30 / −10 |
| Silver | 9–12 | 6 | 1 | +28 / −12 |
| Gold | 13–16 | 10 | 2 | +26 / −14 |
| Platinum | 17–20 | 15 | 2 | +24 / −16 |
| Emerald | 21–24 | 20 | 3 | +23 / −17 |
| Diamond | 25–28 | 25 | 4 | +22 / −18 |
| Master | 29 | 30 | 4 | +21 / −19 |
| Grandmaster | 30 | 35 | 5 | +20 / −20 |
| Astral | 31 | 40 | 5 | +20 / −20 |

Every deployed fighter must meet the next tier’s minimums on the promoting win. Otherwise LP stops at 99. Train or swap the listed fighters and win again. Entering a new tier grants two shared runes and three bonus marks. League opponents start up to two levels below your deployed average and can exceed it by one from Platinum onward. Quick Duel matches that average with a rating adjustment of at most one level for the opposing captain. All modes cap each opposing fighter at the deployed average rounded down plus one. The tournament uses deployed event levels, with the round limit taking precedence if lower. Reserves never raise the cap.

League rivals use the mastery rank in the table for their current tier. Master and Grandmaster rivals have one keepsake each. Astral rivals have two. Your own upgrades do not increase those bonuses. Inspect the rival lineup to see their training.

Wins earn 3, 4 or 5 marks according to difficulty, plus up to four extra marks by tier. Losses earn 2 marks. See [earnings and upgrade costs](docs/ECONOMY.md) for exact payouts and worked examples.

Trade three marks for a shared rune in League or the store. You can redeem all complete sets of three in one tap. Ability mastery costs three League marks per destination rank, up to rank 5. Each rank adds 6% to her base attack, which also powers healing and spells. League and Quick Duel use your fighter’s permanent level, mastery and keepsakes.

Castle rooms and the Coven roster show only permanent recruits. Visits and completed matches can trigger optional conversations. Replies appear in random order with equal emphasis. Each leads to a different response. Both award the same keepsake once per memory. Two consecutive deployments inspire a fighter (+6% attack). Three matches benched make her sad (−6% attack), five make her angry (+5% attack and −10% HP). Very low bond can also cause sadness. Visit, give her favorite gift or field her to help her recover.

After three matches on the bench, a fighter can request a full-screen audience between battles. Defer for two matches or ask her to stand down for six. Check the home or results screen to read her request and choose a teammate to rest. League Auto honors that lineup while everyone has energy. If difficulty-adjusted enemy power exceeds yours and a stronger lineup is available, Auto pauses to offer the swap. Closing the prompt keeps your promise. You can also defer the original request.

Auto compares all legal lineups, including rested reserves, and rechecks energy before combat. League scoring includes variant bonuses. Switching Auto off keeps the formation it chose. During combat, switching controls leaves the fighters in place.

**Chemistry** scores a team out of 100. Shared traits earn up to 40 points based on how many fighters share at least one trait with a teammate. Average pair relationships contribute up to 35. Covering frontline, ranged and healing roles earns up to 25, scaled to team size. Solo captains start at 50. Tap a team banner to see the breakdown. Auto scores each legal lineup as `power × (1 + chemistry / 400)`. The weighting guides Auto selection. Historical war bonds also change combat stats for both sides in all modes, including simulated tournament rounds.

Each deployed ally pair adds **6 chemistry and 4% team ATK**. Each rival pair subtracts the same amount. Count each pair once, cancel opposing effects and cap the result at two pairs in either direction. The displayed score stays between 0 and 100. Tap a team banner or open the Coven to see contributing pairs. Changing affinity affects the existing bond score and dialogue while the historical modifier stays tied to each pair’s past.

League uses rested recruits. Tournament Auto keeps your captain and ignores stamina. Power is an estimate, and positioning, abilities and tactics can change the result.

### Royal Ledger and progression

Open **Jobs → Royal Ledger** or tap Master Pip. The Ledger tracks 13 goals across the collection, Vault, Whispers, gifts, keepsakes, lessons, mastery, rating, Cups and daily jobs. Choose gold, crystals, runes, charms, nectar, energy or a specific gift at each milestone. Claim all rewards combines all ready tiers into one choice. Progress lasts until New Game+. Each Whispers perspective counts its furthest scene, including after replay.

- **Training** awards a personal rune for each new title and a shared rune at levels 25, 30, 35 and 40 reached through lessons. Peak bond of 40 and 65 guarantees access to the first and second keepsake stories.
- **Battle Seals** come from completed matches in any mode. Earn one per match plus one for changing captain. Open the chest in Jobs, League or a match summary. Five seals buy a choice of 250 gold, 24 crystals or one shared rune. Every third chest is gilded and doubles the selected reward. Seals are spent only on selection. Unspent seals remain until New Game+.
- **Relics** drop at a base rate of 35%. After two misses the next eligible battle guarantees a drop. Choose a target in Relics. League and Cup track misses separately. Cup finals do not drop relics.

### Benched fighters

Playing a fighter resets her missed matches and requests. After every five unanswered requests or 30 missed matches, a reserve may leave for two to five completed matches. The check waits if she is deployed or already offered in a pending Cup draft. Master Pip announces departures once. Unavailable fighters appear in gray and return silently. Forfeits do not advance either counter.

### Achievements

Open **Menu → Achievements** or **Jobs → Achievements** for 20 tracked goals and 16 secret achievements. Earned titles survive New Game+. They grant bragging rights only.

### Daily jobs

Open **Jobs** from Home or Town. Each UTC day, a recruited fighter sends a letter with one objective from each group. The rotation has 64 combinations. Progress counts before opening the board, including rereading a Vault record or using today’s free summon. Once per UTC day, expand **Swap one job** and choose a replacement in the same reward group. Completed and claimed jobs stay protected. The swap limit carries through New Game+.

| Reward | Possible objectives |
| --- | --- |
| 500 gold | Visit two fighters, read records from two fighters, visit the sender and read her record, or use the free summon. |
| 30 crystals | Accumulate 1–3 minutes of training. Simultaneous lessons each count. |
| 50 crystals | Complete two matches, finish a match using a field card, deal or heal 120 HP in completed matches, or finish a League match. |

Wins and losses count. Forfeits do not. Claim all three rewards before midnight UTC for one extra shared rune and the sender’s closing note. The reset uses the device clock.

### The Thirteenth Bell

Open **Vault → Harbor inquiry** to browse four black-and-white photographs from the siege and its aftermath. Expand a witness portrait to read their account. The thirteen accounts span all twelve fighters. Links to personal records unlock with their permanent levels. Viewing a photograph leaves unread seals and daily reading goals unchanged.

Open **Town → Castle → Vault** or enter through a fighter’s room. Each permanent recruit has four records, unlocked at levels 1, 5, 12 and 20. The final record reveals a decision from the Siege of Moonveil behind her war title. Each rivalry lists its own parchment. Reading that record reveals the reason immediately, in any order. Reading all four unlocks her oath. Older saves unlock everything earned so far. Tournament guests and temporary levels never open records. A red seal counts unread finds. Open a record to mark it read on this device.

The first Castle conversation offers a clue about an ally and the second about a rival. The Vault remembers their original history. In the arena, allies begin at +5 affinity and rivals at −5. Saved pair scores take precedence. Fighting together or against each other changes those scores, which feed team chemistry and banter. Rivals sharing a team can exchange [truce lines](public/js/data/truces.js) during the opening seconds. Once friendly, they stop trading these barbs.

[Vault records](public/js/data/vault.js) and [Castle memories](public/js/data/stories.js) share stable fighter IDs. Update both branches in the relevant recording sheet before recording a revised conversation.

### Training Grounds

Open Training from Town, League or the Coven. Choose a recruited hero and pay 100 gold per destination level for a lesson with Master Pip. Each lesson grants one permanent level, even while the game is closed. Heroes can fight during lessons. Level 2 takes 2 minutes and durations grow geometrically to 24 hours for level 40.

Auto training costs 999 crystals for one hour. Master Pip fills open slots with the lowest-level recruits first, charging normal gold tuition per lesson. The clock continues offline and while waiting for gold. Lessons already paid for finish after expiry. The pass never renews automatically.

Raise all recruited heroes to Lv 10 for a second slot and Lv 20 for a third. Later recruits keep unlocked slots open. Each lesson also earns five title marks until mastery. Each rune adds 10% of the full level’s XP to an active lesson, using personal runes first. The timer must finish the level.

### Star Summon

After formation, the guide offers the day's free summon and shows the result inline. This uses the same once-per-UTC-day claim as **Summon**. In **Coven**, tap a missing fighter to open Summon. Collection goals link to the Royal Ledger reward choices.

**Store → Pack deals** and **Summon → Pack deals** sell 1, 3, 5 or 10 five-card packs with gold and Moon Nectar. Larger bundles add runes and charms. Prices include 10%, 15%, 20% or 25% off the combined individual value. Eclipse Vault contains nine random packs and one guaranteed Eclipse. Each pack rolls independently and opens separately. **Next pack** continues the bundle. The guaranteed Eclipse opens last.

**Finish on every card** costs 10× the standard paid Summon price and covers bonus cards. The cosmetic roll uses the same relative finish weights with the plain result excluded. Free summons and bundle deals are separate.

**Summon** and **Store → Sets → Star Summon** offer the same five sizes, ×1, ×3, ×5, ×10 and ×50. Each paid card costs 160 crystals. Packs of 10 include one extra card and packs of 50 include five extra cards. Every card rolls a variant, then picks a random eligible fighter. In each block of ten paid cards within a pack, the first spare duplicate with a missing fighter in the same rarity pool becomes a recruit. This preserves rarity upgrades and progress toward Deadly. Bonus cards do not use protection.

Random draws can be Common, Epic (+5% League attack) or Ultra Rare (+10% League attack). A new fighter joins at Lv 1. A higher variant replaces the old one, keeping level and mastery. Each duplicate pays one crystal, including daily and bonus cards. Recruits, rarity upgrades and awakenings count separately. Daily duplicates leave levels unchanged. Quick Duel and Crown ignore variants for stats. In battle, names show collection rarity and guests use their base rarity. Rival name colors simulate a separate collection for each fight without changing damage. Each fighter can drop at her original rarity or higher. Owned fighters below that minimum are raised to it when a save loads.

| Minimum rarity | Fighters |
| --- | --- |
| Common | Sylvie, Yuki, Mimi, Calla |
| Epic | Lyra, Kaia, Vesper, Aurelia, Neris |
| Ultra Rare | Zahra, Rhea, Bruna |

The fifth Ultra Rare for the same fighter awakens **Deadly** automatically, including the first copy. Deadly gives +20% League attack over Common and replaces the Ultra Rare bonus. The fifth card still counts as Ultra Rare for guarantee tracking. Check a fighter’s Coven profile for progress. Older saves receive credit for an owned Ultra Rare and extra copies that can be established from recent summon history.

All draws and pack cards share two saved counters. Epic is guaranteed within 40 cards and Ultra Rare within 200. Only an exact match resets each counter, including duplicates. If both guarantees would fall on the same card, Epic arrives one draw early.


Tap **Summon history** to see the last 55 results. The center marker selects one pack per regular purchase or daily draw. Tap the pack or drag across the seam. Swipe, use the arrows or scrub through the covers, then tap the center card to turn it. Ordinary duplicates and Common recruits form separate stacks. Duplicates with a better finish show **Finish upgraded** individually and still pay one crystal. **Auto reveal** moves through duplicates quickly. Upgrades, Epic recruits, Ultra Rares and Silverlined or higher finishes get individual reveals with a half-second hover and layered bell sounds. Motion and sound settings apply. Enable **Pause auto on highlights** to stop on a recruit, upgrade, awakening, Ultra Rare or Holographic-or-higher finish. Browse to pause, or use **Reveal all** to finish immediately and focus the best unopened card. The receipt counts recruits, upgrades and duplicates once each. Tap a highlight to revisit that card. The strip also includes the highest rarity and best finish. Results save before the roll, and reopening Summon resumes unfinished packs. Tap a revealed card to replay its finish sound. The highest-rarity fighter plays their finish sound and summon line at the end. Ties favor the higher finish, then the earlier draw. Ordinary cards use a rarity chime.

Ember, Moonveil and Eclipse packs can all draw every fighter rarity. Multi-card packs always mix at least two rarities. Eclipse guarantees an Ultra Rare even at ×1. If a guaranteed Ultra Rare single conflicts with a due Epic, the pack includes the Epic as a free extra card.

Cards independently roll a cosmetic finish. In ascending order these are Handetched, Silverlined, Holographic, Golden, Dark Magic and Godlike. Each draw keeps its own finish in history. Portraits, room visits, formation previews and lobby art show the highest collected finish with a distinct seal. Open **Summon → Preview finishes** to compare all six. Live arena portraits and fighter silhouettes use rarity outlines instead. White indicates Common, blue Epic, gold Ultra Rare and violet Deadly. Finishes never change combat stats.

### Reproducing balance checks

Run `node scripts/simulate-arena.cjs [rounds] [team size] [seed]` to compare base kits in mirrored Tactical matches. Team sizes 1–5 are supported. The report includes team win rates, first signature cast starts, damage and healing per second alive, and timeouts. It includes traits but excludes chemistry, upgrades, gear and manual orders.

Run `node scripts/simulate-summons.cjs [seed]` for 1,000 fresh saves with 100 crystal summons each. The script checks spending and guarantees and reports bonus cards separately.

Run `node scripts/simulate-league.cjs [seed] [rounds per tier]` to compare Lyra and Kaia at base and Ultra rarity, then test a fresh climb using only training, mastery and battle income. Both scripts default to seed 12345. The League comparison uses 30 Tactical AI fights per tier by default, without relics or wands. Simulated time includes sequential lessons and rest. Add `--trios` after the two numbers to test every third teammate with and without keepsakes.

### Arcane Store and gifts

Open **Summon → Card sleeves** or **Store → Sets → Card sleeves** to preview designs. Moonveil is free. Buy and equip Lantern Row for 1,800 gold, Emberwing for 4,200 or Sun Court for 7,200. Changing owned sleeves is free. Sleeves affect the backs of unopened cards and survive New Game+.

The **Sets** tab sells First Light once per save. Forge Cache, Siege Reliquary, Starfall, Moonlit Garden and Lantern Row restock at midnight UTC. Each costs 15–20% less than buying its contents individually. Moon Nectar costs 300 gold per dose and stays in inventory until used. All currency is earned in game. Daily resets use the device clock and local save.

Shop for energy, shared runes, battle charms, crystals or twelve illustrated gifts. In the castle, choose **Give gift** to hear a hint before browsing. Giving an item consumes one copy. A favorite adds up to 15 bond and lifts the fighter’s spirits. A mismatch leaves bond unchanged. Her profile and gift bag remember your discoveries.

The five-point aptitude chart shows ratings out of 100, updated for level, mood, mastery and keepsakes. Tournament charts use event levels and omit permanent upgrades. The fourth point averages Force and Discipline and lists both scores in the key. These ratings describe her fighting style. Combat still uses the level, attack, health and abilities shown in the profile.

### Planning

Tap a stash relic during battle to pause and choose a living ally. Cancel to resume without spending the item. You can also drag relics from the stash to eligible allies while combat continues. A Crown Cup has its own stash and equipment until the final ends. League gear lasts for a set of five completed matches. Any drop earned at the end of the fifth starts the next set. Forfeits do not advance the League counter.

Open **Set formation** and choose a fighter and destination. You can also drag a fighter onto any of the nine positions, or focus a fighter and use the arrow keys. Drop onto an ally to swap places. Your side faces right. In manual play new recruits fill open positions from front to back. Put ranged fighters and healers in the left column yourself. Auto arranges fighters by role in League and tournaments. Dragging a fighter in either mode turns Auto off. Quick Duel always uses manual positioning, start, field cards and wand casts. Fighters still move and attack independently. Your Auto preference survives a Quick Duel.

Planning tags show both traits, role and the level used for that fight. Tap a synergy beside or below the board to see its bonuses and how many more fighters each needs. Browse by trait, rarity rank, race or role. Deployed portraits appear in color and absent fighters in grayscale. Only traits represented on the team appear. Gray entries need another matching fighter. Star boosts skill strength by 22% or 34%, Blade raises attack by 16% or 25% and Bloom increases health by 18% or 28% at two or three fighters. Vesper and Rhea leap behind the opposing line on both teams. Deploying both gives them 25% extra damage for the first three seconds.

Each fighter has a race and two traits. Race describes the fighter, and both traits count toward team bonuses. Two or three Gale fighters increase team attack speed by 8% or 14%. Two or three Ward fighters give each teammate an opening shield worth 8% or 14% of her maximum HP. Bonuses cap at three members.

| Fighter | Race | Traits | Signature |
| --- | --- | --- | --- |
| Neris | Sky harpy | Gale · Star | Stormseeker targets the strongest attacker. |
| Bruna | Basalt giant | Ward · Blade | Stonehaven protects the ally with the lowest health percentage. |
| Calla | Pearl merfolk | Bloom · Star | Tidepool heals the most wounded ally and clears her freeze. |

### Sound

The arena crowd follows the **Effects** slider. Only live battles play the crowd. The stands get louder in the final seconds and in a one-on-one fight. POW casts, knockouts, fields, heavy hits and saves trigger different reactions. The crowd fades under voice lines and stops on pause or when leaving combat.

Tap a skill name in a Coven profile to preview its sound. The soundtrack changes between Town, tournament drafts and battle. Music, Effects and Voices have independent sliders in Settings. Game audio mutes all three. Add optional MP3s using the [voice pack guide and per-fighter scripts](public/assets/audio/voices/). Playback starts after the first interaction and the mix is saved locally.

### Whispers

Open **Town → Whispers** at the fountain. Choose a character and a conversation partner. A single script works from either perspective. Only characters and partners with scripts appear. Each side remembers its own progress. Replay restarts the conversation any time.

Paste scripts below the comment in [public/whispers.md](public/whispers.md). Use `Main: Lyra` and `Partner: Kaia` on one line or separate lines to identify the pair, or omit both and let the reader identify the two speakers. Start each pair with `Scene 1 — xxxx`. Use one turn per line, such as `Lyra: *pxxx* xxx`. A leading phrase in asterisks appears as a separate delivery cue. Italics within speech stay inline. Plain and bold labels both work.

Number scenes consecutively from 1. Additional scripts for the same pair continue the chat in file order. Reopen Whispers to load newly deployed scripts. Scene headings stay hidden. Messages appear individually in a continuous scroll with five seconds between scenes. Only your draft appears character by character when motion is enabled. Your partner’s typing indicator stays visible until her complete message arrives. Each word has a 5% chance of a typo followed by a full-word correction. Each sentence has a 15% chance of one of four equally likely emoticons and an independent 5% chance to repeat the final letter of one word twice. Whispers replaces em dashes in displayed messages with commas, periods or spaces. Message tones follow the sound setting. Pause preserves the remaining delay.

### Crown Tournament

Each save gets **two entries per day** at midnight UTC. Selecting a captain spends one entry. Resuming an existing run is free, even after midnight. Each round costs one battle energy and no fighter stamina.

Draft a captain and challenge seven rival covens. Everyone starts at **Lv 1** in each new tournament. Every duplicate adds one level up to **Lv 5**. Each level adds 18% of base HP and attack. Lv 3 adds an opening barrier, Lv 4 increases critical chance and Lv 5 adds life drain. Temporary mood and battle charm effects still apply. Choose any captain, including a guest from outside your roster. Shared level ceilings are 1, 2, 2, 3, 3, 4 and 5 across seven rounds, including free picks. After round one, shops and rerolls draw up to four distinct fighters. Relative weights for a new fighter and for copies of Lv 1, 2, 3 and 4 fighters are 100, 55, 28, 13 and 5. Actual odds depend on the eligible roster. The free carousel keeps its separate selection rules. Duplicates cost the resulting level in coins for every team. Tournament drafts and carousel picks last for that run. Only summons and crystal fighter packs permanently unlock additional fighters.

A victory earns 38 rating and banks 300 gold until the vault breaks. A loss costs 24 rating and two fewer coins than a win in the next draft. Three losses break the vault. Placement prizes still pay out, and the top three earn extra crystals and runes. Auto checks affordable card combinations and can reroll once per round. A gold highlight previews the next purchase. Follow the portrait and countdown to see the cost, stat gain, new trait or lineup change. Auto summarizes the final formation before battle. Tap **Auto log** during preparation to review each purchase, upgrade and reroll for the round. Once the formation is ready, a three-second countdown begins.

Tap the stage track for the schedule and results. Select a team name for the lineup and active traits, or select a fighter on the board for details. In a live fight these views pause the action. Standings sit on the left on wider screens and open from the trophy on smaller screens. Last battle opens the previous result and rewards at the bottom right during planning.

After rounds **3 and 6**, the Celestial Carousel offers a free card to each team. Tap a portrait, swipe, or use the arrow keys to rotate through the choices. Confirm one recruit or upgrade without spending war coins. The same Lv 1 recruitment and single-level upgrade rules apply. Auto suggests the strongest fit for your squad and claims the selection after four seconds. Changing the selection resets that timer. The pending draw and the claimed reward are saved locally.

### Combat

All modes run continuous combat at 60 simulation steps per second with interpolated rendering. Frontline fighters close distance, backline casters launch projectiles, healers prioritize injured allies and guardians shield the team. Gold meters indicate signature ability charge. Blue marks your coven and orange marks opponents. Green numbers show healing. On phones tap either side’s portraits to inspect health and abilities. Directional arrows show attack targets, and the strip below the arena shows your synergies.

Kaia’s Ember Fan, Yuki’s Ice Shards and Rhea’s Thorn Burst can split an ordinary attack across up to three rivals. The main target takes normal damage and the extra strikes have 62% power. Each fighter can trigger at most two split strikes in a match. Watch for the branching aim lines and tap the fighter for her count.

Only captains can cast POW!, once per side per fight. The first deployed fighter leads in League and Quick Duel. Tournament captains keep command through board rearrangements. The violet meter fills from the captain’s own damage and effective healing. Tap her for the threshold. A defeated captain cannot pass her cast to a teammate. The battle clock freezes for a full-body casting animation. POW! lands as the arena returns. Only the casting captain and spell animate for 0.5 seconds before combat resumes. If both captains qualify, the second must still be alive and able to cast after the first impact. Add `pow.mp3` for allied captains and replace the empty `enemy-pow.mp3` for rival taunts in each folder. Find the scripts in the README inside each [voice folder](public/assets/audio/voices/).

Use a card or press **1–4** to activate a five-second field. All four cards share a 20-second cooldown. Each team can activate at most two fields per fight, including Auto and bots. Crosswind boosts speed on the flanks, Bastion reduces damage at center, Sanctuary improves incoming healing at home, and Conduit accelerates signature charge past midfield. The highlighted cells on each card show its area. Look for golden wind trails, blue crystal panels, green ripples or violet lightning on the field. Matching effects follow the allies receiving the bonus.

After two consecutive wins, tap the timed wand prompt or press **Space** once during the next fight. Three wins empower it. Pause with **Escape** or tap a portrait to inspect a fighter.

Above three targets, Heart Pulse and Dawn Guard give less healing and shielding per ally. Solar Flare spreads its three-target damage across the larger group, and Daybreak splits its secondary damage.

At 30 seconds, healing falls and attack damage begins rising at an accelerating rate. At 40 seconds, the greater sum of surviving HP fractions wins. Ties favor the defending team.

## Castle animations

Upload `visit.mp4` or `visit.gif` to the fighter’s lowercase folder in [public/assets/characters](public/assets/characters). For example, use `public/assets/characters/kaia/visit.mp4`. Vercel detects new files at deploy time. When testing locally after a media change, run `node scripts/room-media.cjs` first.

Use a muted H.264 MP4 or a GIF exported to loop forever. Portrait (360 × 640) and landscape (16:9) clips fit without cropping. MP4 takes priority, followed by GIF. Rooms without a clip use the original portrait. The game reserves the frame before the clip loads so controls stay in place.

## Run locally

From `AstralVow-Vercel/`, run `python3 -m http.server 8000 --directory public` and visit <http://localhost:8000/>. Use HTTP so the browser can load the SVG icon sheet and audio.

Run `node --test tests/*.test.cjs` with Node 18 or later for combat, progression, training and draft checks.

With Python Playwright and Chromium installed, run `python3 scripts/ui-smoke.py http://localhost:8000/` against the local server to check keyboard navigation and panel widths in portrait, landscape and desktop layouts.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/index.html` | Page structure and ordered stylesheet and script loading |
| `public/css/` | Shared styles, town, lobby, tournament, castle and battle layouts |
| `public/js/data/` | Character stats, room assignments, preferences and stories |
| `public/js/state.js` | Browser saves, currencies, roster and energy timers |
| `public/js/battle/` | Card orders, combat rules and in-battle controls |
| `public/js/render/` | Character animation, camera, effects and lighting |
| `public/js/league.js` | League progression, mastery, difficulty and tournament entry |
| `public/js/market.js` | Store, purchases and inventory artwork |
| `public/js/summon.js` | Daily and crystal summons, rewards and reveal sequences |
| `public/js/training.js` | Offline lessons, training slots and grounds progression |
| `public/js/tournament.js` | Draft, bots, standings and round progression |
| `public/js/carousel.js` | Free picks, saved selection, bot picks and Auto timing |
| `public/js/welcome.js` | First-time naming and interactive formation guide |
| `public/js/main.js` | Input, startup and game loop |
| `public/assets/` | Character sheets, scenes, UI artwork, audio and fonts |
| `public/vendor/` and `public/licenses/` | Local Three.js r160 and third-party licenses |

The scripts are classic deferred scripts. Keep them in dependency order in `index.html`, with `main.js` last. Character IDs connect sprite cells, story entries, and saves. Keep existing IDs stable when editing the roster.

Progress uses the browser’s local storage key `astral-vow-1`. Each origin has its own save. Progress from a downloaded HTML file or a Vercel preview URL does not automatically move to a production domain. Rivals are simulated locally.
