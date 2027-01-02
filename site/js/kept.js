// What is kept: a player's own choices, in their save with the arcade, and what a grown-up
// set for this game in the arcade's settings. Anything that doesn't fit is the usual.

import { USUAL_BALLS } from './bucket.js';
import { HOME_PARK, parkCalled } from './parks.js';
import { LEVELS, USUAL_LEVEL } from './mound.js';
import { SPEEDS, USUAL_SPEED, partsFrom, pitchesFor } from './pitch.js';
import { pointsFrom } from './stats.js';

const SOUND_KEPT_AS = 'sandlot:sound';

export function soundOn(kept = globalThis.localStorage) {
  try {
    return kept.getItem(SOUND_KEPT_AS) !== 'off';
  } catch {
    return true;
  }
}

export function keepSound(on, kept = globalThis.localStorage) {
  try {
    kept.setItem(SOUND_KEPT_AS, on ? 'on' : 'off');
  } catch {
    // A browser that keeps nothing makes sounds again next time.
  }
}

/**
 * A player's choices from their save: the hand they bat with, how they stand, where pitches
 * go and which ones come in practice, and which park they play in, with their best bucket,
 * the most runs they have scored in an inning, the most batters they have struck out in
 * one, the games they have won, the stats they have built, as they were kept, whether
 * they play a game in jerseys and as the visitors, and the kids they picked for their side
 * with the lineup they wrote for it, as those were kept.
 */
export function choicesFrom(saved, stances = []) {
  const kept = saved && typeof saved === 'object' ? saved : {};
  return {
    hand: kept.hand === 'left' ? 'left' : 'right',
    stance: stances.includes(kept.stance) ? kept.stance : (stances[0] ?? 'classic'),
    parts: partsFrom(kept.parts),
    throws: Array.isArray(kept.throws) ? kept.throws.filter((name) => typeof name === 'string') : undefined,
    // A park is somebody's own once they have picked one. Until then they play at the home park.
    park: kept.parkPicked === true ? parkCalled(kept.park).id : HOME_PARK,
    parkPicked: kept.parkPicked === true,
    best: kept.best && typeof kept.best === 'object' ? kept.best : undefined,
    mostRuns: Number.isInteger(kept.mostRuns) && kept.mostRuns > 0 ? kept.mostRuns : 0,
    mostStruckOut: Number.isInteger(kept.mostStruckOut) && kept.mostStruckOut > 0 ? kept.mostStruckOut : 0,
    won: Number.isInteger(kept.won) && kept.won > 0 ? kept.won : 0,
    build: kept.build && typeof kept.build === 'object' ? kept.build : undefined,
    jerseys: kept.jerseys === true,
    visiting: kept.visiting === true,
    team: Array.isArray(kept.team) ? kept.team.filter((id) => typeof id === 'string').slice(0, 8) : undefined,
    lineup: kept.lineup && typeof kept.lineup === 'object' ? kept.lineup : undefined,
  };
}

/**
 * What a grown-up set: how fast the pitches come, how many balls are in a bucket, which
 * pitches are thrown, whether a player can pitch an inning and how hard that is, whether
 * they can play a whole game, whether
 * an inning at bat ends at five runs, whether players have stats, with how many points
 * each has to place, and whether they pick their own side for a game, which is by what
 * each kid is good at and so only with stats on.
 */
export function rulesFrom(settings) {
  const set = settings && typeof settings === 'object' ? settings : {};
  const balls = Number(set['balls-a-bucket']);
  return {
    speed: Object.hasOwn(SPEEDS, set['pitch-speed']) ? set['pitch-speed'] : USUAL_SPEED,
    balls: Number.isInteger(balls) && balls >= 5 && balls <= 30 ? balls : USUAL_BALLS,
    pitches: pitchesFor(set.pitches),
    pitching: set.pitching === 'on',
    level: Object.hasOwn(LEVELS, set['pitching-level']) ? set['pitching-level'] : USUAL_LEVEL,
    games: set.games === 'on',
    runRule: set['run-rule'] === 'on',
    stats: set.stats === 'on',
    points: pointsFrom(set['stat-points']),
    picking: set['picking-sides'] === 'on' && set.stats === 'on',
  };
}
