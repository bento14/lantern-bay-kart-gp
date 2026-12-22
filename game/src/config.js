// Lantern Bay Kart GP — shared constants: race shape, the eight racers with
// their colours, and the two original circuits (spline control points,
// palettes, shortcut paths). Everything visual or numeric that more than one
// module needs lives here so the other files stay about behaviour.

export const STEP = 1 / 60; // fixed simulation timestep (seconds)
export const TOTAL_LAPS = 3;
export const RACER_COUNT = 8;
export const KART_RADIUS = 19;
export const TRACK_HALF_WIDTH = 106;

export const PHYSICS = {
  engineAccel: 340, // px/s^2 along the nose
  brakeAccel: 520,
  reverseTopSpeed: 130,
  baseTopSpeed: 392, // px/s before coins and boost
  coinTopSpeedEach: 4.5, // each coin held (max 10) lifts top speed
  boostTopSpeed: 560,
  boostAccel: 620,
  gripNormal: 9.5, // lateral velocity kill rate, 1/s
  gripDrift: 2.1, // drifting keeps sideways slide, that is the point
  steerRate: 2.55, // rad/s at full lock, scaled by speed
  steerRateDrift: 3.3,
  drag: 0.55, // quadratic-ish rolling drag coefficient
  offTrackTopSpeed: 205, // sand / grass / dirt without boost
  spinSeconds: 1.15, // one hit, exactly one spin
  spinGraceSeconds: 1.6, // cannot be spun again right after
};

export const ITEM_IDS = ['pepper', 'shield', 'ink', 'seeker', 'magnet'];

export const ITEM_INFO = {
  pepper: { name: 'TURBO PEPPER', short: 'PEPPER', colour: '#ff5340', hint: 'instant boost' },
  shield: { name: 'BUBBLE SHIELD', short: 'SHIELD', colour: '#4fd8ff', hint: 'blocks one hit' },
  ink: { name: 'INK SLICK', short: 'INK', colour: '#b78bff', hint: 'drops a spin slick' },
  seeker: { name: 'SEEKER SPARK', short: 'SEEKER', colour: '#ffd23e', hint: 'hunts the kart ahead' },
  magnet: { name: 'MAGNET BELL', short: 'MAGNET', colour: '#7dff8a', hint: 'pulls coins, adds speed' },
};

// The player is YOU, starting last on the grid: the comeback is the game.
export const RACERS = [
  { name: 'PIP', species: 'cat', colour: '#ffcf3f', accent: '#8a5a00', skill: 0.95 },
  { name: 'MOSS', species: 'frog', colour: '#58d977', accent: '#14532d', skill: 0.94 },
  { name: 'VEX', species: 'bat', colour: '#b78bff', accent: '#3b1d6e', skill: 0.958 },
  { name: 'RUE', species: 'fox', colour: '#ff7ab6', accent: '#6e1039', skill: 0.93 },
  { name: 'ORIN', species: 'owl', colour: '#4fd8ff', accent: '#0b4a63', skill: 0.945 },
  { name: 'TALO', species: 'bear', colour: '#ff8a3d', accent: '#6e2f00', skill: 0.92 },
  { name: 'WREN', species: 'hare', colour: '#e8f4ff', accent: '#33506e', skill: 0.935 },
  { name: 'YOU', species: 'cat', colour: '#ff4040', accent: '#ffffff', skill: 1, isPlayer: true },
];

// Two circuits. Points are spline control points in world pixels; the
// shortcut is an explicit dirt polyline cutting one hairpin on each track.
export const TRACKS = [
  {
    id: 'lantern-bay',
    name: 'LANTERN BAY',
    subtitle: 'Night harbour · market hairpin',
    points: [
      [0, -980], [620, -900], [1050, -560], [980, -80], [1240, 380],
      [900, 760], [380, 620], [120, 980], [-420, 1080], [-860, 760],
      [-700, 260], [-1080, -120], [-920, -640], [-460, -860],
    ],
    shortcut: [[1240, 380], [1010, 520], [760, 600], [560, 610], [380, 620]],
    shortcutSign: [1150, 330],
    palette: {
      ground: '#123a3a', groundAlt: '#164242', water: '#0a2e4a',
      road: '#3d4457', roadEdge: '#f4f7ff', curbA: '#ff5340', curbB: '#f4f7ff',
      centre: '#ffd23e', dirt: '#8a6a42', decor: '#ffb84d', decorAlt: '#ff7ab6',
      sky: '#081c2c',
    },
    decorKind: 'lantern',
  },
  {
    id: 'cinder-steps',
    name: 'CINDER STEPS',
    subtitle: 'Volcano terraces · caldera shortcut',
    points: [
      [0, -1020], [700, -820], [820, -260], [420, 60], [760, 420],
      [1080, 820], [520, 1060], [-60, 820], [-520, 1080], [-1020, 720],
      [-760, 180], [-1120, -300], [-720, -780], [-320, -700],
    ],
    shortcut: [[760, 420], [700, 700], [620, 920], [520, 1060]],
    shortcutSign: [852, 548],
    palette: {
      ground: '#33241d', groundAlt: '#3d2b21', water: '#571f10',
      road: '#4a4038', roadEdge: '#ffe9c9', curbA: '#ff8a3d', curbB: '#2b1c12',
      centre: '#ffb84d', dirt: '#6e5136', decor: '#ff6a2a', decorAlt: '#ffd23e',
      sky: '#1c0f0a',
    },
    decorKind: 'ember',
  },
];

export const CONTROLS_TEXT = [
  'W / ↑  accelerate      S / ↓  brake & reverse',
  'A D / ← →  steer       SHIFT or SPACE  drift (release = mini-turbo)',
  'E or right-click  use item      mouse hold  steer toward pointer',
  'P pause · M mute · R restart · ENTER start',
];
