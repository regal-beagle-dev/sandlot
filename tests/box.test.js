import assert from 'node:assert/strict';
import { test } from 'node:test';
import { batted, side, totals } from '../site/js/box.js';

const [ann, bo, cy] = [{ id: 'ann' }, { id: 'bo' }, { id: 'cy' }];
const single = { hit: true, bases: 1 };
const homer = { hit: true, bases: 4 };
const grounder = { hit: false, bases: 0 };

test('a batter has a line of their own, in the order they first came up', () => {
  const us = side();
  batted(us, ann, 'Ann', { ended: 'play', play: single });
  batted(us, bo, 'Bo', { ended: 'strikeout' });
  batted(us, ann, 'Ann', { ended: 'play', play: grounder });
  assert.deepEqual(us.batters.map((each) => each.name), ['Ann', 'Bo']);
  assert.deepEqual(us.batters[0], { who: ann, name: 'Ann', atBats: 2, runs: 0, hits: 1, homers: 0, battedIn: 0, walks: 0, struckOut: 0 });
  assert.deepEqual([us.batters[1].atBats, us.batters[1].struckOut], [1, 1]);
});

test('a home run is a hit, a run and a run batted in for whoever hit it, and a run for everybody on', () => {
  const us = side();
  batted(us, ann, 'Ann', { ended: 'play', play: single });
  batted(us, bo, 'Bo', { ended: 'play', play: homer, scored: [{ who: ann, name: 'Ann' }, { who: bo, name: 'Bo' }] });
  const [first, second] = us.batters;
  assert.deepEqual([first.runs, first.hits, first.battedIn], [1, 1, 0]);
  assert.deepEqual([second.atBats, second.runs, second.hits, second.homers, second.battedIn], [1, 1, 1, 1, 2]);
});

test('a walk is no time at bat, and a run that walks in is batted in', () => {
  const them = side();
  batted(them, ann, 'Ann', { ended: 'walk' });
  batted(them, bo, 'Bo', { ended: 'walk', scored: [{ who: cy, name: 'Cy' }] });
  assert.deepEqual([them.batters[0].atBats, them.batters[0].walks], [0, 1]);
  assert.deepEqual([them.batters[1].atBats, them.batters[1].walks, them.batters[1].battedIn], [0, 1, 1]);
  // Whoever scored has a line, though they haven't batted in this box yet.
  assert.deepEqual([them.batters[2].name, them.batters[2].runs, them.batters[2].atBats], ['Cy', 1, 0]);
});

test('an out that brings a run home is a run batted in, and no hit', () => {
  const us = side();
  batted(us, ann, 'Ann', { ended: 'play', play: grounder, scored: [{ who: bo, name: 'Bo' }] });
  assert.deepEqual([us.batters[0].atBats, us.batters[0].hits, us.batters[0].battedIn], [1, 0, 1]);
});

test('a side’s totals are its batters’ lines added up', () => {
  const us = side();
  assert.deepEqual(totals(us), { atBats: 0, runs: 0, hits: 0, homers: 0, battedIn: 0, walks: 0, struckOut: 0 });
  batted(us, ann, 'Ann', { ended: 'play', play: single });
  batted(us, bo, 'Bo', { ended: 'play', play: homer, scored: [{ who: ann, name: 'Ann' }, { who: bo, name: 'Bo' }] });
  batted(us, cy, 'Cy', { ended: 'strikeout' });
  batted(us, ann, 'Ann', { ended: 'walk' });
  assert.deepEqual(totals(us), { atBats: 3, runs: 2, hits: 2, homers: 1, battedIn: 2, walks: 1, struckOut: 1 });
  assert.deepEqual([us.errors, us.left], [0, 0]);
});
