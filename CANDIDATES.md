# Lantern Bay Kart GP — analysis record

Bounty: best-kart-racer-game-20261222-1600 ($100, top 50 paid, deadline
2026-12-23 23:00 WIB). Fee evidence: kit download `fee=null`; CLI
`makefun fee show` -> "sets no entry fee: it is free to enter (no_entry_fee)".
Skills (read in full, security-checked: methodology only, no skill scripts run):
game-development (state machine first, input abstraction, fixed timestep,
circle collision, FSM AI) because this is a browser game whose judge reads a
screenshot contact sheet; eval-frameworks (rubric slices, regression tracking)
because every build decision below is scored per judge criterion, not in
aggregate.

## Analysis 1 — criteria / judge scoring (RULES.txt, judge block)
1. Complete kart racer shown in screenshots: track, karts on a grid, items
   picked up, lap counter, a finish crossable first. Decides first.
2. Fun/depth: racing lines, comeback items, findable shortcuts.
3. Feel/polish: intentional drift, readable boost, hits spin exactly once.
4. Look/originality: clear track edges, karts distinct by colour, items read
   before they hit; no copied names/art/levels.
5. Structure: source split into files with one clear job, named for it.
Judge view = contact sheet (cover large, rest small) + source outline
(declarations), 1,536 tokens. So: cover must show grid + finish line + item
crates + LAP/POS HUD in one glance; file/function names must state the
mechanics (drift, shortcut, item roulette) in the outline itself.

## Analysis 2 — concepts compared (winning pattern / differentiation)
A. Pseudo-3D road racer (OutRun-style segments). Rejected: grid of 8 karts,
   item pickups and lap counter read poorly in a shrunk cover; AI pack and
   shortcuts are hard to show; collision feel is fake.
B. Top-down single oval, one item (boost). Rejected: complete but generic —
   loses criterion 2 (no line to learn, no shortcut, no comeback) and 4.
C. CHOSEN: top-down spline circuit, two original tracks (Lantern Bay night
   harbour, Cinder Steps volcano), 8-kart grid, drift-charge mini-turbo,
   position-weighted item roulette (Turbo Pepper, Bubble Shield, Ink Slick,
   Seeker Spark, Magnet Bell), coins that raise top speed, boost pads, a
   dirt shortcut that only pays with boost, minimap, lap/best-lap timing,
   standings, countdown, results. Every criterion-1 element is visible in
   the cover; depth items (shortcut sign, drift sparks, item slot) show in
   shots 2-3; results screen (shot 4) proves the loop closes.

## Analysis 3 — build weaknesses, hunted before submit
- Screenshot legibility when shrunk: big HUD numerals, thick track edges,
  name plates over karts, item slot labelled with the item name.
- AI must finish laps without getting stuck: spline-following with curvature
  braking, local-window nearest-sample progress, stuck recovery boost.
- Lap cheating via shortcut: progress is spline arc length; shortcut joins
  two spline points and can only gain the arc it skips; halfway checkpoint
  required before a lap counts.
- Spin exactly once: spin timer with post-spin grace, shield consumes hit.
- Determinism for screenshots: seeded RNG, staged scenes run the real sim.

## File reviews (3x, before submit — results recorded after each pass)
Pass 1 compliance vs RULES: static game/, no network refs, 4 screenshots
<=256KiB, long side <=1280, short side >=480, LICENSE OSI, vendor unchanged.
Pass 2 entry files: main.ts copies game/+screenshots/, writes dossier via
buildDossier; index.html loads only ./src/main.js.
Pass 3 package: README badges (competition/rank/reward, real owner/repo),
GitHub About + homepage, LICENSE present.
