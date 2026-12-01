// Keyboard + mouse input, read once per frame. The keeper answers in the
// same frame a key is pressed: no buffering, no acceleration curve.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    dash: false, // edge-triggered: true for exactly one step after pressing
    pause: false, // edge-triggered
    mute: false, // edge-triggered
    confirm: false, // edge-triggered: Enter / Space / click to start or retry
    mouseX: null,
    mouseActive: false,
  };

  const down = (event) => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') input.left = true;
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') input.right = true;
    else if (key === ' ') {
      event.preventDefault();
      if (!event.repeat) {
        input.dash = true;
        input.confirm = true;
      }
    } else if (key === 'Enter') {
      if (!event.repeat) input.confirm = true;
    } else if (key === 'p' || key === 'P') {
      if (!event.repeat) input.pause = true;
    } else if (key === 'm' || key === 'M') {
      if (!event.repeat) input.mute = true;
    }
  };
  const up = (event) => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') input.left = false;
    else if (key === 'ArrowRight' || key === 'd' || key === 'D') input.right = false;
  };

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseActive = true;
    input.confirm = true;
  });
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return input;
}

// Edge-triggered keys are consumed after one step so a held key cannot
// dash, pause or confirm twice.
export function consumeEdges(input) {
  input.dash = false;
  input.pause = false;
  input.mute = false;
  input.confirm = false;
}
