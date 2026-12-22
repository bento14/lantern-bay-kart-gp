# Lantern Bay Kart GP — Slipstream Festival

[![Make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/bento14/lantern-bay-kart-gp/rank.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/bento14/lantern-bay-kart-gp/reward.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)

An 8-kart racer built for the Make.fun
[best kart racer game](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
bounty. You start last on the grid under the lanterns, in front of a
grandstand crowd; three laps, a slipstream to slingshot through, a dirt
shortcut, and a position-weighted item roulette stand between you and
crossing the finish first — confetti cannons and fireworks included.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no external assets: `game/index.html` plus the
ES modules under `game/src/` are the whole game. Every sound is synthesized
with WebAudio; every kart, lantern and crate is drawn on canvas.

## How it races

- **Two original circuits** — Lantern Bay (night harbour, market hairpin)
  and Cinder Steps (volcano terraces) — each a closed spline with clear
  curbs, a chequered finish gantry, boost pads and a signposted dirt
  **shortcut** that only pays if you arrive with boost.
- **Slipstream draft:** tuck into a rival's wake (white wake lines) and
  charge builds top speed until you slingshot past — leaders get none,
  so the pack always has a way back. Live gaps (+0.42s) in the standings
  show whether the comeback is working.
- **Drift with intent:** hold Shift/Space through a corner, charge blue
  then orange sparks, lay skid ribbons, release for a mini-turbo.
- **Character drivers:** cat, frog, bat, fox, owl, bear and hare helmets
  differ by silhouette, not colour alone; confetti fires on GO and the
  final lap, fireworks bloom over the winner.
- **Comeback items** from `?` crates, rolled by race position: Turbo
  Pepper boost, Bubble Shield, Ink Slick, Seeker Spark that hunts the
  kart ahead, and a Magnet Bell that pulls coins in. Leaders draw defence;
  the back of the pack draws the weapons.
- **Coins raise top speed** (up to 10); a hit spins you exactly once and
  spills three coins, with grace so chain-stuns cannot happen.
- **Seven AI rivals** race lines, brake for curvature, drift, use items
  with intent and recover from spins; rubber-banding is mild and capped.
- Full race loop: menu with track cards, countdown, live standings,
  lap/best-lap timing, minimap with shortcut, results table, restart.

## Controls

- W/↑ accelerate · S/↓ brake & reverse · A D/← → steer
- Shift or Space drift (release = mini-turbo) · E or right-click use item
- Mouse hold steers toward the pointer · P pause · M mute · R restart

## Layout

`game/src/` is split by job: `config` (racers, circuits), `track-geometry`
(spline, progress, pickups), `kart-physics` (grip, drift, spin-once),
`ai-driver`, `items`, `slipstream` (draft wake, slingshot),
`festival-fx` (confetti, fireworks, grandstand), `race-state` (grid,
laps, collisions, live gaps, finish),
`track-renderer`, `kart-renderer`, `hud-renderer`, `audio-synth`,
`input-actions`, `screenshot-staging`, `seeded-rng`, `main`.
`main.ts` hands the game in; `CANDIDATES.md` records the analysis.
