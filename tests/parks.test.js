import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAIR, USUAL, around, farFromHome, laidOut, sprayOf } from '../site/js/field.js';
import { played, runnerAt } from '../site/js/fielding.js';
import { flown } from '../site/js/flight.js';
import { PARKS, parkCalled } from '../site/js/parks.js';
import { ranTo } from '../site/js/running.js';
import { drawn } from '../site/js/scenery.js';

const BAT = { x: 0, y: 1.5, z: 1.6 };
const hit = (speed, loft, spray, field) => {
  const up = (loft * Math.PI) / 180;
  const round = (spray * Math.PI) / 180;
  const fast = speed * field.lively;
  return flown(BAT, { x: fast * Math.cos(up) * Math.sin(round), y: fast * Math.sin(up), z: fast * Math.cos(up) * Math.cos(round) }, field);
};
const called = (id) => laidOut(parkCalled(id));

test('there are three parks, each with a name, a picture and a size of its own', () => {
  assert.deepEqual(PARKS.map((park) => park.id), ['travis-field', 'the-barn', 'omas-front-yard']);
  for (const park of PARKS) {
    assert.ok(park.name.length > 3);
    assert.match(park.icon, /^<path /);
    assert.equal(parkCalled(park.id), park);
  }
  assert.equal(parkCalled('the-moon'), PARKS[0]);
  assert.equal(parkCalled(undefined), PARKS[0]);
  const sizes = PARKS.map((park) => laidOut(park)).map((field) => [field.bases, field.mound.z, field.furthest, field.lively]);
  // Each is smaller than the one before, in every way, and its ball a little less lively.
  for (let nth = 1; nth < sizes.length; nth += 1) for (const [which, size] of sizes[nth].entries()) assert.ok(size < sizes[nth - 1][which]);
  assert.equal(USUAL.park, PARKS[0]);
});

test('a field has its bases a square apart, a mound inside them and nine fielders inside the fence', () => {
  for (const park of PARKS) {
    const field = laidOut(park);
    const [home, first, second, third, again] = field.around;
    assert.deepEqual(again, home);
    for (const [from, to] of [[home, first], [first, second], [second, third], [third, home]]) {
      assert.ok(Math.abs(Math.hypot(to.x - from.x, to.z - from.z) - field.bases) < 1e-9, park.id);
    }
    assert.ok(field.mound.z > field.bases * 0.6 && field.mound.z < second.z, park.id);
    assert.deepEqual(Object.keys(field.positions), ['pitcher', 'catcher', 'first', 'second', 'short', 'third', 'left', 'centre', 'right']);
    // The catcher is behind the plate, the same on every field.
    assert.deepEqual(field.positions.catcher, { x: 0, z: -3 });
    for (const [name, spot] of Object.entries(field.positions)) {
      const wall = field.fenceAt(sprayOf(spot));
      assert.ok(farFromHome(spot) < wall.far - 20, `${name} at ${park.id} is ${farFromHome(spot)} out, and the fence is at ${wall.far}`);
    }
    // The outfielders are out past the bases, and the infielders aren't.
    assert.ok(farFromHome(field.positions.centre) > second.z + 15, park.id);
    assert.ok(farFromHome(field.positions.short) < second.z + 15, park.id);
  }
});

test('a fence is as far and as tall as its park says, all the way round, with no gaps', () => {
  for (const park of PARKS) {
    const field = laidOut(park);
    let before;
    for (let degrees = -110; degrees <= 110; degrees += 0.5) {
      const wall = field.fenceAt(degrees);
      assert.ok(wall.far > field.bases * 2 && wall.far <= field.furthest + 1e-9, `${park.id} at ${degrees}`);
      assert.ok(wall.tall >= 3 && wall.tall <= 25, `${park.id} at ${degrees} is ${wall.tall} tall`);
      // Half a degree further round it is never more than a few feet nearer or further.
      if (before !== undefined) assert.ok(Math.abs(wall.far - before) < 4, `${park.id} jumps at ${degrees}`);
      before = wall.far;
    }
    for (const run of field.runs) assert.ok(run.fill && run.top && run.tall > 0, park.id);
    // Past its ends it goes on as it ended.
    assert.equal(field.fenceAt(-170).far, park.fence[0].far);
    assert.equal(field.fenceAt(170).far, park.fence.at(-1).far);
  }
});

test('a wall runs straight from one end to the other', () => {
  const field = called('the-barn');
  const barn = field.runs.find((run) => run.wall === 'barn');
  const [a, b] = [around(barn.far, barn.at), around(barn.to.far, barn.to.at)];
  for (let degrees = barn.at; degrees < barn.to.at; degrees += 2) {
    const wall = field.fenceAt(degrees);
    const spot = around(wall.far, degrees);
    // On the line between the two ends: no distance off it.
    const off = ((b.x - a.x) * (spot.z - a.z) - (b.z - a.z) * (spot.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(Math.abs(off) < 1e-6, `${degrees}: ${off}`);
    assert.equal(wall.tall, 20);
  }
  assert.ok(Math.abs(field.fenceAt(barn.at).far - barn.far) < 1e-9);
});

test('a ball that clears a low fence comes back off a tall wall', () => {
  const field = called('the-barn');
  // The same ball to left, where the fence is rails, and to right, at the barn.
  const overRails = hit(100, 26, -25, field);
  const atBarn = hit(100, 26, 25, field);
  assert.equal(overRails.kind, 'homer');
  assert.notEqual(atBarn.kind, 'homer');
  assert.ok(farFromHome(atBarn.rests) < field.fenceAt(25).far);
  // Hit high enough it goes over the barn too.
  assert.equal(hit(104, 30, 25, field).kind, 'homer');
});

test('a small yard is a home run sooner, though its ball is less lively', () => {
  const [travis, , yard] = PARKS.map((park) => laidOut(park));
  const there = hit(92, 30, 10, travis);
  const here = hit(92, 30, 10, yard);
  assert.notEqual(there.kind, 'homer');
  assert.equal(here.kind, 'homer');
  // The same swing doesn't carry as far in the yard.
  assert.ok(here.far < there.far);
  // A ground ball is one that comes down inside the bases, whatever they are.
  assert.equal(hit(60, 6, 0, yard).kind === 'grounder', hit(60, 6, 0, yard).lands.z < yard.bases);
});

test('a play is made on the field it is hit on: its bases, and its fielders where it has them', () => {
  for (const park of PARKS) {
    const field = laidOut(park);
    const play = played(hit(76, -3, -15, field), { on: [true, false, false], field });
    assert.equal(play.by, 'short', park.id);
    assert.ok(play.outs >= 1, park.id);
    assert.deepEqual(play.legs.second.at(-1).to, field.around[2], park.id);
    // The batter is as long getting to first as its bases are far apart.
    const batter = play.runners.find((runner) => runner.from === 0);
    assert.equal(batter.sets + field.bases / batter.speed, runnerAt(1, batter.speed, field.bases));
    const single = played(hit(86, 14, 24, field), { field });
    assert.ok(single.bases >= 1 && single.bases <= 3, park.id);
  }
});

test('a runner goes round the bases of the field they are on', () => {
  const yard = called('omas-front-yard');
  assert.deepEqual(ranTo(yard.bases, 1, undefined, 0, yard).spot, yard.around[1]);
  assert.equal(ranTo(yard.bases, 1, undefined, 0, yard).there, true);
  assert.equal(ranTo(yard.bases, 1).there, false);
  assert.deepEqual(ranTo(yard.bases * 2, 2, undefined, 1, yard).spot, yard.around[3]);
});

test('every park can be drawn: every piece has spots that are somewhere, and something to draw them with', () => {
  for (const park of PARKS) {
    const pieces = drawn(laidOut(park));
    assert.ok(pieces.length > 20, park.id);
    for (const piece of pieces) {
      const spots = piece.area ?? piece.line;
      assert.ok(Array.isArray(spots) && spots.length >= 2, park.id);
      for (const spot of spots) assert.ok([spot.x, spot.y ?? 0, spot.z].every(Number.isFinite), `${park.id}: ${JSON.stringify(spot)}`);
      assert.ok(piece.area ? piece.fill : piece.stroke, park.id);
    }
    // The foul lines go out to the fence where it is on each side.
    const lines = pieces.filter((piece) => piece.line?.length === 2 && piece.stroke === '#fff');
    const ends = lines.map((piece) => Math.round(farFromHome(piece.line[1])));
    for (const side of [-FAIR, FAIR]) assert.ok(ends.includes(Math.round(laidOut(park).fenceAt(side).far)), park.id);
  }
  // Something a park names that nobody knows how to draw is left out, and the rest is drawn.
  const odd = { ...PARKS[0], things: [{ kind: 'spaceship', far: 240, at: 0 }] };
  assert.ok(drawn(laidOut(odd)).length > 15);
});
