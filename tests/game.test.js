import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INNINGS, LAST_OF_ALL, afterHalf, sideAtBat, atHome, lineOf, nth, outcomeOf, pitchedIn, score, started, visitors, wonAlready } from '../site/js/game.js';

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

test('the player’s side is at home unless it is visiting, and then it bats first', () => {
  const home = started();
  assert.deepEqual([home.visiting, visitors(home), atHome(home), sideAtBat(home)], [false, 'them', 'us', 'them']);
  assert.equal(sideAtBat(afterHalf(home, 0)), 'us');
  const away = started(INNINGS, true);
  assert.deepEqual([away.visiting, visitors(away), atHome(away), sideAtBat(away)], [true, 'us', 'them', 'us']);
  // The top of the first is the player's own, and its runs are theirs.
  assert.deepEqual(score(away, 2), { them: 0, us: 2 });
  const bottom = afterHalf(away, 2);
  assert.deepEqual([bottom.half, bottom.us, bottom.them, sideAtBat(bottom)], ['bottom', [2], [], 'them']);
  assert.deepEqual(score(bottom, 1), { them: 1, us: 2 });
  const second = afterHalf(bottom, 1);
  assert.deepEqual([second.inning, second.half, second.them, sideAtBat(second)], [2, 'top', [1], 'us']);
  // Anything but true is at home.
  assert.equal(started(INNINGS, 'yes').visiting, false);
});

test('visiting, it is the other side that doesn’t bat again once it is ahead, and that wins it as soon as it is', () => {
  const visiting = (runs) => halves(runs, started(INNINGS, true));
  // Behind after their own last turn at bat, the visitors have lost: the home side stays in.
  const behind = visiting([0, 2, 0, 0, 1]);
  assert.equal(behind.over, true);
  assert.deepEqual([behind.us, behind.them], [[0, 0, 1], [2, 0]]);
  assert.equal(outcomeOf(behind), 'lost');
  // Level going to the bottom of the last, the home side wins the moment it is ahead.
  const level = visiting([1, 0, 0, 1, 0]);
  assert.deepEqual([level.over, level.half, level.inning, sideAtBat(level)], [false, 'bottom', 3, 'them']);
  assert.equal(wonAlready(level, 0), false);
  assert.equal(wonAlready(level, 1), true);
  assert.equal(outcomeOf(afterHalf(level, 1)), 'lost');
  // Ahead after the top of the last, the visitors still have to get three more outs.
  const ahead = visiting([2, 0, 0, 0, 1]);
  assert.deepEqual([ahead.over, sideAtBat(ahead)], [false, 'them']);
  assert.equal(wonAlready(ahead, 2), false);
  assert.equal(outcomeOf(afterHalf(ahead, 2)), 'won');
  assert.deepEqual(score(afterHalf(ahead, 2)), { them: 2, us: 3 });
  // A tie goes on, the visitors first again, and is a tie after the last of all.
  const tied = visiting([1, 1, 0, 0, 0, 0]);
  assert.deepEqual([tied.over, tied.inning, tied.half, sideAtBat(tied)], [false, 4, 'top', 'us']);
  const still = visiting(Array(LAST_OF_ALL * 2).fill(0));
  assert.deepEqual([still.over, outcomeOf(still)], [true, 'tied']);
  // The line has a column for every inning either side batted in.
  const line = lineOf(behind);
  assert.deepEqual([line.us, line.them], [[0, 0, 1], [2, 0, null]]);
  // The player's side pitched only the halves the other side batted in: two of the three.
  assert.equal(pitchedIn(behind), 2);
  assert.equal(pitchedIn(afterHalf(ahead, 2)), 3);
  assert.equal(pitchedIn(halves([2, 1, 0, 0, 1, 0])), 3);
});
