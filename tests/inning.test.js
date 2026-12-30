import assert from 'node:assert/strict';
import { test } from 'node:test';
import { after, begun, calledOut, over } from '../site/js/inning.js';

const plays = (results, from = begun()) => results.reduce(after, from);

test('three strikes is an out, and a foul is never the third', () => {
  assert.equal(plays([{ what: 'missed' }, { what: 'taken' }]).strikes, 2);
  assert.deepEqual(plays([{ what: 'foul' }, { what: 'foul' }, { what: 'foul' }, { what: 'foul' }]).strikes, 2);
  const struckOut = plays([{ what: 'missed' }, { what: 'foul' }, { what: 'taken' }]);
  assert.equal(struckOut.outs, 1);
  assert.equal(struckOut.strikes, 0);
});

test('a hit puts the batter on base and moves everyone up as far', () => {
  const single = plays([{ what: 'hit', bases: 1, far: 90 }]);
  assert.deepEqual(single.on, [true, false, false]);
  assert.equal(single.hits, 1);
  const then = after(single, { what: 'hit', bases: 2, far: 150 });
  assert.deepEqual(then.on, [false, true, true]);
  assert.equal(then.runs, 0);
  // A single scores the one on third, and the rest move up one.
  const scored = after(then, { what: 'hit', bases: 1 });
  assert.deepEqual(scored.on, [true, false, true]);
  assert.equal(scored.runs, 1);
  assert.equal(scored.longest, 150);
});

test('a home run scores everybody', () => {
  const loaded = { ...begun(), on: [true, true, true], strikes: 2 };
  const slam = after(loaded, { what: 'hit', bases: 4, far: 230 });
  assert.equal(slam.runs, 4);
  assert.deepEqual(slam.on, [false, false, false]);
  assert.equal(slam.homers, 1);
  assert.equal(slam.strikes, 0);
});

test('an out in the field leaves the runners where they are, and three outs end it', () => {
  const on = { ...begun(), on: [true, false, true], strikes: 1 };
  const one = after(on, { what: 'out' });
  assert.deepEqual(one.on, [true, false, true]);
  assert.equal(one.outs, 1);
  assert.equal(one.strikes, 0);
  const done = plays([{ what: 'out' }, { what: 'out' }], one);
  assert.equal(over(done), true);
  // Nothing more happens once it is over.
  assert.deepEqual(after(done, { what: 'hit', bases: 4 }), done);
});

test('a ball in play is called by what came of it', () => {
  assert.deepEqual(calledOut({ out: 'caught', by: 'centre' }), { call: 'Caught!', says: 'Out, by centre field' });
  assert.deepEqual(calledOut({ out: 'thrown', by: 'short' }), { call: 'Out at first', says: 'Thrown out by shortstop' });
  assert.deepEqual(calledOut({ bases: 2, by: 'left' }), { call: 'Double', says: 'Safe!' });
  assert.deepEqual(calledOut({ bases: 4 }, 231), { call: 'Home run!', says: '231 feet' });
});
