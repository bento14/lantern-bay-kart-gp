// Kart handling: velocity split into forward and lateral parts so grip,
// drifting and boost read the way a kart racer should. Drift is a state
// machine (idle -> drifting -> charged -> mini-turbo on release); a hit
// spins the kart exactly once and grants grace so chain-stuns cannot happen.

import { PHYSICS } from './config.js';
import { draftTopSpeedBonus } from './slipstream.js';

export function createKartState(racer, slot) {
  return {
    racer,
    name: racer.name,
    colour: racer.colour,
    accent: racer.accent,
    isPlayer: Boolean(racer.isPlayer),
    slot,
    x: 0, y: 0, angle: 0, vx: 0, vy: 0,
    forwardSpeed: 0,
    sampleIndex: 0, s: 0, lateral: 0, offTrack: false, onShortcut: false,
    lap: 1, progress: 0, halfway: false,
    lapStartedAt: 0, lapTimes: [], bestLap: null,
    finished: false, finishTime: null, position: slot + 1,
    item: null, itemRollAt: 0, coins: 0,
    boostUntil: 0, shieldUntil: 0, magnetUntil: 0, cometUntil: 0,
    gripScale: 1, // weather grip, set from the circuit at race creation
    spinUntil: 0, graceUntil: 0, spinAngle: 0,
    drift: { active: false, direction: 0, charge: 0 },
    draft: 0, draftTarget: null, draftAnnounced: false, // slipstream charge
    species: racer.species || 'cat',
    aiLane: 0, aiLaneUntil: 0, aiItemAt: 0, stuckFor: 0,
    wheelSpin: 0, steerVisual: 0,
  };
}

export function topSpeedFor(kart, now) {
  if (now < kart.cometUntil) return PHYSICS.boostTopSpeed + 36; // Comet Crown
  if (now < kart.boostUntil) return PHYSICS.boostTopSpeed;
  let top = PHYSICS.baseTopSpeed + kart.coins * PHYSICS.coinTopSpeedEach
    + draftTopSpeedBonus(kart); // slipstream slingshot headroom
  if (now < kart.magnetUntil) top += 34;
  if (kart.offTrack && !kart.onShortcut) top = Math.min(top, PHYSICS.offTrackTopSpeed);
  if (kart.onShortcut) top = Math.min(top, PHYSICS.offTrackTopSpeed + 55);
  return top;
}

// One fixed step of handling. input: {steer -1..1, throttle, brake, drift}.
export function stepKartPhysics(kart, input, dt, now, events) {
  const spinning = now < kart.spinUntil;
  const forwardX = Math.cos(kart.angle);
  const forwardY = Math.sin(kart.angle);
  let forward = kart.vx * forwardX + kart.vy * forwardY;
  let lateral = -kart.vx * forwardY + kart.vy * forwardX;

  updateDriftState(kart, input, forward, dt, now, events);

  // Steering only bites while rolling; drift steering is sharper and the
  // kart yaws into the slide.
  const speedFactor = Math.min(1, Math.abs(forward) / 150);
  const steerRate = kart.drift.active ? PHYSICS.steerRateDrift : PHYSICS.steerRate;
  if (!spinning) {
    kart.angle += input.steer * steerRate * speedFactor * dt * (forward < 0 ? -1 : 1);
  } else {
    kart.spinAngle += dt * 11;
  }
  kart.steerVisual += (input.steer - kart.steerVisual) * Math.min(1, dt * 12);

  const top = topSpeedFor(kart, now);
  if (!spinning && input.throttle) {
    const boost = now < kart.boostUntil;
    const accel = boost ? PHYSICS.boostAccel : PHYSICS.engineAccel;
    // Acceleration fades near top speed so boost and coins feel like headroom.
    const headroom = Math.max(0, 1 - forward / (top * 1.12));
    forward += accel * (0.35 + 0.65 * headroom) * dt;
  }
  if (!spinning && input.brake) {
    if (forward > 24) forward -= PHYSICS.brakeAccel * dt;
    else forward = Math.max(-PHYSICS.reverseTopSpeed, forward - PHYSICS.engineAccel * 0.55 * dt);
  }
  // Drag pulls any overspeed (boost ending, downhill of a pad) back to top.
  forward -= forward * PHYSICS.drag * dt * (forward > top ? 2.6 : 0.32);
  if (!input.throttle && !input.brake) forward -= forward * 0.7 * dt;

  // Weather grip: snow (0.62) slides, ash (0.88) loosens, harbour bites.
  const grip = (kart.drift.active ? PHYSICS.gripDrift : PHYSICS.gripNormal)
    * (kart.gripScale || 1);
  lateral -= lateral * Math.min(1, grip * dt);
  if (kart.offTrack && !kart.onShortcut) forward -= forward * 1.15 * dt;

  const newForwardX = Math.cos(kart.angle);
  const newForwardY = Math.sin(kart.angle);
  kart.vx = newForwardX * forward - newForwardY * lateral;
  kart.vy = newForwardY * forward + newForwardX * lateral;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.forwardSpeed = forward;
  kart.wheelSpin += forward * dt * 0.09;
}

function updateDriftState(kart, input, forward, dt, now, events) {
  const drift = kart.drift;
  const canDrift = forward > 215 && Math.abs(input.steer) > 0.25 && now >= kart.spinUntil;
  if (!drift.active && input.drift && canDrift) {
    drift.active = true;
    drift.direction = Math.sign(input.steer);
    drift.charge = 0;
    if (kart.isPlayer) events.push('drift-start');
  }
  if (drift.active) {
    if (!input.drift || forward < 120 || now < kart.spinUntil) {
      // Release: a charged drift pays a mini-turbo, blue then orange.
      if (drift.charge >= 1.5) {
        kart.boostUntil = Math.max(kart.boostUntil, now + 1.15);
        if (kart.isPlayer) events.push('mini-turbo-big');
      } else if (drift.charge >= 0.75) {
        kart.boostUntil = Math.max(kart.boostUntil, now + 0.65);
        if (kart.isPlayer) events.push('mini-turbo');
      }
      drift.active = false;
      drift.charge = 0;
    } else {
      drift.charge += dt * (Math.sign(input.steer) === drift.direction ? 1 : 0.45);
    }
  }
}

export function driftChargeTier(kart) {
  if (!kart.drift.active) return 0;
  if (kart.drift.charge >= 1.5) return 2;
  if (kart.drift.charge >= 0.75) return 1;
  return 0;
}

// A hit: shield eats it, grace ignores it, otherwise exactly one spin and
// a coin spill. Returns what happened so callers can message it.
export function applyHit(kart, now) {
  if (kart.finished) return 'finished';
  if (now < kart.cometUntil) return 'comet'; // Comet Crown: untouchable
  if (now < kart.shieldUntil) {
    kart.shieldUntil = 0;
    return 'shielded';
  }
  if (now < kart.spinUntil || now < kart.graceUntil) return 'grace';
  kart.spinUntil = now + PHYSICS.spinSeconds;
  kart.graceUntil = kart.spinUntil + PHYSICS.spinGraceSeconds;
  kart.spinAngle = 0;
  kart.drift.active = false;
  kart.drift.charge = 0;
  kart.coins = Math.max(0, kart.coins - 3);
  kart.vx *= 0.25;
  kart.vy *= 0.25;
  return 'spun';
}
