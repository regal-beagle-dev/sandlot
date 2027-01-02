import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fullName, hands, icon, knownFor, shownBy } from '../site/js/people.js';
import { ROSTER, calledBy } from '../site/js/roster.js';
import { SKILLS } from '../site/js/stats.js';

const kid = (id) => ROSTER.find((each) => each.id === id);
const one = (id) => ({ id, name: calledBy(kid(id)), kid: kid(id), stats: kid(id).stats });

test('a kid is known for what they are very good at, and for pitching if they can pitch at all', () => {
  assert.deepEqual(knownFor(kid('joejoe').stats), ['contact', 'speed', 'glove']);
  assert.deepEqual(knownFor(kid('lonnie').stats), ['power']);
  assert.deepEqual(knownFor(kid('garfield').stats), ['mound']);
  // Tito hits and fields, and isn't quite a pitcher.
  assert.deepEqual(knownFor(kid('tito').stats), ['contact', 'power', 'glove']);
  // Everybody who can pitch says so, whatever else they do, so a captain can find an arm.
  const arms = ROSTER.filter((each) => knownFor(each.stats).includes('mound')).map((each) => each.id);
  assert.ok(arms.length >= 3 && arms.includes('ace') && arms.includes('professor'), arms.join());
  // Nobody is known for more than three things, and the usual at everything is an arm and nothing else.
  for (const each of ROSTER) assert.ok(knownFor(each.stats).length <= 3, each.id);
  const all = (level) => Object.fromEntries(Object.keys(kid('joejoe').stats).map((key) => [key, level]));
  assert.deepEqual(knownFor(all(3)), ['mound']);
  assert.deepEqual(knownFor(all(1)), []);
  assert.deepEqual(knownFor(all(5)), ['mound', 'contact', 'power']);
});

test('somebody who can’t pitch is shown with an arm where a pitcher is shown with pitching', () => {
  const shown = (stats) => shownBy(stats).map((each) => [each.key, each.name, each.level]);
  // Garfield pitches, and is shown by all four of a pitcher's stats evened out.
  const garfield = kid('garfield').stats;
  assert.deepEqual(shown(garfield).at(-1), ['mound', 'Pitching', (garfield.pitching + garfield.control + garfield.velocity + garfield.break) / 4]);
  // JoeJoe doesn't: his fifth bar is how hard he throws, and nothing about pitching.
  const joejoe = kid('joejoe').stats;
  assert.deepEqual(shown(joejoe).at(-1), ['mound', 'Arm', joejoe.velocity]);
  assert.equal(shownBy(joejoe).at(-1).called, undefined);
  // The other four are the same for everybody.
  assert.deepEqual(shown(joejoe).slice(0, 4).map(([key, name]) => [key, name]), [['contact', 'Contact'], ['power', 'Power'], ['speed', 'Speed'], ['glove', 'Fielding']]);
  for (const each of ROSTER) assert.equal(shownBy(each.stats).length, SKILLS.length, each.id);
});

test('each of the five has a small picture, and anything else has an empty one', () => {
  for (const skill of SKILLS) {
    assert.match(icon(skill.key), new RegExp(`^<svg class="icon ${skill.key}" viewBox="0 0 24 24" aria-hidden="true"`));
    assert.ok(icon(skill.key).length > 160, skill.key);
  }
  assert.match(icon('juggling'), /<svg class="icon juggling"[^>]*><\/svg>$/);
});

test('a kid has a full name when it says more than what they are called, and hands they bat and throw with', () => {
  assert.equal(fullName(one('joejoe')), 'Joey Henderson');
  assert.equal(hands(one('joejoe')), 'Bats left · Throws right');
  // A player of the arcade is only what they are called.
  assert.equal(fullName({ id: 'ply_a', name: 'Robin', stats: {} }), '');
  assert.equal(hands({ id: 'ply_a', name: 'Robin', stats: {} }), '');
});
