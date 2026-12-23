// Deterministic screenshot scenes (?shot=grid|race|shortcut|finish). Each
// scene builds a real race and runs the real simulation — the player kart
// is driven by the same AI driver as the rivals — then freezes a frame
// that shows the game at its most complete. Nothing is composited; these
// are the game's own renders, identical for a given seed.

import { TRACKS, STEP } from './config.js';
import { createRace, stepRace, updatePositions } from './race-state.js';
import { aiInput } from './ai-driver.js';
import { pointAt, nearestOnTrack } from './track-geometry.js';
import { spawnConfettiCannon, spawnFirework } from './festival-fx.js';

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

// Cover: the GO launch — full 12-kart grid surging under the checkered
// FINISH gantry, confetti cannons firing, grandstand crowd, item crates
// ahead, LAP/POS/live-gap HUD live. Real sim through the countdown.
function stageGrid(seed) {
  const race = createRace(TRACKS[0], seed);
  runSeconds(race, 3.62); // countdown, then the first surge off the grid
  for (const kart of race.karts) kart.boostUntil = race.time + 0.9;
  runSeconds(race, 0.1);
  race.message = 'GO! 12 KARTS · 4-TRACK CUP';
  race.messageUntil = race.time + 2;
  updatePositions(race);
  const start = race.track.samples[0];
  const ahead = pointAt(race.track, race.track.length * 0.055, 0);
  return {
    race,
    screen: 'race',
    camera: {
      x: (start.x + ahead.x) / 2 - 325,
      y: (start.y + ahead.y) / 2 + 85,
      zoom: 0.88,
    },
  };
}

// Mid-race battle: player in a full slipstream wake behind a rival, item
// roulette still cycling, a Seeker Spark hunting ahead, a shield bubble
// and ink slick in frame, live gaps in the standings. Real sim, then the
// pack is gathered into one readable fight (teleport is staging only;
// every effect shown is the game's own state).
function stageRace(seed) {
  const race = createRace(TRACKS[0], seed);
  runSeconds(race, 24);
  const player = race.player;
  const baseS = race.track.length * 0.845; // diagonal straight, pack spreads wide
  race.karts.forEach((kart, i) => {
    const place = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 3][i]; // player 4th
    teleport(race, kart, baseS + (11 - place) * 104,
      [0.3, -0.32, 0.1, 0.1, -0.42, 0.42, -0.12, 0.28, -0.28, 0.14, -0.14, 0.36][place], 408);
    kart.lap = 2;
    kart.halfway = true;
    kart.bestLap = 21.4;
    kart.coins = 3 + (i % 6);
    kart.graceUntil = race.time + 5;
    kart.progress = race.track.length + kart.s;
  });
  player.item = 'comet';
  player.itemRollAt = race.time + 0.8; // roulette visibly cycling
  player.draft = 1;
  player.coins = 7;
  race.karts[0].shieldUntil = race.time + 6;
  race.karts[1].cometUntil = race.time + 5; // rival comet aura in frame
  race.karts[1].boostUntil = race.time + 5;
  race.karts[2].item = 'rocket';
  const seekerSpot = pointAt(race.track, baseS + 8.7 * 104, -0.58);
  race.seekers.push({
    x: seekerSpot.x, y: seekerSpot.y,
    angle: seekerSpot.angle, speed: 760,
    owner: player, target: null, bornAt: race.time, kind: 'rocket',
  });
  const slickSpot = pointAt(race.track, baseS + 40, -0.55);
  race.slicks.push({ x: slickSpot.x, y: slickSpot.y, owner: race.karts[0], bornAt: race.time, life: 22 });
  race.raceStartedAt = race.time - 23.1;
  runSeconds(race, 0.08);
  player.draft = 1;
  player.coins = 7;
  race.message = 'SLIPSTREAM + COMET + ROCKET!';
  race.messageUntil = race.time + 2;
  updatePositions(race);
  return {
    race,
    screen: 'race',
    camera: { x: player.x + 130, y: player.y - 10, zoom: 1.12 },
  };
}

// The frozen-lake shortcut on Aurora Iceway (snow, low grip), taken at
// drift charge with boost, rivals on the long way round, sign in frame.
function stageShortcut(seed) {
  const race = createRace(TRACKS[3], seed);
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
    teleport(race, kart, race.track.length * (0.295 + i * 0.0075), i % 2 ? 0.4 : -0.4, 330);
    kart.lap = 2;
    kart.halfway = true;
  });
  runSeconds(race, 0.55);
  player.drift.active = true;
  player.drift.charge = 1.7;
  player.boostUntil = race.time + 1.2;
  race.message = 'ICE SHORTCUT + DRIFT BOOST!';
  race.messageUntil = race.time + 2;
  updatePositions(race);
  return {
    race,
    screen: 'race',
    camera: { x: player.x - 30, y: player.y - 110, zoom: 1.04 },
  };
}

// The loop closes: player crosses first on lap 3, results table over the
// circuit with every racer's time.
function stageFinish(seed) {
  const race = createRace(TRACKS[0], seed);
  runSeconds(race, 3.6);
  race.raceStartedAt = race.time - 61.5; // two laps already in the books
  race.karts.forEach((kart, i) => {
    const behind = kart.isPlayer ? 0 : 170 + i * 92;
    kart.graceUntil = race.time + 30;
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
  runSeconds(race, 0.7);
  spawnConfettiCannon(race, race.player.x, race.player.y, 120);
  spawnFirework(race, race.player.x + 230, race.player.y - 220);
  spawnFirework(race, race.player.x - 260, race.player.y - 170);
  runSeconds(race, 0.35);
  updatePositions(race);
  return {
    race,
    screen: 'results',
    camera: { x: race.player.x, y: race.player.y, zoom: 1.0 },
  };
}

export function stageShot(name, seed) {
  if (name === 'race') return stageRace(seed);
  if (name === 'shortcut') return stageShortcut(seed);
  if (name === 'finish') return stageFinish(seed);
  return stageGrid(seed);
}
