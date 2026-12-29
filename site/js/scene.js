// The picture: the field as the camera sees it, the players standing on it, the ball, the
// strike zone over the plate, and a small map of where a hit went. Everything is put where
// field.js says it is, so the sizes stay true against each other.

import { BASES, BOX, FENCE, MOUND, PLATE, ZONE, seen, standing } from './field.js';
import { FAIR } from './flight.js';

const TALL = 1000;
// A ball is drawn bigger than it is, or nobody would see it leave the hand.
const BALL_WIDE = 0.42;

const turned = (degrees) => (degrees * Math.PI) / 180;
/** A spot on the ground this far from a middle, this many degrees to the right of straight out. */
const around = (far, degrees, middle = { x: 0, z: 0 }, y = 0) => ({
  x: middle.x + far * Math.sin(turned(degrees)),
  y,
  z: middle.z + far * Math.cos(turned(degrees)),
});
const sweep = (from, to, by, each) => {
  const spots = [];
  for (let degrees = from; by > 0 ? degrees <= to : degrees >= to; degrees += by) spots.push(each(degrees));
  return spots;
};

/** The field's picture, as the inside of an SVG `wide` times as wide as it is tall. */
export function fieldArt(wide) {
  const across = wide * TALL;
  const at = (spot) => {
    const { x, y } = seen(spot, wide);
    return `${(x * across).toFixed(1)},${(y * TALL).toFixed(1)}`;
  };
  const shape = (spots, fill, more = '') => `<polygon points="${spots.map(at).join(' ')}" fill="${fill}" ${more}/>`;
  const line = (spots, more = '') => `<polyline points="${spots.map(at).join(' ')}" fill="none" stroke="#fff" ${more}/>`;
  const ring = (far, middle, y = 0) => sweep(0, 348, 12, (degrees) => around(far, degrees, middle, y));

  const fenceFoot = sweep(-64, 64, 4, (degrees) => around(FENCE.far, degrees));
  const fenceTop = sweep(64, -64, -4, (degrees) => around(FENCE.far, degrees, undefined, FENCE.tall));
  const trees = sweep(64, -64, -2, (degrees) => around(FENCE.far + 30, degrees, undefined, FENCE.tall + 5 + 4 * Math.abs(Math.sin(degrees * 0.31)) + 2 * Math.abs(Math.sin(degrees * 0.83))));
  const horizon = seen(around(FENCE.far, 0, undefined, FENCE.tall), wide).y * TALL;
  const mound = { x: 0, z: MOUND.z };
  const inset = 4.2;
  const corner = BASES / Math.SQRT2;
  const grass = [
    { x: 0, y: 0, z: inset },
    { x: corner - inset, y: 0, z: corner },
    { x: 0, y: 0, z: 2 * corner - inset },
    { x: -(corner - inset), y: 0, z: corner },
  ];
  const box = (side) => [
    { x: side * BOX.near, y: 0, z: BOX.back },
    { x: side * BOX.near, y: 0, z: BOX.front },
    { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.front },
    { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.back },
    { x: side * BOX.near, y: 0, z: BOX.back },
  ];
  const half = PLATE.wide / 2;
  const plate = [
    { x: 0, y: 0, z: 0 },
    { x: -half, y: 0, z: half },
    { x: -half, y: 0, z: PLATE.deep },
    { x: half, y: 0, z: PLATE.deep },
    { x: half, y: 0, z: half },
  ];
  const bag = [0, 90, 180, 270].map((degrees) => around(1, degrees, { x: 0, z: 2 * corner }));
  const sign = seen(around(FENCE.far, 0, undefined, FENCE.tall * 0.45), wide);
  const bands = [105, 135, 165].map((far) =>
    shape(
      [...sweep(-64, 64, 4, (degrees) => around(far, degrees)), ...sweep(64, -64, -4, (degrees) => around(far + 15, degrees))],
      '#7fd06a',
      'opacity="0.35"',
    ),
  );

  return `
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec1ff"/><stop offset="1" stop-color="#d4f0ff"/></linearGradient>
    </defs>
    <rect width="${across}" height="${horizon + 20}" fill="url(#sky)"/>
    <g fill="#fff" opacity="0.9">
      <ellipse cx="${across * 0.2}" cy="${TALL * 0.1}" rx="90" ry="26"/><ellipse cx="${across * 0.24}" cy="${TALL * 0.085}" rx="60" ry="24"/>
      <ellipse cx="${across * 0.72}" cy="${TALL * 0.16}" rx="110" ry="28"/><ellipse cx="${across * 0.68}" cy="${TALL * 0.14}" rx="64" ry="26"/>
    </g>
    ${shape([...trees, ...fenceFoot], '#2f8f4e')}
    <rect y="${horizon}" width="${across}" height="${TALL - horizon}" fill="#6cc45a"/>
    ${bands.join('')}
    ${shape([...fenceFoot, ...fenceTop], '#2a6f97')}
    ${line(fenceTop, 'stroke="#ffd166" stroke-width="5"').replace('stroke="#fff" ', '')}
    <text x="${(sign.x * across).toFixed(1)}" y="${(sign.y * TALL).toFixed(1)}" text-anchor="middle" font-size="24" font-weight="700" fill="#fff" opacity="0.85">${FENCE.far}</text>
    ${shape(ring(50, mound), '#d9a86c')}
    ${shape(grass, '#6cc45a')}
    ${shape(ring(11, { x: 0, z: 1 }), '#d9a86c')}
    ${shape(ring(MOUND.wide / 2, mound), '#e3b77e')}
    ${line([around(8.5, -45), around(FENCE.far, -45)], 'stroke-width="5" opacity="0.9"')}
    ${line([around(8.5, 45), around(FENCE.far, 45)], 'stroke-width="5" opacity="0.9"')}
    ${shape(bag, '#fff')}
    ${shape([{ x: -1, y: 0, z: MOUND.z - 0.25 }, { x: 1, y: 0, z: MOUND.z - 0.25 }, { x: 1, y: 0, z: MOUND.z + 0.25 }, { x: -1, y: 0, z: MOUND.z + 0.25 }], '#fff')}
    ${line(box(-1), 'stroke-width="6" stroke-linejoin="round" opacity="0.92"')}
    ${line(box(1), 'stroke-width="6" stroke-linejoin="round" opacity="0.92"')}
    ${shape(plate, '#fff', 'stroke="#1d2136" stroke-width="3" stroke-linejoin="round"')}
  `;
}

/** The strike zone's frame and its nine parts, the ones pitches come to marked. */
function zoneArt(wide, parts) {
  const across = wide * TALL;
  const corner = (column, row) => {
    const { x, y } = seen({ x: -ZONE.wide / 2 + (column * ZONE.wide) / 3, y: ZONE.high - (row * (ZONE.high - ZONE.low)) / 3, z: ZONE.z }, wide);
    return [x * across, y * TALL];
  };
  const cells = parts.map((on, part) => {
    const [left, top] = corner(part % 3, Math.floor(part / 3));
    const [right, bottom] = corner((part % 3) + 1, Math.floor(part / 3) + 1);
    return `<rect x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}" class="${on ? 'on' : 'off'}"/>`;
  });
  const [left, top] = corner(0, 0);
  const [right, bottom] = corner(3, 3);
  return `${cells.join('')}<rect x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}" class="frame"/>`;
}

// The map looks straight down: home at the bottom, the fence across the top.
const MAP = { wide: 200, tall: 150, home: { x: 100, y: 138 }, foot: 0.6 };
const onMap = ({ x, z }) => `${(MAP.home.x + x * MAP.foot).toFixed(1)},${(MAP.home.y - z * MAP.foot).toFixed(1)}`;

function mapArt() {
  const fence = sweep(-FAIR, FAIR, 5, (degrees) => around(FENCE.far, degrees));
  const corner = BASES / Math.SQRT2;
  const diamond = [{ x: 0, z: 0 }, { x: corner, z: corner }, { x: 0, z: 2 * corner }, { x: -corner, z: corner }];
  return `
    <polygon points="${[{ x: 0, z: 0 }, ...fence].map(onMap).join(' ')}" class="grass"/>
    <polygon points="${diamond.map(onMap).join(' ')}" class="dirt"/>
    <polyline class="trail" points=""/>
    <circle class="landed" r="5" hidden/>
  `;
}

export class Scene {
  constructor(stage) {
    this.stage = stage;
    this.field = stage.querySelector('.field');
    this.zone = stage.querySelector('.zone');
    this.ballDot = stage.querySelector('.ball');
    this.shade = stage.querySelector('.shade');
    this.mapped = stage.querySelector('.map');
    this.mapped.setAttribute('viewBox', `0 0 ${MAP.wide} ${MAP.tall}`);
    this.mapped.innerHTML = mapArt();
    this.placed = new Map();
    this.parts = Array(9).fill(true);
    this.wide = 16 / 9;
  }

  /** Draws everything again for the room the picture has now. */
  fit() {
    const { width, height } = this.stage.getBoundingClientRect();
    if (!width || !height) return;
    this.wide = width / height;
    this.height = height;
    const box = `0 0 ${(this.wide * TALL).toFixed(1)} ${TALL}`;
    this.field.setAttribute('viewBox', box);
    this.field.innerHTML = fieldArt(this.wide);
    this.zone.setAttribute('viewBox', box);
    this.zone.innerHTML = zoneArt(this.wide, this.parts);
    for (const [element, spot] of this.placed) this.stand(element, spot);
  }

  /** Marks the parts of the zone that pitches come to. */
  pitchTo(parts) {
    this.parts = parts;
    this.zone.innerHTML = zoneArt(this.wide, parts);
  }

  /** Stands a player's element on a spot of the field. */
  stand(element, spot) {
    this.placed.set(element, spot);
    const box = standing(spot, this.wide);
    element.style.left = `${box.left * 100}%`;
    element.style.top = `${box.top * 100}%`;
    element.style.width = `${box.wide * 100}%`;
    element.style.height = `${box.tall * 100}%`;
  }

  /** Where a place in the window is in the picture, as shares of its width and height. */
  shareOf(event) {
    const room = this.stage.getBoundingClientRect();
    return { x: (event.clientX - room.left) / room.width, y: (event.clientY - room.top) / room.height };
  }

  /** Draws the ball where it is, with its shadow on the ground under it, or takes it away. */
  ball(spot) {
    this.ballDot.hidden = !spot;
    this.shade.hidden = !spot;
    if (!spot) return;
    const put = (element, where, squash) => {
      const { x, y, size } = seen(where, this.wide);
      const across = Math.max(6, BALL_WIDE * size * this.height);
      element.style.width = `${across}px`;
      element.style.height = `${across * squash}px`;
      element.style.transform = `translate(${x * this.wide * this.height - across / 2}px, ${y * this.height - (across * squash) / 2}px)`;
    };
    put(this.ballDot, { ...spot, y: Math.max(0, spot.y) }, 1);
    put(this.shade, { ...spot, y: 0 }, 0.4);
  }

  /** Draws on the map how far a hit has got, and where it came down once it has. */
  track(flight, seconds) {
    const trail = this.mapped.querySelector('.trail');
    const landed = this.mapped.querySelector('.landed');
    this.mapped.classList.toggle('showing', Boolean(flight));
    if (!flight) {
      trail.setAttribute('points', '');
      landed.setAttribute('hidden', '');
      return;
    }
    const upTo = Math.min(seconds, flight.lasts);
    const spots = [];
    for (let at = 0; at <= upTo; at += 0.08) spots.push(flight.at(at));
    spots.push(flight.at(upTo));
    trail.setAttribute('points', spots.map(onMap).join(' '));
    landed.toggleAttribute('hidden', seconds < flight.lasts);
    const [x, y] = onMap(flight.rests).split(',');
    landed.setAttribute('cx', x);
    landed.setAttribute('cy', y);
  }
}
