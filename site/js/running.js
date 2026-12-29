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
 * How many bases a hit is worth. Until there are fielders to say otherwise, a fair ball is
 * a single and a ball over the fence is all four.
 */
export const basesFor = (kind) => (kind === 'homer' ? 4 : kind === 'foul' ? 0 : 1);

/**
 * Where a runner is who has run `feet` on their way round `bases` of them, starting from
 * where they stood to bat: the `spot`, which side of the picture they are `heading` for as
 * seen from home, and whether they are `there` yet.
 */
export function ranTo(feet, bases, start = AROUND[0]) {
  const whole = bases * BASES;
  const run = Math.min(Math.max(0, feet), whole);
  const leg = Math.min(Math.max(bases, 1) - 1, Math.floor(run / BASES));
  const share = (run - leg * BASES) / BASES;
  const from = leg === 0 ? start : AROUND[leg];
  const to = AROUND[leg + 1];
  return {
    spot: { x: from.x + (to.x - from.x) * share, y: 0, z: from.z + (to.z - from.z) * share },
    heading: to.x >= from.x ? 'right' : 'left',
    there: bases === 0 || feet >= whole,
  };
}
