[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/durov001/best-maze-game-20261212-1200/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/durov001/best-maze-game-20261212-1200/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

# HEDGEBOUND — every step grows a wall behind you: a hedge maze where the path seals shut, 12 gardens, 4 seasons, 61 moonseeds in dead ends, 3 tools, 36 par medals, 20 feats, a map that fills as you go, every run timed and counted

**EVERY STEP GROWS A WALL BEHIND YOU.** Wren the hedge-keeper walks twelve
night gardens to the golden gate — and the cell she leaves seals shut with
living hedge. There is no backtracking. A wrong turn does not cost a few
seconds; it costs the road home.

## How it plays

- **Walk** with WASD / arrow keys, or click a path and Wren routes there.
- **The rule:** every cell you leave seals behind you, numbered as it grows.
  The sealed trail is drawn on the map that fills as you go.
- **Goal:** reach the golden gate. Every run is timed against par and
  counted — steps, seals, moonseeds, map percent — live in the ledger.
- **61 moonseeds** hide in dead ends across the twelve gardens. Detouring
  for one spends the way back; that is the whole decision.
- **3 tools that reroute:** shears (X, cut one seal back open), moonflare
  (F, fog lifts in a burst), compass (C, pings the gate). Charges are scarce.
- **Trapped?** No way on, no way back, no shears — the hedge has you.
  R walks the garden again.
- **36 par medals** (gold / silver / bronze per garden) and **20 feats**
  persist in a local ledger; gardens unlock as you walk them, [ ] to revisit.
- **4 seasons:** spring, summer, autumn, winter — the hedge, ground and mist
  change palette every three gardens. Gardens grow 11×9 → 23×17 and braid
  less as they grow, so late gardens punish greed harder.
- Sound is synthesized live (leaf rustle, seal pops, seed chimes, gate
  fanfare); M mutes, P pauses. No files, no network, deterministic seeds.

## The twist, in one frame

The first screenshot is the game: thesis banner across the middle, tutorial
field-notes on the cover, a fresh seal sprouting behind Wren with its number
on it, the golden gate labelled with its distance, the map filling on the
right rail, and every count live. A stranger can state the mechanic after
three seconds — that is the design bar the whole build was held to.

## Files

- `game/index.html` — the stage; open it in desktop Chrome to play.
- `game/src/config.js` — layout, seasons, the twelve gardens, tools, feats.
- `game/src/maze.js` — seeded garden generation (backtracker + braid),
  solution, moonseed placement, pathfinding that honours seals.
- `game/src/state.js` — the rules: sealing, tools, fog, medals, feats, ledger.
- `game/src/render.js` — paper-ephemera scene: blob hedges, mist, Wren,
  the golden gate, particles, floating labels.
- `game/src/hud.js` — cream ledger panels, minimap, counts, banners.
- `game/src/input.js`, `game/src/audio.js`, `game/src/shots.js`,
  `game/src/main.js` — controls, synthesized sound, screenshot staging, loop.
- `main.ts` — builds the judge dossier; `vendor/makefun-game.ts` is the kit
  file, unchanged. `shots.json` lists the four staged frames.

## Run it

Open `game/index.html` in a browser (any static server works too). To build
the dossier: `node main.ts` (Node 22+), writing to `/output` or
`$MAKEFUN_OUTPUT_DIR`.
