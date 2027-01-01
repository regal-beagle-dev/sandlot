import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SHIRT, dressed, numberFor, uniform } from '../site/js/team.js';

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
