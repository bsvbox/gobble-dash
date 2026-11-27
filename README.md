# gobble-dash

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/bsvbox/gobble-dash/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/bsvbox/gobble-dash/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Dash — a turkey escape runner. Thanksgiving is coming and the farmer is right behind you: jump the fences, ovens, pumpkins and scarecrows, slide under the hanging carving knives, grab corn for points, catch a wing for a speed boost, and hide under a hay bale when the farmer gets too close. Run 2000 metres through the barnyard, the cornfield, the forest and the river to escape — or get caught and end up on the table.

## How to play

- **Space / Up / click** — jump
- **Down** — slide under the carving knives
- **P** — pause, **M** — mute
- 3 lives. Every hit costs a life and lets the farmer close in; the gap bar at the top right shows how far behind he is. Corn widens the gap, wings boost your speed, hay takes one hit for you. Score comes from distance, corn and clean dodges.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/game/index.html in a desktop browser. No build step, no network request — the game is plain static files under `game/`.

## How it is built

- `main.ts` (Node 22) hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `game/src/world.js` holds the rules (farmer chase, obstacles, pickups, zones, scoring); `render.js` paints them on a 2D canvas; `shots.js` stages the four screenshot scenes deterministically from `?shot=start|play|zone|end&seed=N`.
- Sound is synthesised with WebAudio — no audio files.

## Screenshots

1. Title screen, 2. mid-run in the barnyard with the farmer closing in, 3. the forest zone at 1000 m, 4. caught — end screen with restart.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4eqvbahr&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
