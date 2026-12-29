// A pitch: which part of the strike zone it is thrown to, and the way it gets there.
//
// The zone is nine parts, three across and three up, numbered along each row from the top
// left as the catcher sees it. Every pitch is a strike: a part's own middle, give or take a
// little, and never outside the zone.

import { ZONE } from './field.js';

export const PARTS = 9;

/** How long a pitch takes from the hand to the plate, in milliseconds, at each speed. */
export const SPEEDS = { slow: 1150, medium: 900, fast: 700 };
export const USUAL_SPEED = 'medium';

/** The parts a player has picked, from whatever was kept: all of them unless some are off. */
export function partsFrom(kept) {
  const on = Array.from({ length: PARTS }, (_, part) => !Array.isArray(kept) || kept[part] !== false);
  return on.some(Boolean) ? on : on.map(() => true);
}

/** One of the parts that are on, by chance. */
export function partPicked(on, chance = Math.random) {
  const open = partsFrom(on).flatMap((is, part) => (is ? [part] : []));
  return open[Math.min(open.length - 1, Math.floor(chance() * open.length))];
}

/** Where in the zone a pitch to a part crosses the plate: near the part's middle. */
export function aimedAt(part, chance = Math.random) {
  const column = part % 3;
  const row = Math.floor(part / 3);
  const wide = ZONE.wide / 3;
  const tall = (ZONE.high - ZONE.low) / 3;
  // Half of a part's own room, so a pitch to the edge is still a strike.
  const loose = (span) => (chance() - 0.5) * span * 0.5;
  return {
    x: -ZONE.wide / 2 + (column + 0.5) * wide + loose(wide),
    y: ZONE.high - (row + 0.5) * tall + loose(tall),
    z: ZONE.z,
  };
}

/** How high a pitch arcs on its way, in feet. A slower one is lobbed a little more. */
const arcOf = (takes) => 0.5 + (takes - SPEEDS.fast) / 900;

/**
 * The way a ball goes from the hand to where it is aimed, taking `takes` milliseconds. It
 * answers where the ball is any number of milliseconds after it left the hand, and goes on
 * the same way past the plate.
 */
export function thrown(from, to, takes) {
  const arc = arcOf(takes);
  return (ms) => {
    const share = ms / takes;
    return {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share + arc * 4 * share * (1 - share),
      z: from.z + (to.z - from.z) * share,
    };
  };
}

/** When a ball thrown that way is this far out from the plate's back point, in milliseconds. */
export function arrivesAt(from, to, takes, z) {
  return (takes * (from.z - z)) / (from.z - to.z);
}
