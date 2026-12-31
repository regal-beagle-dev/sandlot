import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BEHIND_THE_PLATE, behindTheMound, between, following, turned } from '../site/js/camera.js';
import { FENCE, PLAYER_TALL, ZONE, horizonFor, laidOut, onTheGround, seen, viewFrom } from '../site/js/field.js';
import { PARKS } from '../site/js/parks.js';

const near = (actual, expected, within, what) => assert.ok(Math.abs(actual - expected) <= within, `${what}: ${actual} is not near ${expected}`);

test('the camera that follows a ball has it in the middle, wherever it is', () => {
  for (const ball of [{ x: 0, y: 0, z: 60 }, { x: -90, y: 0, z: 120 }, { x: 110, y: 40, z: 150 }, { x: 30, y: 12, z: FENCE.far }]) {
    const camera = following(ball);
    const at = seen(ball, 16 / 9, camera);
    near(at.x, 0.5, 1e-9, 'across');
    assert.ok(at.y > 0.15 && at.y <= 0.6 + 1e-9, `down the picture: ${at.y}`);
    // Its shadow is in the picture too.
    const shadow = seen({ ...ball, y: 0 }, 16 / 9, camera);
    assert.ok(shadow.y > at.y - 1e-9 && shadow.y < 0.95);
  }
});

test('it shows about as much of the field around the ball however far away the ball is', () => {
  const tall = (ball) => 1 / seen(ball, 16 / 9, following(ball)).size;
  near(tall({ x: 0, y: 0, z: 50 }), 90, 3, 'close in');
  near(tall({ x: -80, y: 0, z: 170 }), 90, 3, 'far out');
  assert.ok(tall({ x: 0, y: 50, z: 120 }) > 110);
});

test('the whole field is in front of it, so nothing is drawn inside out', () => {
  const corners = [{ x: 0, y: 0, z: 0 }, { x: 141, y: 0, z: 141 }, { x: -141, y: 0, z: 141 }, { x: 0, y: 0, z: FENCE.far }];
  for (const ball of [{ x: -140, y: 0, z: 140 }, { x: 140, y: 0, z: 140 }, { x: 0, y: 0, z: 30 }]) {
    for (const corner of corners) assert.ok(viewFrom(following(ball)).deep(corner) > 5);
  }
});

test('a camera turns toward where it wants to be a little at a time, and gets there', () => {
  const wanted = following({ x: 60, y: 20, z: 140 });
  assert.deepEqual(turned(BEHIND_THE_PLATE, wanted, 0), BEHIND_THE_PLATE);
  const soon = turned(BEHIND_THE_PLATE, wanted, 1 / 60);
  assert.ok(soon.at.y > BEHIND_THE_PLATE.at.y && soon.at.y < BEHIND_THE_PLATE.at.y + 4);
  let camera = BEHIND_THE_PLATE;
  for (let frame = 0; frame < 180; frame += 1) camera = turned(camera, wanted, 1 / 60);
  near(camera.at.y, wanted.at.y, 0.01, 'up');
  near(camera.aim.x, wanted.aim.x, 0.01, 'looking at');
  near(camera.focal, wanted.focal, 0.01, 'lens');
  assert.deepEqual(between(BEHIND_THE_PLATE, wanted, 1), wanted);
});

test('the horizon is level and where the far ground is, for any camera', () => {
  for (const camera of [BEHIND_THE_PLATE, following({ x: -100, y: 0, z: 100 }), following({ x: 20, y: 60, z: 180 })]) {
    const far = seen({ x: camera.aim.x * 5000, y: 0, z: camera.aim.z * 5000 + 1e6 }, 16 / 9, camera);
    near(horizonFor(camera), seen({ x: (camera.aim.x - camera.at.x) * 1e5, y: 0, z: (camera.aim.z - camera.at.z) * 1e5 }, 16 / 9, camera).y, 1e-3, 'straight ahead');
    assert.ok(Number.isFinite(far.y));
    const back = onTheGround(seen({ x: 12, y: 0, z: 70 }, 1.6, camera), 1.6, camera);
    near(back.x, 12, 1e-6, 'across');
    near(back.z, 70, 1e-6, 'out');
  }
});

test('from out past the mound the pitcher is in the near corner and the zone is big enough to aim at', () => {
  for (const park of PARKS) {
    const field = laidOut(park);
    const camera = behindTheMound(field);
    const view = viewFrom(camera, 16 / 9);
    const feet = view.seen({ x: 0, y: field.mound.tall, z: field.mound.z });
    const head = view.seen({ x: 0, y: field.mound.tall + PLAYER_TALL, z: field.mound.z });
    const top = view.seen({ x: 0, y: ZONE.high, z: ZONE.z });
    const bottom = view.seen({ x: 0, y: ZONE.low, z: ZONE.z });
    // All of the pitcher is in the picture, to the left of the plate and nearer than it.
    assert.ok(feet.y < 1 && head.y > 0.15, `${park.name}: the pitcher is in the picture`);
    assert.ok(feet.x < top.x - 0.12 && feet.x > 0.1, `${park.name}: the pitcher is to the left`);
    assert.ok(feet.size > top.size, `${park.name}: the pitcher is nearer`);
    // The zone is near the middle, and a tenth of the picture tall or more.
    near(top.x, 0.5, 0.02, 'the zone is in the middle');
    assert.ok(bottom.y - top.y >= 0.1, `${park.name}: the zone is ${bottom.y - top.y} of the picture tall`);
    assert.ok(top.y > 0.2 && bottom.y < 0.6);
    // The camera looks back in at the plate, so the first-base side is on its left.
    assert.ok(view.seen({ x: 3, y: 0, z: 0 }).x < view.seen({ x: -3, y: 0, z: 0 }).x);
  }
});
