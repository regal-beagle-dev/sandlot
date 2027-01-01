import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ZONE } from '../site/js/field.js';
import { CALLED, PICKED_WITH, PARTS, PITCHES, SPEEDS, aimedAt, arrivesAt, partPicked, partsFrom, pitchPicked, pitchesFor, pitchesPicked, thrown } from '../site/js/pitch.js';
import { chances } from './chance.js';

test('every pitch is a strike, wherever it is aimed', () => {
  const chance = chances();
  for (let part = 0; part < PARTS; part += 1) {
    for (let times = 0; times < 200; times += 1) {
      const to = aimedAt(part, chance);
      assert.ok(Math.abs(to.x) <= ZONE.wide / 2, `part ${part} across`);
      assert.ok(to.y >= ZONE.low && to.y <= ZONE.high, `part ${part} up`);
      assert.equal(to.z, ZONE.z);
    }
  }
});

test('the parts are numbered along each row from the top left as the catcher sees it', () => {
  const middle = () => 0.5;
  assert.ok(aimedAt(0, middle).x < 0 && aimedAt(0, middle).y > aimedAt(3, middle).y);
  assert.equal(aimedAt(4, middle).x, 0);
  assert.ok(aimedAt(8, middle).x > 0 && aimedAt(8, middle).y < aimedAt(5, middle).y);
});

test('a pitch comes to one of the parts picked, and to any of them when none is', () => {
  const chance = chances();
  const only = partsFrom([false, false, false, false, true, false, false, false, true]);
  const came = new Set(Array.from({ length: 100 }, () => partPicked(only, chance)));
  assert.deepEqual([...came].sort(), [4, 8]);

  assert.deepEqual(partsFrom(undefined), Array(9).fill(true));
  assert.deepEqual(partsFrom(Array(9).fill(false)), Array(9).fill(true));
  assert.equal(new Set(Array.from({ length: 300 }, () => partPicked('nonsense', chance))).size, 9);
});

test('a pitch leaves the hand, crosses the plate when it should, and goes on past', () => {
  const from = { x: 1, y: 4, z: 45 };
  const to = { x: -0.3, y: 1.2, z: ZONE.z };
  const ball = thrown(from, to, SPEEDS.medium);

  assert.deepEqual(ball(0), from);
  const there = ball(SPEEDS.medium);
  assert.ok(Math.abs(there.x - to.x) < 1e-9 && Math.abs(there.y - to.y) < 1e-9 && Math.abs(there.z - to.z) < 1e-9);
  // Half way there it is above the straight line, and after the plate it is behind it.
  assert.ok(ball(SPEEDS.medium / 2).y > (from.y + to.y) / 2);
  assert.ok(ball(SPEEDS.medium * 1.1).z < 0);

  const out = ZONE.z + 1;
  assert.ok(Math.abs(ball(arrivesAt(from, to, SPEEDS.medium, out)).z - out) < 1e-9);
  assert.ok(arrivesAt(from, to, SPEEDS.medium, out) < SPEEDS.medium);
  assert.ok(SPEEDS.slow > SPEEDS.medium && SPEEDS.medium > SPEEDS.fast);
});

test('there are three pitches, and all of them end where they are aimed', () => {
  assert.deepEqual(Object.keys(PITCHES), ['fastball', 'changeup', 'curve']);
  const from = { x: 0.9, y: 3.8, z: 46 };
  const to = { x: 0.2, y: 1.4, z: ZONE.z };
  for (const [name, pitch] of Object.entries(PITCHES)) {
    const takes = SPEEDS.medium * pitch.slower;
    const ball = thrown(from, to, takes, pitch);
    assert.deepEqual(ball(0), from, name);
    const there = ball(takes);
    assert.ok(Math.hypot(there.x - to.x, there.y - to.y, there.z - to.z) < 1e-9, name);
    // It is still as far out as it should be at any moment: only its line bends.
    assert.ok(Math.abs(ball(arrivesAt(from, to, takes, 20)).z - 20) < 1e-9, name);
  }
  // A fastball is the quickest. A curve is only a little slower, and a changeup a lot.
  assert.equal(PITCHES.fastball.slower, 1);
  assert.ok(PITCHES.curve.slower > 1 && PITCHES.curve.slower < 1.12);
  assert.ok(PITCHES.changeup.slower >= 1.3);
});

test('a curve sets out high and to the arm side, and breaks down and across late', () => {
  const from = { x: 0, y: 3.8, z: 46 };
  const to = { x: 0, y: 1.4, z: ZONE.z };
  const takes = SPEEDS.medium * PITCHES.curve.slower;
  const straight = thrown(from, to, takes);
  const curve = thrown(from, to, takes, PITCHES.curve);
  const lefty = thrown(from, to, takes, PITCHES.curve, 'left');
  // A little past half way it is furthest off its line: up, and to the catcher's left.
  const off = (ball, share) => ({ x: ball(takes * share).x - straight(takes * share).x, y: ball(takes * share).y - straight(takes * share).y });
  assert.ok(Math.abs(off(curve, 0.58).y - PITCHES.curve.down) < 0.01);
  assert.ok(Math.abs(off(curve, 0.58).x + PITCHES.curve.across) < 0.01);
  // Most of the break comes in the last third: from one o'clock to seven, as the pitcher sees it.
  const late = { x: off(curve, 1).x - off(curve, 0.7).x, y: off(curve, 1).y - off(curve, 0.7).y };
  assert.ok(late.y < -PITCHES.curve.down * 0.8 && late.x > PITCHES.curve.across * 0.8);
  // A left-hander's goes the other way across, and down just the same.
  assert.ok(Math.abs(off(lefty, 0.58).x - PITCHES.curve.across) < 0.01);
  assert.ok(Math.abs(off(lefty, 0.58).y - off(curve, 0.58).y) < 1e-9);
  // A changeup only drops, and not a quarter as far, and a fastball does neither.
  assert.equal(PITCHES.changeup.across, 0);
  assert.ok(PITCHES.changeup.down > 0 && PITCHES.changeup.down < PITCHES.curve.down / 4);
  assert.deepEqual(thrown(from, to, takes, PITCHES.fastball)(takes * 0.58), straight(takes * 0.58));
});

test('a pitcher throws only the pitches they are let, and fastballs most of all', () => {
  assert.deepEqual(pitchesFor(undefined), ['fastball']);
  assert.deepEqual(pitchesFor([]), ['fastball']);
  assert.deepEqual(pitchesFor(['curve', 'fastball', 'spitball']), ['fastball', 'curve']);
  assert.deepEqual(pitchesFor(['changeup']), ['changeup']);
  const chance = chances(9);
  const thrownOf = (allowed) => Array.from({ length: 600 }, () => pitchPicked(allowed, chance));
  assert.deepEqual([...new Set(thrownOf(['fastball']))], ['fastball']);
  const mixed = thrownOf(pitchesFor(['fastball', 'changeup', 'curve']));
  const count = (name) => mixed.filter((each) => each === name).length;
  assert.ok(count('fastball') > count('changeup') && count('changeup') > count('curve') && count('curve') > 60);
  // Something that isn't a pitch is never thrown.
  assert.equal(pitchPicked(['knuckleball']), 'fastball');
  assert.equal(pitchPicked(), 'fastball');
});

test('in practice a batter picks among the pitches a grown-up allows', () => {
  const all = ['fastball', 'changeup', 'curve'];
  assert.deepEqual(pitchesPicked(all, ['curve']), ['curve']);
  assert.deepEqual(pitchesPicked(all, ['curve', 'fastball']), ['fastball', 'curve']);
  // With none picked, or nothing kept, they all come.
  assert.deepEqual(pitchesPicked(all, []), all);
  assert.deepEqual(pitchesPicked(all, undefined), all);
  // One that isn't allowed doesn't come, whatever was kept from before.
  assert.deepEqual(pitchesPicked(['fastball'], ['curve']), ['fastball']);
  assert.deepEqual(pitchesPicked(['curve'], ['fastball', 'changeup']), ['curve']);
});

test('a pitcher picks a fastball with 1, a curveball with 2 and a changeup with 3', () => {
  assert.deepEqual(PICKED_WITH, ['fastball', 'curve', 'changeup']);
  // Every pitch there is has a key, and a name for its button.
  assert.deepEqual([...PICKED_WITH].sort(), Object.keys(PITCHES).sort());
  assert.deepEqual(PICKED_WITH.map((name) => CALLED[name]), ['Fastball', 'Curveball', 'Changeup']);
});
