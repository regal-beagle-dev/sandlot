import assert from 'node:assert/strict';
import { test } from 'node:test';
import { behindTheMound } from '../site/js/camera.js';
import { BEHIND_THE_PLATE, BOX, FENCE, MOUND, PLATE, PLAYER_TALL, USUAL, ZONE, ofFigure, onFigure, onTheGround, seen, standing, thisFarOut, viewFrom } from '../site/js/field.js';

const near = (actual, expected, within, what) => assert.ok(Math.abs(actual - expected) <= within, `${what}: ${actual} is not near ${expected}`);

test('the plate, the box and the zone keep their sizes against a player', () => {
  near(PLATE.wide / PLAYER_TALL, 1 / 3, 0.03, 'the plate is about a third of a batter');
  assert.equal(BOX.wide, PLAYER_TALL);
  assert.ok(BOX.front - BOX.back >= PLAYER_TALL * 1.5);
  assert.equal(ZONE.wide, PLATE.wide);
  assert.ok(ZONE.low > 0.5 && ZONE.high < PLAYER_TALL * 0.6);
});

test('a thing three times as far from the camera is a third of the size', () => {
  const batter = seen({ x: 0, y: 0, z: 0 });
  const pitcher = seen({ x: 0, y: 0, z: MOUND.z });
  near(batter.size / pitcher.size, 3, 0.05, 'a batter against a pitcher');
  assert.ok(seen({ x: 0, y: 0, z: FENCE.far }).size < pitcher.size / 3);
});

test('the picture has the batter low and large, the pitcher above the plate, and the fence under the sky', () => {
  const feet = seen({ x: -2.2, y: 0, z: 0.7 });
  const head = seen({ x: -2.2, y: PLAYER_TALL, z: 0.7 });
  assert.ok(feet.y > 0.88 && feet.y < 0.98);
  near(feet.y - head.y, 0.41, 0.03, 'a batter is two fifths of the picture tall');
  assert.ok(feet.x < 0.45);

  const mound = seen({ x: 0, y: MOUND.tall, z: MOUND.z });
  const cap = seen({ x: 0, y: MOUND.tall + PLAYER_TALL, z: MOUND.z });
  assert.equal(mound.x, 0.5);
  assert.ok(mound.y < seen({ x: 0, y: ZONE.high, z: ZONE.z }).y);
  // The pitcher's head is on the grass, under the fence, and the fence is under the sky.
  const fence = seen({ x: 0, y: FENCE.tall, z: FENCE.far });
  assert.ok(cap.y > fence.y);
  assert.ok(fence.y > 0.2);
});

test('a wider picture shows more to each side, and nothing changes height', () => {
  const spot = { x: 10, y: 2, z: 60 };
  assert.equal(seen(spot, 4 / 3).y, seen(spot, 16 / 9).y);
  assert.ok(seen(spot, 4 / 3).x > seen(spot, 16 / 9).x);
});

test('a place in the picture is a spot on the ground, and the sky is no spot at all', () => {
  for (const spot of [{ x: -2.2, y: 0, z: 0.7 }, { x: 4, y: 0, z: 30 }, { x: -20, y: 0, z: 150 }]) {
    const found = onTheGround(seen(spot, 1.5), 1.5);
    near(found.x, spot.x, 1e-6, 'across');
    near(found.z, spot.z, 1e-6, 'out');
  }
  assert.equal(onTheGround({ x: 0.5, y: 0.1 }), undefined);
});

test('a figure is put with its feet on its spot, and its hand is a place on the field', () => {
  const spot = { x: 0, y: MOUND.tall, z: MOUND.z };
  const box = standing(spot);
  const feet = seen(spot);
  near(box.left + box.wide / 2, feet.x, 1e-9, 'its middle');
  near(box.top + box.tall * (300 / 320), feet.y, 1e-9, 'its feet');

  const hand = ofFigure(spot, { x: 120 + 62.5, y: 300 - 125 });
  near(hand.x, 1, 1e-9, 'a foot to the right');
  near(hand.y, MOUND.tall + 2, 1e-9, 'two feet up');
  assert.equal(hand.z, MOUND.z);
});

test('a place in the picture is a spot on the strike zone, from behind the plate or from out past the mound', () => {
  const spot = { x: 0.4, y: 1.1, z: ZONE.z };
  for (const camera of [BEHIND_THE_PLATE, behindTheMound(USUAL)]) {
    const { x, y } = seen(spot, 1.7, camera);
    const back = thisFarOut({ x, y }, ZONE.z, 1.7, camera);
    near(back.x, spot.x, 1e-6, 'across');
    near(back.y, spot.y, 1e-6, 'up');
    assert.equal(back.z, ZONE.z);
  }
  // A camera never sees a spot that is behind it.
  assert.equal(thisFarOut({ x: 0.5, y: 0.5 }, -60, 1.7, BEHIND_THE_PLATE), undefined);
});

test('a spot of the field is a place on the canvas of a figure, where the picture has them both', () => {
  const stood = { x: 0, y: 0, z: -2.6 };
  const spot = { x: 0.5, y: 1.2, z: ZONE.z };
  for (const camera of [BEHIND_THE_PLATE, behindTheMound(USUAL)]) {
    const on = onFigure(stood, spot, viewFrom(camera, 1.7), 1.7);
    // The figure's canvas is 240 by 320, put in the picture where it stands.
    const box = standing(stood, 1.7, camera);
    const there = seen(spot, 1.7, camera);
    near(box.left + (on.x / 240) * box.wide, there.x, 1e-9, 'across the picture');
    near(box.top + (on.y / 320) * box.tall, there.y, 1e-9, 'down the picture');
  }
  // A figure's own feet are where its canvas has the ground.
  assert.deepEqual(onFigure(stood, stood, viewFrom(BEHIND_THE_PLATE, 1.7), 1.7), { x: 120, y: 300 });
});
