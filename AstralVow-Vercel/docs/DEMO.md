# Astral Vow · Offline demo

## Run locally

The ZIP includes a built `game` folder. Extract the archive, open a terminal in the folder containing `game`, then run the following command. Windows users can replace `python3` with `py`.

```sh
python3 -m http.server 8314 --bind 127.0.0.1 --directory game
```

Open [http://127.0.0.1:8314/](http://127.0.0.1:8314/) in Chromium or Chrome. The local server works without internet access. Keep it running while filming. Opening the HTML file directly bypasses the web server and breaks the offline setup.

For a source checkout, run these commands from `AstralVow-Vercel` with Node 22 and Python 3.

```sh
node scripts/build-demo.cjs
python3 -m http.server 8314 --bind 127.0.0.1 --directory dist/demo
```

The demo uses local saves and computer opponents. It ships without account controls or developer shortcuts. All game media runs locally, including voices, 3D models and animated room visits. Leave the browser open until Settings shows **Demo ready for offline play**. A cache failure still permits play with the local server running.

## Before recording

- Use a separate browser profile for a new team. Keep the same profile, address and port for retakes. Clearing site data also erases that profile’s save.
- For a true cold open, start capture before opening the URL. For a retake, use **Settings → Replay prologue**, then **Settings → Tutorial** if needed. Replays preserve progress and do not reset the free summon.
- Check the audio after the first click. Record a short test with game sound and narration together. Turn off desktop notifications and confirm that the capture includes the bottom row of buttons.
- Use **Relaxed** difficulty for a smoother first fight. Keep **Classic** for the first recording. Rehearse 3D on the recording machine before switching views. A software-rendered browser check cannot predict GPU performance during capture.

## Ten-minute shot list

| Time | Gameplay | Story beat |
| --- | --- | --- |
| 0:00–0:35 | Read the four panels, then choose **Welcome them**. | Kaia jumps early, Lyra spots your gates, and the survivors ask for shelter. Hold on the wink. |
| 0:35–1:30 | Name the coven, try the formation lesson and claim the free summon. | Explain why Kaia takes the front and Lyra casts from behind. |
| 1:30–2:15 | Visit Town, then start Kaia’s first lesson if you have 200 gold. | Let the town breathe for a few seconds. Training takes about two minutes. |
| 2:15–3:30 | Open Summon and reveal one five-card pack if you have 800 crystals. | Let the reveal play. A duplicate is a chance to explain crystals. |
| 3:30–4:25 | Browse a discovered hero in the encyclopaedia. Check the lesson and formation. | Show a collected finish or preview the locked silhouettes. |
| 4:25–5:55 | Open **Menu → Story**, read the first chapter and play a Classic fight. | Show one field cast and leave time for the hit sounds. |
| 5:55–7:10 | Switch to 3D in Settings, then retry or advance. | Compare an attack in both views. If recording stutters, stay in Classic. |
| 7:10–8:45 | Play a solo League match. Show the result and rank progress. | Explain the next goal without implying a human opponent. |
| 8:45–9:35 | Visit the Royal Ledger and look at an achievement or a hero’s story. | Show what carries over and what the team might try next. |
| 9:35–10:00 | Return to Town and finish on the floating summon crystal. | Echo Lyra’s promise to bring the others home. |

No specific drop, victory or tournament unlock is required. The opening Story battle can take several attempts on Tactical. Story retries are free. If a battle runs long, trim the Ledger segment.

## Repeat the checks

Run these commands from the project directory. The browser scripts need Python Playwright and Chromium, plus the local server above. They create isolated browser sessions.

```sh
node --test tests/*.test.cjs server/test/*.test.cjs
python3 scripts/demo-smoke.py http://127.0.0.1:8314/
python3 scripts/ui-smoke.py http://127.0.0.1:8314/
node scripts/simulate-arena.cjs 200 3 12345
node scripts/simulate-summons.cjs 12345
node scripts/simulate-league.cjs 12345 30
```

The demo check validates all four panels at six viewport sizes, tutorial rewards, offline reload, audio decoding, the story archive, 3D loading and save persistence. Pass a screenshot directory as the second argument to capture the opening. The UI check exercises additional game panels and controls. The simulations use a fixed seed for comparisons across builds.
