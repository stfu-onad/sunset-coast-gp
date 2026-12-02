[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/stfu-onad/sunset-coast-gp/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/stfu-onad/sunset-coast-gp/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

# Sunset Coast Grand Prix — a racing game

A 2D top-down racing game for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000). Six cars line up on a coastal circuit: brake late into the hairpin, drift the S-bend, and fight through five rivals over three laps. The finish line means something — the results board, your best lap, and the coast itself are all on the line.

## How to play

Serve `game/` with any static server and open `game/index.html` in a desktop browser (no network requests, no build step):

```
cd game && python3 -m http.server 8080
```

- **↑ / W** — accelerate, **↓ / S** — brake / reverse
- **← → / A D** — steer (less twitchy at speed, like a real car)
- **Space** — drift: hold it through a corner for smoke, skid marks and a tighter line
- **R** — reset to the track, **P** — pause, **M** — mute
- **Enter / Space / click** — start, and race again from the results board

## The race

- **3 laps** around a closed coastal loop: a long start straight, a hairpin, a fast S-bend and a sweeping final corner, with red/white curbs, a chequered start/finish line, tyre stacks, trees and a grandstand.
- **5 AI rivals**, each with its own pace and racing line: they brake early for sharp corners, run wide lanes, and rubber-band just enough to keep the field close for a whole race.
- **Live race craft:** lap counter, speed readout, position, race clock, best lap, minimap, wrong-way warning, countdown start, drift smoke and sparks on contact. Run wide and the grass caps your speed; drift and you leave skid marks.
- **Sound:** a synthesized engine note that follows your speed, skid noise and countdown beeps — no audio files.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `game/index.html` + `game/src/` — the game, split by job: `config` (tuning, track shape, racers), `track` (centreline sampling, curvature), `cars` (player physics, AI, laps, collisions), `render` (canvas drawing, HUD, screens), `audio` (synthesized WebAudio), `input`, `shots` (screenshot staging), `main` (loop and screens), `random` (seeded RNG)
- `screenshots/` — three real renders of the game's own code: the title over the grid, a lap-2 mid-drift pack battle, and the results board
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see `LICENSE`.
