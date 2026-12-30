// The team in the field, as players on the picture: where each one is as a play happens,
// what they are doing, and where the ball is once one of them has it. The play itself is
// worked out in fielding.js. This shows it.

import { MOUND } from './field.js';
import { HOLDS, POSITIONS, onTheWay } from './fielding.js';
import { AROUND } from './running.js';

// What the fielders who aren't a player of the arcade's look like: the same cap and shirt,
// and a head of hair and a skin of their own.
const SHIRT = '#2a6f97';
const LOOKS = [
  ['#f2c9a0', 'hair.short', '#4a2f1b'],
  ['#8d5a3b', 'hair.curly', '#20222e'],
  ['#e0ac7e', 'hair.ponytail', '#e8b04a'],
  ['#c68642', 'hair.buzz', '#20222e'],
  ['#f2c9a0', 'hair.bob', '#b5532a'],
  ['#8d5a3b', 'hair.braids', '#20222e'],
  ['#e0ac7e', 'hair.shaggy', '#4a2f1b'],
];
const dressed = (look) => {
  const [skin, hair, color] = LOOKS[look % LOOKS.length];
  return {
    body: { item: 'body.round', color: skin },
    hair: { item: hair, color },
    head: { item: 'head.cap', color: SHIRT },
    top: { item: 'top.jersey', color: SHIRT },
    bottom: { item: 'bottom.long-shorts', color: '#f2f4fb' },
    feet: { item: 'feet.sneakers' },
  };
};

// How long before the ball leaves their hand a fielder starts to throw, in seconds.
const WINDS_UP = 0.28;
// How high a thrown ball is let go, and how much it is lobbed for every foot it goes.
const LET_GO_AT = 3.5;
const LOBBED = 1 / 14;

const standingAt = (name) => ({ x: POSITIONS[name].x, y: name === 'pitcher' ? MOUND.tall : 0, z: POSITIONS[name].z });

export class Team {
  /** `field` is where their elements go, and `figureOf` makes a player with a body that moves. */
  constructor(scene, field, figureOf) {
    this.scene = scene;
    this.field = field;
    this.figureOf = figureOf;
    this.players = new Map();
  }

  /** Puts the fielders out. The pitcher is a player the game has already. */
  takeTheField(pitcher, element) {
    this.leave();
    this.players.set('pitcher', { name: 'pitcher', figure: pitcher, element, own: false });
    Object.keys(POSITIONS)
      .filter((name) => name !== 'pitcher')
      .forEach((name, nth) => {
        const figure = this.figureOf(undefined);
        figure.wear?.(dressed(nth));
        figure.glove?.(true);
        const wrapped = document.createElement('div');
        wrapped.className = 'fielder';
        wrapped.append(figure.element);
        this.field.append(wrapped);
        this.players.set(name, { name, figure, element: wrapped, own: true });
      });
    this.home();
  }

  get out() {
    return this.players.size > 0;
  }

  /** Takes them off again. */
  leave() {
    for (const { figure, element, own } of this.players.values()) {
      if (!own) continue;
      figure.stop();
      element.remove();
    }
    this.players.clear();
  }

  /** Everybody back where they stand before a pitch, waiting. */
  home() {
    for (const player of this.players.values()) {
      player.spot = standingAt(player.name);
      player.doing = '';
      this.scene.stand(player.element, player.spot);
      player.figure.facing?.('front');
      if (player.own) player.figure.pose?.('ready', { over: 0 });
      else void player.figure.play('idle');
    }
  }

  /** Where they all are, for the map. */
  get spots() {
    return [...this.players.values()].map((player) => player.spot);
  }

  // Starts something a player isn't doing already.
  does(player, what, start) {
    if (player.doing === what) return;
    player.doing = what;
    start(player.figure);
  }

  // Moves a player to where they have got to, running that way, or stops them there.
  goes(player, spot, moving) {
    const across = spot.x - player.spot.x;
    player.spot = spot;
    this.scene.stand(player.element, spot);
    if (!moving) return;
    const way = across >= 0 ? 'right' : 'left';
    this.does(player, `running ${way}`, (figure) => {
      figure.facing?.(way);
      void figure.play('run');
    });
  }

  /**
   * Shows a play as it stands `seconds` after the ball was hit, and answers where the ball
   * is once a fielder has it or has thrown it. Before that it is still in flight, and the
   * answer is nothing.
   */
  show(play, seconds) {
    const by = this.players.get(play.by);
    if (!by) return undefined;
    const got = seconds >= play.at;
    const bag = play.to ? { ...AROUND[play.to], y: 0 } : undefined;
    const carries = bag && play.takes === play.by;
    const taker = bag && !carries ? this.players.get(play.takes) : undefined;
    const lets = play.at + HOLDS;

    if (!got) {
      this.goes(by, onTheWay(standingAt(play.by), play.where, play.at, seconds), seconds > 0.2);
    } else if (carries) {
      // They have it, and take it to the base themselves.
      const share = Math.min(1, (seconds - play.at) / Math.max(0.01, play.arrives - play.at));
      const spot = { x: play.where.x + (bag.x - play.where.x) * share, y: 0, z: play.where.z + (bag.z - play.where.z) * share };
      this.goes(by, spot, share < 1);
      if (share >= 1) this.stops(by);
    } else {
      by.spot = { ...play.where, y: 0 };
      this.scene.stand(by.element, by.spot);
      if (bag && seconds >= lets - WINDS_UP) {
        this.does(by, 'throwing', (figure) => {
          figure.facing?.('front');
          void figure.play('throw', { next: 'idle' });
        });
      } else {
        this.does(by, 'fielding', (figure) => {
          figure.facing?.('front');
          void figure.play(play.caught ? 'catch-high' : 'scoop');
        });
      }
    }

    if (taker) {
      const there = seconds >= play.arrives;
      this.goes(taker, onTheWay(standingAt(play.takes), bag, play.arrives - 0.15, seconds), !there && seconds > 0.2);
      if (there) {
        this.does(taker, 'taking it', (figure) => {
          figure.facing?.('front');
          void figure.play('catch');
        });
      }
    }

    if (!got) return undefined;
    const held = { x: by.spot.x, y: LET_GO_AT - 0.5, z: by.spot.z };
    if (!bag || carries || seconds < lets) return held;
    // On its way to the base, lobbed the further it has to go.
    const share = Math.min(1, (seconds - lets) / Math.max(0.01, play.arrives - lets));
    const far = Math.hypot(bag.x - play.where.x, bag.z - play.where.z);
    return {
      x: play.where.x + (bag.x - play.where.x) * share,
      y: LET_GO_AT + far * LOBBED * 4 * share * (1 - share),
      z: play.where.z + (bag.z - play.where.z) * share,
    };
  }

  stops(player) {
    this.does(player, 'stopped', (figure) => {
      figure.facing?.('front');
      void figure.play('idle');
    });
  }
}
