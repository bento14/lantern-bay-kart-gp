// Race orchestration: grid placement, countdown, the fixed-step update
// (physics, AI, items, coins, pads, collisions), lap and position tracking,
// and the finish. Rendering and audio only read this state; every rule of
// the race lives here so screenshot staging can run the real simulation.

import { RACERS, TOTAL_LAPS, KART_RADIUS } from './config.js';
import { buildTrack, pointAt, nearestOnTrack, distanceToShortcut } from './track-geometry.js';
import { createKartState, stepKartPhysics, applyHit } from './kart-physics.js';
import { aiInput, rubberBandFactor } from './ai-driver.js';
import { rollItem, useItem, stepHazards } from './items.js';
import { makeRng } from './seeded-rng.js';

export function createRace(trackDefinition, seed) {
  const track = buildTrack(trackDefinition);
  const race = {
    track,
    seed,
    rng: makeRng(seed),
    time: 0,
    phase: 'countdown', // countdown -> racing -> finished
    countdownUntil: 3.4,
    karts: [],
    slicks: [],
    seekers: [],
    particles: [],
    events: [],
    pendingItemUse: [],
    message: '',
    messageUntil: 0,
    player: null,
    winner: null,
  };
  RACERS.forEach((racer, slot) => {
    const kart = createKartState(racer, slot);
    placeOnGrid(race, kart, slot);
    race.karts.push(kart);
    if (kart.isPlayer) race.player = kart;
  });
  updatePositions(race);
  return race;
}

// Two-by-four grid behind the finish line, player in the last slot.
export function placeOnGrid(race, kart, slot) {
  const row = Math.floor(slot / 2);
  const column = slot % 2 === 0 ? -0.42 : 0.42;
  const s = -70 - row * 64;
  const spot = pointAt(race.track, s, column);
  kart.x = spot.x;
  kart.y = spot.y;
  kart.angle = spot.angle;
  kart.vx = 0; kart.vy = 0;
  const near = nearestOnTrack(race.track, kart.x, kart.y, spot.index);
  kart.sampleIndex = near.index;
  kart.s = near.s;
  kart.lateral = near.lateral / race.track.halfWidth;
  kart.progress = s; // negative until the line is crossed
  kart.lap = 1;
  kart.halfway = false;
}

export function stepRace(race, dt, playerInput) {
  race.events.length = 0;
  race.pendingItemUse.length = 0;
  const now = race.time;

  if (race.phase === 'countdown') {
    const before = Math.ceil(race.countdownUntil - now);
    race.time += dt;
    const after = Math.ceil(race.countdownUntil - race.time);
    if (after < before && after > 0) race.events.push('count-beep');
    if (race.time >= race.countdownUntil) {
      race.phase = 'racing';
      race.raceStartedAt = race.time;
      for (const kart of race.karts) kart.lapStartedAt = race.time;
      race.message = 'GO!';
      race.messageUntil = race.time + 1.1;
      race.events.push('go');
    }
    return;
  }

  race.time += dt;
  const t = race.time;

  for (const kart of race.karts) {
    let input;
    if (kart.isPlayer) {
      input = race.phase === 'finished' || race.attract
        ? aiInput(race, kart, dt)
        : playerInput;
      if (playerInput.useItem && race.phase === 'racing') {
        const said = useItem(race, kart);
        if (said) { race.message = said; race.messageUntil = t + 1.4; }
      }
    } else {
      input = aiInput(race, kart, dt);
    }
    // Rubber-banding trims AI engine output, never the player's kart.
    const savedSkill = kart.racer.skill;
    stepKartPhysics(kart, scaleAiThrottle(kart, input, race), dt, t, race.events);
    kart.racer.skill = savedSkill;
    trackKartProgress(race, kart, dt);
  }

  for (const kart of race.pendingItemUse) useItem(race, kart);
  resolveKartCollisions(race);
  stepPickups(race);
  stepHazards(race, dt);
  stepParticles(race, dt);
  updatePositions(race);
}

function scaleAiThrottle(kart, input, race) {
  if (kart.isPlayer) return input;
  const factor = rubberBandFactor(race, kart);
  // Above the band, AI lifts off; below it, AI holds full throttle longer.
  if (input.throttle && factor < 1 && kart.forwardSpeed > 392 * factor) {
    return { ...input, throttle: false };
  }
  return input;
}

function trackKartProgress(race, kart, dt) {
  const track = race.track;
  const near = nearestOnTrack(track, kart.x, kart.y, kart.sampleIndex);
  kart.sampleIndex = near.index;
  const previousS = kart.s;
  kart.s = near.s;
  kart.lateral = near.lateral / track.halfWidth;
  kart.onShortcut = distanceToShortcut(track, kart.x, kart.y) < 62;
  kart.offTrack = near.distance > track.halfWidth && !kart.onShortcut;

  if (near.s > track.length * 0.45 && near.s < track.length * 0.75) kart.halfway = true;
  const crossedLine = previousS > track.length * 0.82 && near.s < track.length * 0.18;
  if (crossedLine && kart.halfway && race.phase === 'racing' && !kart.finished) {
    const lapTime = race.time - kart.lapStartedAt;
    kart.lapTimes.push(lapTime);
    if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
    kart.lapStartedAt = race.time;
    kart.halfway = false;
    if (kart.lap >= TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = race.time - race.raceStartedAt;
      if (!race.winner) race.winner = kart;
      if (kart.isPlayer) {
        race.phase = 'finished';
        race.message = kart.position === 1 ? 'YOU WIN!' : `FINISH — ${ordinal(kart.position)}`;
        race.messageUntil = race.time + 3;
        race.events.push(kart.position === 1 ? 'win' : 'finish');
      } else if (race.winner === kart) {
        race.message = `${kart.name} TAKES THE FLAG!`;
        race.messageUntil = race.time + 2;
      }
    } else {
      kart.lap += 1;
      if (kart.isPlayer) {
        race.message = kart.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${kart.lap} / ${TOTAL_LAPS}`;
        race.messageUntil = race.time + 1.6;
        race.events.push('lap');
      }
    }
  }
  kart.progress = (kart.lap - 1) * track.length + near.s
    + (kart.finished ? track.length * 2 - (kart.finishTime || 0) : 0);
  if (kart.lap === 1 && !kart.halfway && near.s > track.length * 0.8) {
    kart.progress = near.s - track.length; // still behind the line on lap 1
  }
  void dt;
}

function resolveKartCollisions(race) {
  const karts = race.karts;
  for (let i = 0; i < karts.length; i += 1) {
    for (let j = i + 1; j < karts.length; j += 1) {
      const a = karts[i];
      const b = karts[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = KART_RADIUS * 2;
      if (dist > 0 && dist < minDist) {
        const push = (minDist - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push; a.y -= ny * push;
        b.x += nx * push; b.y += ny * push;
        const bump = 46;
        a.vx -= nx * bump; a.vy -= ny * bump;
        b.vx += nx * bump; b.vy += ny * bump;
        if (a.isPlayer || b.isPlayer) race.events.push('bump');
      }
    }
  }
}

function stepPickups(race) {
  const t = race.time;
  for (const crate of race.track.crates) {
    if (!crate.active && t >= crate.respawnAt) crate.active = true;
    if (!crate.active) continue;
    for (const kart of race.karts) {
      if (kart.item || kart.finished) continue;
      if (Math.hypot(kart.x - crate.x, kart.y - crate.y) < 36) {
        crate.active = false;
        crate.respawnAt = t + 6;
        kart.item = rollItem(race.rng, kart.position);
        kart.itemRollAt = t + 0.85; // roulette spin before it can fire
        if (kart.isPlayer) race.events.push('item-pickup');
        break;
      }
    }
  }
  for (const coin of race.track.coins) {
    if (!coin.active && t >= coin.respawnAt) coin.active = true;
    if (!coin.active) continue;
    for (const kart of race.karts) {
      const magnet = t < kart.magnetUntil;
      const reach = magnet ? 210 : 30;
      const dx = kart.x - coin.x;
      const dy = kart.y - coin.y;
      const dist = Math.hypot(dx, dy);
      if (magnet && dist < reach && dist > 4) {
        coin.x += (dx / dist) * 330 * (1 / 60);
        coin.y += (dy / dist) * 330 * (1 / 60);
      }
      if (dist < 30) {
        coin.active = false;
        coin.respawnAt = t + 18;
        kart.coins = Math.min(10, kart.coins + 1);
        if (kart.isPlayer) race.events.push('coin');
        break;
      }
    }
  }
  for (const pad of race.track.pads) {
    for (const kart of race.karts) {
      if (Math.hypot(kart.x - pad.x, kart.y - pad.y) < 44) {
        if (t >= kart.boostUntil) {
          kart.boostUntil = t + 0.95;
          if (kart.isPlayer) race.events.push('pad-boost');
        }
      }
    }
  }
}

export function spawnParticles(race, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = race.rng() * Math.PI * 2;
    const v = speed * (0.35 + race.rng() * 0.85);
    race.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      life: 0.45 + race.rng() * 0.4, bornAt: race.time, colour,
      size: 2 + race.rng() * 3.5,
    });
  }
  if (race.particles.length > 420) race.particles.splice(0, race.particles.length - 420);
}

function stepParticles(race, dt) {
  for (const kart of race.karts) {
    const boosting = race.time < kart.boostUntil;
    if (boosting && Math.abs(kart.forwardSpeed) > 200) {
      spawnParticles(race, kart.x - Math.cos(kart.angle) * 24, kart.y - Math.sin(kart.angle) * 24,
        kart.isPlayer ? '#ffb84d' : '#ffd23e', 2, 60);
    }
    if (kart.drift.active) {
      const tier = kart.drift.charge >= 1.5 ? '#ff8a3d' : kart.drift.charge >= 0.75 ? '#4fd8ff' : '#e8f4ff';
      spawnParticles(race, kart.x, kart.y, tier, 2, 90);
    }
  }
  race.particles = race.particles.filter((p) => race.time - p.bornAt < p.life);
  for (const p of race.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }
}

export function updatePositions(race) {
  const ordered = [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  ordered.forEach((kart, index) => { kart.position = index + 1; });
  race.standings = ordered;
  return ordered;
}

export function ordinal(n) {
  return ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n - 1] || `${n}th`;
}

export function formatRaceTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export { applyHit };
