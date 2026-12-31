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

/** A plain shirt in a side's color, for a game that isn't played in jerseys. */
export const plainShirt = (shirt = SHIRT) => ({ top: { item: 'top.tee', color: shirt } });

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
// Somebody is going sideways in the picture when they go this much as far across it as
// up or down it. Otherwise they are going away from the camera, or coming toward it.
const SIDEWAYS = 0.6;
// A fielder who dives is laid out this far to one side of where they were standing, in
// feet, glove first. So they leave the ground this far short of the ball.
const DIVE_REACHES = 3;
// The catcher is seen from behind, by a camera that is behind home. Everybody else faces it.
const facesAs = (name) => (name === 'catcher' ? 'away' : 'front');
// How high a fielder with no hands to ask has the ball, in feet.
const HELD_AT = 2;

// The moments of a play that are each fielder's, in the order they come. A throw on a tight
// play is taken at full stretch, by a figure that `knows` how.
function momentsOf(play, knows) {
  const moments = new Map();
  // A ball over the fence is nobody's, and nobody does anything with it.
  if (!play.by) return moments;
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
    this.dives = new WeakMap();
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
   * `shirt`: a jersey with a number, or a plain one when the game isn't played in
   * `jerseys`. The pitcher is a player the game has already.
   */
  takeTheField(pitcher, element, laid = USUAL, shirt = SHIRT, jerseys = true) {
    this.leave();
    this.laid = laid;
    this.players.set('pitcher', { name: 'pitcher', figure: pitcher, element, own: false });
    Object.keys(laid.positions)
      .filter((name) => name !== 'pitcher')
      .forEach((name, nth) => {
        const figure = this.figureOf(undefined);
        figure.wear?.({ ...dressed(nth, shirt), ...(jerseys ? {} : plainShirt(shirt)) });
        figure.glove?.(true);
        const wrapped = document.createElement('div');
        wrapped.className = 'fielder';
        wrapped.dataset.plays = name;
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
      player.element.hidden = false;
      this.scene.stand(player.element, player.spot);
      player.figure.facing?.(facesAs(player.name));
      if (player.own) player.figure.pose?.('ready', { over: 0 });
      else void player.figure.play('idle');
    }
  }

  /**
   * Has everybody part of the way between where they stand and their `bench`, off the
   * field, having jogged so many `feet`: going off to it, or `coming` on from it. Each has
   * a place of their own at the bench, and is out of the picture once they are there.
   */
  jog(feet, bench, coming) {
    [...this.players.values()].forEach((player, nth) => {
      const stands = this.standingAt(player.name);
      const sits = { x: bench.x + Math.sign(bench.x || 1) * nth * 2.5, y: 0, z: bench.z - 2 };
      const [from, to] = coming ? [sits, stands] : [stands, sits];
      const far = Math.hypot(to.x - from.x, to.z - from.z) || 1;
      const share = Math.min(1, Math.max(0, feet) / far);
      player.spot = this.onTheGround({ x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share });
      this.scene.stand(player.element, player.spot);
      // Nobody is seen sitting on a bench: only on the way to one, or from it.
      player.element.hidden = share >= 1 && !coming;
      if (share < 1) {
        const way = this.wayTo(player.spot, to);
        this.does(player, `jogging ${way}`, (figure) => {
          figure.facing?.(way);
          void figure.play('run');
        });
      } else {
        this.does(player, 'arrived', (figure) => {
          figure.facing?.(facesAs(player.name));
          if (player.own) figure.pose?.('ready', { over: 200 });
          else void figure.play('idle');
        });
      }
    });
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

  // Which way somebody goes from one spot to another, as the picture has it: to the left
  // or the right, away from the camera or toward it.
  wayTo(from, to) {
    // A spot that only says where it is on the ground is on the ground.
    const [here, there] = [from, to].map((spot) => this.scene.seen({ x: spot.x, y: spot.y ?? 0, z: spot.z }));
    const across = (there.x - here.x) * this.scene.wide;
    const down = there.y - here.y;
    if (Math.abs(across) >= SIDEWAYS * Math.abs(down)) return across >= 0 ? 'right' : 'left';
    return down < 0 ? 'away' : 'front';
  }

  // A dive, settled as the ball is hit: which side of the picture the ball is to from where
  // the fielder stands, and how far short of it they are when they leave the ground, so
  // that it is the glove that gets to the ball and not their feet.
  diveFor(play) {
    if (!play.dived) return undefined;
    const way = this.wayTo(this.standingAt(play.by), play.where);
    const to = way === 'left' ? 'left' : 'right';
    const { across } = this.scene.view;
    const back = (to === 'right' ? -1 : 1) * DIVE_REACHES;
    return { to, short: { x: across.x * back, z: across.z * back } };
  }

  /**
   * Shows a play as it stands `seconds` after the ball was hit: every fielder where they
   * have got to, running, fielding, throwing or taking a throw. It answers where the ball
   * is once one of them has it, in a glove, in a hand or on its way between two of them.
   * Before that it is still in flight, and the answer is nothing, as it is all the way for
   * a ball over the fence.
   */
  show(play, seconds) {
    if (!play.legs) return undefined;
    if (!this.moments.has(play)) {
      this.moments.set(play, momentsOf(play, this.knows));
      this.dives.set(play, this.diveFor(play));
    }
    const dive = this.dives.get(play);
    for (const player of this.players.values()) {
      const legs = play.legs[player.name];
      const mine = this.moments.get(play).get(player.name) ?? [];
      const nth = mine.findLastIndex((moment) => seconds >= moment.at - MOMENT[moment.move]);
      const now = mine[nth];
      const busy = Boolean(now) && seconds <= now.at - MOMENT[now.move] + LASTS[now.move];
      const spot = legs ? onTheWay(this.standingAt(player.name), legs, seconds) : undefined;
      if (spot) {
        // Whoever is going to dive runs for a spot short of the ball, a little more so all the way.
        if (dive && player.name === play.by) {
          const share = Math.min(1, seconds / Math.max(0.01, play.at));
          spot.x += dive.short.x * share;
          spot.z += dive.short.z * share;
        }
        player.spot = this.onTheGround(spot);
        this.scene.stand(player.element, player.spot);
        if (spot.moving && !busy) {
          // They run the way they are going: sideways across the picture, or with their
          // back or their front to the camera when it is straight out or straight in.
          const way = this.wayTo(player.spot, spot.going);
          if (way === 'left' || way === 'right') player.heading = way;
          this.does(player, `running ${way}`, (figure) => {
            figure.facing?.(way);
            void figure.play('run');
          });
        }
      }
      if (busy) {
        this.does(player, `moment ${nth}`, (figure) => {
          figure.facing?.(facesAs(player.name));
          // A dive is toward the ball, and a reach is toward where the throw is from.
          const to = now.move === 'dive' ? dive.to : now.move === 'reach' ? (now.from.x < player.spot.x ? 'left' : 'right') : undefined;
          void figure.play(now.move, { next: 'idle', ...(to ? { to } : {}) });
        });
      } else if (!spot?.moving && player.doing) {
        // Whoever went back for a ball that is over the fence turns to watch it go.
        const watching = play.watches === player.name;
        this.does(player, watching ? 'watching' : 'stopped', (figure) => {
          figure.facing?.(watching ? 'away' : facesAs(player.name));
          void figure.play(watching ? 'slump' : 'idle');
        });
      }
    }

    if (!play.by || seconds < play.at) return undefined;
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
