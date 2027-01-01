// A side's lineup card: the order its nine bat in, and who is at each place in the field.
//
// Everybody on a side is somebody with an `id`, a `name` and `stats`: one of the kids from
// down the road as they are, or a player of the arcade as they built themselves. A lineup
// only ever holds ids, so it can be kept and read back.

import { battingOrder, fits, inTheField, suited } from './positions.js';
import { USUAL } from './stats.js';

/** The places in the field, in the order a scorer numbers them, with what each is called for short. */
export const PLACES = ['pitcher', 'catcher', 'first', 'second', 'third', 'short', 'left', 'centre', 'right'];
export const SHORT = { pitcher: 'P', catcher: 'C', first: '1B', second: '2B', third: '3B', short: 'SS', left: 'LF', centre: 'CF', right: 'RF' };

/** Where each place is, as a coach would say it. */
export const AT = {
  pitcher: 'on the mound',
  catcher: 'behind the plate',
  first: 'at first base',
  second: 'at second base',
  third: 'at third base',
  short: 'at shortstop',
  left: 'in left field',
  centre: 'in center field',
  right: 'in right field',
};
// The places a coach looks at first: the mound, then up the middle, then the rest.
const MATTERS = ['pitcher', 'centre', 'short', 'catcher', 'second', 'third', 'first', 'right', 'left'];

const KEYS = ['contact', 'power', 'bunt', 'speed', 'fielding', 'defense', 'pitching', 'control', 'velocity', 'break'];

/**
 * The ten stats of a player of the arcade, from the build they made: what they placed
 * points in is theirs, and anything a build doesn't have yet is as the game plays it.
 */
export const statsOf = (build = {}, soon = []) =>
  Object.fromEntries(KEYS.map((key) => [key, Number.isInteger(build[key]) && !soon.includes(key) ? build[key] : USUAL]));

/**
 * The lineup a coach would write for a side: the order from who gets on and who hits it
 * furthest, and the places from who suits each best, with range and speed up the middle.
 */
export function coached(side) {
  const field = inTheField(side);
  return {
    order: battingOrder(side).map((each) => each.id),
    places: Object.fromEntries(PLACES.filter((place) => field[place]).map((place) => [place, field[place].id])),
  };
}

/** Whether a lineup is a whole one for a side: each of them once in the order, and once in the field. */
export function whole(lineup, side) {
  const ids = side.map((each) => each.id).sort();
  const same = (some) => Array.isArray(some) && some.length === ids.length && [...some].sort().every((id, nth) => id === ids[nth]);
  if (!lineup || typeof lineup !== 'object' || !same(lineup.order)) return false;
  const places = lineup.places && typeof lineup.places === 'object' ? lineup.places : {};
  const filled = PLACES.slice(0, ids.length);
  return Object.keys(places).length === filled.length && same(filled.map((place) => places[place]));
}

/** A lineup from what was kept, if it still fits the side, and otherwise the coach's. */
export const lineupFrom = (kept, side) => (whole(kept, side) ? { order: [...kept.order], places: { ...kept.places } } : coached(side));

/** Where somebody plays in a lineup, and where they bat, counting from one. */
export const placeOf = (lineup, id) => PLACES.find((place) => lineup.places[place] === id);
export const spotOf = (lineup, id) => lineup.order.indexOf(id) + 1;

/** A lineup with two of them changed over in the batting order. */
export function batting(lineup, one, other) {
  const [a, b] = [lineup.order.indexOf(one), lineup.order.indexOf(other)];
  if (a < 0 || b < 0 || a === b) return lineup;
  const order = [...lineup.order];
  [order[a], order[b]] = [order[b], order[a]];
  return { ...lineup, order };
}

/**
 * A lineup with somebody moved to bat so many from the top, counting from nothing.
 * Everybody between where they were and where they are now moves one the other way.
 */
export function slotted(lineup, id, nth) {
  const from = lineup.order.indexOf(id);
  const to = Math.max(0, Math.min(lineup.order.length - 1, nth));
  if (from < 0 || !Number.isInteger(nth) || from === to) return lineup;
  const order = lineup.order.filter((each) => each !== id);
  order.splice(to, 0, id);
  return { ...lineup, order };
}

/**
 * A lineup with somebody moved to a place in the field. Whoever was there goes to where
 * they came from, so nobody is left out and no place is left empty.
 */
export function moved(lineup, id, place) {
  const from = placeOf(lineup, id);
  if (!from || !Object.hasOwn(lineup.places, place) || from === place) return lineup;
  return { ...lineup, places: { ...lineup.places, [place]: id, [from]: lineup.places[place] } };
}

/** Whether a lineup is the one a coach would write for the side. */
export function asCoached(lineup, side) {
  const coach = coached(side);
  return coach.order.every((id, nth) => lineup.order[nth] === id) && PLACES.every((place) => coach.places[place] === lineup.places[place]);
}

/**
 * What a coach says about a lineup: the first thing they would change, with `who` they
 * would move and the `place` they would move them to, or that they like it as it is. They
 * only speak up about somebody who is out of place where the coach has somebody who isn't.
 */
export function coachSays(lineup, side) {
  const one = (id) => side.find((each) => each.id === id);
  const coach = coached(side);
  for (const place of MATTERS) {
    const [there, better] = [one(lineup.places[place]), one(coach.places[place])];
    if (!there || !better || there === better || fits(place, there.stats) === 'good') continue;
    if (suited(place, better.stats) <= suited(place, there.stats)) continue;
    return { says: `Coach would put ${better.name} ${AT[place]}.`, who: better.id, place };
  }
  return { says: asCoached(lineup, side) ? 'Coach wrote this one.' : 'Coach likes it.' };
}
