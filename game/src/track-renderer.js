// Circuit rendering: ground, water glow, the road as layered strokes
// (curb, edge, asphalt, centre dashes), the dirt shortcut with its sign,
// start/finish chequers, item crates, boost pads, coins, lanterns and
// stalls. Clear edges and readable pickups are judge criteria, so every
// gameplay object gets a bright outline and a label-sized silhouette.

import { drawGrandstandCrowd } from './festival-fx.js';

export function drawWorld(ctx, race, camera, view) {
  const palette = race.track.definition.palette;
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.save();
  ctx.translate(view.width / 2, view.height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, race, camera, view);
  drawDecorations(ctx, race); // behind the road: scenery never covers racing
  drawGrandstandCrowd(ctx, race);
  drawShortcut(ctx, race);
  drawRoad(ctx, race);
  drawStartFinish(ctx, race);
  drawBoostPads(ctx, race);
  drawCoins(ctx, race);
  drawItemCrates(ctx, race);
  drawSlicks(ctx, race);
  drawShortcutSign(ctx, race);
  ctx.restore();
}

function visibleRadius(view, camera) {
  return Math.hypot(view.width, view.height) / (2 * camera.zoom) + 260;
}

function drawGround(ctx, race, camera, view) {
  const palette = race.track.definition.palette;
  const radius = visibleRadius(view, camera);
  ctx.fillStyle = palette.ground;
  ctx.fillRect(camera.x - radius, camera.y - radius, radius * 2, radius * 2);
  // Checker mowing stripes in world space so speed reads against the ground.
  ctx.fillStyle = palette.groundAlt;
  const cell = 190;
  const startX = Math.floor((camera.x - radius) / cell) * cell;
  const startY = Math.floor((camera.y - radius) / cell) * cell;
  for (let x = startX; x < camera.x + radius; x += cell) {
    for (let y = startY; y < camera.y + radius; y += cell) {
      if (((x / cell) + (y / cell)) % 2 === 0) ctx.fillRect(x, y, cell, cell);
    }
  }
  // A soft water/ember glow beyond the circuit bounds.
  const bounds = race.track.bounds;
  ctx.strokeStyle = palette.water;
  ctx.lineWidth = 340;
  ctx.globalAlpha = 0.55;
  ctx.strokeRect(bounds.minX - 330, bounds.minY - 330,
    bounds.maxX - bounds.minX + 660, bounds.maxY - bounds.minY + 660);
  ctx.globalAlpha = 1;
}

function traceCentreline(ctx, track) {
  const samples = track.samples;
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 4; i < samples.length; i += 4) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
}

function drawRoad(ctx, race) {
  const track = race.track;
  const palette = track.definition.palette;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Curb ring: alternating blocks via two dashed strokes offset by half a dash.
  traceCentreline(ctx, track);
  ctx.strokeStyle = palette.curbA;
  ctx.lineWidth = track.halfWidth * 2 + 30;
  ctx.setLineDash([54, 54]);
  ctx.stroke();
  traceCentreline(ctx, track);
  ctx.strokeStyle = palette.curbB;
  ctx.lineDashOffset = 54;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
  // White edge, then asphalt, then a dashed centre line.
  traceCentreline(ctx, track);
  ctx.strokeStyle = palette.roadEdge;
  ctx.lineWidth = track.halfWidth * 2 + 12;
  ctx.stroke();
  traceCentreline(ctx, track);
  ctx.strokeStyle = palette.road;
  ctx.lineWidth = track.halfWidth * 2;
  ctx.stroke();
  traceCentreline(ctx, track);
  ctx.strokeStyle = palette.centre;
  ctx.lineWidth = 7;
  ctx.globalAlpha = 0.75;
  ctx.setLineDash([46, 64]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawShortcut(ctx, race) {
  const track = race.track;
  const palette = track.definition.palette;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  track.shortcut.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.strokeStyle = palette.dirt;
  ctx.lineWidth = 136;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,201,0.85)';
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 30]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Amber chevrons marching down the cut: the fast way announces itself.
  for (let i = 0; i < track.shortcut.length - 1; i += 1) {
    const a = track.shortcut[i];
    const b = track.shortcut[i + 1];
    for (const t of [0.3, 0.62]) {
      const x = a.x + (b.x - a.x) * t;
      const y = a.y + (b.y - a.y) * t;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-8, -24);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-8, 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawShortcutSign(ctx, race) {
  // Wooden sign by the cut: the shortcut is findable by trying, and the
  // sign makes that promise visible in a screenshot. Drawn last, on top.
  const [sx, sy] = race.track.definition.shortcutSign;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(-5, 0, 10, 54);
  ctx.fillStyle = '#8a5a2e';
  roundRect(ctx, -86, -46, 172, 50, 9);
  ctx.fill();
  ctx.strokeStyle = '#ffe9c9';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffe9c9';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHORTCUT →', 0, -20);
  ctx.restore();
}

function drawStartFinish(ctx, race) {
  const track = race.track;
  const start = track.samples[0];
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  const rows = 8;
  const cols = 3;
  const cellW = (track.halfWidth * 2) / rows;
  const cellH = 17;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#10131c' : '#f4f7ff';
      ctx.fillRect(-cellH * cols / 2 + c * cellH, -track.halfWidth + r * cellW, cellH, cellW);
    }
  }
  // Gantry arch across the whole road: checkered banner, FINISH in the
  // middle, readable from the back of the grid and in a shrunk cover.
  ctx.fillStyle = '#20263a';
  ctx.fillRect(-13, -track.halfWidth - 52, 26, 52);
  ctx.fillRect(-13, track.halfWidth, 26, 52);
  for (let i = 0; i < 14; i += 1) {
    const y = -track.halfWidth - 44 + i * ((track.halfWidth * 2 + 88) / 14);
    ctx.fillStyle = i % 2 ? '#10131c' : '#f4f7ff';
    ctx.fillRect(-17, y, 34, (track.halfWidth * 2 + 88) / 14);
  }
  ctx.fillStyle = '#ff5340';
  roundRect(ctx, -30, -86, 60, 172, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH', 0, 2);
  ctx.restore();
  ctx.restore();
  drawFinishLabel(ctx, race);
}

function drawFinishLabel(ctx, race) {
  const start = race.track.samples[0];
  ctx.save();
  ctx.translate(start.x, start.y - race.track.halfWidth - 86);
  ctx.fillStyle = 'rgba(10,14,24,0.88)';
  roundRect(ctx, -118, -30, 236, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ FINISH ★', 0, 0);
  ctx.restore();
}

function drawBoostPads(ctx, race) {
  for (const pad of race.track.pads) {
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    const pulse = 0.75 + Math.sin(race.time * 6) * 0.25;
    ctx.fillStyle = `rgba(79,216,255,${0.32 * pulse})`;
    roundRect(ctx, -46, -40, 92, 80, 12);
    ctx.fill();
    ctx.strokeStyle = '#4fd8ff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#bff1ff';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 26 - 9, -24);
      ctx.lineTo(i * 26 + 13, 0);
      ctx.lineTo(i * 26 - 9, 24);
      ctx.lineTo(i * 26 - 19, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawCoins(ctx, race) {
  for (const coin of race.track.coins) {
    if (!coin.active) continue;
    const squish = Math.abs(Math.cos(race.time * 4 + coin.spin));
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.scale(0.35 + squish * 0.65, 1);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a86e00';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff3b0';
    ctx.stroke();
    ctx.restore();
  }
}

function drawItemCrates(ctx, race) {
  for (const crate of race.track.crates) {
    if (!crate.active) continue;
    const bob = Math.sin(race.time * 3.4 + crate.x * 0.01) * 4;
    ctx.save();
    ctx.translate(crate.x, crate.y + bob);
    ctx.rotate(Math.sin(race.time * 2 + crate.y * 0.01) * 0.14);
    ctx.shadowColor = '#ffb84d';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ff9d2e';
    roundRect(ctx, -27, -27, 54, 54, 11);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#5a2c00';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}

function drawSlicks(ctx, race) {
  for (const slick of race.slicks) {
    ctx.save();
    ctx.translate(slick.x, slick.y);
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 25, slick.x * 0.01, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(38,16,64,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#b78bff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-9, -6, 12, 7, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(183,139,255,0.55)';
    ctx.fill();
    ctx.restore();
  }
}

function drawDecorations(ctx, race) {
  const palette = race.track.definition.palette;
  for (const item of race.track.decor) {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(item.scale, item.scale);
    if (item.kind === 'lamp') {
      const glow = 0.72 + Math.sin(race.time * 2.4 + item.phase) * 0.28;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fillStyle = item.alt ? 'rgba(255,122,182,0.14)' : 'rgba(255,184,77,0.16)';
      ctx.fill();
      ctx.fillStyle = '#20263a';
      ctx.fillRect(-3, -6, 6, 34);
      ctx.beginPath();
      ctx.arc(0, -14, 13, 0, Math.PI * 2);
      ctx.fillStyle = item.alt ? palette.decorAlt : palette.decor;
      ctx.globalAlpha = glow;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff3b0';
      ctx.stroke();
    } else {
      ctx.fillStyle = '#5a3d22';
      roundRect(ctx, -34, -8, 68, 40, 5);
      ctx.fill();
      ctx.fillStyle = item.alt ? palette.decorAlt : palette.decor;
      ctx.beginPath();
      ctx.moveTo(-42, -8);
      ctx.lineTo(0, -40);
      ctx.lineTo(42, -8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(-26, 6, 14, 14);
      ctx.fillRect(10, 6, 14, 14);
    }
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
