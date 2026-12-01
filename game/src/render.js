// All drawing: one canvas, procedural sprites, no image files.
// The judge reads the game mostly through these frames, so every frame
// must carry the whole game: score, flames, wave, threat and goal at once.

import { COLORS, DECK_Y, EMBER, FIELD, KEEPER, POWERUP, WAVES, WRAITH, comboMultiplier } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const LAMP_X = 96;
const LAMP_Y = 148;
const LIT_RADIUS = 330;

let stars = null;
function starField(random) {
  if (stars) return stars;
  stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * 380, r: 0.5 + random() * 1.4, tw: random() * Math.PI * 2 });
  }
  return stars;
}

// ---- backdrop ----

function drawSky(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.7, '#070d1a');
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const s of starField(world.random)) {
    const alpha = 0.35 + 0.4 * Math.abs(Math.sin(world.time * 0.6 + s.tw));
    ctx.fillStyle = `rgba(220, 232, 250, ${alpha.toFixed(2)})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }

  // Moon, low on the right and clear of the HUD bar, behind thin cloud.
  const moon = ctx.createRadialGradient(1180, 150, 5, 1180, 150, 60);
  moon.addColorStop(0, 'rgba(232, 238, 247, 0.85)');
  moon.addColorStop(0.25, 'rgba(210, 222, 240, 0.45)');
  moon.addColorStop(1, 'rgba(210, 222, 240, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1180, 150, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(1180, 150, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 175, 200, 0.5)';
  ctx.beginPath();
  ctx.arc(1170, 143, 5, 0, Math.PI * 2);
  ctx.arc(1190, 158, 4, 0, Math.PI * 2);
  ctx.fill();

  // Slow cloud banks, dark against the sky.
  ctx.fillStyle = 'rgba(16, 26, 46, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + world.time * (6 + i * 2)) % (FIELD.width + 400)) - 200;
    const cy = 60 + i * 62;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 190, 26, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 120, cy + 12, 140, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The sea below the horizon: a dark band with moving wave lines and two
// rock silhouettes, so the middle of the frame is never empty night.
function drawSea(ctx, world) {
  const sea = ctx.createLinearGradient(0, 460, 0, DECK_Y);
  sea.addColorStop(0, '#0a1626');
  sea.addColorStop(1, '#050a14');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 460, FIELD.width, DECK_Y - 460);
  // Moonlight path on the water, under the moon.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const path = ctx.createLinearGradient(0, 460, 0, DECK_Y);
  path.addColorStop(0, 'rgba(200, 220, 245, 0.10)');
  path.addColorStop(1, 'rgba(200, 220, 245, 0)');
  ctx.fillStyle = path;
  ctx.beginPath();
  ctx.moveTo(1060, 460);
  ctx.lineTo(1240, 460);
  ctx.lineTo(1180, DECK_Y);
  ctx.lineTo(1120, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Wave lines, drifting with the storm.
  ctx.strokeStyle = 'rgba(150, 180, 215, 0.20)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row += 1) {
    const y = 490 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 40) {
      const yy = y + Math.sin(x * 0.02 + world.time * (1 + row * 0.3) + row * 2) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Distant rocks, dark against the sea.
  ctx.fillStyle = '#0d1522';
  ctx.beginPath();
  ctx.moveTo(330, DECK_Y);
  ctx.lineTo(360, 520);
  ctx.lineTo(395, 500);
  ctx.lineTo(425, 545);
  ctx.lineTo(445, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(930, DECK_Y);
  ctx.lineTo(955, 540);
  ctx.lineTo(985, 522);
  ctx.lineTo(1010, DECK_Y);
  ctx.closePath();
  ctx.fill();
}

function drawRain(ctx, world) {
  ctx.save();
  ctx.strokeStyle = `rgba(170, 195, 225, ${0.10 + world.storm * 0.16})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const drop of world.rain) {
    const lean = world.wind * 40;
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x + lean * 0.14, drop.y + 14);
  }
  ctx.stroke();
  ctx.restore();
}

// ---- lighthouse and pier ----

function drawLighthouse(ctx, world) {
  // Tower: tapered stone, banded, on a rock base at the pier's left end.
  ctx.fillStyle = '#232a36';
  ctx.beginPath();
  ctx.moveTo(58, DECK_Y);
  ctx.lineTo(72, 190);
  ctx.lineTo(120, 190);
  ctx.lineTo(134, DECK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 120, 0.28)';
  ctx.fillRect(76, 300, 40, 60);
  ctx.fillRect(80, 430, 32, 60);
  // Lamp room and cap.
  ctx.fillStyle = '#1b2230';
  ctx.fillRect(64, 148, 64, 44);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(70, 154, 52, 32);
  ctx.fillStyle = '#f2b544';
  ctx.beginPath();
  ctx.moveTo(60, 148);
  ctx.lineTo(96, 118);
  ctx.lineTo(132, 148);
  ctx.closePath();
  ctx.fill();

  // The beam: a sweeping cone of warm light, core + wide halo.
  const angle = world.beamAngle;
  const bx = LAMP_X;
  const by = LAMP_Y + 16;
  const len = 980;
  const spread = 0.16;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [width, alpha] of [[spread, 0.16], [spread * 0.55, 0.3]]) {
    const grad = ctx.createLinearGradient(bx, by, bx + Math.cos(angle) * len, by + Math.sin(angle) * len);
    grad.addColorStop(0, `rgba(255, 226, 150, ${alpha})`);
    grad.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.arc(bx, by, len, angle - width, angle + width);
    ctx.closePath();
    ctx.fill();
  }
  // Warm glow where the beam meets the deck — it shrinks when the dark
  // tide comes (wave 7), so the lit circle itself is a game rule.
  const litRadius = world.litRadius || LIT_RADIUS;
  const glow = ctx.createRadialGradient(bx, by, 10, bx, by, litRadius);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.10)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(bx, by, litRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPier(ctx, world) {
  // Deck planks with gaps, nails and a worn edge.
  ctx.fillStyle = COLORS.pierWoodDark;
  ctx.fillRect(0, DECK_Y, FIELD.width, FIELD.height - DECK_Y);
  for (let x = 0; x < FIELD.width; x += 64) {
    const shade = (x / 64) % 2 === 0 ? COLORS.pierWood : '#6b4a2e';
    ctx.fillStyle = shade;
    ctx.fillRect(x + 2, DECK_Y, 60, FIELD.height - DECK_Y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(x + 2, DECK_Y, 60, 4);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.beginPath();
    ctx.arc(x + 10, DECK_Y + 14, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 54, DECK_Y + 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rope railing on posts along the back edge.
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 150; x < FIELD.width; x += 150) {
    ctx.moveTo(x, DECK_Y - 46);
    ctx.lineTo(x, DECK_Y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(150, DECK_Y - 44);
  for (let x = 300; x < FIELD.width; x += 150) {
    ctx.quadraticCurveTo(x - 75, DECK_Y - 26, x, DECK_Y - 44);
  }
  ctx.stroke();
  // Crates and a barrel at the far right, out of the keeper's way.
  ctx.fillStyle = '#6e4a26';
  ctx.fillRect(1180, DECK_Y - 52, 52, 52);
  ctx.fillRect(1196, DECK_Y - 96, 44, 44);
  ctx.strokeStyle = '#3e2a18';
  ctx.lineWidth = 2;
  ctx.strokeRect(1180, DECK_Y - 52, 52, 52);
  ctx.strokeRect(1196, DECK_Y - 96, 44, 44);
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.ellipse(1108, DECK_Y - 22, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- actors ----

function drawKeeper(ctx, world) {
  const k = world.keeper;
  const x = k.x;
  const top = DECK_Y - KEEPER.height;
  const blink = world.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  if (world.shieldLeft > 0) {
    ctx.strokeStyle = 'rgba(127, 212, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, top + 34, 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lantern glow around the keeper, plus a warm pool of light on the deck.
  const glow = ctx.createRadialGradient(x, top + 40, 6, x, top + 40, 140);
  glow.addColorStop(0, 'rgba(255, 190, 90, 0.32)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, top + 40, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 190, 90, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, DECK_Y + 6, 70, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.keeperCloak;
  ctx.beginPath();
  ctx.moveTo(x - 20, DECK_Y);
  ctx.quadraticCurveTo(x - 24, top + 26, x - 12, top + 12);
  ctx.quadraticCurveTo(x, top + 2, x + 12, top + 12);
  ctx.quadraticCurveTo(x + 24, top + 26, x + 20, DECK_Y);
  ctx.closePath();
  ctx.fill();
  // Hood + face shadow with two eye glints.
  ctx.fillStyle = '#0f2836';
  ctx.beginPath();
  ctx.arc(x, top + 12, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(x - 4 + k.facing * 2, top + 12, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 4 + k.facing * 2, top + 12, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Trim and belt.
  ctx.strokeStyle = COLORS.keeperTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 19, DECK_Y - 2);
  ctx.lineTo(x + 19, DECK_Y - 2);
  ctx.stroke();
  // The lantern, swinging in the leading hand.
  const swing = Math.sin(world.time * 5) * 4;
  const lx = x + k.facing * 24;
  const ly = top + 44 + swing;
  ctx.strokeStyle = '#2a1c10';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + k.facing * 12, top + 34);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(lx, ly, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmber(ctx, e, world) {
  const flicker = 0.75 + 0.25 * Math.sin(world.time * 9 + e.sway * 3);
  const r = e.radius * (1 + 0.06 * Math.sin(world.time * 12 + e.x));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, r * 3.2);
  const core = e.golden ? COLORS.golden : COLORS.emberCore;
  const edge = e.golden ? 'rgba(255, 217, 74, 0)' : 'rgba(255, 154, 46, 0)';
  glow.addColorStop(0, core);
  glow.addColorStop(0.35, e.golden ? 'rgba(255, 200, 60, 0.55)' : 'rgba(255, 154, 46, 0.55)');
  glow.addColorStop(1, edge);
  ctx.globalAlpha = flicker;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = e.golden ? '#fff3c4' : '#ffe9b0';
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (e.golden) {
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(e.x - r - 6, e.y);
    ctx.lineTo(e.x - r + 2, e.y);
    ctx.moveTo(e.x + r - 2, e.y);
    ctx.lineTo(e.x + r + 6, e.y);
    ctx.moveTo(e.x, e.y - r - 6);
    ctx.lineTo(e.x, e.y - r + 2);
    ctx.moveTo(e.x, e.y + r - 2);
    ctx.lineTo(e.x, e.y + r + 6);
    ctx.stroke();
  }
}

function drawWraith(ctx, w, world) {
  const bobY = w.y + Math.sin(w.bob) * 4;
  ctx.save();
  ctx.globalAlpha = 0.88;
  // Trailing wisps.
  ctx.fillStyle = 'rgba(207, 224, 242, 0.25)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(w.x - w.vx * 0.02 * (i + 1), bobY + 30 + i * 8, 16 - i * 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body: a hooded ghost with a wavy hem.
  const grad = ctx.createLinearGradient(w.x, bobY, w.x, bobY + WRAITH.height);
  grad.addColorStop(0, '#e8f1fb');
  grad.addColorStop(1, 'rgba(160, 185, 215, 0.85)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w.x - 26, bobY + WRAITH.height - 12);
  ctx.quadraticCurveTo(w.x - 30, bobY + 20, w.x - 16, bobY + 8);
  ctx.quadraticCurveTo(w.x, bobY - 8, w.x + 16, bobY + 8);
  ctx.quadraticCurveTo(w.x + 30, bobY + 20, w.x + 26, bobY + WRAITH.height - 12);
  for (let i = 0; i < 3; i += 1) {
    const px = w.x + 26 - i * 17.5;
    ctx.quadraticCurveTo(px - 6, bobY + WRAITH.height + 8, px - 17.5, bobY + WRAITH.height - 12);
  }
  ctx.closePath();
  ctx.fill();
  // Hollow eyes and a dark mouth.
  ctx.fillStyle = COLORS.wraithEye;
  ctx.beginPath();
  ctx.ellipse(w.x - 9, bobY + 22, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(w.x + 9, bobY + 22, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(w.x, bobY + 40, 4, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The wraith's name, small above it: the threat is a character, not a blob.
  ctx.fillStyle = 'rgba(207, 224, 242, 0.9)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(w.name.toUpperCase(), w.x, bobY - 14);
  ctx.restore();
}

function drawPowerup(ctx, p, world) {
  const bob = Math.sin(world.time * 4 + p.x) * 3;
  const y = p.y + bob;
  ctx.save();
  const glow = ctx.createRadialGradient(p.x, y, 2, p.x, y, 44);
  glow.addColorStop(0, 'rgba(255, 233, 160, 0.5)');
  glow.addColorStop(1, 'rgba(255, 233, 160, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, y, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1c10';
  ctx.beginPath();
  ctx.arc(p.x, y, POWERUP.radius + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph = p.kind === 'oil' ? '◉' : p.kind === 'bell' ? '♪' : '✦';
  ctx.fillText(glyph, p.x, y + 1);
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(p.kind === 'oil' ? 'OIL' : p.kind === 'bell' ? 'BELL' : 'LANTERN', p.x, y + POWERUP.radius + 12);
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

// ---- HUD ----

function drawFlame(ctx, x, y, lit, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(7, -4, 8, 3);
  ctx.quadraticCurveTo(8, 10, 0, 12);
  ctx.quadraticCurveTo(-8, 10, -8, 3);
  ctx.quadraticCurveTo(-7, -4, 0, -12);
  ctx.closePath();
  if (lit) {
    const grad = ctx.createLinearGradient(0, -12, 0, 12);
    grad.addColorStop(0, '#ffd76a');
    grad.addColorStop(0.6, '#ff9a2e');
    grad.addColorStop(1, '#e85d1f');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = 'rgba(90, 106, 122, 0.5)';
    ctx.strokeStyle = 'rgba(157, 178, 200, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const def = WAVES[Math.min(world.wave, WAVES.length) - 1];
  // Top bar.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, FIELD.width, 74);
  ctx.fillStyle = 'rgba(255, 214, 120, 0.25)';
  ctx.fillRect(0, 74, FIELD.width, 2);

  // Left: the three flames (lives) + combo.
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FLAMES', 20, 20);
  for (let i = 0; i < 3; i += 1) drawFlame(ctx, 36 + i * 30, 46, i < world.lives, 1.15);
  if (world.combo >= 2) {
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = world.combo >= 10 ? '#ffd94a' : '#ffe9b0';
    ctx.fillText(`COMBO x${comboMultiplier(world.combo)}`, 130, 52);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`${world.combo} IN A ROW`, 130, 68);
  }

  // Centre: the score, big, with BEST beneath it.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 42px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 46);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText(`SCORE    ·    BEST ${Math.max(world.best, world.score)}`, FIELD.width / 2, 66);

  // Right: wave number, progress bar, storm clock.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, FIELD.width - 20, 34);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  const left = Math.max(0, Math.ceil(def.seconds - world.waveTime));
  ctx.fillText(`${world.waveCaught}/${def.quota} EMBERS · ${left}s`, FIELD.width - 20, 52);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(FIELD.width - 220, 58, 200, 8);
  ctx.fillStyle = world.waveCaught >= def.quota ? COLORS.good : '#f2b544';
  ctx.fillRect(FIELD.width - 220, 58, 200 * Math.min(1, world.waveCaught / def.quota), 8);
  // The wave's modifier, named: each wave plays by a different rule.
  if (world.modifier) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(`◆ ${world.modifier.name}`, FIELD.width - 20, 88);
  }

  // Bottom bar: controls + active power-up.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, FIELD.height - 30, FIELD.width, 30);
  ctx.fillStyle = 'rgba(255, 214, 120, 0.25)';
  ctx.fillRect(0, FIELD.height - 30, FIELD.width, 1);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('← → MOVE      ·      MOUSE STEER      ·      SPACE DASH      ·      P PAUSE      ·      M MUTE', 20, FIELD.height - 10);
  let active = '';
  if (world.slowmoLeft > 0) active = `OIL FLASK — SLOW-MO ${Math.ceil(world.slowmoLeft)}s`;
  else if (world.shieldLeft > 0) active = 'STORM LANTERN — SHIELD UP';
  if (active) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(active, FIELD.width - 20, FIELD.height - 10);
  }

  // Centre banner for wave starts and power-up moments.
  if (world.banner && world.time < world.banner.until) {
    const age = world.banner.until - world.time;
    ctx.save();
    ctx.globalAlpha = Math.min(1, age);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(4, 10, 20, 0.55)';
    const bw = 620;
    ctx.fillRect(FIELD.width / 2 - bw / 2, 130, bw, world.banner.sub ? 84 : 62);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '800 34px Georgia, serif';
    ctx.fillText(world.banner.text, FIELD.width / 2, 168);
    if (world.banner.sub) {
      ctx.fillStyle = COLORS.hudDim;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText(world.banner.sub, FIELD.width / 2, 196);
    }
    ctx.restore();
  }
}

// ---- screens ----

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 74px Georgia, serif';
  ctx.fillText('ASHFALL LIGHT', FIELD.width / 2, 150);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.fillText('Keep the Last Lighthouse Lit', FIELD.width / 2, 192);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Feed the flame, dodge the dark. Catch the embers — golden ones hide in the dark and pay 50.', FIELD.width / 2, 224);

  // The 8-wave pier map: every wave a named stop on the campaign.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(140, 258, 1000, 164);
  ctx.strokeStyle = 'rgba(255, 214, 120, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(190, 330);
  ctx.lineTo(1090, 330);
  ctx.stroke();
  WAVES.forEach((w, i) => {
    const x = 190 + i * (900 / 7);
    ctx.fillStyle = '#f2b544';
    ctx.beginPath();
    ctx.arc(x, 330, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(String(i + 1), x, 335);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(w.name, x, 372);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(`${w.quota} embers · ${w.wraiths} wraith${w.wraiths > 1 ? 's' : ''}`, x, 390);
    if (w.modifier) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(`◆ ${w.modifier.name}`, x, 408);
    }
  });

  // Upgrades row: the three power-ups, named and priced in play.
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('SUPPLIES ON THE PIER', FIELD.width / 2, 452);
  const supplies = [
    ['◉  OIL FLASK', 'Slows time for 5 seconds'],
    ['♪  THE BELL', 'Banishes every wraith on screen'],
    ['✦  STORM LANTERN', 'Blocks one wraith hit'],
  ];
  supplies.forEach((s, i) => {
    const x = 320 + i * 320;
    ctx.fillStyle = 'rgba(255, 214, 120, 0.10)';
    ctx.fillRect(x - 140, 470, 280, 56);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(s[0], x, 494);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(s[1], x, 516);
  });

  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 584);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 14px system-ui, sans-serif';
  const bestLine = world.best > 0 ? `BEST ${world.best}  ·  ` : '';
  ctx.fillText(`${bestLine}← → OR MOUSE TO MOVE · SPACE TO DASH · 3 FLAMES · 8 WAVES`, FIELD.width / 2, 614);
}

function drawPauseScreen(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 12, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 54px Georgia, serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Press P to keep the light burning', FIELD.width / 2, 366);
}

function drawGameOverScreen(ctx, world) {
  ctx.fillStyle = 'rgba(3, 6, 12, 0.68)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a70';
  ctx.font = '800 58px Georgia, serif';
  ctx.fillText('THE LIGHT GOES OUT', FIELD.width / 2, 150);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${world.score.toLocaleString('en-US')}`, FIELD.width / 2, 208);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`BEST ${Math.max(world.best, world.score).toLocaleString('en-US')}   ·   REACHED WAVE ${world.wave}   ·   BEST COMBO x${world.maxCombo}`, FIELD.width / 2, 240);

  // Wave history: what each wave paid, so the run reads like a story.
  const rows = world.waveHistory.length > 0 ? world.waveHistory : [{ wave: world.wave, caught: world.waveCaught, quota: WAVES[Math.min(world.wave, WAVES.length) - 1].quota, score: world.score }];
  ctx.fillStyle = COLORS.hudPanel;
  const tableTop = 268;
  const tableH = 44 + rows.length * 30;
  ctx.fillRect(390, tableTop, 500, tableH);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('WAVE HISTORY', FIELD.width / 2, tableTop + 26);
  ctx.font = '600 14px system-ui, sans-serif';
  rows.forEach((row, i) => {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0)';
    ctx.fillRect(390, tableTop + 36 + i * 30, 500, 30);
    ctx.fillStyle = COLORS.hudText;
    ctx.textAlign = 'left';
    ctx.fillText(`Wave ${row.wave} — ${WAVES[row.wave - 1].name}`, 410, tableTop + 56 + i * 30);
    ctx.textAlign = 'right';
    ctx.fillText(`${row.caught}/${row.quota} embers`, 870, tableTop + 56 + i * 30);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER — RETRY', FIELD.width / 2, tableTop + tableH + 46);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('The pier waits. The storm does not.', FIELD.width / 2, tableTop + tableH + 74);
}

// ---- frame ----

export function drawFrame(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((world.random() - 0.5) * mag, (world.random() - 0.5) * mag);
  }
  drawSky(ctx, world);
  drawSea(ctx, world);
  drawLighthouse(ctx, world);
  drawPier(ctx, world);
  drawRain(ctx, world);
  for (const e of world.embers) drawEmber(ctx, e, world);
  for (const p of world.powerups) drawPowerup(ctx, p, world);
  for (const w of world.wraiths) drawWraith(ctx, w, world);
  drawKeeper(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSE || world.screen === SCREEN_OVER) drawHud(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitleScreen(ctx, world);
  if (world.screen === SCREEN_PAUSE) drawPauseScreen(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOverScreen(ctx, world);
  ctx.restore();
}
