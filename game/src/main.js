// Lantern Bay Kart GP — entry point and screen state machine
// (menu -> countdown/race -> results). Fixed-timestep simulation with a
// smoothed follow camera; rendering is split across track-renderer,
// kart-renderer and hud-renderer. ?shot=grid|race|shortcut|finish renders
// a deterministic staged frame for screenshots.

import { TRACKS, STEP, RACERS } from './config.js';
import { createChampionshipCup, awardCupPoints } from './championship-cup.js';
import { createRace, stepRace } from './race-state.js';
import { drawWorld } from './track-renderer.js';
import { drawKarts } from './kart-renderer.js';
import { drawHud, drawMenu, drawResults } from './hud-renderer.js';
import { InputActions } from './input-actions.js';
import { KartAudio } from './audio-synth.js';
import { stageShot } from './screenshot-staging.js';
import { seedFromQuery } from './seeded-rng.js';
import { angleDifference } from './track-geometry.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const input = new InputActions(canvas);
const audio = new KartAudio();
const seed = seedFromQuery(window.location.search);
const shotName = new URLSearchParams(window.location.search).get('shot');

const ui = {
  trackIndex: 0, paused: false, buttons: [],
  cup: createChampionshipCup(RACERS), cupEarned: null, cupAwardedFor: null,
};
let screen = 'menu'; // menu | race | results
let race = createRace(TRACKS[0], seed);
race.attract = true; // menu backdrop: the whole pack, player included, self-drives
let camera = { x: race.player.x, y: race.player.y, zoom: 1 };
let accumulator = 0;
let lastTimestamp = performance.now();
let announcedPhase = '';

if (shotName) {
  const staged = stageShot(shotName, seed);
  race = staged.race;
  screen = staged.screen;
  camera = staged.camera;
  ui.trackIndex = TRACKS.indexOf(race.track.definition);
  if (shotName === 'finish') {
    // Cup race 3 of 4 already in the books: show running championship
    // points beside the points this race just earned.
    ui.cup.raceNumber = 3;
    RACERS.forEach((racer, i) => {
      ui.cup.pointsByName[racer.name] = racer.isPlayer ? 27 : 8 + ((i * 7) % 19);
    });
    ui.cupEarned = awardCupPoints(ui.cup, race.standings);
    ui.cupAwardedFor = race;
  }
}

function resizeCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function viewSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function startRace(trackIndex) {
  ui.trackIndex = trackIndex;
  race = createRace(TRACKS[trackIndex], seed + Math.floor(Math.random() * 100000));
  screen = 'race';
  ui.paused = false;
  camera = { x: race.player.x, y: race.player.y, zoom: 1 };
  announcedPhase = '';
  audio.ensureStarted();
  statusLine.textContent = `${TRACKS[trackIndex].name}: countdown started. You start 12th of 12.`;
}

// Advance the championship: next circuit, points carried over. After the
// fourth race the cup resets so a fresh championship can begin.
function nextCupRace() {
  ui.cup.raceNumber = ui.cup.raceNumber >= TRACKS.length ? 1 : ui.cup.raceNumber + 1;
  if (ui.cup.raceNumber === 1) ui.cup = createChampionshipCup(RACERS);
  ui.cupEarned = null;
  startRace((ui.trackIndex + 1) % TRACKS.length);
}

function pointerSteer() {
  if (!input.pointer.down || screen !== 'race') return null;
  const view = viewSize();
  const worldX = camera.x + (input.pointer.x - view.width / 2) / camera.zoom;
  const worldY = camera.y + (input.pointer.y - view.height / 2) / camera.zoom;
  const wanted = Math.atan2(worldY - race.player.y, worldX - race.player.x);
  const error = angleDifference(wanted, race.player.angle);
  return Math.max(-1, Math.min(1, error * 2.2));
}

function handleUiCommands() {
  if (input.wasPressed('m')) {
    audio.ensureStarted();
    statusLine.textContent = audio.toggleMute() ? 'Sound muted.' : 'Sound on.';
  }
  if (screen === 'menu') {
    if (input.wasPressed('1')) ui.trackIndex = 0;
    if (input.wasPressed('2')) ui.trackIndex = 1;
    if (input.wasPressed('3')) ui.trackIndex = 2;
    if (input.wasPressed('4')) ui.trackIndex = 3;
    if (input.wasPressed('enter', ' ')) startRace(ui.trackIndex);
  } else if (screen === 'race') {
    if (input.wasPressed('p', 'escape')) ui.paused = !ui.paused;
    if (input.wasPressed('r')) startRace(ui.trackIndex);
  } else if (screen === 'results') {
    if (input.wasPressed('enter', 'r')) nextCupRace();
    if (input.wasPressed('escape')) screen = 'menu';
  }
  if (input.wasPressed('click') && input.clickPoint) {
    audio.ensureStarted();
    for (const button of ui.buttons) {
      const { x, y } = input.clickPoint;
      if (x < button.x || x > button.x + button.w || y < button.y || y > button.y + button.h) continue;
      if (button.id === 'start') startRace(ui.trackIndex);
      else if (button.id === 'next-track' || button.id === 'restart') nextCupRace();
      else if (button.id === 'menu') screen = 'menu';
      else if (button.id.startsWith('track-')) {
        const index = Number(button.id.slice(6));
        if (index === ui.trackIndex) startRace(index);
        else ui.trackIndex = index;
      }
    }
  }
}

function updateSimulation(dt) {
  if (screen === 'menu') {
    // Attract mode: the pack races itself behind the menu.
    stepRace(race, dt, { ...menuAutopilot(), useItem: false });
    const leader = race.standings[0];
    camera.x += (leader.x - camera.x) * Math.min(1, dt * 2.4);
    camera.y += (leader.y - camera.y) * Math.min(1, dt * 2.4);
    camera.zoom += (0.78 - camera.zoom) * Math.min(1, dt * 2);
    return;
  }
  if (ui.paused) return;
  const driving = input.drivingInput(pointerSteer());
  stepRace(race, dt, driving);
  for (const event of race.events) audio.playEvent(event);
  const player = race.player;
  audio.setEngine(Math.min(1, Math.abs(player.forwardSpeed) / 520), race.time < player.boostUntil);
  // Camera leads the kart a little so corners arrive with warning.
  const leadX = player.x + Math.cos(player.angle) * 90;
  const leadY = player.y + Math.sin(player.angle) * 90;
  camera.x += (leadX - camera.x) * Math.min(1, dt * 4.2);
  camera.y += (leadY - camera.y) * Math.min(1, dt * 4.2);
  const targetZoom = race.time < player.boostUntil ? 1.02 : 1.14;
  camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 2.2);
  if (race.phase === 'finished' && screen === 'race') {
    screen = 'results';
    audio.silenceEngine();
    if (ui.cupAwardedFor !== race) {
      ui.cupAwardedFor = race;
      ui.cupEarned = awardCupPoints(ui.cup, race.standings);
    }
    statusLine.textContent = `Race finished. You placed ${player.position} of 12.`;
  }
  if (race.phase !== announcedPhase) {
    announcedPhase = race.phase;
    if (race.phase === 'racing') statusLine.textContent = 'GO! Three laps. Finish first.';
  }
}

function menuAutopilot() {
  // Player kart is AI-driven in attract mode via race-state's finished path
  // only after a finish, so drive it with a simple centre-line chase here.
  const player = race.player;
  return { steer: 0, throttle: true, brake: false, drift: false, _attract: player.slot };
}

function render() {
  const view = viewSize();
  ui.buttons.length = 0;
  drawWorld(ctx, race, camera, view);
  drawKarts(ctx, race, camera, view);
  if (screen === 'menu') drawMenu(ctx, view, ui);
  else if (screen === 'results') drawResults(ctx, race, view, ui);
  else drawHud(ctx, race, view, ui);
}

function frame(timestamp) {
  const elapsed = Math.min(0.1, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  handleUiCommands();
  if (!shotName) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      updateSimulation(STEP);
      accumulator -= STEP;
    }
  }
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
