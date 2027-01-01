// How somebody gets from one place to another: not all at once. A play is worked out as
// straight lines at a steady speed. Shown that way a fielder is at full speed the moment
// they move and stock still the moment they stop. Here they gather speed, slow as they get
// there, and round a corner, and still get where they are going when the play says.

/** How quickly somebody gets going, and stops: more is sooner. */
export const QUICK = 13;
/**
 * How far ahead of now to ask where somebody should be, in seconds. Whoever is drawn toward
 * where they should be a little later is there on time, and not a step behind all the way.
 */
export const AHEAD = 2 / QUICK;

/**
 * Somebody `seconds` later: from where they were, at the speed they had, drawn toward where
 * they are `wanted`. They never go past it, however long the step of time is.
 */
export function drawnTo(was, wanted, seconds, quick = QUICK) {
  const fade = Math.exp(-quick * seconds);
  const along = (at, speed, to) => {
    const off = at - to;
    const pull = speed + quick * off;
    return [to + (off + pull * seconds) * fade, (speed - quick * pull * seconds) * fade];
  };
  const [x, vx] = along(was.x, was.vx, wanted.x);
  const [z, vz] = along(was.z, was.vz, wanted.z);
  return { x, z, vx, vz };
}

// A step of time longer than this is not a step: the game was away, and they are simply there.
const TOO_LONG = 0.25;

/** One person moving that way, told each moment where a play would have them. */
export class Glide {
  /**
   * Where they are at `seconds` on a play's clock, given where they are `wanted` a little
   * `AHEAD` of then. The first time, and whenever the clock has gone back or jumped on,
   * they are where they are wanted.
   */
  to(wanted, seconds) {
    const passed = this.since === undefined ? undefined : seconds - this.since;
    this.since = seconds;
    if (!this.spot || passed === undefined || passed < 0 || passed > TOO_LONG) this.spot = { x: wanted.x, z: wanted.z, vx: 0, vz: 0 };
    else this.spot = drawnTo(this.spot, wanted, passed);
    return this.spot;
  }

  /** How fast they are going, in feet a second. */
  get speed() {
    return this.spot ? Math.hypot(this.spot.vx, this.spot.vz) : 0;
  }

  /** A spot a little further on the way they are going, to turn them toward. */
  get heading() {
    return this.spot ? { x: this.spot.x + this.spot.vx, z: this.spot.z + this.spot.vz } : undefined;
  }

  /** Forgets where they were, so that the next place is where they start from. */
  rest() {
    this.spot = undefined;
    this.since = undefined;
  }
}
