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
const thin = { stroke: LINE, width: 2 };

// What the places are made of: rusted tin and bare tin, old timber, white boards and glass.
const RUST = '#a4623a';
const TIN = '#b9bec4';
const TIMBER = '#9a7650';
const SHADE = '#2b211c';
const BOARDS = '#f3f1ea';
const GLASS = '#bfe3f5';
const HAY = ['#e3c463', '#d1ae4c'];
// How high a barn's roof still is where the barn ends and its low end begins.
const SEAM = 15.5;

/**
 * How much taller than its wall a building that is part of a fence is drawn, in feet: a
 * ball that is over the wall is behind this much more of it.
 */
export const ROOFS = { barn: 1, 'lean-to': 3.5 };

// A tin roof's ribs: lines down it from its top to its eave, every so far along. `top`
// says how high the roof is at each.
const ribs = (flat, from, to, every, top, eave) =>
  sweep(from, to, every, (u) => stroke(flat, [[u, top(u) - 0.3], [u, eave + 0.2]], '#7f4627', 1.5, { opacity: 0.5 }));
const hay = (flat, u) => [blob(flat, u, 2.4, 7.6, 4.8, HAY[0], outlined), blob(flat, u, 2.4, 3.2, 2.1, HAY[1])];

// The old shed, as a dugout: a bench along the back, bats in a rack and a cooler, chain
// link to the waist across the front, and a tin roof on timber posts. `front` is how high
// the roof's front edge is, and `tall` its back.
function dugoutOn(flat, tall = 9, front = 7.4) {
  const { wide } = flat;
  return [
    box(flat, 0, 0, wide, front, '#33302c'),
    box(flat, wide * 0.08, 1.5, wide * 0.6, 0.6, '#c49a63', thin),
    ...[0.12, 0.38, 0.64].map((share) => box(flat, share * wide, 0, 0.5, 1.5, '#8a6a45')),
    ...[0, 1.1, 2.2].map((u) => stroke(flat, [[wide * 0.74 + u, 0.3], [wide * 0.76 + u, 4.4]], '#d9a05b', 3)),
    box(flat, wide * 0.87, 0, 2.6, 2.6, '#f28c28', thin),
    box(flat, wide * 0.87 - 0.15, 2.6, 2.9, 0.6, '#fff', thin),
    box(flat, 0, 0, wide, 3.6, '#c9cfd6', { opacity: 0.3 }),
    stroke(flat, [[0, 3.6], [wide, 3.6]], '#8a93a3', 3),
    ...[0, 1 / 3, 2 / 3, 1].map((share) => box(flat, share * (wide - 1.4), 0, 1.4, front, TIMBER, thin)),
    shape(flat, [[-2, front - 0.6], [-0.5, tall + 1.2], [wide + 0.5, tall + 1.2], [wide + 2, front - 0.6]], TIN, outlined),
    shape(flat, [[wide * 0.2, front - 0.4], [wide * 0.22, tall], [wide * 0.34, tall + 0.6], [wide * 0.37, front - 0.4]], RUST, { opacity: 0.55 }),
    shape(flat, [[wide * 0.7, front - 0.4], [wide * 0.7, tall - 0.6], [wide * 0.78, tall - 0.2], [wide * 0.8, front - 0.4]], RUST, { opacity: 0.45 }),
  ];
}

// A part of something flat: so far along it, and so wide.
const partOf = (flat, from, wide) => ({ at: (u, v) => flat.at(from + u, v), wide });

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
  tree({ far, at, tall = 36 }) {
    const flat = facing(far, at, tall);
    const middle = tall / 2;
    const crown = tall * 0.62;
    return [
      box(flat, middle - tall * 0.045, 0, tall * 0.09, tall * 0.5, '#7a5230', thin),
      blob(flat, middle - crown * 0.32, tall * 0.6, crown * 0.75, crown * 0.7, '#2f8f4e', outlined),
      blob(flat, middle + crown * 0.32, tall * 0.62, crown * 0.75, crown * 0.7, '#2f8f4e', outlined),
      blob(flat, middle, tall * 0.74, crown * 0.9, crown * 0.8, '#3fa55f', outlined),
    ];
  },
  // An old one, with a trunk as wide as a door and a crown that shades a yard.
  oak({ far, at, tall = 60 }) {
    const wide = tall * 1.15;
    const flat = facing(far, at, wide);
    const middle = wide / 2;
    const leaves = (u, v, across, high, fill) => blob(flat, middle + u * tall, v * tall, across * tall, high * tall, fill, outlined);
    return [
      shape(flat, [[middle - tall * 0.09, 0], [middle - tall * 0.055, tall * 0.5], [middle + tall * 0.055, tall * 0.5], [middle + tall * 0.09, 0]], '#6b4a2f', thin),
      leaves(-0.3, 0.55, 0.5, 0.4, '#2f7d46'),
      leaves(0.3, 0.57, 0.5, 0.4, '#2f7d46'),
      leaves(-0.14, 0.75, 0.55, 0.42, '#388f4f'),
      leaves(0.17, 0.77, 0.52, 0.4, '#388f4f'),
      leaves(0, 0.6, 0.6, 0.42, '#41a05a'),
    ];
  },
  // A dark one that comes to a point.
  cedar({ far, at, tall = 34 }) {
    const wide = tall * 0.5;
    const flat = facing(far, at, wide);
    const middle = wide / 2;
    return [
      box(flat, middle - tall * 0.03, 0, tall * 0.06, tall * 0.2, '#6b4a2f', thin),
      shape(flat, [[0, tall * 0.1], [middle * 0.55, tall * 0.5], [middle * 0.3, tall * 0.5], [middle, tall], [wide - middle * 0.3, tall * 0.5], [wide - middle * 0.55, tall * 0.5], [wide, tall * 0.1]], '#256b43', outlined),
    ];
  },
  // A thin pale one, the kind that stands in a row along a field.
  slim({ far, at, tall = 40 }) {
    const wide = tall * 0.5;
    const flat = facing(far, at, wide);
    const middle = wide / 2;
    return [
      box(flat, middle - tall * 0.025, 0, tall * 0.05, tall * 0.64, '#b7a68a', thin),
      blob(flat, middle - tall * 0.1, tall * 0.66, tall * 0.3, tall * 0.34, '#58a84f', outlined),
      blob(flat, middle + tall * 0.1, tall * 0.7, tall * 0.3, tall * 0.36, '#58a84f', outlined),
      blob(flat, middle, tall * 0.82, tall * 0.34, tall * 0.34, '#6dba5e', outlined),
    ];
  },
  // The white farmhouse: a porch all the way round, a dormer with two windows, a chimney.
  farmhouse({ far, at, wide = 54 }) {
    const flat = facing(far, at, wide);
    const porch = 9.5;
    const eave = 13.5;
    const ridge = 27;
    const middle = wide / 2;
    const window = (u, v, across, high) => box(flat, u, v, across, high, GLASS, { stroke: '#fff', width: 3 });
    return [
      box(flat, wide * 0.68, ridge - 4, 4.2, 9, '#efece6', outlined),
      box(flat, wide * 0.68 - 0.5, ridge + 4.6, 5.2, 1.2, '#d8d4cb', thin),
      shape(flat, [[-1, eave - 1], [7, ridge], [wide - 7, ridge], [wide + 1, eave - 1]], '#7e8894', outlined),
      box(flat, middle - 6, eave + 4.2, 12, 6.8, BOARDS, outlined),
      window(middle - 4.5, eave + 5.4, 3.7, 4.3),
      window(middle + 0.8, eave + 5.4, 3.7, 4.3),
      shape(flat, [[middle - 7.6, eave + 10.6], [middle, eave + 16], [middle + 7.6, eave + 10.6]], '#6d7783', outlined),
      box(flat, 0, 1, wide, eave - 1, '#e4e0d6', outlined),
      window(wide * 0.12, 3.6, 5.5, 4.6),
      window(wide * 0.78, 3.6, 5.5, 4.6),
      box(flat, wide * 0.56, 1, 4.2, 7.2, '#58697a', thin),
      blob(flat, wide * 0.56 + 2.1, 5.8, 2.3, 2.3, '#3f8f4e', thin),
      shape(flat, [[-5.5, porch], [-1, eave], [wide + 1, eave], [wide + 5.5, porch]], '#8f99a5', outlined),
      box(flat, -5.5, 0, wide + 11, 1, '#cfc8ba', thin),
      ...[-4.6, wide * 0.14, wide * 0.32, wide * 0.5, wide * 0.68, wide * 0.86, wide + 4.6].map((u) => box(flat, u - 0.45, 1, 0.9, porch - 1, BOARDS, thin)),
      blob(flat, wide * 0.24, 2.4, 9, 5.4, '#4f9a4a', outlined),
      blob(flat, wide * 0.37, 1.9, 6, 4, '#5cab55', outlined),
    ];
  },
  // The barn, seen from somewhere it isn't the fence: the same barn, with its low end.
  barn({ far, at, wide = 84 }) {
    const flat = facing(far, at, wide);
    const main = wide * 0.74;
    const made = { tall: 22, eave: 9.5 };
    return [...WALLS.barn(partOf(flat, 0, main), made), ...WALLS['lean-to'](partOf(flat, main, wide - main), made)];
  },
  // The dugout, in foul ground beside a line. It is turned to face home, so that whoever
  // is looking can see into it.
  dugout({ far, at, wide = 40 }) {
    return dugoutOn(facing(far, at, wide));
  },
  // A tin shop with two big doors.
  garage({ far, at, wide = 40 }) {
    const flat = facing(far, at, wide);
    const door = (u) => box(flat, u, 0, wide * 0.34, 8.6, '#2d313c', thin);
    return [shape(flat, [[-1.5, 11], [wide / 2, 16], [wide + 1.5, 11]], '#aab1b9', outlined), box(flat, 0, 0, wide, 11, '#dcdfe2', outlined), door(wide * 0.1), door(wide * 0.56)];
  },
  // The playground: a wooden tower with a green roof, a yellow slide off it, and swings.
  playset({ far, at }) {
    const flat = facing(far, at, 36);
    const wood = '#a8733f';
    return [
      box(flat, 0.6, 0, 0.7, 9.4, wood, thin),
      box(flat, 6.2, 0, 0.7, 9.4, wood, thin),
      box(flat, 0.2, 5, 7.1, 0.8, wood, thin),
      box(flat, 0.6, 7.3, 6.3, 0.5, wood, thin),
      shape(flat, [[-0.6, 9.2], [3.75, 13.2], [8.1, 9.2]], '#3f8f4e', outlined),
      shape(flat, [[6.9, 5.8], [13.4, 0], [15.4, 0], [8, 6.6]], '#ffd166', outlined),
      // And the swings beside it: a frame, two chains each and two seats.
      stroke(flat, [[17, 0], [19, 9], [21, 0]], wood, 3),
      stroke(flat, [[31, 0], [33, 9], [35, 0]], wood, 3),
      box(flat, 18.6, 8.7, 14.8, 0.7, wood, thin),
      ...[22.5, 28.5].flatMap((u) => [stroke(flat, [[u - 0.9, 8.7], [u - 0.9, 2.4]], '#8a93a3', 1.5), stroke(flat, [[u + 0.9, 8.7], [u + 0.9, 2.4]], '#8a93a3', 1.5), box(flat, u - 1.3, 2, 2.6, 0.5, '#e5484d', thin)]),
    ];
  },
  // A pickup, side on.
  truck({ far, at, fill = '#5b6b7d' }) {
    const flat = facing(far, at, 18);
    const wheel = (u) => blob(flat, u, 1.5, 3, 3, '#2b2f3a', thin);
    return [
      shape(flat, [[6.6, 4.6], [7.8, 7.4], [12.2, 7.4], [13.6, 4.6]], fill, outlined),
      shape(flat, [[8, 4.8], [8.7, 6.8], [11.7, 6.8], [12.6, 4.8]], GLASS),
      box(flat, 0.3, 1.8, 17.4, 3, fill, outlined),
      wheel(3.6),
      wheel(14),
    ];
  },
  // A pole for the wires, with its arm.
  utility({ far, at }) {
    const flat = facing(far, at, 6);
    return [box(flat, 2.7, 0, 0.6, 30, '#6e5a45', thin), box(flat, 0.5, 26.5, 5, 0.6, '#6e5a45', thin)];
  },
  // A rusty barrel on its side.
  barrel({ far, at }) {
    const flat = facing(far, at, 4);
    return [blob(flat, 2, 1.3, 3.8, 2.6, '#a4552f', outlined), blob(flat, 0.9, 1.3, 1.5, 2.2, '#3a2a22')];
  },
};

// What is on a wall that is the side of a building, with the roof over it. It is drawn in
// place of the wall: `flat` is the wall, `tall` how tall the game has it, and `eave` how
// high up its roof begins.
const WALLS = {
  // The barn: open at the front, with a rail across its left bays and hay in its right,
  // under a great rusted tin roof that is hipped at its left end.
  barn(flat, { tall, eave }) {
    const { wide } = flat;
    const ridge = tall + ROOFS.barn;
    const [hip, falls] = [wide * 0.1, wide * 0.8];
    const top = (u) => (u < hip ? eave + ((ridge - eave) * (u + 3)) / (hip + 3) : u < falls ? ridge : ridge - ((ridge - SEAM) * (u - falls)) / (wide - falls));
    const bays = [0.015, 0.26, 0.5, 0.74].map((share) => share * wide);
    return [
      box(flat, 0, 0, wide, eave, SHADE),
      ...hay(flat, wide * 0.62),
      ...hay(flat, wide * 0.87),
      ...[1.4, 3.7, 6].map((v) => box(flat, bays[0], v, bays[2] - bays[0], 1.1, '#b48a5c', thin)),
      ...[...bays, wide - 1.4].map((u) => box(flat, u, 0, 1.4, eave, TIMBER, thin)),
      shape(flat, [[-3, eave], [hip, ridge], [falls, ridge], [wide, SEAM], [wide, eave]], RUST, outlined),
      // Where the rust hasn't got to yet, up by the ridge.
      shape(flat, [[hip + 1, ridge - 0.5], [wide * 0.36, ridge - 0.5], [wide * 0.31, eave + 6.5], [wide * 0.06, eave + 4.5]], TIN, { opacity: 0.75 }),
      shape(flat, [[wide * 0.58, eave + 0.4], [wide * 0.6, eave + 5], [wide * 0.7, eave + 5.6], [wide * 0.71, eave + 0.4]], TIN, { opacity: 0.6 }),
      ...ribs(flat, 2, wide - 1, 4.5, top, eave),
      stroke(flat, [[-3, eave], [wide, eave]], LINE, 3),
    ];
  },
  // Its low end: white tin sides, with a sheet come away at the bottom, and the roof
  // coming down over it.
  'lean-to'(flat, { eave }) {
    const { wide } = flat;
    const top = (u) => SEAM - ((SEAM - eave) * u) / (wide + 3);
    return [
      box(flat, 0, 0, wide, eave, '#ebe8df', outlined),
      ...sweep(2, wide - 1, 2.4, (u) => stroke(flat, [[u, 0.4], [u, eave - 0.4]], '#cdc8ba', 2)),
      shape(flat, [[wide * 0.12, 0], [wide * 0.12, 4.4], [wide * 0.4, 2.8], [wide * 0.4, 0]], SHADE, thin),
      shape(flat, [[0, eave], [0, SEAM], [wide + 3, eave]], RUST, outlined),
      ...ribs(flat, 3, wide, 4.5, top, eave),
    ];
  },
};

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
 * the ground inside the bases, the lines, the bases and the plate.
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
  // The trees are not far past the fence, but where the ground `reaches` a long way back:
  // so many degrees round, and so many feet further out. A reach that is `plowed` is bare
  // earth, with its furrows running away.
  const reaches = look.beyond.reaches ?? [];
  const treesAt = (degrees) => field.furthest + (reaches.find((reach) => degrees >= reach.from && degrees <= reach.to)?.out ?? 34);
  const ridge = sweep(SIDES, -SIDES, -2, (degrees) => around(treesAt(degrees), degrees, 9 + 4 * Math.abs(Math.sin(degrees * 0.31)) + 2 * Math.abs(Math.sin(degrees * 0.83))));
  const outThere = sweep(-SIDES, SIDES, 2, (degrees) => around(treesAt(degrees), degrees));
  const ploughed = reaches
    .filter((reach) => reach.plowed)
    .flatMap((reach) => [
      {
        area: [...sweep(reach.from, reach.to, 2, (degrees) => around(field.fenceAt(degrees).far, degrees)), ...sweep(reach.to, reach.from, -2, (degrees) => around(treesAt(degrees), degrees))],
        fill: '#b89262',
      },
      ...sweep(reach.from + 1, reach.to, 2, (degrees) => ({ line: [around(field.fenceAt(degrees).far + 4, degrees), around(treesAt(degrees) - 2, degrees)], stroke: '#9b7647', width: 2, opacity: 0.5 })),
    ]);
  // Bare ground along the foot of the fence, so many feet wide: a gravel drive, or a yard worn to dirt.
  const track = look.track
    ? [
        {
          area: [
            ...sweep(look.track.from, look.track.to, 2, (degrees) => around(field.fenceAt(degrees).far, degrees)),
            ...sweep(look.track.to, look.track.from, -2, (degrees) => around(field.fenceAt(degrees).far - look.track.wide, degrees)),
          ],
          fill: look.track.fill,
        },
      ]
    : [];
  // And patches worn bare, each so many degrees round, so far out and so far across.
  const worn = (look.worn ?? []).map(([degrees, far, across]) => ({ area: ring(across / 2, around(far, degrees)), fill: look.dirt, opacity: 0.75 }));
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
  // What stands past the fence is drawn before the grass, and what is `near`, on the grass
  // inside it, after everything that is on the ground.
  const thingsThatAre = (near) => park.things.filter((thing) => Boolean(thing.near) === near).flatMap((thing) => THINGS[thing.kind]?.(thing) ?? []);

  // Where there is open ground past the fence, the ridge stands at the far side of it.
  // Otherwise the trees come right down to the fence.
  const open = look.beyond.ground;
  return [
    { area: [...ridge, ...(open ? outThere : foot)], fill: look.beyond.ridge },
    ...(open ? [{ area: [...[...outThere].reverse(), ...foot], fill: open }] : []),
    ...ploughed,
    ...thingsThatAre(false),
    { area: [...foot, ...behind], fill: look.grass },
    ...mown,
    ...worn,
    ...track,
    ...runs.flatMap((run, nth) => {
      // The side of a building is drawn as the building. Anything else is a fence: its
      // panels, which chain link lets the light through, its top rail, and its posts.
      const side = WALLS[run.wall];
      if (side) return side(standing(feet[nth][0], feet[nth].at(-1)), run);
      const posts = run.posts ? sweep(run.at, run.to.at, run.posts, (degrees) => around(field.fenceAt(degrees).far, degrees)) : [];
      return [
        { area: [...feet[nth], ...raised(feet[nth], run.tall).reverse()], fill: run.fill, opacity: run.sheer },
        ...posts.map((spot) => ({ line: [spot, { ...spot, y: run.tall }], stroke: run.top, width: 2 })),
        { line: raised(feet[nth], run.tall), stroke: run.top, width: 5 },
      ];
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
    ...thingsThatAre(true),
  ];
}
