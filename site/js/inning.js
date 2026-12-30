// An inning at bat: the count, the outs, who is on base and the runs, and what each pitch
// does to them.

export const STRIKES_OUT = 3;
export const OUTS = 3;

/** An inning nobody has batted in yet. `on` is who is on first, second and third. */
export const begun = () => ({ strikes: 0, outs: 0, runs: 0, on: [false, false, false], hits: 0, homers: 0, longest: 0 });

export const over = (inning) => inning.outs >= OUTS;

const out = (inning) => ({ ...inning, strikes: 0, outs: inning.outs + 1 });

/**
 * The inning after one pitch. `result` is what happened: `taken` or `missed` is a strike, a
 * `foul` is a strike unless it would be the third, `out` is an out in the field, and `hit`
 * puts the batter on `bases` of them, with everyone already on moving up as many.
 */
export function after(inning, result) {
  if (over(inning)) return inning;
  if (result.what === 'taken' || result.what === 'missed') {
    return inning.strikes + 1 >= STRIKES_OUT ? out(inning) : { ...inning, strikes: inning.strikes + 1 };
  }
  if (result.what === 'foul') return { ...inning, strikes: Math.min(STRIKES_OUT - 1, inning.strikes + 1) };
  if (result.what === 'out') return out(inning);

  const bases = Math.min(4, Math.max(1, result.bases));
  // Where everyone ends up: the batter starts from nothing, and four bases is home.
  const ends = [0, ...inning.on.flatMap((is, base) => (is ? [base + 1] : []))].map((was) => was + bases);
  const on = [1, 2, 3].map((base) => ends.includes(base));
  return {
    ...inning,
    strikes: 0,
    on,
    runs: inning.runs + ends.filter((base) => base >= 4).length,
    hits: inning.hits + 1,
    homers: inning.homers + (bases === 4 ? 1 : 0),
    longest: Math.max(inning.longest, result.far ?? 0),
  };
}

const HITS = ['', 'Single', 'Double', 'Triple', 'Home run!'];
const AT = { first: 'first', second: 'second', short: 'shortstop', third: 'third', pitcher: 'the pitcher', left: 'left field', centre: 'centre field', right: 'right field' };

/** What to say about a ball that was put in play: the call, and a few words under it. */
export function calledOut(play, far) {
  if (play.out === 'caught') return { call: 'Caught!', says: `Out, by ${AT[play.by] ?? 'a fielder'}` };
  if (play.out === 'thrown') return { call: 'Out at first', says: `Thrown out by ${AT[play.by] ?? 'a fielder'}` };
  return { call: HITS[play.bases], says: play.bases === 4 ? `${far} feet` : 'Safe!' };
}
