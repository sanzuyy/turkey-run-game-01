// Gobble Dash — boot, the frame loop and the screen state machine.
// Title -> play -> paused -> over (caught or escaped) -> play again.
// A ?shot=start|play|end URL stages one screenshot scene instead of playing.

import { FIELD, STEP, BEST_KEY } from './config.js';
import { World, EVENT_CORN, EVENT_FEATHER, EVENT_HURT, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { keys, pressed, mouse, bindInput, clearPresses } from './input.js';
import { sfx, unlockAudio, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '7') || 7;

const world = new World(seed);
let screen = SCREEN_TITLE;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  best = 0;
}
let frozen = null;

function saveBest() {
  const score = Math.floor(world.state.score);
  if (score <= best) return;
  best = score;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A browser that blocks storage still plays fine.
  }
}

function say(text) {
  statusLine.textContent = text;
}

/** Map a pointer position to logical field coordinates. */
function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function resize() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = FIELD.width * scale;
  canvas.height = FIELD.height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function inButton(x, y, bx, by, bw, bh) {
  return x >= bx && x <= bx + bw && y >= by && y <= by + bh;
}

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
  unlockAudio();
  sfx.click();
  say('Running! Jump the fences and ovens, dodge the knives, grab the corn.');
}

function endRun(escaped) {
  screen = SCREEN_OVER;
  saveBest();
  if (escaped) {
    sfx.escaped();
    say('Escaped! You reached the forest with ' + Math.floor(world.state.score) + ' points.');
  } else {
    sfx.caught();
    say('Caught! Score ' + Math.floor(world.state.score) + '. Press R to run again.');
  }
}

function handleEvents(events) {
  if (events & EVENT_CORN) sfx.corn();
  if (events & EVENT_FEATHER) sfx.feather();
  if (events & EVENT_HURT) sfx.hurt();
  if (events & EVENT_ESCAPED) endRun(true);
  else if (events & EVENT_OVER) endRun(false);
}

function update(dt) {
  if (pressed.mute) {
    const nowMuted = toggleMute();
    say(nowMuted ? 'Sound off.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    world.idle(dt);
    if (pressed.start || pressed.any || mouse.clicked) {
      const clickedStart = mouse.clicked && inButton(mouse.x, mouse.y, FIELD.width / 2 - 150, 544, 300, 62);
      if (pressed.start || clickedStart || (pressed.any && !mouse.clicked)) startRun();
    }
    return;
  }

  if (screen === SCREEN_PLAY) {
    if (pressed.pause) {
      screen = SCREEN_PAUSED;
      say('Paused. Press P to keep running.');
      return;
    }
    let move = 0;
    if (keys.left) move -= 1;
    if (keys.right) move += 1;
    const events = world.step(dt, move, pressed.jump || keys.jump, keys.duck);
    if (pressed.jump && world.player.grounded) sfx.jump();
    handleEvents(events);
    return;
  }

  if (screen === SCREEN_PAUSED) {
    if (pressed.pause || pressed.any) {
      screen = SCREEN_PLAY;
      say('Running!');
    }
    return;
  }

  if (screen === SCREEN_OVER) {
    if (pressed.restart || pressed.start) {
      startRun();
      return;
    }
    if (mouse.clicked && inButton(mouse.x, mouse.y, FIELD.width / 2 - 150, 448, 300, 62)) startRun();
  }
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    update(STEP);
    clearPresses();
    accumulator -= STEP;
  }
  draw(ctx, world, screen, world.state.time, best);
  requestAnimationFrame(frame);
}

// A test hook the maker uses to play-test: window.__gobble exposes the
// live state and a way to start a run and step it without a browser.
window.__gobble = {
  world,
  get screen() { return screen; },
  get best() { return best; },
  start: startRun,
  step(dt, move, jump, duck) {
    return world.step(dt, move, jump, duck);
  },
};

resize();
window.addEventListener('resize', resize);
bindInput(canvas, toLogical);

if (shotName) {
  frozen = stageShot(shotName, world);
  screen = frozen.screen;
  best = Math.max(best, Math.floor(frozen.best));
  // Paint twice, then signal that the frame is ready for a screenshot.
  let painted = 0;
  const paint = () => {
    draw(ctx, world, screen, frozen.seconds, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  say('Gobble Dash: a turkey escape game. Press Enter or click Start Run.');
  requestAnimationFrame(frame);
}
