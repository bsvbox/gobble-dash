// Keyboard and mouse input, read as edge-triggered actions plus a held direction.
// Space / ArrowUp / W / click = jump (and confirm on the title and end screens),
// ArrowDown / S = slide, P = pause, M = mute. Keys repeat while held, so actions
// are consumed once per press; the slide key is read held, every frame.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  let queued = 0;
  let slideHeld = false;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      press(ACTION_JUMP);
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      slideHeld = true;
      press(ACTION_SLIDE);
    } else if (event.code === 'KeyP') {
      press(ACTION_PAUSE);
    } else if (event.code === 'KeyM') {
      press(ACTION_MUTE);
    } else if (event.code === 'Enter') {
      press(ACTION_JUMP);
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') slideHeld = false;
  }

  function onPointerDown(event) {
    event.preventDefault();
    press(ACTION_JUMP);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    slideDown() {
      return slideHeld;
    },
  };
}
