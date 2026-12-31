// Running the bases: where a runner is, and how far a hit lets them go.

import { USUAL } from './field.js';

/** Home, first, second, third and home again, in the order they are run, on the usual field. */
export const AROUND = USUAL.around;

/** How fast a runner runs, in feet a second. */
export const RUNS = 17;

/**
 * Where a runner is who has run `feet` on their way round `bases` of them, from the base
 * they were on: the `spot`, which side of the picture they are `heading` for as seen from
 * home, and whether they are `there` yet. A batter is `from` none, and starts where they
 * stood to bat. `field` is the one they are on.
 */
export function ranTo(feet, bases, start = AROUND[0], from = 0, field = USUAL) {
  const whole = bases * field.bases;
  const run = Math.min(Math.max(0, feet), whole);
  const leg = Math.min(Math.max(bases, 1) - 1, Math.floor(run / field.bases));
  const share = (run - leg * field.bases) / field.bases;
  const left = from + leg === 0 ? start : field.around[from + leg];
  const to = field.around[Math.min(4, from + leg + 1)];
  return {
    spot: { x: left.x + (to.x - left.x) * share, y: 0, z: left.z + (to.z - left.z) * share },
    heading: to.x >= left.x ? 'right' : 'left',
    there: bases === 0 || feet >= whole,
  };
}

// A batter who only goes to first doesn't stop on it. They run on through, this many feet
// past it, slowing all the way. If they were safe they stand a moment, for this many
// seconds, and walk back to the base, at this many feet a second.
const PAST_FIRST = { far: 6, rests: 0.1, back: 7.5 };

/**
 * Where a batter who ran through first is, `seconds` after they got to it at `speed`: how
 * `far` past it along the line, and what they are `doing` there. One who is `out` stays
 * where they pull up.
 */
export function pastFirst(seconds, speed = RUNS, out = false) {
  const { far, rests, back } = PAST_FIRST;
  const stops = (2 * far) / speed;
  if (seconds <= 0) return { far: 0, doing: 'right' };
  if (seconds < stops) return { far: speed * seconds - (speed / (2 * stops)) * seconds ** 2, doing: 'right' };
  if (out) return { far, doing: 'out' };
  const walked = (seconds - stops - rests) * back;
  if (walked <= 0) return { far, doing: 'waiting' };
  return walked >= far ? { far: 0, doing: 'waiting' } : { far: far - walked, doing: 'back-left' };
}
