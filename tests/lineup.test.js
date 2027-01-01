import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES, SHORT, asCoached, batting, coachSays, coached, lineupFrom, moved, placeOf, slotted, spotOf, statsOf, whole } from '../site/js/lineup.js';
import { fits } from '../site/js/positions.js';
import { ROSTER, calledBy } from '../site/js/roster.js';

const KEYS = ['contact', 'power', 'bunt', 'speed', 'fielding', 'defense', 'pitching', 'control', 'velocity', 'break'];
const kid = (id) => ({ ...ROSTER.find((each) => each.id === id), name: calledBy(ROSTER.find((each) => each.id === id)) });
// A side of nine: a player of the arcade as they built themselves, and eight of the kids.
const ME = { id: 'ply_me', name: 'Robin', stats: statsOf({ contact: 4, power: 4, speed: 3, control: 2, velocity: 2, break: 1, pitching: 1, fielding: 1 }, ['bunt', 'fielding', 'defense']) };
const SIDE = [ME, ...['joejoe', 'lonnie', 'tito', 'garfield', 'brittany', 'dot', 'tank', 'mitts'].map(kid)];

test('a player of the arcade has ten stats like anybody, and the ones a build lacks are the usual', () => {
  assert.deepEqual(Object.keys(ME.stats), KEYS);
  assert.deepEqual([ME.stats.contact, ME.stats.velocity, ME.stats.break], [4, 2, 1]);
  // What a build can't place points in yet plays as the game does, whatever was kept for it.
  assert.deepEqual([ME.stats.bunt, ME.stats.fielding, ME.stats.defense], [3, 3, 3]);
  assert.deepEqual(statsOf(), Object.fromEntries(KEYS.map((key) => [key, 3])));
  assert.equal(statsOf({ power: 'lots' }).power, 3);
});

test('a coach writes a whole lineup: everybody bats once and plays one place, with the arm on the mound', () => {
  const lineup = coached(SIDE);
  assert.equal(whole(lineup, SIDE), true);
  assert.deepEqual(Object.keys(lineup.places), PLACES);
  assert.equal(lineup.places.pitcher, 'garfield');
  // The fast ones with range are up the middle, and the one who gets on and runs bats first.
  assert.deepEqual([lineup.places.centre, lineup.places.short].sort(), ['brittany', 'joejoe']);
  assert.equal(lineup.order[0], 'joejoe');
  assert.equal(asCoached(lineup, SIDE), true);
  assert.equal(SHORT[placeOf(lineup, 'garfield')], 'P');
  assert.equal(spotOf(lineup, 'joejoe'), 1);
});

test('a lineup that was kept is used again only while it fits the side', () => {
  const lineup = moved(batting(coached(SIDE), 'joejoe', 'lonnie'), 'lonnie', 'short');
  assert.deepEqual(lineupFrom(JSON.parse(JSON.stringify(lineup)), SIDE), lineup);
  // With somebody else on the side, or something missing, it is the coach's.
  const other = [...SIDE.slice(0, 8), kid('ace')];
  assert.deepEqual(lineupFrom(lineup, other), coached(other));
  for (const broken of [undefined, {}, { order: lineup.order }, { ...lineup, order: lineup.order.slice(1) }, { ...lineup, order: [...lineup.order.slice(1), 'joejoe', 'joejoe'] }, { ...lineup, places: { ...lineup.places, left: lineup.places.right } }, { ...lineup, places: 'all of them' }]) {
    assert.equal(whole(broken, SIDE), false);
    assert.deepEqual(lineupFrom(broken, SIDE), coached(SIDE));
  }
});

test('two batters change over in the order, and nobody else moves', () => {
  const before = coached(SIDE);
  const after = batting(before, before.order[0], before.order[8]);
  assert.deepEqual([after.order[0], after.order[8]], [before.order[8], before.order[0]]);
  assert.deepEqual(after.order.slice(1, 8), before.order.slice(1, 8));
  assert.deepEqual(after.places, before.places);
  assert.equal(whole(after, SIDE), true);
  assert.equal(batting(before, 'joejoe', 'joejoe'), before);
  assert.equal(batting(before, 'joejoe', 'nobody'), before);
});

test('somebody dragged to a row bats there, and everybody between moves one the other way', () => {
  const before = coached(SIDE);
  const [first, last] = [before.order[0], before.order[8]];
  // The last batter to the top: everybody else is one lower.
  const up = slotted(before, last, 0);
  assert.deepEqual(up.order, [last, ...before.order.slice(0, 8)]);
  // The first to sixth: the five who were between are one higher, and the rest stay.
  const down = slotted(before, first, 5);
  assert.deepEqual(down.order, [...before.order.slice(1, 6), first, ...before.order.slice(6)]);
  for (const lineup of [up, down]) {
    assert.equal(whole(lineup, SIDE), true);
    assert.deepEqual(lineup.places, before.places);
  }
  // Past either end is the end, and nothing changes for where they are already or for nobody.
  assert.deepEqual(slotted(before, first, 40).order.at(-1), first);
  assert.deepEqual(slotted(before, last, -3).order[0], last);
  assert.equal(slotted(before, first, 0), before);
  assert.equal(slotted(before, 'nobody', 2), before);
  assert.equal(slotted(before, first, 2.5), before);
});

test('somebody moved to a place changes over with whoever was there', () => {
  const before = coached(SIDE);
  const from = placeOf(before, 'lonnie');
  const after = moved(before, 'lonnie', 'pitcher');
  assert.deepEqual([after.places.pitcher, after.places[from]], ['lonnie', 'garfield']);
  assert.equal(whole(after, SIDE), true);
  assert.deepEqual(after.order, before.order);
  assert.equal(moved(before, 'lonnie', from), before);
  assert.equal(moved(before, 'lonnie', 'the moon'), before);
  assert.equal(moved(before, 'nobody', 'pitcher'), before);
  assert.equal(asCoached(after, SIDE), false);
});

test('a coach speaks up about whoever is out of place, the mound first, and then likes it', () => {
  let lineup = coached(SIDE);
  assert.deepEqual(coachSays(lineup, SIDE), { says: 'Coach wrote this one.' });
  // Lonnie can't pitch and has no range, and Garfield can do nothing else.
  lineup = moved(lineup, 'lonnie', 'pitcher');
  assert.deepEqual(coachSays(lineup, SIDE), { says: 'Coach would put Garfield on the mound.', who: 'garfield', place: 'pitcher' });
  lineup = moved(moved(lineup, 'garfield', 'pitcher'), 'lonnie', 'centre');
  const tip = coachSays(lineup, SIDE);
  assert.equal(tip.place, 'centre');
  assert.equal(tip.says, `Coach would put ${kid(tip.who).name} in center field.`);
  // Doing what the coach says, a thing at a time, ends with nothing left to say.
  for (let tips = 0; tips < 9; tips += 1) {
    const next = coachSays(lineup, SIDE);
    if (!next.who) break;
    lineup = moved(lineup, next.who, next.place);
  }
  assert.equal(coachSays(lineup, SIDE).who, undefined);
  for (const place of ['pitcher', 'centre', 'short']) assert.equal(fits(place, SIDE.find((each) => each.id === lineup.places[place]).stats), 'good');
  // Two who are both good where they are can change over without a word.
  const swapped = moved(coached(SIDE), 'joejoe', placeOf(coached(SIDE), 'brittany'));
  assert.deepEqual(coachSays(swapped, SIDE), { says: 'Coach likes it.' });
});
