// Running the bases: where a runner is, and how far a hit lets them go.

import { BASES } from './field.js';

const CORNER = BASES / Math.SQRT2;

/** Home, first, second, third and home again, in the order they are run. */
export const AROUND = [
  { x: 0, y: 0, z: 0 },
  { x: CORNER, y: 0, z: CORNER },
  { x: 0, y: 0, z: 2 * CORNER },
  { x: -CORNER, y: 0, z: CORNER },
  { x: 0, y: 0, z: 0 },
];

/** How fast a runner runs, in feet a second. */
export const RUNS = 17;

/**
 * Where a runner is who has run `feet` on their way round `bases` of them, from the base
 * they were on: the `spot`, which side of the picture they are `heading` for as seen from
 * home, and whether they are `there` yet. A batter is `from` none, and starts where they
 * stood to bat.
 */
export function ranTo(feet, bases, start = AROUND[0], from = 0) {
  const whole = bases * BASES;
  const run = Math.min(Math.max(0, feet), whole);
  const leg = Math.min(Math.max(bases, 1) - 1, Math.floor(run / BASES));
  const share = (run - leg * BASES) / BASES;
  const left = from + leg === 0 ? start : AROUND[from + leg];
  const to = AROUND[Math.min(4, from + leg + 1)];
  return {
    spot: { x: left.x + (to.x - left.x) * share, y: 0, z: left.z + (to.z - left.z) * share },
    heading: to.x >= left.x ? 'right' : 'left',
    there: bases === 0 || feet >= whole,
  };
}
