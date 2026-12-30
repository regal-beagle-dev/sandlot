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

test('a ball that doesn’t clear the fence comes back off it and ends on the ground', () => {
  for (const loft of [5, 9, 13]) {
    const off = hit(108, loft);
    assert.notEqual(off.kind, 'homer');
    assert.ok(farFromHome(off.rests) <= FENCE.far + 0.5, `${loft} degrees up rests inside the fence`);
    assert.equal(off.at(off.lasts).y, 0, `${loft} degrees up ends on the ground`);
  }
  // One that reaches it on the fly has come back in from it.
  const banged = hit(108, 13);
  assert.ok(farFromHome(banged.rests) < FENCE.far - 3);
});

test('a ball that comes down hard nearly stops, and one that skims keeps going', () => {
  const dropped = hit(80, 60);
  const skimmed = hit(80, 10);
  // How far it went on after it first came down.
  const on = (ball) => farFromHome(ball.rests) - farFromHome(ball.lands);
  assert.ok(on(dropped) < 25, `a high one rolled on ${on(dropped)} feet`);
  assert.ok(on(skimmed) > 40, `a low one rolled on ${on(skimmed)} feet`);
  // And nothing bounces back up as high as it fell from.
  let highestAfter = 0;
  for (let at = dropped.downAfter + 0.05; at <= dropped.lasts; at += 0.02) {
    highestAfter = Math.max(highestAfter, dropped.at(at).y);
  }
  assert.equal(dropped.at(dropped.lasts).y, 0);
  assert.ok(highestAfter < dropped.high * 0.2, `it bounced ${highestAfter} feet after falling from ${dropped.high}`);
  assert.ok(dropped.downAfter > 2 && dropped.downAfter < dropped.lasts);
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
