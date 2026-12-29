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

// The camera: this far behind the plate and this high, looking at a spot out past the
// mound. `focal` is how long its lens is, and `level` is where in the picture it looks.
const CAMERA = { back: 23, up: 6.5, aimUp: 3, aimOut: 40, focal: 2.47, level: 0.41 };

const toward = (() => {
  const y = CAMERA.aimUp - CAMERA.up;
  const z = CAMERA.aimOut + CAMERA.back;
  const far = Math.hypot(y, z);
  return { y: y / far, z: z / far };
})();

/**
 * Where a spot on the field is in the picture: `x` and `y` as shares of its width and its
 * height, from the top left, and `size`, how tall one foot is there as a share of the
 * picture's height. `wide` is how wide the picture is for its height.
 */
export function seen({ x, y, z }, wide = 16 / 9) {
  const up = y - CAMERA.up;
  const out = z + CAMERA.back;
  const deep = up * toward.y + out * toward.z;
  const size = CAMERA.focal / deep;
  return {
    x: 0.5 + (x * size) / wide,
    y: CAMERA.level - (up * toward.z - out * toward.y) * size,
    size,
  };
}

/** The spot on the ground under a place in the picture, or nothing where there is only sky. */
export function onTheGround({ x, y }, wide = 16 / 9) {
  const across = ((x - 0.5) * wide) / CAMERA.focal;
  const above = (CAMERA.level - y) / CAMERA.focal;
  const falls = toward.y + above * toward.z;
  if (falls >= -1e-6) return undefined;
  const far = -CAMERA.up / falls;
  return { x: far * across, y: 0, z: far * (toward.z - above * toward.y) - CAMERA.back };
}

// A figure is drawn on a canvas this big, standing on its `ground`, and this many of the
// canvas's units tall from there to the top of its head.
export const FIGURE = { wide: 240, tall: 320, ground: { x: 120, y: 300 }, stands: 250 };
const A_FOOT = FIGURE.stands / PLAYER_TALL;

/**
 * Where to put a figure that stands on a spot: its box in the picture, as shares of the
 * picture's width and height.
 */
export function standing(spot, wide = 16 / 9) {
  const feet = seen(spot, wide);
  const tall = (FIGURE.tall / A_FOOT) * feet.size;
  const across = (tall * FIGURE.wide) / FIGURE.tall / wide;
  return {
    left: feet.x - (FIGURE.ground.x / FIGURE.wide) * across,
    top: feet.y - (FIGURE.ground.y / FIGURE.tall) * tall,
    wide: across,
    tall,
  };
}

/** Where a point on the canvas of a figure that stands on a spot and faces the plate is. */
export function ofFigure(spot, point) {
  return {
    x: spot.x + (point.x - FIGURE.ground.x) / A_FOOT,
    y: spot.y + (FIGURE.ground.y - point.y) / A_FOOT,
    z: spot.z,
  };
}

/** How far a spot is from home plate, along the ground. */
export const farFromHome = ({ x, z }) => Math.hypot(x, z);

/** How many degrees a spot is to the right of straight out over second base. */
export const sprayOf = ({ x, z }) => (Math.atan2(x, z) * 180) / Math.PI;
