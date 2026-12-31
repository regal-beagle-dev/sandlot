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
 * its `positions`. There is no catcher: the pitcher covers home. The outfielders play in,
 * the way children do, so a ball hit over them is extra bases. A fielder can have `runs`,
 * `throws` and `reacts` of their own, in place of the usual.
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
// How long after the ball is hit a batter is out of the box and running.
const GETS_GOING = 0.3;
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
// A throw is still made at a runner who will beat it by less than this.
const WORTH_A_THROW = 1.1;
// A fielder dives for a ball they have run this far for: in the air, when they get under it
// with less than this to spare, and on the ground, when it is going by this fast across the
// way they are running. They are that much longer getting up to throw.
const DIVES_PAST = 12;
const DIVES_WITHIN = 0.14;
const DIVES_AT = 30;
const GETS_UP = 0.5;
// A runner slides when they and the ball get to a base within this long of each other.
const CLOSE = 0.6;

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
  const batter = { from: 0, to: flight.kind === 'homer' ? 4 : 1, speed, sets: GETS_GOING };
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
 *   and whether they `dived` for it
 * - `covers`, who goes to each base, and `legs`, where every fielder who moves goes, by when
 * - `throws`, each one made: `by` whom, who `takes` it, `from` and `to`, when it `leaves`
 *   and `arrives`, and the `base` it is for
 * - `runners`, the lead one first: the base each is `from` and goes `to`, when each `sets`
 *   off and, for one who is caught out, `stops`, for one put `out`, the `base`, `when` and
 *   `how`, and whether each `slides` in, which they do when it is close
 * - `outs` made, `runs` scored, who is `on` afterward, and the `bases` the batter got
 * - `out`, how the batter was put out, and `hit`, whether they got on with nobody out
 * - `calls`, when it is plain what came of it, and `ends`, when everybody has stopped
 *
 * A ball over the fence or foul is nobody's: it has no fielder.
 */
export function played(flight, { on = [false, false, false], outs = 0, field = USUAL, fielders = field.positions, speed = RUNS, who = true } = {}) {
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
      bases: batter.out ? 0 : batter.to,
      ...(batter.out ? { out: batter.out.how } : {}),
      hit: !batter.out && put.length === 0,
      ends: over ? play.calls : Math.max(play.calls, ...runners.map((runner) => Math.min(reaches(runner), runner.stops ?? 99) + 0.2)),
    };
  };

  if (flight.kind === 'homer') {
    for (const runner of runners) runner.to = 4;
    return settled({ calls: flight.lasts });
  }

  const names = Object.keys(fielders);
  const runs = (name) => fielders[name].runs ?? FIELDER_RUNS;
  const arm = (name) => fielders[name].throws ?? THROWS;
  const reacts = (name) => fielders[name].reacts ?? REACTS;
  const getsTo = (name, spot) => reacts(name) + apart(fielders[name], spot) / runs(name);
  const nearest = (spot, among = names) => [...among].sort((a, b) => apart(fielders[a], spot) - apart(fielders[b], spot))[0];

  let got;
  // In the air: whoever can be under it soonest, if anybody can be there as it comes down.
  if (flight.kind !== 'grounder') {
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
  const dived =
    ran > DIVES_PAST &&
    (got.caught ? got.at - getsTo(got.by, got.where) < DIVES_WITHIN : !OUTFIELD.includes(got.by) && fast > DIVES_AT && Math.abs(along) < 0.5);

  // Who goes where. With the ball in the outfield, the middle infielder on that side goes
  // out to meet the throw and the other one takes second. Home is the pitcher's, when
  // anybody might come home, or the third baseman's when the pitcher has the ball, and
  // then the shortstop has third.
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
  if (deep || on[1] || on[2]) covers[4] = one('pitcher', 'third');
  covers[1] = one('first', 'second', 'pitcher');
  covers[3] = one('third', 'short');
  covers[2] = one(other, near);

  // How the ball gets from whoever has it to a base: carried there, thrown to whoever
  // covers it, or thrown twice by way of the cutoff. A throw waits for somebody to take it.
  const sent = (holder, base) => {
    const bag = AROUND[base];
    const far = apart(holder.where, bag);
    const carried = { base, takes: holder.name, arrives: holder.since + far / runs(holder.name), throws: [], since: holder.since };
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
  const having = (way) => ({ name: way.takes, where: AROUND[way.base], since: way.arrives, hold: RELAYS });
  // Whether a runner is sure of a base they don't have to go to, setting off when they do.
  const sureOf = (runner, base, holder, sets = runner.sets) =>
    sets + ((base - runner.from) * BASES) / runner.speed + SURE_BY < sent(holder, base).arrives + TAG_TAKES;
  const chance = (holder, runner) => {
    const way = sent(holder, runner.to);
    return { runner, way, by: reaches(runner) - way.arrives };
  };

  // The most outs to be had on runners who have to run, each one behind the last. Between
  // as many, the runner furthest round is the one to get, when it is sure.
  const keen = (outs) => (outs.length === 0 ? -1 : outs[0].by >= SURE_BY ? 10 + outs[0].runner.from : outs[0].by);
  const outsFrom = (holder, forced, room) => {
    let best = [];
    forced.forEach((runner, nth) => {
      const first = chance(holder, runner);
      if (first.by <= 0) return;
      const all = [first, ...(room > 1 ? outsFrom(having(first.way), forced.slice(nth + 1), room - 1) : [])];
      if (all.length > best.length || (all.length === best.length && keen(all) > keen(best))) best = all;
    });
    return best;
  };

  const first = { name: got.by, where: got.where, since: got.at, hold: (deep ? HOLDS_DEEP : HOLDS) + (dived ? GETS_UP : 0) };
  let holder = first;
  const ways = [];
  const goes = (way) => {
    ways.push(way);
    holder = having(way);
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
    const sure = outsFrom(first, forced, room);
    for (const { runner, way } of sure) {
      runner.out = { base: way.base, when: way.arrives, how: runner === batter ? 'thrown' : 'forced' };
      goes(way);
    }
    // One more throw, at whoever behind the last one out might yet be beaten. From the
    // outfield it is only worth it with one out made already.
    if (sure.length < room && (sure.length > 0 || !deep)) {
      const left = forced.filter((runner) => !runner.out && (sure.length === 0 || runner.from < sure.at(-1).runner.from));
      const closest = left.map((runner) => chance(holder, runner)).sort((a, b) => b.by - a.by)[0];
      if (closest && closest.by > -WORTH_A_THROW) goes(closest.way);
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
      const lead = runners.find((runner) => runner.to < 4);
      goes(sent(first, lead ? lead.to + 1 : 2));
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
  for (const way of ways) if (way.throws.length === 0) legs[way.takes].push({ to: AROUND[way.base], from: way.since, by: way.arrives });
  const behind = nearest(got.where, OUTFIELD.filter((name) => name in fielders && name !== got.by));
  if (behind) {
    const far = apart(fielders[behind], got.where);
    const backs = part(fielders[behind], got.where, Math.max(0, Math.min(0.6, (far - 14) / far)));
    legs[behind] = [{ to: backs, by: getsTo(behind, backs) }];
  }

  // Anybody the ball is at a base about when they are slides in. Nobody slides into first.
  for (const runner of runners) {
    const ball = ways.findLast((way) => way.base === runner.to)?.arrives;
    runner.slides = runner.to > Math.max(1, runner.from) && ball !== undefined && Math.abs(ball - reaches(runner)) < CLOSE;
  }

  // It is plain what came of it once the ball is in, and a batter who is safe is on first.
  const calls = Math.max(got.at, ...ways.map((way) => way.arrives), batter.out ? 0 : reaches(batter, 1)) + 0.3;
  return settled({ by: got.by, at: got.at, where: got.where, caught: got.caught, dived, covers, legs, throws, calls });
}

/**
 * Where a fielder is `seconds` after the ball was hit: from where they `stood`, along each
 * of their `legs` in turn, and whether they are `moving`. The first leg starts once they
 * have reacted, and any other when it says it is `from`.
 */
export function onTheWay(stood, legs, seconds, reacts = REACTS) {
  let spot = { x: stood.x, z: stood.z };
  let moving = false;
  let since = reacts;
  for (const leg of legs) {
    const from = leg.from ?? since;
    if (seconds <= from) break;
    const share = Math.min(1, (seconds - from) / Math.max(0.01, leg.by - from));
    spot = part(spot, leg.to, share);
    moving = share < 1;
    if (moving) break;
    since = leg.by;
  }
  return { x: spot.x, y: 0, z: spot.z, moving };
}
