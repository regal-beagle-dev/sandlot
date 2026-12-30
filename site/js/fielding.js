// Fielders, who play by themselves: who gets to a ball that is hit, whether it is caught,
// where it is thrown, and how far the batter gets before it arrives.
//
// Nothing here is drawn. A play is worked out the moment the ball leaves the bat, as times
// and places, and the game then shows it happening.

import { BASES, MOUND } from './field.js';
import { AROUND, RUNS } from './running.js';

/**
 * Where each fielder stands before a pitch. There is no catcher: the pitcher covers home.
 * The outfielders play in, the way children do, so a ball hit over them is extra bases.
 */
export const POSITIONS = {
  pitcher: { x: 0, z: MOUND.z },
  first: { x: 37, z: 55 },
  second: { x: 22, z: 84 },
  short: { x: -22, z: 84 },
  third: { x: -37, z: 55 },
  left: { x: -72, z: 125 },
  centre: { x: 0, z: 148 },
  right: { x: 72, z: 125 },
};

/** How fast a fielder runs, in feet a second, and how long before they start. */
export const FIELDER_RUNS = 14;
export const REACTS = 0.45;
/** How fast a ball is thrown, in feet a second, and how long a fielder holds it first. */
export const THROWS = 52;
export const HOLDS = 0.85;
// A ball no higher than this can be picked up or stopped as it goes by, in feet.
const WITHIN_REACH = 4.5;
// How long after the ball is hit a batter is out of the box and running.
const GETS_GOING = 0.3;
// A runner only tries for another base if they would be there this long before the ball.
const SURE_BY = 0.3;

// Who takes a throw at each base, in the order they are asked.
const COVERS = { 1: ['first', 'second', 'pitcher'], 2: ['second', 'short'], 3: ['third', 'short'], 4: ['pitcher', 'first', 'third'] };

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const getsTo = (from, spot) => REACTS + apart(from, spot) / FIELDER_RUNS;

/** When a batter who runs `bases` of them gets there, in seconds after the ball is hit. */
export const runnerAt = (bases) => GETS_GOING + (bases * BASES) / RUNS;

/**
 * What the fielders make of a hit. `flight` is the ball's, from flight.js. It answers:
 *
 * - `by`, who fields it, `at`, when they have it, and `where`
 * - `caught`, whether that was before it came down, which is an out
 * - `to`, the base it is thrown to, `takes`, who is there for it, and `arrives`, when
 * - `bases`, how far the batter gets: none if they are out
 * - `out`, `caught` or `thrown`, when they are
 * - `ends`, when it is all over
 *
 * A ball over the fence or foul is nobody's: it has `bases` and `ends`, and no fielder.
 */
export function played(flight, fielders = POSITIONS) {
  if (flight.kind === 'homer') return { bases: 4, ends: Math.max(flight.lasts, runnerAt(4)) };
  if (flight.kind === 'foul') return { bases: 0, foul: true, ends: flight.lasts };

  const names = Object.keys(fielders);
  // In the air: whoever can be under it soonest, if anybody can be there before it is down.
  if (flight.kind !== 'grounder') {
    const under = { x: flight.lands.x, z: flight.lands.z };
    const soonest = names
      .map((name) => ({ name, when: getsTo(fielders[name], under) }))
      .sort((a, b) => a.when - b.when)[0];
    if (soonest.when <= flight.downAfter) {
      return { by: soonest.name, at: flight.downAfter, where: under, caught: true, bases: 0, out: 'caught', ends: flight.downAfter + 0.4 };
    }
  }

  // On the ground: the first moment anybody can be where the ball is.
  let got;
  const from = flight.kind === 'grounder' ? 0 : flight.downAfter;
  for (let when = from; when <= flight.lasts && !got; when += 0.05) {
    const ball = flight.at(when);
    if (ball.y > WITHIN_REACH) continue;
    const there = names.filter((name) => getsTo(fielders[name], ball) <= when).sort((a, b) => apart(fielders[a], ball) - apart(fielders[b], ball))[0];
    if (there) got = { by: there, at: when, where: { x: ball.x, z: ball.z } };
  }
  if (!got) {
    // It stopped before anybody got to it: the nearest one goes and gets it.
    const rests = { x: flight.rests.x, z: flight.rests.z };
    const nearest = names.sort((a, b) => apart(fielders[a], rests) - apart(fielders[b], rests))[0];
    got = { by: nearest, at: Math.max(flight.lasts, getsTo(fielders[nearest], rests)), where: rests };
  }

  // When the ball can be at a base: thrown there, to someone who has had time to get there.
  // When the ball can be at a base: thrown there, to someone who has had time to get there,
  // or carried there by whoever has it, whichever is sooner.
  const thrownTo = (base) => {
    const bag = AROUND[base];
    const carried = { to: base, takes: got.by, arrives: got.at + apart(got.where, bag) / FIELDER_RUNS };
    const other = COVERS[base].find((name) => name !== got.by && name in fielders);
    if (!other) return carried;
    const thrown = Math.max(got.at + HOLDS + apart(got.where, bag) / THROWS, getsTo(fielders[other], bag));
    return thrown < carried.arrives ? { to: base, takes: other, arrives: thrown } : carried;
  };

  // The batter has to run to first. After that they go on only when they are sure of it.
  let bases = runnerAt(1) < thrownTo(1).arrives ? 1 : 0;
  while (bases >= 1 && bases < 3 && runnerAt(bases + 1) + SURE_BY < thrownTo(bases + 1).arrives) bases += 1;
  const thrown = thrownTo(bases === 0 ? 1 : Math.min(bases + 1, 4));
  return {
    ...got,
    caught: false,
    ...thrown,
    bases,
    ...(bases === 0 ? { out: 'thrown' } : {}),
    ends: Math.max(thrown.arrives, runnerAt(Math.max(1, bases))) + 0.3,
  };
}

/** Where a fielder who is going somewhere is, having set off after reacting to arrive on time. */
export function onTheWay(from, to, arrives, seconds) {
  const share = Math.min(1, Math.max(0, (seconds - REACTS) / Math.max(0.01, arrives - REACTS)));
  return { x: from.x + (to.x - from.x) * share, y: 0, z: from.z + (to.z - from.z) * share };
}
