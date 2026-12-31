// A box score: what each side did at bat in a game, a batter at a time, and what it did
// wrong in the field.
//
// A batter's line is their times at bat, the runs they scored, their hits and home runs,
// the runs they batted in, their walks and their strikeouts. A walk is no time at bat.

/** A side that hasn't batted yet. */
export const side = () => ({ batters: [], errors: 0, left: 0 });

const fresh = (who, name) => ({ who, name, atBats: 0, runs: 0, hits: 0, homers: 0, battedIn: 0, walks: 0, struckOut: 0 });

// A batter's line in a side, by who they are, in the order they first came up.
function lineOf(batting, who, name) {
  let line = batting.batters.find((each) => each.who === who);
  if (!line) {
    line = fresh(who, name);
    batting.batters.push(line);
  }
  return line;
}

/**
 * Counts a turn at bat in a side's box. `who` is the batter and `name` what they are
 * called. `ended` is how the turn ended: a `strikeout`, a `walk`, or a `play`, with what
 * the fielders made of it. `scored` is whoever came home on it, each with their name, as
 * far as the runs counted. A run that walks in is batted in, and so is one that a ball in
 * play brings home.
 */
export function batted(batting, who, name, { ended, play, scored = [] }) {
  const line = lineOf(batting, who, name);
  if (ended === 'walk') line.walks += 1;
  else line.atBats += 1;
  if (ended === 'strikeout') line.struckOut += 1;
  if (ended === 'play' && play.hit) {
    line.hits += 1;
    if (play.bases === 4) line.homers += 1;
  }
  line.battedIn += scored.length;
  for (const runner of scored) lineOf(batting, runner.who, runner.name).runs += 1;
}

/** What a side has in all: at bats, runs, hits, home runs, runs batted in, walks and strikeouts. */
export function totals(batting) {
  const sum = (key) => batting.batters.reduce((all, each) => all + each[key], 0);
  return { atBats: sum('atBats'), runs: sum('runs'), hits: sum('hits'), homers: sum('homers'), battedIn: sum('battedIn'), walks: sum('walks'), struckOut: sum('struckOut') };
}
