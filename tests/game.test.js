import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INNINGS, LAST_OF_ALL, afterHalf, lineOf, nth, outcomeOf, score, started, wonAlready } from '../site/js/game.js';

const halves = (runs, from = started()) => runs.reduce((game, each) => afterHalf(game, each), from);

test('a game is three innings, the visitors first in each', () => {
  const game = started();
  assert.deepEqual([game.innings, game.inning, game.half, game.over], [INNINGS, 1, 'top', false]);
  const bottom = afterHalf(game, 2);
  assert.deepEqual([bottom.inning, bottom.half, bottom.them], [1, 'bottom', [2]]);
  const second = afterHalf(bottom, 1);
  assert.deepEqual([second.inning, second.half, second.us], [2, 'top', [1]]);
  const done = halves([2, 1, 0, 0, 1, 0]);
  assert.equal(done.over, true);
  assert.deepEqual(score(done), { them: 3, us: 1 });
  assert.equal(outcomeOf(done), 'lost');
  // Nothing more happens in a game that is over.
  assert.equal(afterHalf(done, 4), done);
});

test('the score counts the runs in so far in the half being played, for the side that is batting', () => {
  const top = halves([1, 2]);
  assert.deepEqual(score(top, 3), { them: 4, us: 2 });
  const bottom = halves([1, 2, 0]);
  assert.deepEqual(score(bottom, 3), { them: 1, us: 5 });
});

test('ahead after the top of the last inning, the home side doesn’t bat again', () => {
  const game = halves([0, 2, 0, 0, 1]);
  assert.equal(game.over, true);
  assert.deepEqual(game.us, [2, 0]);
  assert.equal(outcomeOf(game), 'won');
  assert.deepEqual(lineOf(game), { them: [0, 0, 1], us: [2, 0, null], score: { them: 1, us: 2 } });
});

test('the home side has won as soon as it is ahead in the bottom of the last inning', () => {
  const tied = halves([1, 0, 0, 1, 0]);
  assert.deepEqual([tied.inning, tied.half], [3, 'bottom']);
  assert.equal(wonAlready(tied, 0), false);
  assert.equal(wonAlready(tied, 1), true);
  // Not in an earlier inning, and not while the visitors bat.
  assert.equal(wonAlready(halves([0]), 5), false);
  assert.equal(wonAlready(halves([0, 3, 0, 0]), 0), false);
  const won = afterHalf(tied, 1);
  assert.equal(won.over, true);
  assert.equal(outcomeOf(won), 'won');
});

test('a tie goes on an inning at a time, and is a tie if it is still one after the last of all', () => {
  const tied = halves([1, 1, 0, 0, 0, 0]);
  assert.deepEqual([tied.over, tied.inning, tied.half], [false, 4, 'top']);
  assert.equal(wonAlready(afterHalf(tied, 0), 1), true);
  const extra = halves([2, 1], tied);
  assert.equal(extra.over, true);
  assert.equal(outcomeOf(extra), 'lost');
  assert.deepEqual(lineOf(extra).them, [1, 0, 0, 2]);
  const never = halves(Array(LAST_OF_ALL * 2).fill(0));
  assert.deepEqual([never.over, never.inning], [true, LAST_OF_ALL]);
  assert.equal(outcomeOf(never), 'tied');
});

test('an inning is said the way a scoreboard says it', () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21].map(nth), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st']);
});
