import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALLS_WALK, RUN_RULE, after, begun, calledOut, leftOn, over } from '../site/js/inning.js';

const plays = (results, from = begun()) => results.reduce(after, from);

test('three strikes is an out, and a foul is never the third', () => {
  assert.equal(plays([{ what: 'missed' }, { what: 'taken' }]).strikes, 2);
  assert.deepEqual(plays([{ what: 'foul' }, { what: 'foul' }, { what: 'foul' }, { what: 'foul' }]).strikes, 2);
  const struckOut = plays([{ what: 'missed' }, { what: 'foul' }, { what: 'taken' }]);
  assert.equal(struckOut.outs, 1);
  assert.equal(struckOut.strikes, 0);
});

const single = { what: 'play', outs: 0, runs: 0, on: [true, false, false], hit: true, bases: 1, far: 90 };

test('a ball in play counts what the fielders made of it', () => {
  const on = plays([{ what: 'missed' }, single]);
  assert.deepEqual(on.on, [true, false, false]);
  assert.deepEqual([on.hits, on.strikes, on.longest], [1, 0, 90]);
  const scored = after(on, { what: 'play', outs: 0, runs: 1, on: [false, true, false], hit: true, bases: 2, far: 150 });
  assert.deepEqual([scored.runs, scored.hits, scored.longest], [1, 2, 150]);
  assert.deepEqual(scored.on, [false, true, false]);
  // A runner forced at second with the batter safe is an out and no hit.
  const forced = after(on, { what: 'play', outs: 1, runs: 0, on: [true, false, false], hit: false, bases: 1, far: 70 });
  assert.deepEqual([forced.outs, forced.hits, forced.longest], [1, 1, 90]);
  assert.deepEqual(forced.on, [true, false, false]);
});

test('a home run scores everybody', () => {
  const loaded = { ...begun(), on: [true, true, true], strikes: 2 };
  const slam = after(loaded, { what: 'play', outs: 0, runs: 4, on: [false, false, false], hit: true, bases: 4, far: 230 });
  assert.equal(slam.runs, 4);
  assert.deepEqual(slam.on, [false, false, false]);
  assert.equal(slam.homers, 1);
  assert.equal(slam.strikes, 0);
});

test('a double play is two outs, and three outs end it', () => {
  const on = { ...begun(), on: [true, false, true], strikes: 1 };
  const two = after(on, { what: 'play', outs: 2, runs: 1, on: [false, false, false], hit: false, bases: 0 });
  assert.deepEqual([two.outs, two.runs, two.strikes], [2, 1, 0]);
  const done = after(two, { what: 'play', outs: 1, runs: 0, on: [false, false, false], hit: false, bases: 0 });
  assert.equal(over(done), true);
  // Nothing more happens once it is over.
  assert.deepEqual(after(done, single), done);
});

test('a ball in play is called by what came of it', () => {
  assert.deepEqual(calledOut({ out: 'caught', by: 'centre', outs: 1, runs: 0 }), { call: 'Caught!', says: 'Out, by centre field' });
  assert.deepEqual(calledOut({ out: 'caught', by: 'centre', outs: 1, runs: 1 }), { call: 'Caught!', says: 'A run scores' });
  assert.deepEqual(calledOut({ out: 'thrown', by: 'short', outs: 1, runs: 0 }), { call: 'Out at first', says: 'Thrown out by shortstop' });
  assert.deepEqual(calledOut({ out: 'thrown', by: 'short', outs: 2, runs: 0 }), { call: 'Double play!', says: 'Two outs' });
  // Somebody tagged between bases is tagged out, and not out at a base: the batter, or a runner.
  assert.deepEqual(calledOut({ out: 'tagged', by: 'first', outs: 1, runs: 0 }), { call: 'Tagged out!', says: 'On the way to first' });
  const tagged = { by: 'third', outs: 1, runs: 0, bases: 1, runners: [{ from: 2, out: { base: 3, how: 'tagged' } }, { from: 0 }] };
  assert.deepEqual(calledOut(tagged), { call: 'Tagged out!', says: 'You’re safe at first' });
  assert.deepEqual(calledOut({ ...tagged, runners: [{ from: 2, out: { base: 3, how: 'forced' } }, { from: 0 }] }).call, 'Out at third');
  const forced = { bases: 1, by: 'third', outs: 1, runs: 0, runners: [{ from: 1, to: 2, out: { base: 2 } }, { from: 0, to: 1 }] };
  assert.deepEqual(calledOut(forced), { call: 'Out at second', says: 'You’re safe at first' });
  assert.deepEqual(calledOut({ bases: 2, by: 'left', outs: 0, runs: 0 }), { call: 'Double', says: 'Safe!' });
  assert.deepEqual(calledOut({ bases: 1, by: 'left', outs: 0, runs: 2 }), { call: 'Single', says: '2 runs score' });
  assert.deepEqual(calledOut({ bases: 4, outs: 0, runs: 1 }, 231), { call: 'Home run!', says: '231 feet' });
  assert.deepEqual(calledOut({ bases: 4, outs: 0, runs: 4 }, 231), { call: 'Home run!', says: '4 runs score' });
});

test('an inning with a run rule is over at that many runs, and only a home run takes it past them', () => {
  const double = { what: 'play', outs: 0, runs: 2, on: [false, true, false], hit: true, bases: 2, far: 140 };
  const four = plays([double, double], begun(RUN_RULE));
  assert.equal(four.runs, 4);
  assert.equal(over(four), false);
  // Two more come in, and only the fifth counts.
  const five = after(four, double);
  assert.equal(five.runs, RUN_RULE);
  assert.equal(over(five), true);
  assert.equal(five.outs, 0);
  // Nothing more happens in an inning that is over.
  assert.equal(after(five, double), five);
  // A home run with two on counts all three of them.
  const slam = after(four, { what: 'play', outs: 0, runs: 3, on: [false, false, false], hit: true, bases: 4, far: 230 });
  assert.equal(slam.runs, 7);
  assert.equal(over(slam), true);
  // An inning without the rule goes on.
  assert.equal(over(plays([double, double, double, double])), false);
});

test('a play is called for whoever is watching it: the batter, or the one who pitched to them', () => {
  const forced = { bases: 1, outs: 1, runs: 0, by: 'short', runners: [{ from: 1, to: 2, out: { base: 2, when: 2 } }, { from: 0, to: 1 }] };
  assert.deepEqual(calledOut(forced, 60), { call: 'Out at second', says: 'You’re safe at first' });
  assert.deepEqual(calledOut(forced, 60, true), { call: 'Out at second', says: 'The batter is safe at first' });
});

test('four balls is a walk: the batter takes first, and only whoever has to moves up', () => {
  const ball = { what: 'ball', who: 'the batter' };
  const three = plays([ball, { what: 'missed' }, ball, ball]);
  assert.deepEqual([three.balls, three.strikes], [BALLS_WALK - 1, 1]);
  const walked = after(three, ball);
  assert.deepEqual([walked.balls, walked.strikes, walked.outs, walked.runs, walked.hits], [0, 0, 0, 0, 0]);
  assert.deepEqual(walked.on, ['the batter', false, false]);
  // A runner on second, with first open, stays where they are.
  const open = after({ ...three, on: [false, 'two', false] }, ball);
  assert.deepEqual(open.on, ['the batter', 'two', false]);
  // First and third: the one on first is pushed to second, and the one on third stays.
  const corners = after({ ...three, on: ['one', false, 'three'] }, ball);
  assert.deepEqual(corners.on, ['the batter', 'one', 'three']);
  assert.equal(corners.runs, 0);
  // With the bases full, a run walks in.
  const full = after({ ...three, on: ['one', 'two', 'three'] }, ball);
  assert.deepEqual(full.on, ['the batter', 'one', 'two']);
  assert.equal(full.runs, 1);
});

test('the count starts again for the next batter, whatever ended the last one’s turn', () => {
  const ball = { what: 'ball' };
  assert.equal(plays([ball, ball, { what: 'missed' }, { what: 'missed' }, { what: 'taken' }]).balls, 0);
  assert.equal(plays([ball, ball, single]).balls, 0);
  assert.equal(plays([ball, { what: 'foul' }]).balls, 1);
});

test('whoever was on when an inning ended was left on, however it ended', () => {
  const full = { ...begun(), on: [true, true, true], outs: 2 };
  // A strikeout leaves them standing where they were.
  assert.equal(leftOn(plays([{ what: 'missed' }, { what: 'missed' }, { what: 'missed' }], full)), 3);
  // A ball in play that ends it has nobody on afterward, and says how many it left.
  const caught = after(full, { what: 'play', outs: 1, runs: 0, on: [false, false, false], left: 3, hit: false, bases: 0 });
  assert.equal(over(caught), true);
  assert.equal(leftOn(caught), 3);
  // A play that doesn't end it leaves nobody: they are still on.
  assert.equal(after({ ...full, outs: 0 }, single).left, 0);
});
