import assert from 'node:assert/strict';
import { test } from 'node:test';
import { following } from '../site/js/camera.js';
import { laidOut, viewFrom } from '../site/js/field.js';
import { parkCalled } from '../site/js/parks.js';
import { inFront, within } from '../site/js/scene.js';
import { drawn } from '../site/js/scenery.js';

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

test('a place in a picture is inside a shape or it isn’t', () => {
  const square = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }];
  assert.equal(within({ x: 2, y: 2 }, square), true);
  assert.equal(within({ x: 5, y: 2 }, square), false);
  assert.equal(within({ x: 2, y: -1 }, square), false);
  // Whichever way round its corners are said, and for a shape that isn't square.
  assert.equal(within({ x: 2, y: 2 }, [...square].reverse()), true);
  const leaning = [{ x: 0, y: 0 }, { x: 6, y: 1 }, { x: 8, y: 5 }, { x: 1, y: 3 }];
  assert.equal(within({ x: 4, y: 2 }, leaning), true);
  assert.equal(within({ x: 0.5, y: 2.9 }, leaning), false);
});

test('a ball on the ground by a dugout is behind its roof from the seat up high, and one in the field isn’t', () => {
  for (const id of ['the-barn', 'travis-field']) {
    const field = laidOut(parkCalled(id));
    const roofs = drawn(field).filter((piece) => piece.hides);
    assert.equal(roofs.length, parkCalled(id).things.filter((thing) => thing.kind === 'dugout').length, id);
    const dugout = parkCalled(id).things.find((thing) => thing.kind === 'dugout' && thing.line < 0);
    // Under the middle of the third base dugout, and a foul ground ball rolling through there.
    const far = (dugout.from + dugout.to) / 2;
    const off = dugout.out + 4;
    const under = { x: (-far - off) * Math.SQRT1_2, y: 0, z: (far - off) * Math.SQRT1_2 };
    const view = viewFrom(following(under), 16 / 9);
    const covered = (spot) => roofs.some((roof) => spot.y < Math.min(...roof.area.map((each) => each.y)) && within(view.seen(spot), roof.area.map((each) => view.seen(each))));
    assert.equal(covered(under), true, id);
    // The same ball up over the roof is in front of it, and so is one out on the infield or at the plate.
    assert.equal(covered({ ...under, y: 20 }), false, id);
    assert.equal(covered({ x: 0, y: 0, z: field.mound.z }), false, id);
    assert.equal(covered({ x: 0, y: 0, z: 0 }), false, id);
    assert.equal(covered({ x: -field.around[1].x, y: 0, z: field.around[1].z }), false, `${id}: third base`);
  }
});
