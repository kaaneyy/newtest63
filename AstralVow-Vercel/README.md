# Astral Vow

Moonveil Arena is a browser game with animated 2D battles, a seven-round tournament, and character stories. All assets, fonts, and Three.js are included.

## Deploy on Vercel

1. Import the GitHub repository in Vercel. Set **Root Directory** to `AstralVow-Vercel` and choose **Other** as the framework.
2. Deploy. The configuration serves `public/` directly. No build command, package install, environment variables, or database are required.

## Play

Choose Quick Duel for a three-on-three match or Arena War for a seven-round league against seven bots. Draft a captain and recruit allies from the four offers. Scout shows matchup advice and can optimize the lineup. Auto drafts, starts each War round, issues tactics and casts the wand.

Both modes run continuous combat at 30 simulation steps per second. Frontline fighters close distance, backline casters launch projectiles, healers prioritize injured allies and guardians shield the team. Gold meters indicate signature ability charge. Blue marks your coven and orange marks opponents. Green numbers show healing.

Tap the four tactics or press **1–4** for Rush, Guard, Mend and Focus. After two consecutive wins, tap the timed wand prompt or press **Space** once during the next fight. Three wins empower it. Pause with **Escape** or tap a portrait to inspect a fighter. The report button shows damage and healing by fighter.

At 30 seconds, damage rises and healing falls. At 40 seconds, the greater sum of surviving HP fractions wins. Ties favor the defending team.

## Run locally

From `AstralVow-Vercel/`, run `python3 -m http.server 8000 --directory public` and visit <http://localhost:8000/>. Use HTTP so the browser can load the SVG icon sheet and audio.

Run `node --test tests/arena.test.cjs` with Node 18 or later for deterministic arena checks.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/index.html` | Page structure and ordered stylesheet and script loading |
| `public/css/` | Shared styles, town, lobby, tournament, castle and battle layouts |
| `public/js/data/` | Character stats, room assignments, preferences and stories |
| `public/js/state.js` | Browser saves, currencies, roster and energy timers |
| `public/js/battle/` | Card orders, combat rules and in-battle controls |
| `public/js/render/` | Character animation, camera, effects and lighting |
| `public/js/tournament.js` | Draft, bots, standings and round progression |
| `public/js/main.js` | Input, startup and game loop |
| `public/assets/` | Character sheets, scenes, UI artwork, audio and fonts |
| `public/vendor/` and `public/licenses/` | Local Three.js r160 and third-party licenses |

The scripts are classic deferred scripts. Keep them in dependency order in `index.html`, with `main.js` last. Character IDs connect sprite cells, story entries, and saves. Keep existing IDs stable when editing the roster.

Progress uses the browser’s local storage key `astral-vow-1`. Each origin has its own save. Progress from a downloaded HTML file or a Vercel preview URL does not automatically move to a production domain. Rivals are simulated locally.
