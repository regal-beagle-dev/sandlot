import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONE } from '../site/js/field.js';
import { faced } from '../site/js/hitter.js';
import { MIDDLE } from '../site/js/mound.js';
import { chances } from './chance.js';

const CORNER = { x: -ZONE.wide / 2, y: ZONE.low, z: ZONE.z };

// What a lot of batters make of the same pitch.
function many(pitch, seed = 1, times = 4000) {
  const chance = chances(seed);
  const all = { swings: 0, misses: 0, early: 0, out: 0, solid: 0 };
  for (let nth = 0; nth < times; nth += 1) {
    const made = faced(pitch, chance);
    if (!made.swings) continue;
    all.swings += 1;
    all.misses += made.misses ? 1 : 0;
    all.early += made.early;
    all.out += Math.abs(made.early);
    all.solid += made.solid;
  }
  return { swung: all.swings / times, missed: all.misses / all.swings, early: all.early / all.swings, out: all.out / all.swings, solid: all.solid / all.swings };
}

test('a batter who takes a pitch does nothing else with it', () => {
  assert.deepEqual(faced({ to: MIDDLE }, () => 0.99), { swings: false });
});

test('a pitch on a corner is taken more, missed more, timed worse and hit softer than one in the middle', () => {
  const middle = many({ to: MIDDLE, kind: 'fastball' });
  const corner = many({ to: CORNER, kind: 'fastball' });
  assert.ok(corner.swung < middle.swung - 0.2);
  assert.ok(corner.missed > middle.missed + 0.1);
  assert.ok(corner.out > middle.out * 1.3);
  assert.ok(corner.solid < middle.solid - 0.1);
});

test('with two strikes a batter swings at nearly anything', () => {
  assert.ok(many({ to: CORNER, strikes: 2 }).swung > 0.9);
  assert.ok(many({ to: CORNER, strikes: 1 }).swung < 0.8);
  // Before that, most pitches in the zone are swung at, and nearly all of those in the middle.
  assert.ok(many({ to: CORNER }).swung > 0.6);
  assert.ok(many({ to: MIDDLE }).swung > 0.88);
});

test('a changeup has a batter out in front, and a curve is missed more than a fastball', () => {
  const fastball = many({ to: MIDDLE, kind: 'fastball' });
  const changeup = many({ to: MIDDLE, kind: 'changeup' });
  const curve = many({ to: MIDDLE, kind: 'curve' });
  assert.ok(Math.abs(fastball.early) < 8);
  assert.ok(changeup.early < -40);
  assert.ok(curve.missed > fastball.missed + 0.1);
});

test('the same pitch twice running fools a batter less, and a fat one hardly at all', () => {
  const first = many({ to: MIDDLE, kind: 'curve', last: 'fastball' });
  const again = many({ to: MIDDLE, kind: 'curve', last: 'curve' });
  const fat = many({ to: MIDDLE, kind: 'curve', last: 'fastball', fat: true });
  assert.ok(again.missed < first.missed - 0.05);
  assert.ok(fat.missed < again.missed);
  assert.equal(fat.solid, 1);
  assert.ok(first.solid < 0.95);
});

test('a pitch outside the zone is mostly let go, less so the nearer it is, with two strikes, or when it fools them', () => {
  const just = many({ to: { x: ZONE.wide / 2 + 0.17, y: 1.45, z: ZONE.z } });
  const well = many({ to: { x: ZONE.wide / 2 + 0.6, y: 1.45, z: ZONE.z } });
  assert.ok(just.swung > 0.3 && just.swung < 0.5);
  assert.ok(well.swung < 0.12);
  assert.ok(many({ to: { x: ZONE.wide / 2 + 0.17, y: 1.45, z: ZONE.z }, strikes: 2 }).swung > just.swung + 0.1);
  const inTheDirt = { x: 0, y: ZONE.low - 0.45, z: ZONE.z };
  assert.ok(many({ to: inTheDirt, kind: 'curve', last: 'fastball' }).swung > many({ to: inTheDirt, kind: 'fastball' }).swung + 0.05);
});

test('a pitch that is chased is missed more and hit softer than one on the corner it was near', () => {
  const corner = many({ to: CORNER });
  const chased = many({ to: { x: CORNER.x - 0.5, y: CORNER.y - 0.3, z: ZONE.z } }, 3, 20000);
  assert.ok(chased.missed > corner.missed + 0.2);
  assert.ok(chased.solid < corner.solid - 0.1);
});

test('more velocity is harder to time and missed a little more, and more break fools a batter more', () => {
  const usual = many({ to: MIDDLE, kind: 'fastball' });
  const hot = many({ to: MIDDLE, kind: 'fastball', heat: 2 });
  const soft = many({ to: MIDDLE, kind: 'fastball', heat: -2 });
  assert.ok(hot.out > usual.out * 1.1 && soft.out < usual.out * 0.9);
  assert.ok(hot.missed > usual.missed && soft.missed < usual.missed);
  const curve = many({ to: MIDDLE, kind: 'curve', last: 'fastball' });
  const sharp = many({ to: MIDDLE, kind: 'curve', last: 'fastball', bite: 2 });
  const flat = many({ to: MIDDLE, kind: 'curve', last: 'fastball', bite: -2 });
  assert.ok(sharp.missed > curve.missed + 0.03 && flat.missed < curve.missed - 0.03);
  // A fat one is seen all the way, however hard it was thrown.
  assert.ok(Math.abs(many({ to: MIDDLE, fat: true, heat: 2 }).out - many({ to: MIDDLE, fat: true }).out) < 3);
});
