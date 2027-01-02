import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choicesFrom, keepSound, rulesFrom, soundOn } from '../site/js/kept.js';

const STANCES = ['classic', 'squat', 'open'];

test('a player with nothing kept bats right, stands the first way, sees pitches everywhere, and plays at the barn', () => {
  assert.deepEqual(choicesFrom(null, STANCES), { hand: 'right', stance: 'classic', parts: Array(9).fill(true), throws: undefined, park: 'the-barn', parkPicked: false, best: undefined, mostRuns: 0, mostStruckOut: 0, won: 0, build: undefined, jerseys: false, visiting: false, team: undefined, lineup: undefined });
  assert.equal(choicesFrom(undefined, []).stance, 'classic');
});

test('what a player kept is theirs again, and anything that doesn’t fit is the usual', () => {
  const parts = [true, false, true, true, true, true, true, true, false];
  const lineup = { order: ['ply_a', 'joejoe'], places: { pitcher: 'joejoe' } };
  const mine = { hand: 'left', stance: 'open', parts, throws: ['curve'], park: 'omas-front-yard', parkPicked: true, best: { fair: 7, homers: 2, longest: 210 }, mostRuns: 6, mostStruckOut: 3, won: 4, build: { power: 5 }, jerseys: true, visiting: true, team: ['joejoe', 'tito'], lineup };
  assert.deepEqual(choicesFrom(mine, STANCES), mine);

  const odd = choicesFrom({ hand: 'both', stance: 'moonwalk', parts: 'all', throws: 'curve', park: 'the-moon', parkPicked: true, best: 3, mostRuns: 'lots', mostStruckOut: -2, won: 1.5, build: 'strong', jerseys: 'yes', team: 'everybody', lineup: 'alphabetical' }, STANCES);
  assert.deepEqual(odd, { hand: 'right', stance: 'classic', parts: Array(9).fill(true), throws: undefined, park: 'the-barn', parkPicked: true, best: undefined, mostRuns: 0, mostStruckOut: 0, won: 0, build: undefined, jerseys: false, visiting: false, team: undefined, lineup: undefined });
  // A park that was kept before anybody could say they had picked it is not a pick: the barn is home.
  assert.deepEqual([choicesFrom({ park: 'travis-field' }).park, choicesFrom({ park: 'travis-field', parkPicked: 'yes' }).park], ['the-barn', 'the-barn']);
  assert.equal(choicesFrom({ park: 'travis-field', parkPicked: true }).park, 'travis-field');
  // A side is the kids who were picked for it, by what each is known as: eight at the most.
  assert.deepEqual(choicesFrom({ team: ['joejoe', 7, null, 'tito', ...Array(9).fill('dot')] }).team, ['joejoe', 'tito', 'dot', 'dot', 'dot', 'dot', 'dot', 'dot']);
});

test('a grown-up sets how fast the pitches come and how many balls are in a bucket', () => {
  const fastballs = ['fastball'];
  assert.deepEqual(rulesFrom(undefined), { speed: 'medium', balls: 12, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15, picking: false });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'slow', 'balls-a-bucket': 20 }), { speed: 'slow', balls: 20, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15, picking: false });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'warp', 'balls-a-bucket': 400 }), { speed: 'medium', balls: 12, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15, picking: false });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'constructor', 'balls-a-bucket': '8' }), { speed: 'medium', balls: 8, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15, picking: false });
  // A changeup and a curve are thrown only once a grown-up says so.
  assert.deepEqual(rulesFrom({ pitches: ['fastball', 'changeup', 'curve'] }).pitches, ['fastball', 'changeup', 'curve']);
  assert.deepEqual(rulesFrom({ pitches: 'everything' }).pitches, fastballs);
});

test('a player pitches, plays a whole game or has a run rule only once a grown-up has turned it on', () => {
  assert.equal(rulesFrom({ pitching: 'on' }).pitching, true);
  assert.equal(rulesFrom({ pitching: 'off' }).pitching, false);
  assert.equal(rulesFrom({ pitching: true }).pitching, false);
  assert.equal(rulesFrom({ games: 'on' }).games, true);
  assert.equal(rulesFrom({ games: 'yes' }).games, false);
  assert.equal(rulesFrom({ 'run-rule': 'on' }).runRule, true);
  assert.equal(rulesFrom({ 'run-rule': 5 }).runRule, false);
});

test('pitching is as hard as a grown-up says, and middling until they do', () => {
  assert.equal(rulesFrom(undefined).level, 'medium');
  assert.equal(rulesFrom({ 'pitching-level': 'easy' }).level, 'easy');
  assert.equal(rulesFrom({ 'pitching-level': 'hard' }).level, 'hard');
  assert.equal(rulesFrom({ 'pitching-level': 'impossible' }).level, 'medium');
});

test('players have stats once a grown-up turns them on, with the points they are given', () => {
  assert.deepEqual([rulesFrom({ stats: 'on' }).stats, rulesFrom({ stats: 'on' }).points], [true, 15]);
  assert.equal(rulesFrom({ stats: 1 }).stats, false);
  assert.equal(rulesFrom({ 'stat-points': 20 }).points, 20);
  assert.equal(rulesFrom({ 'stat-points': 99 }).points, 30);
});

test('players pick their own side once a grown-up turns that on, and stats with it', () => {
  assert.equal(rulesFrom({ 'picking-sides': 'on', stats: 'on' }).picking, true);
  // Picking is by what each kid is good at, so with stats off there is nothing to pick by.
  assert.equal(rulesFrom({ 'picking-sides': 'on' }).picking, false);
  assert.equal(rulesFrom({ 'picking-sides': 'yes', stats: 'on' }).picking, false);
  assert.equal(rulesFrom({ stats: 'on' }).picking, false);
});

test('sound is on until a player turns it off, and stays as they left it', () => {
  const kept = new Map();
  const store = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  assert.equal(soundOn(store), true);
  keepSound(false, store);
  assert.equal(soundOn(store), false);
  keepSound(true, store);
  assert.equal(soundOn(store), true);
  // A browser that keeps nothing still plays, with sound.
  const none = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
  assert.equal(soundOn(none), true);
  keepSound(false, none);
});
