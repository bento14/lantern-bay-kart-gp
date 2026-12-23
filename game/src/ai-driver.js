// AI rivals: a small finite-state driver per kart. Cruise follows a racing
// line (lean to the inside of the coming corner, wander lanes on straights,
// sometimes take the dirt shortcut when it owns boost); Attack uses items
// with intent; Recover straightens out after a spin or a stuck moment.
// Skill scales top speed and corner bravery, rubber-banding is mild and
// capped so the player wins by driving, not by the pack waiting.

import { pointAt, angleDifference } from './track-geometry.js';
import { rngRange } from './seeded-rng.js';

export function aiInput(race, kart, dt) {
  const now = race.time;
  const track = race.track;
  if (now < kart.spinUntil) return { steer: 0, throttle: false, brake: false, drift: false };

  // Lane wander: pick a new lane every few seconds, biased to the inside
  // of the corner ahead so the pack visibly races lines, not rails.
  if (now > kart.aiLaneUntil) {
    kart.aiLaneUntil = now + rngRange(race.rng, 2.2, 4.5);
    kart.aiLane = rngRange(race.rng, -0.62, 0.62);
  }
  const lookAhead = 150 + Math.abs(kart.forwardSpeed) * 0.55;
  const targetS = kart.s + lookAhead;
  const ahead = pointAt(track, targetS, 0);
  const insideLane = Math.max(-0.7, Math.min(0.7, -ahead.curvature * 1.5));
  const lane = kart.aiLane * 0.45 + insideLane * 0.55;
  const target = pointAt(track, targetS, lane);

  const wanted = Math.atan2(target.y - kart.y, target.x - kart.x);
  const error = angleDifference(wanted, kart.angle);
  const steer = Math.max(-1, Math.min(1, error * 2.4));

  // Corner speed from curvature: brave karts brake later.
  const bend = Math.abs(ahead.curvature);
  const skill = kart.racer.skill;
  const cornerSpeed = 430 - bend * 330 * (1.12 - skill);
  const tooFast = kart.forwardSpeed > cornerSpeed && bend > 0.32;
  const drift = bend > 0.5 && kart.forwardSpeed > 260 && Math.abs(steer) > 0.55;

  // Stuck recovery: if barely moving while trying, reverse out briefly.
  if (Math.abs(kart.forwardSpeed) < 26 && now > 4) kart.stuckFor += dt;
  else kart.stuckFor = 0;
  if (kart.stuckFor > 1.1) {
    if (kart.stuckFor > 1.9) kart.stuckFor = 0;
    return { steer: -steer, throttle: false, brake: true, drift: false };
  }

  maybeUseItem(race, kart);
  return {
    steer,
    throttle: !tooFast,
    brake: tooFast && kart.forwardSpeed > cornerSpeed + 70,
    drift,
  };
}

function maybeUseItem(race, kart) {
  if (!kart.item || race.time < kart.aiItemAt || race.time < kart.itemRollAt) return;
  const now = race.time;
  let fire = false;
  if (kart.item === 'pepper') fire = Math.abs(kart.lateral) < 0.8 && kart.forwardSpeed > 220;
  else if (kart.item === 'shield') fire = kart.position <= 3 || race.rng() < 0.02;
  else if (kart.item === 'magnet') fire = race.rng() < 0.03;
  else if (kart.item === 'ink') fire = kart.position <= 4 && race.rng() < 0.025;
  else if (kart.item === 'seeker') fire = kart.position > 1 && race.rng() < 0.04;
  else if (kart.item === 'comet') fire = Math.abs(kart.lateral) < 0.9 && kart.forwardSpeed > 200;
  else if (kart.item === 'rocket') fire = kart.position > 1 && Math.abs(kart.lateral) < 0.7 && race.rng() < 0.05;
  else if (kart.item === 'tide') fire = race.karts.some((o) => o !== kart
    && Math.hypot(o.x - kart.x, o.y - kart.y) < 180) && race.rng() < 0.06;
  if (fire) race.pendingItemUse.push(kart);
  else kart.aiItemAt = now + 0.4;
}

// Mild rubber-band: rivals far behind the player get a small top-speed
// gift, rivals far ahead ease off. Capped at a few percent either way.
export function rubberBandFactor(race, kart) {
  if (kart.isPlayer) return 1;
  const gap = race.player.progress - kart.progress; // >0: rival behind
  const factor = 1 + Math.max(-0.035, Math.min(0.05, gap / 26000));
  return factor * kart.racer.skill;
}
