# Taman Embun — A Four-Season Garden Game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/fahrimoh004-stack/best-gardening-game-01/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/fahrimoh004-stack/best-gardening-game-01/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original, complete gardening game built for the make.fun "Make the best
gardening game" bounty. You keep a little garden alive through four seasons:
plant seeds in twelve beds, keep them watered with your can, chase off the
snails that crawl in after ripe crops, pull weeds, and sell the harvest to
buy more seeds. A crop left thirsty withers — and a withered crop or a
snail's dinner costs one of your three hearts.

## Play it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser — no network requests, no build step, no libraries:

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Mouse and keyboard: click beds, the pond, seed packets and tools; keys
`1–4` pick a seed, `W` watering can, `S` shovel, `N` bug net, `P` pause,
`M` mute, `Enter` start / play again.

## What's in the garden

- **Twelve beds, five growth stages** — seed, sprout, leafy, budding, ripe —
  drawn per crop (tomato, carrot, pumpkin, sunflower), each with its own
  price, growth time and favourite season.
- **A watering can with a gauge** — every watering costs water; click the
  pond to refill. Rainy days water every bed for free, sunny days dry
  them faster.
- **Seed & harvest inventory** — seed counts, a shop to buy more with
  earned coins, and a harvest basket that tallies every crop sold.
- **Season calendar on screen** — four seasons of 30 days each, with the
  current day highlighted and past days filled in, plus the weather
  (sunny / cloudy / rain) and the round number up top.
- **Snails and weeds** — snails crawl in from the garden edge toward ripe
  crops (click one to catch it, extra coins with the net); weeds slow a
  bed until you pull them with the shovel.
- **Score, coins, three hearts, game over** — harvests pay coins and add
  to the score; lose all three hearts and the garden rests. Survive all
  four seasons to complete a full year. Best score is kept in the browser.
- **Sound** — every effect (plant, water, harvest, coins, snail, season
  change) is synthesized with WebAudio; no audio files ship with the game.

## Screenshots

The four shots under `screenshots/` are real renders of the game's own
code in a browser, staged deterministically with `?shot=start|play|harvest|end&seed=1`:
title screen, mid-game beds at several growth stages with the watering can,
a harvest in progress with a full basket, and the game-over screen after a
neglected garden withers.

## How it is built

Plain HTML5 canvas + ES modules, no engine and no dependencies. The
simulation (`game/src/world.js`) runs on a fixed 60 Hz step from a seeded
random source, so a seeded run always plays out the same way; rendering
(`game/src/render.js`), input (`game/src/input.js`), sound
(`game/src/audio.js`) and the screenshot scenes (`game/src/shots.js`) are
separate modules. `main.ts` (Node 22, standard library only) copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
