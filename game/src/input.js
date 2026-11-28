// Keyboard and mouse input, kept apart from the game rules.
// The game reads a plain object each frame: which way the turkey should
// run, whether it should jump or duck, and which button was clicked.

export const keys = {
  left: false,
  right: false,
  jump: false,
  duck: false,
};

/** Edge-triggered actions: true for one frame after the press. */
export const pressed = {
  jump: false,
  start: false,
  restart: false,
  pause: false,
  mute: false,
  any: false,
};

/** Last mouse click in logical field coordinates, or null. */
export const mouse = { x: 0, y: 0, clicked: false };

function isJumpKey(code) {
  return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
}

function isLeftKey(code) {
  return code === 'ArrowLeft' || code === 'KeyA';
}

function isRightKey(code) {
  return code === 'ArrowRight' || code === 'KeyD';
}

function isDuckKey(code) {
  return code === 'ArrowDown' || code === 'KeyS';
}

export function bindInput(canvas, toLogical) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (isJumpKey(event.code)) { keys.jump = true; pressed.jump = true; pressed.any = true; }
    if (isLeftKey(event.code)) keys.left = true;
    if (isRightKey(event.code)) keys.right = true;
    if (isDuckKey(event.code)) keys.duck = true;
    if (event.code === 'Enter') { pressed.start = true; pressed.restart = true; pressed.any = true; }
    if (event.code === 'KeyR') { pressed.restart = true; pressed.any = true; }
    if (event.code === 'KeyP' || event.code === 'Escape') pressed.pause = true;
    if (event.code === 'KeyM') pressed.mute = true;
    if (isJumpKey(event.code) || isDuckKey(event.code)) event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (isJumpKey(event.code)) keys.jump = false;
    if (isLeftKey(event.code)) keys.left = false;
    if (isRightKey(event.code)) keys.right = false;
    if (isDuckKey(event.code)) keys.duck = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.clicked = true;
    pressed.any = true;
    pressed.jump = true;
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys.duck = false;
  });
}

/** Clear the one-frame presses after the game has read them. */
export function clearPresses() {
  pressed.jump = false;
  pressed.start = false;
  pressed.restart = false;
  pressed.pause = false;
  pressed.mute = false;
  pressed.any = false;
  mouse.clicked = false;
}
