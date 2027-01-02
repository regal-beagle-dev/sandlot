import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHIRT, TAKES_IT, dressed, numberFor, takenBy, uniform } from '../site/js/team.js';
import { chances } from './chance.js';

test('everybody on a side wears its shirt and cap, with a number of their own', () => {
  const side = Array.from({ length: 7 }, (_, look) => dressed(look));
  for (const each of side) {
    assert.deepEqual(each.head, { item: 'head.cap', color: SHIRT });
    assert.equal(each.top.item, 'top.jersey');
    assert.equal(each.top.color, SHIRT);
    assert.ok(Number.isInteger(each.top.number) && each.top.number >= 0 && each.top.number <= 99);
  }
  assert.equal(new Set(side.map((each) => each.top.number)).size, side.length);
  // The other side has its own color, and a number can be said.
  const visitor = dressed(2, '#c2410c', 21);
  assert.deepEqual(visitor.top, { item: 'top.jersey', color: '#c2410c', number: 21 });
  assert.equal(visitor.head.color, '#c2410c');
});

test('a uniform goes on over what a player wears, and leaves their own number alone', () => {
  assert.deepEqual(uniform(), { head: { item: 'head.cap', color: SHIRT }, top: { item: 'top.jersey', color: SHIRT } });
  assert.deepEqual(uniform('#c2410c', 0).top, { item: 'top.jersey', color: '#c2410c', number: 0 });
  // Nothing of the body, the hair or the legs: those stay the player's.
  assert.deepEqual(Object.keys(uniform(SHIRT, 12)).sort(), ['head', 'top']);
});

test('somebody with no number gets one from their name, the same every time', () => {
  for (const name of ['Robin', 'Sky', 'Pip', 'Coach', '', 'Zoë', 'a much longer name than most']) {
    const number = numberFor(name);
    assert.ok(Number.isInteger(number) && number >= 1 && number <= 99, `${name}: ${number}`);
    assert.equal(numberFor(name), number);
  }
  assert.equal(numberFor(undefined), numberFor(''));
  assert.notEqual(numberFor('Robin'), numberFor('Sky'));
});

test('everybody in the field takes a ball over the fence their own way, and no two the same', () => {
  const NAMES = ['pitcher', 'catcher', 'first', 'second', 'short', 'third', 'left', 'centre', 'right'];
  const chance = chances(4);
  const seen = new Set();
  for (let each = 0; each < 200; each += 1) {
    const chased = ['left', 'centre', 'right'][each % 3];
    const taken = takenBy({ watches: chased, bases: 4 }, NAMES, chance);
    // Not the pitcher, not the catcher, and not whoever ran back for it: they have their own.
    assert.deepEqual([...taken.keys()], NAMES.filter((name) => !['pitcher', 'catcher', chased].includes(name)));
    const ways = [...taken.values()].map((took) => took.how);
    assert.equal(new Set(ways).size, ways.length, ways.join());
    for (const way of ways) seen.add(way);
    // They don't all move at once: each a little after the one before, from a moment after it is hit.
    const times = [...taken.values()].map((took) => took.at);
    assert.ok(times[0] >= 1 && times.every((at, nth) => nth === 0 || at > times[nth - 1] - 0.29), times.join());
    assert.ok(Math.max(...times) < 3.2);
  }
  // Every way there is gets used, and every one of them is something to do or somewhere to look.
  assert.equal(seen.size, TAKES_IT.length);
  for (const way of TAKES_IT) assert.ok(way.how && (way.watches || typeof way.does === 'function'), way.how);
  // With nobody run back for it, everybody but the battery has a way.
  assert.equal(takenBy({ bases: 4 }, NAMES, chance).size, 7);
});
