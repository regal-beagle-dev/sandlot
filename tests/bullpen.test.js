import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lookedAt } from '../site/js/bullpen.js';
import { canPitch } from '../site/js/positions.js';
import { ROSTER, calledBy } from '../site/js/roster.js';

const side = ['joejoe', 'lonnie', 'tito', 'garfield', 'brittany', 'ace', 'professor', 'cannon'].map((id) => {
  const kid = ROSTER.find((each) => each.id === id);
  return { id, name: calledBy(kid), stats: kid.stats };
});
const one = (id) => side.find((each) => each.id === id);

test('the bullpen is looked down for an arm: whoever is pitching, then the pitchers, then the rest', () => {
  const now = one('joejoe');
  const order = lookedAt(side, now);
  assert.equal(order[0], now);
  assert.equal(order.length, side.length);
  assert.equal(new Set(order).size, side.length);
  // After whoever has the ball, everybody who can pitch comes before anybody who can't.
  const rest = order.slice(1).map((each) => canPitch(each.stats));
  assert.ok(rest.includes(true) && rest.includes(false));
  assert.equal(rest.lastIndexOf(true) < rest.indexOf(false), true, rest.join());
  // The best of the pitchers is first of them, and the hardest thrower first of the others.
  const pitchers = order.slice(1).filter((each) => canPitch(each.stats));
  const mound = (each) => (each.stats.pitching + each.stats.control + each.stats.velocity + each.stats.break) / 4;
  assert.deepEqual(pitchers.map(mound), pitchers.map(mound).sort((a, b) => b - a));
  const others = order.slice(1).filter((each) => !canPitch(each.stats));
  assert.deepEqual(others.map((each) => each.stats.velocity), others.map((each) => each.stats.velocity).sort((a, b) => b - a));
  // The side itself is left as it was.
  assert.equal(side[0].id, 'joejoe');
  // A pitcher who is pitching is still first, and nobody is there twice.
  assert.equal(lookedAt(side, one('garfield'))[0].id, 'garfield');
  assert.equal(lookedAt(side, one('garfield')).filter((each) => each.id === 'garfield').length, 1);
});
