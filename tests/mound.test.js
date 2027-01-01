import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONE } from '../site/js/field.js';
import { MIDDLE, SWEEP, YELLOW, edgeOf, goesTo, greenFor, inTheZone, markerAt, outside, stoppedAt } from '../site/js/mound.js';
import { chances } from './chance.js';

const CORNER = { x: ZONE.wide / 2, y: ZONE.low, z: ZONE.z };
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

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

test('a pitch that only clips the zone is a strike, and one further out is that much of a ball', () => {
  assert.equal(outside(MIDDLE), 0);
  assert.equal(outside(CORNER), 0);
  assert.equal(outside({ x: ZONE.wide / 2 + 0.1, y: ZONE.low - 0.1 }), 0);
  near(outside({ x: ZONE.wide / 2 + 0.42, y: MIDDLE.y }), 0.3);
  near(outside({ x: 0, y: ZONE.high + 0.62 }), 0.5);
  near(outside({ x: 0, y: ZONE.low - 0.32 }), 0.2);
  near(outside({ x: -(ZONE.wide / 2 + 0.42), y: ZONE.low - 0.52 }), 0.5);
});

// How many of a lot of pitches thrown the same way are balls.
function balls(aim, kind, made, seed = 9, times = 600) {
  const chance = chances(seed);
  let count = 0;
  for (let pitch = 0; pitch < times; pitch += 1) count += outside(goesTo(aim, kind, made, chance)) > 0 ? 1 : 0;
  return count / times;
}

test('a fastball in the green is a strike wherever it is aimed, and so is one aimed at the middle in the yellow', () => {
  assert.equal(balls(CORNER, 'fastball', 'green'), 0);
  assert.equal(balls({ x: -ZONE.wide / 2, y: ZONE.high, z: ZONE.z }, 'fastball', 'green'), 0);
  assert.equal(balls(MIDDLE, 'fastball', 'yellow'), 0);
  // Anything in the green aimed at the middle is a strike, and so is every fat one.
  for (const kind of ['fastball', 'changeup', 'curve']) {
    assert.equal(balls(MIDDLE, kind, 'green'), 0);
    assert.equal(balls(CORNER, kind, 'red'), 0);
  }
});

test('in the yellow a pitch aimed at a corner is often a ball, and one aimed at an edge sometimes', () => {
  const corner = balls(CORNER, 'fastball', 'yellow');
  const edge = balls({ x: ZONE.wide / 2, y: MIDDLE.y, z: ZONE.z }, 'fastball', 'yellow');
  assert.ok(corner > 0.45 && corner < 0.75, `${corner} of them at a corner`);
  assert.ok(edge > 0.2 && edge < corner, `${edge} of them at an edge`);
});

test('a curve aimed at the bottom of the zone ends under it, and one aimed high is a strike', () => {
  const low = { x: 0, y: ZONE.low, z: ZONE.z };
  assert.equal(balls(low, 'curve', 'green'), 1);
  assert.equal(balls(low, 'changeup', 'green'), 1);
  assert.equal(balls({ x: 0, y: ZONE.low + 0.6, z: ZONE.z }, 'curve', 'green'), 0);
  // It never goes into the ground.
  const chance = chances(4);
  for (let pitch = 0; pitch < 300; pitch += 1) assert.ok(goesTo(low, 'curve', 'yellow', chance).y > 0.1);
});
