import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONE } from '../site/js/field.js';
import { PARTS, SPEEDS, aimedAt, arrivesAt, partPicked, partsFrom, thrown } from '../site/js/pitch.js';
import { chances } from './chance.js';

test('every pitch is a strike, wherever it is aimed', () => {
  const chance = chances();
  for (let part = 0; part < PARTS; part += 1) {
    for (let times = 0; times < 200; times += 1) {
      const to = aimedAt(part, chance);
      assert.ok(Math.abs(to.x) <= ZONE.wide / 2, `part ${part} across`);
      assert.ok(to.y >= ZONE.low && to.y <= ZONE.high, `part ${part} up`);
      assert.equal(to.z, ZONE.z);
    }
  }
});

test('the parts are numbered along each row from the top left as the catcher sees it', () => {
  const middle = () => 0.5;
  assert.ok(aimedAt(0, middle).x < 0 && aimedAt(0, middle).y > aimedAt(3, middle).y);
  assert.equal(aimedAt(4, middle).x, 0);
  assert.ok(aimedAt(8, middle).x > 0 && aimedAt(8, middle).y < aimedAt(5, middle).y);
});

test('a pitch comes to one of the parts picked, and to any of them when none is', () => {
  const chance = chances();
  const only = partsFrom([false, false, false, false, true, false, false, false, true]);
  const came = new Set(Array.from({ length: 100 }, () => partPicked(only, chance)));
  assert.deepEqual([...came].sort(), [4, 8]);

  assert.deepEqual(partsFrom(undefined), Array(9).fill(true));
  assert.deepEqual(partsFrom(Array(9).fill(false)), Array(9).fill(true));
  assert.equal(new Set(Array.from({ length: 300 }, () => partPicked('nonsense', chance))).size, 9);
});

test('a pitch leaves the hand, crosses the plate when it should, and goes on past', () => {
  const from = { x: 1, y: 4, z: 45 };
  const to = { x: -0.3, y: 1.2, z: ZONE.z };
  const ball = thrown(from, to, SPEEDS.medium);

  assert.deepEqual(ball(0), from);
  const there = ball(SPEEDS.medium);
  assert.ok(Math.abs(there.x - to.x) < 1e-9 && Math.abs(there.y - to.y) < 1e-9 && Math.abs(there.z - to.z) < 1e-9);
  // Half way there it is above the straight line, and after the plate it is behind it.
  assert.ok(ball(SPEEDS.medium / 2).y > (from.y + to.y) / 2);
  assert.ok(ball(SPEEDS.medium * 1.1).z < 0);

  const out = ZONE.z + 1;
  assert.ok(Math.abs(ball(arrivesAt(from, to, SPEEDS.medium, out)).z - out) < 1e-9);
  assert.ok(arrivesAt(from, to, SPEEDS.medium, out) < SPEEDS.medium);
  assert.ok(SPEEDS.slow > SPEEDS.medium && SPEEDS.medium > SPEEDS.fast);
});
