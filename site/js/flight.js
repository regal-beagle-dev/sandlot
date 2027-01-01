// Where a ball that has been hit goes: through the air, down, along the ground, and what
// to call it when it stops.

import { FAIR, USUAL, farFromHome, sprayOf } from './field.js';

export { FAIR };

const GRAVITY = 32.2;
// How much the air slows a ball, for each foot a second it is going.
const AIR = 0.0012;
// How much of its speed downward a ball comes back up with when it lands on grass.
const BOUNCES = 0.36;
// How much the ground takes off a ball's speed along it, for each foot a second it came
// down at: a ball dropping steeply all but stops, and one skimming keeps going.
const GRIPS = 0.3;
// A ball coming up slower than this has stopped bouncing, and rolls.
const ROLLS_UNDER = 4;
// How fast a rolling ball slows, in feet a second every second.
const ROLLS = 18;
// How much of its speed a ball comes back off the fence with.
const OFF_THE_FENCE = 0.3;
// A ball that comes down on a roof runs down it to the eave, gathering this much speed
// downward every second, and drops off it this fast back toward home.
const DOWN_A_ROOF = 6;
const OFF_THE_EAVE = 4;
// A ball hit high that comes down within this many bases' lengths of home is a pop-up.
const POPPED = 110 / 60;
const STEP = 1 / 120;
const LONGEST = 9;

// The fence goes on round past the lines, this many degrees each side.
const FENCED = 100;

/**
 * The flight of a ball that leaves `from` at `velocity`, in feet a second. It answers where
 * the ball is at any moment with `at(seconds)`, how long it `lasts`, what `kind` of hit it
 * was, and how `far` it went: to where it came down, or for a ball on the ground to where it
 * stopped. A ball that first comes down before it is past the bases is on the ground.
 * `field` is the one it is hit on: its bases, and its fence, which is as far and as tall as
 * it is wherever the ball gets to it. A ball that comes off the fence in the air says so in `off`:
 * `after` how many seconds, which `run` of the fence, and whether that was a `roof`, which
 * a wall is above its `eave`.
 */
export function flown(from, velocity, field = USUAL) {
  const BASES = field.bases;
  const path = [];
  const ball = { ...from };
  const going = { ...velocity };
  let landed;
  let downAfter;
  let judged;
  let high = from.y;
  let over = false;
  let rolling = false;
  let off;
  let onRoof;
  let time = 0;

  for (let step = 0; time < LONGEST; step += 1, time += STEP) {
    if (step % 2 === 0) path.push({ ...ball });
    if (onRoof) {
      // Down the roof it goes, and off the eave, a little way back toward home.
      going.y -= DOWN_A_ROOF * STEP;
      ball.y += going.y * STEP;
      if (ball.y <= onRoof.eave) {
        going.x = -onRoof.x * OFF_THE_EAVE;
        going.z = -onRoof.z * OFF_THE_EAVE;
        onRoof = undefined;
      }
      continue;
    }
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
    const spray = sprayOf(ball);
    const inside = Math.abs(spray) <= FAIR;
    const wall = field.fenceAt(spray);
    if (!landed && !over && out >= wall.far && inside && ball.y > wall.tall) over = true;
    if (ball.y <= 0) {
      ball.y = 0;
      if (!landed) {
        landed = { x: ball.x, z: ball.z };
        downAfter = time;
      }
      // A ball over the fence is gone where it comes down.
      if (over) break;
      if (!rolling) {
        // The ground takes more off a ball that comes down hard on it.
        const hard = -going.y;
        const along = Math.hypot(going.x, going.z);
        const kept = along > 0 ? Math.max(0, along - GRIPS * (1 + BOUNCES) * hard) / along : 0;
        going.x *= kept;
        going.z *= kept;
        going.y = hard * BOUNCES;
        if (going.y < ROLLS_UNDER) {
          rolling = true;
          going.y = 0;
        }
      }
    }
    // A ball on the ground is fair or foul where it passes the bases.
    if (!judged && landed && out >= BASES) judged = { x: ball.x, z: ball.z };
    // What doesn't clear the fence comes back off it, and drops. On a roof it stays, and
    // runs down it first.
    if (!over && out >= wall.far && ball.y <= wall.tall && Math.abs(spray) <= FENCED) {
      const [x, z] = [ball.x / out, ball.z / out];
      const eave = field.runs?.[wall.run]?.eave;
      const roof = eave !== undefined && ball.y > eave && !landed;
      // Only a ball still in the air comes off it. One that rolls to it has only stopped there.
      if (!landed) off ??= { after: time, run: wall.run, roof };
      const outward = going.x * x + going.z * z;
      if (roof) {
        onRoof = { x, z, eave };
        Object.assign(going, { x: 0, y: 0, z: 0 });
      } else if (outward > 0) {
        going.x -= (1 + OFF_THE_FENCE) * outward * x;
        going.z -= (1 + OFF_THE_FENCE) * outward * z;
      }
      ball.x = x * wall.far;
      ball.z = z * wall.far;
    }
    // Nothing is followed forever.
    if (out >= field.furthest * 1.6) break;
  }
  path.push({ ...ball });

  const rests = { x: ball.x, z: ball.z };
  landed ??= rests;
  const first = farFromHome(landed);
  const fair = Math.abs(sprayOf(first >= BASES ? landed : (judged ?? rests))) <= FAIR;
  const kind = over ? 'homer' : !fair ? 'foul' : first < BASES ? 'grounder' : high > 30 && first < POPPED * BASES ? 'pop' : high <= 14 ? 'liner' : 'fly';
  const lasts = (path.length - 1) * 2 * STEP;

  return {
    kind,
    far: Math.round(kind === 'grounder' ? farFromHome(rests) : first),
    lasts,
    /** How long it is in the air before it first comes down, in seconds. */
    downAfter: downAfter ?? lasts,
    high,
    lands: landed,
    rests,
    ...(off && !over ? { off } : {}),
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
