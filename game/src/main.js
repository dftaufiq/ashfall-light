// Entry point: the loop, the screen state machine, and the ?shot= hook the
// screenshot scenes use. Live play runs at 60 fixed steps a second.

import { FIELD, STEP } from './config.js';
import { consumeEdges, createInput } from './input.js';
import { drawFrame } from './render.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, stepWorld, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1');

const canvas = document.getElementById('game');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed);

// Best score survives a session in the browser, nothing else does.
try {
  world.best = Number(window.localStorage.getItem('ashfall-light-best') || '0') || 0;
} catch {
  world.best = 0;
}

if (shotName) {
  // Screenshot mode: stage one deterministic scene and render a single frame.
  const staged = stageShot(shotName, world);
  world.best = staged.best;
  drawFrame(ctx, world);
} else {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      tick();
    }
    drawFrame(ctx, world);
    requestAnimationFrame(frame);
  }

  function tick() {
    if (input.mute) audio.toggleMute();
    if (world.screen === SCREEN_TITLE) {
      if (input.confirm) {
        startGame(world, audio);
      }
    } else if (world.screen === SCREEN_PLAY) {
      if (input.pause) {
        world.screen = SCREEN_PAUSE;
      } else {
        stepWorld(world, STEP, input, audio);
        if (world.screen === SCREEN_OVER) {
          try {
            window.localStorage.setItem('ashfall-light-best', String(world.best));
          } catch {
            // Best score is a nicety, never a failure.
          }
        }
      }
    } else if (world.screen === SCREEN_PAUSE) {
      if (input.pause || input.confirm) world.screen = SCREEN_PLAY;
    } else if (world.screen === SCREEN_OVER) {
      if (input.confirm) startGame(world, audio);
    }
    consumeEdges(input);
  }

  requestAnimationFrame(frame);
}
