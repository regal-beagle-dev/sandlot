// The field, and where anything on it is in the picture.
//
// Everything is in feet. Home plate's back point is the middle of it all: x is to the right
// as the catcher sees it, y is up, and z is out toward the pitcher. The picture is what a
// camera behind the plate sees, so a thing twice as far away is drawn half the size, and the
// players, the plate and the fence all keep their sizes against each other.

/** How tall a player is. Everything else is measured against this. */
export const PLAYER_TALL = 4;

export const PLATE = { wide: 17 / 12, deep: 17 / 12 };
export const MOUND = { z: 46, tall: 0.5, wide: 9 };
export const BASES = 60;
export const FENCE = { far: 200, tall: 4 };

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

/** The spot on the ground under a place in the picture, or nothing where there is only sky. */
export function onTheGround({ x, y }, wide = 16 / 9, camera = BEHIND_THE_PLATE) {
  const { toward, across, up } = looking(camera);
  const right = ((x - 0.5) * wide) / camera.focal;
  const above = (camera.level - y) / camera.focal;
  const ray = {
    x: toward.x + right * across.x + above * up.x,
    y: toward.y + right * across.y + above * up.y,
    z: toward.z + right * across.z + above * up.z,
  };
  if (ray.y >= -1e-6) return undefined;
  const far = -camera.at.y / ray.y;
  return { x: camera.at.x + far * ray.x, y: 0, z: camera.at.z + far * ray.z };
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
