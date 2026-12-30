// The picture: the field as a camera sees it, the players standing on it, the ball, the
// strike zone over the plate, and a small map of the bases. Everything is put where field.js
// says it is, so the sizes stay true against each other, and all of it is drawn again
// whenever the camera moves.

import { BASES, BEHIND_THE_PLATE, BOX, FENCE, FIGURE, MOUND, PLATE, PLAYER_TALL, ZONE, horizonFor, ofFigure, viewFrom } from './field.js';
import { FAIR } from './flight.js';
import { AROUND } from './running.js';

const SVG = 'http://www.w3.org/2000/svg';
const TALL = 1000;
// A ball is drawn bigger than it is, or nobody would see it leave the hand.
const BALL_WIDE = 0.42;
// Nothing nearer the camera than this is drawn.
const NEAR = 1.5;

const turned = (degrees) => (degrees * Math.PI) / 180;
/** A spot this far from a middle, this many degrees to the right of straight out. */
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
const ring = (far, middle) => sweep(0, 348, 12, (degrees) => around(far, degrees, middle));
const square = (middle, half) => [0, 90, 180, 270].map((degrees) => around(half, degrees, middle));

const CORNER = BASES / Math.SQRT2;
const MOUND_AT = { x: 0, z: MOUND.z };
const SIDES = 100;
const fenceFoot = sweep(-SIDES, SIDES, 4, (degrees) => around(FENCE.far, degrees));
const fenceTop = sweep(SIDES, -SIDES, -4, (degrees) => around(FENCE.far, degrees, undefined, FENCE.tall));
const treeTops = sweep(SIDES, -SIDES, -2, (degrees) =>
  around(FENCE.far + 30, degrees, undefined, FENCE.tall + 5 + 4 * Math.abs(Math.sin(degrees * 0.31)) + 2 * Math.abs(Math.sin(degrees * 0.83))),
);
const box = (side) => [
  { x: side * BOX.near, y: 0, z: BOX.back },
  { x: side * BOX.near, y: 0, z: BOX.front },
  { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.front },
  { x: side * (BOX.near + BOX.wide), y: 0, z: BOX.back },
];
const HALF = PLATE.wide / 2;
const INSET = 4.2;

// The field, from the back of the picture to the front. An area is filled, and a line is
// only a line.
const FIELD = [
  { area: [...treeTops, ...fenceFoot], fill: '#2f8f4e' },
  { area: sweep(0, 356, 4, (degrees) => around(FENCE.far, degrees)), fill: '#6cc45a' },
  ...[105, 135, 165].map((far) => ({
    area: [...sweep(-FAIR, FAIR, 5, (degrees) => around(far, degrees)), ...sweep(FAIR, -FAIR, -5, (degrees) => around(far + 15, degrees))],
    fill: '#7fd06a',
    opacity: 0.35,
  })),
  { area: [...fenceFoot, ...fenceTop], fill: '#2a6f97' },
  { line: fenceTop, stroke: '#ffd166', width: 5 },
  { area: ring(50, MOUND_AT), fill: '#d9a86c' },
  { area: [{ x: 0, y: 0, z: INSET }, { x: CORNER - INSET, y: 0, z: CORNER }, { x: 0, y: 0, z: 2 * CORNER - INSET }, { x: -(CORNER - INSET), y: 0, z: CORNER }], fill: '#6cc45a' },
  { area: ring(11, { x: 0, z: 1 }), fill: '#d9a86c' },
  { area: ring(MOUND.wide / 2, MOUND_AT), fill: '#e3b77e' },
  { line: [around(8.5, -45), around(FENCE.far, -45)], stroke: '#fff', width: 5, opacity: 0.9 },
  { line: [around(8.5, 45), around(FENCE.far, 45)], stroke: '#fff', width: 5, opacity: 0.9 },
  ...[1, 2, 3].map((base) => ({ area: square(AROUND[base], 1), fill: '#fff' })),
  { area: [{ x: -1, y: 0, z: MOUND.z - 0.25 }, { x: 1, y: 0, z: MOUND.z - 0.25 }, { x: 1, y: 0, z: MOUND.z + 0.25 }, { x: -1, y: 0, z: MOUND.z + 0.25 }], fill: '#fff' },
  { line: [...box(-1), box(-1)[0]], stroke: '#fff', width: 6, opacity: 0.92 },
  { line: [...box(1), box(1)[0]], stroke: '#fff', width: 6, opacity: 0.92 },
  {
    area: [{ x: 0, y: 0, z: 0 }, { x: -HALF, y: 0, z: HALF }, { x: -HALF, y: 0, z: PLATE.deep }, { x: HALF, y: 0, z: PLATE.deep }, { x: HALF, y: 0, z: HALF }],
    fill: '#fff',
    stroke: '#1d2136',
    width: 3,
  },
];

// Clouds, by how far round from straight out they are and how far up the sky, in degrees.
const CLOUDS = [[-17, 3.9, 1], [-13, 4.3, 0.7], [9, 2.6, 1.2], [5, 3.1, 0.7], [38, 3.4, 1], [-44, 3, 1.1]];

/**
 * A run of spots with the part behind the camera cut off, so nothing is drawn inside out.
 * `deep` says how far in front of the camera a spot is, and `shut` joins the last spot back
 * to the first.
 */
export function inFront(spots, deep, shut) {
  const kept = [];
  const last = shut ? spots.length : spots.length - 1;
  for (let each = 0; each < last; each += 1) {
    const here = spots[each];
    const next = spots[(each + 1) % spots.length];
    const [near, far] = [deep(here), deep(next)];
    if (near >= NEAR) kept.push(here);
    if (near >= NEAR !== far >= NEAR) {
      const share = (NEAR - near) / (far - near);
      kept.push({ x: here.x + (next.x - here.x) * share, y: here.y + (next.y - here.y) * share, z: here.z + (next.z - here.z) * share });
    }
  }
  if (!shut && spots.length > 0 && deep(spots[spots.length - 1]) >= NEAR) kept.push(spots[spots.length - 1]);
  return kept;
}

const made = (tag, attributes = {}) => {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined) element.setAttribute(name, value);
  return element;
};

// The map looks straight down: home at the bottom, the fence across the top.
const MAP = { wide: 200, tall: 150, home: { x: 100, y: 138 }, foot: 0.6 };
const onMap = ({ x, z }) => `${(MAP.home.x + x * MAP.foot).toFixed(1)},${(MAP.home.y - z * MAP.foot).toFixed(1)}`;

function mapArt() {
  const fence = sweep(-FAIR, FAIR, 5, (degrees) => around(FENCE.far, degrees));
  const bases = [1, 2, 3].map((base) => `<polygon class="bag" points="${square(AROUND[base], 6).map(onMap).join(' ')}"/>`);
  return `
    <polygon points="${[{ x: 0, z: 0 }, ...fence].map(onMap).join(' ')}" class="grass"/>
    <polygon points="${AROUND.slice(0, 4).map(onMap).join(' ')}" class="dirt"/>
    ${bases.join('')}
    <g class="gloves"></g>
    <polyline class="trail" points=""/>
    <circle class="landed" r="4" hidden/>
    <g class="runners"></g>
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
    this.height = 0;
    this.camera = BEHIND_THE_PLATE;
    this.view = viewFrom(this.camera, this.wide);
    this.build();
  }

  // The field's pieces are made once. Only where they are changes.
  build() {
    // The sky, and the meadows beyond the trees, which fade into the distance.
    this.field.innerHTML = `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec1ff"/><stop offset="1" stop-color="#d4f0ff"/></linearGradient>
      <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe9cf"/><stop offset="0.5" stop-color="#9fd68a"/><stop offset="1" stop-color="#7fca6c"/></linearGradient>
    </defs>`;
    this.sky = made('rect', { fill: 'url(#sky)' });
    this.clouds = CLOUDS.map(() => [made('ellipse', { fill: '#fff', opacity: 0.9 }), made('ellipse', { fill: '#fff', opacity: 0.9 })]);
    this.ground = made('rect', { fill: 'url(#far)' });
    this.field.append(this.sky, ...this.clouds.flat(), this.ground);
    this.pieces = FIELD.map((piece) => {
      const element = made(piece.area ? 'polygon' : 'polyline', {
        fill: piece.area ? piece.fill : 'none',
        stroke: piece.stroke,
        'stroke-width': piece.width,
        'stroke-linejoin': 'round',
        opacity: piece.opacity,
      });
      this.field.append(element);
      return { element, spots: piece.area ?? piece.line, shut: Boolean(piece.area) };
    });
    this.sign = made('text', { 'text-anchor': 'middle', 'font-weight': 700, fill: '#fff', opacity: 0.85 });
    this.sign.textContent = String(FENCE.far);
    this.field.append(this.sign);
  }

  /** Draws everything again for the room the picture has now. */
  fit() {
    const { width, height } = this.stage.getBoundingClientRect();
    if (!width || !height) return;
    this.wide = width / height;
    this.height = height;
    const frame = `0 0 ${(this.wide * TALL).toFixed(1)} ${TALL}`;
    this.field.setAttribute('viewBox', frame);
    this.zone.setAttribute('viewBox', frame);
    this.draw();
  }

  /** Looks through another camera, and draws what it sees. */
  look(camera) {
    if (camera === this.camera) return;
    this.camera = camera;
    this.draw();
  }

  draw() {
    const across = this.wide * TALL;
    const view = viewFrom(this.camera, this.wide);
    this.view = view;
    const at = (spot) => {
      const { x, y } = view.seen(spot);
      return `${(x * across).toFixed(1)},${(y * TALL).toFixed(1)}`;
    };
    const horizon = Math.max(0, Math.min(TALL, horizonFor(this.camera) * TALL));
    this.sky.setAttribute('width', across);
    this.sky.setAttribute('height', horizon + 2);
    this.ground.setAttribute('y', horizon);
    this.ground.setAttribute('width', across);
    this.ground.setAttribute('height', TALL - horizon);
    // Clouds are a long way off: they slide across as the camera turns, and nothing else.
    const { at: from, aim, focal } = this.camera;
    const facing = Math.atan2(aim.x - from.x, aim.z - from.z);
    CLOUDS.forEach(([round, up, big], which) => {
      const off = Math.tan(Math.max(-1.4, Math.min(1.4, turned(round) - facing)));
      const x = (0.5 + (off * focal) / this.wide) * across;
      const y = horizonFor(this.camera) * TALL - Math.tan(turned(up)) * focal * TALL;
      const [one, two] = this.clouds[which];
      const wide = 36 * big * focal;
      for (const [puff, dx, dy, scale] of [[one, 0, 0, 1], [two, wide * 0.55, -wide * 0.16, 0.66]]) {
        puff.setAttribute('cx', (x + dx).toFixed(1));
        puff.setAttribute('cy', (y + dy).toFixed(1));
        puff.setAttribute('rx', (wide * scale).toFixed(1));
        puff.setAttribute('ry', (wide * scale * 0.3).toFixed(1));
      }
    });
    for (const { element, spots, shut } of this.pieces) {
      element.setAttribute('points', inFront(spots, view.deep, shut).map(at).join(' '));
    }
    const sign = view.seen(around(FENCE.far, 0, undefined, FENCE.tall * 0.3));
    this.sign.setAttribute('x', (sign.x * across).toFixed(1));
    this.sign.setAttribute('y', (sign.y * TALL).toFixed(1));
    this.sign.setAttribute('font-size', (FENCE.tall * 0.55 * sign.size * TALL).toFixed(1));
    // The zone is only looked at from behind the plate.
    if (this.camera === BEHIND_THE_PLATE) this.drawZone();
    for (const [element, spot] of this.placed) this.stand(element, spot);
  }

  // The strike zone's frame and its nine parts, the ones pitches come to marked.
  drawZone() {
    const across = this.wide * TALL;
    const corner = (column, row) => {
      const { x, y } = this.view.seen({ x: -ZONE.wide / 2 + (column * ZONE.wide) / 3, y: ZONE.high - (row * (ZONE.high - ZONE.low)) / 3, z: ZONE.z });
      return [x * across, y * TALL];
    };
    const rect = ([left, top], [right, bottom], name) =>
      `<rect x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}" class="${name}"/>`;
    const cells = this.parts.map((on, part) => rect(corner(part % 3, Math.floor(part / 3)), corner((part % 3) + 1, Math.floor(part / 3) + 1), on ? 'on' : 'off'));
    this.zone.innerHTML = cells.join('') + rect(corner(0, 0), corner(3, 3), 'frame');
  }

  /** Marks the parts of the zone that pitches come to. */
  pitchTo(parts) {
    this.parts = parts;
    this.drawZone();
  }

  /** Stands a player's element on a spot of the field. One too near the camera isn't shown. */
  stand(element, spot) {
    this.placed.set(element, spot);
    const feet = this.view.seen(spot);
    const shown = this.view.deep(spot) > NEAR * 2;
    element.style.visibility = shown ? '' : 'hidden';
    if (!shown) return;
    const tall = ((FIGURE.tall * PLAYER_TALL) / FIGURE.stands) * feet.size;
    const wide = (tall * FIGURE.wide) / FIGURE.tall / this.wide;
    element.style.left = `${(feet.x - (FIGURE.ground.x / FIGURE.wide) * wide) * 100}%`;
    element.style.top = `${(feet.y - (FIGURE.ground.y / FIGURE.tall) * tall) * 100}%`;
    element.style.width = `${wide * 100}%`;
    element.style.height = `${tall * 100}%`;
    // Whoever is nearer the camera is drawn over whoever is further away.
    element.style.zIndex = String(Math.round(5000 - this.view.deep(spot) * 10));
  }

  /** Where a spot of the field is in the picture, as shares of its width and height. */
  seen(spot) {
    return this.view.seen(spot);
  }

  /** Where on the field a point of a figure standing on a spot is, as the camera has it. */
  ofFigure(spot, point) {
    return ofFigure(spot, point, this.view.across);
  }

  /** Where a place in the window is in the picture, as shares of its width and height. */
  shareOf(event) {
    const room = this.stage.getBoundingClientRect();
    return { x: (event.clientX - room.left) / room.width, y: (event.clientY - room.top) / room.height };
  }

  /** Draws the ball where it is, with its shadow on the ground under it, or takes it away. */
  ball(spot) {
    const shown = Boolean(spot) && this.view.deep(spot) > NEAR;
    this.ballDot.hidden = !shown;
    this.shade.hidden = !shown;
    if (!shown) return;
    const put = (element, where, squash) => {
      const { x, y, size } = this.view.seen(where);
      const across = Math.max(9, BALL_WIDE * size * this.height);
      element.style.width = `${across}px`;
      element.style.height = `${across * squash}px`;
      element.style.transform = `translate(${x * this.wide * this.height - across / 2}px, ${y * this.height - (across * squash) / 2}px)`;
    };
    put(this.ballDot, { ...spot, y: Math.max(0, spot.y) }, 1);
    put(this.shade, { ...spot, y: 0 }, 0.4);
  }

  /** Draws on the map how far a hit has got, or clears it. */
  track(flight, seconds) {
    const trail = this.mapped.querySelector('.trail');
    const landed = this.mapped.querySelector('.landed');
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
    landed.removeAttribute('hidden');
    const [x, y] = onMap(flight.at(upTo)).split(',');
    landed.setAttribute('cx', x);
    landed.setAttribute('cy', y);
  }

  /** Shows on the map where the runners are: on their bases, or on the way round. */
  runners(spots) {
    this.dots('.runners', spots, 6);
  }

  /** Shows on the map where the fielders are. */
  gloves(spots) {
    this.dots('.gloves', spots, 3.5);
  }

  dots(group, spots, big) {
    this.mapped.querySelector(group).innerHTML = spots
      .map((spot) => {
        const [x, y] = onMap(spot).split(',');
        return `<circle cx="${x}" cy="${y}" r="${big}"/>`;
      })
      .join('');
  }
}
