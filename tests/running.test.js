import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASES } from '../site/js/field.js';
import { AROUND, RUNS, ranTo } from '../site/js/running.js';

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
