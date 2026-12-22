// Deterministic screenshot scenes (?shot=grid|race|shortcut|finish). Each
// scene builds a real race and runs the real simulation — the player kart
// is driven by the same AI driver as the rivals — then freezes a frame
// that shows the game at its most complete. Nothing is composited; these
// are the game's own renders, identical for a given seed.

import { TRACKS, STEP } from './config.js';
import { createRace, stepRace, updatePositions } from './race-state.js';
import { aiInput } from './ai-driver.js';
import { pointAt, nearestOnTrack } from './track-geometry.js';

function runSeconds(race, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = { ...aiInput(race, race.player, STEP), useItem: false };
    stepRace(race, STEP, input);
    race.events.length = 0;
  }
}

function teleport(race, kart, s, lane, speed) {
  const spot = pointAt(race.track, s, lane);
  kart.x = spot.x;
  kart.y = spot.y;
  kart.angle = spot.angle;
  kart.vx = Math.cos(spot.angle) * speed;
  kart.vy = Math.sin(spot.angle) * speed;
  const near = nearestOnTrack(race.track, kart.x, kart.y, spot.index);
  kart.sampleIndex = near.index;
  kart.s = near.s;
  kart.lateral = near.lateral / race.track.halfWidth;
}

// Cover: the full grid under the FINISH banner, item crates ahead, lap and
// position HUD live. Camera frames grid + line + first crate row.
function stageGrid(seed) {
  const race = createRace(TRACKS[0], seed);
  race.time = 0.9; // countdown showing 3
  const start = race.track.samples[0];
  const ahead = pointAt(race.track, race.track.length * 0.055, 0);
  return {
    race,
    screen: 'race',
    camera: {
      x: (start.x + ahead.x) / 2 - 120,
      y: (start.y + ahead.y) / 2 + 40,
      zoom: 1.0,
    },
  };
}

// Mid-race: fourteen seconds of real racing, player mid-pack with a Turbo
// Pepper firing, crates and rivals around.
function stageRace(seed) {
  const race = createRace(TRACKS[0], seed);
  runSeconds(race, 26.5);
  const player = race.player;
  player.item = 'pepper';
  player.itemRollAt = 0;
  player.boostUntil = race.time + 1.4;
  player.coins = Math.max(player.coins, 6);
  race.message = 'TURBO PEPPER!';
  race.messageUntil = race.time + 2;
  updatePositions(race);
  return {
    race,
    screen: 'race',
    camera: { x: player.x, y: player.y, zoom: 1.02 },
  };
}

// The dirt shortcut on Cinder Steps, taken at drift charge with boost,
// rivals still on the long way round, sign in frame.
function stageShortcut(seed) {
  const race = createRace(TRACKS[1], seed);
  runSeconds(race, 3.6); // through countdown
  const player = race.player;
  const cut = race.track.shortcut;
  const mid = cut[1];
  player.x = mid.x;
  player.y = mid.y;
  player.angle = Math.atan2(cut[2].y - cut[0].y, cut[2].x - cut[0].x);
  player.vx = Math.cos(player.angle) * 430;
  player.vy = Math.sin(player.angle) * 430;
  player.lap = 2;
  player.halfway = true;
  player.bestLap = 21.8;
  race.raceStartedAt = race.time - 34.5; // lap 2 clock, not a fresh start
  player.drift.active = true;
  player.drift.direction = 1;
  player.drift.charge = 1.7;
  player.boostUntil = race.time + 1.2;
  player.item = 'seeker';
  player.itemRollAt = 0;
  player.coins = 8;
  // Rivals on the main road beside the cut, so the gain is visible.
  race.karts.forEach((kart, i) => {
    if (kart.isPlayer) return;
    teleport(race, kart, race.track.length * (0.345 + i * 0.01), i % 2 ? 0.4 : -0.4, 330);
    kart.lap = 2;
    kart.halfway = true;
  });
  runSeconds(race, 0.55);
  player.drift.active = true;
  player.drift.charge = 1.7;
  player.boostUntil = race.time + 1.2;
  race.message = 'SHORTCUT + DRIFT BOOST!';
  race.messageUntil = race.time + 2;
  updatePositions(race);
  return {
    race,
    screen: 'race',
    camera: { x: player.x - 30, y: player.y - 130, zoom: 0.92 },
  };
}

// The loop closes: player crosses first on lap 3, results table over the
// circuit with every racer's time.
function stageFinish(seed) {
  const race = createRace(TRACKS[0], seed);
  runSeconds(race, 3.6);
  race.raceStartedAt = race.time - 61.5; // two laps already in the books
  race.karts.forEach((kart, i) => {
    const behind = kart.isPlayer ? 0 : 260 + i * 190;
    teleport(race, kart, race.track.length - 320 - behind, kart.isPlayer ? 0 : (i % 2 ? 0.45 : -0.45), 380);
    kart.lap = 3;
    kart.halfway = true;
    kart.lapStartedAt = race.time - 19.6 - i * 0.4;
    kart.bestLap = 19.8 + i * 0.3;
    kart.coins = 4 + (i % 6);
  });
  race.player.item = 'shield';
  race.player.itemRollAt = 0;
  race.player.shieldUntil = race.time + 6;
  for (let i = 0; i < 60 * 6 && race.phase !== 'finished'; i += 1) {
    const input = { ...aiInput(race, race.player, STEP), useItem: false };
    stepRace(race, STEP, input);
    race.events.length = 0;
  }
  // Let the pack roll in behind the banner for the backdrop.
  runSeconds(race, 1.2);
  updatePositions(race);
  return {
    race,
    screen: 'results',
    camera: { x: race.player.x, y: race.player.y, zoom: 0.9 },
  };
}

export function stageShot(name, seed) {
  if (name === 'race') return stageRace(seed);
  if (name === 'shortcut') return stageShortcut(seed);
  if (name === 'finish') return stageFinish(seed);
  return stageGrid(seed);
}
