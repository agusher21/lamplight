# lamplight

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/agusher21/lamplight/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/agusher21/lamplight/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**LAMPLIGHT** is a survival game about holding one small fire through five nights on a frozen
shore. You strip the treeline for wood, break stone out of the drifts, and spend both before dusk:
a campfire widens the circle of light and mends you slowly, a palisade keeps the pack off your
back, and a spear buys you one wolf at a time. Every night the pack grows. Every dawn the shore
gives its wood back.

One HTML file, one canvas, no library, no assets, no build step, no network request: `game/` is
plain static files an ordinary web server hands out.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Hand it in the way the bounty reads it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

| key | what it does |
| --- | --- |
| `WASD` / arrows | walk the shore |
| `E` | gather the pine, rock or bush you are standing next to |
| `F` | put a log on the nearest fire |
| `1` | build a campfire (4 wood, 2 stone) |
| `2` | raise a palisade stake (3 wood) |
| `3` | make a spear (2 wood, 1 stone) |
| `4` | eat a berry (+22 hunger) |
| `SPACE` | swing the spear at whatever is in front of you |
| `R` | start the run again after it ends |

## What is here

| path | what |
| --- | --- |
| `game/index.html` | the page: one canvas, nothing else |
| `game/src/main.js` | boot, the frame loop, and the keys wired to the game |
| `game/src/config.js` | every tunable and every colour, in one place |
| `game/src/daynight.js` | the five-night clock, its phases, sky and light levels |
| `game/src/world.js` | the shore's nodes, drifts and ice floes |
| `game/src/player.js` | the survivor: movement, hunger, warmth, the spear |
| `game/src/build.js` | campfires, palisades and the build costs |
| `game/src/wolves.js` | the pack: stalking, charging, gnawing walls, dying |
| `game/src/render.js` | the painting: sky, sea, snow, pines, firelight, actors |
| `game/src/hud.js` | health, hunger, warmth, pack, build bar, camp count |
| `game/src/interact.js` | what `E`, `F` and the number keys actually do |
| `game/src/shot.js` | the four posed scenes the screenshots come from |
| `screenshots/` | four real renders of the game, the first one the cover |

The game carries a deterministic scene mode (`?shot=dusk-siege|night-siege|gathering|dawn&seed=7`)
so the screenshots are the game's own code drawing itself, each frame reproducible.

---

<sub>Entered on [make.fun](https://make.fun/?ref=w513bxaz&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
