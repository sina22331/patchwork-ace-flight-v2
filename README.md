# patchwork-ace-flight-v2
[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sina22331/patchwork-ace-flight-v2/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sina22331/patchwork-ace-flight-v2/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

## PATCHWORK ACE II — 36 Farms, 180 Spray Gates, 18 Crop Contracts, 8 Weathers

A gentle crop-dusting flight game over quilt fields at golden noon. You fly a
patchwork biplane in chase view over recognisable patchwork terrain — crop
rows, a winding river, red barns, a turning stone windmill, hay bales and a
dirt runway — threading golden spray gates, laying mist over the fields, and
watching every farm's coverage % climb. Altitude, airspeed and heading stay
lit on the HUD the whole flight. There are no crashes: miss a gate and it
waits, coming round again further ahead.

## The quantified season (all of it implemented, data-driven)

- **36 named farms** on a 6×6 patchwork grid, each keeping its own
  **coverage % and soil-moisture %** overnight — sprayed ground stays sprayed.
- **18 crop contracts**, each a **10-gate** spray run = **180 spray gates**.
- **12 crops** (wheat, sunflower, lavender, poppy, flax…), each with an
  inspection card: price per bale, moisture, spray type.
- **8 weathers** (Golden Calm, Crosswind, River Mist…) that change wind
  drift, sky and contract pay multiplier.
- **24 named landmarks** you actually fly past — red barn, stone
  windmill, water tower, stone bridge, pond mirror, chapel spire… —
  each announced by name as you pass it, a **28-day season calendar** with market days, a frost
  warning and the Harvest Fair, a "best today" crop price ticker.
- **6 upgrades**, **8 achievements**, SS–C ratings, medals, a day ledger,
  and an **Endless Sky** mode with ever-renewing gates.

## How to play

- **← → / A D** bank, **↑ ↓ / W S** climb and sink (low passes spray wider),
  **hold SPACE** to open the spray booms. Mouse or touch drag also steers;
  there is a big on-screen SPRAY button for touch.
- Thread all 10 gates of a contract, raise the farm's coverage, bank the pay
  plus a clean bonus at 68%+ coverage. Pick the next job on the Contract
  Board, inspect the quilt on the Farm Map, then fly the next day.
- **P** pause, **H** help, **M** sound (gentle procedural pad music, off
  until you turn it on), **Esc** back / end an Endless run.

## Tech

Plain static files, no build step, no network requests, no external assets:
`game/index.html` plus ES modules under `game/src/` (`data.js` tables,
`art.js` procedural painting, `panels.js` HUD and boards, `audio.js`
WebAudio, `main.js` flight model and input). Open `game/index.html` through
any static server and play. `main.ts` hands the entry in: it copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with
the kit's vendored `buildDossier`.

