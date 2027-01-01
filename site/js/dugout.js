// The lineup card. A side's nine are on a card in the order they bat, and on a small field
// at the places they play. A tap picks somebody out. Then a tap on another row changes the
// two of them over in the order, and a tap on a place in the field moves them there. A
// coach says what they would change, and will write the whole card if asked. What a lineup
// is, and what a coach thinks of one, are in lineup.js. This is what is on the page.

import { AT, PLACES, SHORT, asCoached, batting, coachSays, coached, moved, placeOf } from './lineup.js';
import { bars, columns, face, glide, icon, places } from './people.js';
import { fits } from './positions.js';
import { SKILLS } from './stats.js';

// The field as it is drawn on the card, in a picture 200 across and 170 down.
const FIELD = `<svg viewBox="0 0 200 170" aria-hidden="true" preserveAspectRatio="none">
  <path d="M100 142 L2 44 Q100 -46 198 44 Z" class="grass"/>
  <path d="M100 138 L46 84 Q100 34 154 84 Z" class="dirt"/>
  <path d="M100 124 L70 94 L100 64 L130 94 Z" class="infield"/>
  <circle cx="100" cy="95" r="6.5" class="dirt"/>
  <path d="M100 138 L2 40 M100 138 L198 40" class="chalk"/>
  <path d="M96.5 93 h7 v3.4 h-7 Z M127 90.5 h7 v7 h-7 Z M66 90.5 h7 v7 h-7 Z M96.5 60.5 h7 v7 h-7 Z M95.5 133 h9 v4.5 l-4.5 3.5 l-4.5 -3.5 Z" class="bag"/>
</svg>`;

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
        button.append(made('b', 'nth'), drawn(each), made('span', 'name', each.name), made('span', 'pos'), columns(each.stats));
        button.addEventListener('click', () => this.tapRow(each.id));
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
      const suits = fits(place, this.one(id).stats);
      row.querySelector('.nth').textContent = String(nth + 1);
      const pos = row.querySelector('.pos');
      pos.textContent = SHORT[place];
      pos.dataset.fits = suits;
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
    if (!each) return void holder.replaceChildren(made('p', 'how', 'Tap somebody, then a row to change when they bat, or a spot on the field to change where they play.'));
    const figure = this.figureOf(each.who);
    figure.wear?.(this.asked.dress(each));
    this.pickedOut = figure;
    const about = made('div', 'about');
    const best = made('span', 'suits', 'Best at');
    best.append(places(each.stats));
    about.append(made('b', 'name', each.name), best, made('p', 'how', 'Tap a row: bats there. Tap a spot on the field: plays there.'));
    holder.replaceChildren(face(figure), about, bars(each.stats, { small: true }));
  }

  tapRow(id) {
    if (!this.chosen) return this.choose(id);
    if (this.chosen === id) return this.choose(undefined);
    this.change(batting(this.lineup, this.chosen, id), 'pop');
  }

  tapSpot(place) {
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
