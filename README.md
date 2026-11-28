# Gobble Dash — a turkey escape game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sanzuyy/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sanzuyy/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An entry for the [make.fun turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

Thanksgiving is coming, and so is the farmer. You are the turkey. Run
1,200 metres across the farm to the forest, jump the fences and the
burning ovens, duck under the hay bales, dodge the carving knives
falling from the sky, and grab every corn cob on the way. The farmer
is right behind you — stumble and he gains on you; if he catches you,
dinner is served.

## How to play

Serve `game/` with any static HTTP server and open `game/index.html` in
a desktop browser. No build step, no network requests, no libraries.

```sh
node serve.ts   # then open http://localhost:8080
```

- **← → or A / D** — run left and right
- **Space / ↑ / W** — jump (also click)
- **↓ / S** — duck under hay bales
- **P or Esc** — pause
- **M** — mute the synthesized sound
- **R or Enter** — restart after being caught or escaping

## The run

- **HUD** — score, level, distance to the forest gate, three lives as
  hearts, and how far behind the farmer is.
- **Dangers** — fences and ovens to jump, hay bales to duck under,
  carving knives that drop from the sky. A hit costs a life and lets the
  farmer close in; three hits, or the farmer reaching you, ends the run.
- **Treats** — corn cobs are worth 25 points each, dodging a knife is
  worth 5, and a rare golden feather is worth 500 points and restores a
  life.
- **Difficulty** — every 150 metres the level rises: the turkey runs
  faster and the farm throws obstacles and knives at it more often, up
  to level 10.
- **Ending** — reach 1,200 metres and you escape to the forest; get
  caught and the farmer wins. Either end screen shows the score and the
  best score, and restarts with one key.

## How it is made

Plain HTML5 canvas and vanilla JavaScript (ES modules, Node 22), all
drawn in code — every sprite is a shape on the canvas, every sound is
synthesized with the Web Audio API. The simulation steps in fixed
1/60 s slices with a seeded random generator, so a screenshot seed
always replays the same run. Screenshots are real renders of the game,
staged with `?shot=start|play|end&seed=7` (see `shots.json`).

- `game/index.html` — the page and canvas
- `game/src/main.js` — boot, frame loop, screen state machine
- `game/src/world.js` — the simulation: turkey, farmer, obstacles, pickups
- `game/src/render.js` — all drawing
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/config.js` — tuning numbers and colours
- `game/src/rng.js` — seeded random generator
- `game/src/shots.js` — screenshot scenes with an autopilot
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
