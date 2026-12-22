// Festival layer: confetti cannons, fireworks and the grandstand crowd
// that make Lantern Bay feel like race day. Cannons fire on GO, on the
// final lap and at the finish; fireworks bloom over the winner. All of
// it is pooled, capped and seeded through race.rng so screenshot staging
// renders the same celebration every time.

const CONFETTI_COLOURS = ['#ff5340', '#ffd23e', '#4fd8ff', '#7dff8a', '#ff7ab6', '#b78bff'];
const MAX_CONFETTI = 340;
const MAX_FIREWORKS = 26;

export function spawnConfettiCannon(race, x, y, count = 90) {
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (race.rng() - 0.5) * 1.5;
    const speed = 240 + race.rng() * 340;
    race.confetti.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: race.rng() * Math.PI * 2,
      spinRate: (race.rng() - 0.5) * 14,
      colour: CONFETTI_COLOURS[Math.floor(race.rng() * CONFETTI_COLOURS.length)],
      bornAt: race.time,
      life: 1.6 + race.rng() * 1.3,
      size: 5 + race.rng() * 6,
    });
  }
  if (race.confetti.length > MAX_CONFETTI) {
    race.confetti.splice(0, race.confetti.length - MAX_CONFETTI);
  }
}

export function spawnFirework(race, x, y) {
  const colour = CONFETTI_COLOURS[Math.floor(race.rng() * CONFETTI_COLOURS.length)];
  for (let i = 0; i < 26; i += 1) {
    const angle = (i / 26) * Math.PI * 2 + race.rng() * 0.2;
    const speed = 130 + race.rng() * 130;
    race.fireworks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      colour,
      bornAt: race.time,
      life: 0.9 + race.rng() * 0.5,
    });
  }
  if (race.fireworks.length > MAX_FIREWORKS * 26) {
    race.fireworks.splice(0, race.fireworks.length - MAX_FIREWORKS * 26);
  }
}

export function stepFestivalFx(race, dt) {
  race.confetti = race.confetti.filter((p) => race.time - p.bornAt < p.life);
  for (const p of race.confetti) {
    p.vy += 300 * dt; // gravity, then flutter
    p.vx *= 0.985;
    p.vy *= 0.99;
    p.x += (p.vx + Math.sin(race.time * 9 + p.spin) * 36) * dt;
    p.y += p.vy * dt;
    p.spin += p.spinRate * dt;
  }
  race.fireworks = race.fireworks.filter((p) => race.time - p.bornAt < p.life);
  for (const p of race.fireworks) {
    p.vy += 90 * dt;
    p.vx *= 0.97;
    p.vy *= 0.97;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

export function drawConfettiAndFireworks(ctx, race) {
  for (const p of race.fireworks) {
    const age = (race.time - p.bornAt) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5 * (1 - age * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of race.confetti) {
    const age = (race.time - p.bornAt) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age * age);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.spin);
    ctx.fillStyle = p.colour;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Grandstand crowd + bunting flanking the finish line: rows of bobbing
// spectator dots in racer colours under a striped canopy, so the start
// straight reads as a stadium, not an empty road.
export function drawGrandstandCrowd(ctx, race) {
  const start = race.track.samples[0];
  const nx = -Math.sin(start.angle);
  const ny = Math.cos(start.angle);
  for (const side of [-1, 1]) {
    const cx = start.x + nx * side * (race.track.halfWidth + 104);
    const cy = start.y + ny * side * (race.track.halfWidth + 104);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start.angle);
    // Canopy stripes.
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 ? '#f4f7ff' : '#ff5340';
      ctx.fillRect(-150 + i * 37.5, -64, 37.5, 26);
    }
    ctx.fillStyle = '#20263a';
    ctx.fillRect(-154, -38, 308, 76);
    // Crowd: four rows of heads, bobbing out of phase.
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 18; col += 1) {
        const bob = Math.sin(race.time * 5 + col * 1.7 + row * 2.3) * 2.4;
        ctx.beginPath();
        ctx.arc(-136 + col * 16, -22 + row * 17 + bob, 6, 0, Math.PI * 2);
        ctx.fillStyle = CONFETTI_COLOURS[(col + row * 3) % CONFETTI_COLOURS.length];
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // Bunting strung across the gantry.
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  for (let i = 0; i < 11; i += 1) {
    const t = i / 10;
    const y = -race.track.halfWidth - 30 + t * (race.track.halfWidth * 2 + 60);
    const sag = Math.sin(t * Math.PI) * 16;
    ctx.beginPath();
    ctx.moveTo(-6 + sag, y - 13);
    ctx.lineTo(-6 + sag, y + 13);
    ctx.lineTo(16 + sag, y);
    ctx.closePath();
    ctx.fillStyle = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    ctx.fill();
  }
  ctx.restore();
}
