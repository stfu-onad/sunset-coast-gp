// Sunset Coast Grand Prix — keyboard and mouse input.
// Arrows / WASD drive, Space drifts, P pauses, R resets to the track,
// M mutes, Enter / click confirms on the title and results screens.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESET = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let clicked = false;

  function codeOf(e) {
    return e.code;
  }
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(codeOf(e));
    if (e.code === 'Enter' || e.code === 'Space') actions |= ACTION_CONFIRM;
    if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    if (e.code === 'KeyR') actions |= ACTION_RESET;
    if (e.code === 'KeyM') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(codeOf(e));
  });
  canvas.addEventListener('pointerdown', () => {
    clicked = true;
  });

  function down(...codes) {
    return codes.some((c) => keys.has(c));
  }

  return {
    // -1 left, 0 straight, +1 right.
    steer() {
      const left = down('ArrowLeft', 'KeyA') ? 1 : 0;
      const right = down('ArrowRight', 'KeyD') ? 1 : 0;
      return right - left;
    },
    throttle() {
      return down('ArrowUp', 'KeyW') ? 1 : 0;
    },
    brake() {
      return down('ArrowDown', 'KeyS') ? 1 : 0;
    },
    drift() {
      return down('Space', 'ShiftLeft', 'ShiftRight');
    },
    takeActions() {
      const out = actions | (clicked ? ACTION_CONFIRM : 0);
      actions = 0;
      clicked = false;
      return out;
    },
  };
}
