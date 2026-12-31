// The places to play. Each is a size of its own: how far apart the bases are, where the
// pitcher stands, where the fence runs and how tall it is, and how lively the ball is
// there, so that a small yard isn't all home runs. `look` is what it is made of, for the
// picture, and `things` are what stands around it, which scenery.js knows how to draw.
// `backstop` is what stands behind home, which a pitcher looks in at: how `far` back it is,
// how `wide`, how `tall` the solid part of it is, and how tall the `wire` over that.
// `icon` is a small picture of it to choose it by, drawn in a square 24 across.
//
// A fence is said as a run of spots, by how many degrees each is to the right of straight
// out over second base: how `far` it is there, and from there round to the next spot how
// `tall` it is and what it is painted. It runs straight from one spot to the next when it is
// `straight`, as a wall does, and round otherwise.

const BLUE = { fill: '#2a6f97', top: '#ffd166' };
const RAILS = { fill: '#8a5a34', top: '#6e4526' };
const HEDGE = { fill: '#2f7d46', top: '#49a862' };
const PICKETS = { fill: '#f4f1e8', top: '#ffffff' };

export const PARKS = [
  {
    id: 'travis-field',
    name: 'Travis field',
    icon: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" fill="#6cc45a" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M12 8 16 12 12 16 8 12Z" fill="#d9a86c"/><circle cx="12" cy="12" r="1.6" fill="#fff" stroke="#1d2136"/>',
    bases: 60,
    mound: { z: 46, tall: 0.5, wide: 9 },
    lively: 1,
    fence: [
      { at: -100, far: 200, tall: 4, ...BLUE },
      { at: 100, far: 200 },
    ],
    look: {
      grass: '#6cc45a',
      mown: '#7fd06a',
      dirt: '#d9a86c',
      infield: 'skinned',
      beyond: { ridge: '#2f8f4e', far: ['#cfe9cf', '#9fd68a', '#7fca6c'] },
      sign: true,
    },
    backstop: { far: 30, wide: 56, tall: 4, wire: 16, fill: '#1f5d3a', top: '#ffd166' },
    things: [
      { kind: 'scoreboard', far: 236, at: -21 },
      { kind: 'lights', far: 232, at: -58 },
      { kind: 'lights', far: 232, at: 58 },
      { kind: 'pole', far: 200, at: -45 },
      { kind: 'pole', far: 200, at: 45 },
    ],
  },
  {
    id: 'the-barn',
    name: 'The barn',
    icon: '<path d="M3.5 21.5V11l2.8-5L12 3.5 17.7 6l2.8 5v10.5Z" fill="#b5382a" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 21V14h7v7M8.5 14l7 7M15.5 14l-7 7" fill="none" stroke="#f4ede1" stroke-width="1.6"/>',
    bases: 52,
    mound: { z: 40, tall: 0.3, wide: 8 },
    lively: 0.92,
    fence: [
      { at: -100, far: 158, tall: 3.5, ...RAILS },
      { at: -45, far: 162 },
      { at: -4, far: 176 },
      { at: 12, far: 162, tall: 20, fill: '#b5382a', top: '#f4ede1', straight: true, wall: 'barn' },
      { at: 38, far: 146, tall: 3.5, ...RAILS },
      { at: 100, far: 146 },
    ],
    look: {
      grass: '#79c65a',
      dirt: '#c99a63',
      infield: 'paths',
      beyond: { ridge: '#6fb457', ground: '#8fcf6c', far: ['#e4efc8', '#c5dd95', '#a3cf78'] },
    },
    backstop: { far: 28, wide: 48, tall: 5.5, ...RAILS, boards: 4 },
    things: [
      { kind: 'silo', far: 186, at: 45 },
      { kind: 'tree', far: 205, at: -62, tall: 34 },
      { kind: 'tree', far: 214, at: -30, tall: 40 },
      { kind: 'tree', far: 222, at: -12, tall: 30 },
      { kind: 'bale', far: 174, at: -52 },
      { kind: 'bale', far: 178, at: -40 },
      { kind: 'bale', far: 190, at: 2 },
    ],
  },
  {
    id: 'omas-front-yard',
    name: 'Oma’s front yard',
    icon: '<path d="M5 11.5V21h14v-9.5" fill="#f6ead2" stroke="#1d2136" stroke-width="2" stroke-linejoin="round"/><path d="M2.5 12.5 12 4l9.5 8.5" fill="none" stroke="#8a4b32" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.2 21v-5.5h3.6V21" fill="#b5382a" stroke="#1d2136" stroke-width="1.4"/>',
    bases: 45,
    mound: { z: 34, tall: 0, wide: 5 },
    lively: 0.82,
    fence: [
      { at: -100, far: 118, tall: 3.5, ...HEDGE },
      { at: -46, far: 122 },
      { at: -42, far: 124, tall: 17, fill: '#f6ead2', top: '#8a4b32', straight: true, wall: 'house' },
      { at: -12, far: 132, tall: 3, ...PICKETS },
      { at: 100, far: 126 },
    ],
    look: {
      grass: '#70c65c',
      dirt: '#cfa06a',
      infield: 'patches',
      beyond: { ridge: '#3d9a56', ground: '#86cc72', far: ['#d9ecd0', '#a9d893', '#86cc72'], road: { from: -8, to: 100, near: 146, far: 172 } },
    },
    backstop: { far: 26, wide: 44, tall: 6, ...HEDGE },
    things: [
      { kind: 'tree', far: 150, at: 6, tall: 46 },
      { kind: 'tree', far: 196, at: 34, tall: 38 },
      { kind: 'tree', far: 200, at: 70, tall: 34 },
      { kind: 'mailbox', far: 138, at: 24 },
    ],
  },
];

/** The park by that name, or the first one. */
export const parkCalled = (id) => PARKS.find((park) => park.id === id) ?? PARKS[0];
