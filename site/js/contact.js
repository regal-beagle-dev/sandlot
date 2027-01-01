// A swing: whether the bat meets the ball, and how the ball leaves it.
//
// Two things decide it. One is when: the bat is over the plate a moment after the swing
// starts, and the nearer that is to the ball getting there, the squarer it is hit. Early
// pulls the ball, late sends it the other way, and much too early or late misses. The other
// is where the batter stands: the fat part of the bat is a reach away from them, so a ball
// nearer than that is hit off the handle and one much further is out of reach.

import { BOX, ZONE } from './field.js';
import { SPEEDS, USUAL_SPEED } from './pitch.js';

/** How far from the middle of a batter the fat part of the bat is, toward the plate. */
export const REACH = 2.2;
/** How far in front of a batter's feet the bat meets the ball. */
export const OUT_FRONT = 0.9;

/** Which side of the plate a batter stands: a right-hander on the left as the catcher sees it. */
export const sideOf = (hand) => (hand === 'left' ? 1 : -1);

/** Where a batter can stand: from crowding the plate to the far side of the box. */
export const STANDS = { near: BOX.near + 0.55, far: BOX.near + BOX.wide - 0.8, back: BOX.back + 0.8, front: BOX.front - 0.8 };

/** Where a batter stands to have the fat part of the bat over the middle of the plate. */
export const usualSpot = (hand) => ({ x: sideOf(hand) * REACH, y: 0, z: ZONE.z / 2 });

/** A spot a batter was dragged to, kept inside their own box. */
export function inTheBox(spot, hand) {
  const side = sideOf(hand);
  const out = Math.min(STANDS.far, Math.max(STANDS.near, spot.x * side));
  return { x: side * out, y: 0, z: Math.min(STANDS.front, Math.max(STANDS.back, spot.z)) };
}

// How far out a swing's timing can be, in milliseconds, against a pitch at the usual speed:
// square on, still fair, and still a piece of it. Past that it is a miss.
const SQUARE = 45;
const FAIR = 110;
const TIPPED = 160;
// How far along the bat from its fat part a ball can be, in feet: off the end, on the
// barrel, and in on the hands.
const END = 0.85;
const BARREL = 0.3;
const HANDS = 1.7;

/** As fast as a ball leaves the bat, in feet a second. */
export const HARDEST = 108;

/** How much room a pitch leaves: a slower one is easier to time. */
const roomFor = (takes) => Math.min(1.3, Math.max(0.85, takes / SPEEDS[USUAL_SPEED]));

const between = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/**
 * What to tell a batter about their timing. `early` is negative for a swing too soon, and
 * `eye` is how much room this batter has, as a share of the usual.
 */
export function timingOf(early, takes = SPEEDS[USUAL_SPEED], eye = 1) {
  const room = roomFor(takes) * eye;
  const out = Math.abs(early);
  if (out <= SQUARE * room) return 'just right';
  const little = out <= FAIR * room ? 'a little ' : 'too ';
  return little + (early < 0 ? 'early' : 'late');
}

/**
 * What a swing does. `early` is how many milliseconds before the ball got there the bat
 * did, `ball` is where the ball crosses, `batter` is where they stand and which `hand`
 * they bat with, and `takes` is how long the pitch took to arrive. A batter's `eye` is how
 * much room they have to be early or late, and their `pop` how hard they hit it, each as a
 * share of the usual.
 */
export function swung({ early, ball, batter, hand, takes = SPEEDS[USUAL_SPEED], eye = 1, pop = 1 }, chance = Math.random) {
  const room = roomFor(takes) * eye;
  const timing = timingOf(early, takes, eye);
  const out = Math.abs(early);
  if (out > TIPPED * room) return { kind: 'missed', timing, why: early < 0 ? 'early' : 'late' };

  // How far along the bat the ball is: more than nothing is in toward the hands.
  const side = sideOf(hand);
  const along = (ball.x - (batter.x - side * REACH)) * side;
  if (along < -END) return { kind: 'missed', timing, why: 'reach' };
  if (along > HANDS) return { kind: 'missed', timing, why: 'close' };

  // Dead on is best, and even inside the square of it a little off costs a little.
  const onTime =
    out <= SQUARE * room
      ? 1 - 0.15 * (out / (SQUARE * room)) ** 2
      : out <= FAIR * room
        ? 0.85 - 0.45 * between(out, SQUARE * room, FAIR * room)
        : 0.3;
  const onBat = along < -BARREL ? 1 - 0.65 * between(-along, BARREL, END) : along > BARREL ? 1 - 0.7 * between(along, BARREL, HANDS) : 1;
  const square = onTime * onBat;

  // Late goes the other way, early is pulled, and a ball in on the hands is pulled a little.
  const spray = (-side * early * 45) / (FAIR * room) + side * along * 10 + (chance() - 0.5) * 8;
  // A low pitch is hit on the ground and a high one in the air, and a ball not hit square
  // can go anywhere.
  const height = between(ball.y, ZONE.low, ZONE.high);
  const wild = 8 + 22 * (1 - square);
  const loft = Math.min(70, Math.max(-12, 2 + 30 * height + (chance() - 0.5) * 2 * wild));
  // No two swings catch it quite the same.
  const speed = HARDEST * pop * (0.3 + 0.7 * square) * (0.84 + 0.16 * chance());

  const turned = (spray * Math.PI) / 180;
  const lifted = (loft * Math.PI) / 180;
  return {
    kind: 'hit',
    timing,
    square,
    spray,
    loft,
    speed,
    velocity: {
      x: speed * Math.cos(lifted) * Math.sin(turned),
      y: speed * Math.sin(lifted),
      z: speed * Math.cos(lifted) * Math.cos(turned),
    },
  };
}
