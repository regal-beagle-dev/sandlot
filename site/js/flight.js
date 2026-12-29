// Where a ball that has been hit goes: through the air, down, along the ground, and what
// to call it when it stops.

import { BASES, FENCE, farFromHome, sprayOf } from './field.js';

const GRAVITY = 32.2;
// How much the air slows a ball, for each foot a second it is going.
const AIR = 0.0012;
// How much of its speed a ball keeps when it lands: up, and along.
const BOUNCES = 0.42;
const GRIPS = 0.7;
// How fast a rolling ball slows, in feet a second every second.
const ROLLS = 16;
const STEP = 1 / 120;
const LONGEST = 9;

/** A ball is fair inside the lines, which are this many degrees each side of second base. */
export const FAIR = 45;

/**
 * The flight of a ball that leaves `from` at `velocity`, in feet a second. It answers where
 * the ball is at any moment with `at(seconds)`, how long it `lasts`, what `kind` of hit it
 * was, and how `far` it went: to where it came down, or for a ball on the ground to where it
 * stopped.
 */
export function flown(from, velocity) {
  const path = [];
  const ball = { ...from };
  const going = { ...velocity };
  let landed;
  let judged;
  let high = from.y;
  let over = false;
  let rolling = false;
  let time = 0;

  for (let step = 0; time < LONGEST; step += 1, time += STEP) {
    if (step % 2 === 0) path.push({ ...ball });
    if (rolling) {
      const speed = Math.hypot(going.x, going.z);
      if (speed < 1.5) break;
      const slowed = Math.max(0, speed - ROLLS * STEP) / speed;
      going.x *= slowed;
      going.z *= slowed;
    } else {
      const slows = AIR * Math.hypot(going.x, going.y, going.z) * STEP;
      going.x -= going.x * slows;
      going.y -= going.y * slows + GRAVITY * STEP;
      going.z -= going.z * slows;
    }
    ball.x += going.x * STEP;
    ball.y += going.y * STEP;
    ball.z += going.z * STEP;
    high = Math.max(high, ball.y);

    const out = farFromHome(ball);
    const inside = Math.abs(sprayOf(ball)) <= FAIR;
    if (!landed && !over && out >= FENCE.far && inside && ball.y > FENCE.tall) over = true;
    if (ball.y <= 0) {
      ball.y = 0;
      landed ??= { x: ball.x, z: ball.z };
      // A ball over the fence is gone where it comes down.
      if (over) break;
      if (!rolling) {
        if (going.y > -6) rolling = true;
        going.y = rolling ? 0 : -going.y * BOUNCES;
        going.x *= GRIPS;
        going.z *= GRIPS;
      }
    }
    // A ball on the ground is fair or foul where it passes the bases.
    if (!judged && landed && out >= BASES) judged = { x: ball.x, z: ball.z };
    // The fence stops what doesn't clear it, and nothing is followed forever.
    if (!over && inside && out >= FENCE.far) break;
    if (out >= FENCE.far * 1.6) break;
  }
  path.push({ ...ball });

  const rests = { x: ball.x, z: ball.z };
  landed ??= rests;
  const first = farFromHome(landed);
  const fair = Math.abs(sprayOf(first >= BASES ? landed : (judged ?? rests))) <= FAIR;
  const kind = over ? 'homer' : !fair ? 'foul' : first < 35 ? 'grounder' : high > 30 && first < 110 ? 'pop' : high <= 14 ? 'liner' : 'fly';
  const lasts = (path.length - 1) * 2 * STEP;

  return {
    kind,
    far: Math.round(kind === 'grounder' ? farFromHome(rests) : first),
    lasts,
    high,
    lands: landed,
    rests,
    at(seconds) {
      const along = Math.min(path.length - 1, Math.max(0, seconds / (2 * STEP)));
      const before = path[Math.floor(along)];
      const after = path[Math.min(path.length - 1, Math.floor(along) + 1)];
      const share = along - Math.floor(along);
      return {
        x: before.x + (after.x - before.x) * share,
        y: before.y + (after.y - before.y) * share,
        z: before.z + (after.z - before.z) * share,
      };
    },
  };
}
