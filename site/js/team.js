// The team in the field, as players on the picture: where each one is as a play happens,
// what they are doing, and where the ball is once one of them has it. The play itself is
// worked out in fielding.js. This shows it.

import { USUAL } from './field.js';
import { REACTS, onTheWay } from './fielding.js';
import { AHEAD, Glide } from './glide.js';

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
 * A catcher's gear, to go on over the rest: a cap on backwards under a cage, a chest
 * protector over a shirt in the side's color, and shin guards. The shirt has a number when
 * there is one.
 */
export const catchersGear = (shirt = SHIRT, number = undefined) => ({
  head: { item: 'head.catchers-mask', color: shirt },
  top: { item: 'top.chest-protector', color: shirt, ...(number === undefined ? {} : { number }) },
  feet: { item: 'feet.shin-guards' },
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
const MOMENT = { scoop: 0.41, 'catch-high': 0.735, catch: 0.32, throw: 0.279, dive: 0.45, reach: 0.35, 'get-up': 0, 'fist-pump': 0 };
const LASTS = { scoop: 0.82, 'catch-high': 1.05, catch: 0.64, throw: 0.62, dive: 0.9, reach: 0.78, 'get-up': 0.68, 'fist-pump': 0.76 };
// Somebody who dived starts to get up this long after the ball is in the glove, in
// seconds: as soon as they have stopped sliding, and not after a rest.
const RISES_AFTER = 0.3;
// How much a thrown ball is lobbed for every foot it goes.
const LOBBED = 1 / 14;
// Somebody is going sideways in the picture when they go this much as far across it as
// up or down it. Otherwise they are going away from the camera, or coming toward it.
const SIDEWAYS = 0.6;
// A fielder who dives has the glove this far to one side of where they left the ground,
// in feet, as the ball gets there. So they leave the ground this far short of the ball. A
// figure that knows how to get up again is one whose dive carries further.
const DIVE_REACHES = { far: 4, short: 3 };
// Once they are down they stay down this long, in seconds, and are this long getting back
// over their feet, which by then are where the ball was.
const UP_TAKES = 0.26;
// The catcher is seen from behind, by a camera that is behind home. Everybody else faces it.
const facesAs = (name) => (name === 'catcher' ? 'away' : 'front');
// Somebody within this many feet of a base is at it. One who is there for the ball stands
// this far to one side of the middle of it, in feet, which leaves a foot on it. Anybody
// else stands this far to one side, and a second one further off and behind.
const ON_THE_BAG = 0.75;
const FOOT_ON_THE_BAG = 0.65;
const BESIDE_THE_BAG = [[2.2, 0], [3.6, 2.6]];
// Whoever is to take a throw at a base comes on to it this long before the ball gets
// there, in seconds, and steps off it this long after.
const COMES_TO_THE_BAG = 1.5;
const STEPS_OFF_AFTER = 0.5;
// Somebody is running once they are going this fast, in feet a second, and has stopped
// once they are down to this.
const RUNS_OVER = 3.5;
const STOPS_UNDER = 1.5;
// Whoever has nothing to do turns to watch the ball once it has been another way from them
// for this long, in seconds, and only if it is at least this far off, in feet.
const TURNS_AFTER = 0.3;
const WORTH_A_LOOK = 10;
// A fielder with hands on their knees, one half way down and ready, and a catcher's squat.
// A pose is the figure's own numbers: how far the knees are bent, how far it is bent over,
// and where on its canvas each hand goes.
const HANDS_ON_KNEES = { crouch: 0.28, bow: 0.2, hipL: 8, hipR: 8, reachL: 1, handLX: 100, handLY: 246, reachR: 1, handRX: 140, handRY: 246, armLOver: 1, armROver: 1 };
const HALF_DOWN = { crouch: 0.2, bow: 0.12, hipL: 9, hipR: 9, kneeL: -5, kneeR: -5, reachL: 1, handLX: 97, handLY: 224, reachR: 1, handRX: 143, handRY: 224, armLOver: 1, armROver: 1 };
const SQUAT = { crouch: 0.88, bow: 0.14, hipL: 24, hipR: 24, kneeL: -18, kneeR: -18, reachL: 1, handLX: 106, handLY: 206, reachR: 1, handRX: 134, handRY: 206, armLOver: 1, armROver: 1 };
// How a fielder takes a ball that has gone over the fence: hands to their head, hands on
// their hips, head down, or a toe in the dirt.
const HANDS_TO_HEAD = { reachL: 1, handLX: 80, handLY: 58, reachR: 1, handRX: 160, handRY: 58, armLOver: 2, armROver: 2, bow: 0.04 };
const HANDS_ON_HIPS = { reachL: 1, handLX: 88, handLY: 228, reachR: 1, handRX: 152, handRY: 228, armLOver: 1, armROver: 1, head: -7 };
const HEAD_DOWN = { head: 9, bow: 0.2, crouch: 0.06, shoulderL: -18, shoulderR: -18 };
const TOE_IN_THE_DIRT = { hipR: 16, kneeR: -12, head: 8, bow: 0.1, turn: -2 };
/**
 * The ways there are to take a ball over the fence. Nobody in the field takes it the way
 * anybody else does: each has one of these, a different one every time. `feels` shows on
 * their face. One who `watches` only turns and looks at it go.
 */
export const TAKES_IT = [
  { how: 'hands to their head', feels: 'ouch', does: (figure) => figure.pose?.(HANDS_TO_HEAD, { over: 220 }) },
  { how: 'hands on their hips', feels: 'sad', does: (figure) => figure.pose?.(HANDS_ON_HIPS, { over: 320 }) },
  { how: 'hangs their head', feels: 'sad', does: (figure) => figure.pose?.(HEAD_DOWN, { over: 420 }) },
  { how: 'a toe in the dirt', feels: 'sad', does: (figure) => figure.pose?.(TOE_IN_THE_DIRT, { over: 360 }) },
  { how: 'hands on their knees', feels: 'sad', does: (figure) => figure.pose?.(HANDS_ON_KNEES, { over: 360 }) },
  { how: 'slumps', does: (figure) => void figure.play('slump') },
  { how: 'sits down', feels: 'sad', does: (figure) => void figure.play('sit') },
  { how: 'watches it go', feels: 'wow', watches: true },
];
// They take it from this long after it is hit, in seconds, each this long after the one
// before, give or take.
const TAKES_IT_AFTER = 1.1;
const AND_THE_NEXT = 0.28;

/**
 * Who in the field takes a ball over the fence which way, and when: everybody but the
 * pitcher, whose game it is to say, the catcher, who walks out of the way, and whoever
 * ran back for it, who watches it go. `chance` gives a number from 0 to 1.
 */
export function takenBy(play, names, chance = Math.random) {
  const ways = [...TAKES_IT];
  const taken = new Map();
  names
    .filter((name) => name !== 'pitcher' && name !== 'catcher' && name !== play.watches)
    .forEach((name, nth) => {
      const [way] = ways.splice(Math.floor(chance() * ways.length), 1);
      if (way) taken.set(name, { ...way, at: TAKES_IT_AFTER + nth * AND_THE_NEXT + chance() * AND_THE_NEXT });
    });
  return taken;
}
/**
 * The ways a fielder waits for a pitch. Each stands `easy` between pitches and is `ready`
 * for one: a pose, or the name of a move for where it comes to rest. Each starts to get
 * down `sets` milliseconds after the first of them does, and `takes` so long about it. One
 * who `rocks` goes on shifting from foot to foot, at that share of the move's own speed.
 * Nobody does much: the most anybody comes down is from standing to half way.
 */
const WAYS = {
  // Hands on the knees between pitches, and down off them for the pitch.
  low: { easy: HANDS_ON_KNEES, ready: 'ready', sets: 0, takes: 700 },
  // Standing up between pitches, and a little way down for the pitch.
  tall: { easy: 'idle', ready: HALF_DOWN, sets: 320, takes: 640 },
  // Never quite still as the pitch comes.
  rocks: { easy: 'idle', ready: 'ready', rocks: 0.5, sets: 140, takes: 800 },
  // Hands on the knees until the last moment.
  late: { easy: HANDS_ON_KNEES, ready: HALF_DOWN, sets: 700, takes: 460 },
  // Behind the plate, down the whole time.
  squats: { easy: SQUAT, ready: SQUAT, sets: 0, takes: 400 },
};
// Whose way is whose. No two who stand next to each other have the same one.
const WAY_OF = { catcher: 'squats', first: 'low', second: 'tall', short: 'late', third: 'rocks', left: 'late', centre: 'tall', right: 'low' };
const wayOf = (name) => WAYS[WAY_OF[name] ?? 'tall'];
// Each is also this much later than their way says, at most, in milliseconds: some of it
// the same all inning and some of it new for every pitch. After a pitch they stand easy
// again within this long of each other, and take this long about it.
const LAGS = { theirs: 260, each: 180 };
// Between pitches somebody does something of their own: the first this long after they
// stand easy, in milliseconds, and then one every so often, give or take. An outfielder
// only sits down in the grass when it has been this long a wait. A clap goes on this long.
const FIDGETS = { first: 1400, every: 3400, orSo: 3800, sitsAfter: 3500, claps: 1100 };
const OUTFIELDERS = ['left', 'centre', 'right'];
const EASES_WITHIN = 800;
const STANDS_EASY_MS = 650;
const TURNS_TO_LOOK_MS = 260;
// How long after a catch, a dive or a throw is over before whoever made it looks round
// again, in seconds: long enough to get up, or to watch the throw on its way.
const SETTLES = 0.75;
const smooth = (share) => {
  const t = Math.min(1, Math.max(0, share));
  return t * t * (3 - 2 * t);
};
// A side changing over jogs: this fast, in feet a second, with the legs going at this
// share of a run's, and each of them this many feet behind the one before.
export const JOGS = 26;
const JOG = 0.82;
const JOGS_APART = 1.3;
// How high a fielder with no hands to ask has the ball, in feet.
const HELD_AT = 2;

// The moments of a play that are each fielder's, in the order they come. A throw on a tight
// play is taken at full stretch, by a figure that `knows` how.
function momentsOf(play, knows) {
  const rises = knows.includes('get-up');
  const moments = new Map();
  // A ball over the fence is nobody's, and nobody does anything with it.
  if (!play.by) return moments;
  const add = (name, at, move, from, to) => moments.set(name, [...(moments.get(name) ?? []), { at, move, from, to }]);
  add(play.by, play.at, play.dived ? 'dive' : play.caught ? 'catch-high' : 'scoop');
  // Whoever dived gets straight up again, and if they caught it, with nobody to throw it
  // to, they are pleased with themselves.
  if (play.dived && rises) add(play.by, play.at + RISES_AFTER, 'get-up');
  if (play.dived && play.caught && !play.throws.some((thrown) => thrown.by === play.by)) {
    add(play.by, play.at + RISES_AFTER + LASTS['get-up'], 'fist-pump');
  }
  // A tag is a reach toward the runner as they go by, for a figure that knows how to reach.
  for (const tag of play.tags ?? []) add(tag.by, tag.at, knows.includes('reach') ? 'reach' : 'catch', tag.where);
  for (const thrown of play.throws) {
    add(thrown.by, thrown.leaves, 'throw', undefined, thrown.to);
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
    // What came to the arcade together, in one release of its figures: getting up, a throw
    // that goes the way a figure faces, a dive that carries, and a catcher's gear. Getting
    // up is the one of them a game can ask about.
    this.newer = knows.includes('get-up');
    this.players = new Map();
    this.moments = new WeakMap();
    this.taken = new WeakMap();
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
   * `jerseys`. The pitcher is a player the game has already. `crew` says who is at each
   * place, as somebody the arcade can draw, with the hand they throw with. A place with
   * nobody for it has a fielder made up here.
   */
  takeTheField(pitcher, element, laid = USUAL, shirt = SHIRT, jerseys = true, crew = {}) {
    this.leave();
    this.laid = laid;
    this.players.set('pitcher', { name: 'pitcher', figure: pitcher, element, own: false, glide: new Glide() });
    Object.keys(laid.positions)
      .filter((name) => name !== 'pitcher')
      .forEach((name, nth) => {
        const who = crew[name];
        const figure = this.figureOf(who);
        // One of the kids wears what they wear, under their side's shirt. Somebody who
        // comes with what they `wears` is in that, which can be nothing but their own clothes.
        const made = { ...dressed(nth, shirt), ...(jerseys ? {} : plainShirt(shirt)) };
        const sided = jerseys ? uniform(shirt, numberFor(who?.nickname)) : plainShirt(shirt);
        const worn = who ? (Object.hasOwn(who, 'wears') ? who.wears : sided) : made;
        // The catcher is in the gear, on an arcade that has it.
        const gear = name === 'catcher' && this.newer ? catchersGear(shirt, worn?.top?.number) : {};
        const all = { ...worn, ...gear };
        figure.wear?.(Object.keys(all).length > 0 ? all : null);
        figure.glove?.(true);
        const wrapped = document.createElement('div');
        wrapped.className = 'fielder';
        wrapped.dataset.plays = name;
        wrapped.append(figure.element);
        this.field.append(wrapped);
        this.players.set(name, { name, figure, element: wrapped, own: true, glide: new Glide(), lags: Math.random() * LAGS.theirs, hand: who?.throws });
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
      this.scene.forget?.(element);
    }
    this.players.clear();
  }

  /**
   * Everybody back where they stand before a pitch, standing easy. Whoever was down and
   * ready for a pitch that came to nothing stands up again. Anybody else is simply there.
   */
  home() {
    this.ballAt = undefined;
    this.fidgetsAt = undefined;
    this.easySince = undefined;
    for (const player of this.players.values()) {
      player.fidgets = undefined;
      // Whatever somebody felt about the last play is over with.
      if (player.feels) player.figure.mood?.(null);
      player.feels = undefined;
      const wasSet = player.doing === 'set';
      const moved = Boolean(player.doing) && !wasSet;
      player.spot = this.standingAt(player.name);
      player.doing = '';
      player.running = false;
      player.looks = undefined;
      player.wants = undefined;
      player.glide.rest();
      player.element.hidden = false;
      this.scene.stand(player.element, player.spot);
      player.figure.facing?.(facesAs(player.name));
      if (!player.own) void player.figure.play('idle');
      else if (wasSet || moved || !player.stood) this.easy(player, wasSet ? STANDS_EASY_MS : 0);
      player.stood = true;
    }
  }

  // Stands somebody the way they stand between pitches.
  easy(player, over) {
    // The hand they throw with is said once, and is theirs from then on.
    player.figure.pose?.(wayOf(player.name).easy, { over, ...(player.hand ? { hand: player.hand } : {}) });
  }

  // Does something `after` so many milliseconds, if whoever it is for is still `doing`
  // what they were: not once the ball has been hit, or the inning is over.
  later(player, doing, after, what) {
    setTimeout(() => {
      if (player.doing === doing && this.players.get(player.name) === player) what();
    }, after);
  }

  /**
   * The pitcher is about to throw: the fielders get ready, from `after` so many
   * milliseconds, each in a way and at a moment of their own.
   */
  getSet(after = 0) {
    for (const player of this.players.values()) {
      if (!player.own || player.doing) continue;
      const way = wayOf(player.name);
      player.doing = 'set';
      this.later(player, 'set', after + way.sets + player.lags + Math.random() * LAGS.each, () => {
        const ready = () => {
          if (way.rocks) void player.figure.play(way.ready, { over: way.takes, speed: way.rocks });
          else player.figure.pose?.(way.ready, { over: way.takes });
        };
        // Whoever was sitting in the grass gets up first.
        if (player.fidgets === 'sit' && this.newer) void player.figure.play('get-up').then(() => player.doing === 'set' && ready());
        else ready();
        player.fidgets = undefined;
      });
    }
  }

  /**
   * Between pitches somebody now and then does something of their own: an infielder claps
   * or hops, an outfielder waves, or sits down in the grass when the wait has been a long
   * one. Only ever one of them at a time, and only one who is standing easy. It is asked
   * every frame, and `now` is the time in milliseconds.
   */
  fidget(now) {
    this.easySince ??= now;
    this.fidgetsAt ??= now + FIDGETS.first + Math.random() * FIDGETS.orSo;
    if (now < this.fidgetsAt) return;
    this.fidgetsAt = now + FIDGETS.every + Math.random() * FIDGETS.orSo;
    const free = [...this.players.values()].filter((player) => player.own && !player.doing && player.name !== 'catcher');
    if (free.some((player) => player.fidgets)) return;
    const player = free[Math.floor(Math.random() * free.length)];
    if (!player) return;
    const ways = OUTFIELDERS.includes(player.name) ? ['wave', 'jump', ...(now - this.easySince > FIDGETS.sitsAfter ? ['sit', 'sit'] : [])] : ['clap', 'jump'];
    const what = ways[Math.floor(Math.random() * ways.length)];
    player.fidgets = what;
    // Then as they were, unless the pitch has come in the meantime.
    const done = () => {
      if (player.fidgets !== what || player.doing) return;
      player.fidgets = undefined;
      this.easy(player, 320);
    };
    // One who sits stays sat, until the pitcher starts to throw.
    if (what === 'sit') void player.figure.play('sit');
    else if (what === 'clap') {
      void player.figure.play('clap', { loop: true });
      setTimeout(done, FIDGETS.claps);
    } else void player.figure.play(what).then(done);
  }

  /** As they were again, when nothing came of the pitch: not all at the same moment. */
  standEasy() {
    this.easySince = undefined;
    for (const player of this.players.values()) {
      if (player.doing !== 'set') continue;
      player.doing = '';
      this.later(player, '', Math.random() * EASES_WITHIN, () => this.easy(player, STANDS_EASY_MS));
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
      // Each sets off a moment after the one before, and nobody starts or stops all at once.
      const share = (gone) => Math.min(1, Math.max(0, gone - ((nth * 7) % 5) * JOGS_APART) / far);
      const ahead = share(feet + AHEAD * JOGS);
      const at = player.glide.to({ x: from.x + (to.x - from.x) * ahead, z: from.z + (to.z - from.z) * ahead }, feet / JOGS);
      player.spot = this.onTheGround(at);
      this.scene.stand(player.element, player.spot);
      // Nobody is seen sitting on a bench: only on the way to one, or from it.
      const there = share(feet) >= 1;
      player.element.hidden = there && !coming;
      player.running = player.glide.speed > (player.running ? STOPS_UNDER : RUNS_OVER);
      if (player.running) {
        const way = this.wayTo(player.spot, to);
        this.does(player, `jogging ${way}`, (figure) => {
          figure.facing?.(way);
          void figure.play('run', { speed: JOG });
        });
      } else if (there || player.doing) {
        this.does(player, 'arrived', (figure) => {
          figure.facing?.(facesAs(player.name));
          if (player.own) this.easy(player, 240);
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
    const reaches = this.newer ? DIVE_REACHES.far : DIVE_REACHES.short;
    const back = (to === 'right' ? -1 : 1) * reaches;
    return { to, short: { x: across.x * back, z: across.z * back } };
  }

  // Where somebody the play has at a base stands. Whoever is there for the ball has a foot
  // on the base: it is how a runner is put out. Anybody else stands beside it, since the
  // base is the runner's, and two people on one spot are one muddle in the picture. Either
  // way it is on the side the runner doesn't come in from: across home from third, and
  // inside first, which a batter runs on past. A second fielder beside the same base
  // stands behind the first, and `there` keeps count.
  atTheBag(spot, touching, there) {
    const base = this.laid.around.slice(0, 4).findIndex((each) => Math.hypot(each.x - spot.x, each.z - spot.z) < ON_THE_BAG);
    if (base < 0) return spot;
    const side = base === 0 ? 1 : -1;
    if (touching) return { ...spot, x: spot.x + side * FOOT_ON_THE_BAG };
    const [across, back] = BESIDE_THE_BAG[Math.min(there[base], BESIDE_THE_BAG.length - 1)];
    there[base] += 1;
    return { ...spot, x: spot.x + side * across, z: spot.z + back };
  }

  // Whether somebody is at a base for the ball just now: a throw is on its way to them
  // there, or they have only just taken it, or they have run the ball there themselves.
  touches(player, play, legs, mine, seconds) {
    if (mine.some((moment) => moment.from && seconds >= moment.at - COMES_TO_THE_BAG && seconds <= moment.at + STEPS_OFF_AFTER)) return true;
    const has = play.by && seconds >= play.at ? (play.throws.findLast((each) => seconds >= each.arrives)?.takes ?? play.by) : undefined;
    const leg = legs.findLast((each) => (each.from ?? REACTS) <= seconds + AHEAD);
    return has === player.name && Boolean(leg) && seconds <= leg.by + STEPS_OFF_AFTER;
  }

  // How far short of where the play has them somebody who dives is, at each moment: a
  // little more all the way to the ball, and then, as they get up, not at all. Getting up
  // brings a figure back over its feet, so by then the feet are where the dive ended.
  shortBy(play, dive, seconds) {
    const there = Math.min(1, seconds / Math.max(0.01, play.at));
    const share = there * (1 - smooth((seconds - play.at - RISES_AFTER) / UP_TAKES));
    return { x: dive.short.x * share, z: dive.short.z * share };
  }

  // Which way somebody with nothing else to do is turned: toward the ball, once it has been
  // that way from them for a moment. Without the wait they would be for ever turning.
  looksTo(player, seconds) {
    player.looks ??= facesAs(player.name);
    const ball = this.ballAt;
    if (!ball || Math.hypot(ball.x - player.spot.x, ball.z - player.spot.z) < WORTH_A_LOOK) return player.looks;
    const way = this.wayTo(player.spot, { x: ball.x, z: ball.z });
    if (way !== player.wants) Object.assign(player, { wants: way, wantsSince: seconds });
    if (way !== player.looks && seconds - player.wantsSince >= TURNS_AFTER) player.looks = way;
    return player.looks;
  }

  // Which way somebody faces for a moment of a play that is theirs: the way they throw,
  // toward whoever threw to them, or the way they always do for a ball off the bat.
  facesFor(player, moment) {
    // Only a figure that throws the way it faces turns to throw.
    if (moment.move === 'throw' && moment.to && this.newer) return this.wayTo(player.spot, moment.to);
    if ((moment.move === 'catch' || moment.move === 'scoop') && moment.from) return this.wayTo(player.spot, moment.from);
    return facesAs(player.name);
  }

  /**
   * Shows a play as it stands `seconds` after the ball was hit: every fielder where they
   * have got to, running, fielding, throwing or taking a throw. It answers where the ball
   * is once one of them has it, in a glove, in a hand or on its way between two of them.
   * Before that it is still in flight, and the answer is nothing, as it is all the way for
   * a ball over the fence.
   */
  show(play, seconds, flying) {
    if (!play.legs) return undefined;
    if (!this.moments.has(play)) {
      this.moments.set(play, momentsOf(play, this.knows));
      this.dives.set(play, this.diveFor(play));
      // A ball over the fence is nobody's to field, and everybody takes it their own way.
      this.taken.set(play, !play.by && play.bases === 4 ? takenBy(play, [...this.players.keys()]) : new Map());
    }
    const dive = this.dives.get(play);
    const taken = this.taken.get(play);
    const atEachBase = [0, 0, 0, 0];
    for (const player of this.players.values()) {
      const legs = play.legs[player.name];
      const mine = this.moments.get(play).get(player.name) ?? [];
      const nth = mine.findLastIndex((moment) => seconds >= moment.at - MOMENT[moment.move]);
      const now = mine[nth];
      const busy = Boolean(now) && seconds <= now.at - MOMENT[now.move] + LASTS[now.move];
      if (legs) {
        // They are drawn toward where the play has them a moment from now, so they gather
        // speed, slow as they get there, and are there on time.
        const touching = this.touches(player, play, legs, mine, seconds);
        const at = player.glide.to(this.atTheBag(onTheWay(this.standingAt(player.name), legs, seconds + AHEAD), touching, atEachBase), seconds);
        // Whoever is going to dive leaves the ground short of the ball.
        const short = dive && player.name === play.by ? this.shortBy(play, dive, seconds) : { x: 0, z: 0 };
        player.spot = this.onTheGround({ x: at.x + short.x, z: at.z + short.z });
        this.scene.stand(player.element, player.spot);
        player.running = player.glide.speed > (player.running ? STOPS_UNDER : RUNS_OVER);
      }
      if (busy) {
        this.does(player, `moment ${nth}`, (figure) => {
          figure.facing?.(this.facesFor(player, now));
          // A dive is toward the ball, and a reach is toward where the throw is from.
          const to = now.move === 'dive' ? dive.to : now.move === 'reach' ? (now.from.x < player.spot.x ? 'left' : 'right') : undefined;
          // Whoever has something to do next goes straight on to it: getting up after a
          // dive, or throwing the ball, which until then they keep at their chest, where
          // the catch left it. Anybody else stands easy.
          const next = ['throw', 'get-up', 'fist-pump'].includes(mine[nth + 1]?.move) ? undefined : 'idle';
          void figure.play(now.move, { ...(next ? { next } : {}), ...(to ? { to } : {}) });
        });
      } else if (player.running) {
        // They run the way they are going: sideways across the picture, or with their
        // back or their front to the camera when it is straight out or straight in.
        const way = this.wayTo(player.spot, player.glide.heading);
        this.does(player, `running ${way}`, (figure) => {
          figure.facing?.(way);
          void figure.play('run');
        });
      } else if (taken.has(player.name) && seconds >= taken.get(player.name).at) {
        // It is gone: they turn back from it, or stand and watch it, each in their own way.
        const took = taken.get(player.name);
        this.does(player, `takes it with ${took.how}`, (figure) => {
          player.feels = took.feels;
          figure.mood?.(took.feels ?? null);
          figure.facing?.(took.watches ? this.looksTo(player, seconds) : 'front');
          if (took.watches) figure.pose?.('idle', { over: TURNS_TO_LOOK_MS });
          else took.does(figure);
        });
      } else if (now && mine[nth + 1]) {
        // Still, with something to do next: as they are, and if that is to throw the ball
        // they have it at their chest.
      } else if ((!player.doing || player.doing === 'set') && (seconds < REACTS || legs?.some((leg) => seconds < (leg.from ?? REACTS)))) {
        // Nobody has moved yet, or this one hasn't and is waiting to: as they are, down
        // and ready.
      } else if (player.doing !== `moment ${nth}` || !now || seconds > now.at - MOMENT[now.move] + LASTS[now.move] + SETTLES) {
        // Whoever went back for a ball that is over the fence watches it go. Anybody else
        // with nothing to do turns to watch the ball, wherever it is.
        const watching = play.watches === player.name;
        const way = watching ? 'away' : this.looksTo(player, seconds);
        this.does(player, `${watching ? 'watching' : 'standing'} ${way}`, (figure) => {
          figure.facing?.(way);
          if (watching) void figure.play('slump');
          else if (player.own) figure.pose?.('idle', { over: TURNS_TO_LOOK_MS });
          else void figure.play('idle');
        });
      }
    }
    const ball = this.ballIn(play, seconds);
    this.ballAt = ball ?? flying;
    return ball;
  }

  // Where the ball is once a fielder has it: in a glove, in a hand, or on its way between
  // two of them. Nothing before that.
  ballIn(play, seconds) {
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
