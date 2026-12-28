# Three ways to make Moonveil fights worth watching

Design proposals only. Prototype each separately. Start with **Living Vows** because it gives the first two recruits a reason to fight together, and switching captains changes the story of a rematch.

| Approach | Player decision | Moment to watch | Main risk |
| --- | --- | --- | --- |
| Borrowed Stars | Which guest can I call with this field? | A portrait comes alive on the battlefield | Luck outweighs positioning |
| Opening Gambits | How should my fighters line up? | Two fighters execute the opening I planned | One formation always wins |
| Living Vows | Who makes a promise to whom? | A fighter gives up an attack to keep her word | A rescue looks like bad targeting |

All three keep simultaneous combat, hidden enemy planning, the four-card dock and one captain POW! per side. Use a short sound and a visible movement to explain each event. Keep the center of the phone screen clear. Reserve fullscreen pauses for POW!.

## 1. Borrowed Stars · gacha

**At the opening bell**, two of the existing field cards flip over in place. Each reveals a free guest and a condition. Both ordinary cards remain playable. The first field you cast spends that opportunity. Deal a fresh pair only if the second charge becomes available.

**A fight to picture.** Your captain is surrounded in the center. Bastion shows Kaia and two empty shield pips. Sanctuary offers Sylvie if someone receives healing at home. Tap Bastion. Each hit reduced by the field rings against steel and lights a pip. On the second hit, Kaia appears at the perimeter, cuts across the last attacker and dissolves into embers. If the opponents leave the center before two hits land, Bastion still protects the team.

**Prototype.** Attach one assist to each field and randomly light up two. Kaia counters on Bastion, Sylvie shields the first ally healed in Sanctuary, Neris gives a flank runner a burst of movement on Crosswind, and Yuki briefly slows the target of the first signature cast from Conduit. Show a spectral outline so a guest is distinct from a deployed copy. A guest never occupies a slot, adds a trait, charges POW! or joins the roster.

Keep the five-second window, 20-second shared cooldown and two-cast limit. Start with an assist worth at most one ordinary hit or its defensive equivalent. Both sides draw under the same rules. Collect guest artwork with cosmetic rarity. No currency, paid redraws or permanent combat boosts.

**Auto and test.** Extend `chooseTactic` and `arenaOrder` in [the engine](../public/js/battle/engine.js). Score field coverage and the likelihood of meeting the condition. Show “Bastion · two attackers in range.” Run the same match with several guest deals. Check whether players change their card choice and how often a different draw alone reverses the result.

## 2. Opening Gambits · tactical autobattler

Use the formation planning familiar from TFT and the readable opening exchanges of AFK Arena. A pair of fighters can rehearse one move on the existing 3×3 grid. Drag them into position, then tap the connecting line to commit. The line doubles as a preview. Keep the opponent hidden until the bell.

| Formation | Opening move | Counterplay |
| --- | --- | --- |
| Guardian directly in front of a ranged ally | **Intercept.** Step back to take the first direct basic hit aimed at her in the first five seconds. | The vacated lane is open. An early weak hit can spend the guard. |
| Ranged allies on opposite flanks | **Crossfire.** Aim their first ordinary shots at one enemy both can reach. | A central defender can draw both. Without a shared target, fire normally. |
| Assassin beside a duelist | **Feint.** Delay the leap until the duelist connects or two seconds pass. | The assassin remains exposed while waiting. |

**A fight to picture.** Vesper leaps at Zahra. Bruna turns and catches the strike on her hammer. Zahra fires over Bruna’s shoulder. On the other flank Kaia runs through the gap. A single shield flash and a metallic impact show the trade.

**Auto and test.** Start with Intercept alone. Auto and bots commit using only their own lineup and display “Bruna guards Zahra.” Move the existing hit to Bruna once, preserve its attacker and exclude area attacks, signatures and POW!. Compare backline survival and fight length with the same starting positions. Watch a muted phone replay and ask which fighter took the hit.

## 3. Living Vows · character stories in combat

**In planning**, tap a partner for the captain. In a two-fighter lineup the partner is automatic. The captain makes a one-line promise. Show a small linked emblem on their portraits. The promise can trigger once per team, even with low bond. Reversing the captain changes what the pair will do.

**Kaia leads.** “If they get past me, I’m coming back.” Vesper dives behind the front line. The first enemy hit that leaves Lyra alive below half health lights a constellation between the pair. On her next normal action Kaia rushes along it and swings at Lyra’s attacker instead of finishing her own target. The nearly defeated enemy she left behind can now cast. A blade scraping across stars makes the change of target easy to follow.

**Lyra leads.** “Follow my star. I’ll bring you home.” When a hit leaves Kaia alive below half health, Lyra spends her next ordinary attack tracing a retreat. Kaia follows the line toward Lyra’s starting tile. A pursuing melee enemy must close the distance again, but a ranged attacker can keep firing. Lyra’s missing shot might cost the kill.

**The master sorcerer’s choice.** Honor the vow by default. Until the captain’s next action, tap the linked portraits to release her from it. A small wand gesture breaks the thread. No new countdown or extra card row. A defeated partner cancels the action. Resolve any ongoing POW! first and recheck both fighters. No bonus action, extra POW! charge or new immunity.

**Auto and test.** Auto and bots keep the promise unless the danger has passed or the captain can finish a more urgent threat. Show the decision once in the battle report, for example “Lyra gave up a shot to pull Kaia clear.” Use the existing pair relationship for tone. A rival says “You still owe me a duel.” A friend says “I’ve got you.” Castle memories could personalize the trail without increasing strength.

Prototype just these two directions in Star League. Use [pair relationships](../public/js/tournament.js) and queue the trigger after damage in [the engine](../public/js/battle/engine.js). For a larger roster, reuse vows by role and reserve custom choreography for special pairs. Avoid writing a separate combat system for every possible pairing.

## First playtest

Run the same Kaia and Lyra fight against Vesper and a ranged opponent with each captain, then repeat with vows disabled as a control. Keep formation, levels and random seed fixed. Try manual and Auto at phone size. After one replay, ask “Who changed course, why, and what did it cost?” Then offer a rematch. Track whether players voluntarily switch captains and whether they can predict the new outcome. If the rescue is hard to read, improve the trail and impact before adding more effects.
