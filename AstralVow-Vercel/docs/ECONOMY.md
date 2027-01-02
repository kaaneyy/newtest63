# Moonveil rewards and progression

The League pays marks for long-term upgrades. Quick Duel gives the most immediate gold and crystals per win. Crown spreads its rewards over seven rounds and a final placement prize. All shop prices use earned gold.

## Match earnings

The table shows Tactical payouts. For a victory, multiply gold and crystals by 0.8 on Relaxed or 1.2 on Expert, rounding each amount to the nearest integer. Defeats pay a fixed amount. A forfeit pays no match rewards or League credit. Ranking and tournament losses still apply.

| Mode | Victory gold | Victory crystals | Defeat gold | Defeat crystals |
| --- | ---: | ---: | ---: | ---: |
| Star League | 600 | 40 | 240 | 16 |
| Quick Duel | 800 | 60 | 280 | 20 |
| Crown round | 400 | 32 | 120 | 8 |

League victories also give 3, 4 or 5 marks on Relaxed, Tactical or Expert. Use the starting tier for bonus marks. Silver adds 1, Gold 2, Platinum and Emerald 3, Diamond and higher 4. A Tactical Astral win earns 8 marks. League defeats give 2 marks. Trade 3 marks for 1 shared rune. Each new tier gives 2 shared runes and 3 extra marks.

## Crown placement

| Place | Tactical gold | Crystals | Shared runes |
| --- | ---: | ---: | ---: |
| 1 | 3,200 | 320 | 4 |
| 2 | 2,200 | 200 | 3 |
| 3 | 1,500 | 120 | 2 |
| 4 | 1,000 | 0 | 0 |
| 5 | 700 | 0 | 0 |
| 6 | 400 | 0 | 0 |
| 7 | 200 | 0 | 0 |
| 8 | 0 | 0 | 0 |

Only placement gold uses the victory multiplier. Each win adds 300 gold to the prize vault. A third loss permanently empties it for that run. The surviving balance is included in the final gold bonus. Previous saves retain already banked gold until payout or a third loss. Draft coins expire after the event.

## Worked examples

- **First promotion.** Three consecutive Tactical wins from Unranked pay 1,800 gold, 120 crystals, 15 marks and 2 promotion runes. Trading the marks and buying two single runes yields 9 shared runes total.
- **Five matches.** Five Tactical League matches starting Unranked with three wins and two losses, plus all three daily jobs, yield 2,780 gold, 232 crystals, 19 marks and 3 shared runes including the promotion. Trading the marks and buying three single runes gives 12 runes total, with 1 mark and 80 gold left.
- **Tournament sweep.** A Tactical 7–0 run pays 2,800 gold from rounds, 2,100 from the vault and 3,200 for first place. That is 8,100 gold, 544 crystals and 4 runes, down from 31,700 gold and 1,580 crystals with 3 runes. Two tournament entries refresh at midnight UTC. Every fight costs one battle energy. Only League also spends one stamina per deployed fighter.
- **Later levels.** Each upgrade costs its destination level in runes. Starting at Lv 1, reaching Lv 5 costs 14, Lv 12 costs 77, Lv 20 costs 209 and Lv 40 costs 819. Five Tactical Astral victories give 40 marks and 3,000 gold, enough for 16 shared runes at single-item prices. Training, packs, duplicates and jobs provide additional paths.

A single rune costs 900 gold. The 5- and 15-rune sets reduce the price to 765 and 720 gold per rune. One summon costs 160 crystals or 2,000 gold through the crystal exchange. Random fighter packs cost 160, 480, 800, 1,600 or 8,000 crystals for 1, 3, 5, 10 + 1 or 50 + 5 cards. Bonus cards advance guarantees. Each 300-gold Moon Nectar restores one stamina to a chosen fighter. Battle energy cannot be purchased.

Run `node tests/economy.test.cjs` to check payout scaling, promotion timing and Crown settlement. The reward tables live in [league.js](../public/js/league.js), with settlement in [combat.js](../public/js/battle/combat.js) and [tournament.js](../public/js/tournament.js).

## Cards, chests and daily choices

| Mechanic | Reference | Moonveil implementation |
| --- | --- | --- |
| Daily flexibility | [Hearthstone progression and quest rerolls](https://hearthstone.blizzard.com/en-us/news/23534414) | A single daily swap previews alternatives and keeps the original reward. |
| Themed chest upgrades | [Clash Royale Frostfire Lucky Chest](https://supercell.com/en/games/clashroyale/blog/news/frostfire-lucky-chest/) | A Moonveil chest turns gilded every third claim. Players pick one visible prize and can bank their seals. |
| Collectible cosmetics | [Hearthstone cosmetic rewards](https://hearthstone.blizzard.com/en-us/news/23534414) | Gold buys permanent card sleeves at a fixed price. They have no effect on combat or pack results. |

The reference games informed the design. The amounts and timing above are specific to Astral Vow. The local save has no spending or retention telemetry. These checks measure progression and payout correctness only.

- A player keeping one captain earns enough seals for three chests in 15 completed matches. Switching captains after each match takes eight. The third chest gives two units of the selected prize. Choosing crystals three times pays 96 crystals instead of the previous 72.
- Run `node scripts/simulate-summons.cjs 12345` to check the crystal balance of each profile. The reference run produced 95,194 duplicate crystals from 109,000 cards across 1,000 profiles. Each duplicate pays once at settlement, even if a pack is reopened.
- At 600 gold per Tactical League win, Lantern Row costs three wins, Emberwing seven and Sun Court twelve, before other income or spending. The player can preview the design before spending. No real-money payment is involved.

## Encyclopaedia and Card Trader

Summon settlement records one lifetime count per character, rarity and finish in the player's story save. Each exact repeat adds one spare of that rarity. The existing crystal reward and progress toward Deadly still apply separately. Reopening a pack or looking at a card cannot mint spares.

Older saves can recover up to 55 recent receipts. An equipped finish with no matching receipt appears as an archive card because the original rarity is unknown. The trader accepts only documented repeats. Trading deducts from the pooled spare balance and preserves the illustrated collection, lifetime counts, equipped finishes and awakening progress.

| Spare cost | Reward |
| --- | --- |
| 3 Common | 1 Moon Nectar |
| 8 Common | 1 Enhancement Rune |
| 2 Epic | 1 Battle Charm |
| 4 Epic | 80 crystals |
| 1 Ultra rare | 320 crystals |

Each offer supports whole sets up to 1,000 spare cards per transaction. Max rounds down to complete sets, so 1,000 spare Common cards buy 333 Moon Nectars with one spare left. Promotion never removes a fighter from the original draw pool. A Common recruit promoted to Epic can still unlock a Common Godlike edition.

The crystal offers pay half a regular draw for four Epic repeats or two draws for one Ultra rare repeat. The first Common exchange covers a single point of stamina, so a small stack can fund another visit to the arena.
