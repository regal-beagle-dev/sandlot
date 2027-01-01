import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPitch } from '../site/js/positions.js';
import { ROSTER } from '../site/js/roster.js';
import { OUR_SIDE, THEIR_SIDE, coachPick, pickedOut, picking, taken, theirPick } from '../site/js/sides.js';
import { chances } from './chance.js';

const kid = (id) => ROSTER.find((each) => each.id === id);
const points = (each) => Object.values(each.stats).reduce((sum, level) => sum + level - 1, 0);

test('two captains take turns, the player first, until both sides are full', () => {
  let draft = picking(ROSTER, 8);
  assert.deepEqual([draft.turn, draft.want, draft.left.length], ['us', 8, 20]);
  const turns = [];
  while (draft.turn !== 'done') {
    turns.push(draft.turn);
    draft = taken(draft, draft.left[0]);
  }
  // Eight for the player and nine for the others: the last one is theirs alone.
  assert.equal(turns.join(' '), 'us them us them us them us them us them us them us them us them them');
  assert.deepEqual([draft.us.length, draft.them.length, draft.left.length], [OUR_SIDE, THEIR_SIDE, 3]);
  assert.equal(new Set([...draft.us, ...draft.them, ...draft.left]).size, 20);
  // Once it is done, nobody else is taken.
  assert.equal(taken(draft, draft.left[0]), draft);
});

test('a family with more of its own wants fewer of the kids, and one with nine wants none', () => {
  let draft = picking(ROSTER, 5);
  const turns = [];
  while (draft.turn !== 'done') {
    turns.push(draft.turn);
    draft = taken(draft, draft.left[0]);
  }
  assert.equal(turns.join(' '), 'us them us them us them us them us them them them them them');
  assert.deepEqual([draft.us.length, draft.them.length], [5, 9]);
  assert.deepEqual([picking(ROSTER, 0).turn, picking(ROSTER, -2).want, picking(ROSTER, 30).want], ['them', 0, 8]);
  assert.equal(picking([], 8).turn, 'done');
  // Somebody who has been taken, or was never there, can't be taken.
  const first = taken(picking(ROSTER, 8), kid('joejoe'));
  assert.equal(taken(first, kid('joejoe')), first);
  assert.equal(taken(first, { id: 'nobody', stats: {} }), first);
});

test('a coach takes the best kid left, and an arm first for a side with nobody to pitch', () => {
  const arm = coachPick(ROSTER, []);
  assert.equal(canPitch(arm.stats), true);
  // With a pitcher already, it is whoever has the most in them.
  const left = ROSTER.filter((each) => each !== arm);
  const next = coachPick(left, [arm]);
  assert.equal(points(next), Math.max(...left.map(points)));
  assert.equal(coachPick([], []), undefined);
});

test('both captains leave the player’s own family for the player to pick', () => {
  // A brother and a sister, as good as anybody, stand on the lot with the kids.
  const family = [kid('joejoe'), kid('tito')].map((each, nth) => ({ id: `ply_${nth}`, stats: each.stats, ours: true }));
  const lot = [...family, ...ROSTER];
  for (let seed = 1; seed <= 20; seed += 1) assert.ok(!family.includes(theirPick(lot, [], chances(seed))));
  assert.ok(!family.includes(coachPick(lot, [])));
  // Picked out with nobody asked, neither side has them, and both are still whole.
  const done = pickedOut(picking(lot, 8), [], chances(4));
  assert.deepEqual([done.us.length, done.them.length], [8, 9]);
  assert.ok(![...done.us, ...done.them].some((each) => each.ours));
  assert.deepEqual(done.left.filter((each) => each.ours), family);
  // The player takes one of them by picking them, like anybody else.
  const mine = taken(picking(lot, 8), family[0]);
  assert.deepEqual([mine.us, mine.turn], [[family[0]], 'them']);
  // With nobody left but the family, there is nobody for a coach to pick.
  assert.equal(coachPick(family, []), undefined);
});

test('the other captain picks about as well, with some luck in it', () => {
  const firsts = new Set();
  for (let seed = 1; seed <= 40; seed += 1) {
    const first = theirPick(ROSTER, [], chances(seed));
    assert.equal(canPitch(first.stats), true, first.id);
    firsts.add(first.id);
  }
  assert.ok(firsts.size > 1, 'they don’t open with the same kid every time');
});

test('sides picked with nobody asked are whole, and each has somebody to pitch', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const draft = pickedOut(picking(ROSTER, 8), [], chances(seed));
    assert.deepEqual([draft.turn, draft.us.length, draft.them.length], ['done', 8, 9]);
    assert.ok(draft.us.some((each) => canPitch(each.stats)) && draft.them.some((each) => canPitch(each.stats)), `seed ${seed}`);
    // Neither side runs away with the best of them. The player's picks first, and has one
    // kid fewer, so theirs are a little the better on the whole.
    const [ours, theirs] = [draft.us, draft.them].map((side) => side.reduce((sum, each) => sum + points(each), 0) / side.length);
    assert.ok(ours - theirs > 0 && ours - theirs < 3.5, `seed ${seed}: ${ours.toFixed(1)} against ${theirs.toFixed(1)}`);
  }
  // It goes on from wherever the picking had got to, and keeps who was taken by hand.
  const begun = taken(taken(picking(ROSTER, 8), kid('lonnie')), kid('tank'));
  const done = pickedOut(begun, [], chances(5));
  assert.equal(done.us[0], kid('lonnie'));
  assert.equal(done.them[0], kid('tank'));
  // A side with nobody to pitch takes an arm first. One that has a pitcher in the family
  // doesn't spend its pick on another, and takes the kid with the most in them.
  const most = Math.max(...ROSTER.map(points));
  const alone = pickedOut(picking(ROSTER, 1), [], chances(2)).us[0];
  assert.ok(canPitch(alone.stats) && points(alone) < most, alone.id);
  const family = [{ id: 'ply_a', stats: kid('garfield').stats }];
  const beside = pickedOut(picking(ROSTER, 1), family, chances(2)).us[0];
  assert.ok(!canPitch(beside.stats) && points(beside) === most, beside.id);
});
