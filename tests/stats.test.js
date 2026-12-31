import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOOSTED, LEAST, MOST, PLAIN, POINTS, STATS, USUAL, USUAL_POINTS, buildFrom, left, leftInTheArm, placed, playsAs, pointsFrom, stepped, usualBuild } from '../site/js/stats.js';

const near = (actual, expected, what) => assert.ok(Math.abs(actual - expected) < 1e-9, `${what}: ${actual} is not ${expected}`);
const taking = STATS.filter((stat) => !stat.soon).map((stat) => stat.key);

test('the stats are the ones there are, each said once, and some of them not yet', () => {
  const keys = STATS.map((stat) => stat.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of ['speed', 'bunt', 'power', 'contact', 'fielding', 'defense', 'pitching', 'control', 'velocity', 'break']) assert.ok(keys.includes(key), key);
  assert.deepEqual(STATS.filter((stat) => stat.soon).map((stat) => stat.key), ['bunt', 'fielding', 'defense']);
  for (const stat of STATS) assert.ok(stat.name && stat.says);
});

test('the usual build is 3 all round, with a point left to place, and changes nothing', () => {
  const build = usualBuild();
  for (const key of taking) assert.equal(build[key], USUAL);
  for (const stat of STATS.filter((each) => each.soon)) assert.equal(build[stat.key], LEAST);
  assert.equal(placed(build), 14);
  assert.equal(left(build), 1);
  const plays = playsAs(build);
  for (const key of ['room', 'pop', 'legs', 'green', 'quick']) near(plays[key], 1, key);
  assert.deepEqual([plays.heat, plays.bite], [0, 0]);
  // Without stats nothing is changed either, and a pitcher never tires.
  assert.deepEqual({ ...PLAIN, lasts: plays.lasts }, plays);
  assert.equal(PLAIN.lasts, Infinity);
});

test('fewer points make a build that is under the usual, and more leave some over', () => {
  assert.equal(usualBuild(7).contact, 2);
  assert.equal(left(usualBuild(7), 7), 0);
  assert.equal(usualBuild(5).contact, LEAST);
  assert.equal(left(usualBuild(5), 5), 5);
  assert.equal(usualBuild(30).contact, MOST);
  assert.equal(left(usualBuild(30), 30), 2);
});

test('a point goes on while there is one to place and a stat has room, and comes off again', () => {
  const build = usualBuild();
  const up = stepped(build, 'power', 1);
  assert.equal(up.power, 4);
  assert.equal(left(up), 0);
  // No points left: nothing more goes on, until one comes off somewhere.
  assert.equal(stepped(up, 'speed', 1), up);
  const moved = stepped(stepped(up, 'control', -1), 'speed', 1);
  assert.deepEqual([moved.control, moved.speed, left(moved)], [2, 4, 0]);
  // Never past the top or under the bottom, and never into a stat that does nothing yet.
  const top = { ...usualBuild(), power: MOST, contact: LEAST };
  assert.equal(stepped(top, 'power', 1), top);
  assert.equal(stepped(top, 'contact', -1), top);
  assert.equal(stepped(build, 'bunt', 1), build);
  assert.equal(stepped(build, 'no-such-stat', 1), build);
});

test('a build that was kept is put right: whole numbers in range, and no more placed than there are points', () => {
  assert.deepEqual(buildFrom(undefined), usualBuild());
  assert.deepEqual(buildFrom('lots'), usualBuild());
  const kept = buildFrom({ contact: 5, power: 5, speed: 5, control: 2, velocity: 1, break: 1, pitching: 1, bunt: 4, fielding: 9, defense: 'x' });
  assert.deepEqual([kept.contact, kept.power, kept.speed, kept.control], [5, 5, 5, 2]);
  assert.deepEqual([kept.bunt, kept.fielding, kept.defense], [LEAST, LEAST, LEAST]);
  assert.equal(placed(kept), 13);
  // Odd values are the least there is.
  const odd = buildFrom({ contact: 2.5, power: -3, speed: 99 });
  assert.deepEqual([odd.contact, odd.power, odd.speed], [LEAST, LEAST, MOST]);
  // With fewer points than it has placed, it loses them from the top.
  const fewer = buildFrom({ contact: 5, power: 5, speed: 5, control: 3, velocity: 1, break: 1, pitching: 1 }, 8);
  assert.equal(placed(fewer), 8);
  assert.ok(Math.max(...taking.map((key) => fewer[key])) <= 3);
  assert.equal(fewer.velocity, LEAST);
});

test('a grown-up gives a player from five points to thirty, and fifteen unless they say', () => {
  assert.equal(pointsFrom(undefined), USUAL_POINTS);
  assert.equal(pointsFrom(20), 20);
  assert.equal(pointsFrom('12'), 12);
  assert.equal(pointsFrom(2), POINTS.min);
  assert.equal(pointsFrom(400), POINTS.max);
  assert.equal(pointsFrom('many'), USUAL_POINTS);
});

test('every stat does more the higher it is, and a boost takes it further still', () => {
  const at = (key, level) => playsAs({ ...usualBuild(), [key]: level });
  assert.ok(at('contact', 5).room > at('contact', 3).room && at('contact', 1).room < 1);
  assert.ok(at('power', 5).pop > 1 && at('power', 1).pop < 1);
  assert.ok(at('speed', 5).legs > 1 && at('speed', 1).legs < 1);
  assert.ok(at('control', 5).green > 1 && at('control', 1).green < 1);
  // A quicker pitch takes less time.
  assert.ok(at('velocity', 5).quick < 1 && at('velocity', 1).quick > 1);
  assert.equal(at('velocity', 5).heat, 2);
  assert.equal(at('break', 1).bite, -2);
  assert.ok(at('power', BOOSTED).pop > at('power', MOST).pop);
  assert.ok(at('control', BOOSTED).green > at('control', MOST).green);
  // Nothing is ever so low that it can't be played with.
  for (const stat of STATS) {
    const plays = at(stat.key, LEAST);
    for (const key of ['room', 'pop', 'legs', 'green', 'quick']) assert.ok(plays[key] > 0.6 && plays[key] < 1.5, `${stat.key} ${key}`);
  }
});

test('pitching is how long a pitcher lasts, and half a level of velocity with a little control and break', () => {
  const weak = playsAs({ ...usualBuild(), pitching: 1 });
  const strong = playsAs({ ...usualBuild(), pitching: 5 });
  assert.ok(strong.lasts > weak.lasts + 20);
  assert.equal(strong.heat, 1);
  assert.equal(weak.heat, -1);
  assert.ok(strong.green > 1 && strong.green < playsAs({ ...usualBuild(), control: 5 }).green);
  assert.equal(strong.bite, 0.5);
});

test('a pitcher is fresh until they have thrown as many as they last, and then loses a little with each', () => {
  assert.equal(leftInTheArm(0, 24), 1);
  assert.equal(leftInTheArm(24, 24), 1);
  near(leftInTheArm(26, 24), 0.94, 'two over');
  assert.equal(leftInTheArm(200, 24), 0.6);
  assert.equal(leftInTheArm(500, Infinity), 1);
});
