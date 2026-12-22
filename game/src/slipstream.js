// Slipstream draft: tuck in behind a rival and the wake pulls you faster.
// A kart inside the cone behind another kart builds draft charge; charge
// lifts top speed (kart-physics reads it) and draws white wake lines so
// the comeback is visible before the overtake happens. Leaders get no
// draft, so the pack always has a way back into the fight.

const DRAFT_RANGE = 175; // px behind the kart ahead
const DRAFT_CONE = 0.42; // radians either side of straight-ahead
const DRAFT_BUILD = 1.5; // charge per second in the wake
const DRAFT_DECAY = 1.1; // charge per second out of it

export function updateSlipstreamDraft(race, dt) {
  for (const kart of race.karts) {
    const target = kartInWakeOf(race, kart);
    kart.draftTarget = target;
    if (target && kart.forwardSpeed > 180 && race.time >= kart.spinUntil) {
      kart.draft = Math.min(1, (kart.draft || 0) + DRAFT_BUILD * dt);
    } else {
      kart.draft = Math.max(0, (kart.draft || 0) - DRAFT_DECAY * dt);
    }
    if (kart.isPlayer && kart.draft >= 1 && !kart.draftAnnounced) {
      kart.draftAnnounced = true;
      race.message = 'SLIPSTREAM! OVERTAKE!';
      race.messageUntil = race.time + 1.3;
      race.events.push('slipstream');
    }
    if (kart.draft < 0.2) kart.draftAnnounced = false;
  }
}

// The nearest rival whose wake this kart is sitting in, or null.
export function kartInWakeOf(race, kart) {
  let best = null;
  let bestDist = DRAFT_RANGE;
  for (const other of race.karts) {
    if (other === kart || other.finished) continue;
    const dx = other.x - kart.x;
    const dy = other.y - kart.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 42 || dist > bestDist) continue;
    let turn = Math.atan2(dy, dx) - kart.angle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    if (Math.abs(turn) < DRAFT_CONE) {
      best = other;
      bestDist = dist;
    }
  }
  return best;
}

// Top-speed lift from a full draft: enough to slingshot past, not to fly.
export function draftTopSpeedBonus(kart) {
  return (kart.draft || 0) * 52;
}

// Wake lines streaming off the kart ahead into the drafting kart, plus
// speed streaks behind the drafter. Drawn in world space by kart-renderer.
export function drawSlipstreamWake(ctx, race, kart) {
  if (!kart.draftTarget || kart.draft < 0.18) return;
  const target = kart.draftTarget;
  ctx.save();
  ctx.lineCap = 'round';
  for (const side of [-1, 0, 1]) {
    const offX = -Math.sin(target.angle) * side * 17;
    const offY = Math.cos(target.angle) * side * 17;
    ctx.beginPath();
    ctx.moveTo(target.x + offX - Math.cos(target.angle) * 26,
      target.y + offY - Math.sin(target.angle) * 26);
    ctx.lineTo(kart.x + offX * 0.4 + Math.cos(kart.angle) * 30,
      kart.y + offY * 0.4 + Math.sin(kart.angle) * 30);
    ctx.strokeStyle = `rgba(191,241,255,${0.25 + kart.draft * 0.55})`;
    ctx.lineWidth = side === 0 ? 5 : 3.5;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -race.time * 260;
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}
