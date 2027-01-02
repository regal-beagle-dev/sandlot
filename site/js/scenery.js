// What a field looks like: its ground, its fence and what stands around it, as pieces for a
// camera to draw, from the back of the picture to the front. An area is filled, a line is
// only a line, and a piece that `says` something is words, so tall, at one spot. Every
// spot is in feet, where field.js says it is. A piece with a `name` is one the game
// changes as it goes: what a scoreboard says, and which of its lamps are `lit`. A piece
// that `hides` is a roof, which a ball on the ground can be out of sight under.
//
// Nothing here is in the game: a ball goes by the field's own measures. This only draws
// what those measures are.

import { BOX, FAIR, PLATE, around, heightAlong } from './field.js';

// What is past the fence is drawn this many degrees each side of straight out, which is
// further round than the fence itself goes.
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
// A tin roof's ribs: lines down it from its top to its eave, every so far along. `top`
// says how high the roof is at each.
const ribs = (flat, from, to, every, top, eave) =>
  sweep(from, to, every, (u) => stroke(flat, [[u, top(u) - 0.3], [u, eave + 0.2]], '#7f4627', 1.5, { opacity: 0.5 }));
const hay = (flat, u) => [blob(flat, u, 2.4, 7.6, 4.8, HAY[0], outlined), blob(flat, u, 2.4, 3.2, 2.1, HAY[1])];

// How far back a dugout goes from its open side, unless it says.
const DUGOUT_DEEP = 9;
// A spot by a foul line: so far out from home along it, so far off it on the side that
// isn't the field, and so high.
const byTheLine = (line) => {
  const along = around(1, line);
  const away = around(1, line + (line < 0 ? -90 : 90));
  return (far, off, y = 0) => ({ x: along.x * far + away.x * off, y, z: along.z * far + away.z * off });
};

/** Where somebody goes in to a dugout: at its end nearest home, half way back. */
export const doorOf = ({ line, from, out, deep = DUGOUT_DEEP }) => byTheLine(line)(from - 1.5, out + deep / 2);

// A dugout, beside a foul line and along it: a bench down its back, bats leaning by it
// and a cooler, chain link to the waist along the back, and a roof on posts. It is open
// toward the field, and is seen from behind, from the seat up high. `from` and `to` are
// how far out from home its two ends are, `out` how far off the line its open side is,
// and `deep` how far back it goes from there. Without `paint` it is the old shed: a tin
// roof gone to rust, on timber.
function dugoutBy({ line, from, to, out, deep = DUGOUT_DEEP, paint }) {
  const at = byTheLine(line);
  const back = out + deep;
  // The roof is lower over the open side, and sticks out a little all round.
  const roof = (far, off) => at(far, off, 7.6 + (2 * (off - out + 1.5)) / (deep + 3));
  const post = (far, off) => [
    { line: [at(far, off), roof(far, off)], stroke: LINE, width: 7 },
    { line: [at(far, off), roof(far, off)], stroke: paint ? '#e7ebf2' : TIMBER, width: 4 },
  ];
  const ends = [from + 0.6, (from + to) / 2, to - 0.6];
  const patch = (a, b, c, d, fill, opacity) => ({ area: [roof(a, c), roof(b, c), roof(b, d), roof(a, d)], fill, opacity });
  return [
    { area: [at(from, out), at(to, out), at(to, back), at(from, back)], fill: '#b8a07c' },
    ...ends.flatMap((far) => post(far, out + 0.4)),
    // The bench, with its legs, and what is kept by it.
    ...[from + 5, (from + to) / 2, to - 9].map((far) => ({ line: [at(far, back - 2), at(far, back - 2, 1.5)], stroke: '#8a6a45', width: 3 })),
    { area: [at(from + 3, back - 2.8, 1.6), at(to - 7, back - 2.8, 1.6), at(to - 7, back - 1.3, 1.6), at(from + 3, back - 1.3, 1.6)], fill: '#c49a63', stroke: LINE, width: 2 },
    { area: [at(to - 5, back - 2.4), at(to - 2.6, back - 2.4), at(to - 2.6, back - 2.4, 2.6), at(to - 5, back - 2.4, 2.6)], fill: '#f28c28', stroke: LINE, width: 2 },
    { area: [at(to - 5.1, back - 2.4, 2.6), at(to - 2.5, back - 2.4, 2.6), at(to - 2.5, back - 2.4, 3.2), at(to - 5.1, back - 2.4, 3.2)], fill: '#fff', stroke: LINE, width: 2 },
    ...[0, 1.1, 2.2].map((far) => ({ line: [at(from + 1.4 + far, back - 1.6), at(from + 1.8 + far, back - 0.5, 4.2)], stroke: '#d9a05b', width: 3 })),
    // Chain link along the back, to the waist, with its rail.
    { area: [at(from, back), at(to, back), at(to, back, 3.8), at(from, back, 3.8)], fill: '#c9cfd6', opacity: 0.32 },
    { line: [at(from, back, 3.8), at(to, back, 3.8)], stroke: '#8a93a3', width: 3 },
    ...ends.flatMap((far) => post(far, back - 0.3)),
    // The roof, and the rust on it.
    // The roof `hides` whatever is under it from whoever is looking down on it.
    { area: [roof(from - 1.5, out - 1.5), roof(to + 1.5, out - 1.5), roof(to + 1.5, back + 1.5), roof(from - 1.5, back + 1.5)], fill: paint ?? TIN, stroke: LINE, width: 3, hides: true },
    ...(paint ? [] : [patch(from + 6, from + 13, out + 1, back + 1.5, RUST, 0.55), patch(to - 15, to - 9, out - 1.5, back - 2, RUST, 0.45)]),
    ...sweep(from + 2, to, 4, (far) => ({ line: [roof(far, out - 1.5), roof(far, back + 1.5)], stroke: paint ? '#1d2136' : '#8e949b', width: 1.5, opacity: paint ? 0.25 : 0.6 })),
  ];
}

// A part of something flat: so far along it, and so wide.
const partOf = (flat, from, wide) => ({ at: (u, v) => flat.at(from + u, v), wide });

// What stands around a field, each as the pieces it is made of.
const THINGS = {
  // A scoreboard that says how the game stands: each side's runs and the inning, in
  // frames of their own, and lamps for balls, strikes and outs. What it says is put on it
  // as the game goes, by the names given here.
  scoreboard({ far, at }) {
    const flat = facing(far, at, 46);
    // It stands on two posts, with its foot this high, just over the fence from behind the plate.
    const foot = 6;
    const words = (says, u, v, tall, more = {}) => ({ says, at: flat.at(u, foot + v), tall, fill: '#f2f4fb', ...more });
    const frame = (name, u) => [box(flat, u - 3.6, foot + 5.4, 7.2, 5.6, '#14301f', thin), words('', u, 8.2, 4.6, { name, fill: '#ffd166' })];
    const lamp = (name, u) => ({ ...blob(flat, u, foot + 2.3, 2.2, 2.2, '#2c4a39', thin), lit: '#ffd166', dark: '#2c4a39', name });
    return [
      box(flat, 6, 0, 2, foot + 1, '#59606e'),
      box(flat, 38, 0, 2, foot + 1, '#59606e'),
      box(flat, 0, foot, 46, 18, '#1f5d3a', outlined),
      box(flat, 0, foot + 15, 46, 3, '#ffd166', outlined),
      words('GUEST', 8.5, 12.7, 1.9),
      ...frame('guest', 8.5),
      words('INNING', 23, 12.7, 1.9),
      ...frame('inning', 23),
      words('HOME', 37.5, 12.7, 1.9),
      ...frame('home', 37.5),
      words('BALL', 4.4, 2.3, 1.7),
      ...[0, 1, 2].map((nth) => lamp(`ball-${nth}`, 9.8 + nth * 2.8)),
      words('STRIKE', 22.2, 2.3, 1.7),
      ...[0, 1].map((nth) => lamp(`strike-${nth}`, 28.6 + nth * 2.8)),
      words('OUT', 36.6, 2.3, 1.7),
      ...[0, 1].map((nth) => lamp(`out-${nth}`, 40.6 + nth * 2.8)),
    ];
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
    return [
      ...WALLS.barn(partOf(flat, 0, main), { eave: 9.5, roof: [[0, 13.3], [0.1, 23], [0.8, 23], [1, 15.5]] }),
      ...WALLS['lean-to'](partOf(flat, main, wide - main), { eave: 9.5, roof: [[0, 15.5], [1, 9.5]] }),
    ];
  },
  // The dugout, in foul ground beside a line and along it.
  dugout: dugoutBy,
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
  // A car, side on, in whatever it is painted.
  car({ far, at, fill = '#e5484d' }) {
    const flat = facing(far, at, 15);
    const wheel = (u) => blob(flat, u, 1.3, 2.6, 2.6, '#2b2f3a', thin);
    return [
      shape(flat, [[3, 3.4], [4.6, 5.6], [10, 5.6], [12, 3.4]], fill, outlined),
      shape(flat, [[4.1, 3.6], [5.1, 5.1], [7.2, 5.1], [7.2, 3.6]], GLASS),
      shape(flat, [[7.8, 3.6], [7.8, 5.1], [9.7, 5.1], [10.9, 3.6]], GLASS),
      box(flat, 0.3, 1.4, 14.4, 2.2, fill, outlined),
      wheel(3.2),
      wheel(11.8),
    ];
  },
  // A picnic shelter: a green roof on white posts, over a table with its two benches.
  shelter({ far, at }) {
    const flat = facing(far, at, 26);
    return [
      ...[2, 12.5, 23].map((u) => box(flat, u, 0, 1, 9, BOARDS, thin)),
      box(flat, 9.6, 0, 0.6, 2.6, '#8a6a45'),
      box(flat, 15.8, 0, 0.6, 2.6, '#8a6a45'),
      box(flat, 8.4, 2.5, 9.2, 0.6, '#c49a63', thin),
      box(flat, 6.8, 1.2, 12.4, 0.5, '#c49a63', thin),
      shape(flat, [[-1.5, 8.6], [5, 13.4], [21, 13.4], [27.5, 8.6]], '#2f7d46', outlined),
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
// place of the wall: `flat` is the wall, and the run of the fence it is says how high up
// its roof begins, at its `eave`, and how tall its `roof` is all the way along it.
const WALLS = {
  // The barn: open at the front, with a rail across its left bays and hay in its right,
  // under a great rusted tin roof that is hipped at its left end.
  barn(flat, { eave, roof }) {
    const { wide } = flat;
    const top = (u) => heightAlong(roof, u / wide);
    const ridge = Math.max(...roof.map(([, high]) => high));
    const bays = [0.015, 0.26, 0.5, 0.74].map((share) => share * wide);
    return [
      box(flat, 0, 0, wide, eave, SHADE),
      ...hay(flat, wide * 0.62),
      ...hay(flat, wide * 0.87),
      ...[1.4, 3.7, 6].map((v) => box(flat, bays[0], v, bays[2] - bays[0], 1.1, '#b48a5c', thin)),
      ...[...bays, wide - 1.4].map((u) => box(flat, u, 0, 1.4, eave, TIMBER, thin)),
      shape(flat, [[-3, eave], ...roof.map(([share, high]) => [share * wide, high]), [wide, eave]], RUST, outlined),
      // Where the rust hasn't got to yet, up by the ridge.
      shape(flat, [[wide * 0.11, ridge - 0.5], [wide * 0.36, ridge - 0.5], [wide * 0.31, eave + 6.5], [wide * 0.06, eave + 4.5]], TIN, { opacity: 0.75 }),
      shape(flat, [[wide * 0.58, eave + 0.4], [wide * 0.6, eave + 5], [wide * 0.7, eave + 5.6], [wide * 0.71, eave + 0.4]], TIN, { opacity: 0.6 }),
      ...ribs(flat, 2, wide - 1, 4.5, top, eave),
      stroke(flat, [[-3, eave], [wide, eave]], LINE, 3),
    ];
  },
  // Its low end: white tin sides, with a sheet come away at the bottom, and the roof
  // coming down over it.
  'lean-to'(flat, { eave, roof }) {
    const { wide } = flat;
    const top = (u) => heightAlong(roof, u / wide);
    return [
      box(flat, 0, 0, wide, eave, '#ebe8df', outlined),
      ...sweep(2, wide - 1, 2.4, (u) => stroke(flat, [[u, 0.4], [u, eave - 0.4]], '#cdc8ba', 2)),
      shape(flat, [[wide * 0.12, 0], [wide * 0.12, 4.4], [wide * 0.4, 2.8], [wide * 0.4, 0]], SHADE, thin),
      shape(flat, [[0, eave], ...roof.map(([share, high]) => [share * wide, high])], RUST, outlined),
      ...ribs(flat, 3, wide - 2, 4.5, top, eave),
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
      { area: ring(mound.wide / 2, moundAt), fill: look.mound ?? '#e3b77e' },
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
  const [leftEnd, rightEnd] = [park.fence[0], park.fence.at(-1)];
  // The edge of the yard: the foot of the fence, and past each end of it, where there is
  // no fence, the same distance out, as far round as anything is drawn.
  const foot = [
    ...sweep(-SIDES, leftEnd.at - 1, 2, (degrees) => around(leftEnd.far, degrees)),
    ...feet.flat(),
    ...sweep(rightEnd.at + 2, SIDES, 2, (degrees) => around(rightEnd.far, degrees)),
  ];
  // Behind home the grass goes round at the fence's own distance, from one end to the other.
  const behind = sweep(SIDES + 4, 360 - SIDES - 4, 4, (degrees) => {
    const share = (degrees - SIDES) / (360 - 2 * SIDES);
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
  // Past the fence: a walk all the way along the outside of it, so many feet wide, and a
  // parking lot, which is a stretch of blacktop so many degrees round, from so far out to
  // so far, with a white line for each stall along each of its rows.
  const walk = look.beyond.walk
    ? [{ area: [...sweep(leftEnd.at, rightEnd.at, 4, (degrees) => around(field.fenceAt(degrees).far, degrees)), ...sweep(rightEnd.at, leftEnd.at, -4, (degrees) => around(field.fenceAt(degrees).far + look.beyond.walk.wide, degrees))], fill: look.beyond.walk.fill }]
    : [];
  const lots = (look.beyond.lots ?? []).flatMap((lot) => [
    { area: [...sweep(lot.from, lot.to, 2, (degrees) => around(lot.near, degrees)), ...sweep(lot.to, lot.from, -2, (degrees) => around(lot.far, degrees))], fill: '#8b9099' },
    ...lot.rows.flatMap((row) => sweep(lot.from + 1, lot.to - 1, lot.every ?? 2.4, (degrees) => ({ line: [around(row, degrees), around(row + 16, degrees)], stroke: '#f2f4fb', width: 1.5, opacity: 0.7 }))),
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
    ...walk,
    ...lots,
    ...thingsThatAre(false),
    { area: [...foot, ...behind], fill: look.grass },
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
