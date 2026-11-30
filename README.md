[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/banglento/fist-frenzy-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/banglento/fist-frenzy-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Fist Frenzy — Ember & Tide

A complete two-player fighting game that plays offline in a desktop browser.
Two fighters share one keyboard on a neon rooftop at dusk: Kairo, the Ember
Fist, against Nyla, the Tide Blade. Best of three rounds, 60 seconds a round.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server — `node serve.ts` serves it on http://localhost:8080). No network
requests, no build step.

| | Player 1 — Kairo | Player 2 — Nyla |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | , |
| Kick | G | . |
| Special | H | / |

Landing hits builds meter. At 50 meter, the special is ready: Kairo's
**Ember Bolt** and Nyla's **Tide Surge** — fireballs that fly across the
roof. Blocking cuts damage to a chip. Opposing specials cancel each other
out mid-air.

Other keys: **Enter** start / rematch, **P** pause, **M** sound on/off.
Clicking also starts the fight.

## What is in here

- `game/` — the whole game as static files: canvas rendering, a fixed-step
  fighting simulation, procedural fighters and arena (no image assets), and
  synthesized WebAudio sound effects plus a backing groove (no audio files).
- `game/src/shots.js` — stages the title, mid-fight and K.O. scenes by
  playing the real rules forward with a scripted autopilot, so the
  screenshots are renders of the game's own code.
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`.

## Screenshots

`?shot=start|play|end&seed=7` stages each scene; the three JPEGs in
`screenshots/` were rendered from the running game in headless Chrome.

## License

MIT — see `LICENSE`.
