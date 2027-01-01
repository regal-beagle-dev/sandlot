// The lineup card. A side's nine are on a card in the order they bat, and on a field at
// the places they play. Somebody is dragged to where they bat or where they play: on to a
// row of the card, and everybody between moves up or down one, or on to a place in the
// field, and whoever was there goes to where they came from. A tap picks somebody out
// instead, and then a tap on a row or a place does the same. A coach says what they would
// change, and will write the whole card if asked. What a lineup is, and what a coach
// thinks of one, are in lineup.js. This is what is on the page.

import { AT, PLACES, SHORT, asCoached, batting, coachSays, coached, moved, placeOf, slotted } from './lineup.js';
import { bars, columns, face, glide, icon, places } from './people.js';
import { fits } from './positions.js';
import { SKILLS } from './stats.js';

// The field as it is drawn on the card, in a picture 200 across and 170 down: home at the
// bottom, the bases a good way apart so that there is room to stand somebody at each.
const FIELD = `<svg viewBox="0 0 200 170" aria-hidden="true" preserveAspectRatio="none">
  <path d="M100 138 L-6 32 Q100 -34 206 32 Z" class="grass"/>
  <path d="M100 138 L42 80 Q100 -10 158 80 Z" class="dirt"/>
  <path d="M100 124 L68 92 L100 60 L132 92 Z" class="infield"/>
  <circle cx="100" cy="95" r="7" class="dirt"/>
  <circle cx="100" cy="138" r="9" class="dirt"/>
  <path d="M100 138 L-6 32 M100 138 L206 32" class="chalk"/>
  <path d="M142.5 88.5 h7 v7 h-7 Z M96.5 42.5 h7 v7 h-7 Z M50.5 88.5 h7 v7 h-7 Z M95.5 133 h9 v4.5 l-4.5 3.5 l-4.5 -3.5 Z M96.5 93.5 h7 v3 h-7 Z" class="bag"/>
</svg>`;
// How far a finger or a mouse goes before it is dragging somebody, and not tapping, in pixels.
const DRAGS_AFTER = 8;

const made = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text !== undefined) element.textContent = text;
  return element;
};

export class Dugout {
  /** `root` is the screen's own part of the page. `figureOf` draws somebody, and `sounds` plays the game's sounds. */
  constructor(root, { figureOf, sounds }) {
    this.root = root;
    this.figureOf = figureOf;
    this.sounds = sounds;
    this.figures = [];
    const find = (selector) => root.querySelector(selector);
    this.find = find;
    find('.as-coached').addEventListener('click', () => this.change(coached(this.side), 'tap'));
    find('.do-it').addEventListener('click', () => {
      const tip = coachSays(this.lineup, this.side);
      if (tip.who) this.change(moved(this.lineup, tip.who, tip.place), 'safe');
    });
    find('.start-game').addEventListener('click', () => this.asked?.play(this.lineup));
    find('.new-sides').addEventListener('click', () => this.asked?.again());
    find('.dugout-back').addEventListener('click', () => this.asked?.back());
    // What the five small columns on each row are, in the order they stand.
    find('.legend').innerHTML = SKILLS.map((skill) => icon(skill.key)).join('');
    root.addEventListener('pointermove', (event) => this.drag(event));
    root.addEventListener('pointerup', (event) => this.drop(event));
    root.addEventListener('pointercancel', () => this.letGo());
  }

  /**
   * Opens the card for a `side` of nine with the `lineup` it has. `dress` answers what
   * somebody wears. `changed` is told each lineup as it is written, `play` the one to play
   * with, `again` that the player wants to pick new sides, and `back` that they gave up.
   */
  open(asked) {
    this.shut();
    this.asked = asked;
    const { side, lineup, dress } = asked;
    this.side = side;
    this.lineup = lineup;
    this.chosen = undefined;
    const drawn = (each) => {
      const figure = this.figureOf(each.who);
      figure.wear?.(dress(each));
      this.figures.push(figure);
      return face(figure);
    };
    // A row on the card for each of them: where they bat, their face and name, where they
    // play, and their five bars to tell them by.
    this.rows = new Map(
      side.map((each) => {
        const row = made('li');
        const button = made('button', 'slot');
        button.type = 'button';
        button.dataset.id = each.id;
        button.append(made('b', 'nth'), drawn(each), made('span', 'name', each.name), made('span', 'pos'), columns(each.stats));
        button.addEventListener('click', () => this.tapRow(each.id));
        button.addEventListener('pointerdown', (event) => this.grab(event, each.id, button));
        row.append(button);
        return [each.id, row];
      }),
    );
    // And a face for each on the field, which goes to whichever place they play.
    this.faces = new Map(side.map((each) => [each.id, drawn(each)]));
    this.spots = new Map(
      PLACES.map((place) => {
        const button = made('button', 'spot');
        button.type = 'button';
        button.dataset.place = place;
        button.append(made('b', 'at', SHORT[place]), made('span', 'called'));
        button.addEventListener('click', () => this.tapSpot(place));
        button.addEventListener('pointerdown', (event) => this.grab(event, this.lineup.places[place], button));
        return [place, button];
      }),
    );
    const field = this.find('.diamond');
    field.innerHTML = FIELD;
    field.append(...this.spots.values());
    this.find('.order').replaceChildren(...lineup.order.map((id) => this.rows.get(id)));
    for (const place of PLACES) this.spots.get(place).prepend(this.faces.get(lineup.places[place]));
    this.fill();
  }

  /** Puts the card away: nobody is drawn. */
  shut() {
    this.letGo();
    for (const figure of this.figures) figure.stop();
    this.figures = [];
    this.pickedOut?.stop();
    this.pickedOut = undefined;
    for (const name of ['.order', '.diamond', '.chosen']) this.find(name).replaceChildren();
    this.side = undefined;
  }

  one(id) {
    return this.side.find((each) => each.id === id);
  }

  // Writes everything that says what the lineup is: the numbers down the card, each one's
  // place and how well it suits them, who is picked out, and what the coach thinks.
  fill() {
    const { lineup, find } = this;
    lineup.order.forEach((id, nth) => {
      const row = this.rows.get(id);
      const place = placeOf(lineup, id);
      row.querySelector('.nth').textContent = String(nth + 1);
      const pos = row.querySelector('.pos');
      pos.textContent = SHORT[place];
      pos.dataset.fits = fits(place, this.one(id).stats);
      const button = row.querySelector('.slot');
      button.setAttribute('aria-pressed', String(id === this.chosen));
      button.setAttribute('aria-label', `${this.one(id).name}, bats ${nth + 1}, plays ${AT[place]}`);
    });
    for (const place of PLACES) {
      const spot = this.spots.get(place);
      const each = this.one(lineup.places[place]);
      spot.querySelector('.called').textContent = each.name;
      spot.dataset.fits = fits(place, each.stats);
      spot.setAttribute('aria-pressed', String(each.id === this.chosen));
      spot.setAttribute('aria-label', `${each.name} ${AT[place]}`);
    }
    const tip = coachSays(lineup, this.side);
    find('.coach-says').textContent = tip.says;
    find('.do-it').hidden = !tip.who;
    find('.as-coached').disabled = asCoached(lineup, this.side);
    this.showChosen();
  }

  // Whoever is picked out, with what they are good at, or how the card works when nobody is.
  showChosen() {
    const holder = this.find('.chosen');
    this.pickedOut?.stop();
    this.pickedOut = undefined;
    const each = this.chosen ? this.one(this.chosen) : undefined;
    this.root.dataset.chosen = each ? 'somebody' : 'nobody';
    if (!each) return void holder.replaceChildren(made('p', 'how', 'Drag somebody to when they bat or where they play. Or tap them, then tap where they go.'));
    const figure = this.figureOf(each.who);
    figure.wear?.(this.asked.dress(each));
    this.pickedOut = figure;
    const about = made('div', 'about');
    const best = made('span', 'suits', 'Best at');
    best.append(places(each.stats));
    about.append(made('b', 'name', each.name), best);
    holder.replaceChildren(face(figure), about, bars(each.stats, { small: true }));
  }

  tapRow(id) {
    if (this.dragged) return;
    if (!this.chosen) return this.choose(id);
    if (this.chosen === id) return this.choose(undefined);
    this.change(batting(this.lineup, this.chosen, id), 'pop');
  }

  tapSpot(place) {
    if (this.dragged) return;
    const there = this.lineup.places[place];
    if (!this.chosen) return this.choose(there);
    if (this.chosen === there) return this.choose(undefined);
    this.change(moved(this.lineup, this.chosen, place), 'pop');
  }

  choose(id) {
    this.chosen = id;
    this.sounds.play('tap');
    this.fill();
  }

  // Somebody is pressed on, in a row or on the field. They aren't dragged until the finger moves.
  grab(event, id, from) {
    if (event.button > 0 || !this.side) return;
    this.letGo();
    this.dragged = false;
    this.held = { id, from, x: event.clientX, y: event.clientY, pointer: event.pointerId };
  }

  // The finger moves. Once it has gone a little way whoever was pressed on comes with it,
  // and the row or the place under them says it is ready to take them.
  drag(event) {
    const { held } = this;
    if (!held || event.pointerId !== held.pointer) return;
    if (!held.lifted) {
      if (Math.hypot(event.clientX - held.x, event.clientY - held.y) < DRAGS_AFTER) return;
      this.dragged = true;
      held.lifted = made('div', 'lifted');
      held.lifted.append(this.faces.get(held.id).cloneNode(true), made('b', '', this.one(held.id).name));
      this.root.append(held.lifted);
      held.from.classList.add('leaving');
      try {
        this.root.setPointerCapture(held.pointer);
      } catch {
        // A finger that has already gone can't be held on to, and the drag ends when it lifts.
      }
      if (this.chosen) {
        this.chosen = undefined;
        this.fill();
      }
    }
    const room = this.root.getBoundingClientRect();
    held.lifted.style.transform = `translate(${event.clientX - room.left}px, ${event.clientY - room.top}px)`;
    const under = document.elementFromPoint(event.clientX, event.clientY)?.closest('.slot, .spot');
    const over = under && this.root.contains(under) && under !== held.from ? under : undefined;
    if (over === held.over) return;
    held.over?.classList.remove('landing');
    over?.classList.add('landing');
    held.over = over;
  }

  // The finger lifts. Whoever was dragged goes to the row or the place they were over.
  drop(event) {
    const { held } = this;
    if (!held || event.pointerId !== held.pointer) return;
    const over = held.lifted ? held.over : undefined;
    this.letGo();
    if (!over) return;
    if (over.dataset.place) this.change(moved(this.lineup, held.id, over.dataset.place), 'pop');
    else this.change(slotted(this.lineup, held.id, this.lineup.order.indexOf(over.dataset.id)), 'pop');
  }

  // Nobody is being dragged any more, wherever they had got to.
  letGo() {
    const { held } = this;
    this.held = undefined;
    if (!held) return;
    held.lifted?.remove();
    held.from.classList.remove('leaving');
    held.over?.classList.remove('landing');
  }

  // Writes a new lineup on the card: rows slide to where they bat now, and faces across
  // the field to where they play.
  change(lineup, sound) {
    if (lineup === this.lineup) return;
    this.lineup = lineup;
    this.chosen = undefined;
    this.sounds.play(sound);
    const rows = [...this.rows.values()];
    void glide(rows, () => this.find('.order').replaceChildren(...lineup.order.map((id) => this.rows.get(id))), { lasts: 340 });
    const faces = [...this.faces.values()];
    void glide(faces, () => {
      for (const place of PLACES) this.spots.get(place).prepend(this.faces.get(lineup.places[place]));
    }, { lasts: 420, hop: 14 });
    this.fill();
    this.asked.changed?.(lineup);
  }
}
