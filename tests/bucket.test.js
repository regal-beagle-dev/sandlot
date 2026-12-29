import assert from 'node:assert/strict';
import { test } from 'node:test';
import { USUAL_BALLS, bestWith, called, counted, empty, fresh } from '../site/js/bucket.js';

test('a bucket counts every pitch, the swings, the fair balls, the home runs and the longest', () => {
  let tally = fresh(4);
  assert.deepEqual(fresh(), { of: USUAL_BALLS, balls: 0, swings: 0, fair: 0, homers: 0, longest: 0 });

  tally = counted(tally, { outcome: 'taken' });
  tally = counted(tally, { outcome: 'missed' });
  tally = counted(tally, { outcome: 'foul', far: 240 });
  assert.equal(empty(tally), false);
  tally = counted(tally, { outcome: 'liner', far: 130 });
  assert.deepEqual(tally, { of: 4, balls: 4, swings: 3, fair: 1, homers: 0, longest: 130 });
  assert.equal(empty(tally), true);

  const more = counted(counted(fresh(), { outcome: 'homer', far: 231 }), { outcome: 'grounder', far: 90 });
  assert.deepEqual(more, { of: USUAL_BALLS, balls: 2, swings: 2, fair: 2, homers: 1, longest: 231 });
});

test('each pitch is called in words a player can read', () => {
  assert.deepEqual(called({ outcome: 'taken' }), { call: 'Strike', says: 'Tap to swing' });
  assert.deepEqual(called({ outcome: 'missed', why: 'late' }), { call: 'Swing and a miss', says: 'Too late' });
  assert.deepEqual(called({ outcome: 'missed', why: 'reach' }), { call: 'Swing and a miss', says: 'Out of reach. Stand closer' });
  assert.deepEqual(called({ outcome: 'homer', far: 212, timing: 'just right' }), { call: 'Home run!', says: '212 feet. Just right' });
  assert.deepEqual(called({ outcome: 'grounder', far: 88, timing: 'a little early' }), { call: 'Ground ball', says: '88 feet. A little early' });
  assert.deepEqual(called({ outcome: 'foul', far: 150, timing: 'too late' }), { call: 'Foul ball', says: 'Too late' });
});

test('a player’s best only ever goes up, whatever was kept before', () => {
  const tally = { of: 12, balls: 12, swings: 10, fair: 6, homers: 1, longest: 205 };
  assert.deepEqual(bestWith(undefined, tally), { fair: 6, homers: 1, longest: 205 });
  assert.deepEqual(bestWith({ fair: 9, homers: 0, longest: 'far' }, tally), { fair: 9, homers: 1, longest: 205 });
});
