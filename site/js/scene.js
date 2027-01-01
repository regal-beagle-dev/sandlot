// The picture: the field as a camera sees it, the players standing on it, the ball, the
// strike zone over the plate, and a small map of the bases. Everything is put where field.js
// says it is, so the sizes stay true against each other, and all of it is drawn again
// whenever the camera moves.

import { BEHIND_THE_PLATE, FAIR, FIGURE, PLAYER_TALL, USUAL, ZONE, around, horizonFor, ofFigure, thisFarOut, viewFrom } from './field.js';
import { drawn } from './scenery.js';

const SVG = 'http://www.w3.org/2000/svg';
const TALL = 1000;
// A ball is drawn bigger than it is, or nobody would see it leave the hand.
const BALL_WIDE = 0.42;
// Nothing nearer the camera than this is drawn.
const NEAR = 1.5;
// How big the ring a pitcher aims with is, and the catcher's mitt, in feet across.
const RING_WIDE = 0.3;
const MITT_WIDE = 0.8;
// A catcher's mitt from behind, drawn in a square 100 across with its pocket in the middle.
const MITT = `<path d="M-6 44 Q-40 40 -44 6 Q-48 -28 -22 -42 Q0 -52 22 -42 Q46 -28 42 2 L50 -8 Q58 -6 54 6 L40 30 Q30 44 6 44 Z" class="leather"/>
  <path d="M-24 -40 Q-22 -14 -26 4 M0 -48 Q2 -20 0 2 M22 -42 Q22 -16 24 0" class="seam"/>
  <path d="M-16 44 L-12 30 L12 30 L16 44" class="strap"/>`;

const turned = (degrees) => (degrees * Math.PI) / 180;
const square = (middle, half) => [0, 90, 180, 270].map((degrees) => ({ x: middle.x + around(half, degrees).x, z: middle.z + around(half, degrees).z }));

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

/** Whether a place in a picture is inside a shape in it, which is said as its corners in order. */
export function within(place, corners) {
  let inside = false;
  corners.forEach((here, nth) => {
    const there = corners[(nth + 1) % corners.length];
    const crosses = here.y > place.y !== there.y > place.y && place.x < here.x + ((there.x - here.x) * (place.y - here.y)) / (there.y - here.y);
    if (crosses) inside = !inside;
  });
  return inside;
}

const made = (tag, attributes = {}) => {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) if (value !== undefined) element.setAttribute(name, value);
  return element;
};

// The map looks straight down: home at the bottom, the fence across the top, and as much
// of a field as there is fitted into it.
const MAP = { wide: 200, tall: 150, home: { x: 100, y: 138 }, reach: 120 };

export class Scene {
  constructor(stage) {
    this.stage = stage;
    this.field = stage.querySelector('.field');
    this.zone = stage.querySelector('.zone');
    this.ballDot = stage.querySelector('.ball');
    this.shade = stage.querySelector('.shade');
    this.mapped = stage.querySelector('.map');
    this.mapped.setAttribute('viewBox', `0 0 ${MAP.wide} ${MAP.tall}`);
    this.placed = new Map();
    this.parts = Array(9).fill(true);
    this.wide = 16 / 9;
    this.height = 0;
    this.camera = BEHIND_THE_PLATE;
    this.view = viewFrom(this.camera, this.wide);
    this.lay(USUAL);
  }

  /**
   * Lays out a field to be drawn. Its pieces are made once, and after that only where
   * they are in the picture changes.
   */
  lay(field) {
    this.laid = field;
    const { look } = field.park;
    const [high, middle, low] = look.beyond.far;
    // The sky, and the country beyond the field, which fades into the distance.
    this.field.innerHTML = `<defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec1ff"/><stop offset="1" stop-color="#d4f0ff"/></linearGradient>
      <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${high}"/><stop offset="0.5" stop-color="${middle}"/><stop offset="1" stop-color="${low}"/></linearGradient>
    </defs>`;
    this.sky = made('rect', { fill: 'url(#sky)' });
    this.clouds = CLOUDS.map(() => [made('ellipse', { fill: '#fff', opacity: 0.9 }), made('ellipse', { fill: '#fff', opacity: 0.9 })]);
    this.ground = made('rect', { fill: 'url(#far)' });
    this.field.append(this.sky, ...this.clouds.flat(), this.ground);
    this.pieces = drawn(field).map((piece) => {
      // Words are written at a spot, and are as big as they are tall there.
      if (piece.says !== undefined) {
        const words = made('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-weight': 800, fill: piece.fill });
        words.textContent = piece.says;
        this.field.append(words);
        return { element: words, at: piece.at, tall: piece.tall, name: piece.name };
      }
      const element = made(piece.area ? 'polygon' : 'polyline', {
        fill: piece.area ? piece.fill : 'none',
        stroke: piece.stroke,
        'stroke-width': piece.width,
        'stroke-linejoin': 'round',
        opacity: piece.opacity,
      });
      this.field.append(element);
      return { element, spots: piece.area ?? piece.line, shut: Boolean(piece.area), name: piece.name, lit: piece.lit, dark: piece.dark, hides: piece.hides };
    });
    // A ball field says how far it is to the fence.
    const straight = field.fenceAt(0);
    this.sign = made('text', { 'text-anchor': 'middle', 'font-weight': 700, fill: '#fff', opacity: 0.85 });
    this.sign.textContent = look.sign ? String(Math.round(straight.far)) : '';
    this.signAt = { ...around(straight.far, 0, straight.tall * 0.3), tall: straight.tall * 0.55 };
    this.field.append(this.sign);
    this.mapped.innerHTML = this.mapArt();
    this.board(this.boarded);
    this.draw();
  }

  /**
   * Whether something at a spot is out of sight under a roof, as the camera has it: lower
   * than the roof is, and behind it in the picture. The ball is drawn over everything, so
   * the game asks before it draws one.
   */
  covered(spot) {
    const here = this.view.seen(spot);
    return this.pieces.some(
      (piece) => piece.hides && (spot.y ?? 0) < Math.min(...piece.spots.map((each) => each.y)) && within(here, piece.spots.map((each) => this.view.seen(each))),
    );
  }

  /**
   * Puts what a scoreboard says on it, where the field has one: `words` by the name of
   * each place there is for some, and `lamps` by name, each of them lit or not. A field
   * laid out later says the same.
   */
  board({ words = {}, lamps = {} } = {}) {
    this.boarded = { words, lamps };
    for (const piece of this.pieces ?? []) {
      if (!piece.name) continue;
      if (piece.at) piece.element.textContent = words[piece.name] ?? '';
      else piece.element.setAttribute('fill', lamps[piece.name] ? piece.lit : piece.dark);
    }
  }

  // The map's scale: how many of its units a foot is, so that the deepest fence fits.
  get foot() {
    return MAP.reach / this.laid.furthest;
  }

  onMap({ x, z }) {
    return `${(MAP.home.x + x * this.foot).toFixed(1)},${(MAP.home.y - z * this.foot).toFixed(1)}`;
  }

  mapArt() {
    const { laid } = this;
    const onMap = (spot) => this.onMap(spot);
    const fence = [];
    for (let degrees = -FAIR; degrees <= FAIR; degrees += 5) fence.push(around(laid.fenceAt(degrees).far, degrees));
    const bases = [1, 2, 3].map((base) => `<polygon class="bag" points="${square(laid.around[base], 6 / (this.foot / 0.6)).map(onMap).join(' ')}"/>`);
    return `
      <polygon points="${[{ x: 0, z: 0 }, ...fence].map(onMap).join(' ')}" class="grass"/>
      <polygon points="${laid.around.slice(0, 4).map(onMap).join(' ')}" class="dirt"/>
      ${bases.join('')}
      <g class="gloves"></g>
      <polyline class="trail" points=""/>
      <circle class="landed" r="4" hidden/>
      <g class="runners"></g>
    `;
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
    for (const { element, spots, shut, at: spot, tall } of this.pieces) {
      if (!spot) {
        element.setAttribute('points', inFront(spots, view.deep, shut).map(at).join(' '));
        continue;
      }
      // Words are only written where the camera can see them.
      const seen = view.seen(spot);
      element.setAttribute('visibility', view.deep(spot) > NEAR ? 'visible' : 'hidden');
      element.setAttribute('x', (seen.x * across).toFixed(1));
      element.setAttribute('y', (seen.y * TALL).toFixed(1));
      element.setAttribute('font-size', Math.max(0, tall * seen.size * TALL).toFixed(1));
    }
    const sign = view.seen(this.signAt);
    this.sign.setAttribute('x', (sign.x * across).toFixed(1));
    this.sign.setAttribute('y', (sign.y * TALL).toFixed(1));
    this.sign.setAttribute('font-size', (this.signAt.tall * sign.size * TALL).toFixed(1));
    // The zone is only looked at from behind the plate.
    if (this.camera === BEHIND_THE_PLATE) this.drawZone();
    for (const [element, spot] of this.placed) this.stand(element, spot);
  }

  // The strike zone's frame and its nine parts, the ones pitches come to marked. When a
  // player pitches, the catcher's mitt is where the pitch is wanted, or where it is going,
  // with a ring on the spot they aimed at.
  drawZone() {
    const across = this.wide * TALL;
    const corner = (column, row) => {
      const { x, y } = this.view.seen({ x: -ZONE.wide / 2 + (column * ZONE.wide) / 3, y: ZONE.high - (row * (ZONE.high - ZONE.low)) / 3, z: ZONE.z });
      return [x * across, y * TALL];
    };
    const rect = ([left, top], [right, bottom], name) =>
      `<rect x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}" class="${name}"/>`;
    const cells = this.parts.map((on, part) => rect(corner(part % 3, Math.floor(part / 3)), corner((part % 3) + 1, Math.floor(part / 3) + 1), on ? 'on' : 'off'));
    const at = (spot) => {
      const { x, y, size } = this.view.seen(spot);
      return { x: (x * across).toFixed(1), y: (y * TALL).toFixed(1), foot: size * TALL };
    };
    let aiming = '';
    if (this.aimed) {
      const mitt = at(this.mitt ?? this.aimed);
      const ring = at(this.aimed);
      aiming =
        `<g class="mitt" transform="translate(${mitt.x} ${mitt.y}) scale(${((MITT_WIDE * mitt.foot) / 100).toFixed(3)})">${MITT}</g>` +
        `<circle cx="${ring.x}" cy="${ring.y}" r="${((RING_WIDE / 2) * ring.foot).toFixed(1)}" class="target"/>`;
    }
    this.zone.innerHTML = cells.join('') + rect(corner(0, 0), corner(3, 3), 'frame') + aiming;
  }

  /** Marks the parts of the zone that pitches come to. */
  pitchTo(parts) {
    this.parts = parts;
    this.drawZone();
  }

  /**
   * Marks where a pitcher is aiming, with the catcher's mitt there, or wherever else the
   * `mitt` has gone to take the pitch. With no spot, both are taken away.
   */
  aim(spot, mitt) {
    this.aimed = spot;
    this.mitt = mitt;
    this.drawZone();
  }

  /** The spot on the strike zone's plane behind a place in the picture. */
  onTheZone(place) {
    return thisFarOut(place, ZONE.z, this.wide, this.camera);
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

  /** Stops keeping an element that has left the page where it was. */
  forget(element) {
    this.placed.delete(element);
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

  /**
   * Draws the ball where it is, with its shadow on the ground under it, or takes it away.
   * A ball with nothing under it to fall on, past a fence, has no `shadow`.
   */
  ball(spot, shadow = true) {
    const shown = Boolean(spot) && this.view.deep(spot) > NEAR;
    this.ballDot.hidden = !shown;
    this.shade.hidden = !shown || !shadow;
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
    trail.setAttribute('points', spots.map((spot) => this.onMap(spot)).join(' '));
    landed.removeAttribute('hidden');
    const [x, y] = this.onMap(flight.at(upTo)).split(',');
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
        const [x, y] = this.onMap(spot).split(',');
        return `<circle cx="${x}" cy="${y}" r="${big}"/>`;
      })
      .join('');
  }
}
