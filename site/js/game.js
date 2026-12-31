// A game: so many innings, each with a top, when the visitors bat and the player pitches,
// and a bottom, when the player's side bats. The side that bats last doesn't bat again once
// it has won. A game that is tied goes on an inning at a time, but not for ever.

export const INNINGS = 3;
/** The last inning there can be, however the score stands after it. */
export const LAST_OF_ALL = 6;

/** A game nobody has played any of yet. `them` and `us` are the runs in each inning so far. */
export const started = (innings = INNINGS) => ({ innings, inning: 1, half: 'top', them: [], us: [], over: false });

const sum = (runs) => runs.reduce((all, each) => all + each, 0);

/** The score. `batting` is how many runs are in so far in the half that is being played. */
export function score(game, batting = 0) {
  const top = game.half === 'top' && !game.over;
  return { them: sum(game.them) + (top ? batting : 0), us: sum(game.us) + (top || game.over ? 0 : batting) };
}

/**
 * Whether the side that bats last has won it already: ahead in the bottom of the last
 * inning, or of a later one, with so many `runs` in so far in this half.
 */
export const wonAlready = (game, runs = 0) => !game.over && game.half === 'bottom' && game.inning >= game.innings && sum(game.us) + runs > sum(game.them);

/** The game after a half inning in which so many runs scored. */
export function afterHalf(game, runs) {
  if (game.over) return game;
  const last = game.inning >= game.innings;
  if (game.half === 'top') {
    const them = [...game.them, runs];
    // Ahead with the visitors done in the last inning, the home side has no need to bat.
    return { ...game, them, half: 'bottom', over: last && sum(game.us) > sum(them) };
  }
  const us = [...game.us, runs];
  const tied = sum(us) === sum(game.them);
  if (last && (!tied || game.inning >= LAST_OF_ALL)) return { ...game, us, over: true };
  return { ...game, us, inning: game.inning + 1, half: 'top' };
}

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
  const columns = Math.max(game.innings, game.them.length);
  const row = (runs) => Array.from({ length: columns }, (_, inning) => runs[inning] ?? null);
  return { them: row(game.them), us: row(game.us), score: score(game) };
}
