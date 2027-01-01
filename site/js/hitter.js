// The computer's batter, for when a player pitches: whether they swing at a pitch, whether
// the swing misses, and how far out its timing is. What the bat then does to the ball is the
// same as for a player's swing, in contact.js.
//
// A pitch on a corner is taken more often, missed more often and timed worse than one over
// the middle. A changeup has a batter out in front, and a curve is missed more, but less so
// when the pitch before was the same. A fat one is seen all the way. A pitch outside the
// zone is mostly let go for a ball, less so the nearer it is, and one that is chased is
// missed more and hit softer. A pitcher with more velocity is harder to time, and one with
// more break fools a batter more.

import { edgeOf, outside } from './mound.js';

// How often a batter swings: at a pitch in the middle, at one in a corner, and at anything
// in the zone with two strikes on them.
const SWINGS = { middle: 0.86, corner: 0.52, protecting: 0.95 };
// How often a batter chases a pitch that is only just a ball, how far out a pitch is, in
// feet, for that to be a third as often, and how much more often with two strikes.
const CHASES = { just: 0.42, fades: 0.3, protecting: 1.4 };
// How often a swing misses a fastball in the middle, how much more often one in a corner,
// how much more often each of the other pitches, and how much more often a pitch that is
// half a foot outside or further.
const MISSES = { middle: 0.1, corner: 0.24, changeup: 0.12, curve: 0.18, outside: 0.35 };
// How far out a swing's timing is, in milliseconds: in the middle, in a corner, how much
// wider on a curve, and how far out in front on a changeup.
const TIMING = { middle: 80, corner: 125, curve: 25, changeup: -55 };
// How much of a pitch's surprise is left when the one before was the same, and on a fat one.
const SEEN_BEFORE = 0.5;
const FAT = 0.4;
// How hard a ball is hit, as a share of how hard the bat could hit it: a fat one, one in the
// middle, and how much less in a corner, when the batter was fooled, and well outside.
const SOLID = { fat: 1, middle: 0.94, corner: 0.12, fooled: 0.06, outside: 0.2 };
// How far outside a pitch is, in feet, for a chase at it to be as bad as it gets.
const WELL_OUTSIDE = 0.5;
// What each level of a pitcher's velocity above the usual does to a batter's timing and to
// how often they miss, and what each level of break does to how much a pitch fools them.
const HEAT = { timing: 0.08, misses: 0.02 };
const BITE = 0.15;

// Near enough a bell: mostly close to nothing, now and then a long way out.
const bell = (chance) => (chance() + chance() + chance() - 1.5) * 2;

/**
 * What a batter makes of a pitch: where it goes `to`, which `kind` it is, how many
 * `strikes` they have, the kind of the `last` pitch they saw, and whether it is a `fat` one.
 * `heat` and `bite` are how many levels above the usual the pitcher's velocity and break
 * are. Answers whether they swing, and for a swing whether it `misses`, how many
 * milliseconds `early` the bat is, less than nothing being too soon, and how `solid` the bat
 * is on it.
 */
export function faced({ to, kind = 'fastball', strikes = 0, last, fat = false, heat = 0, bite = 0 }, chance = Math.random) {
  const edge = edgeOf(to);
  const out = outside(to);
  const far = Math.min(1, out / WELL_OUTSIDE);
  const fooled = kind === 'fastball' ? 0 : (last === kind ? SEEN_BEFORE : 1) * (fat ? FAT : 1) * Math.max(0.4, 1 + BITE * bite);
  // A fat one is seen all the way, however hard it was thrown.
  const hot = fat ? 0 : heat;
  const protecting = strikes >= 2;
  const inTheZone = protecting ? SWINGS.protecting : SWINGS.middle + (SWINGS.corner - SWINGS.middle) * edge;
  // A pitch that fools them is chased further.
  const chased = Math.min(0.9, CHASES.just * 3 ** (-out / CHASES.fades) * (1 + 0.6 * fooled) * (protecting ? CHASES.protecting : 1));
  if (chance() >= (out > 0 ? chased : inTheZone)) return { swings: false };
  const misses = chance() < Math.max(0.02, MISSES.middle + MISSES.corner * edge + (MISSES[kind] ?? 0) * fooled + MISSES.outside * far + HEAT.misses * hot);
  const spread = (TIMING.middle + (TIMING.corner - TIMING.middle) * edge + (kind === 'curve' ? TIMING.curve * fooled : 0)) * Math.max(0.6, 1 + HEAT.timing * hot);
  const early = bell(chance) * spread + (kind === 'changeup' ? TIMING.changeup * fooled : 0);
  const solid = fat ? SOLID.fat : SOLID.middle - SOLID.corner * edge - SOLID.fooled * fooled - SOLID.outside * far;
  return { swings: true, misses, early, solid };
}
