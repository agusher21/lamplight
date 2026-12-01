// Tunables and the palette LAMPLIGHT draws with. Every colour the game uses lives here.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = {
  seaLine: 196,          // the ice sea ends here and the shore begins
  shoreLine: 262,        // frozen shingle, then snow
  campX: 640,
  campY: 470,
};

export const CLOCK = {
  daySeconds: 52,
  nightSeconds: 40,
  nights: 5,
  dawn: 6,               // the last seconds of a night already glow
};

export const PLAYER = {
  radius: 13,
  speed: 168,
  reach: 46,             // how far a gather or a build lands from the body
  strikeRange: 62,
  strikeArc: 1.5,
  strikeCooldown: 0.42,
};

export const STATS = {
  healthMax: 100,
  hungerMax: 100,
  warmthMax: 100,
  hungerDrainDay: 0.34,
  hungerDrainNight: 0.48,
  warmthDrainNight: 5.2,   // in the open, away from firelight
  warmthDrainWind: 7.6,    // while the blizzard blows
  warmthRefill: 16.0,      // inside the fire's circle
  warmthRefillDay: 3.0,
  starveDamage: 3.2,
  freezeDamage: 4.2,
  healByFire: 1.7,        // sitting in the firelight, fed, mends the body
};

export const FIRE = {
  fuelMax: 100,
  burnPerSecond: 1.15,
  radius: 168,
  rainRadius: 96,
  refuel: 26,
};

export const WOLF = {
  speed: 96,
  chargeSpeed: 186,
  biteDamage: 12,
  biteCooldown: 1.15,
  health: 1,
  fleeRadius: 1.0,
};

export const RECIPES = [
  { key: '1', id: 'campfire', name: 'Campfire', cost: { wood: 4, stone: 2 }, hint: 'warmth, light' },
  { key: '2', id: 'wall', name: 'Palisade', cost: { wood: 3 }, hint: 'blocks wolves' },
  { key: '3', id: 'spear', name: 'Spear', cost: { wood: 2, stone: 1 }, hint: 'one hit, one wolf' },
  { key: '4', id: 'meal', name: 'Eat berries', cost: { berry: 1 }, hint: '+22 hunger' },
];

export const PALETTE = {
  daySky: ['#bcd7e8', '#e8f2fa', '#f6fbff'],
  duskSky: ['#3b4a72', '#8d6a86', '#e2a08a'],
  nightSky: ['#070d1a', '#0e1c32', '#1d3552'],
  dawnSky: ['#2a3c5e', '#7d7fa8', '#e6c3a8'],
  sun: '#fff4d6',
  moon: '#e9f1ff',
  seaDay: '#37667a',
  seaNight: '#0c1c2c',
  ice: '#cfe3ee',
  snow: '#eef4fa',
  snowShade: '#c3d4e4',
  snowDeep: '#a9bfd3',
  pine: '#1c3b41',
  pineSnow: '#dfeaf3',
  pineDark: '#102a30',
  rock: '#5b6672',
  rockLight: '#8b98a6',
  berry: '#b3425a',
  wood: '#6b4a33',
  fireCore: '#fff2c4',
  fireMid: '#ffb44d',
  fireEdge: '#e2622c',
  aurora: '#5ff0c8',
  aurora2: '#8f7dff',
  wolf: '#171b22',
  wolfEye: '#ffb347',
  hudInk: '#f2f7fb',
  hudDim: '#9fb3c4',
  hudPanel: 'rgba(9,18,28,0.78)',
  danger: '#ff5f5f',
  gold: '#ffd98a',
};

// The camp, the treeline and where wolves come from.
export const SPAWN = {
  trees: [
    [86, 352, 1.15], [172, 300, 0.9], [264, 372, 1.05], [1042, 330, 1.1],
    [1136, 392, 0.95], [1206, 316, 1.2], [58, 470, 1.0], [1226, 470, 1.05],
    [318, 648, 0.95], [988, 660, 1.0], [196, 596, 0.8], [1104, 590, 0.85],
  ],
  rocks: [[368, 300, 0.95], [906, 292, 1.0], [252, 470, 0.8], [1016, 500, 0.9], [612, 668, 0.85]],
  bushes: [[470, 560, 1.0], [812, 548, 1.0], [392, 402, 0.9], [884, 412, 0.9], [700, 640, 0.95]],
};
