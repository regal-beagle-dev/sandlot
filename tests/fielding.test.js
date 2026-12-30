import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASES } from '../site/js/field.js';
import { FIELDER_RUNS, HOLDS, POSITIONS, REACTS, onTheWay, played, runnerAt } from '../site/js/fielding.js';
import { flown } from '../site/js/flight.js';
import { AROUND } from '../site/js/running.js';

const BAT = { x: 0, y: 1.5, z: 1.6 };
const hit = (speed, loft, spray = 0) => {
  const up = (loft * Math.PI) / 180;
  const round = (spray * Math.PI) / 180;
  return flown(BAT, { x: speed * Math.cos(up) * Math.sin(round), y: speed * Math.sin(up), z: speed * Math.cos(up) * Math.cos(round) });
};

test('a ball over the fence or foul is nobody’s', () => {
  const gone = played(hit(108, 28));
  assert.equal(gone.bases, 4);
  assert.equal(gone.by, undefined);
  assert.ok(gone.ends >= runnerAt(4));
  const foul = played(hit(85, 30, 60));
  assert.deepEqual({ bases: foul.bases, foul: foul.foul, by: foul.by }, { bases: 0, foul: true, by: undefined });
});

test('a high fly to a fielder is caught, and the batter is out', () => {
  // Straight at the centre fielder, and up a long time.
  const fly = hit(84, 44);
  const play = played(fly);
  assert.equal(play.by, 'centre');
  assert.equal(play.caught, true);
  assert.equal(play.out, 'caught');
  assert.equal(play.bases, 0);
  assert.equal(play.at, fly.downAfter);
  assert.deepEqual(play.where, { x: fly.lands.x, z: fly.lands.z });
});

test('a line drive into a gap drops, and the batter is on base', () => {
  const play = played(hit(88, 14, 24));
  assert.equal(play.caught, false);
  assert.ok(play.bases >= 1);
  assert.equal(play.out, undefined);
  assert.ok(['right', 'centre', 'second', 'first'].includes(play.by));
  // The ball goes to the base ahead of them.
  assert.equal(play.to, play.bases + 1);
  assert.ok(play.arrives > play.at);
});

test('a ground ball at an infielder is thrown to first ahead of the batter', () => {
  const play = played(hit(78, -3, -15));
  assert.equal(play.by, 'short');
  assert.equal(play.out, 'thrown');
  assert.equal(play.to, 1);
  assert.equal(play.takes, 'first');
  assert.ok(play.arrives < runnerAt(1));
  // It can't be thrown before it has been picked up and held a moment.
  assert.ok(play.arrives >= play.at + HOLDS);
});

test('whoever fields a ball at their own base runs it there themselves', () => {
  const alone = { first: POSITIONS.first };
  const play = played(hit(50, -3, 38), alone);
  assert.equal(play.by, 'first');
  assert.equal(play.takes, 'first');
  assert.ok(play.arrives > play.at);
});

test('nobody gets anywhere faster than they can run', () => {
  for (const [speed, loft, spray] of [[60, -4, 0], [70, 5, -30], [85, 20, 35], [95, 30, -10], [75, 50, 20], [100, 12, 0]]) {
    const flight = hit(speed, loft, spray);
    const play = played(flight);
    if (!play.by) continue;
    const far = Math.hypot(play.where.x - POSITIONS[play.by].x, play.where.z - POSITIONS[play.by].z);
    assert.ok(play.at + 1e-9 >= REACTS + far / FIELDER_RUNS - 0.06, `${play.by} ran ${far} feet by ${play.at}`);
    assert.ok(play.ends >= play.at);
    assert.ok(play.bases >= 0 && play.bases <= 3);
  }
});

test('a runner takes about three and a half seconds to first, and a fielder on the way arrives on time', () => {
  assert.ok(runnerAt(1) > 3.3 && runnerAt(1) < 4.2);
  assert.ok(runnerAt(2) - runnerAt(1) === BASES / 17);
  const from = POSITIONS.short;
  const to = AROUND[2];
  assert.deepEqual(onTheWay(from, to, 3, 0), { ...from, y: 0 });
  assert.deepEqual(onTheWay(from, to, 3, REACTS), { ...from, y: 0 });
  const there = onTheWay(from, to, 3, 3);
  assert.ok(Math.abs(there.x - to.x) < 1e-9 && Math.abs(there.z - to.z) < 1e-9);
  assert.deepEqual(onTheWay(from, to, 3, 9), there);
});
