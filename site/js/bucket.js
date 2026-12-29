// A bucket of balls: what batting practice counts, and what it says about each pitch.

export const USUAL_BALLS = 12;

/** A bucket nobody has hit from yet. */
export const fresh = (of = USUAL_BALLS) => ({ of, balls: 0, swings: 0, fair: 0, homers: 0, longest: 0 });

const FAIR = ['grounder', 'liner', 'fly', 'pop', 'homer'];

/**
 * The count after one more pitch. `outcome` is `taken` for a pitch nobody swung at,
 * `missed`, or a hit's own kind with how `far` it went.
 */
export function counted(tally, { outcome, far = 0 }) {
  const fair = FAIR.includes(outcome);
  return {
    ...tally,
    balls: tally.balls + 1,
    swings: tally.swings + (outcome === 'taken' ? 0 : 1),
    fair: tally.fair + (fair ? 1 : 0),
    homers: tally.homers + (outcome === 'homer' ? 1 : 0),
    longest: fair ? Math.max(tally.longest, far) : tally.longest,
  };
}

export const empty = (tally) => tally.balls >= tally.of;

const NAMES = {
  grounder: 'Ground ball',
  liner: 'Line drive',
  fly: 'Fly ball',
  pop: 'Pop-up',
  homer: 'Home run!',
  foul: 'Foul ball',
};

const WHY = {
  early: 'Too early',
  late: 'Too late',
  reach: 'Out of reach. Stand closer',
  close: 'Too close. Stand back',
};

const capital = (words) => words.charAt(0).toUpperCase() + words.slice(1);

/** What to say about a pitch: the call, and a few words under it. */
export function called({ outcome, far, timing, why }) {
  if (outcome === 'taken') return { call: 'Strike', says: 'Tap to swing' };
  if (outcome === 'missed') return { call: 'Swing and a miss', says: WHY[why] ?? '' };
  const timed = timing ? capital(timing) : '';
  if (outcome === 'foul' || outcome === 'pop') return { call: NAMES[outcome], says: timed };
  return { call: NAMES[outcome], says: `${far} feet${timed ? `. ${timed}` : ''}` };
}

/** A player's best, with this bucket counted in. */
export function bestWith(best, tally) {
  const was = best && typeof best === 'object' ? best : {};
  const most = (key) => Math.max(Number.isFinite(was[key]) ? was[key] : 0, tally[key]);
  return { fair: most('fair'), homers: most('homers'), longest: most('longest') };
}
