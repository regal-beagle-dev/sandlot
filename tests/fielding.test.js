import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BASES } from '../site/js/field.js';
import { ADMIRES, ARM, FIELDER_RUNS, HOLDS, POSITIONS, REACTS, RELAYS, alone, onTheWay, played, runnerAt } from '../site/js/fielding.js';
import { flown } from '../site/js/flight.js';
import { AROUND } from '../site/js/running.js';
import { chances } from './chance.js';

const BAT = { x: 0, y: 1.5, z: 1.6 };
const hit = (speed, loft, spray = 0) => {
  const up = (loft * Math.PI) / 180;
  const round = (spray * Math.PI) / 180;
  return flown(BAT, { x: speed * Math.cos(up) * Math.sin(round), y: speed * Math.sin(up), z: speed * Math.cos(up) * Math.cos(round) });
};
const FIRST = [true, false, false];
const LOADED = [true, true, true];
const from = (play, base) => play.runners.find((runner) => runner.from === base);
const outAt = (play) => play.runners.filter((runner) => runner.out).map((runner) => runner.out.base);

test('a ball over the fence or foul is nobody’s', () => {
  const gone = played(hit(108, 28), { on: [true, false, true] });
  assert.equal(gone.bases, 4);
  assert.equal(gone.by, undefined);
  assert.equal(gone.runs, 3);
  assert.deepEqual(gone.on, [false, false, false]);
  assert.ok(gone.ends >= runnerAt(4));
  assert.ok(gone.calls < gone.ends);
  const foul = played(hit(85, 30, 60), { on: FIRST });
  assert.deepEqual({ bases: foul.bases, foul: foul.foul, by: foul.by, runners: foul.runners }, { bases: 0, foul: true, by: undefined, runners: [] });
  assert.deepEqual(foul.on, FIRST);
});

test('with nobody in the field a fair ball is a single and one over the fence is all four', () => {
  assert.equal(alone(hit(78, -3, -15)).bases, 1);
  assert.equal(alone(hit(108, 28)).bases, 4);
  assert.deepEqual(alone(hit(85, 30, 60)).runners, []);
  const single = alone(hit(88, 14, 24));
  assert.deepEqual(single.runners.map(({ from: left, to }) => [left, to]), [[0, 1]]);
  assert.ok(single.ends >= runnerAt(1));
});

test('a high fly to a fielder is caught as it comes down, and the batter is out', () => {
  // Straight at the centre fielder, and up a long time.
  const fly = hit(84, 44);
  const play = played(fly);
  assert.equal(play.by, 'centre');
  assert.equal(play.caught, true);
  assert.equal(play.out, 'caught');
  assert.deepEqual([play.bases, play.outs, play.hit], [0, 1, false]);
  assert.ok(play.at < fly.downAfter && play.at > fly.downAfter - 0.5);
  assert.ok(fly.at(play.at).y > 3 && fly.at(play.at).y < 6);
  // The batter ran until then.
  assert.equal(from(play, 0).stops, play.at);
  assert.deepEqual(play.throws, []);
});

test('a line drive into a gap drops, and the ball comes in ahead of the batter', () => {
  const play = played(hit(88, 14, 24));
  assert.equal(play.caught, false);
  assert.ok(play.bases >= 1);
  assert.equal(play.out, undefined);
  assert.equal(play.hit, true);
  assert.ok(['right', 'centre'].includes(play.by));
  assert.equal(play.throws.at(-1).base, play.bases + 1);
  assert.ok(play.throws[0].leaves > play.at);
  assert.equal(play.on[play.bases - 1], true);
});

test('a ground ball at an infielder is thrown to first ahead of the batter', () => {
  const play = played(hit(78, -3, -15));
  assert.equal(play.by, 'short');
  assert.equal(play.out, 'thrown');
  const [thrown] = play.throws;
  assert.deepEqual([thrown.by, thrown.takes, thrown.base], ['short', 'first', 1]);
  assert.ok(thrown.arrives < runnerAt(1));
  // It can't be thrown before it has been picked up and held a moment.
  assert.ok(thrown.leaves >= play.at + HOLDS - 1e-9);
  assert.deepEqual(play.on, [false, false, false]);
});

test('with a runner on first, a grounder to short goes to second, and on to first', () => {
  const play = played(hit(78, -3, -15), { on: FIRST });
  assert.deepEqual(outAt(play).includes(2), true);
  const [first, second] = play.throws;
  assert.deepEqual([first.by, first.takes, first.base], ['short', 'second', 2]);
  assert.ok(first.arrives < from(play, 1).sets + BASES / 17);
  // The one who took it at second throws on to first, quicker than a ball just picked up.
  assert.deepEqual([second.by, second.takes, second.base], ['second', 'first', 1]);
  assert.ok(second.leaves >= first.arrives + RELAYS - 1e-9);
  assert.ok(second.leaves < first.arrives + HOLDS);
  // Whether that one is in time is up to how hard it was hit.
  assert.equal(play.outs, second.arrives < runnerAt(1) ? 2 : 1);
});

test('a hard grounder right at short is two', () => {
  const play = played(hit(104, -2, -14), { on: FIRST });
  assert.equal(play.by, 'short');
  assert.equal(play.outs, 2);
  assert.deepEqual(outAt(play), [2, 1]);
  assert.deepEqual(play.on, [false, false, false]);
  // A slow one is only the runner at second, and the batter is on by it: no hit.
  const slow = played(hit(62, -3, -15), { on: FIRST });
  assert.deepEqual([slow.outs, slow.bases, slow.hit], [1, 1, false]);
  assert.deepEqual(slow.on, [true, false, false]);
});

test('with two out the fielders take the one out, and nothing scores on it', () => {
  const play = played(hit(104, -2, -14), { on: LOADED, outs: 2 });
  assert.equal(play.outs, 1);
  assert.equal(play.throws.length <= 1, true);
  assert.equal(play.runs, 0);
  assert.deepEqual(play.on, [false, false, false]);
  assert.equal(play.ends, play.calls);
  // The three who weren't out were left on. With an out to spare nobody is left yet.
  assert.equal(play.left, 3);
  assert.equal(played(hit(104, -2, -14), { on: LOADED, outs: 0 }).left, 0);
});

test('with the bases loaded everybody has to go, and whoever isn’t out moves up', () => {
  const play = played(hit(78, -3, -15), { on: LOADED });
  assert.ok(play.outs >= 1);
  for (const runner of play.runners) assert.ok(runner.to === runner.from + 1, `the runner from ${runner.from} goes to ${runner.to}`);
  const safe = play.runners.filter((runner) => !runner.out);
  assert.equal(play.runs, safe.filter((runner) => runner.to === 4).length);
  assert.deepEqual(play.on, [1, 2, 3].map((base) => safe.some((runner) => runner.to === base)));
  // First and second, one out, and a grounder to third: nobody stays where they were.
  const two = played(hit(80, -3, -34), { on: [true, true, false], outs: 1 });
  assert.equal(two.by, 'third');
  assert.ok(two.outs >= 1);
  assert.ok(two.runners.every((runner) => runner.to === runner.from + 1));
});

test('a runner who doesn’t have to go holds on a ball hit in front of them, and goes on one behind', () => {
  // To short, with a runner on second: the ball would be at third first, so they stay.
  const held = played(hit(78, -3, -15), { on: [false, true, false] });
  assert.equal(held.out, 'thrown');
  assert.equal(from(held, 2).forced, false);
  assert.equal(from(held, 2).to, 2);
  assert.deepEqual(held.on, [false, true, false]);
  // To the second baseman, they are off as it is hit, and the out is made at first.
  const moved = played(hit(78, -3, 15), { on: [false, true, false] });
  assert.equal(moved.by, 'second');
  assert.equal(moved.out, 'thrown');
  assert.equal(from(moved, 2).to, 3);
  assert.deepEqual(moved.on, [false, false, true]);
  // One on third comes home on a slower one, and stays on a hard one: the catcher has
  // home, and the ball would be there first.
  const scored = played(hit(60, -3, 15), { on: [false, false, true] });
  assert.deepEqual([scored.by, scored.outs, scored.runs], ['second', 1, 1]);
  const stayed = played(hit(78, -3, 15), { on: [false, false, true] });
  assert.deepEqual([stayed.outs, stayed.runs, stayed.on[2]], [1, 0, true]);
  assert.equal(played(hit(60, -3, 15), { on: [false, false, true], outs: 2 }).runs, 0);
});

test('a runner on third comes home on a deep fly that is caught, and not on a shallow one', () => {
  const deep = played(hit(84, 38, 4), { on: [false, false, true] });
  assert.equal(deep.caught, true);
  const runner = from(deep, 3);
  assert.equal(runner.to, 4);
  assert.ok(runner.sets > deep.at);
  assert.deepEqual([deep.outs, deep.runs], [1, 1]);
  assert.equal(deep.throws.at(-1).base, 4);
  // On a shallow one they stay, and the ball comes home ahead of them all the same.
  const shallow = played(hit(70, 58, 0), { on: [false, false, true] });
  assert.deepEqual([shallow.by, shallow.caught], ['centre', true]);
  assert.equal(from(shallow, 3).to, 3);
  assert.equal(shallow.runs, 0);
  assert.equal(shallow.throws.at(-1).base, 4);
  // Nobody runs on a pop to the pitcher: the catcher has home.
  const pop = played(hit(50, 58, 0), { on: [false, false, true] });
  assert.deepEqual([pop.by, pop.caught, pop.runs], ['pitcher', true, 0]);
  assert.deepEqual([pop.covers[4], pop.covers[3]], ['catcher', 'third']);
  // With two out already the catch ends it, and nobody goes anywhere.
  assert.equal(played(hit(84, 38, 4), { on: [false, false, true], outs: 2 }).runs, 0);
});

test('a ball deep in the outfield comes in by way of a cutoff, and the other one takes second', () => {
  const play = played(hit(92, 14, -20), { on: [false, true, false] });
  assert.equal(play.by, 'left');
  assert.equal(play.covers[2], 'second');
  assert.equal(play.covers[4], 'catcher');
  assert.equal(from(play, 2).to, 4);
  assert.equal(play.bases, 2);
  const [out, on] = play.throws;
  assert.equal(out.takes, 'short');
  assert.equal(out.base, undefined);
  // The runner from second is home long before it could be, so it comes in ahead of the batter.
  assert.deepEqual([on.by, on.base], ['short', 3]);
  assert.ok(on.leaves >= out.arrives + RELAYS - 1e-9);
  for (const thrown of play.throws) assert.ok(Math.hypot(thrown.to.x - thrown.from.x, thrown.to.z - thrown.from.z) <= ARM + 1e-9);
  // The cutoff goes out to where the throw is coming.
  assert.deepEqual(play.legs.short.at(-1).to, out.to);
});

test('with a runner coming home who won’t be there long before the ball, it goes home by the cutoff', () => {
  // A double to centre with a runner on first, who scores.
  const play = played(hit(74, 26, -12), { on: FIRST });
  assert.equal(play.by, 'centre');
  assert.equal(play.bases, 2);
  const runner = from(play, 1);
  assert.equal(runner.to, 4);
  assert.equal(runner.out, undefined);
  assert.equal(play.runs, 1);
  // Out to the cutoff, and on to the catcher: not across to third, ahead of the batter.
  assert.deepEqual(
    play.throws.map((thrown) => [thrown.by, thrown.takes, thrown.base]),
    [
      ['centre', 'short', undefined],
      ['short', 'catcher', 4],
    ],
  );
  // They were sure of beating it, and do, but not by much: it is a play at the plate, with
  // a slide, and isn't called until the ball is in.
  const home = runner.sets + (3 * BASES) / runner.speed;
  const ball = play.throws.at(-1).arrives;
  assert.ok(home < ball + 0.4 && home > ball - 1.8, `${home} against ${ball}`);
  assert.ok(runner.tight && runner.slides);
  assert.ok(play.calls >= ball);
  // With nobody on it is only a double, and the ball comes in ahead of the batter, to third.
  const empty = played(hit(74, 26, -12));
  assert.equal(empty.bases, 2);
  assert.equal(empty.throws.at(-1).base, 3);
  // A runner who will be home long before it isn't thrown at: from third on a single.
  const single = played(hit(70, 22, 24), { on: [false, false, true] });
  assert.equal(single.by, 'right');
  assert.equal(from(single, 3).to, 4);
  assert.equal(single.throws.at(-1).base, 2);
});

test('every base somebody could come to has a fielder going to it', () => {
  const play = played(hit(78, -3, -15), { on: LOADED });
  assert.deepEqual(play.covers, { 1: 'first', 2: 'second', 3: 'third', 4: 'catcher' });
  assert.equal(new Set(Object.values(play.covers)).size, 4);
  for (const [base, name] of Object.entries(play.covers)) assert.deepEqual(play.legs[name][0].to, AROUND[base]);
  // Hit to the right side, the shortstop takes second. The catcher has home whoever is on.
  const right = played(hit(78, -3, 15));
  assert.equal(right.by, 'second');
  assert.equal(right.covers[2], 'short');
  assert.equal(right.covers[4], 'catcher');
  // A side with no catcher has the pitcher come home, when somebody might, and the third
  // baseman when the pitcher has the ball, with the shortstop at third.
  const { catcher: _none, ...eight } = POSITIONS;
  assert.equal(played(hit(78, -3, 15), { fielders: eight }).covers[4], undefined);
  assert.equal(played(hit(78, -3, 15), { fielders: eight, on: [false, true, false] }).covers[4], 'pitcher');
  const back = played(hit(50, 58, 0), { fielders: eight, on: [false, false, true] });
  assert.deepEqual([back.by, back.covers[4], back.covers[3]], ['pitcher', 'third', 'short']);
  // Whoever fields a ball at their own base runs it there themselves.
  const own = played(hit(50, -3, 38), { fielders: { first: POSITIONS.first } });
  assert.equal(own.by, 'first');
  assert.deepEqual(own.throws, []);
  assert.deepEqual(own.legs.first.at(-1).to, AROUND[1]);
});

test('a faster runner and a weaker arm make an out into a hit', () => {
  const grounder = hit(70, -3, -20);
  assert.equal(played(grounder).out, 'thrown');
  assert.equal(played(grounder, { speed: 24 }).bases, 1);
  const weak = Object.fromEntries(Object.entries(POSITIONS).map(([name, spot]) => [name, { ...spot, throws: 30 }]));
  assert.equal(played(grounder, { fielders: weak }).bases, 1);
});

test('two are gone for by the book: the nearest force, and then first', () => {
  // First and second, one out, and a ground ball to the second baseman: to the shortstop
  // at second, and on to first. Not across the diamond for the runner going to third.
  const play = played(hit(78, -3, 15), { on: [true, true, false], outs: 1 });
  assert.equal(play.by, 'second');
  assert.deepEqual(play.throws.map((thrown) => [thrown.by, thrown.takes, thrown.base]), [['second', 'short', 2], ['short', 'first', 1]]);
  assert.deepEqual(outAt(play), [2]);
  assert.equal(from(play, 2).to, 3);
  // Nobody is tagged when the ball can be at the base ahead of them.
  assert.deepEqual(play.tags, []);
  // With the bases loaded and nobody out it is still second and first, and the run comes in.
  const loaded = played(hit(78, -3, -15), { on: LOADED });
  assert.deepEqual(loaded.throws.map((thrown) => thrown.base), [2, 1]);
  assert.equal(loaded.runs, 1);
});

test('a runner who has to run is tagged going by, when the ball can’t beat them to the base', () => {
  // First and second, and a slow roller that the third baseman comes in for. Nobody can be
  // at third with the ball ahead of the runner from second, who is going right past.
  const roller = hit(50, 0, -18);
  const play = played(roller, { on: [true, true, false], outs: 2 });
  assert.equal(play.by, 'third');
  const lead = from(play, 2);
  assert.deepEqual([lead.out.how, lead.out.base], ['tagged', 3]);
  assert.deepEqual(play.tags, [{ by: 'third', at: lead.out.when, where: lead.out.where }]);
  assert.deepEqual(play.throws, []);
  assert.equal(play.outs, 1);
  // They are tagged on the way there, and stop: part of the way along the line, before
  // they would have got to the base, and after the third baseman has the ball.
  const [second, third] = [AROUND[2], AROUND[3]];
  const along = Math.hypot(lead.out.where.x - second.x, lead.out.where.z - second.z);
  const short = Math.hypot(lead.out.where.x - third.x, lead.out.where.z - third.z);
  assert.ok(along > 2 && short > 2 && Math.abs(along + short - BASES) < 1e-6);
  assert.equal(lead.stops, lead.out.when);
  assert.ok(lead.out.when > play.at && lead.out.when < lead.sets + BASES / lead.speed);
  assert.ok(!lead.slides && !lead.tight);
  // Whoever tags them is within reach of where they are tagged by then, a few steps from the ball.
  const stood = play.legs.third.at(-1);
  assert.ok(Math.hypot(stood.to.x - lead.out.where.x, stood.to.z - lead.out.where.z) <= 3 + 1e-6);
  assert.ok(Math.hypot(play.where.x - lead.out.where.x, play.where.z - lead.out.where.z) <= 11 + 1e-6);
  assert.ok(stood.by <= lead.out.when + 0.05);
  // With nobody out the ball goes on from the tag: to second for the force there.
  const more = played(roller, { on: [true, true, false] });
  assert.equal(from(more, 2).out.how, 'tagged');
  assert.equal(more.throws[0].base, 2);
  assert.ok(more.throws[0].leaves >= from(more, 2).out.when);
  assert.equal(from(more, 1).out.how, 'forced');
  assert.deepEqual(more.on, [from(more, 0).who, false, false]);
});

test('whoever tags a runner is within reach of them, and it is only ever a runner who had to run', () => {
  const chance = chances(17);
  let tags = 0;
  for (let each = 0; each < 6000; each += 1) {
    const on = [chance() < 0.6, chance() < 0.5, chance() < 0.3];
    const made = played(hit(40 + chance() * 60, -8 + chance() * 40, -44 + chance() * 88), { on: on.map((there) => there && { speed: 14 + chance() * 8 }), outs: Math.floor(chance() * 3), chance });
    for (const tag of made.tags ?? []) {
      tags += 1;
      const runner = made.runners.find((each) => each.out?.where === tag.where);
      assert.equal(runner.out.how, 'tagged');
      assert.equal(runner.stops, tag.at);
      // Only somebody who had to run, and was between their base and the next.
      assert.ok(runner.forced && runner.out.base === runner.from + 1);
      assert.ok(tag.at < runner.sets + BASES / runner.speed);
      // Whoever made it was within reach of them by then, wherever they went afterward.
      const reached = made.legs[tag.by].filter((leg) => leg.by <= tag.at + 0.05).map((leg) => Math.hypot(leg.to.x - tag.where.x, leg.to.z - tag.where.z));
      assert.ok(Math.min(...reached) <= 3 + 1e-6, `${tag.by} tagged from ${Math.min(...reached)} feet`);
    }
    // Whoever is tagged is out, and isn't on a base afterward.
    for (const runner of made.runners) if (runner.out) assert.ok(!made.on.includes(runner.who) || runner.who === true);
  }
  assert.ok(tags > 10, `only ${tags} tags`);
});

test('with two out a routine ball is just thrown to first', () => {
  for (const [spray, by] of [[-15, 'short'], [-34, 'third']]) {
    const play = played(hit(79, -3, spray), { on: [true, true, false], outs: 2 });
    assert.equal(play.by, by);
    assert.deepEqual(play.throws.map((thrown) => [thrown.takes, thrown.base]), [['first', 1]]);
    assert.equal(play.out, 'thrown');
  }
  // A slow one the batter would beat is the surest force there is.
  const slow = played(hit(50, -3, -15), { on: [true, true, false], outs: 2 });
  assert.equal(slow.outs, 1);
  assert.notEqual(slow.out, 'thrown');
});

test('an infielder laid out stops a ball that was going through, and holds it when there is nobody to get', () => {
  // Past the third baseman's glove side, hard: it was the left fielder's.
  const stop = played(hit(84, -2, -30));
  assert.deepEqual([stop.by, stop.stopped, stop.dived], ['third', true, true]);
  // The ball is knocked down, so it is a while before it can be thrown: they have to get
  // up, and to pick it up.
  const [thrown] = stop.throws;
  if (thrown) assert.ok(thrown.leaves >= stop.at + HOLDS + 0.7 - 1e-9);
  assert.equal(stop.bases, 1);
  // A little further over nobody can reach it, and it is a single to left.
  const through = played(hit(84, -2, -26));
  assert.deepEqual([through.by, through.stopped], ['left', false]);
  // With a runner who doesn't have to go and nobody to be had, the ball is held.
  const held = played(hit(84, -2, -30), { on: [false, true, false] });
  if (held.stopped && held.outs === 0 && held.throws.length === 0) assert.equal(from(held, 2).to >= 2, true);
  // One hit at somebody is picked up, not dived for.
  assert.equal(played(hit(78, -3, -15)).stopped, false);
});

test('a ball over an outfielder’s head is a double: they have to go back and turn round', () => {
  const over = played(hit(88, 34, 4));
  assert.deepEqual([over.by, over.caught], ['centre', false]);
  assert.ok(Math.hypot(over.where.x, over.where.z) > Math.hypot(POSITIONS.centre.x, POSITIONS.centre.z) + 15);
  assert.equal(over.bases, 2);
  assert.ok(over.throws[0].leaves >= over.at + 1.25 + 0.5 - 1e-9);
});

test('a throw can be in the dirt or wide, and a wide one lets the runner off', () => {
  const routine = hit(78, -3, -15);
  const good = played(routine);
  assert.equal(good.out, 'thrown');
  assert.equal(good.muffed, undefined);
  assert.ok(good.throws.every((thrown) => !thrown.low && !thrown.wide));

  // Dug out of the dirt at first it is still in time, a moment later.
  const low = played(routine, { chance: () => 0.05 });
  assert.equal(low.throws[0].low, true);
  assert.equal(low.out, 'thrown');
  assert.ok(from(low, 0).out.when > from(good, 0).out.when);
  // On a slower ball that moment is the difference.
  const slow = hit(64, -3, -15);
  assert.equal(played(slow).out, 'thrown');
  assert.deepEqual([played(slow, { chance: () => 0.05 }).bases, played(slow, { chance: () => 0.05 }).muffed], [1, 'low']);

  // A wide one pulls the first baseman off the base, and the batter is safe.
  const wide = played(routine, { chance: () => 0 });
  assert.equal(wide.throws[0].wide, true);
  assert.deepEqual([wide.bases, wide.outs, wide.muffed, wide.hit], [1, 0, 'wide', true]);
  const steps = wide.legs.first;
  assert.equal(steps.length, 3);
  assert.ok(Math.abs(Math.hypot(steps[1].to.x - AROUND[1].x, steps[1].to.z - AROUND[1].z) - 4) < 1e-9);
  assert.deepEqual(steps[2].to, AROUND[1]);
  // A fielder with a sure arm doesn't throw one away.
  const sure = Object.fromEntries(Object.entries(POSITIONS).map(([name, spot]) => [name, { ...spot, low: 0, wide: 0 }]));
  assert.equal(played(routine, { chance: () => 0, fielders: sure }).out, 'thrown');
});

test('a throw on a tight play is marked, for whoever takes it to stretch for', () => {
  // A ground ball to short the batter only just loses to: the first baseman stretches.
  const close = played(hit(70, -3, -15));
  assert.equal(close.out, 'thrown');
  const [toFirst] = close.throws;
  assert.ok(from(close, 0).sets + 60 / 17 - toFirst.arrives < 0.35);
  assert.equal(toFirst.tight, true);
  // One hit hard is there in plenty of time, and is just caught.
  assert.equal(played(hit(100, -3, -15)).throws[0].tight, undefined);
  // With a runner forced at second by a mile, that throw isn't either.
  const [toSecond] = played(hit(62, -3, -15), { on: FIRST }).throws;
  assert.equal(toSecond.tight, undefined);
});

test('whoever was on base, and whoever batted, is who is on base afterward', () => {
  const [ann, bo, cy] = [{ name: 'Ann' }, { name: 'Bo' }, { name: 'Cy', speed: 24 }];
  // A single to right with Ann on first and Cy on third: Cy scores and Ann moves up.
  const play = played(hit(88, 14, 24), { on: [ann, false, cy], who: bo });
  assert.equal(play.bases, 1);
  assert.equal(play.on[0], bo);
  assert.ok(play.on.includes(ann));
  assert.ok(!play.on.includes(cy));
  assert.equal(from(play, 3).who, cy);
  // A runner with a speed of their own runs at it.
  assert.equal(from(play, 3).speed, 24);
  assert.equal(from(play, 1).speed, 17);
  // Forced at second, Ann is gone and Bo is on first.
  const forced = played(hit(62, -3, -15), { on: [ann, false, false], who: bo });
  assert.deepEqual(forced.on, [bo, false, false]);
  // With nobody said, a runner is just somebody.
  assert.deepEqual(played(hit(88, 14, 24)).on.filter(Boolean), [true]);
});

test('a fielder dives for a ball at full stretch, and a runner slides when it is close', () => {
  // A soft liner past third with a runner on first: the third baseman lays out for it, and
  // the throw and the runner get to second together.
  const play = played(hit(48, 25, -21), { on: FIRST });
  assert.deepEqual([play.by, play.dived], ['third', true]);
  assert.equal(from(play, 1).slides, true);
  assert.equal(from(play, 0).slides, false);
  // They are longer getting rid of it than a fielder who stayed on their feet, but not by
  // so much that a dive never gets anybody: up and throwing in a little over a second.
  assert.ok(play.throws[0].leaves >= play.at + HOLDS + 0.3 - 1e-9);
  assert.ok(played(hit(48, 25, -21)).throws[0].leaves <= play.at + HOLDS + 0.3 + 1e-9);
  // A ground ball hit at somebody is neither.
  const routine = played(hit(78, -3, -15));
  assert.equal(routine.dived, false);
  assert.ok(routine.runners.every((runner) => !runner.slides));

  const chance = chances(5);
  const seen = { dives: 0, catches: 0, deep: 0, slides: 0, plays: 0 };
  for (let each = 0; each < 1500; each += 1) {
    const on = [chance() < 0.4, chance() < 0.3, chance() < 0.2];
    const made = played(hit(45 + chance() * 63, -8 + chance() * 50, -44 + chance() * 88), { on });
    if (!made.by) continue;
    seen.plays += 1;
    if (made.dived) {
      seen.dives += 1;
      if (made.caught) seen.catches += 1;
      if (made.caught && ['left', 'centre', 'right'].includes(made.by)) seen.deep += 1;
      const ran = Math.hypot(made.where.x - POSITIONS[made.by].x, made.where.z - POSITIONS[made.by].z);
      // A ball knocked down can be right beside them: there was no time to move.
      if (!made.stopped) assert.ok(ran > 12, `${made.by} dived after ${ran} feet`);
      // An outfielder only dives for a fly at the end of a long run.
      if (made.caught && ['left', 'centre', 'right'].includes(made.by)) assert.ok(ran > 26, `${made.by} dived after ${ran} feet`);
    }
    for (const runner of made.runners) {
      if (!runner.slides) continue;
      seen.slides += 1;
      // Never into first, and never on a base they were standing on.
      assert.ok(runner.to > Math.max(1, runner.from), JSON.stringify(runner));
    }
  }
  // Both happen, and neither on every play. A diving catch in the outfield is a rare thing.
  assert.ok(seen.dives > 20 && seen.dives < seen.plays / 6, JSON.stringify(seen));
  assert.ok(seen.catches > 5, JSON.stringify(seen));
  assert.ok(seen.deep < seen.plays / 100, JSON.stringify(seen));
  assert.ok(seen.slides > 20 && seen.slides < seen.plays / 6, JSON.stringify(seen));
});

test('whatever is hit, nobody shares a base, passes a runner, or is out twice', () => {
  const chance = chances(3);
  for (let each = 0; each < 1500; each += 1) {
    const on = [chance() < 0.45, chance() < 0.35, chance() < 0.25];
    const outs = Math.floor(chance() * 3);
    const play = played(hit(45 + chance() * 63, -8 + chance() * 55, -50 + chance() * 100), { on, outs });
    if (play.foul) continue;
    const told = `${JSON.stringify(on)} with ${outs} out: ${JSON.stringify(play.runners)}`;
    assert.equal(play.runners.length, on.filter(Boolean).length + 1, told);
    assert.ok(outs + play.outs <= 3, told);
    const safe = play.runners.filter((runner) => !runner.out);
    const ends = safe.map((runner) => runner.to).filter((base) => base < 4);
    assert.equal(new Set(ends).size, ends.length, told);
    // The lead one first, and each ends up behind the one ahead.
    for (let nth = 1; nth < safe.length; nth += 1) assert.ok(safe[nth].to < safe[nth - 1].to || safe[nth - 1].to === 4, told);
    for (const runner of play.runners) assert.ok(runner.to >= runner.from && runner.to <= 4, told);
    assert.ok(play.runs <= safe.filter((runner) => runner.to === 4).length, told);
    assert.ok(play.ends >= play.calls && play.calls >= (play.at ?? 0), told);
    for (const thrown of play.throws ?? []) assert.ok(thrown.arrives > thrown.leaves && thrown.leaves >= play.at, told);
  }
});

test('nobody gets anywhere faster than they can run', () => {
  for (const [speed, loft, spray] of [[60, -4, 0], [70, 5, -30], [85, 20, 35], [95, 30, -10], [75, 50, 20], [100, 12, 0]]) {
    const flight = hit(speed, loft, spray);
    const play = played(flight, { on: LOADED });
    if (!play.by) continue;
    for (const [name, legs] of Object.entries(play.legs)) {
      const far = Math.hypot(legs[0].to.x - POSITIONS[name].x, legs[0].to.z - POSITIONS[name].z);
      assert.ok(legs[0].by + 1e-9 >= REACTS + far / FIELDER_RUNS - 0.06, `${name} ran ${far} feet by ${legs[0].by}`);
    }
    assert.ok(play.ends >= play.at);
  }
});

test('a fielder on the way is where they should be, leg by leg', () => {
  assert.ok(runnerAt(1) > 3.3 && runnerAt(1) < 4.2);
  assert.ok(runnerAt(2) - runnerAt(1) === BASES / 17);
  const stood = POSITIONS.short;
  const legs = [{ to: AROUND[2], by: 3 }, { to: AROUND[1], from: 4, by: 6 }];
  assert.deepEqual(onTheWay(stood, legs, 0), { ...stood, y: 0, moving: false });
  assert.deepEqual(onTheWay(stood, legs, REACTS), { ...stood, y: 0, moving: false });
  assert.equal(onTheWay(stood, legs, 1).moving, true);
  const there = onTheWay(stood, legs, 3);
  assert.ok(Math.abs(there.x - AROUND[2].x) < 1e-9 && Math.abs(there.z - AROUND[2].z) < 1e-9);
  // Waiting there until the next leg starts, then half way along it, then there.
  assert.deepEqual(onTheWay(stood, legs, 4), there);
  const half = onTheWay(stood, legs, 5);
  assert.ok(Math.abs(half.x - (AROUND[2].x + AROUND[1].x) / 2) < 1e-9 && half.moving);
  assert.deepEqual(onTheWay(stood, legs, 9), { x: AROUND[1].x, y: 0, z: AROUND[1].z, moving: false });
});

test('a ball over the fence has the outfielder it goes over run back for it, and watch it go', () => {
  const homer = hit(108, 30, -25);
  assert.equal(homer.kind, 'homer');
  const play = played(homer, { on: [true, false, false] });
  // It is still nobody's ball, and everybody scores.
  assert.equal(play.by, undefined);
  assert.deepEqual([play.bases, play.runs, play.outs], [4, 2, 0]);
  assert.equal(play.watches, 'left');
  assert.deepEqual(Object.keys(play.legs).sort(), ['catcher', 'left']);
  const [{ to, by }] = play.legs.left;
  // They pull up short of the fence, under where it went over, having gone back from where they stood.
  const out = Math.hypot(to.x, to.z);
  assert.ok(out < 200 && out > 190, `pulled up ${out} feet out`);
  assert.ok(out > Math.hypot(POSITIONS.left.x, POSITIONS.left.z) + 20);
  assert.ok(to.x < 0);
  assert.ok(by > REACTS);
  // To the other side it is the right fielder's to chase, and straight away the centre fielder's.
  assert.equal(played(hit(108, 30, 25)).watches, 'right');
  assert.equal(played(hit(108, 30, 1)).watches, 'centre');
});

test('whoever hits one over the fence watches it go, and the catcher comes out in front of the plate', () => {
  const play = played(hit(108, 30, -25), { on: [true, false, false] });
  const batter = play.runners.find((runner) => runner.from === 0);
  // The batter stands there a moment longer than on any other hit, and still gets home.
  assert.equal(batter.sets, ADMIRES);
  assert.ok(ADMIRES > runnerAt(0) + 0.5);
  assert.ok(play.ends >= ADMIRES + (4 * BASES) / 17);
  // A runner on base doesn't wait for them.
  assert.ok(play.runners.find((runner) => runner.from === 1).sets < ADMIRES);
  // The catcher walks out toward the mound once it is plain the ball is gone, clear of the
  // lines from third and to first, and is there long before anybody comes home.
  const [{ to, from, by }] = play.legs.catcher;
  assert.ok(to.z > 6 && to.z < 15 && Math.abs(to.x) < 2, JSON.stringify(to));
  assert.ok(to.z / Math.SQRT2 > 4);
  assert.ok(from > 1 && by > from && by < 5);
  const stands = onTheWay(POSITIONS.catcher, play.legs.catcher, 0.5);
  assert.deepEqual([stands.x, stands.z, stands.moving], [POSITIONS.catcher.x, POSITIONS.catcher.z, false]);
  assert.ok(onTheWay(POSITIONS.catcher, play.legs.catcher, (from + by) / 2).moving);
  // On any other hit the batter is off at once.
  assert.ok(played(hit(75, 5, -18)).runners.find((runner) => runner.from === 0).sets < 0.5);
  // With nobody in the field there is nobody to step out, and the batter still watches.
  const practice = alone(hit(108, 30, -25));
  assert.equal(practice.runners[0].sets, ADMIRES);
});

test('a fielder on the way somewhere says where they are going, and nothing once they are there', () => {
  const legs = [{ to: { x: 10, z: 60 }, by: 2 }];
  const going = onTheWay({ x: 0, z: 46 }, legs, 1);
  assert.equal(going.moving, true);
  assert.deepEqual(going.going, { x: 10, z: 60 });
  const there = onTheWay({ x: 0, z: 46 }, legs, 3);
  assert.equal(there.moving, false);
  assert.equal(there.going, undefined);
});

test('a fielder who dived is back on their feet before they run anywhere with the ball', () => {
  const chance = chances(9);
  const carried = [];
  for (let each = 0; each < 8000; each += 1) {
    const on = [chance() < 0.6, chance() < 0.3, chance() < 0.2];
    const made = played(hit(45 + chance() * 63, -8 + chance() * 50, -44 + chance() * 88), { on });
    if (!made.dived) continue;
    // Whatever they do after the dive but throw it: take it to a base themselves.
    for (const leg of (made.legs[made.by] ?? []).slice(1)) {
      carried.push(leg.from - made.at);
      // They don't slide across the ground while they are still getting up.
      assert.ok(leg.from - made.at >= 1 - 1e-9, `${made.by} was off ${leg.from - made.at} of a second after diving`);
      assert.ok(leg.by > leg.from);
    }
  }
  assert.ok(carried.length > 20, `only ${carried.length} dived and then carried it`);
});
