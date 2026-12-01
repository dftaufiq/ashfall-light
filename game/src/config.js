// ASHFALL LIGHT — game tuning, all in one place.
// One rule in ten seconds: catch the falling embers, dodge the ash-wraiths.
// Every number here is a design decision the world and renderer share.

export const FIELD = { width: 1280, height: 720 };
export const DECK_Y = 628; // top of the wooden pier deck
export const STEP = 1 / 60;

export const KEEPER = {
  width: 58,
  height: 84,
  speed: 430, // px per second on the pier
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 1.1,
  startX: 640,
};

export const EMBER = {
  radius: 8,
  goldenRadius: 11,
  baseFall: 150,
  fallPerWave: 16,
  score: 10,
  goldenScore: 50,
  goldenChance: 0.14,
};

export const WRAITH = {
  width: 64,
  height: 78,
  baseSpeed: 70,
  speedPerWave: 14,
};

export const POWERUP = {
  radius: 15,
  fall: 70,
  slowmoSeconds: 5,
};

// A wave is won by catching its quota of embers before the storm clock runs out.
// From wave 2 on, every wave carries a named modifier — a real rule change,
// not just more of the same — so each wave plays differently and the menu can
// show the whole campaign at a glance.
export const WAVES = [
  { name: 'FIRST LIGHT', quota: 8, emberEvery: 1.15, wraiths: 1, wind: 0.10, storm: 0.10, seconds: 60, modifier: null },
  { name: 'RISING WIND', quota: 10, emberEvery: 1.00, wraiths: 1, wind: 0.30, storm: 0.22, seconds: 60, modifier: { name: 'CROSSWIND', hint: 'The wind bends the embers twice as hard.', sway: 2.0 } },
  { name: 'GALE RISES', quota: 12, emberEvery: 0.88, wraiths: 2, wind: 0.45, storm: 0.35, seconds: 60, modifier: { name: 'GOLD RUSH', hint: 'Golden embers fall twice as often.', goldenChance: 0.30 } },
  { name: 'ASH STORM', quota: 14, emberEvery: 0.78, wraiths: 2, wind: 0.60, storm: 0.55, seconds: 60, modifier: { name: 'TWIN HUNT', hint: 'Wraiths hunt 20% faster.', wraithSpeed: 1.2 } },
  { name: 'THE LONG NIGHT', quota: 16, emberEvery: 0.70, wraiths: 3, wind: 0.70, storm: 0.70, seconds: 60, modifier: { name: 'STORM SURGE', hint: 'The storm peaks — rain and gusts at full force.', storm: 0.9 } },
  { name: 'HOWLING DARK', quota: 18, emberEvery: 0.62, wraiths: 3, wind: 0.85, storm: 0.85, seconds: 60, modifier: { name: 'EMBER RAIN', hint: 'Embers fall a third faster — catch or drown.', emberRate: 1.35 } },
  { name: 'EMBERFALL', quota: 20, emberEvery: 0.55, wraiths: 4, wind: 1.00, storm: 1.00, seconds: 60, modifier: { name: 'DARK TIDE', hint: 'The light shrinks — the dark pays triple.', litRadius: 240 } },
  { name: 'LAST LIGHT', quota: 24, emberEvery: 0.48, wraiths: 4, wind: 1.10, storm: 1.00, seconds: 75, modifier: { name: 'LAST LIGHT', hint: 'Everything at once. Hold the flame.', goldenChance: 0.25, emberRate: 1.2 } },
];

export const WRAITH_NAMES = ['Cinder', 'Soot', 'Gale', 'Ash', 'Ember', 'Dusk', 'Hollow', 'Pale'];
export const POWERUP_KINDS = ['oil', 'bell', 'lantern'];

// Combo pays for risk: 5 in a row doubles, 10 triples, 20 pays five times.
export function comboMultiplier(combo) {
  if (combo >= 20) return 5;
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  return 1;
}

// An ember caught outside the lighthouse beam's lit circle pays triple.
export const NEAR_DARK_MULTIPLIER = 3;

export const COLORS = {
  skyTop: '#0b1428',
  skyBottom: '#04060d',
  moon: '#e8eef7',
  beam: 'rgba(255, 214, 120, 0.20)',
  beamCore: 'rgba(255, 226, 150, 0.34)',
  ember: '#ff9a2e',
  emberCore: '#ffd76a',
  golden: '#ffd94a',
  wraith: '#cfe0f2',
  wraithEye: '#1c2733',
  pierWood: '#5a3d26',
  pierWoodDark: '#3e2a18',
  keeperCloak: '#17384a',
  keeperTrim: '#f2b544',
  hudPanel: 'rgba(4, 10, 20, 0.62)',
  hudText: '#f4ead2',
  hudDim: '#9db2c8',
  danger: '#ff5a3c',
  good: '#7fe08a',
};
