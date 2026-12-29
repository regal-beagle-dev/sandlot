import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FENCE, farFromHome } from '../site/js/field.js';
import { flown } from '../site/js/flight.js';

const BAT = { x: 0, y: 1.5, z: 1.6 };
// A ball hit this hard, this many degrees up, and this many to the right of second base.
const hit = (speed, loft, spray = 0) => {
  const up = (loft * Math.PI) / 180;
  const round = (spray * Math.PI) / 180;
  return flown(BAT, { x: speed * Math.cos(up) * Math.sin(round), y: speed * Math.sin(up), z: speed * Math.cos(up) * Math.cos(round) });
};

test('a ball starts at the bat and ends on the ground', () => {
  const ball = hit(80, 20);
  assert.deepEqual(ball.at(0), BAT);
  assert.equal(ball.at(ball.lasts).y, 0);
  assert.deepEqual(ball.at(ball.lasts + 5), ball.at(ball.lasts));
  assert.ok(ball.at(ball.lasts / 3).y > BAT.y);
});

test('hit as hard as can be and well up, it is over the fence', () => {
  const gone = hit(108, 28);
  assert.equal(gone.kind, 'homer');
  assert.ok(gone.far > FENCE.far);
  assert.ok(gone.high > FENCE.tall * 4);
});

test('the fence stops a ball that doesn’t clear it', () => {
  const off = hit(108, 9);
  assert.notEqual(off.kind, 'homer');
  assert.ok(farFromHome(off.rests) <= FENCE.far + 2);
});

test('a ball is called by how it went: on the ground, on a line, or in the air', () => {
  const ground = hit(60, -4);
  assert.equal(ground.kind, 'grounder');
  // A ball on the ground is measured to where it stops, which is further than where it first lands.
  assert.ok(ground.far > farFromHome(ground.lands) + 20);

  const line = hit(85, 12);
  assert.equal(line.kind, 'liner');
  assert.ok(line.high <= 14);
  assert.equal(line.far, Math.round(farFromHome(line.lands)));

  const fly = hit(85, 35);
  assert.equal(fly.kind, 'fly');
  assert.ok(fly.high > 14 && fly.far > line.far);

  assert.equal(hit(70, 66).kind, 'pop');
});

test('outside the lines it is foul, in the air or on the ground, and no home run', () => {
  assert.equal(hit(85, 30, 60).kind, 'foul');
  assert.equal(hit(85, 30, -60).kind, 'foul');
  assert.equal(hit(60, -4, 55).kind, 'foul');
  assert.equal(hit(108, 28, 50).kind, 'foul');
  assert.equal(hit(85, 30, 40).kind, 'fly');
});

test('harder goes further, and nothing is followed forever', () => {
  assert.ok(hit(95, 25).far > hit(75, 25).far);
  for (const loft of [-10, 0, 15, 45, 70]) {
    const ball = hit(108, loft, 70);
    assert.ok(ball.lasts < 9.1);
    assert.ok(farFromHome(ball.rests) < FENCE.far * 1.7);
  }
});
