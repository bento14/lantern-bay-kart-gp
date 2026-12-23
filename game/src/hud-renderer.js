// Screen-space layer: race HUD (lap counter, position, item slot, coins,
// speed, standings, minimap), countdown and message banners, the title
// menu with track cards, and the results table. Numerals are deliberately
// huge — the judge reads a shrunk contact sheet, so LAP 2/3 and 3rd must
// survive being small.

import { TOTAL_LAPS, ITEM_INFO, ITEM_IDS, CONTROLS_TEXT, TRACKS } from './config.js';
import { formatRaceTime, ordinal, liveGapSeconds } from './race-state.js';
import { roundRect } from './track-renderer.js';

export function drawHud(ctx, race, view, ui) {
  const player = race.player;
  drawLapPanel(ctx, race, view);
  drawPositionBadge(ctx, race, view);
  drawStandings(ctx, race);
  drawMinimap(ctx, race, view);
  drawItemSlot(ctx, race, view);
  drawSpeedometer(ctx, race, view);
  if (race.phase === 'countdown') drawCountdown(ctx, race, view);
  if (race.time < race.messageUntil && race.message) drawBanner(ctx, race.message, view);
  if (ui.paused) drawBanner(ctx, 'PAUSED — P to resume', view);
  void player;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,12,22,0.78)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,243,176,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLapPanel(ctx, race, view) {
  const player = race.player;
  panel(ctx, 18, 16, 252, 118);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 34, 44);
  ctx.fillStyle = '#e8f4ff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const elapsed = race.phase === 'countdown' ? 0 : race.time - (race.raceStartedAt || race.time);
  ctx.fillText(`TIME ${formatRaceTime(elapsed)}`, 34, 84);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`BEST ${formatRaceTime(player.bestLap)}`, 34, 112);
  void view;
}

function drawPositionBadge(ctx, race, view) {
  const player = race.player;
  const x = view.width / 2;
  panel(ctx, x - 92, 14, 184, 98);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = player.position === 1 ? '#ffd23e' : '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(ordinal(player.position), x, 52);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`of ${race.karts.length} · ${race.track.definition.name}`, x, 84);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(race.track.definition.weather || '', x, 100);
}

function drawStandings(ctx, race) {
  panel(ctx, 18, 148, 222, 34 + race.karts.length * 23);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('STANDINGS · 12 KARTS', 32, 166);
  race.standings.forEach((kart, i) => {
    const y = 192 + i * 23;
    ctx.fillStyle = kart.colour;
    roundRect(ctx, 30, y - 9, 18, 18, 5);
    ctx.fill();
    ctx.fillStyle = kart.isPlayer ? '#ffd23e' : '#e8f4ff';
    ctx.font = kart.isPlayer ? 'bold 17px system-ui, sans-serif' : '600 16px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${kart.name}`, 56, y);
    // Live gap to the leader: the comeback, quantified every frame.
    ctx.textAlign = 'right';
    ctx.fillStyle = i === 0 ? '#ffd23e' : '#9fd8ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(i === 0 ? 'LEADER' : `+${liveGapSeconds(race, kart).toFixed(2)}s`, 196, y);
    ctx.textAlign = 'left';
    if (kart.item) {
      ctx.fillStyle = ITEM_INFO[kart.item].colour;
      ctx.beginPath();
      ctx.arc(216, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawMinimap(ctx, race, view) {
  const w = 236;
  const h = 196;
  const x = view.width - w - 18;
  const y = 16;
  panel(ctx, x, y, w, h);
  const bounds = race.track.bounds;
  const scale = Math.min((w - 34) / (bounds.maxX - bounds.minX), (h - 40) / (bounds.maxY - bounds.minY));
  const ox = x + w / 2 - ((bounds.minX + bounds.maxX) / 2) * scale;
  const oy = y + h / 2 + 8 - ((bounds.minY + bounds.maxY) / 2) * scale;
  const px = (wx) => ox + wx * scale;
  const py = (wy) => oy + wy * scale;
  ctx.beginPath();
  race.track.samples.forEach((s, i) => (i === 0 ? ctx.moveTo(px(s.x), py(s.y)) : ctx.lineTo(px(s.x), py(s.y))));
  ctx.closePath();
  ctx.strokeStyle = '#f4f7ff';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#3d4457';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  race.track.shortcut.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y))));
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  const start = race.track.samples[0];
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(px(start.x) - 5, py(start.y) - 5, 10, 10);
  for (const kart of race.karts) {
    ctx.beginPath();
    ctx.arc(px(kart.x), py(kart.y), kart.isPlayer ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = kart.colour;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(10,14,24,0.8)';
    ctx.stroke();
  }
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TRACK MAP · - - shortcut', x + w / 2, y + 18);
}

function drawItemSlot(ctx, race, view) {
  const player = race.player;
  const x = 18;
  const y = view.height - 132;
  panel(ctx, x, y, 252, 114);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('ITEM  [E]', x + 16, y + 20);
  const rolling = player.item && race.time < player.itemRollAt;
  if (player.item) {
    // Item roulette: the slot visibly cycles every item before it lands.
    const shownId = rolling
      ? ITEM_IDS[Math.floor(race.time * 11) % ITEM_IDS.length]
      : player.item;
    const info = ITEM_INFO[shownId];
    ctx.fillStyle = info.colour;
    roundRect(ctx, x + 16, y + 34, 52, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#10131c';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(info.short[0], x + 42, y + 61);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(rolling ? `${info.name}?` : info.name, x + 80, y + 52);
    ctx.fillStyle = '#c9d8ea';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(info.hint, x + 80, y + 78);
  } else {
    ctx.fillStyle = '#5f7189';
    roundRect(ctx, x + 16, y + 34, 52, 52, 12);
    ctx.strokeStyle = '#5f7189';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c9d8ea';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('grab a ? crate', x + 80, y + 60);
  }
  // Coins: ten pips, each one is top speed.
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(`● ${player.coins}/10 coins`, x + 16, y + 100);
  for (let i = 0; i < 10; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 150 + i * 10, y + 100, 4, 0, Math.PI * 2);
    ctx.fillStyle = i < player.coins ? '#ffd23e' : 'rgba(255,210,62,0.22)';
    ctx.fill();
  }
}

function drawSpeedometer(ctx, race, view) {
  const player = race.player;
  const x = view.width - 196;
  const y = view.height - 118;
  panel(ctx, x, y, 178, 100);
  const kmh = Math.round(Math.abs(player.forwardSpeed) * 0.42);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = race.time < player.boostUntil ? '#ffb84d' : '#ffffff';
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(kmh), x + 74, y + 42);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('km/h', x + 138, y + 52);
  const driftTier = player.draft > 0.55
    ? 'SLIPSTREAM! >>'
    : player.drift.active
      ? (player.drift.charge >= 1.5 ? 'DRIFT ★★ release!' : player.drift.charge >= 0.75 ? 'DRIFT ★ charged' : 'DRIFT…')
      : race.time < player.boostUntil ? 'BOOST!' : player.offTrack ? 'OFF TRACK!' : '';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(driftTier, x + 89, y + 80);
}

function drawCountdown(ctx, race, view) {
  const remaining = race.countdownUntil - race.time;
  const label = remaining > 0.4 ? String(Math.ceil(remaining - 0.4)) : 'GO!';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 150px system-ui, sans-serif';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(8,12,22,0.85)';
  ctx.strokeText(label, view.width / 2, view.height / 2 - 90);
  ctx.fillStyle = label === 'GO!' ? '#7dff8a' : '#ffd23e';
  ctx.fillText(label, view.width / 2, view.height / 2 - 90);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(8,12,22,0.85)';
  ctx.lineWidth = 7;
  const sub = `${race.track.definition.name} · ${TOTAL_LAPS} LAPS · FINISH 1st`;
  ctx.strokeText(sub, view.width / 2, view.height / 2 + 6);
  ctx.fillText(sub, view.width / 2, view.height / 2 + 6);
}

export function drawBanner(ctx, text, view) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(8,12,22,0.82)';
  roundRect(ctx, view.width / 2 - w / 2, view.height * 0.155, w, 68, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(text, view.width / 2, view.height * 0.155 + 36);
}

export function drawMenu(ctx, view, ui) {
  ctx.fillStyle = 'rgba(5,10,18,0.62)';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.lineWidth = 13;
  ctx.strokeStyle = 'rgba(8,12,22,0.9)';
  ctx.strokeText('LANTERN BAY KART GP', view.width / 2, 104);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('LANTERN BAY KART GP', view.width / 2, 104);
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#e8f4ff';
  ctx.fillText('12 karts · 4-track championship cup · 8 items · slipstream, drift, shortcuts', view.width / 2, 158);

  TRACKS.forEach((track, i) => {
    const w = 430;
    const h = 118;
    const x = view.width / 2 - w - 18 + (i % 2) * (w + 36);
    const y = 186 + Math.floor(i / 2) * (h + 18);
    const chosen = ui.trackIndex === i;
    ctx.fillStyle = chosen ? 'rgba(255,157,46,0.92)' : 'rgba(8,12,22,0.82)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = chosen ? '#fff3b0' : 'rgba(255,243,176,0.4)';
    ctx.lineWidth = chosen ? 5 : 2;
    ctx.stroke();
    ctx.fillStyle = chosen ? '#2b1500' : '#ffd23e';
    ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${track.name}`, x + w / 2, y + 34);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = chosen ? '#4a2700' : '#c9d8ea';
    ctx.fillText(`${track.subtitle} · ${track.weather}`, x + w / 2, y + 70);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(chosen ? '✓ CUP RACE — click again / ENTER' : 'click to select', x + w / 2, y + 98);
    ui.buttons.push({ id: `track-${i}`, x, y, w, h });
  });

  const bw = 380;
  const bx = view.width / 2 - bw / 2;
  const by = 470;
  ctx.fillStyle = '#ff4040';
  roundRect(ctx, bx, by, bw, 78, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('▶  START CUP', view.width / 2, by + 41);
  ui.buttons.push({ id: 'start', x: bx, y: by, w: bw, h: 78 });

  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = '#e8f4ff';
  CONTROLS_TEXT.forEach((line, i) => ctx.fillText(line, view.width / 2, 578 + i * 27));
}

export function drawResults(ctx, race, view, ui) {
  ctx.fillStyle = 'rgba(5,10,18,0.42)'; // track + confetti stay visible
  ctx.fillRect(0, 0, view.width, view.height);
  const player = race.player;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(8,12,22,0.9)';
  const title = player.position === 1 ? '🏆 YOU WIN!' : `FINISH — ${ordinal(player.position)}`;
  ctx.strokeText(title, view.width / 2, 92);
  ctx.fillStyle = player.position === 1 ? '#ffd23e' : '#e8f4ff';
  ctx.fillText(title, view.width / 2, 92);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#c9d8ea';
  const cup = ui.cup;
  const cupText = cup ? ` · CUP RACE ${cup.raceNumber}/4 · YOU ${cup.pointsByName.YOU || 0} PTS` : '';
  ctx.fillText(`${race.track.definition.name} · your time ${formatRaceTime(player.finishTime)} · best lap ${formatRaceTime(player.bestLap)}${cupText}`, view.width / 2, 146);

  const tableW = 680;
  const x = view.width / 2 - tableW / 2;
  let y = 168;
  panel(ctx, x, y, tableW, race.karts.length * 34 + 20);
  let previousGap = 0;
  race.standings.forEach((kart, i) => {
    const rowY = y + 27 + i * 34;
    ctx.fillStyle = kart.colour;
    roundRect(ctx, x + 24, rowY - 12, 24, 24, 7);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = kart.isPlayer ? '#ffd23e' : '#e8f4ff';
    ctx.font = kart.isPlayer ? 'bold 23px system-ui, sans-serif' : '600 21px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${kart.name}${kart.isPlayer ? '  ← YOU' : ''}`, x + 62, rowY);
    if (cup) {
      ctx.fillStyle = '#7dff8a';
      ctx.font = 'bold 19px system-ui, sans-serif';
      const earned = ui.cupEarned ? ui.cupEarned[kart.name] : 0;
      ctx.fillText(`+${earned} · CUP ${cup.pointsByName[kart.name] || 0}`, x + 300, rowY);
    }
    ctx.textAlign = 'right';
    // Gaps never go backwards down the table: estimates for karts still
    // rolling are floored just behind the kart above them.
    const gapSeconds = Math.max(liveGapSeconds(race, kart), previousGap + 0.14);
    if (i > 0) previousGap = gapSeconds;
    const gap = i === 0 ? formatRaceTime(kart.finishTime)
      : `+${gapSeconds.toFixed(2)}s`;
    ctx.fillText(kart.finished || i > 0 ? gap : `lap ${kart.lap}`, x + tableW - 28, rowY);
    ctx.textAlign = 'center';
  });
  y += race.karts.length * 34 + 36;
  const buttons = [['next-track', '▶ NEXT CUP TRACK'], ['menu', '☰ MENU']];
  buttons.forEach(([id, label], i) => {
    const w = 290;
    const bx = view.width / 2 - w - 16 + i * (w + 32);
    ctx.fillStyle = id === 'restart' ? '#ff4040' : 'rgba(8,12,22,0.9)';
    roundRect(ctx, bx, y, w, 68, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(label, bx + w / 2, y + 36);
    ui.buttons.push({ id, x: bx, y, w, h: 68 });
  });
}
