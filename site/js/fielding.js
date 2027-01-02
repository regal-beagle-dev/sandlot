// Fielders, who play by themselves: who gets to a ball that is hit, whether it is caught,
// who covers each base, where the ball is thrown and thrown on, and how far every runner
// gets, the batter and whoever was on base.
//
// Nothing here is drawn. A play is worked out the moment the ball leaves the bat, as times
// and places, and the game then shows it happening.

import { USUAL } from './field.js';
import { RUNS } from './running.js';

/**
 * Where each fielder stands before a pitch on the usual field. Every field has its own, in
 * its `positions`. The catcher has home. The outfielders play in, the way children do, so a
 * ball hit over them is extra bases. A fielder can have `runs`, `throws` and `reacts` of
 * their own, in place of the usual.
 */
export const POSITIONS = USUAL.positions;
const OUTFIELD = ['left', 'centre', 'right'];

/** How fast a fielder runs, in feet a second, and how long before they start. */
export const FIELDER_RUNS = 14;
export const REACTS = 0.55;
/**
 * How fast a ball is thrown, in feet a second, and how long a fielder holds it first: an
 * outfielder longer, who has to come up with it and step into a long throw.
 */
export const THROWS = 52;
export const HOLDS = 0.85;
export const HOLDS_DEEP = 1.25;
/** How long someone who takes a throw has it before they throw it on. */
export const RELAYS = 0.4;
/** How far anybody throws. A ball with further to go is thrown twice, by way of a cutoff. */
export const ARM = 130;
const OUTS = 3;
// A ball no higher than this can be picked up or stopped as it goes by, in feet.
const WITHIN_REACH = 4.5;
// A ball in the air is caught this high, as it comes down.
const CAUGHT_AT = 4;
// How long after the ball is hit a batter is out of the box and running. One who has hit
// it over the fence stands and watches it go first.
const GETS_GOING = 0.3;
export const ADMIRES = 1;
// After a ball over the fence the catcher comes out in front of the plate, this far, so
// as not to be in the way of everybody coming home: from this long after it is hit, at a walk.
const OUT_IN_FRONT = { x: 0, z: 12 };
const STEPS_OUT = { after: 1.6, walks: 6 };
// A runner on base goes this long after a ball is hit on the ground, and this long after
// one in the air, which they watch first. With two out they go on anything.
const JUMPS = 0.25;
const WATCHES = 0.45;
// How long after a catch a runner who waited on their base sets off, and after a throw.
const TAGS_UP = 0.2;
const ON_THE_THROW = 0.1;
// A runner only tries for a base they don't have to if they would be there this long
// before they could be tagged. A fielder goes for the runner furthest round when as sure.
const SURE_BY = 0.3;
// A runner who didn't have to run has to be tagged, which takes this long once the ball
// is there. One who had to is out when the ball is.
const TAG_TAKES = 0.35;
// Whoever has the ball can tag a runner who has to run, as they go by on the way to the
// next base, when the ball can't be got to that base ahead of them: one who comes within
// this many feet. They can reach that far from where they lie after a dive. To go any
// further for it they have to be on their feet, and nobody goes more than a few steps:
// this many feet.
const TAGS_WITHIN = 3;
const STEPS_TO_A_TAG = 8;
// A throw is still made at a runner who will beat it by less than this, and from the
// outfield at one coming home who will beat it by less than this.
const WORTH_A_THROW = 1.1;
const WORTH_A_THROW_HOME = 1.8;
// A fielder dives for a ball they have run this far for: in the air, when they get under it
// with less than this to spare, and on the ground, when it is going by this fast across the
// way they are running. An outfielder has to have come a long way: a short run to a fly is
// only a catch. They are that much longer getting up to throw.
const DIVES_PAST = 12;
const DIVES_PAST_DEEP = 26;
const DIVES_WITHIN = 0.1;
const DIVES_AT = 30;
const GETS_UP = 0.3;
// Somebody who dived can throw from their knees, but can't run anywhere with the ball
// until they are back on their feet, which is this long after they have it.
const ON_THEIR_FEET = 1;
// Laid right out, an infielder stops a ball on the ground that is this much of a second
// past where they could run to. It is knocked down, not picked up, so they are longer
// again before they could throw it, and with nobody to be had they hold on to it.
const DIVE_GAINS = 0.2;
const KNOCKED_DOWN = 0.4;
// An outfielder who went back on a ball hit over them has to turn round with it.
const WENT_BACK = 15;
const TURNS_ROUND = 0.5;
// An outfielder who goes back for a ball that is over the fence pulls up this far short of it.
const SHORT_OF_THE_FENCE = 5;
// A throw to a base can be in the dirt, which whoever takes it has to dig out, or wide,
// which pulls them off the base: how often, and how long each costs before the base is
// touched. A fielder can have rates of their own, `low` and `wide`.
export const LOW = 0.1;
export const WIDE = 0.04;
const LOW_COSTS = 0.2;
const WIDE_COSTS = 0.75;
const PULLED_OFF = 4;
// A runner slides when they and the ball get to a base within this long of each other,
// and whoever takes the throw is at full stretch for it when it is closer still.
const CLOSE = 0.6;
const CLOSER = 0.35;

const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const part = (from, to, share) => ({ x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share });

/**
 * When a batter who runs `bases` of them gets there, in seconds after the ball is hit, on a
 * field whose bases are `apart` by so many feet.
 */
export const runnerAt = (bases, speed = RUNS, apart = USUAL.bases) => GETS_GOING + (bases * apart) / speed;

// When a runner gets to a base, or to the one they are going to, on bases so far apart.
const reachesOn = (apart) => (runner, base = runner.to) =>
  base > runner.from ? runner.sets + ((base - runner.from) * apart) / runner.speed : 0;

/**
 * A ball hit with nobody in the field, as in batting practice: a fair ball is a single, and
 * one over the fence is all four.
 */
export function alone(flight, { speed = RUNS, field = USUAL } = {}) {
  if (flight.kind === 'foul') return { bases: 0, foul: true, runners: [], calls: flight.lasts, ends: flight.lasts };
  const homer = flight.kind === 'homer';
  const batter = { from: 0, to: homer ? 4 : 1, speed, sets: homer ? ADMIRES : GETS_GOING };
  return { bases: batter.to, runners: [batter], calls: flight.lasts, ends: Math.max(flight.lasts, reachesOn(field.bases)(batter)) };
}

/**
 * What the fielders make of a hit. `flight` is the ball's, from flight.js. `on` is who is on
 * first, second and third, `outs` how many are out already, `speed` how fast the batter
 * runs, and `field` the one it is played on, whose `fielders` these are unless others are
 * given. A runner can be anything with a `speed` of their own, or just `true`, and `who` is
 * the same for the batter: whoever ends up on a base is that same thing in `on`. It answers:
 *
 * - `by`, who fields it, `at`, when they have it, and `where`, whether it was `caught`,
 *   whether they `dived` for it, and whether that only `stopped` it
 * - `muffed`, `low` or `wide`, when a throw that wasn't a good one let a runner off
 * - `covers`, who goes to each base, and `legs`, where every fielder who moves goes, by when
 * - `throws`, each one made: `by` whom, who `takes` it, `from` and `to`, when it `leaves`
 *   and `arrives`, the `base` it is for, whether it was `low` or `wide`, and whether the
 *   play it was for was `tight`
 * - `runners`, the lead one first: the base each is `from` and goes `to`, when each `sets`
 *   off and, for one who is caught out or tagged, `stops`, for one put `out`, the `base`,
 *   `when` and `how`, and `where` for one who was `tagged` on the way there, whether the
 *   play on them was `tight`, and whether they `slide` in for it
 * - `tags`, each one made on a runner between bases: `by` whom, `at` what moment and `where`
 * - `outs` made, `runs` scored, who is `on` afterward, and the `bases` the batter got
 * - `out`, how the batter was put out, and `hit`, whether they got on with nobody out
 * - `left`, how many were left on when it ended the inning
 * - `calls`, when it is plain what came of it, and `ends`, when everybody has stopped
 *
 * A ball over the fence or foul is nobody's: it has no fielder. `chance` gives a number from
 * 0 to 1 for each throw, and a small one is a bad throw. Without it every throw is good.
 */
export function played(flight, { on = [false, false, false], outs = 0, field = USUAL, fielders = field.positions, speed = RUNS, who = true, chance = () => 1 } = {}) {
  const BASES = field.bases;
  const AROUND = field.around;
  const reaches = reachesOn(BASES);
  if (flight.kind === 'foul') return { bases: 0, foul: true, runners: [], outs: 0, runs: 0, on, calls: flight.lasts, ends: flight.lasts };

  const batter = { from: 0, to: 1, who, speed, sets: GETS_GOING, forced: true };
  const quick = flight.kind === 'grounder' || outs === OUTS - 1;
  const runners = [3, 2, 1]
    .filter((base) => on[base - 1])
    .map((base) => {
      // A runner has to go when every base behind them is taken.
      const forced = on.slice(0, base - 1).every(Boolean);
      return { from: base, to: forced ? base + 1 : base, who: on[base - 1], speed: on[base - 1].speed ?? RUNS, sets: quick ? JUMPS : WATCHES, forced };
    });
  runners.push(batter);

  // What came of it, from where the runners ended up.
  const settled = (play) => {
    const put = runners.filter((runner) => runner.out);
    const over = outs + put.length >= OUTS;
    const home = runners.filter((runner) => !runner.out && runner.to === 4);
    return {
      ...play,
      runners,
      outs: put.length,
      // Nothing scores on a play that ends the inning with a catch or a force.
      runs: over ? 0 : home.length,
      on: [1, 2, 3].map((base) => (!over && runners.find((runner) => !runner.out && runner.to === base)?.who) || false),
      // Whoever wasn't out when the inning ended was left on, wherever they had got to.
      left: over ? runners.length - put.length : 0,
      bases: batter.out ? 0 : batter.to,
      ...(batter.out ? { out: batter.out.how } : {}),
      hit: !batter.out && put.length === 0,
      ends: over ? play.calls : Math.max(play.calls, ...runners.map((runner) => Math.min(reaches(runner), runner.stops ?? 99) + 0.2)),
    };
  };

  const names = Object.keys(fielders);
  const runs = (name) => fielders[name].runs ?? FIELDER_RUNS;
  const arm = (name) => fielders[name].throws ?? THROWS;
  const reacts = (name) => fielders[name].reacts ?? REACTS;
  const getsTo = (name, spot) => reacts(name) + apart(fielders[name], spot) / runs(name);
  const nearest = (spot, among = names) => [...among].sort((a, b) => apart(fielders[a], spot) - apart(fielders[b], spot))[0];

  if (flight.kind === 'homer') {
    for (const runner of runners) runner.to = 4;
    batter.sets = ADMIRES;
    // The outfielder it goes over runs back for it as far as the fence, and watches it go.
    let when = 0;
    while (when < flight.lasts && Math.hypot(flight.at(when).x, flight.at(when).z) < field.fenceAt((Math.atan2(flight.at(when).x, flight.at(when).z) * 180) / Math.PI).far) when += 0.05;
    const over = flight.at(when);
    const far = Math.hypot(over.x, over.z) || 1;
    const pullsUp = { x: (over.x / far) * (far - SHORT_OF_THE_FENCE), z: (over.z / far) * (far - SHORT_OF_THE_FENCE) };
    const chases = nearest(pullsUp, OUTFIELD.filter((name) => name in fielders));
    const legs = chases ? { [chases]: [{ to: pullsUp, by: getsTo(chases, pullsUp) }] } : {};
    if (fielders.catcher) {
      legs.catcher = [{ to: OUT_IN_FRONT, from: STEPS_OUT.after, by: STEPS_OUT.after + apart(fielders.catcher, OUT_IN_FRONT) / STEPS_OUT.walks }];
    }
    return settled({ calls: flight.lasts, legs, ...(chases ? { watches: chases } : {}) });
  }

  let got;
  // In the air: whoever can be under it soonest, if anybody can be there as it comes down.
  // A ball that has come off the fence first is not caught: it is only picked up.
  const offTheFence = flight.off !== undefined;
  if (flight.kind !== 'grounder' && !offTheFence) {
    let when = flight.downAfter;
    while (when > 0 && flight.at(when).y < CAUGHT_AT) when -= 0.02;
    const ball = flight.at(when);
    const under = { x: ball.x, z: ball.z };
    const soonest = [...names].sort((a, b) => getsTo(a, under) - getsTo(b, under))[0];
    if (when > 0 && getsTo(soonest, under) <= when) got = { by: soonest, at: when, where: under, caught: true };
  }
  // On the ground: the first moment anybody can be where the ball is.
  const from = flight.kind === 'grounder' ? 0 : flight.downAfter;
  for (let when = from; when <= flight.lasts && !got; when += 0.05) {
    const ball = flight.at(when);
    if (ball.y > WITHIN_REACH) continue;
    const there = nearest(ball, names.filter((name) => getsTo(name, ball) <= when));
    if (there) got = { by: there, at: when, where: { x: ball.x, z: ball.z }, caught: false };
  }
  // A ball that was getting through the infield can be stopped by an infielder laid out
  // for it, while it is still going by.
  if (!got?.caught && (!got || OUTFIELD.includes(got.by))) {
    const infield = names.filter((name) => !OUTFIELD.includes(name) && name !== 'pitcher' && name !== 'catcher');
    for (let when = from; when < (got?.at ?? flight.lasts); when += 0.05) {
      const ball = flight.at(when);
      const next = flight.at(when + 0.05);
      if (ball.y > WITHIN_REACH || Math.hypot(next.x - ball.x, next.z - ball.z) / 0.05 <= DIVES_AT) continue;
      const stretched = nearest(ball, infield.filter((name) => getsTo(name, ball) - DIVE_GAINS <= when));
      if (!stretched) continue;
      got = { by: stretched, at: when, where: { x: ball.x, z: ball.z }, caught: false, stopped: true };
      break;
    }
  }
  if (!got) {
    // It stopped before anybody got to it: the nearest one goes and gets it.
    const rests = { x: flight.rests.x, z: flight.rests.z };
    const goes = nearest(rests);
    got = { by: goes, at: Math.max(flight.lasts, getsTo(goes, rests)), where: rests, caught: false };
  }

  // At full stretch is a dive: a fly only just got under, or a ball on the ground cut off
  // by an infielder as it goes by.
  const ran = apart(fielders[got.by], got.where);
  const [was, will] = [flight.at(got.at - 0.03), flight.at(got.at + 0.03)];
  const going = { x: (will.x - was.x) / 0.06, z: (will.z - was.z) / 0.06 };
  const fast = Math.hypot(going.x, going.z);
  const along = ran > 0 && fast > 0 ? ((got.where.x - fielders[got.by].x) * going.x + (got.where.z - fielders[got.by].z) * going.z) / (ran * fast) : 1;
  const outThere = OUTFIELD.includes(got.by);
  const dived =
    got.stopped ||
    (got.caught
      ? ran > (outThere ? DIVES_PAST_DEEP : DIVES_PAST) && got.at - getsTo(got.by, got.where) < DIVES_WITHIN
      : ran > DIVES_PAST && !outThere && fast > DIVES_AT && Math.abs(along) < 0.5);
  // How long before whoever has it could throw it.
  const wentBack = outThere && !got.caught && Math.hypot(got.where.x, got.where.z) > Math.hypot(fielders[got.by].x, fielders[got.by].z) + WENT_BACK;
  const holds = (outThere ? HOLDS_DEEP : HOLDS) + (dived ? GETS_UP : 0) + (got.stopped ? KNOCKED_DOWN : 0) + (wentBack ? TURNS_ROUND : 0);

  // Who goes where. With the ball in the outfield, the middle infielder on that side goes
  // out to meet the throw and the other one takes second. Home is the catcher's. With no
  // catcher, or when the catcher has the ball, it is the pitcher's when anybody might come
  // home, or the third baseman's when the pitcher has the ball too, and then the
  // shortstop has third.
  const deep = OUTFIELD.includes(got.by);
  const spoken = new Set([got.by]);
  const one = (...asked) => {
    const name = asked.find((each) => each in fielders && !spoken.has(each));
    if (name) spoken.add(name);
    return name;
  };
  const [near, other] = got.where.x < 0 ? ['short', 'second'] : ['second', 'short'];
  const cut = deep ? one(near, other) : undefined;
  const covers = {};
  covers[4] = one('catcher') ?? (deep || on[1] || on[2] ? one('pitcher', 'third') : undefined);
  covers[1] = one('first', 'second', 'pitcher');
  covers[3] = one('third', 'short');
  covers[2] = one(other, near);

  // How the ball gets from whoever has it to a base: carried there, thrown to whoever
  // covers it, or thrown twice by way of the cutoff. A throw waits for somebody to take it,
  // and whoever is down on the ground is up before they carry it anywhere.
  const sent = (holder, base) => {
    const bag = AROUND[base];
    const far = apart(holder.where, bag);
    const sets = holder.since + (holder.down ?? 0);
    const carried = { base, takes: holder.name, arrives: sets + far / runs(holder.name), throws: [], since: sets };
    const cover = covers[base];
    if (!cover || cover === holder.name) return carried;
    const there = getsTo(cover, bag);
    const ready = holder.since + holder.hold;
    let thrown;
    if (far > ARM && cut && cut !== holder.name && cut !== cover) {
      const first = Math.max(far - ARM, Math.min(ARM, far / 2));
      const between = part(holder.where, bag, first / far);
      const relayed = Math.max(ready + first / arm(holder.name), getsTo(cut, between));
      const second = (far - first) / arm(cut);
      const arrives = Math.max(relayed + RELAYS + second, there);
      thrown = {
        base,
        takes: cover,
        arrives,
        throws: [
          { by: holder.name, takes: cut, from: holder.where, to: between, leaves: relayed - first / arm(holder.name), arrives: relayed },
          { by: cut, takes: cover, from: between, to: bag, base, leaves: arrives - second, arrives },
        ],
      };
    } else {
      const takes = far / arm(holder.name);
      const arrives = Math.max(ready + takes, there);
      thrown = { base, takes: cover, arrives, throws: [{ by: holder.name, takes: cover, from: holder.where, to: bag, base, leaves: arrives - takes, arrives }] };
    }
    return thrown.arrives < carried.arrives ? thrown : carried;
  };
  // A tag on a runner who has to run, as they go by: at the first spot on their way to the
  // next base where whoever has the ball can be waiting for them, an arm's length off it.
  const tagged = (holder, runner) => {
    const [from, to] = [AROUND[runner.from], AROUND[runner.to]];
    const up = holder.since + (holder.down ?? 0);
    for (let share = 0.05; share <= 0.95; share += 0.025) {
      const spot = part(from, to, share);
      const passes = runner.sets + (share * BASES) / runner.speed;
      const far = apart(holder.where, spot);
      if (far > TAGS_WITHIN + STEPS_TO_A_TAG) continue;
      const there = far <= TAGS_WITHIN ? holder.since : up + (far - TAGS_WITHIN) / runs(holder.name);
      if (there > passes) continue;
      const stands = far <= TAGS_WITHIN ? holder.where : part(holder.where, spot, (far - TAGS_WITHIN) / far);
      return { base: runner.to, takes: holder.name, arrives: passes, throws: [], since: up, up, tag: spot, stands, there };
    }
    return undefined;
  };
  // How a runner who has to run is gone for: at the base ahead of them, when the ball can
  // be there first. When it can't, and they are going to come right by whoever has it,
  // they are tagged instead.
  const toGet = (holder, runner) => {
    const way = sent(holder, runner.to);
    if (reaches(runner) > way.arrives) return way;
    return tagged(holder, runner) ?? way;
  };
  // Whoever tagged somebody from the ground is still down for as long as they were going to be.
  const having = (way) => ({ name: way.takes, where: way.stands ?? AROUND[way.base], since: way.arrives, hold: RELAYS, down: Math.max(0, (way.up ?? 0) - way.arrives) });
  // Whether a runner is sure of a base they don't have to go to, setting off when they do.
  const sureOf = (runner, base, holder, sets = runner.sets) =>
    sets + ((base - runner.from) * BASES) / runner.speed + SURE_BY < sent(holder, base).arrives + TAG_TAKES;
  const chanceAt = (holder, runner) => {
    const way = toGet(holder, runner);
    return { runner, way, by: reaches(runner) - way.arrives };
  };
  // Puts a runner out, the way the ball got there ahead of them. One who is tagged stops there.
  const putOut = (runner, way) => {
    runner.out = { base: way.base, when: way.arrives, how: way.tag ? 'tagged' : runner === batter ? 'thrown' : 'forced', ...(way.tag ? { where: way.tag } : {}) };
    if (way.tag) runner.stops = way.arrives;
  };
  const most = (some, worth) => some.reduce((best, each) => (worth(each) > worth(best) ? each : best));

  // The outs to go for on runners who have to run, each one behind the last. With one out
  // left to get it is the routine one: the batter at first when that is sure, and
  // otherwise the surest there is. With more, it is as many as there are, and between as
  // many, the way that gives the best chance of one more behind it: the nearest force and
  // then first, which is a double play by the book.
  const planned = (holder, forced, room) => {
    const firsts = forced.map((runner, nth) => ({ ...chanceAt(holder, runner), nth })).filter((each) => each.by > 0);
    if (firsts.length === 0) return [];
    if (room === 1) return [firsts.find((each) => each.runner === batter && each.by >= SURE_BY) ?? most(firsts, (each) => each.by)];
    const ways = firsts.map((first) => {
      const behind = forced.slice(first.nth + 1);
      const then = having(first.way);
      const next = Math.max(-50, ...behind.map((runner) => chanceAt(then, runner).by));
      return { outs: [first, ...planned(then, behind, room - 1)], next };
    });
    return most(ways, (way) => way.outs.length * 100 + way.next).outs;
  };

  const first = { name: got.by, where: got.where, since: got.at, hold: holds, down: dived ? ON_THEIR_FEET : 0 };
  let holder = first;
  const ways = [];
  let muffed;
  // Makes a throw, or a run to a base, and whoever took it has the ball. A throw to a base
  // can be a bad one, which is that much later getting the base touched.
  const goes = (way) => {
    const thrown = way.throws.at(-1);
    if (thrown) {
      const roll = chance();
      const wide = fielders[thrown.by].wide ?? WIDE;
      const low = fielders[thrown.by].low ?? LOW;
      if (roll < wide) Object.assign(thrown, { wide: true });
      else if (roll < wide + low) Object.assign(thrown, { low: true });
      way.arrives += thrown.wide ? WIDE_COSTS : thrown.low ? LOW_COSTS : 0;
    }
    ways.push(way);
    holder = having(way);
    return way;
  };
  const free = (base, runner) => base === 4 || !runners.some((each) => each !== runner && !each.out && each.to === base);
  const room = OUTS - outs;

  if (got.caught) {
    // The batter runs until it is caught, and no further.
    batter.out = { base: 0, when: got.at, how: 'caught' };
    batter.stops = got.at;
    for (const runner of runners) if (runner !== batter) runner.to = runner.from;
    if (room > 1) {
      // Whoever was on base can go once it is caught, and does when sure of the next one.
      const waited = runners.filter((runner) => runner !== batter);
      for (const runner of waited) {
        const next = runner.from + 1;
        const sets = got.at + TAGS_UP;
        if (free(next, runner) && sureOf(runner, next, first, sets)) Object.assign(runner, { sets, to: next });
      }
      // The throw is for whoever went, or comes in ahead of the runner furthest round.
      const went = waited.find((runner) => runner.to > runner.from);
      const lead = waited.find((runner) => runner.to < 4);
      if (went) goes(sent(first, went.to));
      else if (lead && deep) goes(sent(first, lead.to + 1));
    }
  } else {
    const forced = runners.filter((runner) => runner.forced);
    // Each out that was planned is gone for in turn, from wherever the ball has got to. A
    // bad throw on the way can let the runner off, and what was to follow with them.
    let gone = 0;
    let last;
    for (const { runner } of planned(first, forced, room)) {
      const way = goes(toGet(holder, runner));
      gone += 1;
      last = runner;
      if (reaches(runner) > way.arrives) putOut(runner, way);
      else {
        muffed = way.throws.at(-1)?.wide ? 'wide' : 'low';
        break;
      }
    }
    const made = runners.filter((runner) => runner.out).length;
    // One more throw, at whoever behind the last one gone for might yet be beaten. From
    // the outfield it is only worth it with one out made already.
    if (!muffed && made < room && (made > 0 || !deep)) {
      const left = forced.filter((runner) => !runner.out && (!last || runner.from < last.from));
      const closest = left.map((runner) => chanceAt(holder, runner)).sort((a, b) => b.by - a.by)[0];
      if (closest && closest.by > -WORTH_A_THROW) {
        const way = goes(toGet(holder, closest.runner));
        if (reaches(closest.runner) > way.arrives) putOut(closest.runner, way);
      }
    }

    if (ways.length > 0) {
      // A play in the infield. A runner who doesn't have to go does when sure of the next
      // base: as the ball is hit, or once it has been thrown somewhere else. One on second
      // goes on a ball hit behind them, to the right side, where the play is to first.
      const thrown = ways.flatMap((way) => way.throws)[0];
      const after = (thrown?.leaves ?? ways.at(-1).arrives) + ON_THE_THROW;
      for (const runner of runners.filter((each) => !each.forced)) {
        const next = runner.from + 1;
        if (!free(next, runner)) continue;
        if (sureOf(runner, next, first) || (runner.from === 2 && got.where.x > 0)) runner.to = next;
        else if (sureOf(runner, next, holder, after)) Object.assign(runner, { sets: after, to: next });
      }
    } else {
      // Nobody to be had: everybody takes what bases they are sure of, never past the
      // runner ahead, and the ball comes in ahead of whoever is furthest round.
      runners.forEach((runner, nth) => {
        const ahead = runners[nth - 1];
        const most = ahead && ahead.to < 4 ? ahead.to - 1 : 4;
        while (runner.to < most && sureOf(runner, runner.to + 1, first)) runner.to += 1;
      });
      // From the outfield, with somebody on their way home who won't be there long before
      // the ball could be, it goes home for them, by way of the cutoff when it is a long
      // way: a play at the plate, though they were sure of beating it. The last of them is
      // the one to try for.
      const home = deep && covers[4] ? sent(first, 4).arrives : 0;
      const scoring = runners.findLast((runner) => runner.to === 4 && home - reaches(runner) < WORTH_A_THROW_HOME);
      // An infielder who was laid out to stop it just holds on to it.
      const lead = runners.find((runner) => runner.to < 4);
      if (!(got.stopped && !deep)) goes(sent(first, scoring ? 4 : lead ? lead.to + 1 : 2));
    }
  }

  // Where every fielder who moves goes, and by when: to the ball, to a base, out to meet a
  // throw, or over to back up whoever has gone for the ball.
  const legs = { [got.by]: [{ to: got.where, by: Math.min(got.at, getsTo(got.by, got.where)) }] };
  for (const [base, name] of Object.entries(covers)) if (name) legs[name] = [{ to: AROUND[base], by: getsTo(name, AROUND[base]) }];
  const throws = ways.flatMap((way) => way.throws);
  if (cut) {
    const meets = throws.find((thrown) => thrown.takes === cut)?.to ?? part(AROUND[2], got.where, 0.45);
    legs[cut] = [{ to: meets, by: getsTo(cut, meets) }];
  }
  for (const way of ways) {
    const bag = AROUND[way.base];
    const thrown = way.throws.at(-1);
    // Whoever tags a runner goes to where the runner will come by, and is waiting there.
    if (way.tag) legs[way.takes].push({ to: way.stands, from: way.since, by: Math.max(way.since + 0.05, way.there) });
    else if (!thrown) legs[way.takes].push({ to: bag, from: way.since, by: way.arrives });
    // A wide one pulls whoever takes it off the base, and they come back to touch it.
    else if (thrown.wide) {
      const far = apart(thrown.from, bag) || 1;
      const off = { x: bag.x + (-(bag.z - thrown.from.z) / far) * PULLED_OFF, z: bag.z + ((bag.x - thrown.from.x) / far) * PULLED_OFF };
      thrown.to = off;
      legs[way.takes].push({ to: off, from: thrown.arrives - 0.3, by: thrown.arrives }, { to: bag, from: thrown.arrives + 0.15, by: way.arrives });
    }
  }
  const behind = nearest(got.where, OUTFIELD.filter((name) => name in fielders && name !== got.by));
  if (behind) {
    const far = apart(fielders[behind], got.where);
    const backs = part(fielders[behind], got.where, Math.max(0, Math.min(0.6, (far - 14) / far)));
    legs[behind] = [{ to: backs, by: getsTo(behind, backs) }];
  }

  // A play is tight when the ball and the runner are at a base about together, and then
  // the runner slides in. Nobody slides into first.
  for (const runner of runners) {
    // One who is tagged on the way was never at the base to slide in to it.
    if (runner.out?.how === 'tagged') continue;
    const ball = ways.findLast((way) => way.base === runner.to)?.arrives;
    runner.tight = runner.to > runner.from && ball !== undefined && Math.abs(ball - reaches(runner)) < CLOSE;
    runner.slides = runner.tight && runner.to > 1;
    // Whoever takes a throw on a very tight one is at full stretch for it.
    const thrown = ways.findLast((way) => way.base === runner.to)?.throws.at(-1);
    if (thrown && runner.to > runner.from && Math.abs(ball - reaches(runner)) < CLOSER) thrown.tight = true;
  }

  // It is plain what came of it once the ball is in, and a batter who is safe is on first.
  const calls = Math.max(got.at, ...ways.map((way) => way.arrives), batter.out ? 0 : reaches(batter, 1)) + 0.3;
  const tags = ways.filter((way) => way.tag).map((way) => ({ by: way.takes, at: way.arrives, where: way.tag }));
  return settled({ by: got.by, at: got.at, where: got.where, caught: got.caught, dived, stopped: Boolean(got.stopped), ...(muffed ? { muffed } : {}), covers, legs, throws, tags, calls });
}

/**
 * Where a fielder is `seconds` after the ball was hit: from where they `stood`, along each
 * of their `legs` in turn, whether they are `moving`, and where they are `going` when they
 * are. The first leg starts once they have reacted, and any other when it says it is `from`.
 */
export function onTheWay(stood, legs, seconds, reacts = REACTS) {
  let spot = { x: stood.x, z: stood.z };
  let moving = false;
  let going;
  let since = reacts;
  for (const leg of legs) {
    const from = leg.from ?? since;
    if (seconds <= from) break;
    const share = Math.min(1, (seconds - from) / Math.max(0.01, leg.by - from));
    spot = part(spot, leg.to, share);
    moving = share < 1;
    if (moving) {
      going = leg.to;
      break;
    }
    since = leg.by;
  }
  return { x: spot.x, y: 0, z: spot.z, moving, ...(going ? { going } : {}) };
}
