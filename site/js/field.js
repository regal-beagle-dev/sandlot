// A field, and where anything on it is in the picture.
//
// Everything is in feet. Home plate's back point is the middle of it all: x is to the right
// as the catcher sees it, y is up, and z is out toward the pitcher. The picture is what a
// camera behind the plate sees, so a thing twice as far away is drawn half the size, and the
// players, the plate and the fence all keep their sizes against each other.

import { PARKS } from './parks.js';

/** How tall a player is. Everything else is measured against this. */
export const PLAYER_TALL = 4;

export const PLATE = { wide: 17 / 12, deep: 17 / 12 };

/** A ball is fair inside the lines, which are this many degrees each side of second base. */
export const FAIR = 45;

const turned = (degrees) => (degrees * Math.PI) / 180;
/** The spot this far from home, this many degrees to the right of straight out. */
export const around = (far, degrees, y = 0) => ({ x: far * Math.sin(turned(degrees)), y, z: far * Math.cos(turned(degrees)) });

// Where the fielders stand on the field the others are sized from, and how far toward the
// fence the outfielders play: in, the way children do. The catcher is behind the plate, the
// same on every field.
const BEHIND_THE_PLATE_STANDS = { x: 0, z: -3 };
const INFIELD = { first: [37, 55], second: [22, 84], short: [-22, 84], third: [-37, 55] };
const OUTFIELD = { left: [-30, 0.72], centre: [0, 0.74], right: [30, 0.72] };
const SIZED_FROM = 60;

/**
 * How tall something is a share of the way along it, when it says its top as a run of
 * `[share, height]` spots: straight from each to the next.
 */
export function heightAlong(top, share) {
  const after = top.findIndex(([at]) => at >= share);
  if (after <= 0) return top[after === 0 ? 0 : top.length - 1][1];
  const [[from, low], [to, high]] = [top[after - 1], top[after]];
  return low + ((high - low) * (share - from)) / (to - from);
}

/**
 * A park laid out as a field to play on: how far apart its `bases` are and where they are,
 * `around` from home and back to it, its `mound`, where everybody stands in `positions`,
 * how `lively` a ball is, and its fence: `fenceAt` says how `far` and how `tall` it is any
 * number of degrees round, with which `run` of it that is, and `furthest` is its deepest.
 * A wall that is a building with a `roof` is as tall at each spot as its roof is there.
 * The fence has two ends, and `fenced` says whether any of it is so many degrees round.
 * Past an end, `fenceAt` goes on saying how far out that end was.
 */
export function laidOut(park) {
  const corner = park.bases / Math.SQRT2;
  const home = { x: 0, y: 0, z: 0 };
  // Each run of the fence is as tall as the one before it, and made like it, unless it
  // says what it is painted, and then it is only what it says.
  const runs = [];
  park.fence.slice(0, -1).forEach((from, nth) => {
    const { tall, fill, top, sheer, posts } = runs.at(-1) ?? {};
    runs.push({ tall, ...(from.fill ? {} : { fill, top, sheer, posts }), ...from, to: park.fence[nth + 1] });
  });
  const fenceAt = (degrees) => {
    const within = Math.min(park.fence.at(-1).at, Math.max(park.fence[0].at, degrees));
    const nth = Math.max(0, runs.findLastIndex((each) => each.at <= within));
    const { at, far, to, tall, straight, roof } = runs[nth];
    const share = (within - at) / (to.at - at);
    if (!straight) return { far: far + (to.far - far) * share, tall, run: nth };
    // A wall is a straight line between its two ends: where the way out to it crosses that.
    const [a, b] = [around(far, at), around(to.far, to.at)];
    const out = around(1, within);
    const cross = (b.x - a.x) * out.z - (b.z - a.z) * out.x;
    const there = ((b.x - a.x) * a.z - (b.z - a.z) * a.x) / cross;
    if (!roof) return { far: there, tall, run: nth };
    // A building is as tall as its roof is just there, that far along it.
    const along = Math.hypot(out.x * there - a.x, out.z * there - a.z) / Math.hypot(b.x - a.x, b.z - a.z);
    return { far: there, tall: heightAlong(roof, Math.min(1, along)), run: nth };
  };
  const size = park.bases / SIZED_FROM;
  const positions = { pitcher: { x: 0, z: park.mound.z }, catcher: { ...BEHIND_THE_PLATE_STANDS } };
  for (const [name, [x, z]] of Object.entries(INFIELD)) positions[name] = { x: x * size, z: z * size };
  for (const [name, [degrees, share]] of Object.entries(OUTFIELD)) {
    const { x, z } = around(fenceAt(degrees).far * share, degrees);
    positions[name] = { x, z };
  }
  return {
    park,
    bases: park.bases,
    around: [home, { x: corner, y: 0, z: corner }, { x: 0, y: 0, z: 2 * corner }, { x: -corner, y: 0, z: corner }, home],
    mound: park.mound,
    positions,
    lively: park.lively,
    runs,
    fenceAt,
    fenced: (degrees) => degrees >= park.fence[0].at && degrees <= park.fence.at(-1).at,
    furthest: Math.max(...park.fence.map((spot) => spot.far)),
  };
}

/** The field everything is sized from: the ball field, whose bases are as far apart as the fielders are placed for. */
export const USUAL = laidOut(PARKS[0]);
export const MOUND = USUAL.mound;
export const BASES = USUAL.bases;
export const FENCE = { far: USUAL.furthest, tall: USUAL.fenceAt(0).tall };

/** A batter's box each side of the plate, as wide as a batter is tall, with room to move. */
export const BOX = { near: PLATE.wide / 2 + 0.5, wide: 4, back: -2.3, front: 3.7 };

/** The strike zone, over the front of the plate, from a batter's knees to their chest. */
export const ZONE = { low: 0.75, high: 2.15, wide: PLATE.wide, z: PLATE.deep };

/** Where a pitch that nobody hits ends up, behind the plate. */
export const BACKSTOP = -7;

/**
 * The camera a batter is watched through: behind the plate and a little above it, looking
 * out past the mound. A camera is where it is, the spot it looks at, how long its lens is,
 * and how far down the picture the spot it looks at is.
 */
export const BEHIND_THE_PLATE = { at: { x: 0, y: 6.5, z: -23 }, aim: { x: 0, y: 3, z: 40 }, focal: 2.47, level: 0.41 };

// Which way a camera looks, and which ways are across and up its picture. It never tips
// to one side, so the horizon is always level.
function looking({ at, aim }) {
  const x = aim.x - at.x;
  const y = aim.y - at.y;
  const z = aim.z - at.z;
  const far = Math.hypot(x, y, z);
  const toward = { x: x / far, y: y / far, z: z / far };
  const flat = Math.hypot(toward.x, toward.z);
  const across = { x: toward.z / flat, y: 0, z: -toward.x / flat };
  const up = {
    x: toward.y * across.z - toward.z * across.y,
    y: toward.z * across.x - toward.x * across.z,
    z: toward.x * across.y - toward.y * across.x,
  };
  return { toward, across, up };
}

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const from = (camera, spot) => ({ x: spot.x - camera.at.x, y: spot.y - camera.at.y, z: spot.z - camera.at.z });

/**
 * A camera's view of the field in a picture `wide` times as wide as it is tall. `seen` says
 * where a spot is in the picture: `x` and `y` as shares of its width and its height, from
 * the top left, and `size`, how tall one foot is there as a share of the picture's height.
 * `deep` says how far in front of the camera a spot is: behind it, less than nothing, and
 * `across` is the way along the ground that goes to the right of the picture.
 */
export function viewFrom(camera = BEHIND_THE_PLATE, wide = 16 / 9) {
  const { toward, across, up } = looking(camera);
  const deep = (spot) => dot(from(camera, spot), toward);
  return {
    deep,
    across,
    seen(spot) {
      const out = from(camera, spot);
      const size = camera.focal / dot(out, toward);
      return { x: 0.5 + (dot(out, across) * size) / wide, y: camera.level - dot(out, up) * size, size };
    },
  };
}

/** Where a spot on the field is in the picture. */
export const seen = (spot, wide = 16 / 9, camera = BEHIND_THE_PLATE) => viewFrom(camera, wide).seen(spot);

// The way out from a camera through a place in its picture.
function through({ x, y }, wide, camera) {
  const { toward, across, up } = looking(camera);
  const right = ((x - 0.5) * wide) / camera.focal;
  const above = (camera.level - y) / camera.focal;
  return {
    x: toward.x + right * across.x + above * up.x,
    y: toward.y + right * across.y + above * up.y,
    z: toward.z + right * across.z + above * up.z,
  };
}

/** The spot on the ground under a place in the picture, or nothing where there is only sky. */
export function onTheGround(place, wide = 16 / 9, camera = BEHIND_THE_PLATE) {
  const ray = through(place, wide, camera);
  if (ray.y >= -1e-6) return undefined;
  const far = -camera.at.y / ray.y;
  return { x: camera.at.x + far * ray.x, y: 0, z: camera.at.z + far * ray.z };
}

/**
 * The spot behind a place in the picture that is this far out from the plate's back point:
 * on the strike zone's own plane, for one. Nothing where the camera looks along it.
 */
export function thisFarOut(place, z, wide = 16 / 9, camera = BEHIND_THE_PLATE) {
  const ray = through(place, wide, camera);
  const far = (z - camera.at.z) / ray.z;
  if (!Number.isFinite(far) || far <= 0) return undefined;
  return { x: camera.at.x + far * ray.x, y: camera.at.y + far * ray.y, z };
}

/** How far down the picture the horizon is, as a share of its height. */
export function horizonFor(camera = BEHIND_THE_PLATE) {
  const { toward, up } = looking(camera);
  const flat = Math.hypot(toward.x, toward.z);
  const level = { x: toward.x / flat, y: 0, z: toward.z / flat };
  return camera.level - (dot(level, up) / dot(level, toward)) * camera.focal;
}

// A figure is drawn on a canvas this big, standing on its `ground`, and this many of the
// canvas's units tall from there to the top of its head.
export const FIGURE = { wide: 240, tall: 320, ground: { x: 120, y: 300 }, stands: 250 };
const A_FOOT = FIGURE.stands / PLAYER_TALL;

/**
 * Where to put a figure that stands on a spot: its box in the picture, as shares of the
 * picture's width and height.
 */
export function standing(spot, wide = 16 / 9, camera = BEHIND_THE_PLATE) {
  const feet = seen(spot, wide, camera);
  const tall = (FIGURE.tall / A_FOOT) * feet.size;
  const across = (tall * FIGURE.wide) / FIGURE.tall / wide;
  return {
    left: feet.x - (FIGURE.ground.x / FIGURE.wide) * across,
    top: feet.y - (FIGURE.ground.y / FIGURE.tall) * tall,
    wide: across,
    tall,
  };
}

/**
 * Where a point on the canvas of a figure that stands on a spot is. A figure faces whoever
 * is looking, so `across` is the way that goes to the right of their picture: for a camera
 * behind the plate, along the plate.
 */
export function ofFigure(spot, point, across = { x: 1, z: 0 }) {
  const aside = (point.x - FIGURE.ground.x) / A_FOOT;
  return {
    x: spot.x + across.x * aside,
    y: spot.y + (FIGURE.ground.y - point.y) / A_FOOT,
    z: spot.z + across.z * aside,
  };
}

/** How far a spot is from home plate, along the ground. */
export const farFromHome = ({ x, z }) => Math.hypot(x, z);

/** How many degrees a spot is to the right of straight out over second base. */
export const sprayOf = ({ x, z }) => (Math.atan2(x, z) * 180) / Math.PI;
