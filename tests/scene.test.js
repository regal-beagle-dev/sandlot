import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inFront } from '../site/js/scene.js';

// A camera at the middle of everything looking straight out: how far out a spot is, is how
// far in front of it the spot is.
const deep = (spot) => spot.z;
const at = (z, x = 0) => ({ x, y: 0, z });

test('what is in front of the camera is drawn as it is', () => {
  const shape = [at(10, -5), at(10, 5), at(40, 0)];
  assert.deepEqual(inFront(shape, deep, true), shape);
  assert.deepEqual(inFront(shape, deep, false), shape);
});

test('what is behind the camera isn’t drawn at all', () => {
  assert.deepEqual(inFront([at(-10), at(-20, 4), at(-3)], deep, true), []);
  assert.deepEqual(inFront([at(-10), at(-20)], deep, false), []);
});

test('a shape that goes behind the camera is cut where it does', () => {
  const cut = inFront([at(-10, -8), at(30, -8), at(30, 8), at(-10, 8)], deep, true);
  assert.equal(cut.length, 4);
  assert.ok(cut.every((spot) => spot.z >= 1.5 - 1e-9));
  // The two new corners are on the same sides the old ones were.
  assert.deepEqual(cut.map((spot) => spot.x).sort((a, b) => a - b), [-8, -8, 8, 8]);

  const line = inFront([at(-20, 2), at(20, 2)], deep, false);
  assert.equal(line.length, 2);
  assert.ok(Math.abs(line[0].z - 1.5) < 1e-9 && line[1].z === 20);
});
