// Deterministic screenshot scenes (?shot=cover|menu|critical|over&seed=N).
// Each one stages the real world — same entities, same renderer, same HUD —
// at a composed moment, so the frame is what a short game really looks like
// and the same seed always gives the same frame.

import { DECK_Y, FIELD, KEEPER, WAVES } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, resetWave, showBanner } from './world.js';

function placeEmber(world, x, y, golden) {
  world.embers.push({
    x, y, vx: 0,
    vy: 170,
    radius: golden ? 11 : 8,
    golden: !!golden,
    sway: 0.6,
    swaySpeed: 1.2,
  });
}

function placeWraith(world, x, name, vx) {
  world.wraiths.push({
    x, y: DECK_Y - 78,
    vx: vx || -80,
    name,
    bob: 0.4,
  });
}

function placePowerup(world, x, y, kind) {
  world.powerups.push({ x, y, vy: 70, kind, radius: 15 });
}

// The cover: wave 3 mid-action. Keeper centre-pier under the beam, a golden
// ember falling at the dark right edge, two wraiths closing in, HUD complete,
// the wave banner up. One frame tells the whole game.
function stageCover(world) {
  world.screen = SCREEN_PLAY;
  world.score = 2480;
  world.best = 15200;
  world.lives = 3;
  world.wave = 3;
  world.modifier = WAVES[2].modifier;
  world.combo = 7;
  world.maxCombo = 9;
  world.waveCaught = 7;
  world.waveTime = 18;
  world.keeper.x = 640;
  world.keeper.facing = 1;
  world.beamAngle = -0.35;
  world.storm = 0.35;
  world.wind = 0.45;
  placeEmber(world, 420, 210, false);
  placeEmber(world, 560, 150, false);
  placeEmber(world, 700, 260, false);
  placeEmber(world, 1090, 170, true);
  placeEmber(world, 880, 90, false);
  placeEmber(world, 180, 300, true);
  placeEmber(world, 760, 420, false);
  placeEmber(world, 980, 380, false);
  placeEmber(world, 480, 470, false);
  placeWraith(world, 980, 'Cinder', -85);
  placeWraith(world, 300, 'Soot', 75);
  placePowerup(world, 760, 330, 'oil');
  showBanner(world, 'WAVE 3 — GALE RISES', 'GOLD RUSH — golden embers fall twice as often.', 999);
  return { screen: SCREEN_PLAY, best: 15200 };
}

// The menu: the title screen with the 8-wave pier map and the supplies row.
function stageMenu(world) {
  world.screen = SCREEN_TITLE;
  world.best = 15200;
  world.score = 0;
  world.keeper.x = 1080; // clear of the PRESS ENTER line
  world.beamAngle = -0.5;
  placeEmber(world, 480, 260, false);
  placeEmber(world, 900, 180, true);
  return { screen: SCREEN_TITLE, best: 15200 };
}

// The critical moment: one flame left, storm at full, an ember chain falling
// and a x5 combo — the reason for the next death is visible on screen.
function stageCritical(world) {
  world.screen = SCREEN_PLAY;
  world.score = 12480;
  world.best = 15200;
  world.lives = 1;
  world.wave = 5;
  world.modifier = WAVES[4].modifier;
  world.combo = 21;
  world.maxCombo = 21;
  world.waveCaught = 13;
  world.waveTime = 41;
  world.keeper.x = 560;
  world.keeper.facing = -1;
  world.beamAngle = 0.55;
  world.storm = 0.85;
  world.wind = 0.85;
  world.shieldLeft = 0;
  placeEmber(world, 520, 180, false);
  placeEmber(world, 545, 260, false);
  placeEmber(world, 575, 340, false);
  placeEmber(world, 610, 420, true);
  placeEmber(world, 1020, 140, true);
  placeEmber(world, 300, 120, false);
  placeEmber(world, 880, 300, false);
  placeEmber(world, 1080, 430, false);
  placeWraith(world, 700, 'Gale', -130);
  placeWraith(world, 380, 'Ash', 110);
  placeWraith(world, 960, 'Soot', -95);
  showBanner(world, 'COMBO x5 — 21 IN A ROW', 'One flame left. Hold the light.', 999);
  return { screen: SCREEN_PLAY, best: 15200 };
}

// Game over: the light goes out at wave 6 with a final score, a best, and
// the wave history table — the screen criterion 1 demands.
function stageOver(world) {
  world.screen = SCREEN_OVER;
  world.score = 12480;
  world.best = 15200;
  world.lives = 0;
  world.wave = 6;
  world.modifier = WAVES[5].modifier;
  world.combo = 0;
  world.maxCombo = 21;
  world.keeper.x = 200; // left, out of the history table's column
  world.beamAngle = 0.2;
  world.storm = 0.7;
  world.waveHistory = [
    { wave: 1, caught: 8, quota: 8, score: 1180 },
    { wave: 2, caught: 10, quota: 10, score: 3420 },
    { wave: 3, caught: 12, quota: 12, score: 6210 },
    { wave: 4, caught: 14, quota: 14, score: 9480 },
    { wave: 5, caught: 16, quota: 16, score: 12480 },
  ];
  placeEmber(world, 480, 200, false);
  placeWraith(world, 330, 'Gale', -60);
  return { screen: SCREEN_OVER, best: 15200 };
}

export function stageShot(name, world) {
  world.embers.length = 0;
  world.wraiths.length = 0;
  world.powerups.length = 0;
  world.particles.length = 0;
  world.floaters.length = 0;
  world.banner = null;
  if (name === 'menu') return stageMenu(world);
  if (name === 'critical') return stageCritical(world);
  if (name === 'over') return stageOver(world);
  return stageCover(world);
}
