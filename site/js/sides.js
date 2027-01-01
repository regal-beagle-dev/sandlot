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

// What having no pitcher yet is worth to a side when one is there to be had, in points,
// and how much luck there is in who the other captain takes.
const NEEDS_AN_ARM = 6;
const LUCK_OF_A_PICK = 4;

// Who of some kids is worth most to a side that has these already. A side with nobody
// who can pitch wants somebody who can more than it wants anybody else. The player's own
// family, who are `ours`, are left for the player to pick for themselves.
function worthMost(left, side, luck) {
  const needsAnArm = !side.some((each) => canPitch(each.stats));
  const worth = (kid) => points(kid) + (needsAnArm && canPitch(kid.stats) ? NEEDS_AN_ARM : 0) + luck();
  const kids = left.filter((each) => !each.ours);
  return kids.reduce((best, kid) => (best.worth >= worth(kid) ? best : { kid, worth: worth(kid) }), { kid: undefined, worth: -1 }).kid;
}

/** Who the other captain picks next, from who is `left`, for a side that has `theirs` already. */
export const theirPick = (left, theirs, chance = Math.random) => worthMost(left, theirs, () => chance() * LUCK_OF_A_PICK);

/** Who a coach would pick next for a side that has `mine` already: the same, with no luck in it. */
export const coachPick = (left, mine) => worthMost(left, mine, () => 0);

/** How many kids the other side picks, and the most a player's side can. */
export const THEIR_SIDE = THEM;
export const OUR_SIDE = US;

/**
 * Two captains about to pick sides from some `kids`, a kid at a time: the player, whose
 * side wants so many more, and then the other, whose side wants nine. `turn` is whose
 * pick it is, `us` or `them`, and `done` once both sides are full.
 */
export function picking(kids, want = US) {
  const wanted = Math.max(0, Math.min(US, want, kids.length));
  return { left: [...kids], us: [], them: [], want: wanted, turn: wanted > 0 ? 'us' : kids.length > 0 ? 'them' : 'done' };
}

/**
 * The picking after whoever's turn it is has taken a kid. The captains take turns, and
 * once one side is full the other takes the rest of theirs.
 */
export function taken(draft, kid) {
  if (draft.turn === 'done' || !draft.left.includes(kid)) return draft;
  const side = draft.turn;
  const next = { ...draft, left: draft.left.filter((each) => each !== kid), [side]: [...draft[side], kid] };
  const full = { us: next.us.length >= next.want, them: next.them.length >= THEM };
  const other = side === 'us' ? 'them' : 'us';
  const turn = next.left.length === 0 || (full.us && full.them) ? 'done' : full[other] ? side : other;
  return { ...next, turn };
}

/**
 * The picking finished by two captains with nobody asked: a coach picks for the player's
 * side, which has `mine` on it already, and the other captain for theirs.
 */
export function pickedOut(draft, mine = [], chance = Math.random) {
  let now = draft;
  while (now.turn !== 'done') {
    const kid = now.turn === 'us' ? coachPick(now.left, [...mine, ...now.us]) : theirPick(now.left, now.them, chance);
    now = taken(now, kid);
  }
  return now;
}
