// The world: keeper, embers, wraiths, power-ups, waves and scoring.
// Pure state + step function; nothing here touches the canvas, so the same
// code drives both live play and the deterministic screenshot scenes.

import { DECK_Y, EMBER, FIELD, KEEPER, NEAR_DARK_MULTIPLIER, POWERUP, WRAITH, WRAITH_NAMES, WAVES, comboMultiplier } from './config.js';
import { chance, makeRandom, pick, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

export const EVENT_OVER = 1;
export const EVENT_WAVE_CLEAR = 2;

const LAMP_X = 96; // lighthouse lamp: the centre of the lit circle
const LAMP_Y = 148;
const LIT_RADIUS = 330; // embers caught outside this circle pay triple

export function createWorld(seed) {
  const world = {
    seed,
    random: makeRandom(seed),
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    lives: 3,
    wave: 1,
    waveCaught: 0,
    waveTime: 0,
    waveSeconds: WAVES[0].seconds,
    combo: 0,
    maxCombo: 0,
    keeper: { x: KEEPER.startX, vx: 0, facing: 1, dashLeft: 0, dashCooldown: 0 },
    embers: [],
    wraiths: [],
    powerups: [],
    particles: [],
    floaters: [],
    wind: 0,
    storm: 0,
    modifier: null,
    litRadius: 330,
    time: 0,
    beamAngle: -0.5,
    shake: 0,
    invuln: 0,
    slowmoLeft: 0,
    shieldLeft: 0,
    banner: null, // { text, sub, until }
    waveHistory: [], // { wave, caught, quota, score } per finished wave
    emberTimer: 0,
    powerupTimer: 14,
    rain: [],
  };
  for (let i = 0; i < 90; i += 1) {
    world.rain.push({ x: world.random() * FIELD.width, y: world.random() * FIELD.height, speed: 420 + world.random() * 260 });
  }
  resetWave(world);
  return world;
}

export function resetWave(world) {
  const def = WAVES[Math.min(world.wave, WAVES.length) - 1];
  world.waveCaught = 0;
  world.waveTime = 0;
  world.waveSeconds = def.seconds;
  world.emberTimer = 0.4;
  world.wind = 0;
  world.modifier = def.modifier || null;
  world.litRadius = (def.modifier && def.modifier.litRadius) || 330;
  world.storm = (def.modifier && def.modifier.storm) || def.storm;
  world.embers.length = 0;
  world.wraiths.length = 0;
  world.powerups.length = 0;
  for (let i = 0; i < def.wraiths; i += 1) spawnWraith(world, true);
  const sub = world.modifier ? `${world.modifier.name} — ${world.modifier.hint}` : waveHint(world.wave);
  showBanner(world, `WAVE ${world.wave} — ${def.name}`, sub, 2.4);
}

function waveHint(wave) {
  if (wave === 1) return 'Catch the embers. Dodge the wraiths.';
  if (wave === 2) return 'The wind bends the embers now.';
  if (wave === 3) return 'Golden embers hide in the dark — worth 50.';
  if (wave === 4) return 'Wraiths hunt in pairs. The bell banishes them.';
  return 'Hold the light. The storm only grows.';
}

export function showBanner(world, text, sub, seconds) {
  world.banner = { text, sub: sub || '', until: world.time + seconds };
}

function spawnEmber(world) {
  const def = WAVES[Math.min(world.wave, WAVES.length) - 1];
  const mod = world.modifier || {};
  const golden = chance(world.random, mod.goldenChance ?? EMBER.goldenChance);
  // Golden embers fall near the dark edges, where the risk (and the pay) is.
  const x = golden
    ? (world.random() < 0.5 ? range(world.random, 40, 260) : range(world.random, FIELD.width - 260, FIELD.width - 40))
    : range(world.random, 60, FIELD.width - 60);
  world.embers.push({
    x,
    y: -20,
    vx: 0,
    vy: EMBER.baseFall + EMBER.fallPerWave * (world.wave - 1) + range(world.random, -20, 40),
    radius: golden ? EMBER.goldenRadius : EMBER.radius,
    golden,
    sway: range(world.random, 0, Math.PI * 2),
    swaySpeed: range(world.random, 0.8, 1.8) * (mod.sway ?? 1),
  });
}

function spawnWraith(world, anywhere) {
  const def = WAVES[Math.min(world.wave, WAVES.length) - 1];
  const mod = world.modifier || {};
  const fromLeft = world.random() < 0.5;
  const speed = (WRAITH.baseSpeed + WRAITH.speedPerWave * (world.wave - 1) + range(world.random, -10, 25)) * (mod.wraithSpeed ?? 1);
  world.wraiths.push({
    x: anywhere ? range(world.random, 120, FIELD.width - 120) : (fromLeft ? -70 : FIELD.width + 70),
    y: DECK_Y - WRAITH.height + range(world.random, -6, 14),
    vx: fromLeft ? speed : -speed,
    name: pick(world.random, WRAITH_NAMES),
    bob: range(world.random, 0, Math.PI * 2),
  });
}

function spawnPowerup(world) {
  const kind = pick(world.random, ['oil', 'bell', 'lantern']);
  world.powerups.push({
    x: range(world.random, 120, FIELD.width - 120),
    y: -20,
    vy: POWERUP.fall,
    kind,
    radius: POWERUP.radius,
  });
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = 60 + world.random() * 180;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.5 + world.random() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + world.random() * 3,
    });
  }
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

function isNearDark(world, x, y) {
  const dx = x - LAMP_X;
  const dy = y - LAMP_Y;
  return Math.sqrt(dx * dx + dy * dy) > (world.litRadius || LIT_RADIUS);
}

// One fixed step of the simulation. Returns event flags (EVENT_OVER, ...).
export function stepWorld(world, dt, input, audio) {
  if (world.screen !== SCREEN_PLAY) return 0;
  world.time += dt;
  const slow = world.slowmoLeft > 0 ? 0.45 : 1;
  const sdt = dt * slow;
  const def = WAVES[Math.min(world.wave, WAVES.length) - 1];

  // --- keeper movement (mouse steers, keys move; dash is a burst) ---
  const keeper = world.keeper;
  if (input.mouseActive && input.mouseX !== null) {
    const target = Math.max(30, Math.min(FIELD.width - 30, input.mouseX));
    keeper.x += (target - keeper.x) * Math.min(1, dt * 14);
    keeper.facing = target > keeper.x ? 1 : -1;
  }
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  if (move !== 0) {
    keeper.facing = move;
    keeper.x += move * KEEPER.speed * dt;
  }
  keeper.x = Math.max(26, Math.min(FIELD.width - 26, keeper.x));
  if (input.dash && keeper.dashCooldown <= 0) {
    keeper.dashLeft = KEEPER.dashTime;
    keeper.dashCooldown = KEEPER.dashCooldown;
    keeper.x += keeper.facing * KEEPER.dashSpeed * KEEPER.dashTime;
    keeper.x = Math.max(26, Math.min(FIELD.width - 26, keeper.x));
    if (audio) audio.dash();
  }
  if (keeper.dashCooldown > 0) keeper.dashCooldown -= dt;
  if (world.invuln > 0) world.invuln -= dt;
  if (world.slowmoLeft > 0) world.slowmoLeft -= dt;
  if (world.shieldLeft > 0) world.shieldLeft -= dt;
  if (world.shake > 0) world.shake -= dt;

  // --- wind gusts bend the embers ---
  world.wind += (Math.sin(world.time * 0.7) * def.wind - world.wind) * Math.min(1, dt * 0.8);
  world.beamAngle = -0.55 + Math.sin(world.time * 0.45) * 0.85;

  // --- spawning ---
  world.waveTime += dt;
  world.emberTimer -= sdt;
  if (world.emberTimer <= 0) {
    spawnEmber(world);
    const rate = (world.modifier && world.modifier.emberRate) || 1;
    world.emberTimer = (def.emberEvery / rate) * (0.8 + world.random() * 0.4);
  }
  world.powerupTimer -= dt;
  if (world.powerupTimer <= 0) {
    spawnPowerup(world);
    world.powerupTimer = 16 + world.random() * 8;
  }
  if (world.wraiths.length < def.wraiths && world.random() < dt * 0.25) spawnWraith(world, false);

  // --- embers fall, sway with the wind, and are caught or lost ---
  const catchY = DECK_Y - 8;
  const keeperTop = DECK_Y - KEEPER.height;
  for (let i = world.embers.length - 1; i >= 0; i -= 1) {
    const e = world.embers[i];
    e.sway += sdt * e.swaySpeed;
    e.vx = Math.sin(e.sway) * 26 + world.wind * 90;
    e.x += e.vx * sdt;
    e.y += e.vy * sdt;
    if (e.x < 10) e.x = 10;
    if (e.x > FIELD.width - 10) e.x = FIELD.width - 10;
    const caught = e.y + e.radius >= keeperTop && e.y < DECK_Y + 6
      && Math.abs(e.x - keeper.x) < KEEPER.width / 2 + e.radius;
    if (caught) {
      const mult = comboMultiplier(world.combo) * (isNearDark(world, e.x, e.y) ? NEAR_DARK_MULTIPLIER : 1);
      const points = (e.golden ? EMBER.goldenScore : EMBER.score) * mult;
      world.score += points;
      world.combo += 1;
      world.maxCombo = Math.max(world.maxCombo, world.combo);
      world.waveCaught += 1;
      burst(world, e.x, e.y, e.golden ? '#ffd94a' : '#ff9a2e', e.golden ? 16 : 9);
      const label = isNearDark(world, e.x, e.y) ? `+${points} NEAR-DARK x${mult}` : `+${points}`;
      addFloater(world, e.x, e.y - 18, label, e.golden ? '#ffd94a' : '#ffe9b0');
      if (audio) audio.catchEmber(world.combo, e.golden);
      world.embers.splice(i, 1);
      continue;
    }
    if (e.y > DECK_Y + 4) {
      // An ember that hits the pier breaks the combo: the flame flickers.
      if (world.combo >= 5) addFloater(world, e.x, DECK_Y - 24, 'COMBO LOST', '#9db2c8');
      world.combo = 0;
      burst(world, e.x, DECK_Y, '#5a6a7a', 5);
      world.embers.splice(i, 1);
    }
  }

  // --- wraiths drift across the pier; a touch costs one flame ---
  for (let i = world.wraiths.length - 1; i >= 0; i -= 1) {
    const w = world.wraiths[i];
    w.bob += sdt * 2;
    w.x += w.vx * sdt;
    w.y = DECK_Y - WRAITH.height + Math.sin(w.bob) * 6;
    if (w.x < -90 || w.x > FIELD.width + 90) {
      world.wraiths.splice(i, 1);
      continue;
    }
    const overlap = Math.abs(w.x - keeper.x) < (WRAITH.width + KEEPER.width) / 2 - 14
      && w.y + WRAITH.height > keeperTop + 10;
    if (overlap && world.invuln <= 0) {
      if (world.shieldLeft > 0) {
        world.shieldLeft = 0;
        burst(world, keeper.x, keeperTop + 20, '#7fd4ff', 18);
        addFloater(world, keeper.x, keeperTop - 10, 'SHIELD HELD', '#7fd4ff');
        world.invuln = 1.2;
        world.wraiths.splice(i, 1);
        continue;
      }
      world.lives -= 1;
      world.combo = 0;
      world.shake = 0.45;
      world.invuln = 1.6;
      burst(world, keeper.x, keeperTop + 30, '#cfe0f2', 22);
      addFloater(world, keeper.x, keeperTop - 10, `${w.name.toUpperCase()} TOOK A FLAME`, '#ff8a70');
      if (audio) audio.wraithHit();
      world.wraiths.splice(i, 1);
      if (world.lives <= 0) {
        endGame(world, audio);
        return EVENT_OVER;
      }
    }
  }

  // --- power-ups fall and are caught ---
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const p = world.powerups[i];
    p.y += p.vy * sdt;
    const caught = p.y + p.radius >= keeperTop && p.y < DECK_Y + 6
      && Math.abs(p.x - keeper.x) < KEEPER.width / 2 + p.radius;
    if (caught) {
      applyPowerup(world, p, audio);
      world.powerups.splice(i, 1);
      continue;
    }
    if (p.y > DECK_Y + 10) world.powerups.splice(i, 1);
  }

  // --- particles and floaters ---
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.x += pt.vx * sdt;
    pt.y += pt.vy * sdt;
    pt.vy += 260 * sdt;
    pt.life -= sdt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.y -= 34 * sdt;
    f.life -= sdt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }

  // --- rain drifts with the wind ---
  for (const drop of world.rain) {
    drop.y += drop.speed * sdt * (0.6 + world.storm * 0.8);
    drop.x += world.wind * 60 * sdt;
    if (drop.y > FIELD.height) {
      drop.y = -10;
      drop.x = world.random() * FIELD.width;
    }
    if (drop.x < -10) drop.x = FIELD.width;
    if (drop.x > FIELD.width + 10) drop.x = -10;
  }

  // --- wave clear: quota met, or the storm clock runs out ---
  const quotaMet = world.waveCaught >= def.quota;
  const timeUp = world.waveTime >= world.waveSeconds;
  if (quotaMet || timeUp) {
    const bonus = quotaMet ? 100 * world.wave : 0;
    world.score += bonus;
    world.waveHistory.push({ wave: world.wave, caught: world.waveCaught, quota: def.quota, score: world.score });
    if (audio && quotaMet) audio.waveClear(world.wave);
    if (world.wave >= WAVES.length) {
      // The last wave is cleared: the light holds, the run ends in triumph.
      world.best = Math.max(world.best, world.score);
      endGame(world, audio, true);
      return EVENT_OVER;
    }
    world.wave += 1;
    resetWave(world);
    if (bonus > 0) addFloater(world, FIELD.width / 2, 300, `WAVE BONUS +${bonus}`, '#7fe08a');
    return EVENT_WAVE_CLEAR;
  }
  return 0;
}

function applyPowerup(world, p, audio) {
  if (p.kind === 'oil') {
    world.slowmoLeft = POWERUP.slowmoSeconds;
    showBanner(world, 'OIL FLASK — TIME SLOWS', '5 seconds of slow motion', 1.8);
  } else if (p.kind === 'bell') {
    for (const w of world.wraiths) burst(world, w.x, w.y + 30, '#ffe9a0', 10);
    world.wraiths.length = 0;
    showBanner(world, 'THE BELL RINGS — WRAITHS BANISHED', '', 1.8);
  } else {
    world.shieldLeft = 9999; // lasts until it takes one hit
    showBanner(world, 'STORM LANTERN — SHIELD UP', 'One wraith hit is blocked', 1.8);
  }
  burst(world, p.x, p.y, '#ffe9a0', 12);
  if (audio) audio.powerup();
}

function endGame(world, audio, victory) {
  world.screen = SCREEN_OVER;
  world.best = Math.max(world.best, world.score);
  if (audio) audio.gameOver();
  showBanner(world, victory ? 'THE LIGHT HOLDS' : 'THE LIGHT GOES OUT', '', 999);
}

export function startGame(world, audio) {
  world.score = 0;
  world.lives = 3;
  world.wave = 1;
  world.combo = 0;
  world.maxCombo = 0;
  world.waveHistory.length = 0;
  world.keeper.x = KEEPER.startX;
  world.keeper.dashCooldown = 0;
  world.invuln = 0;
  world.slowmoLeft = 0;
  world.shieldLeft = 0;
  world.powerupTimer = 14;
  world.screen = SCREEN_PLAY;
  resetWave(world);
  if (audio) audio.unlock();
}
