# Lantern Atlas: The Inkbound Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/adheyusuf230801-ship-it/best-maze-game-20261212-1200-codex/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/adheyusuf230801-ship-it/best-maze-game-20261212-1200-codex/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

An original canvas maze adventure about a lantern-keeper writing an atlas of a living archive. Collect three star-shards and reach the glowing jade exit before the darkness tide runs out. Each depth grows the procedural labyrinth and eventually adds more hunting Ink Wraiths.

## Play

Run `node serve.ts`, then visit **http://localhost:8080**. Node 22 with TypeScript stripping (or a newer Node release) is required for the packaging/server scripts. The game itself is plain browser JavaScript with no dependencies, network requests, fonts, or image assets.

- **Enter** — start, resume, retry, or descend after completing a depth.
- **WASD / arrows** — move, with smooth cell transitions and buffered turns.
- **Click a mapped corridor** — follow an automatic route through known passages; movement keys take over.
- **Space** — use one of three lantern flares, revealing nearby connected routes in the atlas and repelling wraiths for two seconds.
- **C** — place a chalk mark (eight per depth); useful at junctions.
- **T** — show/hide the breadcrumb thread.
- **P / Escape** — pause; the tide stops. Losing window focus also pauses.
- **R** — restart the current seeded depth.
- **M** — mute/unmute synthesized audio. Audio starts only after interaction.

Each star-shard restores 12 seconds. Touching a wraith costs 15 seconds and knocks the keeper back, with a short recovery shield. The exit stays sealed until all three shards are collected. Score rewards shards, unique explored steps, chalk marks, time remaining, and completed depths; completed scores carry into the next chapter.

## Features

- Seeded backtracking mazes with connecting loops, distant objectives, growing dimensions, and corridor-following enemies.
- A camera-following indigo-and-gilt maze, warm radial lantern light, jade exit, amber shards, textured parchment atlas, visible mapped/uncharted territory, and readable live HUD.
- Smooth movement, click-route dots, chalk, thread, particles, hit shake, wall feedback, title/pause/failure/completion panels, and original oscillator sound cues.
- Deterministic screenshot replays run through the same exploration, maze, state, and rendering modules as gameplay. They freeze timer, actors, and visual time while the regular render loop continues. Nearby shard and wraith positions are staged on connected corridors for readability; normal objective placement is unchanged. `window.__shotReady` becomes true after the first full frozen render.

## Screenshots and packaging

`shots.json` lists the four reproducible screenshot URLs. Serve the game and open each at 1280×800. `screenshots/` is the destination for genuine browser captures, ordered with the cover first. This environment blocks server port binding and browser startup, so captures could not be generated here. Seed examples: `?seed=7`, `?seed=11`, or any string.

Run `MAKEFUN_OUTPUT_DIR=/tmp/maze-out node main.ts` to copy `game/` and `screenshots/` and produce `dossier.json`. The packaging helper in `vendor/makefun-game.ts` is copied unchanged from the supplied kit. All game and entry code was authored for this entry; no starter game code is used.

## Source guide

`maze-generator.js` carves the labyrinth and places objectives; `pathfinding.js` supplies breadth-first routes; `game-state.js` owns movement, exploration, objectives, tools, enemies, scoring, and transitions; `input.js` buffers keys and handles clicks; `renderer.js` paints the maze, HUD, and panels; `minimap.js` paints the atlas; `drawing.js` supplies canvas primitives; `audio.js` synthesizes sound; `screenshot-scenes.js` replays deterministic exploration; `main.js` connects them. `config.js` and `random.js` centralize geometry and reproducibility.

MIT licensed. No install or build step is needed.
