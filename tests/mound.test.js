import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONE } from '../site/js/field.js';
import { MIDDLE, SWEEP, YELLOW, edgeOf, goesTo, greenFor, inTheZone, markerAt, stoppedAt } from '../site/js/mound.js';
import { chances } from './chance.js';

const CORNER = { x: ZONE.wide / 2, y: ZONE.low, z: ZONE.z };
const inside = ({ x, y }) => Math.abs(x) <= ZONE.wide / 2 + 1e-9 && y >= ZONE.low - 1e-9 && y <= ZONE.high + 1e-9;

test('a pitcher aims inside the zone, however far out they point', () => {
  assert.deepEqual(inTheZone({ x: 9, y: -4 }), { x: ZONE.wide / 2, y: ZONE.low, z: ZONE.z });
  assert.deepEqual(inTheZone({ x: 0.2, y: 1.5 }), { x: 0.2, y: 1.5, z: ZONE.z });
  assert.deepEqual(inTheZone(MIDDLE), MIDDLE);
});

test('the middle of the zone is no edge at all, and a corner is all of one', () => {
  assert.equal(edgeOf(MIDDLE), 0);
  assert.equal(edgeOf(CORNER), 1);
  const alongAnEdge = edgeOf({ x: ZONE.wide / 2, y: MIDDLE.y });
  assert.ok(alongAnEdge > 0.5 && alongAnEdge < 1);
});

test('the green is biggest for a fastball in the middle, and smaller for a curve, a corner or less skill', () => {
  assert.ok(greenFor('fastball') > greenFor('changeup'));
  assert.ok(greenFor('changeup') > greenFor('curve'));
  assert.ok(greenFor('fastball', CORNER) < greenFor('fastball', MIDDLE));
  assert.ok(greenFor('curve', MIDDLE, 0.9) > greenFor('curve', MIDDLE, 0.5));
  assert.ok(greenFor('curve', MIDDLE, 0.1) < greenFor('curve', MIDDLE, 0.5));
  // There is always some of it, and always some red at each end.
  assert.ok(greenFor('curve', CORNER, 0) > 0.05);
  assert.ok(greenFor('fastball', MIDDLE, 1) / 2 + YELLOW < 0.5);
});

test('the marker goes along the meter and back, once', () => {
  assert.equal(markerAt(0), 0);
  assert.equal(markerAt(SWEEP / 2), 0.5);
  assert.equal(markerAt(SWEEP), 1);
  assert.equal(markerAt(SWEEP * 1.5), 0.5);
  assert.equal(markerAt(SWEEP * 2), undefined);
  assert.equal(markerAt(-50), 0);
});

test('stopped in the middle it is green, a little out yellow, further out red, and red if never stopped', () => {
  const green = 0.3;
  assert.equal(stoppedAt(0.5, green), 'green');
  assert.equal(stoppedAt(0.36, green), 'green');
  assert.equal(stoppedAt(0.64, green), 'green');
  assert.equal(stoppedAt(0.3, green), 'yellow');
  assert.equal(stoppedAt(0.72, green), 'yellow');
  assert.equal(stoppedAt(0.1, green), 'red');
  assert.equal(stoppedAt(0.95, green), 'red');
  assert.equal(stoppedAt(undefined, green), 'red');
});

test('a pitch in the green goes where it was aimed, a changeup under it and a curve further under', () => {
  const aim = { x: 0.3, y: 1.9, z: ZONE.z };
  const even = () => 0.5;
  assert.deepEqual(goesTo(aim, 'fastball', 'green', even), aim);
  const changeup = goesTo(aim, 'changeup', 'green', even);
  const curve = goesTo(aim, 'curve', 'green', even);
  assert.equal(changeup.x, aim.x);
  assert.ok(changeup.y < aim.y && changeup.y > aim.y - 0.4);
  assert.ok(curve.y < changeup.y);
  // In the green it is never far off, and in the yellow it can be.
  const chance = chances(3);
  let furthest = { green: 0, yellow: 0 };
  for (let pitch = 0; pitch < 400; pitch += 1) {
    for (const made of ['green', 'yellow']) {
      const went = goesTo(MIDDLE, 'fastball', made, chance);
      furthest[made] = Math.max(furthest[made], Math.hypot(went.x - MIDDLE.x, went.y - MIDDLE.y));
    }
  }
  assert.ok(furthest.green < 0.1);
  assert.ok(furthest.yellow > 0.3 && furthest.yellow < 0.65);
});

test('a pitch in the red is a fat one: over the middle, belt high or a little up, wherever it was aimed', () => {
  const chance = chances(5);
  for (let pitch = 0; pitch < 300; pitch += 1) {
    const went = goesTo(CORNER, 'curve', 'red', chance);
    assert.ok(Math.abs(went.x) <= 0.16);
    assert.ok(went.y >= MIDDLE.y && went.y <= MIDDLE.y + 0.41);
  }
});

test('no pitch is a ball, whatever it was and wherever it was aimed', () => {
  const chance = chances(7);
  for (let pitch = 0; pitch < 600; pitch += 1) {
    const aim = inTheZone({ x: (chance() - 0.5) * 3, y: chance() * 3 });
    for (const kind of ['fastball', 'changeup', 'curve']) {
      for (const made of ['green', 'yellow', 'red']) assert.ok(inside(goesTo(aim, kind, made, chance)));
    }
  }
});
