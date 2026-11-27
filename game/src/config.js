// Gobble Dash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. The turkey runs right at a
// fixed x while the farm scrolls left under it; distance is measured in metres
// (50 px = 1 m) and the run is won at 2000 m.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels per metre of distance. */
export const PX_PER_M = 50;

/** Distance that wins the run (escape). */
export const WIN_DISTANCE = 2000;

export const TURKEY = {
  x: 230,
  width: 62,
  height: 58,
  slideHeight: 30,
  gravity: 2400,
  jumpVelocity: -1080,
  slideTime: 0.45,
  invulnerable: 1.6,
};

/** The farmer's gap: 100 = far behind and safe, 0 = caught. */
export const GAP = { start: 55, hitLoss: 16, cornGain: 2, wingGain: 8, max: 100 };

export const SPEED = { start: 360, per100m: 14, max: 680, wingBoost: 1.35, wingTime: 2.5, hitSlow: 0.55, hitSlowTime: 0.5 };

export const LIVES = 3;

/** Obstacle kinds. Fence, oven, pumpkin and scarecrow are jumped; the hanging knife is slid under. */
export const OBSTACLE = {
  fence: { width: 46, height: 74, kind: 'fence' },
  oven: { width: 96, height: 88, kind: 'oven' },
  knife: { width: 34, height: 130, kind: 'knife' },  pumpkin: { width: 56, height: 56, kind: 'pumpkin' },
  scarecrow: { width: 60, height: 132, kind: 'scarecrow' },
  spawnInterval: 0.95,
  intervalScale: 0.9,
  minInterval: 0.5,
  dodgePoints: 2,
};

export const PICKUP = {
  corn: { size: 26, points: 10, kind: 'corn' },
  wing: { width: 38, height: 26, points: 15, kind: 'wing' },
  hay: { width: 42, height: 32, kind: 'hay' },
  interval: 2.2,
  intervalJitter: 1.2,
};

/** A zone every 500 m: name, sky, far hills, ground, and the tint of the light. */
export const ZONES = [
  { from: 0, name: 'Barnyard', sky: '#f7b267', skyTop: '#e07856', hills: '#b5654a', ground: '#8a5a33', grass: '#c98f4e', light: '#ffe3b3' },
  { from: 500, name: 'Cornfield', sky: '#f2c14e', skyTop: '#d99441', hills: '#a8763e', ground: '#7d5a2e', grass: '#e0a83c', light: '#ffedb8' },
  { from: 1000, name: 'Forest', sky: '#9db98a', skyTop: '#5d7d5a', hills: '#47603f', ground: '#3d4a2f', grass: '#7ba05b', light: '#d8ecc9' },
  { from: 1500, name: 'River', sky: '#8fb8d8', skyTop: '#4a7ba6', hills: '#3a5a78', ground: '#33475c', grass: '#6b9bb8', light: '#d3e8f5' },
];

export const PALETTE = {
  panel: 'rgba(20, 16, 12, 0.72)',
  text: '#fff6e6',
  muted: '#d8c9a8',
  accent: '#ffb703',
  danger: '#e5534b',
  farmer: '#5b3a29',
  farmerHat: '#7a4a26',
  turkeyBody: '#8a5230',
  turkeyBelly: '#c98d5f',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#7a3b1e'],
  head: '#e8e0d0',
  beak: '#f2a33c',
  wattle: '#e5534b',
  corn: '#f2c94c',
  cornHusk: '#7ba05b',
  wing: '#fff6e6',
  hay: '#e0b64f',
  oven: '#3a3f4a',
  ovenFire: '#ff7b24',
  knife: '#d7dde6',
  knifeHandle: '#5b3a29',
  pumpkin: '#e07830',
  fence: '#6b4a2f',
  heart: '#e5534b',
  heartEmpty: '#5a4632',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
