// The places to play. Each is a size of its own: how far apart the bases are, where the
// pitcher stands, where the fence runs and how tall it is, and how lively the ball is
// there, so that a small yard isn't all home runs. `look` is what it is made of, for the
// picture, and `things` are what stands around it, which scenery.js knows how to draw.
// `icon` is a small picture of it to choose it by, drawn in a square 24 across.
//
// A fence is said as a run of spots, by how many degrees each is to the right of straight
// out over second base: how `far` it is there, and from there round to the next spot how
// `tall` it is and what it is painted. It runs straight from one spot to the next when it is
// `straight`, as a wall does, and round otherwise. A `wall` is the side of a building,
// which scenery.js draws in its place, and above its `eave` it is that building's roof: a
// ball that comes down there runs down the roof before it drops. Its `roof` is how tall
// it is along it, as `[share, height]` spots from one end to the other: what is drawn,
// and what a ball has to clear just there. `tall` is its highest.
//
// A fence is the back of fair ground, and ends a little way past each foul line. Out past
// its ends there is nothing to stop a ball.
//
// The barn and Oma's front yard are real places, drawn from photographs of them. The
// photographs are not kept here.

// The ball field is turf all over: green where there would be grass and red where there
// would be dirt, inside black chain link with a yellow cap.
const TURF = { green: '#3f9f4b', red: '#b5532f' };
const BLACK_CHAIN = { fill: '#20242e', top: '#ffd166', sheer: 0.6, posts: 5 };
const RAILS = { fill: '#8a5a34', top: '#6e4526' };
// Chain link is seen through, and has a post every so many degrees round.
const CHAIN = { fill: '#c9cfd6', top: '#8a93a3', sheer: 0.4, posts: 6 };

// How far out a straight wall is part of the way along it: one whose ends are both `far`
// out and `end` degrees each side of its middle, at so many degrees from that middle.
const alongWall = (far, end, at) => (far * Math.cos((end * Math.PI) / 180)) / Math.cos((at * Math.PI) / 180);
// The barn and its low end are one wall, right across center field.
const BARN = { from: -20, to: 22, far: 140, low: 12 };
const BARN_MIDDLE = (BARN.from + BARN.to) / 2;

// How far round a fence goes, each side of straight out, in degrees. The lines are at 45.
const ENDS = 52;

/** Where somebody plays until they pick somewhere else. */
export const HOME_PARK = 'the-barn';

export const PARKS = [
  {
    id: 'travis-field',
    name: 'Travis field',
    icon: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="#6cc45a" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M12 8 16 12 12 16 8 12Z" fill="#d9a86c"/><circle cx="12" cy="12" r="1.6" fill="#fff" stroke="#1d2136"/>',
    bases: 60,
    mound: { z: 46, tall: 0.5, wide: 9 },
    lively: 1,
    fence: [
      { at: -ENDS, far: 200, tall: 4, ...BLACK_CHAIN },
      { at: ENDS, far: 200 },
    ],
    look: {
      grass: TURF.green,
      dirt: TURF.red,
      mound: TURF.red,
      infield: 'skinned',
      // The warning track, all the way along the fence.
      track: { from: -ENDS, to: ENDS, wide: 12, fill: TURF.red },
      // It is in a town: past the fence is a gravel walk, then a parking lot behind
      // center field with a small park either side of it, and far trees a long way back.
      beyond: {
        ridge: '#6a9f63',
        ground: '#8ccf76',
        far: ['#dfe9dc', '#bcd9b0', '#a1d08f'],
        reaches: [{ from: -100, to: 100, out: 520 }],
        walk: { wide: 14, fill: '#cfc9b8' },
        lots: [{ from: -34, to: 46, near: 246, far: 348, rows: [250, 286, 322] }],
      },
      sign: true,
    },
    things: [
      { kind: 'tree', far: 430, at: -40, tall: 46 },
      { kind: 'tree', far: 440, at: -9, tall: 50 },
      { kind: 'tree', far: 432, at: 25, tall: 46 },
      { kind: 'oak', far: 410, at: 55, tall: 60 },
      { kind: 'car', far: 330, at: -22, fill: '#7a8794' },
      { kind: 'truck', far: 330, at: -4, fill: '#2f3a4a' },
      { kind: 'car', far: 330, at: 11, fill: '#e5484d' },
      { kind: 'car', far: 330, at: 31, fill: '#f2f4fb' },
      { kind: 'tree', far: 300, at: -74, tall: 44 },
      { kind: 'tree', far: 296, at: 64, tall: 44 },
      { kind: 'car', far: 294, at: -27, fill: '#2a6f97' },
      { kind: 'car', far: 294, at: -11, fill: '#f2f4fb' },
      { kind: 'truck', far: 294, at: 5, fill: '#5b6b7d' },
      { kind: 'car', far: 294, at: 22, fill: '#ffc93c' },
      { kind: 'car', far: 294, at: 38, fill: '#3b3f4a' },
      { kind: 'oak', far: 282, at: -54, tall: 56 },
      { kind: 'tree', far: 272, at: 80, tall: 40 },
      { kind: 'shelter', far: 264, at: -66 },
      { kind: 'car', far: 258, at: -30, fill: '#e5484d' },
      { kind: 'car', far: 258, at: 0, fill: '#3b3f4a' },
      { kind: 'truck', far: 258, at: 14, fill: '#f2f4fb' },
      { kind: 'car', far: 258, at: 28, fill: '#2a6f97' },
      { kind: 'car', far: 258, at: 41, fill: '#7a8794' },
      { kind: 'playset', far: 250, at: -45 },
      { kind: 'scoreboard', far: 240, at: -13 },
      { kind: 'lights', far: 232, at: -58 },
      { kind: 'lights', far: 232, at: 58 },
      { kind: 'pole', far: 200, at: -45 },
      { kind: 'pole', far: 200, at: 45 },
      { kind: 'dugout', line: -45, from: 18, to: 62, out: 18, paint: '#aeb6c2', near: true },
      { kind: 'dugout', line: 45, from: 18, to: 62, out: 18, paint: '#aeb6c2', near: true },
    ],
  },
  // The barn is all of center field, close and tall: a ball off its roof comes back, and
  // only one hit high goes over. Its low end, to the right, is easier. The old shed is
  // the dugout, down the third base line. The house is a long way past left field, and
  // right field is the plowed field.
  {
    id: 'the-barn',
    name: 'The barn',
    icon: '<path d="M3.5 13v8h17v-8" fill="#2b211c" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M15 13h5.5v8H15z" fill="#ebe8df" stroke="#1d2136" stroke-width="1.4"/><path d="M9.2 13v8" stroke="#b48a5c" stroke-width="1.8"/><path d="M1.8 13 6 5.5h9l7.2 7.5Z" fill="#a4623a" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/>',
    bases: 52,
    mound: { z: 40, tall: 0.3, wide: 8 },
    lively: 0.94,
    fence: [
      { at: -ENDS, far: 167, tall: 4, ...CHAIN },
      { at: -46, far: 168 },
      { at: -24, far: 146 },
      { at: BARN.from, far: BARN.far, tall: 23, eave: 9.5, roof: [[0, 13.3], [0.1, 23], [0.8, 23], [1, 15.5]], fill: '#2b211c', top: '#a4623a', straight: true, wall: 'barn' },
      { at: BARN.low, far: alongWall(BARN.far, BARN.to - BARN_MIDDLE, BARN.low - BARN_MIDDLE), tall: 15.5, eave: 9.5, roof: [[0, 15.5], [1, 9.5]], fill: '#ebe8df', top: '#a4623a', straight: true, wall: 'lean-to' },
      { at: BARN.to, far: BARN.far, tall: 3.5, ...RAILS },
      { at: 46, far: 164 },
      { at: ENDS, far: 163 },
    ],
    look: {
      grass: '#86c25c',
      dirt: '#d2a56d',
      infield: 'paths',
      // The yard is worn bare in front of the barn, and here and there.
      track: { from: -24, to: 22, wide: 11, fill: '#d2a56d' },
      worn: [[-30, 110, 26], [8, 94, 22], [36, 112, 18], [-52, 124, 16]],
      // Past left field the grass goes a long way back to the house, and past right is the plowed field.
      beyond: { ridge: '#6fa653', ground: '#9ccc6e', far: ['#e9f0cf', '#cfe0a0', '#b5d183'], reaches: [{ from: -100, to: -24, out: 250 }, { from: 24, to: 100, out: 420, plowed: true }] },
    },
    things: [
      { kind: 'utility', far: 380, at: 46 },
      { kind: 'utility', far: 330, at: 68 },
      { kind: 'tree', far: 330, at: -58, tall: 50 },
      { kind: 'farmhouse', far: 310, at: -41 },
      { kind: 'garage', far: 262, at: -70, wide: 34 },
      { kind: 'oak', far: 232, at: -29, tall: 66 },
      { kind: 'slim', far: 172, at: 30, tall: 44 },
      { kind: 'slim', far: 168, at: 37, tall: 40 },
      { kind: 'slim', far: 172, at: 46, tall: 46 },
      { kind: 'slim', far: 176, at: 62, tall: 42 },
      { kind: 'barrel', far: 158, at: 34 },
      { kind: 'dugout', line: -45, from: 16, to: 58, out: 15, near: true },
    ],
  },
  // Home plate is by Oma's front door, so her house is behind whoever bats. The gravel
  // drive is the warning track. The barn is past the left field corner, the swings are
  // left field, and the farmhouse is from right of center round to the right field line.
  {
    id: 'omas-front-yard',
    name: 'Oma’s front yard',
    icon: '<path d="M3 12.5V21h18v-8.5" fill="#e9dfc8" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M1.5 13 8.5 9.5 12 5.5l3.5 4 7 3.5" fill="#7a6a5c" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M10.2 21v-5.5h3.6V21" fill="#3b3f4a" stroke="#1d2136" stroke-width="1.4"/>',
    bases: 45,
    mound: { z: 34, tall: 0, wide: 5 },
    lively: 0.82,
    fence: [
      { at: -ENDS, far: 124, tall: 3, ...RAILS },
      { at: -45, far: 124 },
      { at: 0, far: 131 },
      { at: 45, far: 126 },
      { at: ENDS, far: 126 },
    ],
    look: {
      grass: '#70c65c',
      dirt: '#cfa06a',
      infield: 'patches',
      track: { from: -ENDS, to: ENDS, wide: 15, fill: '#d6cbb2' },
      beyond: { ridge: '#3d9a56', ground: '#86cc72', far: ['#d9ecd0', '#a9d893', '#86cc72'] },
    },
    things: [
      { kind: 'utility', far: 236, at: -34 },
      { kind: 'oak', far: 226, at: 58, tall: 64 },
      { kind: 'garage', far: 226, at: -70, wide: 40 },
      { kind: 'barn', far: 208, at: -50, wide: 84 },
      { kind: 'truck', far: 182, at: -63, fill: '#5b6b7d' },
      { kind: 'cedar', far: 190, at: 41, tall: 40 },
      { kind: 'cedar', far: 184, at: 49, tall: 34 },
      { kind: 'oak', far: 192, at: -4, tall: 58 },
      { kind: 'farmhouse', far: 170, at: 19, wide: 64 },
      { kind: 'truck', far: 166, at: -34, fill: '#2f3a4a' },
      { kind: 'playset', far: 150, at: -19 },
    ],
  },
];

/** The park by that name, or the one somebody plays in until they pick. */
export const parkCalled = (id) => PARKS.find((park) => park.id === id) ?? PARKS.find((park) => park.id === HOME_PARK);
