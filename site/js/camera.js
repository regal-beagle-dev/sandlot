// The cameras. One is behind the plate, for the pitch and the swing. One is high up behind
// home, and turns to keep a ball that has been hit in the middle of its picture. And one is
// out past the mound, for a player who is pitching.

import { BEHIND_THE_PLATE } from './field.js';

export { BEHIND_THE_PLATE };

// Out past the mound: this far behind it, this far to the left-field side and this high,
// looking in at the plate through a long lens. So the pitcher is in the near corner with
// their back to the camera, and the strike zone is big enough to aim at.
const PAST_THE_MOUND = { back: 80, aside: -9, high: 9, focal: 10.8, level: 0.4 };

/** The camera a pitcher is watched through, on a field. */
export const behindTheMound = (field) => ({
  at: { x: PAST_THE_MOUND.aside, y: PAST_THE_MOUND.high, z: field.mound.z + PAST_THE_MOUND.back },
  aim: { x: 0, y: 1.5, z: 0 },
  focal: PAST_THE_MOUND.focal,
  level: PAST_THE_MOUND.level,
});

const UP_HIGH = { x: 0, y: 45, z: -60 };
// How much of the field shows around the ball, in feet from the top of the picture to the
// bottom, and how much more for every foot the ball is off the ground.
const SHOWS = 90;
const AND_FOR_HEIGHT = 0.6;
const LEVEL = 0.6;

/**
 * The camera that follows a ball, or a runner: looking at a spot half way between it and
 * its shadow, and showing `shows` feet of the field round it from top to bottom.
 */
export function following(ball, shows = SHOWS) {
  const up = Math.max(0, ball.y ?? 0);
  const aim = { x: ball.x, y: up / 2, z: ball.z };
  const far = Math.hypot(aim.x - UP_HIGH.x, aim.y - UP_HIGH.y, aim.z - UP_HIGH.z);
  return { at: UP_HIGH, aim, focal: far / (shows + AND_FOR_HEIGHT * up), level: LEVEL };
}

const part = (from, to, share) => from + (to - from) * share;
const spot = (from, to, share) => ({ x: part(from.x, to.x, share), y: part(from.y, to.y, share), z: part(from.z, to.z, share) });

/** A camera a share of the way from one to another. */
export function between(from, to, share) {
  return {
    at: spot(from.at, to.at, share),
    aim: spot(from.aim, to.aim, share),
    focal: part(from.focal, to.focal, share),
    level: part(from.level, to.level, share),
  };
}

// How much of the way to where it wants to be a camera closes every second.
const QUICK = 4.5;

/** A camera after `seconds` more of turning toward where it wants to be. It never jumps. */
export const turned = (camera, wanted, seconds) => between(camera, wanted, 1 - Math.exp(-QUICK * Math.max(0, seconds)));
