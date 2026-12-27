# Astral Vow

Moonveil Arena is a browser game with animated 2D battles, a seven-round tournament, and character stories. All assets, fonts, and Three.js are included.

## Deploy on Vercel

1. Put the contents of this folder in your GitHub repository. Keep `vercel.json` and the `public/` directory together at the repository root.
2. Import the repository into Vercel. Leave Root Directory at the repository root. If prompted for a framework, choose **Other**.
3. Deploy. The configuration serves `public/` directly. No build command, package install, environment variables, or database are required.

## Run locally

From the repository root, run `python3 -m http.server 8000 --directory public` and visit <http://localhost:8000/>. Use HTTP so the browser can load the SVG icon sheet and audio.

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
