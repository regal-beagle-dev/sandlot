// Who plays where. Each position has a way of being good at it, a level that is good enough,
// and how much it is worth to have somebody good there. Short and centre want range and
// speed and are worth the most. First base only wants a glove. A pitcher is anybody whose
// four pitching stats are good enough between them.
//
// A kid's stats are whole numbers from 1 to 5, as roster.js has them.

/** The places in the field, by what field.js calls them, in the order they are filled. */
export const POSITIONS = [
  { at: 'centre', short: 'CF', suits: (s) => (2 * s.defense + 2 * s.speed + s.fielding) / 5, needs: 3.8, worth: 0 },
  { at: 'short', short: 'SS', suits: (s) => (2 * s.defense + 1.5 * s.speed + 1.5 * s.fielding) / 5, needs: 3.8, worth: 0 },
  { at: 'catcher', short: 'C', suits: (s) => (2 * s.fielding + s.velocity) / 3, needs: 3, worth: -0.5 },
  { at: 'second', short: '2B', suits: (s) => (2 * s.fielding + s.defense + s.speed) / 4, needs: 3, worth: -0.4 },
  { at: 'third', short: '3B', suits: (s) => (2 * s.fielding + s.defense + s.velocity) / 4, needs: 3, worth: -0.4 },
  { at: 'right', short: 'RF', suits: (s) => (s.defense + s.speed + s.velocity) / 3, needs: 2.6, worth: -0.8 },
  { at: 'left', short: 'LF', suits: (s) => (s.defense + s.speed) / 2, needs: 2.2, worth: -1.2 },
  { at: 'first', short: '1B', suits: (s) => s.fielding, needs: 3, worth: -2 },
];
const PITCHES = { suits: (s) => (s.pitching + s.control + s.velocity + s.break) / 4, needs: 2.75 };
// Somebody who is good enough nowhere goes where the fewest balls are hit.
const OUT_OF_THE_WAY = 'LF';

/** How good a set of stats is on the mound, and whether that is good enough to pitch. */
export const onTheMound = (stats) => PITCHES.suits(stats);
export const canPitch = (stats) => PITCHES.suits(stats) >= PITCHES.needs;

// How far short of good enough somebody can be and still not be out of place.
const NEARLY = 0.8;
const wanted = (place) => (place === 'pitcher' ? PITCHES : POSITIONS.find((each) => each.at === place));

/** How good a set of stats is at a place in the field, by what field.js calls it, from 1 to 5. */
export const suited = (place, stats) => wanted(place)?.suits(stats) ?? 0;

/**
 * How well a set of stats suits a place in the field: `good`, `fair` for somebody who is
 * nearly good enough, or `poor`.
 */
export function fits(place, stats) {
  const position = wanted(place);
  if (!position) return 'poor';
  const suits = position.suits(stats);
  return suits >= position.needs ? 'good' : suits >= position.needs - NEARLY ? 'fair' : 'poor';
}

/** The one or two positions somebody is best at, by their short names: pitcher first, for one who can. */
export function bestAt(stats) {
  const field = POSITIONS.filter((position) => position.suits(stats) >= position.needs)
    .sort((a, b) => b.suits(stats) + b.worth - (a.suits(stats) + a.worth))
    .map((position) => position.short);
  const best = [...(canPitch(stats) ? ['P'] : []), ...field].slice(0, 2);
  return best.length > 0 ? best : [OUT_OF_THE_WAY];
}

// Whoever of some kids is best at something, and the rest of them.
function taken(kids, good) {
  const best = kids.reduce((top, kid) => (good(kid.stats) > good(top.stats) ? kid : top), kids[0]);
  return [best, kids.filter((kid) => kid !== best)];
}

/**
 * Some kids put out in the field: who is at each place, by what field.js calls it. The
 * best of them on the mound pitches, unless there is a `pitcher` already, and then every
 * other place is filled in turn, the ones worth most first, by whoever is left that suits
 * it best. With too few of them the last places are left empty.
 */
export function inTheField(kids, { pitcher = false } = {}) {
  const field = {};
  let left = [...kids];
  if (!pitcher && left.length > 0) [field.pitcher, left] = taken(left, onTheMound);
  for (const position of POSITIONS) {
    if (left.length === 0) break;
    [field[position.at], left] = taken(left, position.suits);
  }
  return field;
}

/**
 * The order some kids bat in: whoever gets on base and runs goes first, the best hitters
 * follow, the one who hits it furthest of the rest bats fourth, and the others come after,
 * the better hitters sooner.
 */
export function battingOrder(kids) {
  if (kids.length < 2) return [...kids];
  const [first, others] = taken(kids, (s) => s.contact + s.speed);
  const byHitting = [...others].sort((a, b) => b.stats.contact + b.stats.power - (a.stats.contact + a.stats.power));
  const [second, third, ...rest] = byHitting;
  if (rest.length === 0) return [first, second, third].filter(Boolean);
  const [fourth, last] = taken(rest, (s) => s.power);
  return [first, second, third, fourth, ...last];
}
