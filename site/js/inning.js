// An inning at bat: the count, the outs, who is on base and the runs, and what each pitch
// does to them.

export const STRIKES_OUT = 3;
export const BALLS_WALK = 4;
export const OUTS = 3;
/** How many runs end an inning that has a run rule, before three outs do. */
export const RUN_RULE = 5;

/**
 * An inning nobody has batted in yet. `on` is who is on first, second and third. One with a
 * run rule is over at that many runs at `most`, if they come before three outs.
 */
export const begun = (most) => ({ balls: 0, strikes: 0, outs: 0, runs: 0, on: [false, false, false], hits: 0, homers: 0, longest: 0, ...(most ? { most } : {}) });

/**
 * How many were left on base in an inning that is over: whoever is still `on`, and
 * whoever the fielders said was `left` by the play that ended it.
 */
export const leftOn = (inning) => inning.on.filter(Boolean).length + (inning.left ?? 0);

/** Whether an inning is over: three outs, or as many runs as its run rule lets it have. */
export const over = (inning) => inning.outs >= OUTS || inning.runs >= (inning.most ?? Infinity);

const out = (inning) => ({ ...inning, balls: 0, strikes: 0, outs: inning.outs + 1 });

// Ball four: the batter takes first, and whoever is made to move up by that does. With
// the bases full, the one on third comes home.
function walked(inning, who) {
  const [first, second, third] = inning.on;
  const home = first && second && third ? 1 : 0;
  const room = (inning.most ?? Infinity) - inning.runs;
  return {
    ...inning,
    balls: 0,
    strikes: 0,
    on: [who, first || second, first && second ? second : third],
    runs: inning.runs + Math.min(home, room),
  };
}

/**
 * The inning after one pitch. `result` is what happened: `taken` or `missed` is a strike,
 * and a `foul` is a strike unless it would be the third. A `ball` is one, and the fourth
 * walks whoever is batting, `who`, to first. Anything else is a ball in play, as
 * the fielders made of it: the `outs` they got, the `runs` that scored, who is `on` now, how
 * many it `left` on if it ended the inning, and whether it was a `hit`, of how many `bases`
 * and how `far`. In an inning with a run rule the runs past it don't count, unless a home
 * run brought them in.
 */
export function after(inning, result) {
  if (over(inning)) return inning;
  if (result.what === 'taken' || result.what === 'missed') {
    return inning.strikes + 1 >= STRIKES_OUT ? out(inning) : { ...inning, strikes: inning.strikes + 1 };
  }
  if (result.what === 'foul') return { ...inning, strikes: Math.min(STRIKES_OUT - 1, inning.strikes + 1) };
  if (result.what === 'ball') return inning.balls + 1 >= BALLS_WALK ? walked(inning, result.who ?? true) : { ...inning, balls: inning.balls + 1 };

  const room = result.bases === 4 ? Infinity : (inning.most ?? Infinity) - inning.runs;
  return {
    ...inning,
    balls: 0,
    strikes: 0,
    outs: inning.outs + result.outs,
    on: result.on,
    left: result.left ?? 0,
    runs: inning.runs + Math.min(result.runs, room),
    hits: inning.hits + (result.hit ? 1 : 0),
    homers: inning.homers + (result.bases === 4 ? 1 : 0),
    longest: result.hit ? Math.max(inning.longest, result.far ?? 0) : inning.longest,
  };
}

const HITS = ['', 'Single', 'Double', 'Triple', 'Home run!'];
const BASE = ['', 'first', 'second', 'third', 'home'];
const AT = { first: 'first', second: 'second', short: 'shortstop', third: 'third', pitcher: 'the pitcher', catcher: 'the catcher', left: 'left field', centre: 'centre field', right: 'right field' };
const scored = (runs) => (runs > 1 ? `${runs} runs score` : runs === 1 ? 'A run scores' : '');
const MUFFED = { wide: 'A wide throw!', low: 'A throw in the dirt!' };

/**
 * What to say about a ball that was put in play: the call, and a few words under it. The
 * batter is the player's own unless `theirs` says it was somebody they were pitching to.
 * Somebody put out with a tag between bases is said to be tagged, and not out at a base.
 * `off` is what a hit came back off, such as `the barn roof`, when it came off anything.
 */
export function calledOut(play, far, theirs = false, off = '') {
  const who = AT[play.by] ?? 'a fielder';
  if (play.bases === 4) return { call: 'Home run!', says: play.runs > 1 ? scored(play.runs) : `${far} feet` };
  if (play.outs >= 3) return { call: 'Triple play!', says: 'Three outs' };
  if (play.outs === 2) return { call: 'Double play!', says: 'Two outs' };
  if (play.out === 'caught') return { call: 'Caught!', says: scored(play.runs) || `Out, by ${who}` };
  if (play.out === 'thrown') return { call: 'Out at first', says: scored(play.runs) || `Thrown out by ${who}` };
  if (play.out === 'tagged') return { call: 'Tagged out!', says: scored(play.runs) || 'On the way to first' };
  if (play.outs === 1) {
    const put = play.runners.find((runner) => runner.out);
    const call = put.out.how === 'tagged' ? 'Tagged out!' : `Out at ${BASE[put.out.base]}`;
    return { call, says: theirs ? 'The batter is safe at first' : 'You’re safe at first' };
  }
  return { call: HITS[play.bases], says: scored(play.runs) || MUFFED[play.muffed] || (off ? `Off ${off}` : 'Safe!') };
}
