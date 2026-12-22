// Kart rendering: eight karts distinct by colour, each with body, nose,
// spoiler, spinning wheels, driver helmet, number roundel and a name plate.
// Boost flames, drift smoke, shield bubble, magnet ring and the seeker
// spark all draw here so effects read before they hit.

import { roundRect } from './track-renderer.js';

export function drawKarts(ctx, race, camera, view) {
  ctx.save();
  ctx.translate(view.width / 2, view.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawParticles(ctx, race);
  const ordered = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of ordered) drawKart(ctx, race, kart);
  drawSeekers(ctx, race);
  ctx.restore();
  drawNamePlates(ctx, race, camera, view);
}

function drawKart(ctx, race, kart) {
  const now = race.time;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // Soft shadow first, unrotated, so the kart floats over the road.
  ctx.beginPath();
  ctx.ellipse(4, 8, 30, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fill();
  const spin = now < kart.spinUntil ? kart.spinAngle : 0;
  ctx.rotate(kart.angle + spin);

  if (now < kart.boostUntil) drawBoostFlame(ctx, race, kart);
  if (kart.drift.active) drawDriftSmoke(ctx, kart);

  // Wheels (front pair steers visually).
  ctx.fillStyle = '#14161f';
  for (const [wx, wy, front] of [[16, -19, 1], [16, 19, 1], [-17, -20, 0], [-17, 20, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(kart.steerVisual * 0.42);
    roundRect(ctx, -9, -6, 18, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#3d4457';
    ctx.fillRect(-2, -6, 4, 12);
    ctx.fillStyle = '#14161f';
    ctx.restore();
  }
  // Body: nose cone, main shell, side pods, spoiler.
  ctx.fillStyle = kart.colour;
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.quadraticCurveTo(24, -13, 8, -14);
  ctx.lineTo(-20, -15);
  ctx.quadraticCurveTo(-28, 0, -20, 15);
  ctx.lineTo(8, 14);
  ctx.quadraticCurveTo(24, 13, 30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(10,14,24,0.75)';
  ctx.stroke();
  ctx.fillStyle = kart.accent;
  roundRect(ctx, -6, -17, 18, 6, 3); ctx.fill();
  roundRect(ctx, -6, 11, 18, 6, 3); ctx.fill();
  roundRect(ctx, -30, -19, 8, 38, 3); ctx.fill(); // spoiler
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, 12, -4, 15, 8, 4); ctx.fill(); // nose stripe
  // Seat and driver: helmet in accent, visor toward the nose.
  ctx.fillStyle = '#20263a';
  roundRect(ctx, -16, -10, 20, 20, 6); ctx.fill();
  ctx.beginPath();
  ctx.arc(-4, 0, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = kart.accent === '#ffffff' ? '#ffd23e' : kart.accent;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(10,14,24,0.8)';
  ctx.stroke();
  ctx.fillStyle = '#10131c';
  ctx.beginPath();
  ctx.ellipse(2, 0, 5.5, 7.5, 0, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  // Number roundel on the nose.
  ctx.beginPath();
  ctx.arc(19, 0, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f7ff';
  ctx.fill();
  ctx.fillStyle = '#10131c';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.slot + 1), 19, 0.5);
  ctx.restore();

  // Shield bubble and magnet ring sit above the kart, unrotated.
  if (now < kart.shieldUntil) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.beginPath();
    ctx.arc(0, 0, 40 + Math.sin(now * 5) * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(79,216,255,0.16)';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(160,235,255,0.9)';
    ctx.stroke();
    ctx.restore();
  }
  if (now < kart.magnetUntil) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.beginPath();
    ctx.arc(0, 0, 52 + Math.sin(now * 7) * 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125,255,138,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawBoostFlame(ctx, race, kart) {
  const flicker = 0.8 + Math.sin(race.time * 34 + kart.slot) * 0.25;
  ctx.save();
  ctx.translate(-26, 0);
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.quadraticCurveTo(-34 * flicker, 0, 0, 11);
  ctx.quadraticCurveTo(-12, 0, 0, -11);
  ctx.fillStyle = '#ff8a3d';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.quadraticCurveTo(-20 * flicker, 0, 0, 6);
  ctx.quadraticCurveTo(-7, 0, 0, -6);
  ctx.fillStyle = '#ffd23e';
  ctx.fill();
  ctx.restore();
}

function drawDriftSmoke(ctx, kart) {
  const tier = kart.drift.charge >= 1.5 ? '#ff8a3d' : kart.drift.charge >= 0.75 ? '#4fd8ff' : '#e8f4ff';
  ctx.fillStyle = tier;
  ctx.globalAlpha = 0.75;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(-20, side * 19, 6 + kart.drift.charge * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, race) {
  for (const p of race.particles) {
    const age = (race.time - p.bornAt) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1 - age * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSeekers(ctx, race) {
  for (const seeker of race.seekers) {
    ctx.save();
    ctx.translate(seeker.x, seeker.y);
    ctx.shadowColor = '#ffd23e';
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23e';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fff3b0';
    ctx.stroke();
    ctx.fillStyle = '#7a4d00';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', 0, 1);
    ctx.restore();
    if (seeker.target) {
      ctx.save();
      ctx.translate(seeker.target.x, seeker.target.y);
      ctx.beginPath();
      ctx.arc(0, 0, 34 + Math.sin(race.time * 9) * 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,210,62,0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}

// Name + position plates in screen space so they stay legible at any zoom.
function drawNamePlates(ctx, race, camera, view) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const kart of race.karts) {
    const sx = view.width / 2 + (kart.x - camera.x) * camera.zoom;
    const sy = view.height / 2 + (kart.y - camera.y) * camera.zoom;
    if (sx < -70 || sx > view.width + 70 || sy < -50 || sy > view.height + 50) continue;
    const label = `${kart.position} ${kart.name}`;
    ctx.font = kart.isPlayer ? 'bold 15px system-ui, sans-serif' : 'bold 12.5px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = kart.isPlayer ? 'rgba(255,64,64,0.92)' : 'rgba(10,14,24,0.72)';
    roundRect(ctx, sx - w / 2, sy - 52, w, 21, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, sx, sy - 41);
    if (kart.isPlayer) {
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 30);
      ctx.lineTo(sx + 8, sy - 30);
      ctx.lineTo(sx, sy - 19);
      ctx.closePath();
      ctx.fillStyle = '#ff4040';
      ctx.fill();
    }
  }
}
