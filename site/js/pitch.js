// A pitch: which part of the strike zone it is thrown to, which pitch it is, and the way it
// gets there.
//
// The zone is nine parts, three across and three up, numbered along each row from the top
// left as the catcher sees it. Every pitch is a strike: a part's own middle, give or take a
// little, and never outside the zone, whatever it does on the way.

import { ZONE } from './field.js';

export const PARTS = 9;

/** How long a pitch takes from the hand to the plate, in milliseconds, at each speed. */
export const SPEEDS = { slow: 1150, medium: 900, fast: 700 };
export const USUAL_SPEED = 'medium';

/** The parts a player has picked, from whatever was kept: all of them unless some are off. */
export function partsFrom(kept) {
  const on = Array.from({ length: PARTS }, (_, part) => !Array.isArray(kept) || kept[part] !== false);
  return on.some(Boolean) ? on : on.map(() => true);
}

/** One of the parts that are on, by chance. */
export function partPicked(on, chance = Math.random) {
  const open = partsFrom(on).flatMap((is, part) => (is ? [part] : []));
  return open[Math.min(open.length - 1, Math.floor(chance() * open.length))];
}

/** Where in the zone a pitch to a part crosses the plate: near the part's middle. */
export function aimedAt(part, chance = Math.random) {
  const column = part % 3;
  const row = Math.floor(part / 3);
  const wide = ZONE.wide / 3;
  const tall = (ZONE.high - ZONE.low) / 3;
  // Half of a part's own room, so a pitch to the edge is still a strike.
  const loose = (span) => (chance() - 0.5) * span * 0.5;
  return {
    x: -ZONE.wide / 2 + (column + 0.5) * wide + loose(wide),
    y: ZONE.high - (row + 0.5) * tall + loose(tall),
    z: ZONE.z,
  };
}

/**
 * The pitches there are. Each takes so many times as long as a fastball to get there, and
 * breaks on the way: so many feet `down`, and so many `across` toward the pitcher's glove
 * side. A curve from a right-hander goes from one o'clock to seven as the pitcher sees it,
 * which from behind the plate is down and to the right. `often` is how often each is thrown
 * when all of them are.
 *
 * They are told apart by one thing each. A changeup is slow, by a long way, and nearly
 * straight. A curve comes nearly as fast as a fastball, and bends.
 */
export const PITCHES = {
  fastball: { slower: 1, down: 0, across: 0, often: 5 },
  changeup: { slower: 1.38, down: 0.45, across: 0, often: 3 },
  curve: { slower: 1.07, down: 1.9, across: 0.9, often: 2 },
};

/**
 * The pitches in the order a pitcher picks them: the first with the 1 key, the second with
 * 2 and the third with 3, whichever of them are allowed. And what each is called on its button.
 */
export const PICKED_WITH = ['fastball', 'curve', 'changeup'];
export const CALLED = { fastball: 'Fastball', curve: 'Curveball', changeup: 'Changeup' };

/** The pitches a grown-up's setting allows: the ones it names, and fastballs when it names none. */
export function pitchesFor(setting) {
  const named = Object.keys(PITCHES).filter((name) => Array.isArray(setting) && setting.includes(name));
  return named.length > 0 ? named : ['fastball'];
}

/**
 * The pitches that come in practice: the ones a player has picked out of those a grown-up
 * allows, and all of those when they have picked none of them.
 */
export function pitchesPicked(allowed, picked) {
  const both = allowed.filter((name) => Array.isArray(picked) && picked.includes(name));
  return both.length > 0 ? both : allowed;
}

/** One of the pitches allowed, by chance, the commoner ones more often. */
export function pitchPicked(allowed = ['fastball'], chance = Math.random) {
  const among = allowed.filter((name) => Object.hasOwn(PITCHES, name));
  if (among.length === 0) return 'fastball';
  let left = chance() * among.reduce((sum, name) => sum + PITCHES[name].often, 0);
  for (const name of among) {
    left -= PITCHES[name].often;
    if (left < 0) return name;
  }
  return among.at(-1);
}

// How far off its straight line a breaking ball is, as a share of its whole break: nothing
// as it leaves the hand, most a little past half way, and nothing again at the plate. So it
// sets out high and to the arm side of where it is going, and comes back late.
const offLine = (share) => (share - share ** 3) / 0.3849;

/** How high a pitch arcs on its way, in feet. A slower one is lobbed a little more. */
const arcOf = (takes) => 0.5 + (takes - SPEEDS.fast) / 900;

/**
 * The way a ball goes from the hand to where it is aimed, taking `takes` milliseconds. It
 * answers where the ball is any number of milliseconds after it left the hand, and goes on
 * the same way past the plate. `pitch` is one of the pitches, for how it breaks, and `hand`
 * the one it is thrown with, which is the way it breaks across.
 */
export function thrown(from, to, takes, pitch = PITCHES.fastball, hand = 'right') {
  const arc = arcOf(takes);
  const glove = hand === 'left' ? -1 : 1;
  return (ms) => {
    const share = ms / takes;
    const off = offLine(share);
    return {
      x: from.x + (to.x - from.x) * share - glove * pitch.across * off,
      y: from.y + (to.y - from.y) * share + arc * 4 * share * (1 - share) + pitch.down * off,
      z: from.z + (to.z - from.z) * share,
    };
  };
}

/** When a ball thrown that way is this far out from the plate's back point, in milliseconds. */
export function arrivesAt(from, to, takes, z) {
  return (takes * (from.z - z)) / (from.z - to.z);
}
