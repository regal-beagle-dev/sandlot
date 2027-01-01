// Two sides from the kids down the road: nine of them to be the other team, and eight to
// play the field behind a family. They are dealt out in turns from the best of them down,
// with some luck in it, so the two sides are about as good as each other and are not the
// same two every time.

import { battingOrder, canPitch } from './positions.js';

// How many points of luck there are in who is picked when.
const LUCK = 6;
const THEM = 9;
const US = 8;

const points = (kid) => Object.values(kid.stats).reduce((sum, level) => sum + level - 1, 0);

/**
 * Picks the sides from some `kids`: `them`, in the order they bat, with somebody who can
 * pitch among them, and `us`. `chance` answers a number from 0 up to 1 each time it is asked.
 */
export function picked(kids, chance = Math.random) {
  const ranked = kids
    .map((kid) => ({ kid, worth: points(kid) + chance() * LUCK }))
    .sort((a, b) => b.worth - a.worth)
    .map((each) => each.kid);
  // The other side gets a pitcher first, or there would be games with nobody to throw.
  const arms = ranked.filter((kid) => canPitch(kid.stats));
  const ace = arms[Math.floor(chance() * arms.length)] ?? ranked[0];
  const them = ace ? [ace] : [];
  const us = [];
  ranked
    .filter((kid) => kid !== ace)
    .forEach((kid, nth) => {
      // One for us, two for them, two for us, and so on.
      const ours = nth % 4 === 0 || nth % 4 === 3;
      if (ours && us.length < US) us.push(kid);
      else if (them.length < THEM) them.push(kid);
      else if (us.length < US) us.push(kid);
    });
  return { them: battingOrder(them), us };
}
