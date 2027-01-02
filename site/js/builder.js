// A player's stats card. Every stat that takes points is a row: its name and what it is
// for, its level as five marks to tap, a button either side, and what that level does
// against the game as it plays without stats. Under the stats everybody has is whether the
// player pitches, and a pitcher's own stats come after it for one who does. The points
// still to place are a row of coins that empties, and the player stands beside it all and
// shows what each stat is for. What a build is, and what it does, are in stats.js. This
// is what is on the page.

import { icon } from './people.js';
import { LEAST, MOST, STATS, bare, does, left, pitcherOrNot, placedAt, placing, stepped, usualBuild } from './stats.js';

// The small picture that goes with each stat, and what the player does to show it.
const SHOWN_BY = {
  contact: ['contact', 'swing'],
  power: ['power', 'swing'],
  speed: ['speed', 'run'],
  fielding: ['glove', 'scoop'],
  defense: ['glove', 'catch-high'],
  velocity: ['mound', 'throw'],
  control: ['mound', 'pitch'],
  break: ['mound', 'pitch'],
  pitching: ['mound', 'pitch'],
};
// How long the player runs for, and stands after a pitch or with a ball they have fielded
// or thrown, before they are at rest again, in milliseconds.
const RUNS_FOR_MS = 1100;
const AFTER_A_PITCH_MS = 1100;
const AFTER_A_PLAY_MS = 450;

const made = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text !== undefined) element.textContent = text;
  return element;
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class Builder {
  /**
   * `root` is the card's own part of the page. `figureOf` draws somebody, `sounds` plays
   * the game's sounds, and `knows` is the moves the arcade's figures can do.
   */
  constructor(root, { figureOf, sounds, knows = [] }) {
    this.root = root;
    this.figureOf = figureOf;
    this.sounds = sounds;
    this.knows = knows;
    this.showing = 0;
    const find = (selector) => root.querySelector(selector);
    this.find = find;
    find('.built').addEventListener('click', () => this.asked?.done(this.build));
    find('.even-out').addEventListener('click', () => this.change(usualBuild(this.asked.points, this.build.pitcher)));
    find('.clear-all').addEventListener('click', () => this.change(bare(this.build.pitcher)));
  }

  /**
   * Opens the card for `who`, with the `build` they have and the `points` a grown-up gives
   * them. `hand` and `stance` are how they bat. `done` is told the build they leave with.
   */
  open(asked) {
    this.shut();
    this.asked = asked;
    this.build = asked.build;
    this.figure = this.figureOf(asked.who);
    this.find('.build-figure').replaceChildren(this.figure.element);
    this.find('.whose').textContent = asked.who?.nickname ? `${asked.who.nickname}’s stats` : 'Your stats';
    // The ones that do nothing yet are only named, so nobody spends a point on them.
    this.find('.soon').textContent = `Soon: ${STATS.filter((stat) => stat.soon).map((stat) => stat.name.toLowerCase()).join(', ')}`;
    this.rest();
    this.fill();
  }

  /** Puts the card away: nobody is drawn. */
  shut() {
    this.showing += 1;
    this.figure?.stop();
    this.figure = undefined;
    this.find('.build-figure').replaceChildren();
    this.find('.stats').replaceChildren();
  }

  // The player as they stand when they aren't showing anything.
  rest() {
    const { figure } = this;
    figure.facing?.('front');
    figure.hold?.(null);
    figure.glove?.(false);
    void figure.play('idle');
  }

  // The player shows what a stat is for: a swing, a run, a ball fielded or thrown, or a pitch.
  async show(key) {
    const move = SHOWN_BY[key]?.[1];
    const { figure } = this;
    if (!figure || !this.knows.includes(move === 'pitch' ? 'wind-up' : move)) return;
    this.showing += 1;
    const mine = this.showing;
    const { hand, stance } = this.asked;
    figure.facing?.('front');
    figure.glove?.(move === 'pitch');
    if (move === 'swing') {
      figure.hold?.('bat');
      await figure.play('swing', { stance, hand, next: 'bat' });
      await wait(500);
    } else if (move === 'run') {
      figure.hold?.(null);
      figure.facing?.('right');
      void figure.play('run');
      await wait(RUNS_FOR_MS);
    } else if (move !== 'pitch') {
      // In the field: a ball picked up, one taken over their head, or one thrown across.
      figure.hold?.(null);
      figure.glove?.(true);
      if (move === 'throw') figure.facing?.('right');
      await figure.play(move, { hand, next: 'idle' });
      await wait(AFTER_A_PLAY_MS);
    } else {
      figure.hold?.('ball');
      await figure.play('wind-up', { windup: 'classic', slot: 'three-quarter', hand });
      if (mine !== this.showing) return;
      void figure.play('pitch', { next: 'idle', when: { release: () => figure.hold?.(null) } });
      await wait(AFTER_A_PITCH_MS);
    }
    if (mine === this.showing) this.rest();
  }

  // Takes a new build: the card is written again, and the player shows the stat that changed.
  change(build, key) {
    if (build === this.build) return void this.nudge();
    const was = this.build;
    this.build = build;
    this.sounds.play('tap');
    this.fill(was);
    if (key) void this.show(key);
    else if (left(build, this.asked.points) === 0 && this.knows.includes('fist-pump')) {
      this.showing += 1;
      void this.figure.play('fist-pump', { next: 'idle' });
    }
  }

  // Nothing could change: there are no points left, which the coins say with a shake.
  nudge() {
    const coins = this.find('.coins');
    coins.classList.remove('none-left');
    void coins.offsetWidth;
    coins.classList.add('none-left');
  }

  // Writes the card: the coins, and every row. A mark that has just been filled in pops.
  fill(was = this.build) {
    const { build, find } = this;
    const { points } = this.asked;
    const spare = left(build, points);
    find('.points').textContent = spare === 0 ? 'Every point is placed' : spare === 1 ? '1 point to place' : `${spare} points to place`;
    find('.coins').replaceChildren(...Array.from({ length: points }, (_, nth) => made('i', nth < spare ? 'has' : '')));
    const takes = placing(build);
    const rowFor = (stat) => {
      const level = build[stat.key];
      const row = made('div', 'stat');
      const name = made('span', 'what');
      name.innerHTML = icon(SHOWN_BY[stat.key][0]);
      const words = made('span');
      words.append(made('b', '', stat.name), made('small', '', stat.says));
      name.append(words);
      const step = (by, sign, word) => {
        const button = made('button', 'step', sign);
        button.type = 'button';
        button.setAttribute('aria-label', `${word} ${stat.name.toLowerCase()}`);
        button.disabled = stepped(build, stat.key, by, points) === build;
        button.addEventListener('click', () => this.change(stepped(build, stat.key, by, points), stat.key));
        return button;
      };
      // Five marks: a tap on one puts the stat there, and a tap on the last one filled takes it off.
      const marks = made('span', 'level');
      marks.setAttribute('role', 'group');
      marks.setAttribute('aria-label', `${stat.name}: ${level} of ${MOST}`);
      for (let mark = LEAST; mark <= MOST; mark += 1) {
        const button = made('button', mark <= level ? (mark > was[stat.key] ? 'has new' : 'has') : '');
        button.type = 'button';
        button.setAttribute('aria-label', `${stat.name} ${mark}`);
        button.addEventListener('click', () => this.change(placedAt(build, stat.key, mark === level ? mark - 1 : mark, points), stat.key));
        marks.append(button);
      }
      const { says, better } = does(stat.key, level);
      const effect = made('em', 'does', says);
      effect.dataset.is = better > 0 ? 'more' : better < 0 ? 'less' : 'usual';
      row.append(name, step(-1, '−', 'Less'), marks, step(1, '+', 'More'), effect);
      return row;
    };
    const rows = STATS.filter((stat) => takes.includes(stat.key));
    find('.stats').replaceChildren(
      ...rows.filter((stat) => !stat.pitchers).map(rowFor),
      this.whetherTheyPitch(),
      ...rows.filter((stat) => stat.pitchers).map(rowFor),
    );
  }

  // The row that says whether the player pitches. Not everybody does: one who doesn't has
  // no pitcher's stats, and every point for the rest.
  whetherTheyPitch() {
    const { build } = this;
    const row = made('div', 'stat hurler');
    const name = made('span', 'what');
    name.innerHTML = icon('mound');
    const words = made('span');
    words.append(made('b', '', 'Pitcher'), made('small', '', 'Three more stats, out of the same points'));
    name.append(words);
    const choice = made('span', 'yes-or-no');
    choice.setAttribute('role', 'group');
    choice.setAttribute('aria-label', 'Pitcher');
    for (const [says, pitcher] of [['No', false], ['Yes', true]]) {
      const button = made('button', '', says);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(build.pitcher === pitcher));
      button.addEventListener('click', () => {
        if (build.pitcher === pitcher) return;
        this.change(pitcherOrNot(build, pitcher), pitcher ? 'pitching' : undefined);
      });
      choice.append(button);
    }
    const effect = made('em', 'does', build.pitcher ? 'Pitches' : 'Plays the field');
    effect.dataset.is = 'usual';
    row.append(name, choice, effect);
    return row;
  }
}
