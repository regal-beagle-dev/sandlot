// What a field looks like: its ground, its fence and what stands around it, as pieces for a
// camera to draw, from the back of the picture to the front. An area is filled, and a line
// is only a line. Every spot is in feet, where field.js says it is.
//
// Nothing here is in the game: a ball goes by the field's own measures. This only draws
// what those measures are.

import { BOX, FAIR, PLATE, around } from './field.js';

// The fence goes on round past the lines, this many degrees each side.
const SIDES = 100;
const LINE = '#1d2136';
const CHALK = '#fff';

const sweep = (from, to, by, each) => {
  const spots = [];
  for (let degrees = from; by > 0 ? degrees <= to : degrees >= to; degrees += by) spots.push(each(degrees));
  return spots;
};
/** A ring of spots on the ground, this far from a middle. */
const ring = (far, middle = { x: 0, z: 0 }) =>
  sweep(0, 348, 12, (degrees) => {
    const { x, z } = around(far, degrees);
    return { x: middle.x + x, y: 0, z: middle.z + z };
  });
const square = (middle, half) => [0, 90, 180, 270].map((degrees) => ({ x: middle.x + around(half, degrees).x, y: 0, z: middle.z + around(half, degrees).z }));

/** Where the fence's foot is along one run of it, every couple of degrees, end to end. */
function footOf(field, run) {
  const spots = sweep(run.at, run.to.at - 0.01, 2, (degrees) => around(field.fenceAt(degrees).far, degrees));
  return [...spots, around(run.to.far, run.to.at)];
}
const raised = (spots, y) => spots.map((spot) => ({ ...spot, y }));

// Something flat that stands up, between two spots on the ground: `u` feet along from the
// first toward the second, and `v` feet up.
function standing(a, b) {
  const far = Math.hypot(b.x - a.x, b.z - a.z);
  const along = { x: (b.x - a.x) / far, z: (b.z - a.z) / far };
  const at = (u, v) => ({ x: a.x + along.x * u, y: v, z: a.z + along.z * u });
  return { at, wide: far };
}
/** Something flat that faces home, this far out and this many degrees round, so many feet wide. */
function facing(far, degrees, wide) {
  const middle = around(far, degrees);
  const across = around(1, degrees + 90);
  const end = (side) => ({ x: middle.x + across.x * side * (wide / 2), z: middle.z + across.z * side * (wide / 2) });
  return standing(end(-1), end(1));
}
const shape = ({ at }, points, fill, more = {}) => ({ area: points.map(([u, v]) => at(u, v)), fill, ...more });
const box = (flat, left, bottom, wide, tall, fill, more) =>
  shape(flat, [[left, bottom], [left, bottom + tall], [left + wide, bottom + tall], [left + wide, bottom]], fill, more);
const blob = (flat, u, v, wide, tall, fill, more) =>
  shape(flat, sweep(0, 340, 20, (degrees) => [u + (wide / 2) * Math.sin((degrees * Math.PI) / 180), v + (tall / 2) * Math.cos((degrees * Math.PI) / 180)]), fill, more);
const stroke = (flat, points, color, width, more = {}) => ({ line: points.map(([u, v]) => flat.at(u, v)), stroke: color, width, ...more });
const outlined = { stroke: LINE, width: 3 };

// What stands around a field, each as the pieces it is made of.
const THINGS = {
  scoreboard({ far, at }) {
    const flat = facing(far, at, 46);
    const squares = [0, 1, 2, 3, 4, 5, 6].flatMap((nth) => [
      box(flat, 5 + nth * 5.4, 21, 3.8, 4, '#f2f4fb', { opacity: 0.9 }),
      box(flat, 5 + nth * 5.4, 15, 3.8, 4, '#f2f4fb', { opacity: 0.9 }),
    ]);
    return [box(flat, 6, 0, 2, 12, '#59606e'), box(flat, 38, 0, 2, 12, '#59606e'), box(flat, 0, 11, 46, 20, '#1f5d3a', outlined), box(flat, 0, 27, 46, 4, '#ffd166', outlined), ...squares];
  },
  lights({ far, at }) {
    const flat = facing(far, at, 16);
    return [box(flat, 7.2, 0, 1.6, 52, '#8a93a3'), box(flat, 0, 50, 16, 7, '#3b4254', outlined), ...[1.5, 6.5, 11.5].map((u) => box(flat, u, 51.5, 3, 4, '#fff7cf'))];
  },
  pole({ far, at }) {
    return [box(facing(far, at, 1), 0, 0, 1, 24, '#ffd166', { stroke: LINE, width: 2 })];
  },
  silo({ far, at }) {
    const flat = facing(far, at, 18);
    const dome = sweep(-90, 90, 15, (degrees) => [9 + 9 * Math.sin((degrees * Math.PI) / 180), 46 + 8 * Math.cos((degrees * Math.PI) / 180)]);
    return [shape(flat, dome, '#aab2bc', outlined), box(flat, 0, 0, 18, 46, '#d6dbe1', outlined), ...[12, 24, 36].map((v) => stroke(flat, [[0, v], [18, v]], '#aab2bc', 3))];
  },
  tree({ far, at, tall = 36 }) {
    const flat = facing(far, at, tall);
    const middle = tall / 2;
    const crown = tall * 0.62;
    return [
      box(flat, middle - tall * 0.045, 0, tall * 0.09, tall * 0.5, '#7a5230', { stroke: LINE, width: 2 }),
      blob(flat, middle - crown * 0.32, tall * 0.6, crown * 0.75, crown * 0.7, '#2f8f4e', outlined),
      blob(flat, middle + crown * 0.32, tall * 0.62, crown * 0.75, crown * 0.7, '#2f8f4e', outlined),
      blob(flat, middle, tall * 0.74, crown * 0.9, crown * 0.8, '#3fa55f', outlined),
    ];
  },
  bale({ far, at }) {
    const flat = facing(far, at, 8);
    return [blob(flat, 4, 2.6, 8, 5.2, '#e3c463', outlined), blob(flat, 4, 2.6, 3.6, 2.4, '#d1ae4c')];
  },
  mailbox({ far, at }) {
    const flat = facing(far, at, 3);
    return [box(flat, 1.2, 0, 0.6, 3.6, '#7a5230', { stroke: LINE, width: 2 }), box(flat, 0.2, 3.4, 2.6, 1.5, '#3a6fb0', { stroke: LINE, width: 2 }), box(flat, 2.5, 4, 0.3, 1.5, '#e85d4a')];
  },
};

// What is on a wall that is the side of a building, and the roof over it.
const WALLS = {
  barn(flat, tall) {
    const { wide } = flat;
    const door = wide / 2;
    return [
      shape(flat, [[-2, tall], [wide * 0.14, tall + 8], [wide / 2, tall + 12.5], [wide * 0.86, tall + 8], [wide + 2, tall]], '#5f4a3f', outlined),
      box(flat, door - 7, 0, 14, 13, '#a33125', { stroke: '#f4ede1', width: 4 }),
      stroke(flat, [[door - 7, 0], [door + 7, 13]], '#f4ede1', 4),
      stroke(flat, [[door - 7, 13], [door + 7, 0]], '#f4ede1', 4),
      box(flat, door - 3, tall - 5.5, 6, 4, '#3b2a22', { stroke: '#f4ede1', width: 3 }),
    ];
  },
  house(flat, tall) {
    const { wide } = flat;
    const window = (u) => [box(flat, u, 6.5, 6, 6, '#bfe3f5', { stroke: '#fff', width: 4 }), stroke(flat, [[u + 3, 6.5], [u + 3, 12.5]], '#fff', 3)];
    return [
      shape(flat, [[-3, tall], [5, tall + 10], [wide - 5, tall + 10], [wide + 3, tall]], '#8a4b32', outlined),
      box(flat, wide * 0.7, tall + 8, 4, 7, '#a9725a', outlined),
      box(flat, wide / 2 - 2.5, 0, 5, 9.5, '#b5382a', outlined),
      box(flat, wide / 2 - 5, 0, 10, 0.9, '#c9c2b4', { stroke: LINE, width: 2 }),
      ...window(wide * 0.16),
      ...window(wide * 0.72),
      ...[4, 8, 12, 15].map((v) => stroke(flat, [[0, v], [wide, v]], '#e7d8b8', 2, { opacity: 0.7 })),
    ];
  },
};

// What stands behind home, facing the field: something solid, boards if it says how many,
// and over a ball field's a screen of wire on posts.
function backstop(stop) {
  if (!stop) return [];
  const flat = facing(stop.far, 180, stop.wide);
  const { wide } = flat;
  const wire = stop.wire
    ? [
        box(flat, 0, stop.tall, wide, stop.wire - stop.tall, '#e8eef2', { opacity: 0.22 }),
        ...sweep(0, wide, wide / 8, (u) => stroke(flat, [[u, stop.tall], [u, stop.wire]], '#59606e', 3, { opacity: 0.7 })),
        ...[0.5, 1].map((share) => stroke(flat, [[0, stop.tall + (stop.wire - stop.tall) * share], [wide, stop.tall + (stop.wire - stop.tall) * share]], '#59606e', 3, { opacity: 0.7 })),
      ]
    : [];
  const boards = sweep(1, (stop.boards ?? 0) - 1, 1, (nth) => stroke(flat, [[0, (stop.tall * nth) / stop.boards], [wide, (stop.tall * nth) / stop.boards]], stop.top, 2, { opacity: 0.8 }));
  return [...wire, box(flat, 0, 0, wide, stop.tall, stop.fill, outlined), ...boards, stroke(flat, [[0, stop.tall], [wide, stop.tall]], stop.top, 5)];
}

// The ground inside the bases, by what kind of place it is.
function infield(field, look) {
  const { bases, around: bags, mound } = field;
  const size = bases / 60;
  const moundAt = { x: 0, z: mound.z };
  const slab = { area: [{ x: -1, y: 0, z: mound.z - 0.25 }, { x: 1, y: 0, z: mound.z - 0.25 }, { x: 1, y: 0, z: mound.z + 0.25 }, { x: -1, y: 0, z: mound.z + 0.25 }], fill: CHALK };
  if (look.infield === 'skinned') {
    const inset = 4.2 * size;
    const corner = bags[1].x;
    return [
      { area: ring(50 * size, moundAt), fill: look.dirt },
      { area: [{ x: 0, y: 0, z: inset }, { x: corner - inset, y: 0, z: corner }, { x: 0, y: 0, z: 2 * corner - inset }, { x: -(corner - inset), y: 0, z: corner }], fill: look.grass },
      { area: ring(11 * size, { x: 0, z: 1 }), fill: look.dirt },
      { area: ring(mound.wide / 2, moundAt), fill: '#e3b77e' },
      slab,
    ];
  }
  const worn = look.infield === 'paths';
  // A path between two bases, worn into the grass: a strip a few feet wide.
  const path = (from, to) => {
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    const across = { x: (-(to.z - from.z) / far) * 1.6, z: ((to.x - from.x) / far) * 1.6 };
    return { area: [{ x: from.x - across.x, y: 0, z: from.z - across.z }, { x: to.x - across.x, y: 0, z: to.z - across.z }, { x: to.x + across.x, y: 0, z: to.z + across.z }, { x: from.x + across.x, y: 0, z: from.z + across.z }], fill: look.dirt };
  };
  return [
    ...(worn ? [0, 1, 2, 3].map((base) => path(bags[base], bags[base + 1])) : []),
    ...[1, 2, 3].map((base) => ({ area: ring(worn ? 5 : 3.6, bags[base]), fill: look.dirt })),
    { area: ring(worn ? 9 : 6.5, { x: 0, z: 1 }), fill: look.dirt },
    { area: ring(Math.max(3, mound.wide / 2), moundAt), fill: look.dirt },
    slab,
  ];
}

/**
 * Everything a field is drawn from, from the back of the picture to the front: what is
 * beyond the fence, the grass, the fence itself with whatever a wall of it is the side of,
 * the ground inside the bases, the lines, the bases and the plate, and then what stands
 * behind home, which is behind all of that for a camera out past the mound and in front of
 * it for one up high behind home.
 */
export function drawn(field) {
  const { park, runs, around: bags } = field;
  const { look } = park;
  const feet = runs.map((run) => footOf(field, run));
  const foot = feet.flat();
  const [leftEnd, rightEnd] = [park.fence[0], park.fence.at(-1)];
  // Behind home the grass goes round at the fence's own distance, from one end to the other.
  const behind = sweep(rightEnd.at + 4, 360 + leftEnd.at - 4, 4, (degrees) => {
    const share = (degrees - rightEnd.at) / (360 + leftEnd.at - rightEnd.at);
    return around(rightEnd.far + (leftEnd.far - rightEnd.far) * share, degrees);
  });
  const ridge = sweep(SIDES, -SIDES, -2, (degrees) =>
    around(field.furthest + 34, degrees, 9 + 4 * Math.abs(Math.sin(degrees * 0.31)) + 2 * Math.abs(Math.sin(degrees * 0.83))),
  );
  const outThere = sweep(-SIDES, SIDES, 4, (degrees) => around(field.furthest + 34, degrees));
  const road = look.beyond.road;
  const mown = look.mown
    ? [0.525, 0.675, 0.825].map((share) => {
        const far = (degrees) => field.fenceAt(degrees).far;
        return {
          area: [...sweep(-FAIR, FAIR, 5, (degrees) => around(far(degrees) * share, degrees)), ...sweep(FAIR, -FAIR, -5, (degrees) => around(far(degrees) * (share + 0.075), degrees))],
          fill: look.mown,
          opacity: 0.35,
        };
      })
    : [];
  const batters = (side) => [
    { x: side * BOX.near, y: 0, z: BOX.back },
    { x: side * BOX.near, y: 0, z: BOX.front },
    { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.front },
    { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.back },
  ];
  const half = PLATE.wide / 2;
  // Chalk is put down on a ball field. In a yard the lines are only worn in.
  const chalked = look.infield === 'skinned' ? 0.92 : 0.5;
  const things = park.things.flatMap((thing) => THINGS[thing.kind]?.(thing) ?? []);

  // Where there is open ground past the fence, the ridge stands at the far side of it.
  // Otherwise the trees come right down to the fence.
  const open = look.beyond.ground;
  return [
    { area: [...ridge, ...(open ? outThere : foot)], fill: look.beyond.ridge },
    ...(open ? [{ area: [...[...outThere].reverse(), ...foot], fill: open }] : []),
    ...(road
      ? [
          { area: [...sweep(road.from, road.to, 4, (degrees) => around(road.near, degrees)), ...sweep(road.to, road.from, -4, (degrees) => around(road.far, degrees))], fill: '#9a9fa8' },
          { line: sweep(road.from, road.to, 4, (degrees) => around((road.near + road.far) / 2, degrees)), stroke: '#f6e9a8', width: 3, opacity: 0.8 },
        ]
      : []),
    ...things,
    { area: [...foot, ...behind], fill: look.grass },
    ...mown,
    ...runs.flatMap((run, nth) => {
      const wall = [
        { area: [...feet[nth], ...raised(feet[nth], run.tall).reverse()], fill: run.fill },
        { line: raised(feet[nth], run.tall), stroke: run.top, width: 5 },
      ];
      const side = WALLS[run.wall];
      return side ? [...wall, ...side(standing(feet[nth][0], feet[nth].at(-1)), run.tall)] : wall;
    }),
    ...infield(field, look),
    ...[-FAIR, FAIR].map((degrees) => ({ line: [around(8.5, degrees), around(field.fenceAt(degrees).far, degrees)], stroke: CHALK, width: 5, opacity: chalked })),
    ...[1, 2, 3].map((base) => ({ area: square(bags[base], 1), fill: CHALK })),
    ...[-1, 1].map((side) => ({ line: [...batters(side), batters(side)[0]], stroke: CHALK, width: 6, opacity: chalked })),
    {
      area: [{ x: 0, y: 0, z: 0 }, { x: -half, y: 0, z: half }, { x: -half, y: 0, z: PLATE.deep }, { x: half, y: 0, z: PLATE.deep }, { x: half, y: 0, z: half }],
      fill: CHALK,
      stroke: LINE,
      width: 3,
    },
    ...backstop(park.backstop),
  ];
}
