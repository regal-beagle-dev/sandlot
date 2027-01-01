import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASES } from '../site/js/field.js';
import { AROUND, RUNS, pastFirst, ranTo } from '../site/js/running.js';

test('the bases are sixty feet apart, in the order they are run', () => {
  for (let base = 0; base < 4; base += 1) {
    const [from, to] = [AROUND[base], AROUND[base + 1]];
    assert.ok(Math.abs(Math.hypot(to.x - from.x, to.z - from.z) - BASES) < 1e-9);
  }
  assert.ok(AROUND[1].x > 0 && AROUND[3].x < 0);
  assert.deepEqual(AROUND[4], AROUND[0]);
});

test('a runner starts where they batted, heads for first, and stops there on a single', () => {
  const box = { x: -2.2, y: 0, z: 0.7 };
  assert.deepEqual(ranTo(0, 1, box), { spot: box, heading: 'right', there: false });
  const half = ranTo(BASES / 2, 1, box);
  assert.ok(half.spot.x > box.x && half.spot.x < AROUND[1].x && !half.there);
  assert.deepEqual(ranTo(BASES, 1, box), { spot: AROUND[1], heading: 'right', there: true });
  assert.deepEqual(ranTo(BASES * 3, 1, box).spot, AROUND[1]);
  assert.ok(BASES / RUNS > 3 && BASES / RUNS < 4.5);
});

test('a home run goes all the way round, turning left at first', () => {
  assert.equal(ranTo(BASES * 1.5, 4).heading, 'left');
  assert.equal(ranTo(BASES * 2.5, 4).heading, 'left');
  assert.equal(ranTo(BASES * 3.5, 4).heading, 'right');
  const second = ranTo(BASES * 2, 4).spot;
  assert.ok(Math.abs(second.x - AROUND[2].x) < 1e-9 && Math.abs(second.z - AROUND[2].z) < 1e-9);
  assert.deepEqual(ranTo(BASES * 4, 4), { spot: AROUND[4], heading: 'right', there: true });
  assert.equal(ranTo(BASES * 3.9, 4).there, false);
  assert.equal(ranTo(0, 0).there, true);
});

test('a runner who was on base starts from it', () => {
  assert.deepEqual(ranTo(0, 1, undefined, 2), { spot: AROUND[2], heading: 'left', there: false });
  assert.deepEqual(ranTo(BASES, 1, undefined, 2), { spot: AROUND[3], heading: 'left', there: true });
  const home = ranTo(BASES * 2, 2, undefined, 2);
  assert.deepEqual([home.spot, home.there], [AROUND[4], true]);
  assert.equal(ranTo(BASES * 1.5, 2, undefined, 2).heading, 'right');
  // One who stays is where they were.
  assert.deepEqual(ranTo(40, 0, undefined, 3), { spot: AROUND[3], heading: 'right', there: true });
});

test('a batter who only goes to first runs on through it, slowing, and walks back if they were safe', () => {
  // As they get there they are still running, as fast as they came.
  assert.deepEqual(pastFirst(0), { far: 0, doing: 'right' });
  const step = 0.01;
  assert.ok(Math.abs(pastFirst(step).far / step - RUNS) < 1);
  // They slow all the way, never go back while they are still running, and pull up a few
  // feet past the base.
  let before = pastFirst(0);
  let stopped;
  for (let seconds = step; seconds < 3; seconds += step) {
    const now = pastFirst(seconds);
    if (now.doing !== 'right') {
      stopped ??= { seconds, far: before.far };
      continue;
    }
    assert.equal(stopped, undefined);
    assert.ok(now.far >= before.far);
    assert.ok(now.far - before.far <= RUNS * step + 1e-9);
    before = now;
  }
  assert.ok(stopped.far > 4 && stopped.far < 9, `${stopped.far}`);
  assert.ok(stopped.seconds > 0.5 && stopped.seconds < 1, `${stopped.seconds}`);
  // Safe, they stand a moment, walk back toward home, which is to the left, and wait on the base.
  assert.equal(pastFirst(stopped.seconds + 0.02).doing, 'waiting');
  const back = pastFirst(stopped.seconds + 0.5);
  assert.equal(back.doing, 'back-left');
  assert.ok(back.far > 0 && back.far < stopped.far);
  assert.deepEqual(pastFirst(3), { far: 0, doing: 'waiting' });
  // All of it inside the moment a play takes to be called and the next pitch to come.
  assert.equal(pastFirst(1.75).far, 0);
});

test('a batter who was out at first pulls up past it and stays there', () => {
  const stops = pastFirst(0.9, RUNS, true);
  assert.equal(stops.doing, 'out');
  assert.deepEqual(pastFirst(5, RUNS, true), stops);
  assert.equal(pastFirst(0.3, RUNS, true).doing, 'right');
  // A slower runner pulls up in the same few feet.
  assert.equal(pastFirst(5, 12, true).far, stops.far);
});
