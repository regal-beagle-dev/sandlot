// The bullpen: who on the player's side could take the ball, on the card a paused game
// shows. Each is a row to tap: their face, what they are called, how good an arm they
// are, and how much of it is left. Whoever is pitching now is first, and is only shown.
//
// Everybody is somebody with an `id`, a `name` and `stats`, as on the lineup card. Who
// pitches, and what changing them does to the game, is main.js's. This is what is on the page.

import { face, icon, shownBy } from './people.js';
import { canPitch, onTheMound } from './positions.js';
import { freshness } from './stats.js';

const made = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text !== undefined) element.textContent = text;
  return element;
};

/**
 * A side in the order a manager looks down it for an arm: whoever is pitching `now`,
 * then the pitchers, the best first, and then everybody else, the hardest throwers first.
 */
export function lookedAt(side, now) {
  const good = (each) => (canPitch(each.stats) ? 10 + onTheMound(each.stats) : (each.stats.velocity ?? 0));
  return [...side].sort((a, b) => Number(b === now) - Number(a === now) || good(b) - good(a));
}

export class Bullpen {
  /** `root` is its own part of the page, `figureOf` draws somebody, and `sounds` plays the game's sounds. */
  constructor(root, { figureOf, sounds }) {
    this.root = root;
    this.figureOf = figureOf;
    this.sounds = sounds;
    this.drawn = [];
  }

  /**
   * Shows the `side`, with who is pitching `now`. `thrown` says how many pitches somebody
   * has thrown so far, `lasts` how many they throw before they tire a notch, and `dress`
   * what they wear. `pick` is told who was tapped.
   */
  open({ side, now, thrown, lasts, dress, pick }) {
    this.shut();
    const list = this.root.querySelector('.arms');
    list.replaceChildren(
      ...lookedAt(side, now).map((each) => {
        const figure = this.figureOf(each.who);
        figure.wear?.(dress(each));
        this.drawn.push(figure);
        const on = each === now;
        const row = made(on ? 'div' : 'button', on ? 'reliever on-now' : 'reliever');
        if (!on) row.type = 'button';
        const arm = shownBy(each.stats).at(-1);
        const shown = Number.isInteger(arm.level) ? String(arm.level) : arm.level.toFixed(1);
        const pitches = thrown(each);
        const left = freshness(pitches, lasts(each));
        const what = made('span', 'about');
        what.append(made('b', '', each.name), made('small', '', on ? 'Pitching now' : canPitch(each.stats) ? 'A pitcher' : 'Not a pitcher'));
        const good = made('span', 'good');
        good.innerHTML = `${icon('mound')}<b>${arm.name} ${shown}</b>`;
        const rested = made('span', 'rested');
        rested.style.setProperty('--left', String(left));
        rested.dataset.is = left > 0.6 ? 'fresh' : left > 0.25 ? 'tiring' : 'tired';
        rested.append(made('i'), made('small', '', pitches === 0 ? 'Fresh' : pitches === 1 ? '1 pitch' : `${pitches} pitches`));
        row.append(face(figure), what, good, rested);
        row.setAttribute('aria-label', `${each.name}: ${arm.name.toLowerCase()} ${shown}, ${pitches === 0 ? 'fresh' : `${pitches} pitches thrown`}${on ? ', pitching now' : ''}`);
        if (!on) {
          row.addEventListener('click', () => {
            this.sounds.play('tap');
            pick(each);
          });
        }
        return row;
      }),
    );
    this.root.hidden = false;
  }

  /** Puts it away: nobody is drawn. */
  shut() {
    for (const figure of this.drawn) figure.stop();
    this.drawn = [];
    this.root.querySelector('.arms').replaceChildren();
    this.root.hidden = true;
  }
}
