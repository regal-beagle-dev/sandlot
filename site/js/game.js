// A game: so many innings, each with a top, when the visitors bat, and a bottom, when the
// home side does. The player's side is the home one unless it is `visiting`, and then it
// bats first. The side that bats last doesn't bat again once it has won. A game that is
// tied goes on an inning at a time, but not for ever.
//
// `us` is always the player's side and `them` the other, whichever of them is at home.

export const INNINGS = 3;
/** The last inning there can be, however the score stands after it. */
export const LAST_OF_ALL = 6;

/**
 * A game nobody has played any of yet. `them` and `us` are the runs in each inning so far.
 * The player's side is at home, and bats last, unless it is `visiting`.
 */
export const started = (innings = INNINGS, visiting = false) => ({ innings, inning: 1, half: 'top', them: [], us: [], over: false, visiting: visiting === true });

const sum = (runs) => runs.reduce((all, each) => all + each, 0);

/** Which side is the visitors, who bat in the top of an inning, and which is at home: `us` or `them`. */
export const visitors = (game) => (game.visiting ? 'us' : 'them');
export const atHome = (game) => (game.visiting ? 'them' : 'us');
/** Whose turn at bat the half that is being played is: `us`, the player's side, or `them`. */
export const sideAtBat = (game) => (game.half === 'top' ? visitors(game) : atHome(game));

/** The score. `batting` is how many runs are in so far in the half that is being played. */
export function score(game, batting = 0) {
  const up = game.over ? undefined : sideAtBat(game);
  return { them: sum(game.them) + (up === 'them' ? batting : 0), us: sum(game.us) + (up === 'us' ? batting : 0) };
}

/**
 * Whether the side that bats last has won it already: ahead in the bottom of the last
 * inning, or of a later one, with so many `runs` in so far in this half.
 */
export const wonAlready = (game, runs = 0) =>
  !game.over && game.half === 'bottom' && game.inning >= game.innings && sum(game[atHome(game)]) + runs > sum(game[visitors(game)]);

/** The game after a half inning in which so many runs scored. */
export function afterHalf(game, runs) {
  if (game.over) return game;
  const last = game.inning >= game.innings;
  const [away, home] = [visitors(game), atHome(game)];
  if (game.half === 'top') {
    const batted = [...game[away], runs];
    // Ahead with the visitors done in the last inning, the home side has no need to bat.
    return { ...game, [away]: batted, half: 'bottom', over: last && sum(game[home]) > sum(batted) };
  }
  const batted = [...game[home], runs];
  const tied = sum(batted) === sum(game[away]);
  if (last && (!tied || game.inning >= LAST_OF_ALL)) return { ...game, [home]: batted, over: true };
  return { ...game, [home]: batted, inning: game.inning + 1, half: 'top' };
}

/**
 * How many innings the player's side has pitched: the halves the other side has batted in.
 * Visiting, that is one fewer than were played when the home side had no need of its last.
 */
export const pitchedIn = (game) => game.them.length;

/** How a game that is over came out for the player's side: `won`, `lost` or `tied`. */
export function outcomeOf(game) {
  const { them, us } = score(game);
  return us > them ? 'won' : us < them ? 'lost' : 'tied';
}

const ENDINGS = ['th', 'st', 'nd', 'rd'];
/** An inning as it is said: the 1st, the 2nd. */
export const nth = (inning) => `${inning}${ENDINGS[inning % 100 > 10 && inning % 100 < 14 ? 0 : inning % 10] ?? 'th'}`;

/**
 * The score inning by inning, for a board: a column for each inning there is or was meant
 * to be, with nothing where a half wasn't played.
 */
export function lineOf(game) {
  const columns = Math.max(game.innings, game.them.length, game.us.length);
  const row = (runs) => Array.from({ length: columns }, (_, inning) => runs[inning] ?? null);
  return { them: row(game.them), us: row(game.us), score: score(game) };
}
