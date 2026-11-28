// The simulation: the turkey, the chasing farmer, the farm it runs through.
// No drawing here — render.js reads this state. The world steps in fixed
// 1/60 s slices so a replay with the same seed always plays the same way.

import { FIELD, STEP, ESCAPE_DISTANCE, TURKEY, FARMER, LIVES, SPAWN, SPEED, POINTS, POOL_SIZE } from './config.js';
import { makeRng, rollInt, pick } from './rng.js';

export const EVENT_NONE = 0;
export const EVENT_HURT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_HAY = 'hay';
export const KIND_KNIFE = 'knife';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

const GROUND_KINDS = [KIND_FENCE, KIND_OVEN, KIND_HAY];

function groundSize(kind) {
  if (kind === KIND_FENCE) return { width: 46, height: 62 };
  if (kind === KIND_OVEN) return { width: 72, height: 76 };
  return { width: 70, height: 48 };
}

function makeEntity(kind, x, y, width, height) {
  return { kind, x, y, width, height, active: true, vy: 0, t: 0, scored: false };
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.state = {
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      level: 1,
      speed: SPEED.base,
      gap: FARMER.startGap,
      over: false,
      escaped: false,
      reason: '',
      stumble: 0,
      invulnerable: 0,
      cornStreak: 0,
      items: [],
      particles: [],
      scenery: 0,
      clouds: [],
    };
    for (let index = 0; index < 6; index += 1) {
      this.state.clouds.push({ x: this.rng() * FIELD.width, y: 40 + this.rng() * 130, scale: 0.6 + this.rng() * 0.9, speed: 8 + this.rng() * 14 });
    }
    this.player = {
      x: TURKEY.x,
      y: 0,
      vy: 0,
      width: TURKEY.width,
      height: TURKEY.height,
      ducking: false,
      grounded: true,
      facing: 1,
    };
    this.spawnTimer = SPAWN.firstAfter;
    this.knifeTimer = SPAWN.knifeInterval;
    this.cornTimer = 0.6;
    this.featherTimer = 14;
  }

  level() {
    return Math.min(SPEED.maxLevel, 1 + Math.floor(this.state.distance / SPEED.levelEvery));
  }

  currentSpeed() {
    const level = this.level();
    return Math.min(SPEED.max, SPEED.base + (level - 1) * SPEED.perLevel);
  }

  spawnGround() {
    // Never spawn an obstacle right where a knife is about to land: one
    // jump must always be able to clear a cluster, with room to land and
    // jump again before the next hazard.
    for (const item of this.state.items) {
      if (item.active && item.kind === KIND_KNIFE && item.vy > 0) {
        const fallTime = (FIELD.groundY - 10 - item.y) / item.vy;
        const landingX = item.x - this.state.speed * fallTime;
        if (landingX > FIELD.width - 420) return;
      }
    }
    const kind = pick(this.rng, GROUND_KINDS);
    const size = groundSize(kind);
    const item = makeEntity(kind, FIELD.width + 80, FIELD.groundY - size.height, size.width, size.height);
    this.state.items.push(item);
  }

  spawnKnife() {
    const x = FIELD.width * (0.45 + this.rng() * 0.5);
    const item = makeEntity(KIND_KNIFE, x, -70, 26, 64);
    item.vy = 470 + this.rng() * 160 + (this.level() - 1) * 22;
    // Same rule the other way round: the knife must not land within one
    // jump's travel of a ground obstacle.
    const fallTime = (FIELD.groundY - 10 - item.y) / item.vy;
    const landingX = x - this.state.speed * fallTime;
    for (const other of this.state.items) {
      if (other.active && other.kind !== KIND_KNIFE && other.kind !== KIND_CORN && other.kind !== KIND_FEATHER && Math.abs(other.x - landingX) < 420) return;
    }
    this.state.items.push(item);
  }

  spawnCorn() {
    const low = this.rng() < 0.5;
    const y = low ? FIELD.groundY - 46 : FIELD.groundY - 150 - this.rng() * 60;
    const item = makeEntity(KIND_CORN, FIELD.width + 60, y, 30, 30);
    this.state.items.push(item);
  }

  spawnFeather() {
    const item = makeEntity(KIND_FEATHER, FIELD.width + 60, FIELD.groundY - 190 - this.rng() * 80, 34, 34);
    this.state.items.push(item);
  }

  burst(x, y, colour, count) {
    for (let index = 0; index < count; index += 1) {
      if (this.state.particles.length >= POOL_SIZE) return;
      this.state.particles.push({
        x, y,
        vx: (this.rng() - 0.5) * 320,
        vy: -60 - this.rng() * 220,
        life: 0.5 + this.rng() * 0.4,
        max: 0.9,
        colour,
        size: 3 + this.rng() * 5,
      });
    }
  }

  hurtPlayer(reason) {
    const state = this.state;
    if (state.invulnerable > 0 || state.over) return EVENT_NONE;
    state.lives -= 1;
    state.invulnerable = 1.6;
    state.stumble = 0.9;
    state.cornStreak = 0;
    this.burst(this.player.x + 32, FIELD.groundY - this.player.y - 30, '#e8a33c', 14);
    if (state.lives <= 0 || reason === 'farmer') {
      state.over = true;
      state.reason = reason === 'farmer' ? 'farmer' : 'lives';
      return EVENT_HURT | EVENT_OVER;
    }
    return EVENT_HURT;
  }

  /** Advance only the scenery (clouds, ground scroll) with no spawns,
   *  no collisions and no farmer — for the title screen and title shot. */
  idle(dt) {
    const state = this.state;
    state.time += dt;
    state.scenery += SPEED.base * dt;
    for (const cloud of state.clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -160) {
        cloud.x = FIELD.width + 40;
        cloud.y = 40 + this.rng() * 130;
      }
    }
  }

  step(dt, move, jump, duck) {
    const state = this.state;
    if (state.over || state.escaped) return EVENT_NONE;
    let events = EVENT_NONE;

    state.time += dt;
    const level = this.level();
    state.level = level;
    const baseSpeed = this.currentSpeed();
    const stumbling = state.stumble > 0;
    const speed = stumbling ? baseSpeed * 0.45 : baseSpeed;
    state.speed = speed;

    // The turkey: run left/right, jump, duck. Gravity pulls it back down.
    const player = this.player;
    player.x += move * TURKEY.runSpeed * dt;
    player.x = Math.max(56, Math.min(920, player.x));
    if (move !== 0) player.facing = move;
    if (jump && player.grounded && !player.ducking) {
      player.vy = TURKEY.jumpVelocity;
      player.grounded = false;
    }
    player.ducking = duck && player.grounded;
    player.height = player.ducking ? TURKEY.duckHeight : TURKEY.height;
    if (!player.grounded) {
      player.vy -= TURKEY.gravity * dt;
      player.y += player.vy * dt;
      if (player.y <= 0) {
        player.y = 0;
        player.vy = 0;
        player.grounded = true;
      }
    }

    // Distance and score tick up with every metre run.
    const metres = (speed * dt) / 50;
    state.distance += metres;
    state.score += metres * POINTS.metre;
    state.scenery += speed * dt;

    // The farmer: he gains while the turkey stumbles, loses ground otherwise.
    if (stumbling) {
      state.gap -= FARMER.catchUp * dt;
      state.stumble -= dt;
    } else {
      state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.fallBack * dt);
    }
    if (state.invulnerable > 0) state.invulnerable -= dt;

    if (state.gap <= 0) {
      state.over = true;
      state.reason = 'farmer';
      return EVENT_HURT | EVENT_OVER;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      return EVENT_ESCAPED;
    }

    // Spawn the farm's dangers and treats, faster as the levels rise.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnGround();
      const interval = Math.max(SPAWN.minInterval, SPAWN.interval * Math.pow(SPAWN.intervalScale, level - 1));
      this.spawnTimer = interval * (0.8 + this.rng() * 0.5);
    }
    this.knifeTimer -= dt;
    if (this.knifeTimer <= 0) {
      this.spawnKnife();
      const interval = Math.max(SPAWN.minKnifeInterval, SPAWN.knifeInterval * Math.pow(SPAWN.knifeScale, level - 1));
      this.knifeTimer = interval * (0.8 + this.rng() * 0.6);
    }
    this.cornTimer -= dt;
    if (this.cornTimer <= 0) {
      this.spawnCorn();
      this.cornTimer = SPAWN.cornInterval + this.rng() * SPAWN.cornJitter;
    }
    this.featherTimer -= dt;
    if (this.featherTimer <= 0) {
      this.spawnFeather();
      this.featherTimer = 16 + this.rng() * 10;
    }

    // Move everything left at the scroll speed; knives also fall.
    for (const item of state.items) {
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.kind === KIND_KNIFE) {
        item.y += item.vy * dt;
        if (item.y > FIELD.groundY - 10) {
          item.y = FIELD.groundY - 10;
          item.vy = 0;
          item.t += dt;
          if (item.t > 0.7) item.active = false;
        }
      }
      if (item.x + item.width < -120) item.active = false;
    }
    state.items = state.items.filter((item) => item.active);

    // Collisions with the turkey's box.
    const box = {
      x: player.x,
      y: FIELD.groundY - player.y - player.height,
      width: player.width,
      height: player.height,
    };
    for (const item of state.items) {
      if (!item.active) continue;
      const overlap = item.x < box.x + box.width - 8 && item.x + item.width > box.x + 8
        && item.y < box.y + box.height - 6 && item.y + item.height > box.y + 6;
      if (!overlap) continue;
      if (item.kind === KIND_CORN) {
        item.active = false;
        state.cornStreak += 1;
        state.score += POINTS.corn;
        this.burst(item.x + 15, item.y + 15, '#f2c94c', 6);
        events |= EVENT_CORN;
      } else if (item.kind === KIND_FEATHER) {
        item.active = false;
        state.score += POINTS.feather;
        if (state.lives < LIVES) state.lives += 1;
        this.burst(item.x + 17, item.y + 17, '#ffd94d', 10);
        events |= EVENT_FEATHER;
      } else if (item.kind === KIND_KNIFE || item.kind === KIND_OVEN || item.kind === KIND_FENCE || item.kind === KIND_HAY) {
        // Ducking under a hay bale is safe; everything else hurts.
        if (item.kind === KIND_HAY && player.ducking) continue;
        state.lastHit = { kind: item.kind, x: Math.floor(item.x), y: Math.floor(item.y), t: state.time, px: Math.floor(player.x), py: Math.floor(player.y) };
        item.active = false;
        events |= this.hurtPlayer(item.kind === KIND_KNIFE ? 'knife' : 'obstacle');
      }
    }

    // Dodging a knife that lands earns a small bonus.
    for (const item of state.items) {
      if (item.kind === KIND_KNIFE && !item.scored && item.x + item.width < box.x) {
        item.scored = true;
        state.score += POINTS.dodge;
      }
    }

    // Clouds drift; particles fall and fade.
    for (const cloud of state.clouds) {
      cloud.x -= cloud.speed * dt;
      if (cloud.x < -160) {
        cloud.x = FIELD.width + 40;
        cloud.y = 40 + this.rng() * 130;
      }
    }
    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 500 * dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);

    return events;
  }
}

export { STEP };
