// Picking sides. Every kid from down the road stands on the lot, and two captains take
// them a kid at a time: the player, who taps one to meet them and then picks, and the
// other captain, who is the game. Whoever is picked puts on their side's shirt and runs
// over to it. The rules of whose turn it is are in sides.js. This is what is on the page.

import { bars, fullName, glide, hands, places, showOff, still, tile } from './people.js';
import { coachPick, picking, taken, theirPick } from './sides.js';

// How long the other captain takes over a pick, in milliseconds, and how long a pick takes
// once the player has nobody left to choose or has asked for the rest to be picked for them.
const THINKS_MS = 850;
const HURRIES_MS = 300;
// How long a kid takes to run over to their side, and how high they hop on the way, in pixels.
const RUNS_OVER_MS = 560;
const HOPS = 22;
// Every so often one of the kids who is still waiting does something, so the lot is alive.
const FIDGETS_EVERY_MS = 1300;
const FIDGETS = ['wave', 'jump', 'clap', 'fist-pump', 'wave'];
const SIDE_OF = 9;
// Somebody standing is this much as wide as they are tall, with room for a name under them.
const AS_WIDE = 0.76;
// How much of the lot's height isn't the kids': its edges and the gap under them, as a
// share of it, and what is over them and the two sides under them, in pixels, with how
// tall somebody on a side stands as a share of the height, and the least and most of it.
// The styles say the same.
const NOT_THE_KIDS = { share: 0.08, fixed: 7.4 * 16, picked: { share: 0.1, least: 2.3 * 16, most: 4.6 * 16 } };

/**
 * How many rows so many kids stand in on a lot so `wide` and so `tall`, in pixels: as many
 * as make each of them biggest. On a screen that is tall for its width that is three, and
 * on a wide one two. Answers the rows, and how many are in a row.
 */
export function rowsFor(count, wide, tall) {
  const picked = Math.min(NOT_THE_KIDS.picked.most, Math.max(NOT_THE_KIDS.picked.least, tall * NOT_THE_KIDS.picked.share));
  const room = tall * (1 - NOT_THE_KIDS.share) - NOT_THE_KIDS.fixed - picked;
  const sized = [2, 3].map((rows) => {
    // Never fewer than seven to a row, or a few kids would be giants.
    const across = Math.max(7, Math.ceil(count / rows));
    return { rows, across, size: Math.min(room / rows, (wide * 0.98) / across / AS_WIDE) };
  });
  const best = sized.reduce((top, each) => (each.size > top.size ? each : top));
  return { rows: best.rows, across: best.across };
}

const made = (tag, name) => {
  const element = document.createElement(tag);
  element.className = name;
  return element;
};

export class Bench {
  /**
   * `root` is the screen's own part of the page. `figureOf` draws somebody, `sounds` plays
   * the game's sounds, and `knows` is the moves the arcade's figures can do.
   */
  constructor(root, { figureOf, sounds, knows = [] }) {
    this.root = root;
    this.figureOf = figureOf;
    this.sounds = sounds;
    this.knows = knows;
    this.go = 0;
    this.people = new Map();
    this.others = [];
    const find = (selector) => root.querySelector(selector);
    this.find = find;
    // The lot is laid out again whenever the screen changes shape.
    new ResizeObserver(() => this.layOut()).observe(root);
    find('.coach-picks').addEventListener('click', () => this.take(this.coachWould()));
    find('.pick-rest').addEventListener('click', () => {
      this.rushing = true;
      this.sounds.play('tap');
      this.turn();
    });
    find('.start-over').addEventListener('click', () => {
      this.sounds.play('tap');
      this.open(this.asked);
    });
    find('.bench-back').addEventListener('click', () => this.asked?.back());
    find('.to-lineup').addEventListener('click', () => this.asked?.done({ us: this.draft.us, them: this.draft.them }));
    find('.meet-pick').addEventListener('click', () => this.take(this.meeting?.each));
    find('.meet-close').addEventListener('click', () => this.unmeet());
    find('.meet-before').addEventListener('click', () => this.meetNext(-1));
    find('.meet-after').addEventListener('click', () => this.meetNext(1));
    // A tap beside the card puts it away, and so does the key for getting out of things.
    find('.meet').addEventListener('click', (event) => {
      if (event.target === find('.meet')) this.unmeet();
    });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.unmeet();
    });
  }

  /**
   * Starts the picking: `mine` are on the player's side already, the player first, and
   * `kids` are there to be picked. `dress` answers what somebody wears on a side, `us` or
   * `them`. `done` is told who each captain took, and `back` that the player gave up.
   */
  open(asked) {
    this.shut();
    this.asked = asked;
    const { mine, kids, dress } = asked;
    const mineNow = this.go;
    this.rushing = false;
    this.draft = picking(kids, SIDE_OF - mine.length);
    const spots = (holder) => {
      holder.replaceChildren(...Array.from({ length: SIDE_OF }, () => made('div', 'spot')));
      return [...holder.children];
    };
    this.spots = { us: spots(this.find('.ours-spots')), them: spots(this.find('.theirs-spots')) };
    mine.forEach((each, nth) => {
      const figure = this.figureOf(each.who);
      figure.wear?.(dress(each, 'us'));
      this.others.push(figure);
      this.spots.us[nth].append(tile(each, figure, { tappable: false, captain: nth === 0 }));
    });
    this.count = kids.length;
    this.layOut();
    this.find('.pool').replaceChildren(
      ...kids.map((each) => {
        const figure = this.figureOf(each.who);
        const button = tile(each, figure);
        button.addEventListener('click', () => this.meet(each));
        this.people.set(each, { figure, button, asked: 0 });
        const cell = made('div', 'cell');
        cell.append(button);
        return cell;
      }),
    );
    this.find('.news').textContent = 'Tap a kid to meet them.';
    this.turn();
    this.after(FIDGETS_EVERY_MS, () => this.fidget(), mineNow);
  }

  /** Puts everything away: nobody is drawn, and nothing that was waiting happens. */
  // Everybody on the lot stands in two rows or three, whichever makes them biggest on the
  // screen as it is, in the order they came, from the top left.
  layOut() {
    const { width, height } = this.root.getBoundingClientRect();
    if (!this.count || width === 0 || height === 0) return;
    const { rows, across } = rowsFor(this.count, width, height);
    const pool = this.find('.pool');
    pool.style.setProperty('--rows', String(rows));
    pool.style.setProperty('--across', String(across));
    pool.dataset.crowd = across > 7 ? 'big' : 'small';
  }

  shut() {
    this.count = 0;
    this.go += 1;
    this.unmeet();
    for (const { figure } of this.people.values()) figure.stop();
    for (const figure of this.others) figure.stop();
    this.people.clear();
    this.others = [];
    for (const name of ['.pool', '.ours-spots', '.theirs-spots']) this.find(name).replaceChildren();
    this.draft = undefined;
  }

  // Does something after a while, unless the picking has been put away or begun again.
  after(ms, what, mine = this.go) {
    setTimeout(() => {
      if (mine === this.go) what();
    }, ms);
  }

  // Who a coach would take now, for the player's side.
  coachWould() {
    return this.draft?.turn === 'us' ? coachPick(this.draft.left, [...this.asked.mine, ...this.draft.us]) : undefined;
  }

  // Shows whose pick it is, and makes the other captain's when it is theirs.
  turn() {
    const { draft, find } = this;
    const { mine } = this.asked;
    this.root.dataset.turn = draft.turn;
    find('.ours-count').textContent = `${mine.length + draft.us.length} of ${SIDE_OF}`;
    find('.theirs-count').textContent = `${draft.them.length} of ${SIDE_OF}`;
    find('.whose-pick').textContent = { us: 'Your pick!', them: 'Their pick…', done: 'The sides are picked!' }[draft.turn];
    const over = draft.turn === 'done';
    const asking = draft.turn === 'us' && !this.rushing;
    find('.pool').inert = !asking;
    for (const name of ['.coach-picks', '.pick-rest']) {
      find(name).hidden = over;
      find(name).disabled = !asking;
    }
    find('.to-lineup').hidden = !over;
    if (over) return void this.finished();
    if (draft.turn === 'us' && this.rushing) this.after(HURRIES_MS, () => this.take(this.coachWould()));
    // With nobody left for the player to choose, the other captain doesn't hang about.
    const hurried = this.rushing || draft.us.length >= draft.want;
    if (draft.turn !== 'them') return;
    // They have their eye on somebody for a moment before they say so.
    const wanted = theirPick(draft.left, draft.them);
    const eyed = this.people.get(wanted)?.button;
    eyed?.classList.add('eyed');
    this.after(hurried ? HURRIES_MS : THINKS_MS, () => {
      eyed?.classList.remove('eyed');
      void this.take(wanted);
    });
  }

  // Has somebody do a move once and then stand still, unless they were asked for another since.
  async once(person, move) {
    if (!this.knows.includes(move)) return;
    const mine = this.go;
    person.asked += 1;
    const asked = person.asked;
    await person.figure.play(move);
    if (mine === this.go && person.asked === asked) still(person.figure);
  }

  // One of the kids who is still waiting waves, or jumps, or claps.
  fidget() {
    const waiting = this.draft.left.filter((each) => each !== this.meeting?.each);
    const each = waiting[Math.floor(Math.random() * waiting.length)];
    if (each) void this.once(this.people.get(each), FIDGETS[Math.floor(Math.random() * FIDGETS.length)]);
    if (this.draft.turn !== 'done') this.after(FIDGETS_EVERY_MS * (0.6 + Math.random() * 0.8), () => this.fidget());
  }

  /** Whoever's turn it is takes a kid, who puts on the side's shirt and runs over to it. */
  async take(each) {
    const side = this.draft?.turn;
    if (!each || !side || side === 'done' || !this.draft.left.includes(each)) return;
    const mine = this.go;
    this.unmeet();
    this.draft = taken(this.draft, each);
    const person = this.people.get(each);
    const { figure, button } = person;
    const spot = this.spots[side][(side === 'us' ? this.asked.mine.length : 0) + this.draft[side].length - 1];
    figure.wear?.(this.asked.dress(each, side));
    this.sounds.play(side === 'us' ? 'safe' : 'pop');
    this.find('.news').textContent = side === 'us' ? `${each.name} is on your side.` : `They take ${each.name}.`;
    button.disabled = true;
    // Your side is on the left of the lot and theirs on the right.
    person.asked += 1;
    figure.facing?.(side === 'us' ? 'left' : 'right');
    void figure.play('run');
    this.turn();
    await glide([button], () => spot.append(button), { lasts: RUNS_OVER_MS, hop: HOPS });
    if (mine !== this.go) return;
    figure.facing?.('front');
    still(figure);
    void this.once(person, side === 'us' ? 'cheer' : 'fist-pump');
  }

  // The sides are full. Whoever wasn't picked waves, and the player's side is pleased.
  finished() {
    this.sounds.play('done');
    this.find('.news').textContent = this.draft.left.length > 0 ? `${this.draft.left.map((each) => each.name).join(', ')} will play next time.` : '';
    this.draft.left.forEach((each, nth) => this.after(500 + nth * 180, () => void this.once(this.people.get(each), 'wave')));
    this.draft.us.forEach((each, nth) => this.after(700 + nth * 120, () => void this.once(this.people.get(each), 'jump')));
    this.find('.to-lineup').focus?.();
  }

  /** Shows one of the kids on a card of their own, doing what they do best. */
  meet(each) {
    if (this.draft?.turn !== 'us' || this.rushing || !this.draft.left.includes(each)) return;
    this.unmeet();
    const { find } = this;
    this.sounds.play('tap');
    const figure = this.figureOf(each.who);
    find('.meet-figure').replaceChildren(figure.element);
    find('.meet-name').textContent = each.name;
    find('.meet-full').textContent = [fullName(each), hands(each)].filter(Boolean).join(' · ');
    find('.meet-says').textContent = each.kid?.says ?? '';
    find('.meet-plays').replaceChildren('Best at', places(each.stats));
    find('.meet-bars').replaceChildren(bars(each.stats));
    find('.meet-pick').textContent = `Pick ${each.name}`;
    find('.meet').hidden = false;
    this.meeting = { each, figure, stop: showOff(figure, each, this.knows) };
    find('.meet-pick').focus?.();
  }

  // The kid before or after the one on the card, of those still there to be picked.
  meetNext(by) {
    const { left } = this.draft;
    const at = left.indexOf(this.meeting?.each);
    if (at >= 0) this.meet(left[(at + by + left.length) % left.length]);
  }

  unmeet() {
    if (!this.meeting) return;
    this.meeting.stop();
    this.meeting.figure.stop();
    this.meeting = undefined;
    this.find('.meet').hidden = true;
    this.find('.meet-figure').replaceChildren();
  }
}
