// The computer's batter, for when a player pitches: whether they swing at a pitch, whether
// the swing misses, and how far out its timing is. What the bat then does to the ball is the
// same as for a player's swing, in contact.js.
//
// A pitch on a corner is taken more often, missed more often and timed worse than one over
// the middle. A changeup has a batter out in front, and a curve is missed more, but less so
// when the pitch before was the same. A fat one is seen all the way.

import { edgeOf } from './mound.js';

// How often a batter swings: at a pitch in the middle, at one in a corner, and at anything
// with two strikes on them.
const SWINGS = { middle: 0.86, corner: 0.52, protecting: 0.95 };
// How often a swing misses a fastball in the middle, how much more often one in a corner,
// and how much more often each of the other pitches.
const MISSES = { middle: 0.1, corner: 0.24, changeup: 0.12, curve: 0.18 };
// How far out a swing's timing is, in milliseconds: in the middle, in a corner, how much
// wider on a curve, and how far out in front on a changeup.
const TIMING = { middle: 80, corner: 125, curve: 25, changeup: -55 };
// How much of a pitch's surprise is left when the one before was the same, and on a fat one.
const SEEN_BEFORE = 0.5;
const FAT = 0.4;
// How hard a ball is hit, as a share of how hard the bat could hit it: a fat one, one in the
// middle, and how much less in a corner and when the batter was fooled.
const SOLID = { fat: 1, middle: 0.94, corner: 0.12, fooled: 0.06 };

// Near enough a bell: mostly close to nothing, now and then a long way out.
const bell = (chance) => (chance() + chance() + chance() - 1.5) * 2;

/**
 * What a batter makes of a pitch: where it goes `to`, which `kind` it is, how many
 * `strikes` they have, the kind of the `last` pitch they saw, and whether it is a `fat` one.
 * Answers whether they swing, and for a swing whether it `misses`, how many milliseconds
 * `early` the bat is, less than nothing being too soon, and how `solid` the bat is on it.
 */
export function faced({ to, kind = 'fastball', strikes = 0, last, fat = false }, chance = Math.random) {
  const edge = edgeOf(to);
  const swings = chance() < (strikes >= 2 ? SWINGS.protecting : SWINGS.middle + (SWINGS.corner - SWINGS.middle) * edge);
  if (!swings) return { swings: false };
  const fooled = kind === 'fastball' ? 0 : (last === kind ? SEEN_BEFORE : 1) * (fat ? FAT : 1);
  const misses = chance() < MISSES.middle + MISSES.corner * edge + (MISSES[kind] ?? 0) * fooled;
  const spread = TIMING.middle + (TIMING.corner - TIMING.middle) * edge + (kind === 'curve' ? TIMING.curve * fooled : 0);
  const early = bell(chance) * spread + (kind === 'changeup' ? TIMING.changeup * fooled : 0);
  const solid = fat ? SOLID.fat : SOLID.middle - SOLID.corner * edge - SOLID.fooled * fooled;
  return { swings: true, misses, early, solid };
}
