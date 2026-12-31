import assert from 'node:assert/strict';
import { test } from 'node:test';
import { choicesFrom, keepSound, rulesFrom, soundOn } from '../site/js/kept.js';

const STANCES = ['classic', 'squat', 'open'];

test('a player with nothing kept bats right, stands the first way, sees pitches everywhere, and plays in the first park', () => {
  assert.deepEqual(choicesFrom(null, STANCES), { hand: 'right', stance: 'classic', parts: Array(9).fill(true), throws: undefined, park: 'travis-field', best: undefined, mostRuns: 0, mostStruckOut: 0, won: 0, build: undefined, jerseys: false });
  assert.equal(choicesFrom(undefined, []).stance, 'classic');
});

test('what a player kept is theirs again, and anything that doesn’t fit is the usual', () => {
  const parts = [true, false, true, true, true, true, true, true, false];
  const kept = choicesFrom({ hand: 'left', stance: 'open', parts, throws: ['curve'], park: 'the-barn', best: { fair: 7, homers: 2, longest: 210 }, mostRuns: 6, mostStruckOut: 3, won: 4, build: { power: 5 }, jerseys: true }, STANCES);
  assert.deepEqual(kept, { hand: 'left', stance: 'open', parts, throws: ['curve'], park: 'the-barn', best: { fair: 7, homers: 2, longest: 210 }, mostRuns: 6, mostStruckOut: 3, won: 4, build: { power: 5 }, jerseys: true });

  const odd = choicesFrom({ hand: 'both', stance: 'moonwalk', parts: 'all', throws: 'curve', park: 'the-moon', best: 3, mostRuns: 'lots', mostStruckOut: -2, won: 1.5, build: 'strong', jerseys: 'yes' }, STANCES);
  assert.deepEqual(odd, { hand: 'right', stance: 'classic', parts: Array(9).fill(true), throws: undefined, park: 'travis-field', best: undefined, mostRuns: 0, mostStruckOut: 0, won: 0, build: undefined, jerseys: false });
});

test('a grown-up sets how fast the pitches come and how many balls are in a bucket', () => {
  const fastballs = ['fastball'];
  assert.deepEqual(rulesFrom(undefined), { speed: 'medium', balls: 12, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15 });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'slow', 'balls-a-bucket': 20 }), { speed: 'slow', balls: 20, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15 });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'warp', 'balls-a-bucket': 400 }), { speed: 'medium', balls: 12, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15 });
  assert.deepEqual(rulesFrom({ 'pitch-speed': 'constructor', 'balls-a-bucket': '8' }), { speed: 'medium', balls: 8, pitches: fastballs, pitching: false, level: 'medium', games: false, runRule: false, stats: false, points: 15 });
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
