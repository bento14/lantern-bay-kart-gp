// Items: the comeback engine. Crates roll on a position-weighted table —
// the leader mostly draws defence, the back of the pack draws the Seeker
// Spark and Turbo Pepper — so a race is never settled until the line.
// Every item reads before it hits: shield is a bubble, ink is a purple
// puddle, the seeker is a loud golden spark with a target ring.

import { ITEM_INFO } from './config.js';
import { applyHit } from './kart-physics.js';

export { ITEM_INFO };

// position 1..12 -> weighted table. Comeback items grow toward the back:
// leaders draw defence, the tail draws Comet Crown and Tide Wave.
const ROLL_TABLE = [
  [['ink', 30], ['shield', 28], ['rocket', 18], ['pepper', 14], ['magnet', 10]],
  [['ink', 24], ['shield', 24], ['rocket', 20], ['pepper', 18], ['magnet', 14]],
  [['pepper', 28], ['rocket', 20], ['shield', 18], ['ink', 14], ['magnet', 12], ['seeker', 8]],
  [['pepper', 30], ['seeker', 18], ['rocket', 16], ['magnet', 14], ['shield', 12], ['ink', 10]],
  [['pepper', 30], ['seeker', 20], ['magnet', 16], ['rocket', 14], ['tide', 10], ['shield', 10]],
  [['pepper', 30], ['seeker', 22], ['magnet', 16], ['tide', 12], ['rocket', 12], ['shield', 8]],
  [['pepper', 30], ['seeker', 24], ['magnet', 16], ['tide', 14], ['comet', 8], ['shield', 8]],
  [['pepper', 28], ['seeker', 24], ['comet', 14], ['tide', 14], ['magnet', 12], ['shield', 8]],
  [['comet', 22], ['pepper', 26], ['seeker', 22], ['tide', 16], ['magnet', 14]],
  [['comet', 26], ['pepper', 24], ['seeker', 20], ['tide', 18], ['magnet', 12]],
  [['comet', 30], ['tide', 20], ['pepper', 22], ['seeker', 18], ['magnet', 10]],
  [['comet', 34], ['tide', 22], ['pepper', 20], ['seeker', 16], ['magnet', 8]],
];

export function rollItem(rng, position) {
  const table = ROLL_TABLE[Math.max(0, Math.min(11, position - 1))];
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
  } else if (item === 'comet') {
    kart.cometUntil = now + 5.5;
    kart.boostUntil = Math.max(kart.boostUntil, now + 5.5);
    race.events.push('comet-up');
  } else if (item === 'rocket') {
    // Lantern Rocket: no homing, pure straight-line speed — aim matters.
    race.seekers.push({
      x: kart.x + Math.cos(kart.angle) * 34,
      y: kart.y + Math.sin(kart.angle) * 34,
      angle: kart.angle, speed: 760, owner: kart, target: null,
      bornAt: now, kind: 'rocket',
    });
    race.events.push('rocket-fire');
  } else if (item === 'tide') {
    // Tide Wave: a ring around the kart spins everyone caught close.
    let caught = 0;
    for (const other of race.karts) {
      if (other === kart) continue;
      if (Math.hypot(other.x - kart.x, other.y - kart.y) < 205) {
        if (applyHit(other, now) === 'spun') caught += 1;
      }
    }
    for (let i = 0; i < 42; i += 1) {
      const angle = (i / 42) * Math.PI * 2;
      race.particles.push({
        x: kart.x + Math.cos(angle) * 60, y: kart.y + Math.sin(angle) * 60,
        vx: Math.cos(angle) * 340, vy: Math.sin(angle) * 340,
        life: 0.55, bornAt: now, colour: '#37e0c8', size: 7,
      });
    }
    race.events.push('tide-wave');
    if (kart.isPlayer && caught) race.message = `TIDE WAVE CAUGHT ${caught}!`;
    if (kart.isPlayer && caught) race.messageUntil = now + 1.6;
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
    const isRocket = seeker.kind === 'rocket';
    if (!isRocket && (!seeker.target || seeker.target.finished)) {
      seeker.target = kartAheadOf(race, seeker.owner);
    }
    if (!isRocket && seeker.target) {
      const wanted = Math.atan2(seeker.target.y - seeker.y, seeker.target.x - seeker.x);
      let turn = wanted - seeker.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      seeker.angle += Math.max(-2.6 * dt, Math.min(2.6 * dt, turn));
    }
    seeker.speed = isRocket ? 760 : Math.min(640, seeker.speed + 420 * dt);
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
