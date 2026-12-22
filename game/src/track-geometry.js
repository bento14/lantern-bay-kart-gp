// Circuit geometry: a closed Catmull-Rom spline through the track's control
// points, resampled into arc-length samples. Everything that needs "where
// on the lap am I" — progress, laps, AI racing line, item rows, minimap —
// reads these samples. The dirt shortcut is a separate polyline; driving it
// still advances spline progress because progress is measured by nearest
// sample, so the cut gains exactly the arc it skips and no more.

import { TRACK_HALF_WIDTH } from './config.js';
import { makeRng, rngRange } from './seeded-rng.js';

const SAMPLES_PER_SEGMENT = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(definition) {
  const pts = definition.points;
  const raw = [];
  for (let i = 0; i < pts.length; i += 1) {
    const p0 = pts[(i - 1 + pts.length) % pts.length];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const p3 = pts[(i + 2) % pts.length];
    for (let j = 0; j < SAMPLES_PER_SEGMENT; j += 1) {
      raw.push(catmullRom(p0, p1, p2, p3, j / SAMPLES_PER_SEGMENT));
    }
  }
  const samples = [];
  let length = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const [x, y] = raw[i];
    const [nx, ny] = raw[(i + 1) % raw.length];
    const seg = Math.hypot(nx - x, ny - y);
    samples.push({ x, y, s: length, angle: Math.atan2(ny - y, nx - x), seg });
    length += seg;
  }
  // Curvature per sample (heading change over the next stretch) — the AI
  // brakes for it and the racing line leans into it.
  for (let i = 0; i < samples.length; i += 1) {
    const ahead = samples[(i + 26) % samples.length];
    let turn = ahead.angle - samples[i].angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    samples[i].curvature = turn;
  }
  const track = {
    definition,
    samples,
    length,
    halfWidth: TRACK_HALF_WIDTH,
    shortcut: definition.shortcut.map(([x, y]) => ({ x, y })),
    bounds: trackBounds(samples),
  };
  track.crates = buildItemCrateRows(track);
  track.pads = buildBoostPads(track);
  track.coins = buildCoinArcs(track);
  track.decor = buildDecorations(track);
  return track;
}

function trackBounds(samples) {
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  return { minX, minY, maxX, maxY };
}

// Point at arc length s (wraps), shifted sideways by lane (-1..1 of half width).
export function pointAt(track, s, lane = 0) {
  const wrapped = ((s % track.length) + track.length) % track.length;
  const samples = track.samples;
  let lo = 0; let hi = samples.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].s <= wrapped) lo = mid; else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % samples.length];
  const t = a.seg > 0 ? (wrapped - a.s) / a.seg : 0;
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const nx = -Math.sin(a.angle);
  const ny = Math.cos(a.angle);
  return {
    x: x + nx * lane * track.halfWidth,
    y: y + ny * lane * track.halfWidth,
    angle: a.angle,
    index: lo,
    curvature: a.curvature,
  };
}

// Nearest spline sample to (x, y). Searches a window around the hint index
// (a kart moves a few samples per step) and falls back to a full scan when
// the window answer is far away, e.g. after a spin onto the infield.
export function nearestOnTrack(track, x, y, hintIndex = 0) {
  const samples = track.samples;
  const n = samples.length;
  let best = -1;
  let bestDistSq = Infinity;
  const scan = (from, to) => {
    for (let k = from; k <= to; k += 1) {
      const i = ((k % n) + n) % n;
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDistSq) { bestDistSq = d; best = i; }
    }
  };
  scan(hintIndex - 70, hintIndex + 70);
  if (bestDistSq > 420 * 420) { bestDistSq = Infinity; scan(0, n - 1); }
  const sample = samples[best];
  const nx = -Math.sin(sample.angle);
  const ny = Math.cos(sample.angle);
  const lateral = (x - sample.x) * nx + (y - sample.y) * ny;
  return {
    index: best,
    s: sample.s,
    distance: Math.sqrt(bestDistSq),
    lateral,
    angle: sample.angle,
    curvature: sample.curvature,
  };
}

export function distanceToShortcut(track, x, y) {
  let best = Infinity;
  const pts = track.shortcut;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const ax = pts[i].x; const ay = pts[i].y;
    const bx = pts[i + 1].x; const by = pts[i + 1].y;
    const abx = bx - ax; const aby = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / (abx * abx + aby * aby || 1)));
    const dx = x - (ax + abx * t);
    const dy = y - (ay + aby * t);
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return best;
}

// Item crates in rows of three across the road, five rows per lap, so a
// racer who is behind always has a comeback within reach.
function buildItemCrateRows(track) {
  const crates = [];
  const rowsAt = [0.055, 0.24, 0.45, 0.66, 0.86];
  for (const fraction of rowsAt) {
    for (const lane of [-0.55, 0, 0.55]) {
      const p = pointAt(track, fraction * track.length, lane);
      crates.push({ x: p.x, y: p.y, angle: p.angle, active: true, respawnAt: 0 });
    }
  }
  return crates;
}

function buildBoostPads(track) {
  const pads = [];
  for (const fraction of [0.16, 0.36, 0.58, 0.78, 0.95]) {
    const p = pointAt(track, fraction * track.length, fraction > 0.5 ? -0.35 : 0.35);
    pads.push({ x: p.x, y: p.y, angle: p.angle });
  }
  return pads;
}

// Coin arcs hug the racing line through corners: taking the fast line pays
// twice, once in speed now and once in top speed later.
function buildCoinArcs(track) {
  const coins = [];
  for (const fraction of [0.1, 0.3, 0.52, 0.72, 0.9]) {
    for (let i = 0; i < 5; i += 1) {
      const lane = Math.sin(i / 4 * Math.PI) * 0.6 - 0.3;
      const p = pointAt(track, (fraction + i * 0.006) * track.length, lane);
      coins.push({ x: p.x, y: p.y, active: true, respawnAt: 0, spin: i * 0.7 });
    }
  }
  return coins;
}

// Lanterns / embers and stalls scattered off-road, seeded so both tracks
// dress themselves the same way every load.
function buildDecorations(track) {
  const rng = makeRng(track.definition.id === 'lantern-bay' ? 7717 : 9131);
  const decor = [];
  for (let i = 0; i < 150; i += 1) {
    const s = rng() * track.length;
    const side = rng() < 0.5 ? -1 : 1;
    const lane = side * rngRange(rng, 1.95, 3.1);
    const p = pointAt(track, s, lane);
    if (nearestOnTrack(track, p.x, p.y, p.index).distance < track.halfWidth * 1.22) continue;
    decor.push({
      x: p.x, y: p.y,
      kind: rng() < 0.72 ? 'lamp' : 'stall',
      scale: rngRange(rng, 0.8, 1.5),
      phase: rng() * Math.PI * 2,
      alt: rng() < 0.3,
    });
  }
  return decor;
}

export function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
