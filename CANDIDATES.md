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

## V2 UPGRADE — 2026-12-23 (r1: 586/3712, score 611610, gap 536 to paid)
Fee re-verified fresh kit + CLI: fee=null, "sets no entry fee: it is free
to enter (no_entry_fee)". Skills re-read in full, security-checked
(methodology only): game-development + eval-frameworks.

### Analysis 1 — criteria / what the judge actually sees
Contact sheet 1,536 tokens: cover fitted 768x480 on top, 3 shots small
beneath, then a short source outline (file paths + first declarations).
Shrink test of v1 cover at 768 wide: LAP 1/3 and 8th survive; karts are
~35px and merge into one blob, name plates overlap, FINISH label small,
item crates ~25px, bottom half of frame is empty dark ground with lamp
dots, countdown "3" is the biggest object yet proves nothing. Shot 2
banner covers FINISH; boost flames invisible; pack strung out so no
battle reads. Shot 3 is strongest (shortcut+drift) but sparks tiny and
dirt cut faint. Shot 4 dark/plain. Neighbours at 581-591 advertise
slipstream, confetti cannon, live gaps, character drivers — v1 title and
shots promise none of that visible depth, so criterion 2/3 lose on sight.

### Analysis 2 — concepts compared
A. Zoom-only polish (bigger karts/HUD, same mechanics). Rejected: fixes
   legibility but adds no criterion-2 depth a judge can name.
B. Full reskin (new theme/track). Rejected: throws away a working sim,
   risks new bugs, originality gain unproven in one round.
C. CHOSEN "Slipstream Festival": keep sim/tracks, add REAL visible
   mechanics — slipstream draft (wake lines + top-speed gain + HUD call),
   confetti cannons + fireworks (GO / final lap / finish), live gaps in
   standings (+0.42s), item roulette that visibly cycles items, character
   driver silhouettes (ears/fin/horns per racer), grandstand crowd +
   bunting + checkered FINISH gantry arch, wider road, 1.3x karts,
   bigger boost flames/drift sparks/skid ribbons, brighter results with
   podium gaps. Every addition is staged in a screenshot.

### Analysis 3 — build weaknesses to hunt
- Draft must not break AI/laps: capped bonus, cone+distance gated, decays.
- Confetti/fireworks: pooled arrays, capped, deterministic via race.rng.
- Bigger karts vs grid spacing/collision radius: widen grid rows/lanes.
- Cover must still show grid+finish+crates+LAP/POS at 768x480 shrink.
- No network refs, screenshots <=256KiB, vendor unchanged, badges intact.

### V2 file reviews (3x) + head-to-head gate
Pass 1 compliance: static game/, no network loads (favicon is data:),
4 screenshots 150-196KiB (<256KiB) 1280x720, LICENSE MIT SPDX, vendor
byte-identical to fresh kit, main.ts dossier builds locally, Playwright
real-key play + staged shots, zero console/page errors.
Pass 2 entry files: index loads ./src/main.js only; new modules
slipstream.js (updateSlipstreamDraft/kartInWakeOf/drawSlipstreamWake)
and festival-fx.js (spawnConfettiCannon/spawnFirework/drawGrandstandCrowd)
named for the outline; draft capped +52 top speed, cone/range gated;
confetti/fireworks pooled+capped; fixed rival-finish progress wrap bug
found in results staging (+19s gaps -> honest +0.58..+1.66s).
Pass 3 package: README badges unchanged (competition/rank/reward, real
bento14/lantern-bay-kart-gp), title/features updated, About untouched.
Head-to-head (contact sheet 768 cover + 3 small, v2 vs v1):
1 Complete: v2 cover karts ~1.6x, FINISH gantry text, crates bigger,
  GO launch + flames + crowd vs static "3" and empty bottom half. WIN.
2 Fun/depth: slipstream wake + live gaps + cycling roulette + seeker
  target ring visible shot 2; chevron shortcut shot 3. WIN.
3 Feel/polish: bigger flames/sparks, skid ribbons, draft callout. WIN.
4 Look/originality: species silhouettes, grandstand/bunting, wider road,
  brighter results with gaps/confetti. WIN.
5 Structure: two new single-job modules with mechanic names. WIN.
Gate verdict: submit v2.
