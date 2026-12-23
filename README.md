# Lantern Bay Kart GP — 12-Kart Championship Cup: 4 Tracks, 8 Items, Slipstream & Shortcuts

[![Make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/bento14/lantern-bay-kart-gp/rank.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
[![Reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/bento14/lantern-bay-kart-gp/reward.svg)](https://make.fun/competitions/best-kart-racer-game-20261222-1600)

A 12-kart championship racer built for the Make.fun
[best kart racer game](https://make.fun/competitions/best-kart-racer-game-20261222-1600)
bounty. You start last on the grid under the lanterns, in front of a
grandstand crowd; four circuits in a points
championship, three laps each, a slipstream to slingshot through, dirt
and frozen-lake shortcuts, weather that changes the grip, and a
position-weighted item roulette stand between you and the cup — confetti
cannons and fireworks included.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network, no external assets: `game/index.html` plus the
ES modules under `game/src/` are the whole game. Every sound is synthesized
with WebAudio; every kart, lantern and crate is drawn on canvas.

## How it races

- **Four original circuits, one championship cup** — Lantern Bay (night
  harbour), Cinder Steps (volcano terraces, ash drift), Coral Cove (dawn
  reef, sea breeze) and Aurora Iceway (snow ridge, genuinely low grip) —
  each a closed spline with clear curbs, a chequered finish gantry, boost
  pads and a signposted **shortcut** that only pays if you arrive with
  boost. Points for every place (15-12-10-8-7-6-5-4-3-2-1-0) carry across
  all four cup races; the results table shows earned + running total.
- **Slipstream draft:** tuck into a rival's wake (white wake lines) and
  charge builds top speed until you slingshot past — leaders get none,
  so the pack always has a way back. Live gaps (+0.42s) in the standings
  show whether the comeback is working.
- **Drift with intent:** hold Shift/Space through a corner, charge blue
  then orange sparks, lay skid ribbons, release for a mini-turbo.
- **Character drivers:** cat, frog, bat, fox, owl, bear, hare and deer helmets
  differ by silhouette, not colour alone; confetti fires on GO and the
  final lap, fireworks bloom over the winner.
- **Comeback items** from `?` crates, rolled by race position: Turbo
  Pepper boost, Bubble Shield, Ink Slick, Seeker Spark that hunts the
  kart ahead, a Magnet Bell that pulls coins in, a Comet Crown (fast,
  untouchable, spins karts you touch), a straight-line Lantern Rocket and
  a Tide Wave that spins everyone caught close. Leaders draw defence;
  the back of the pack draws the weapons.
- **Coins raise top speed** (up to 10); a hit spins you exactly once and
  spills three coins, with grace so chain-stuns cannot happen.
- **Eleven AI rivals** race lines, brake for curvature, drift, use items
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
`ai-driver`, `items`, `championship-cup` (points, standings),
`slipstream` (draft wake, slingshot),
`festival-fx` (confetti, fireworks, grandstand), `race-state` (grid,
laps, collisions, live gaps, finish),
`track-renderer`, `kart-renderer`, `hud-renderer`, `audio-synth`,
`input-actions`, `screenshot-staging`, `seeded-rng`, `main`.
`main.ts` hands the game in; `CANDIDATES.md` records the analysis.
