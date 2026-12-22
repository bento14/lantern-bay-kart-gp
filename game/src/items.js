// Items: the comeback engine. Crates roll on a position-weighted table —
// the leader mostly draws defence, the back of the pack draws the Seeker
// Spark and Turbo Pepper — so a race is never settled until the line.
// Every item reads before it hits: shield is a bubble, ink is a purple
// puddle, the seeker is a loud golden spark with a target ring.

import { ITEM_INFO } from './config.js';
import { applyHit } from './kart-physics.js';

export { ITEM_INFO };

// position 1..8 -> weighted table. Comeback items grow toward the back.
const ROLL_TABLE = [
  [['ink', 34], ['shield', 30], ['pepper', 20], ['magnet', 16]],
  [['ink', 26], ['shield', 26], ['pepper', 26], ['magnet', 14], ['seeker', 8]],
  [['pepper', 32], ['shield', 20], ['ink', 18], ['magnet', 16], ['seeker', 14]],
  [['pepper', 34], ['seeker', 20], ['magnet', 18], ['shield', 14], ['ink', 14]],
  [['pepper', 34], ['seeker', 24], ['magnet', 20], ['shield', 12], ['ink', 10]],
  [['pepper', 36], ['seeker', 26], ['magnet', 22], ['shield', 10], ['ink', 6]],
  [['pepper', 38], ['seeker', 28], ['magnet', 24], ['shield', 10]],
  [['pepper', 40], ['seeker', 30], ['magnet', 22], ['shield', 8]],
];

export function rollItem(rng, position) {
  const table = ROLL_TABLE[Math.max(0, Math.min(7, position - 1))];
  let total = 0;
  for (const [, weight] of table) total += weight;
  let pick = rng() * total;
  for (const [id, weight] of table) {
    pick -= weight;
    if (pick <= 0) return id;
  }
  return table[0][0];
}

// Use the held item. race carries slicks/seekers/events; returns a short
// message for the HUD when the player is the one who fired it.
export function useItem(race, kart) {
  const item = kart.item;
  if (!item || race.time < kart.itemRollAt) return null;
  kart.item = null;
  const now = race.time;
  if (item === 'pepper') {
    kart.boostUntil = Math.max(kart.boostUntil, now + 1.7);
    race.events.push(kart.isPlayer ? 'boost' : 'rival-boost');
  } else if (item === 'shield') {
    kart.shieldUntil = now + 9;
    race.events.push('shield-up');
  } else if (item === 'magnet') {
    kart.magnetUntil = now + 4.5;
    race.events.push('magnet-up');
  } else if (item === 'ink') {
    const backX = kart.x - Math.cos(kart.angle) * 34;
    const backY = kart.y - Math.sin(kart.angle) * 34;
    race.slicks.push({ x: backX, y: backY, owner: kart, bornAt: now, life: 22 });
    race.events.push('ink-drop');
  } else if (item === 'seeker') {
    const target = kartAheadOf(race, kart);
    race.seekers.push({
      x: kart.x + Math.cos(kart.angle) * 30,
      y: kart.y + Math.sin(kart.angle) * 30,
      angle: kart.angle,
      speed: 300,
      owner: kart,
      target,
      bornAt: now,
    });
    race.events.push('seeker-fire');
  }
  return kart.isPlayer ? `${ITEM_INFO[item].name}!` : null;
}

export function kartAheadOf(race, kart) {
  let best = null;
  let bestGap = Infinity;
  for (const other of race.karts) {
    if (other === kart || other.finished) continue;
    const gap = other.progress - kart.progress;
    if (gap > 0 && gap < bestGap) { bestGap = gap; best = other; }
  }
  return best;
}

// Slicks and seekers advance here; both resolve through applyHit so the
// shield/grace/spin-once rules are identical however a hit arrives.
export function stepHazards(race, dt) {
  const now = race.time;
  race.slicks = race.slicks.filter((slick) => now - slick.bornAt < slick.life);
  for (const slick of race.slicks) {
    for (const kart of race.karts) {
      if (kart === slick.owner && now - slick.bornAt < 1.2) continue;
      if (Math.hypot(kart.x - slick.x, kart.y - slick.y) < 30) {
        const result = applyHit(kart, now);
        if (result === 'spun' || result === 'shielded') {
          slick.life = 0;
          race.events.push(kart.isPlayer ? 'player-hit' : 'rival-hit');
          if (kart.isPlayer) race.message = result === 'shielded' ? 'SHIELD SAVED YOU!' : 'INK! YOU SPUN!';
          race.messageUntil = now + 1.6;
        }
      }
    }
  }
  const survivors = [];
  for (const seeker of race.seekers) {
    if (now - seeker.bornAt > 7) continue;
    if (!seeker.target || seeker.target.finished) seeker.target = kartAheadOf(race, seeker.owner);
    if (seeker.target) {
      const wanted = Math.atan2(seeker.target.y - seeker.y, seeker.target.x - seeker.x);
      let turn = wanted - seeker.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      seeker.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    seeker.speed = Math.min(640, seeker.speed + 420 * dt);
    seeker.x += Math.cos(seeker.angle) * seeker.speed * dt;
    seeker.y += Math.sin(seeker.angle) * seeker.speed * dt;
    let consumed = false;
    for (const kart of race.karts) {
      if (kart === seeker.owner) continue;
      if (Math.hypot(kart.x - seeker.x, kart.y - seeker.y) < 34) {
        const result = applyHit(kart, now);
        if (result === 'spun' || result === 'shielded') {
          consumed = true;
          race.events.push(kart.isPlayer ? 'player-hit' : 'rival-hit');
          if (kart.isPlayer) race.message = result === 'shielded' ? 'SHIELD SAVED YOU!' : 'SEEKER GOT YOU!';
          else if (seeker.owner.isPlayer) race.message = `SEEKER HIT ${kart.name}!`;
          race.messageUntil = now + 1.6;
        }
      }
    }
    if (!consumed) survivors.push(seeker);
  }
  race.seekers = survivors;
}
