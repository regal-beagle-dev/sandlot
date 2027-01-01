import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POSITIONS, battingOrder, bestAt, canPitch, fits, inTheField, suited } from '../site/js/positions.js';
import { ROSTER, asPlayer, calledBy } from '../site/js/roster.js';
import { fieldsAs } from '../site/js/stats.js';

const KEYS = ['contact', 'power', 'bunt', 'speed', 'fielding', 'defense', 'pitching', 'control', 'velocity', 'break'];
const kid = (id) => ROSTER.find((each) => each.id === id);
const best = (id) => bestAt(kid(id).stats);

test('there are twenty kids, each with a name, a look and ten stats from 1 to 5', () => {
  assert.equal(ROSTER.length, 20);
  assert.equal(new Set(ROSTER.map((each) => each.id)).size, 20);
  assert.equal(new Set(ROSTER.map(calledBy)).size, 20);
  for (const each of ROSTER) {
    assert.deepEqual(Object.keys(each.stats), KEYS, each.id);
    for (const key of KEYS) assert.ok(Number.isInteger(each.stats[key]) && each.stats[key] >= 1 && each.stats[key] <= 5, `${each.id} ${key}`);
    assert.ok(['left', 'right'].includes(each.bats) && ['left', 'right'].includes(each.throws), each.id);
    assert.match(each.look.body.item, /^body\./);
    assert.match(each.look.body.color, /^#[0-9a-f]{6}$/);
    for (const [slot, worn] of Object.entries(each.look)) assert.ok(worn.item.startsWith(`${slot}.`), `${each.id} ${slot}`);
    assert.ok(each.says.length > 10);
    // Points are every level above the first. Nobody is good at everything.
    const points = KEYS.reduce((sum, key) => sum + each.stats[key] - 1, 0);
    assert.ok(points >= 8 && points <= 20, `${each.id} has ${points}`);
  }
  assert.deepEqual(asPlayer(kid('joejoe')), { nickname: 'JoeJoe', avatar: kid('joejoe').look, kid: kid('joejoe') });
  assert.equal(calledBy(kid('lonnie')), 'Lonnie');
  assert.deepEqual(kid('tito').look.head, { item: 'head.beanie', color: '#d62828' });
});

test('the fast ones with range are best at centre and short, and a pitcher is a pitcher', () => {
  assert.deepEqual(best('joejoe'), ['CF', 'SS']);
  assert.deepEqual(best('brittany'), ['SS', 'CF']);
  assert.deepEqual(best('cassidy'), ['CF', 'SS']);
  assert.deepEqual(best('garfield'), ['P']);
  assert.equal(best('ace')[0], 'P');
  assert.equal(best('professor')[0], 'P');
  // Somebody with no glove goes where the fewest balls are hit, and a glove with no legs to first.
  const ones = Object.fromEntries(KEYS.map((key) => [key, 1]));
  assert.deepEqual(bestAt(ones), ['LF']);
  assert.deepEqual(best('lonnie'), ['LF']);
  assert.deepEqual(bestAt({ ...ones, fielding: 3, velocity: 2 }), ['1B']);
  assert.deepEqual(bestAt({ ...ones, fielding: 5, velocity: 3 }).slice(0, 1), ['C']);
  assert.equal(best('mitts')[0], 'C');
  assert.ok(canPitch(kid('garfield').stats) && !canPitch(kid('lonnie').stats));
  // Every kid is best somewhere, and at no more than two places.
  for (const each of ROSTER) assert.ok(bestAt(each.stats).length >= 1 && bestAt(each.stats).length <= 2);
});

test('nine kids in the field each have a place, with the best arm on the mound', () => {
  const nine = ['garfield', 'joejoe', 'brittany', 'lonnie', 'mitts', 'tank', 'dee', 'wheels', 'mo'].map(kid);
  const field = inTheField(nine);
  assert.deepEqual(Object.keys(field).sort(), ['catcher', 'centre', 'first', 'left', 'pitcher', 'right', 'second', 'short', 'third']);
  assert.equal(new Set(Object.values(field)).size, 9);
  assert.equal(field.pitcher.id, 'garfield');
  // The two with range and speed are up the middle, and the glove is behind the plate.
  assert.deepEqual([field.centre.id, field.short.id].sort(), ['brittany', 'joejoe']);
  assert.equal(field.catcher.id, 'mitts');
  // The one with no glove is not at first, which wants one.
  assert.notEqual(field.first.id, 'lonnie');
  // Behind a pitcher there is already, eight of them fill the other eight places.
  const behind = inTheField(nine.slice(1), { pitcher: true });
  assert.equal(behind.pitcher, undefined);
  assert.equal(Object.keys(behind).length, 8);
  // With too few, the places worth most are filled first.
  const few = inTheField([kid('joejoe'), kid('lonnie')], { pitcher: true });
  assert.deepEqual(Object.keys(few), ['centre', 'short']);
  assert.equal(few.centre.id, 'joejoe');
  assert.deepEqual(inTheField([]), {});
  assert.deepEqual(POSITIONS.map((position) => position.at).sort(), ['catcher', 'centre', 'first', 'left', 'right', 'second', 'short', 'third']);
});

test('a batting order has whoever gets on and runs first, and the big hitter fourth', () => {
  const nine = ['garfield', 'joejoe', 'brittany', 'lonnie', 'mitts', 'tank', 'dee', 'wheels', 'mo'].map(kid);
  const order = battingOrder(nine);
  assert.equal(order.length, 9);
  assert.equal(new Set(order).size, 9);
  assert.equal(order[0].id, 'joejoe');
  // Whoever hits it furthest of those left after the first three bats fourth.
  const rest = order.slice(3);
  assert.equal(order[3].stats.power, Math.max(...rest.map((each) => each.stats.power)));
  // The pitcher who can't hit is not near the top.
  assert.ok(order.indexOf(kid('garfield')) >= 4);
  assert.deepEqual(battingOrder([kid('tito')]), [kid('tito')]);
  assert.equal(battingOrder(nine.slice(0, 3)).length, 3);
});

test('a kid’s stats are their legs, arm, range and hands in the field, and 3 changes nothing', () => {
  const usual = fieldsAs({ speed: 3, velocity: 3, defense: 3, fielding: 3 });
  assert.deepEqual(usual, { runs: 1, throws: 1, reacts: -0, slips: 1 });
  assert.deepEqual(fieldsAs({}), usual);
  const joejoe = fieldsAs(kid('joejoe').stats);
  const lonnie = fieldsAs(kid('lonnie').stats);
  assert.ok(joejoe.runs > 1 && joejoe.reacts < 0 && joejoe.slips < 1);
  assert.ok(lonnie.runs < 1 && lonnie.reacts > 0 && lonnie.slips > 1);
  assert.ok(fieldsAs({ velocity: 5 }).throws > fieldsAs({ velocity: 1 }).throws);
  assert.ok(fieldsAs({ fielding: 7 }).slips >= 0.25);
});

test('somebody suits a place well, nearly, or not at all', () => {
  const all = (level, more = {}) => ({ ...Object.fromEntries(KEYS.map((key) => [key, level])), ...more });
  // Short and centre want range and speed, and ask the most.
  assert.deepEqual(['centre', 'short', 'first', 'left', 'pitcher'].map((place) => fits(place, all(4))), ['good', 'good', 'good', 'good', 'good']);
  assert.deepEqual(['centre', 'short', 'first', 'left', 'pitcher'].map((place) => fits(place, all(3))), ['fair', 'fair', 'good', 'good', 'good']);
  assert.deepEqual(['centre', 'short', 'first', 'left', 'pitcher'].map((place) => fits(place, all(1))), ['poor', 'poor', 'poor', 'poor', 'poor']);
  // First base only wants a glove, and a pitcher only an arm.
  assert.equal(fits('first', all(1, { fielding: 3 })), 'good');
  assert.equal(fits('pitcher', all(1, { pitching: 3, control: 3, velocity: 3, break: 2 })), 'good');
  assert.equal(fits('pitcher', all(5, { pitching: 2, control: 2, velocity: 2, break: 2 })), 'fair');
  assert.equal(fits('the moon', all(5)), 'poor');
  assert.equal(suited('centre', all(5)), 5);
  assert.ok(suited('short', kid('joejoe').stats) > suited('short', kid('lonnie').stats));
  assert.equal(suited('the moon', all(5)), 0);
});

test('two sides are picked from the kids: nine with a pitcher among them, and eight, and no kid on both', async () => {
  const { picked } = await import('../site/js/sides.js');
  const chances = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed += 1) {
    const { them, us } = picked(ROSTER, chances(seed));
    assert.equal(them.length, 9);
    assert.equal(us.length, 8);
    assert.equal(new Set([...them, ...us]).size, 17);
    assert.ok(them.some((each) => canPitch(each.stats)), `seed ${seed}`);
    // They are about as good as each other: neither side has all the best kids.
    const points = (side) => side.reduce((sum, each) => sum + KEYS.reduce((all, key) => all + each.stats[key] - 1, 0), 0) / side.length;
    assert.ok(Math.abs(points(them) - points(us)) < 4, `seed ${seed}: ${points(them)} against ${points(us)}`);
    seen.add(them.map((each) => each.id).sort().join());
  }
  // Not the same nine every time.
  assert.ok(seen.size > 20);
  // With only a few kids there are still two sides of what there is.
  const few = picked(ROSTER.slice(0, 3), chances(3));
  assert.equal(few.them.length + few.us.length, 3);
  assert.deepEqual(picked([], chances(1)), { them: [], us: [] });
});
