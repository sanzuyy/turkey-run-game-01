// The screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like and the same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE, KIND_CORN, KIND_FEATHER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** How far ahead, in seconds, the autopilot checks each way it could move. */
const HORIZON_PLAY = 0.35;
const HORIZON_END = 0.2;

/** Would jumping now clear the nearest ground obstacle ahead? */
function obstacleAhead(world, lookAhead) {
  const player = world.player;
  let nearest = null;
  for (const item of world.state.items) {
    if (!item.active) continue;
    // Knives still falling are dodged by moving; knives stuck in the
    // ground are jumped like any other ground obstacle.
    const isGround = item.kind === 'fence' || item.kind === 'oven' || (item.kind === KIND_KNIFE && item.vy === 0);
    if (!isGround) continue;
    const distance = item.x - (player.x + player.width);
    // Within look-ahead, or already overlapping the turkey: either way it
    // must be jumped now, not ignored once its edge has passed.
    if (distance > -player.width && distance < lookAhead && (nearest === null || item.x < nearest.x)) nearest = item;
  }
  return nearest;
}

/** Is a knife about to land where the turkey stands? The knife drifts left
 *  with the scroll while it falls, so the landing spot — not where it is
 *  now — is what matters. */
function knifeThreat(world) {
  const player = world.player;
  for (const item of world.state.items) {
    if (!item.active || item.kind !== KIND_KNIFE || item.vy <= 0) continue;
    const fallTime = (item.y + item.height - (FIELD.groundY - player.y - player.height)) / item.vy;
    if (fallTime <= 0 || fallTime > 0.8) continue;
    const landingX = item.x - world.state.speed * fallTime;
    if (landingX < player.x + player.width + 20 && landingX + item.width > player.x - 20) return item;
  }
  return null;
}

/** The nearest corn worth chasing, or null — only corn ahead of the turkey
 *  counts; corn left behind is lost, never chased back into danger. */
function nearestCorn(world) {
  const player = world.player;
  let best = null;
  for (const item of world.state.items) {
    if (!item.active || (item.kind !== KIND_CORN && item.kind !== KIND_FEATHER)) continue;
    if (item.x < player.x + player.width) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** Decide one step of input: move -1/0/1, jump, duck. */
function autopilot(world, horizon, skilled) {
  const player = world.player;
  const speed = world.state.speed;
  let move = 0;
  let jump = false;
  let duck = false;

  const obstacle = obstacleAhead(world, speed * horizon);
  const threat = knifeThreat(world);

  // Survival first: hold the home patch around x=280. Never drift to the
  // walls, where obstacles arrive with no time to react. While airborne
  // over an obstacle, hold still — running sideways mid-jump breaks the
  // jump's timing.
  if (!obstacle && !threat) {
    const corn = nearestCorn(world);
    if (corn && corn.x < 620 && player.x < 520) {
      const centre = player.x + player.width / 2;
      const target = corn.x + corn.width / 2;
      if (target > centre + 10) move = 1;
      if (target < centre - 10) move = -1;
    } else if (player.x > 320) {
      move = -1;
    } else if (player.x < 220) {
      move = 1;
    }
  }

  if (threat) {
    // Dodge the short way out of the landing spot, but never past the
    // left wall.
    const centre = player.x + player.width / 2;
    const fallTime = (threat.y + threat.height - (FIELD.groundY - player.y - player.height)) / threat.vy;
    const landingCentre = threat.x - world.state.speed * fallTime + threat.width / 2;
    if (landingCentre > centre) {
      if (player.x > 140) move = -1;
    } else if (player.x < 480) {
      move = 1;
    }
  } else if (obstacle && !player.grounded) {
    move = 0;
  }

  if (obstacle && player.grounded && skilled) jump = true;

  // Hay bales are ducked under, not jumped over. Keep ducking until the
  // bale has fully passed the turkey's left edge — standing up while it
  // still overlaps is a hit.
  for (const item of world.state.items) {
    if (!item.active || item.kind !== 'hay') continue;
    const distance = item.x - (player.x + player.width);
    if (item.x + item.width > player.x && distance < speed * 0.45 && player.grounded) duck = true;
  }
  // Never chase corn while ducking under a bale: running right into the
  // bale is what got the turkey hit. (A knife dodge still wins.)
  if (duck && !threat) move = 0;
  return { move, jump, duck };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.idle(STEP);
    }
    return { screen: SCREEN_TITLE, best: 0, seconds: START_SECONDS };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  const skilled = name === 'play';
  let seconds = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const input = autopilot(world, horizon, skilled);
    seconds += STEP;
    if (world.step(STEP, input.move, input.jump, input.duck) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score, seconds };
}
