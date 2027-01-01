import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AHEAD, Glide, QUICK, drawnTo } from '../site/js/glide.js';

const STEP = 1 / 60;

test('somebody drawn toward a spot gets there, and never goes past it, however long the step', () => {
  for (const seconds of [STEP, 0.05, 0.2, 1, 30]) {
    let at = { x: 0, z: 0, vx: 0, vz: 0 };
    let furthest = 0;
    for (let gone = 0; gone < 3; gone += seconds) {
      at = drawnTo(at, { x: 10, z: -4 }, seconds);
      furthest = Math.max(furthest, at.x);
      assert.ok(at.x <= 10 + 1e-9 && at.z >= -4 - 1e-9, `${seconds}: ${at.x}, ${at.z}`);
    }
    assert.ok(Math.abs(at.x - 10) < 0.01 && Math.abs(at.z + 4) < 0.01, `${seconds}: ${at.x}, ${at.z}`);
    assert.ok(furthest <= 10 + 1e-9);
  }
});

test('the answer is the same in one long step or many short ones', () => {
  let short = { x: 0, z: 0, vx: 3, vz: 0 };
  for (let step = 0; step < 30; step += 1) short = drawnTo(short, { x: 6, z: 2 }, 0.01);
  const long = drawnTo({ x: 0, z: 0, vx: 3, vz: 0 }, { x: 6, z: 2 }, 0.3);
  for (const part of ['x', 'z', 'vx', 'vz']) assert.ok(Math.abs(short[part] - long[part]) < 1e-9, part);
});

// Somebody a play has running in a straight line at a steady speed, from when it says.
const running = (speed, from, until) => (seconds) => ({ x: speed * Math.min(Math.max(0, seconds - from), until - from), z: 0 });

test('whoever sets off gathers speed, and is no faster than the play has them for more than a moment', () => {
  const glide = new Glide();
  const wanted = running(14, 0.5, 3);
  let fastest = 0;
  const speeds = [];
  for (let seconds = 0; seconds <= 2; seconds += STEP) {
    glide.to(wanted(seconds + AHEAD), seconds);
    speeds.push(glide.speed);
    fastest = Math.max(fastest, glide.speed);
  }
  // Still to begin with, and not at full speed in the first step they take.
  assert.equal(speeds[0], 0);
  const first = speeds.findIndex((speed) => speed > 0);
  assert.ok(speeds[first] < 14 * 0.3, `${speeds[first]}`);
  for (let step = first + 1; step < first + 6; step += 1) assert.ok(speeds[step] > speeds[step - 1]);
  // Then as fast as the play says, and never more.
  assert.ok(Math.abs(speeds.at(-1) - 14) < 0.1, `${speeds.at(-1)}`);
  assert.ok(fastest <= 14 + 1e-6, `${fastest}`);
});

test('asked where they will be a moment ahead, they are where the play has them now, and there on time', () => {
  const glide = new Glide();
  const wanted = running(14, 0.5, 2.5);
  let worst = 0;
  for (let seconds = 0; seconds <= 4; seconds += STEP) {
    const at = glide.to(wanted(seconds + AHEAD), seconds);
    // Once they are up to speed they are not a step behind.
    if (seconds > 1 && seconds < 2.2) worst = Math.max(worst, Math.abs(at.x - wanted(seconds).x));
    // When the play has them there, they are all but there, and slowing.
    if (Math.abs(seconds - 2.5) < STEP / 2) {
      assert.ok(wanted(seconds).x - at.x < 0.8, `${wanted(seconds).x - at.x} short`);
      assert.ok(glide.speed < 14 * 0.6, `${glide.speed}`);
    }
  }
  assert.ok(worst < 0.2, `${worst} behind`);
  assert.ok(glide.speed < 0.01);
  assert.ok(Math.abs(glide.spot.x - 28) < 0.01);
});

test('a corner is rounded, not turned on the spot', () => {
  const glide = new Glide();
  // Along one way, and then square to it.
  const wanted = (seconds) => (seconds < 1 ? { x: 14 * seconds, z: 0 } : { x: 14, z: 14 * (seconds - 1) });
  let cut = 0;
  for (let seconds = 0.5; seconds <= 2; seconds += STEP) {
    const at = glide.to(wanted(seconds + AHEAD), seconds);
    // How far inside the corner they are, when they are short of it both ways.
    if (at.x < 14 && at.z > 0) cut = Math.max(cut, Math.min(14 - at.x, at.z));
  }
  assert.ok(cut > 0.2 && cut < 2.5, `${cut}`);
});

test('the first time, when the clock goes back, and after a long time away, they are simply there', () => {
  const glide = new Glide();
  assert.deepEqual(glide.to({ x: 3, z: 4 }, 7), { x: 3, z: 4, vx: 0, vz: 0 });
  assert.equal(glide.speed, 0);
  glide.to({ x: 9, z: 4 }, 7 + STEP);
  assert.ok(glide.spot.x > 3 && glide.spot.x < 9);
  // Another play, with a clock of its own that starts again.
  assert.deepEqual(glide.to({ x: 50, z: 50 }, 0), { x: 50, z: 50, vx: 0, vz: 0 });
  assert.deepEqual(glide.to({ x: -5, z: 1 }, 2), { x: -5, z: 1, vx: 0, vz: 0 });
  glide.rest();
  assert.equal(glide.heading, undefined);
  assert.deepEqual(glide.to({ x: 1, z: 1 }, 2 + STEP), { x: 1, z: 1, vx: 0, vz: 0 });
});

test('which way they are going is ahead of where they are', () => {
  const glide = new Glide();
  glide.to({ x: 0, z: 0 }, 0);
  for (let seconds = STEP; seconds < 0.5; seconds += STEP) glide.to({ x: -20, z: 0 }, seconds);
  assert.ok(glide.heading.x < glide.spot.x);
  assert.equal(glide.heading.z, glide.spot.z);
  assert.ok(AHEAD > 0 && AHEAD === 2 / QUICK);
});
