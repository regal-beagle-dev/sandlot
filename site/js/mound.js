// The player on the mound: where they aim, the meter they stop, and where the ball goes.
//
// A pitch is aimed at a spot in the strike zone, and then timed. A marker runs along a
// meter and back, and where it is stopped says how well the pitch is thrown. In the green
// it goes where it was aimed. In the yellow it is somewhere near. In the red, or not stopped
// at all, it is a fat one over the middle of the plate. A pitch that ends outside the zone
// is a ball, so one aimed at a corner and thrown in the yellow often is, and so is a curve
// aimed low.

import { ZONE } from './field.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** The middle of the strike zone, where a pitcher aims until they move. */
export const MIDDLE = { x: 0, y: (ZONE.low + ZONE.high) / 2, z: ZONE.z };
const HALF = { wide: ZONE.wide / 2, tall: (ZONE.high - ZONE.low) / 2 };

/** A spot kept inside the strike zone, and on its plane. */
export const inTheZone = ({ x, y }) => ({ x: clamp(x, -HALF.wide, HALF.wide), y: clamp(y, ZONE.low, ZONE.high), z: ZONE.z });

// A ball is this far across, and a pitch that clips the edge of the zone is a strike.
const BALL = 0.24;
// No pitch ends lower than this: it would be in the dirt.
const LOWEST = 0.15;

/** How far outside the strike zone a pitch is, in feet: nothing, for a strike. */
export function outside({ x, y }) {
  const across = Math.max(0, Math.abs(x) - HALF.wide - BALL / 2);
  const up = Math.max(0, y - ZONE.high - BALL / 2, ZONE.low - BALL / 2 - y);
  return Math.hypot(across, up);
}

/**
 * How near the edge of the zone a spot is: nothing in the middle, two thirds half way along
 * an edge, and 1 in a corner, or anywhere past one.
 */
export function edgeOf({ x, y }) {
  const across = Math.min(1, Math.abs(x) / HALF.wide);
  const up = Math.min(1, Math.abs(y - MIDDLE.y) / HALF.tall);
  return (Math.max(across, up) + Math.min(across, up) / 2) / 1.5;
}

/** How long the marker takes from one end of the meter to the other, in milliseconds. */
export const SWEEP = 850;
/** How much of the meter is yellow, each side of the green. */
export const YELLOW = 0.13;
// How much of the meter is green for each pitch aimed at the middle, and how much of that
// is left for one aimed at a corner.
const GREEN = { fastball: 0.3, changeup: 0.24, curve: 0.2 };
const AT_A_CORNER = 0.6;

/**
 * How hard pitching is, as a grown-up sets it for a player or for everybody: how much of
 * the usual green there is at each level.
 */
export const LEVELS = { easy: 1.5, medium: 1, hard: 0.7 };
export const USUAL_LEVEL = 'medium';

// However good a pitcher is, there is this much of the meter at least that isn't green, and
// however tired, this much that is.
const GREENEST = 0.6;
const LEAST_GREEN = 0.05;

/**
 * How much of the meter is green: more for a fastball than for a curve, less the nearer the
 * edge it is aimed, and as much more or less as a pitcher's `control` says, as a share of
 * the usual.
 */
export function greenFor(kind, aim = MIDDLE, control = 1) {
  const usual = GREEN[kind] ?? GREEN.fastball;
  return clamp(usual * (1 - (1 - AT_A_CORNER) * edgeOf(aim)) * control, LEAST_GREEN, GREENEST);
}

/**
 * How far along the meter the marker is so many milliseconds after it set off: from 0 to 1
 * and back again, and nothing once it is back, when the pitch goes unstopped.
 */
export function markerAt(ms) {
  const turns = Math.max(0, ms) / SWEEP;
  if (turns >= 2) return undefined;
  return turns <= 1 ? turns : 2 - turns;
}

/** What stopping the marker there makes of the pitch: `green`, `yellow` or `red`. */
export function stoppedAt(share, green) {
  if (share === undefined) return 'red';
  const off = Math.abs(share - 0.5);
  if (off <= green / 2) return 'green';
  return off <= green / 2 + YELLOW ? 'yellow' : 'red';
}

// How far under where it is aimed each pitch ends up, in feet.
const SINKS = { fastball: 0, changeup: 0.25, curve: 0.55 };
// How far off a pitch can be, in feet: thrown in the green, and in the yellow.
const TRUE = 0.06;
const LOOSE = 0.42;

/**
 * Where a pitch crosses the plate, which can be outside the zone. A changeup ends a little
 * under where it was aimed and a curve further under. One thrown in the red is a fat one,
 * over the middle and belt high or a little up.
 */
export function goesTo(aim, kind, made, chance = Math.random) {
  if (made === 'red') return { x: (chance() - 0.5) * 0.3, y: MIDDLE.y + chance() * 0.4, z: ZONE.z };
  const off = made === 'green' ? TRUE : LOOSE;
  return {
    x: aim.x + (chance() - 0.5) * 2 * off,
    y: Math.max(LOWEST, aim.y - (SINKS[kind] ?? 0) + (chance() - 0.5) * 2 * off),
    z: ZONE.z,
  };
}
