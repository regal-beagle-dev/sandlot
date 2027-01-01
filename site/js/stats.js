// A player's stats: what each one is, how many points there are to place among them, and
// what a build does when the player hits, runs or pitches.
//
// Every stat is a whole number from 1 to 5. A player starts with 1 of each and has so many
// points to place. A stat at 3 plays the way the game does without stats, so a build that
// is 3 all round is nobody's advantage. A boost can take a stat past 5, as far as 7.

export const LEAST = 1;
export const MOST = 5;
export const BOOSTED = 7;
/** The level at which a stat changes nothing. */
export const USUAL = 3;
export const USUAL_POINTS = 15;
export const POINTS = { min: 5, max: 30 };

/**
 * The stats there are, in the order they are shown. `says` is what one does, for whoever is
 * placing points. One that is `soon` does nothing yet, and takes no points.
 */
export const STATS = [
  { key: 'contact', name: 'Hitting contact', says: 'More room to swing early or late' },
  { key: 'power', name: 'Hitting power', says: 'The ball goes further' },
  { key: 'speed', name: 'Speed', says: 'Faster round the bases' },
  { key: 'control', name: 'Pitching control', says: 'More green on the meter' },
  { key: 'velocity', name: 'Pitching velocity', says: 'Pitches get there sooner' },
  { key: 'break', name: 'Pitching break', says: 'Curves and changeups fool more batters' },
  { key: 'pitching', name: 'Pitching', says: 'More pitches before the arm tires, and a little of all three' },
  { key: 'bunt', name: 'Bunt', says: 'For when there is bunting', soon: true },
  { key: 'fielding', name: 'Fielding', says: 'For when you play the field', soon: true },
  { key: 'defense', name: 'Defense', says: 'For when you play the field', soon: true },
];
/**
 * What somebody is like to look at, in five bars: each is one stat, or a few taken
 * together, with what each of those is called for short.
 */
export const SKILLS = [
  { key: 'contact', name: 'Contact', of: ['contact'] },
  { key: 'power', name: 'Power', of: ['power'] },
  { key: 'speed', name: 'Speed', of: ['speed'] },
  { key: 'glove', name: 'Fielding', of: ['fielding', 'defense'], called: ['glove', 'range'] },
  { key: 'mound', name: 'Pitching', of: ['pitching', 'control', 'velocity', 'break'], called: ['stamina', 'control', 'velocity', 'break'] },
];

/** How good a set of stats is at each of the five, from 1 to 5: the stats of each, evened out. */
export const skillsOf = (stats) =>
  Object.fromEntries(SKILLS.map((skill) => [skill.key, skill.of.reduce((sum, key) => sum + (stats[key] ?? USUAL), 0) / skill.of.length]));

const PLACED = STATS.filter((stat) => !stat.soon).map((stat) => stat.key);

const whole = (value, low, high) => (Number.isInteger(value) ? Math.min(high, Math.max(low, value)) : undefined);

/** How many points a grown-up has given a player to place, from whatever was set. */
export const pointsFrom = (set) => whole(Number(set), POINTS.min, POINTS.max) ?? USUAL_POINTS;

/** How many points a build has placed: every level above the first, in every stat that takes them. */
export const placed = (build) => PLACED.reduce((sum, key) => sum + (build[key] - LEAST), 0);

/**
 * The build a player has until they make their own: the points spread as evenly as they
 * go, a stat at a time from the top of the list. With the usual points that is 3 all round,
 * with one left over to place.
 */
export function usualBuild(points = USUAL_POINTS) {
  const build = Object.fromEntries(STATS.map((stat) => [stat.key, LEAST]));
  const each = Math.min(MOST - LEAST, Math.floor(points / PLACED.length));
  for (const key of PLACED) build[key] += each;
  // Fewer points than go round evenly at 3 leave it under the usual, and more leave some over.
  return build;
}

/**
 * A build from whatever was kept, for a player with so many points: every stat a whole
 * number from 1 to 5, nothing placed in a stat that takes no points, and no more placed
 * than there are. One that has too many loses them from its highest stats first. With
 * nothing kept it is the usual build.
 */
export function buildFrom(kept, points = USUAL_POINTS) {
  if (!kept || typeof kept !== 'object') return usualBuild(points);
  const build = Object.fromEntries(STATS.map((stat) => [stat.key, stat.soon ? LEAST : (whole(kept[stat.key], LEAST, MOST) ?? LEAST)]));
  while (placed(build) > points) {
    const highest = PLACED.reduce((top, key) => (build[key] > build[top] ? key : top));
    build[highest] -= 1;
  }
  return build;
}

/**
 * A build with one stat put at a level, or as near to it as the points there are allow:
 * up as far as they go, and down freely.
 */
export function placedAt(build, key, level, points = USUAL_POINTS) {
  if (!PLACED.includes(key) || !Number.isInteger(level)) return build;
  const reach = Math.min(MOST, Math.max(LEAST, level), build[key] + left(build, points));
  return reach === build[key] ? build : { ...build, [key]: reach };
}

/** A build with nothing placed: every stat at the least, and every point still to place. */
export const bare = () => Object.fromEntries(STATS.map((stat) => [stat.key, LEAST]));

/** How many points a player with a build still has to place. */
export const left = (build, points = USUAL_POINTS) => Math.max(0, points - placed(build));

/** A build with one stat a step up or down, or the same build where that can't be done. */
export function stepped(build, key, by, points = USUAL_POINTS) {
  if (!PLACED.includes(key)) return build;
  const next = build[key] + Math.sign(by);
  if (next < LEAST || next > MOST || (by > 0 && left(build, points) < 1)) return build;
  return { ...build, [key]: next };
}

/** How much further a pitch breaks for each level of break a pitcher has above the usual. */
export const BREAKS_MORE = 0.12;

// What a level above or below the usual is worth, for each thing a stat does.
const A_LEVEL = { room: 0.08, pop: 0.05, legs: 0.06, green: 0.15, quick: 0.06, bite: 1, heat: 1 };
// How much of a level of pitching goes on to velocity, and on to control and break.
const ALL_ROUND = { velocity: 0.5, control: 0.25, break: 0.25 };
// A pitcher tires a notch at a time: every so many pitches, and two more or fewer for each
// level of pitching above or below the usual, but never fewer than this. At each notch the
// green is this much of what it was, down to this little of what it was when they were fresh.
const TIRES = { every: 12, more: 2, fewest: 4, each: 0.88, least: 0.5 };
// How many notches it is from fresh to as tired as a pitcher gets.
const NOTCHES = Math.ceil(Math.log(TIRES.least) / Math.log(TIRES.each));

/**
 * What a build does in play, each against the game as it is without stats:
 * - `room`: how much room a swing has to be early or late, as a share of the usual
 * - `pop`: how hard a ball leaves the bat, as a share of the usual
 * - `legs`: how fast they run, as a share of the usual
 * - `green`: how much of the meter is green, as a share of the usual
 * - `quick`: how long a pitch takes to arrive, as a share of the usual
 * - `heat` and `bite`: how many levels above the usual their velocity and break are, for
 *   the batter who has to hit it
 * - `lasts`: how many pitches they throw before they tire a notch
 */
export function playsAs(build) {
  const over = (key) => (build[key] ?? USUAL) - USUAL;
  const pitching = over('pitching');
  const heat = over('velocity') + ALL_ROUND.velocity * pitching;
  const bite = over('break') + ALL_ROUND.break * pitching;
  return {
    room: 1 + A_LEVEL.room * over('contact'),
    pop: 1 + A_LEVEL.pop * over('power'),
    legs: 1 + A_LEVEL.legs * over('speed'),
    green: 1 + A_LEVEL.green * (over('control') + ALL_ROUND.control * pitching),
    quick: 1 - A_LEVEL.quick * heat,
    heat,
    bite,
    lasts: Math.max(TIRES.fewest, TIRES.every + TIRES.more * pitching),
  };
}

// A share of the usual as so much more or less than it, or nothing when it is the usual.
function more(share) {
  const percent = Math.round((share - 1) * 100);
  return percent === 0 ? undefined : `${percent > 0 ? '+' : '−'}${Math.abs(percent)}%`;
}

/**
 * What one stat at a level does by itself, in a few words, against the game as it plays
 * without stats: for whoever is placing points. `better` says which way it is from the usual.
 */
export function does(key, level) {
  const plays = playsAs({ [key]: level });
  const better = Math.sign(level - USUAL);
  const said = {
    contact: [more(plays.room), 'room to swing early or late'],
    power: [more(plays.pop), 'off the bat'],
    speed: [more(plays.legs), 'running speed'],
    control: [more(plays.green), 'green on the meter'],
    velocity: [more(1 / plays.quick), 'pitch speed'],
    break: [more(1 + BREAKS_MORE * plays.bite), 'break on a pitch'],
  }[key];
  if (key === 'pitching') return { says: `Tires every ${plays.lasts} pitches`, better };
  if (!said) return { says: '', better: 0 };
  return { says: said[0] ? `${said[0]} ${said[1]}` : 'As the game plays', better };
}

// What a level above or below the usual is worth to somebody in the field: how fast they
// run and throw, as shares of the usual, how much sooner they are off after a ball, in
// seconds, and how much less often a throw of theirs is a bad one.
const IN_THE_FIELD = { runs: 0.05, throws: 0.06, reacts: 0.04, slips: 0.25 };

/**
 * What a kid's stats do in the field, each against a fielder as the game has them without
 * stats: how fast they `runs` and `throws`, as shares of the usual, how many seconds
 * sooner or later they `reacts`, and how often a throw `slips`, as a share of the usual.
 * Speed is their legs, velocity their arm, defense their range and fielding their hands.
 */
export function fieldsAs(stats) {
  const over = (key) => (stats[key] ?? USUAL) - USUAL;
  return {
    runs: 1 + IN_THE_FIELD.runs * over('speed'),
    throws: 1 + IN_THE_FIELD.throws * over('velocity'),
    reacts: -IN_THE_FIELD.reacts * over('defense'),
    slips: Math.max(0.25, 1 - IN_THE_FIELD.slips * over('fielding')),
  };
}

/** The game as it plays without stats: nothing changed, and a pitcher who tires as anybody does. */
export const PLAIN = playsAs({});

/**
 * How much of their green a pitcher has left after so many pitches, for one who `lasts` so
 * many before they tire a notch: all of it when they are fresh, and half at the least.
 */
export const leftInTheArm = (pitches, lasts) => Math.max(TIRES.least, TIRES.each ** Math.floor(Math.max(0, pitches) / lasts));

/**
 * How fresh a pitcher's arm is, to show on a gauge: 1 before a pitch is thrown, and
 * nothing once they are as tired as they get.
 */
export const freshness = (pitches, lasts) => Math.max(0, 1 - Math.max(0, pitches) / (lasts * NOTCHES));
