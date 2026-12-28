# Optional character voices

[Recording status and next takes](../../../../docs/VOICE_STATUS.md)

Put an MP3 beside the recording sheet in the fighter’s folder, then commit and redeploy. Keep folder names and filenames lowercase. Use real MP3 audio, with no extra extension. No import, build or recording manifest is required. Start with one clip and leave the rest out.

For example, put Lyra’s greeting in `AstralVow-Vercel/public/assets/audio/voices/lyra/visit.mp3`. Open Town → Kingdom Castle → Lyra to hear it. Check **Game audio** and **Voices** in Settings. Reload after deploying new clips.

## ElevenLabs cast

Use [cast.json](cast.json) for every new English line. Look up the lowercase fighter folder in `characters` and pass its `voice_id` with the listed model. Voice names can change. Keep the same ID across visits, stories, gifts and combat. If a voice becomes unavailable, check with the project owner before recasting. Each recording sheet describes the character’s delivery.

## Recording sheets

Each sheet lists the exact in-game dialogue and player choices. Record the fighter’s words only. You can use your own lines for actions without dialogue.

[Lyra](lyra/) · [Kaia](kaia/) · [Sylvie](sylvie/) · [Vesper](vesper/) · [Yuki](yuki/) · [Aurelia](aurelia/) · [Zahra](zahra/) · [Mimi](mimi/) · [Rhea](rhea/) · [Neris](neris/) · [Bruna](bruna/) · [Calla](calla/)

Visits use the main greeting for Steady and Angry fighters. Sad and Inspired fighters have an even chance of using their mood recording. Empty, missing or invalid recordings fall back to the main greeting and subtitle. The scripts on each recording sheet must match the corresponding journal entry in `public/js/data/stories.js`.

## Filenames for every fighter

| MP3 | When it plays |
| --- | --- |
| `visit.mp3` | Enter her room for a visit. A short greeting works across moods. |
| `visit-sad.mp3` | Sad only, 50% chance. Record the sad greeting on her sheet. |
| `visit-happy.mp3` | Inspired only, 50% chance. Record the happy greeting on her sheet. |
| `gift-hint.mp3` | Open her gift bag. |
| `gift-received.mp3` | Give any gift successfully. Keep this acknowledgment short. |
| `gift-liked.mp3` | After receipt of her favorite gift. |
| `gift-disliked.mp3` | After receipt of any other gift. |
| `captain-selected.mp3` | Select her as tournament captain. |
| `enemy-pow.mp3` | Rival captain taunt. Replace the empty placeholder with your recording. See each recording sheet for the onscreen line. |
| `pow.mp3` | Allied captain activates POW! Once per fight. Keep it under 1.2 seconds for the fullscreen scene. |
| `captain-win.mp3` | Her team wins a match. |
| `captain-loss.mp3` | Her team loses a match. Forfeits stay silent. |
| `summon.mp3` | Reveal her individually, including duplicates. |
| `level-up.mp3` | Spend runes to raise her permanent level. |
| `request.mp3` | Open her request to join the lineup. |
| `story-1-intro.mp3` | Open her first memory. |
| `story-1-reply-a.mp3` | Her response to choice A in memory 1. |
| `story-1-reply-b.mp3` | Her response to choice B in memory 1. |
| `story-2-intro.mp3` | Open her second memory. |
| `story-2-reply-a.mp3` | Her response to choice A in memory 2. |
| `story-2-reply-b.mp3` | Her response to choice B in memory 2. |

The tournament captain speaks after each round. League and Quick Duel use the first ally in the deployed lineup. Story A and B follow the **choice text** shown in each sheet, even when the game shuffles the choices. Replay a completed memory to check both replies.

All clips are optional. Missing, empty or undecodable clips are skipped independently, so a reaction can play without a receipt. The game stops old lines when another voice starts or you leave the relevant screen. Clips load on demand with a 4.5-second fetch timeout. Short, consistently leveled mono recordings work well.
