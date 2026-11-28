// Everything on screen, drawn on one canvas with plain shapes — no images.
// The renderer only reads the world; it never changes a rule.

import { FIELD, FARMER, PALETTE, FONT, ESCAPE_DISTANCE } from './config.js';
import { KIND_FENCE, KIND_OVEN, KIND_HAY, KIND_KNIFE, KIND_CORN, KIND_FEATHER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx, x, y, scale) {
  ctx.fillStyle = PALETTE.cloud;
  ellipse(ctx, x, y, 46 * scale, 20 * scale);
  ellipse(ctx, x - 30 * scale, y + 6 * scale, 30 * scale, 15 * scale);
  ellipse(ctx, x + 32 * scale, y + 6 * scale, 32 * scale, 16 * scale);
}

function drawHills(ctx, offset, yBase, colour, amplitude) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 16) {
    const wave = Math.sin((x + offset) * 0.006) * amplitude + Math.sin((x + offset) * 0.0016) * amplitude * 1.6;
    ctx.lineTo(x, yBase + wave);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawBackground(ctx, world, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Sun with a slow pulse.
  const pulse = 1 + Math.sin(time * 0.8) * 0.03;
  ctx.fillStyle = PALETTE.sun;
  ellipse(ctx, 1120, 92, 46 * pulse, 46 * pulse);
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ellipse(ctx, 1120, 92, 66 * pulse, 66 * pulse);

  for (const cloud of world.state.clouds) drawCloud(ctx, cloud.x, cloud.y, cloud.scale);

  // A red barn sits far down the field.
  const barnX = 980 - ((world.state.scenery * 0.25) % 1600);
  ctx.fillStyle = PALETTE.barn;
  ctx.fillRect(barnX, 470, 150, 142);
  ctx.fillStyle = PALETTE.barnRoof;
  ctx.beginPath();
  ctx.moveTo(barnX - 12, 472);
  ctx.lineTo(barnX + 75, 420);
  ctx.lineTo(barnX + 162, 472);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.fillRect(barnX + 55, 540, 40, 72);
  ctx.strokeStyle = '#7e2a1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(barnX + 55, 540);
  ctx.lineTo(barnX + 95, 612);
  ctx.moveTo(barnX + 95, 540);
  ctx.lineTo(barnX + 55, 612);
  ctx.stroke();

  drawHills(ctx, world.state.scenery * 0.3, 560, PALETTE.hillFar, 16);
  drawHills(ctx, world.state.scenery * 0.6, 592, PALETTE.hillNear, 12);

  // Ground and a fence line that scrolls past.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
  ctx.fillStyle = PALETTE.fence;
  const spacing = 90;
  const start = -((world.state.scenery * 1) % spacing);
  for (let x = start; x < FIELD.width; x += spacing) {
    ctx.fillRect(x, FIELD.groundY - 34, 8, 34);
  }
  ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 5);
  ctx.fillRect(0, FIELD.groundY - 16, FIELD.width, 5);
}

function drawTurkey(ctx, world, time) {
  const player = world.player;
  const state = world.state;
  const x = player.x;
  const groundTop = FIELD.groundY - player.y;
  const height = player.height;
  const blink = state.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) return;

  const runPhase = state.time * 14;
  const bob = player.grounded ? Math.sin(runPhase) * 2 : 0;
  const bodyY = groundTop - height / 2 + bob;

  // Tail fan, fanned behind.
  for (let index = 0; index < 5; index += 1) {
    const angle = -0.9 + index * 0.45;
    ctx.save();
    ctx.translate(x + 8, bodyY - 6);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.tail[index % PALETTE.tail.length];
    ellipse(ctx, -26, 0, 26, 9);
    ctx.restore();
  }

  // Body, wing, legs.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, x + 32, bodyY, 32, height / 2);
  const wingFlap = player.grounded ? Math.sin(runPhase) * 4 : -10;
  ctx.fillStyle = PALETTE.turkeyWing;
  ellipse(ctx, x + 26, bodyY + 2 + wingFlap * 0.3, 18, 11);
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legSwing = player.grounded ? Math.sin(runPhase) * 8 : 6;
  ctx.beginPath();
  ctx.moveTo(x + 24, groundTop - 4);
  ctx.lineTo(x + 24 + legSwing, groundTop);
  ctx.moveTo(x + 40, groundTop - 4);
  ctx.lineTo(x + 40 - legSwing, groundTop);
  ctx.stroke();

  // Head, beak, wattle, eye — always looking where it runs.
  const headX = x + 56;
  const headY = bodyY - height / 2 - 6;
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, headX, headY, 15, 14);
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(headX + 10, headY - 2);
  ctx.lineTo(headX + 26, headY + 3);
  ctx.lineTo(headX + 10, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ellipse(ctx, headX + 12, headY + 12, 5, 8);
  ctx.fillStyle = '#222';
  ellipse(ctx, headX + 5, headY - 4, 2.5, 2.5);
}

function drawFarmer(ctx, world, time) {
  const state = world.state;
  const x = world.player.x - state.gap - FARMER.width;
  const y = FIELD.groundY;
  const runPhase = time * 16;
  const bob = Math.sin(runPhase) * 2;

  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, x + 38, y - 92 + bob, 30, 8);
  ctx.fillRect(x + 20, y - 108 + bob, 36, 18);
  // Head and beard.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, x + 38, y - 82 + bob, 15, 14);
  ctx.fillStyle = '#e8e0d0';
  ellipse(ctx, x + 38, y - 70 + bob, 12, 7);
  // Body: shirt and overalls, arms pumping.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(x + 22, y - 66 + bob, 32, 34);
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 22, y - 36 + bob, 32, 36);
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const swing = Math.sin(runPhase) * 10;
  ctx.beginPath();
  ctx.moveTo(x + 24, y - 60 + bob);
  ctx.lineTo(x + 8, y - 40 + bob + swing);
  ctx.moveTo(x + 52, y - 60 + bob);
  ctx.lineTo(x + 68, y - 40 + bob - swing);
  ctx.stroke();
  // Legs mid-stride.
  ctx.strokeStyle = '#2f4d6d';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 2);
  ctx.lineTo(x + 30 + swing, y);
  ctx.moveTo(x + 46, y - 2);
  ctx.lineTo(x + 46 - swing, y);
  ctx.stroke();

  // The threat, in words, above his hat.
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.fillText('THE FARMER', x + 38, y - 122 + bob);
}

function drawItem(ctx, item, time) {
  if (item.kind === KIND_FENCE) {
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(item.x, item.y, 8, item.height);
    ctx.fillRect(item.x + item.width - 8, item.y, 8, item.height);
    ctx.fillRect(item.x, item.y + 8, item.width, 7);
    ctx.fillRect(item.x, item.y + 30, item.width, 7);
    return;
  }
  if (item.kind === KIND_HAY) {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2);
    ctx.strokeStyle = '#a87c1e';
    ctx.lineWidth = 3;
    for (let index = 0; index < 3; index += 1) {
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 8 - index * 6, item.height / 2 - 6 - index * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  if (item.kind === KIND_OVEN) {
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, item.x, item.y, item.width, item.height, 8);
    ctx.fill();
    ctx.fillStyle = '#2f333c';
    roundRect(ctx, item.x + 14, item.y + 18, item.width - 28, 34, 5);
    ctx.fill();
    // Flames licking out of the oven mouth, animated.
    for (let index = 0; index < 3; index += 1) {
      const flicker = Math.sin(time * 10 + index * 2.1) * 4;
      ctx.fillStyle = PALETTE.ovenFire[index % PALETTE.ovenFire.length];
      ellipse(ctx, item.x + 22 + index * 20, item.y + 34 + flicker, 9, 13 + flicker * 0.4);
    }
    ctx.fillStyle = '#c9ced6';
    ctx.fillRect(item.x + item.width - 12, item.y - 8, 24, 8);
    return;
  }
  if (item.kind === KIND_KNIFE) {
    ctx.save();
    ctx.translate(item.x + 13, item.y + 32);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(10, -8);
    ctx.lineTo(6, 6);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -6, 4, 12, 22, 4);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (item.kind === KIND_CORN) {
    ctx.save();
    ctx.translate(item.x + 15, item.y + 15);
    ctx.rotate(Math.sin(time * 3 + item.x) * 0.2);
    ctx.fillStyle = PALETTE.corn;
    ellipse(ctx, 0, 0, 9, 14);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    for (let index = -1; index <= 1; index += 1) {
      ctx.beginPath();
      ctx.moveTo(index * 5, -10);
      ctx.lineTo(index * 5, 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#7fb069';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(0, 20);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  if (item.kind === KIND_FEATHER) {
    const glow = 0.6 + Math.sin(time * 5) * 0.4;
    ctx.fillStyle = `rgba(255, 217, 77, ${0.25 * glow})`;
    ellipse(ctx, item.x + 17, item.y + 17, 24, 24);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(item.x + 17, item.y + 17, 7, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(item.x + 10, item.y + 30);
    ctx.lineTo(item.x + 24, item.y + 4);
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  const state = world.state;
  ctx.fillStyle = 'rgba(43, 33, 24, 0.82)';
  roundRect(ctx, 14, 12, 500, 66, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('SCORE ' + Math.floor(state.score), 30, 42);
  ctx.font = 'bold 17px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('LEVEL ' + state.level, 30, 66);

  // Distance to the forest gate.
  const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
  ctx.fillStyle = 'rgba(43, 33, 24, 0.82)';
  roundRect(ctx, 530, 12, 420, 66, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText(Math.floor(state.distance) + ' m / ' + ESCAPE_DISTANCE + ' m to the forest', 546, 36);
  ctx.fillStyle = '#4a3a28';
  roundRect(ctx, 546, 46, 388, 14, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.good;
  roundRect(ctx, 546, 46, 388 * progress, 14, 7);
  ctx.fill();

  // Lives as hearts, and the farmer gap as a warning bar.
  ctx.fillStyle = 'rgba(43, 33, 24, 0.82)';
  roundRect(ctx, 966, 12, 300, 66, 12);
  ctx.fill();
  ctx.font = '22px ' + FONT;
  ctx.textAlign = 'left';
  let hearts = '';
  for (let index = 0; index < 3; index += 1) hearts += index < state.lives ? '♥ ' : '♡ ';
  ctx.fillStyle = state.lives === 1 ? PALETTE.danger : '#ff8fa3';
  ctx.fillText(hearts, 982, 42);
  ctx.font = 'bold 14px ' + FONT;
  ctx.fillStyle = state.gap < 80 ? PALETTE.danger : PALETTE.muted;
  ctx.fillText('FARMER ' + Math.max(0, Math.round(state.gap)) + ' px behind', 982, 66);
}

function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(20, 26, 38, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 84px ' + FONT;
  ctx.fillText('GOBBLE DASH', FIELD.width / 2, 190);
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('A turkey escape game', FIELD.width / 2, 240);
  ctx.font = '21px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 292);
  ctx.fillText('Run 1,200 metres to the forest — dodge the oven and the carving knives,', FIELD.width / 2, 326);
  ctx.fillText('grab the corn, and do not let the farmer catch you.', FIELD.width / 2, 356);

  ctx.fillStyle = 'rgba(43, 33, 24, 0.85)';
  roundRect(ctx, FIELD.width / 2 - 330, 396, 660, 118, 14);
  ctx.fill();
  ctx.font = '19px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('← → or A / D — run    SPACE / ↑ / W — jump    ↓ / S — duck under hay', FIELD.width / 2, 432);
  ctx.fillText('Click also jumps    P — pause    M — mute    R — restart', FIELD.width / 2, 462);
  ctx.fillStyle = PALETTE.good;
  ctx.fillText('Golden feather = +500 points and +1 life', FIELD.width / 2, 492);

  ctx.fillStyle = '#e8a33c';
  roundRect(ctx, FIELD.width / 2 - 150, 544, 300, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('▶  START RUN', FIELD.width / 2, 584);
  if (best > 0) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('Best score: ' + Math.floor(best), FIELD.width / 2, 648);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 26, 38, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 56px ' + FONT;
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.font = '22px ' + FONT;
  ctx.fillText('Press P or click to keep running', FIELD.width / 2, 380);
}

function drawEnd(ctx, world, best) {
  const state = world.state;
  const escaped = state.escaped;
  ctx.fillStyle = escaped ? 'rgba(30, 60, 30, 0.62)' : 'rgba(60, 20, 16, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 72px ' + FONT;
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 250);
  ctx.font = '24px ' + FONT;
  ctx.fillText(
    escaped
      ? 'You made it to the forest. No Thanksgiving dinner for you this year!'
      : state.reason === 'farmer'
        ? 'The farmer grabbed you by the tail feathers…'
        : 'One knife too many — the kitchen wins this time.',
    FIELD.width / 2, 306,
  );
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Score: ' + Math.floor(state.score) + '    Distance: ' + Math.floor(state.distance) + ' m', FIELD.width / 2, 368);
  ctx.font = '20px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Best score: ' + Math.floor(Math.max(best, state.score)), FIELD.width / 2, 406);
  ctx.fillStyle = '#e8a33c';
  roundRect(ctx, FIELD.width / 2 - 150, 448, 300, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText('↻  RUN AGAIN', FIELD.width / 2, 488);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '19px ' + FONT;
  ctx.fillText('Press R or Enter, or click the button', FIELD.width / 2, 548);
}

export function draw(ctx, world, screen, time, best) {
  drawBackground(ctx, world, time);
  for (const item of world.state.items) drawItem(ctx, item, time);
  for (const particle of world.state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.max);
    ctx.fillStyle = particle.colour;
    ellipse(ctx, particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
    drawFarmer(ctx, world, time);
    drawTurkey(ctx, world, time);
  }
  if (screen === SCREEN_TITLE) drawTurkey(ctx, world, time);
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, world);
  if (screen === SCREEN_TITLE) drawTitle(ctx, best);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, best);
}
