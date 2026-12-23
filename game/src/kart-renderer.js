// Kart rendering: twelve karts distinct by colour, each with body, nose,
// spoiler, spinning wheels, driver helmet, number roundel and a name plate.
// Boost flames, drift smoke, shield bubble, magnet ring and the seeker
// spark all draw here so effects read before they hit.

import { roundRect } from './track-renderer.js';
import { drawSlipstreamWake } from './slipstream.js';
import { drawConfettiAndFireworks } from './festival-fx.js';

export function drawKarts(ctx, race, camera, view) {
  ctx.save();
  ctx.translate(view.width / 2, view.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawSkidMarks(ctx, race);
  drawParticles(ctx, race);
  for (const kart of race.karts) drawSlipstreamWake(ctx, race, kart);
  const ordered = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of ordered) drawKart(ctx, race, kart);
  drawSeekers(ctx, race);
  drawConfettiAndFireworks(ctx, race);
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
  ctx.scale(1.32, 1.32); // festival karts: big enough to read shrunk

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
  drawDriverSpecies(ctx, kart);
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
  if (now < kart.cometUntil) {
    // Comet Crown aura: a blazing gold ring no rival wants to touch.
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.beginPath();
    ctx.arc(0, 0, 46 + Math.sin(now * 11) * 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,233,94,0.20)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,210,62,0.95)';
    ctx.setLineDash([16, 9]);
    ctx.stroke();
    ctx.setLineDash([]);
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

// Character silhouettes: each racer's helmet carries its species — cat and
// fox ears, frog eyes, bat wings, owl tufts, bear rounds, hare lengths —
// so the twelve drivers differ by shape, not colour alone.
function drawDriverSpecies(ctx, kart) {
  const colour = kart.accent === '#ffffff' ? '#ffd23e' : kart.accent;
  ctx.fillStyle = colour;
  ctx.strokeStyle = 'rgba(10,14,24,0.8)';
  ctx.lineWidth = 2;
  const ear = (x, y, flip) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + flip * 11);
    ctx.lineTo(x + 5, y + flip * 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  if (kart.species === 'cat' || kart.species === 'fox') {
    ear(-9, -8, -1); ear(-9, 8, 1);
  } else if (kart.species === 'hare') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-11, side * 6);
      ctx.rotate(side * 0.5);
      roundRect(ctx, -13, -3, 15, 6, 3);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  } else if (kart.species === 'frog') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(1, side * 9, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f4f7ff'; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(2.5, side * 9, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#10131c'; ctx.fill();
    }
  } else if (kart.species === 'bat') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-6, side * 8);
      ctx.lineTo(-20, side * 20);
      ctx.lineTo(-12, side * 9);
      ctx.lineTo(-19, side * 7);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
  } else if (kart.species === 'bear') {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-10, side * 9, 5.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  } else if (kart.species === 'deer') { // antlers
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-8, side * 7);
      ctx.lineTo(-18, side * 15);
      ctx.moveTo(-14, side * 11);
      ctx.lineTo(-22, side * 11);
      ctx.stroke();
    }
  } else { // owl tufts
    ear(-6, -9, -1); ear(-6, 9, 1);
  }
}

function drawSkidMarks(ctx, race) {
  for (const mark of race.skidMarks) {
    const age = (race.time - mark.bornAt) / 6;
    ctx.globalAlpha = 0.5 * (1 - age);
    ctx.fillStyle = '#10131c';
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBoostFlame(ctx, race, kart) {
  const flicker = 0.8 + Math.sin(race.time * 34 + kart.slot) * 0.25;
  ctx.save();
  ctx.translate(-26, 0);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(-52 * flicker, 0, 0, 14);
  ctx.quadraticCurveTo(-16, 0, 0, -14);
  ctx.fillStyle = '#ff8a3d';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(-32 * flicker, 0, 0, 8);
  ctx.quadraticCurveTo(-10, 0, 0, -8);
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
    ctx.arc(-20, side * 19, 9 + kart.drift.charge * 5, 0, Math.PI * 2);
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
    ctx.fillText(seeker.kind === 'rocket' ? '➤' : '★', 0, 1);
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
    ctx.font = kart.isPlayer ? 'bold 17px system-ui, sans-serif' : 'bold 14.5px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 18;
    ctx.fillStyle = kart.isPlayer ? 'rgba(255,64,64,0.95)' : 'rgba(10,14,24,0.78)';
    roundRect(ctx, sx - w / 2, sy - 64, w, 25, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, sx, sy - 51);
    if (kart.isPlayer) {
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy - 38);
      ctx.lineTo(sx + 9, sy - 38);
      ctx.lineTo(sx, sy - 25);
      ctx.closePath();
      ctx.fillStyle = '#ff4040';
      ctx.fill();
    }
  }
}
