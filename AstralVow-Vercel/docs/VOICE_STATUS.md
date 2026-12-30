# Voice recording handoff

**Start here before generating.** Pull the latest main branch and run `python3 scripts/voice-status.py` from `AstralVow-Vercel` with FFmpeg installed. The script refreshes the inventory below. Check for manual uploads and pending ElevenLabs jobs before requesting a take. Preserve every working recording, including Aurelia’s own uploads.

<!-- inventory -->
**251 of 252 playable** · 1 missing · 0 empty · 0 broken

Each name links to the full script. Only decoded clips with nonzero audio count.

| Fighter | Voice | Playable events | Remaining | Broken events |
| --- | --- | --- | ---: | --- |
| [Bruna](../public/assets/audio/voices/bruna/README.md) | Sorrel | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Calla](../public/assets/audio/voices/calla/README.md) | Bella | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Kaia](../public/assets/audio/voices/kaia/README.md) | Lily | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Lyra](../public/assets/audio/voices/lyra/README.md) | Alice | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Mimi](../public/assets/audio/voices/mimi/README.md) | Jessica | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Neris](../public/assets/audio/voices/neris/README.md) | Laura | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Rhea](../public/assets/audio/voices/rhea/README.md) | Jess | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Sylvie](../public/assets/audio/voices/sylvie/README.md) | Louise | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Vesper](../public/assets/audio/voices/vesper/README.md) | Duchess | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Yuki](../public/assets/audio/voices/yuki/README.md) | Elowen | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Zahra](../public/assets/audio/voices/zahra/README.md) | Matilda | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a, story-2-reply-b | 0 | — |
| [Aurelia](../public/assets/audio/voices/aurelia/README.md) | Sarah | visit, visit-sad, visit-happy, gift-hint, gift-received, gift-liked, gift-disliked, captain-selected, enemy-pow, pow, captain-win, captain-loss, summon, level-up, request, story-1-intro, story-1-reply-a, story-1-reply-b, story-2-intro, story-2-reply-a | 1 | — |
<!-- end inventory -->

## Where to resume

All eleven other fighters are complete. Only Aurelia remains. Continue with story-2-reply-b starting with Aurelia. Use ElevenLabs flow `P6BymdiP8WXUnxbtD9W0`. Recording sheets identify selected takes. Aurelia’s POW!, victory and sad visit were supplied by the owner. Keep her existing takes and record her remaining lines **after all other fighters**.

For the other eleven, work across the cast one event at a time. Skip playable files and check any broken files with the owner before replacing them.

1. Allied POW!, then enemy POW! with the same voice and a taunting delivery.
2. Captain victory, captain defeat, any missing main visits, then summon.
3. Sad and happy visits, captain selection, level up and deployment requests.
4. Gift hints, receipt and reactions, then both story introductions and their replies.

## Allied POW! prompts

Use the first unrecorded entry in this order. Bracketed directions go to ElevenLabs only. Aim for a clear call around 1.2 seconds. Preserve intelligibility if a line runs longer.

| Fighter | English prompt |
| --- | --- |
| Kaia | `[fierce shout] Burn brighter!` |
| Sylvie | `[gentle, urgent] Bloom again!` |
| Vesper | `[sultry, commanding] One last dance!` |
| Yuki | `[mischievous] Hush. [shouts] Freeze!` |
| Zahra | `[confident shout] Break the dawn!` |
| Mimi | `[playfully belting] Sing with me!` |
| Rhea | `[commanding] From above!` |
| Neris | `[excited shout] Call the storm!` |
| Bruna | `[firm shout] Hold the line!` |
| Calla | `[bright battle cry] Tide, rise!` |

## Recording and release

- Use English `eleven_v4`. Read the exact voice ID and acting direction from [cast.json](../public/assets/audio/voices/cast.json). Use the linked character sheet above for the exact dialogue. Keep API keys and temporary download URLs out of Git.
- Request one take per empty or missing slot. Save the generation ID in the fighter’s recording sheet with the voice, model and any audio edits. Recover a completed job by ID instead of generating twice.
- Listen for the correct words and speaker. Save under `public/assets/audio/voices/<lowercase fighter>/<event>.mp3`. Use [the event guide](../public/assets/audio/voices/README.md) for trigger rules.
- Match the sheet and the visible words. Check [action and enemy lines](../public/js/voices.js), [POW! titles](../public/js/battle/hud.js) and [journal dialogue](../public/js/data/stories.js). The main visit always plays for neutral moods. Sad or Inspired visits have a 50% chance to try the corresponding variant, with fallback to the main line.
- Refresh this inventory, update the handoff paragraph, run `node tests/voices.test.cjs` and check playback in game. Commit the audio, caption changes and handoff together. Verify the main branch after push.
