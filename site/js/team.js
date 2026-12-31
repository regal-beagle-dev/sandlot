// The team in the field, as players on the picture: where each one is as a play happens,
// what they are doing, and where the ball is once one of them has it. The play itself is
// worked out in fielding.js. This shows it.

import { USUAL } from './field.js';
import { onTheWay } from './fielding.js';

// What the fielders who aren't a player of the arcade's look like: the same cap and shirt,
// a head of hair and a skin of their own, and a number of their own on the shirt.
export const SHIRT = '#2a6f97';
// The numbers they wear, one each, by which of them they are.
const NUMBERS = [4, 11, 2, 23, 8, 17, 31, 6, 14, 27, 9, 19];
const LOOKS = [
  ['#f2c9a0', 'hair.short', '#4a2f1b'],
  ['#8d5a3b', 'hair.curly', '#20222e'],
  ['#e0ac7e', 'hair.ponytail', '#e8b04a'],
  ['#c68642', 'hair.buzz', '#20222e'],
  ['#f2c9a0', 'hair.bob', '#b5532a'],
  ['#8d5a3b', 'hair.braids', '#20222e'],
  ['#e0ac7e', 'hair.shaggy', '#4a2f1b'],
];
/**
 * A number for somebody who hasn't picked one, from their name: the same one every time,
 * from 1 to 99.
 */
export function numberFor(name = '') {
  let sum = 7;
  for (const letter of name) sum = (sum * 31 + letter.codePointAt(0)) % 9973;
  return 1 + (sum % 99);
}

/**
 * A side's shirt and cap, to go on over what a player wears. The shirt shows the player's
 * own number, and this one where they have none.
 */
export const uniform = (shirt = SHIRT, number = undefined) => ({
  head: { item: 'head.cap', color: shirt },
  top: { item: 'top.jersey', color: shirt, ...(number === undefined ? {} : { number }) },
});

/**
 * What one of them wears, by which of the looks they have and the color of their shirt,
 * with their number on it.
 */
export const dressed = (look, shirt = SHIRT, number = NUMBERS[look % NUMBERS.length]) => {
  const [skin, hair, color] = LOOKS[look % LOOKS.length];
  return {
    body: { item: 'body.round', color: skin },
    hair: { item: hair, color },
    ...uniform(shirt, number),
    bottom: { item: 'bottom.long-shorts', color: '#f2f4fb' },
    feet: { item: 'feet.sneakers' },
  };
};

// A fielder does one of these at each moment of a play that is theirs: the ball into the
// glove, or out of the hand. This is how long into each move its moment comes, and how long
// the move lasts, in seconds, so it can be started early enough to meet the ball.
const MOMENT = { scoop: 0.41, 'catch-high': 0.735, catch: 0.32, throw: 0.279, dive: 0.45, reach: 0.35 };
const LASTS = { scoop: 0.82, 'catch-high': 1.05, catch: 0.64, throw: 0.62, dive: 0.9, reach: 0.78 };
// How much a thrown ball is lobbed for every foot it goes.
const LOBBED = 1 / 14;
// How high a fielder with no hands to ask has the ball, in feet.
const HELD_AT = 2;

// The moments of a play that are each fielder's, in the order they come. A throw on a tight
// play is taken at full stretch, by a figure that `knows` how.
function momentsOf(play, knows) {
  const moments = new Map();
  const add = (name, at, move, from) => moments.set(name, [...(moments.get(name) ?? []), { at, move, from }]);
  add(play.by, play.at, play.dived ? 'dive' : play.caught ? 'catch-high' : 'scoop');
  for (const thrown of play.throws) {
    add(thrown.by, thrown.leaves, 'throw');
    // One in the dirt is dug out.
    const stretched = thrown.tight && !thrown.wide && knows.includes('reach');
    add(thrown.takes, thrown.arrives, thrown.low ? 'scoop' : stretched ? 'reach' : 'catch', thrown.from);
  }
  return moments;
}

export class Team {
  /**
   * `field` is where their elements go, `figureOf` makes a player with a body that moves,
   * and `knows` is the moves such a body has.
   */
  constructor(scene, field, figureOf, knows = []) {
    this.scene = scene;
    this.field = field;
    this.figureOf = figureOf;
    this.knows = knows;
    this.players = new Map();
    this.moments = new WeakMap();
    this.letGo = new WeakMap();
    this.laid = USUAL;
  }

  // Anybody on the mound is up on it.
  onTheGround(spot) {
    const { mound } = this.laid;
    const off = mound.wide > 0 ? Math.hypot(spot.x, spot.z - mound.z) / (mound.wide / 2) : 1;
    return { x: spot.x, y: mound.tall * Math.max(0, 1 - off), z: spot.z };
  }

  standingAt(name) {
    return this.onTheGround(this.laid.positions[name]);
  }

  /**
   * Puts the fielders out on a field, where it has each of them stand, in their side's
   * `shirt`. The pitcher is a player the game has already.
   */
  takeTheField(pitcher, element, laid = USUAL, shirt = SHIRT) {
    this.leave();
    this.laid = laid;
    this.players.set('pitcher', { name: 'pitcher', figure: pitcher, element, own: false });
    Object.keys(laid.positions)
      .filter((name) => name !== 'pitcher')
      .forEach((name, nth) => {
        const figure = this.figureOf(undefined);
        figure.wear?.(dressed(nth, shirt));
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
      player.spot = this.standingAt(player.name);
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

  // Where a player's hand or glove is on the field.
  reach(player, point) {
    const at = player.figure.at?.(point);
    return at ? this.scene.ofFigure(player.spot, at) : { ...player.spot, y: player.spot.y + HELD_AT };
  }

  /**
   * Shows a play as it stands `seconds` after the ball was hit: every fielder where they
   * have got to, running, fielding, throwing or taking a throw. It answers where the ball
   * is once one of them has it, in a glove, in a hand or on its way between two of them.
   * Before that it is still in flight, and the answer is nothing.
   */
  show(play, seconds) {
    if (!play.by) return undefined;
    if (!this.moments.has(play)) this.moments.set(play, momentsOf(play, this.knows));
    for (const player of this.players.values()) {
      const legs = play.legs[player.name];
      const mine = this.moments.get(play).get(player.name) ?? [];
      const nth = mine.findLastIndex((moment) => seconds >= moment.at - MOMENT[moment.move]);
      const now = mine[nth];
      const busy = Boolean(now) && seconds <= now.at - MOMENT[now.move] + LASTS[now.move];
      const spot = legs ? onTheWay(this.standingAt(player.name), legs, seconds) : undefined;
      if (spot) {
        const across = spot.x - player.spot.x;
        player.spot = this.onTheGround(spot);
        this.scene.stand(player.element, player.spot);
        if (spot.moving && !busy) {
          const way = across >= 0 ? 'right' : 'left';
          player.heading = way;
          this.does(player, `running ${way}`, (figure) => {
            figure.facing?.(way);
            void figure.play('run');
          });
        }
      }
      if (busy) {
        this.does(player, `moment ${nth}`, (figure) => {
          figure.facing?.('front');
          // A dive is the way they were running, and a reach is toward where the throw is from.
          const to = now.move === 'dive' ? player.heading : now.move === 'reach' ? (now.from.x < player.spot.x ? 'left' : 'right') : undefined;
          void figure.play(now.move, { next: 'idle', ...(to ? { to } : {}) });
        });
      } else if (!spot?.moving && player.doing) {
        this.does(player, 'stopped', (figure) => {
          figure.facing?.('front');
          void figure.play('idle');
        });
      }
    }

    if (seconds < play.at) return undefined;
    const thrown = play.throws.find((each) => seconds >= each.leaves && seconds < each.arrives);
    if (thrown) {
      // From the hand that let it go to the glove it is for, lobbed the further it goes.
      if (!this.letGo.has(thrown)) this.letGo.set(thrown, this.reach(this.players.get(thrown.by), 'hand-throwing'));
      const from = this.letGo.get(thrown);
      const to = this.reach(this.players.get(thrown.takes), 'hand-glove');
      const share = (seconds - thrown.leaves) / Math.max(0.01, thrown.arrives - thrown.leaves);
      const far = Math.hypot(to.x - from.x, to.z - from.z);
      return {
        x: from.x + (to.x - from.x) * share,
        y: from.y + (to.y - from.y) * share + far * LOBBED * 4 * share * (1 - share),
        z: from.z + (to.z - from.z) * share,
      };
    }
    // In the glove of whoever has it, until they start to throw it: then in their hand.
    const has = this.players.get(play.throws.findLast((each) => seconds >= each.arrives)?.takes ?? play.by);
    const next = play.throws.find((each) => each.by === has.name && each.leaves > seconds);
    return this.reach(has, next && seconds >= next.leaves - MOMENT.throw ? 'hand-throwing' : 'hand-glove');
  }
}
