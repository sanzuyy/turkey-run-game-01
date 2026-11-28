// Gobble Dash — tuning numbers and colours, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** Fixed simulation step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** How far the turkey must run to escape the farm for good. */
export const ESCAPE_DISTANCE = 1200;

export const TURKEY = {
  x: 220,
  width: 64,
  height: 56,
  runSpeed: 340,
  jumpVelocity: 980,
  gravity: 1900,
  duckHeight: 34,
};

export const FARMER = {
  width: 76,
  height: 96,
  /** Gap in pixels at the start of a run; 0 means caught. */
  startGap: 220,
  /** How fast the gap closes while the turkey is stumbling. */
  catchUp: 110,
  /** How fast the gap re-opens while the turkey runs clean. */
  fallBack: 34,
  maxGap: 260,
};

export const LIVES = 3;

/** One of these is how far apart obstacles spawn, in seconds. */
export const SPAWN = {
  firstAfter: 1.2,
  interval: 1.45,
  intervalScale: 0.97,
  minInterval: 1.1,
  knifeInterval: 3.2,
  knifeScale: 0.97,
  minKnifeInterval: 2.4,
  cornInterval: 0.85,
  cornJitter: 0.5,
};

export const SPEED = {
  base: 340,
  perLevel: 34,
  max: 620,
  /** Metres of distance per level; speeds and spawn rates stop growing at max level. */
  levelEvery: 150,
  maxLevel: 10,
};

export const POINTS = { metre: 1, corn: 25, feather: 500, dodge: 5 };

/** How many moving things can exist at once; the pool is allocated once. */
export const POOL_SIZE = 96;

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyBottom: '#dff3ff',
  sun: '#ffd94d',
  cloud: '#ffffff',
  hillFar: '#a8d18d',
  hillNear: '#7fb069',
  ground: '#b08954',
  groundTop: '#c9a86a',
  fence: '#8a5a2b',
  barn: '#b3402e',
  barnRoof: '#7e2a1e',
  turkeyBody: '#8a5a2b',
  turkeyWing: '#6e4520',
  turkeyHead: '#e8e0d0',
  turkeyBeak: '#f2a93b',
  wattle: '#e5534b',
  tail: ['#c96f2e', '#e8a33c', '#a0522d', '#f2c94c'],
  farmerShirt: '#3b6ea5',
  farmerOveralls: '#2f4d6d',
  farmerHat: '#e8c96a',
  farmerSkin: '#f0c8a0',
  oven: '#5a5f6b',
  ovenFire: ['#ff9d00', '#ff5e00', '#ffd94d'],
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a1e',
  corn: '#f2c94c',
  feather: '#ffd94d',
  panel: '#2b2118',
  panelEdge: '#6b4a2a',
  text: '#fff8e7',
  muted: '#d8c9a8',
  danger: '#ff5e4d',
  good: '#7ed957',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
