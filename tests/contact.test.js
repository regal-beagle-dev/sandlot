import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOX, ZONE } from '../site/js/field.js';
import { SPEEDS } from '../site/js/pitch.js';
import { REACH, inTheBox, sideOf, swung, timingOf, usualSpot } from '../site/js/contact.js';
import { chances } from './chance.js';

const MIDDLE = { x: 0, y: (ZONE.low + ZONE.high) / 2, z: ZONE.z };
const swing = (some, chance = chances()) => swung({ early: 0, ball: MIDDLE, batter: usualSpot('right'), hand: 'right', ...some }, chance);

test('a right-hander stands to the left of the plate as the catcher sees it, a reach from its middle', () => {
  assert.equal(sideOf('right'), -1);
  assert.equal(sideOf('left'), 1);
  assert.equal(usualSpot('right').x, -REACH);
  assert.equal(usualSpot('left').x, REACH);
  assert.ok(REACH > BOX.near && REACH < BOX.near + BOX.wide);
});

test('a batter can move about their own box, and no further', () => {
  assert.deepEqual(inTheBox(usualSpot('left'), 'left'), usualSpot('left'));
  const crowding = inTheBox({ x: 0, z: 0.7 }, 'right');
  assert.ok(crowding.x < -BOX.near && crowding.x > -REACH);
  const away = inTheBox({ x: -30, z: 40 }, 'right');
  assert.ok(away.x > -(BOX.near + BOX.wide) && away.z < BOX.front);
  // Dragged across the plate, they stay on their own side of it, as near as the box lets them.
  assert.deepEqual(inTheBox({ x: 3, z: 0.7 }, 'right'), crowding);
  assert.equal(inTheBox({ x: -3, z: 0.7 }, 'left').x, -crowding.x);
});

test('a swing on time hits it square, and the further out the timing the less of it', () => {
  const dead = swing({ early: 0 });
  assert.equal(dead.kind, 'hit');
  assert.equal(dead.timing, 'just right');
  assert.equal(dead.square, 1);

  const off = swing({ early: -90 });
  assert.equal(off.kind, 'hit');
  assert.equal(off.timing, 'a little early');
  assert.ok(off.square < 0.8);

  assert.ok(swing({ early: 150 }).square <= 0.3);
  assert.deepEqual(swing({ early: -300 }), { kind: 'missed', timing: 'too early', why: 'early' });
  assert.deepEqual(swing({ early: 300 }), { kind: 'missed', timing: 'too late', why: 'late' });
});

test('early is pulled and late goes the other way, whichever side the batter is on', () => {
  const always = () => 0.5;
  assert.ok(swing({ early: -80 }, always).spray < -20);
  assert.ok(swing({ early: 80 }, always).spray > 20);
  const lefty = { batter: usualSpot('left'), hand: 'left' };
  assert.ok(swing({ ...lefty, early: -80 }, always).spray > 20);
  assert.ok(swing({ ...lefty, early: 80 }, always).spray < -20);
  assert.ok(Math.abs(swing({ early: 0 }, always).spray) < 1);
});

test('a slower pitch leaves more room, and a faster one less', () => {
  assert.equal(timingOf(55, SPEEDS.slow), 'just right');
  assert.equal(timingOf(55, SPEEDS.medium), 'a little late');
  assert.equal(swing({ early: 190, takes: SPEEDS.slow }).kind, 'hit');
  assert.equal(swing({ early: 190, takes: SPEEDS.medium }).kind, 'missed');
  assert.equal(swing({ early: 150, takes: SPEEDS.fast }).kind, 'missed');
});

test('a low pitch is hit on the ground and a high one in the air', () => {
  const always = () => 0.5;
  const low = swing({ ball: { ...MIDDLE, y: ZONE.low } }, always);
  const high = swing({ ball: { ...MIDDLE, y: ZONE.high } }, always);
  assert.ok(low.loft < 8);
  assert.ok(high.loft > 25);
  assert.ok(high.velocity.y > low.velocity.y);
  assert.ok(high.velocity.z > 0 && low.velocity.z > 0);
});

test('where the batter stands decides what the bat can reach', () => {
  const outside = { ...MIDDLE, x: ZONE.wide / 2 };
  const inside = { ...MIDDLE, x: -ZONE.wide / 2 };
  // From the usual spot both edges are hit, but not square.
  assert.ok(swing({ ball: outside }).square < 1);
  assert.ok(swing({ ball: inside }).square < 1);
  // A step toward the plate puts the fat of the bat on the outside pitch.
  const closer = { x: -REACH + ZONE.wide / 2, y: 0, z: 0.7 };
  assert.equal(swing({ ball: outside, batter: closer }).square, 1);
  // From the far side of the box the outside pitch is out of reach.
  const far = inTheBox({ x: -30, z: 0.7 }, 'right');
  assert.deepEqual(swing({ ball: outside, batter: far }), { kind: 'missed', timing: 'just right', why: 'reach' });
});

test('the same swing never leaves the bat quite the same, and never faster than the hardest', () => {
  const chance = chances(11);
  const speeds = Array.from({ length: 200 }, () => swing({}, chance).speed);
  assert.ok(new Set(speeds.map((speed) => Math.round(speed))).size > 5);
  assert.ok(Math.max(...speeds) <= 108);
  assert.ok(Math.min(...speeds) > 80);
});

test('a batter with more of an eye has more room, and one with more pop hits it harder', () => {
  const swing = { ball: { x: 0, y: 1.45 }, batter: usualSpot('right'), hand: 'right' };
  // A swing that is too far out for most is still a piece of it for a batter with a good eye.
  assert.equal(swung({ ...swing, early: 175 }).kind, 'missed');
  assert.equal(swung({ ...swing, early: 175, eye: 1.16 }).kind, 'hit');
  assert.equal(swung({ ...swing, early: 150 }).kind, 'hit');
  assert.equal(swung({ ...swing, early: 150, eye: 0.84 }).kind, 'missed');
  assert.equal(timingOf(50), 'a little late');
  assert.equal(timingOf(50, undefined, 1.16), 'just right');
  // The same swing, by the same chances, leaves the bat that much faster.
  const usual = swung({ ...swing, early: 0 }, chances(3));
  const strong = swung({ ...swing, early: 0, pop: 1.1 }, chances(3));
  assert.ok(Math.abs(strong.speed / usual.speed - 1.1) < 1e-9);
  assert.equal(strong.loft, usual.loft);
});
