import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAIR, USUAL, around, farFromHome, heightAlong, laidOut, sprayOf } from '../site/js/field.js';
import { played, runnerAt } from '../site/js/fielding.js';
import { flown } from '../site/js/flight.js';
import { HOME_PARK, PARKS, parkCalled } from '../site/js/parks.js';
import { ranTo } from '../site/js/running.js';
import { doorOf, drawn } from '../site/js/scenery.js';
import { calledOut } from '../site/js/inning.js';

const BAT = { x: 0, y: 1.5, z: 1.6 };
const hit = (speed, loft, spray, field) => {
  const up = (loft * Math.PI) / 180;
  const round = (spray * Math.PI) / 180;
  const fast = speed * field.lively;
  return flown(BAT, { x: fast * Math.cos(up) * Math.sin(round), y: fast * Math.sin(up), z: fast * Math.cos(up) * Math.cos(round) }, field);
};
const called = (id) => laidOut(parkCalled(id));
const park = (id) => PARKS.find((each) => each.id === id);

test('there are three parks, each with a name, a picture and a size of its own', () => {
  assert.deepEqual(PARKS.map((park) => park.id), ['travis-field', 'the-barn', 'omas-front-yard']);
  for (const park of PARKS) {
    assert.ok(park.name.length > 3);
    assert.match(park.icon, /^<path /);
    assert.equal(parkCalled(park.id), park);
  }
  // Somebody who hasn't picked a park, or kept one there isn't, plays at the barn.
  assert.equal(HOME_PARK, 'the-barn');
  assert.equal(parkCalled('the-moon').id, 'the-barn');
  assert.equal(parkCalled(undefined).id, 'the-barn');
  const sizes = PARKS.map((park) => laidOut(park)).map((field) => [field.bases, field.mound.z, field.furthest, field.lively]);
  // Each is smaller than the one before, in every way, and its ball a little less lively.
  for (let nth = 1; nth < sizes.length; nth += 1) for (const [which, size] of sizes[nth].entries()) assert.ok(size < sizes[nth - 1][which]);
  // Everything is sized from the ball field, wherever anybody plays.
  assert.equal(USUAL.park.id, 'travis-field');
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

test('a fence is as far and as tall as its park says, all the way along, with no gaps', () => {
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

test('a fence is the back of fair ground: it ends a little way past each line, and foul ground is open', () => {
  for (const park of PARKS) {
    const field = laidOut(park);
    const [left, right] = [park.fence[0].at, park.fence.at(-1).at];
    assert.equal(left, -right, park.id);
    assert.ok(right > FAIR + 3 && right < FAIR + 12, `${park.id} ends at ${right}`);
    for (const degrees of [left, -FAIR, 0, FAIR, right]) assert.equal(field.fenced(degrees), true, `${park.id} at ${degrees}`);
    for (const degrees of [left - 1, right + 1, -90, 90, 180]) assert.equal(field.fenced(degrees), false, `${park.id} at ${degrees}`);
    // Nothing is drawn along a fence that isn't there: what runs along it stops where it does.
    for (const end of [park.look.track?.from, park.look.track?.to].filter((each) => each !== undefined)) assert.ok(Math.abs(end) <= right, park.id);
    // A ball on the ground down the line still comes to the fence and stops there.
    const struck = (spray) => {
      const round = (spray * Math.PI) / 180;
      return flown({ x: 0, y: 1.5, z: 1.6 }, { x: 140 * Math.cos(0.05) * Math.sin(round), y: 140 * Math.sin(0.05), z: 140 * Math.cos(0.05) * Math.cos(round) }, field);
    };
    const fair = struck(FAIR - 1);
    assert.notEqual(fair.kind, 'foul', park.id);
    assert.ok(farFromHome(fair.rests) <= field.fenceAt(FAIR - 1).far + 1e-6, park.id);
    // One that is well foul has nothing to stop it, and rolls on past where a fence would be.
    const foul = struck(right + 12);
    assert.equal(foul.kind, 'foul', park.id);
    assert.ok(farFromHome(foul.rests) > field.fenceAt(right + 12).far + 5, `${park.id}: a foul ball stopped ${farFromHome(foul.rests)} out`);
    assert.equal(foul.off, undefined, park.id);
  }
});

test('the barn is straight out, close and tall, with a low end, and it is all one straight wall', () => {
  const field = called('the-barn');
  const [barn, low] = ['barn', 'lean-to'].map((wall) => field.runs.find((run) => run.wall === wall));
  assert.deepEqual([barn.to, low.straight], [park('the-barn').fence.find((spot) => spot.wall === 'lean-to'), true]);
  const [a, b] = [around(barn.far, barn.at), around(low.to.far, low.to.at)];
  for (let degrees = barn.at; degrees <= low.to.at; degrees += 1) {
    const wall = field.fenceAt(degrees);
    const spot = around(wall.far, degrees);
    // On the line between the barn's two ends: no distance off it.
    const off = ((b.x - a.x) * (spot.z - a.z) - (b.z - a.z) * (spot.x - a.x)) / Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(Math.abs(off) < 1e-6, `${degrees}: ${off}`);
  }
  // All of center field is the barn: whatever a batter sees from behind the plate, and
  // nowhere else is as near.
  for (let degrees = -18; degrees <= 20; degrees += 2) assert.ok(['barn', 'lean-to'].includes(field.runs[field.fenceAt(degrees).run].wall), `${degrees}`);
  for (const degrees of [-45, -30, 40, 45]) assert.ok(field.fenceAt(degrees).far > field.fenceAt(0).far + 10, `${degrees}`);
  // The house is a long way past the left field fence.
  const house = park('the-barn').things.find((thing) => thing.kind === 'farmhouse');
  assert.ok(house.at < -30 && house.at > -FAIR - 5 && house.far > field.fenceAt(house.at).far + 100);
});

test('a dugout runs along its foul line, on the side that isn’t the field, with a way in at the end nearest home', () => {
  // The barn has the old shed, by third. The ball field has one each side.
  const byLine = (id) => park(id).things.filter((thing) => thing.kind === 'dugout').map((thing) => thing.line);
  assert.deepEqual([byLine('the-barn'), byLine('travis-field'), byLine('omas-front-yard')], [[-FAIR], [-FAIR, FAIR], []]);
  for (const id of ['the-barn', 'travis-field']) {
    const field = called(id);
    for (const dugout of park(id).things.filter((thing) => thing.kind === 'dugout')) {
      const side = Math.sign(dugout.line);
      const bare = drawn(laidOut({ ...park(id), things: [] })).length;
      const pieces = drawn(laidOut({ ...park(id), things: [dugout] })).slice(bare);
      assert.ok(pieces.length > 12, id);
      for (const piece of pieces) {
        for (const spot of piece.area ?? piece.line) {
          // Foul: past the line, on its own side. And no further along than the base it is by.
          assert.ok(spot.x * side - spot.z > 5, `${id}: ${JSON.stringify(spot)} is in the field`);
          assert.ok(farFromHome(spot) < field.bases * 1.6 && (spot.y ?? 0) <= 10.5, id);
        }
      }
      const door = doorOf(dugout);
      assert.ok(door.x * side - door.z > 15 && farFromHome(door) < farFromHome(field.around[2]) / 2, `${id}: ${JSON.stringify(door)}`);
      assert.equal(door.y, 0);
    }
  }
});

test('the barn is as tall, wherever a ball gets to it, as its roof is drawn there', () => {
  const field = called('the-barn');
  const [barn, low] = ['barn', 'lean-to'].map((wall) => field.runs.find((run) => run.wall === wall));
  // Its roof rises from the eave at its left end to a ridge, and comes down to the low end.
  assert.deepEqual(barn.roof, [[0, 13.3], [0.1, 23], [0.8, 23], [1, 15.5]]);
  assert.deepEqual(low.roof, [[0, 15.5], [1, 9.5]]);
  assert.equal(heightAlong(barn.roof, 0.05), (13.3 + 23) / 2);
  assert.deepEqual([heightAlong(barn.roof, -1), heightAlong(barn.roof, 0.5), heightAlong(barn.roof, 0.9), heightAlong(barn.roof, 2)], [13.3, 23, (23 + 15.5) / 2, 15.5]);
  // Straight out it is the ridge. At the left end it is low, and the low end comes down to its eave.
  assert.equal(field.fenceAt(0).tall, 23);
  assert.ok(Math.abs(field.fenceAt(barn.at).tall - 13.3) < 1e-6);
  assert.ok(field.fenceAt(barn.at + 1).tall > 13.3 && field.fenceAt(barn.at + 1).tall < 23);
  assert.ok(Math.abs(field.fenceAt(low.to.at - 0.001).tall - 9.5) < 0.01);
  // Where the barn meets its low end they are the same height, so there is no step in the roof.
  assert.ok(Math.abs(field.fenceAt(low.at - 0.001).tall - field.fenceAt(low.at + 0.001).tall) < 0.01);
  // It is never taller than it says, and the roof is always above the eave or at it.
  for (let degrees = barn.at; degrees < low.to.at; degrees += 0.5) {
    const { tall, run } = field.fenceAt(degrees);
    assert.ok(tall <= field.runs[run].tall + 1e-9 && tall >= field.runs[run].eave - 1e-9, `${degrees}: ${tall}`);
  }
  // A fence that is only a fence is as tall as it says, all the way along.
  assert.equal(field.fenceAt(40).tall, 3.5);
  assert.equal(called('travis-field').fenceAt(12).tall, 4);
});

test('a ball that gets to the barn below the top of its roof comes back, however near the top', () => {
  const field = called('the-barn');
  const wall = field.fenceAt(0);
  // How high a ball is as it gets as far out as the barn.
  const highAtTheBarn = (flight) => {
    for (let when = 0; when < flight.lasts; when += 0.01) if (farFromHome(flight.at(when)) >= wall.far - 0.3) return flight.at(when).y;
    return 0;
  };
  // The same swing, hit a little higher each time: every one that is under the ridge as
  // it gets there comes back off the roof, and every one that is over it is gone.
  let [highestBack, lowestOver] = [0, Infinity];
  for (let loft = 24; loft <= 40; loft += 0.25) {
    const flight = hit(96, loft, 0, field);
    const high = highAtTheBarn(flight);
    if (flight.kind === 'homer') lowestOver = Math.min(lowestOver, high);
    else {
      assert.equal(flight.off?.roof, high > field.runs[wall.run].eave, `${loft}: ${high}`);
      highestBack = Math.max(highestBack, high);
    }
  }
  assert.ok(highestBack > 21.5 && highestBack <= 23.2, `the highest that came back was ${highestBack} up`);
  assert.ok(lowestOver >= 22.8 && lowestOver < 25, `the lowest that went over was ${lowestOver} up`);
  assert.ok(lowestOver > highestBack - 0.5);
  // At the low end the same is so, where its roof is: lower.
  assert.equal(hit(88, 30, 19, field).kind, 'homer');
  assert.notEqual(hit(88, 30, 0, field).kind, 'homer');
});

test('a ball that clears a low fence comes back off the barn, unless it is hit high', () => {
  const field = called('the-barn');
  // The same ball to right, over the rails, and straight out, at the barn.
  const overRails = hit(90, 30, 40, field);
  const atBarn = hit(90, 30, 0, field);
  assert.equal(overRails.kind, 'homer');
  assert.equal(overRails.off, undefined);
  assert.notEqual(atBarn.kind, 'homer');
  assert.ok(farFromHome(atBarn.rests) <= field.fenceAt(0).far + 1e-6);
  // Hit high enough it goes over the barn too, and its low end takes less.
  assert.equal(hit(100, 40, 0, field).kind, 'homer');
  assert.notEqual(hit(88, 30, 0, field).kind, 'homer');
  assert.equal(hit(88, 30, 17, field).kind, 'homer');
});

test('a ball that comes down on the barn roof runs down it and drops off the eave', () => {
  const field = called('the-barn');
  const barn = field.runs.find((run) => run.wall === 'barn');
  const onTheRoof = hit(88, 30, 0, field);
  const offTheFront = hit(96, 20, 0, field);
  assert.deepEqual([onTheRoof.off.roof, field.runs[onTheRoof.off.run].wall], [true, 'barn']);
  assert.deepEqual([offTheFront.off.roof, field.runs[offTheFront.off.run].wall], [false, 'barn']);
  // On the roof it stays at the wall, coming down slower than a ball falls, as far as the eave.
  const wall = field.fenceAt(0).far;
  const [early, later] = [onTheRoof.at(onTheRoof.off.after + 0.2), onTheRoof.at(onTheRoof.off.after + 0.7)];
  for (const spot of [early, later]) assert.ok(Math.abs(farFromHome(spot) - wall) < 0.5 && spot.y > barn.eave, JSON.stringify(spot));
  assert.ok(later.y < early.y && early.y - later.y < 4);
  // So it is a good deal longer coming down than one that only hits the front and drops.
  assert.ok(onTheRoof.downAfter - onTheRoof.off.after > 1.2);
  assert.ok(offTheFront.downAfter - offTheFront.off.after < 0.9);
  // It comes down at the foot of the barn, a little way back toward home.
  assert.ok(farFromHome(onTheRoof.lands) < wall && farFromHome(onTheRoof.lands) > wall - 8);
  // A fence that is only a fence has no roof to land on.
  assert.equal(hit(96, 16, 40, field).off?.roof ?? false, false);
  assert.equal(hit(100, 24, 0, called('travis-field')).off?.roof ?? false, false);
});

test('a ball off a wall is picked up, and never caught', () => {
  const field = called('the-barn');
  const offTheBarn = hit(88, 30, 0, field);
  const play = played(offTheBarn, { field });
  assert.equal(play.caught, false);
  assert.equal(play.outs, 0);
  assert.ok(play.bases >= 1);
  assert.ok(play.at >= offTheBarn.downAfter - 1e-6);
  // The same fielder does catch one that comes down in front of the barn.
  const inFront = hit(70, 40, 0, field);
  assert.equal(inFront.off, undefined);
  assert.equal(played(inFront, { field }).caught, true);
  // And it is called for what it came off.
  assert.equal(calledOut({ bases: 2, outs: 0, runs: 0, runners: [] }, 135, false, 'the barn roof').says, 'Off the barn roof');
  assert.equal(calledOut({ bases: 2, outs: 0, runs: 1, runners: [] }, 135, false, 'the barn roof').says, 'A run scores');
  assert.equal(calledOut({ bases: 1, outs: 0, runs: 0, runners: [] }, 90).says, 'Safe!');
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
      // Words are at one spot, so tall, in some color. Anything else is an area or a line.
      const spots = piece.says === undefined ? (piece.area ?? piece.line) : [piece.at, piece.at];
      assert.ok(Array.isArray(spots) && spots.length >= 2, park.id);
      for (const spot of spots) assert.ok([spot.x, spot.y ?? 0, spot.z].every(Number.isFinite), `${park.id}: ${JSON.stringify(spot)}`);
      assert.ok(piece.says === undefined ? (piece.area ? piece.fill : piece.stroke) : piece.fill && piece.tall > 0, park.id);
    }
    // The foul lines go out to the fence where it is on each side.
    const lines = pieces.filter((piece) => piece.line?.length === 2 && piece.stroke === '#fff');
    const ends = lines.map((piece) => Math.round(farFromHome(piece.line[1])));
    for (const side of [-FAIR, FAIR]) assert.ok(ends.includes(Math.round(laidOut(park).fenceAt(side).far)), park.id);
  }
  // Everything a park says stands around it is something that can be drawn.
  for (const each of PARKS) {
    const bare = drawn(laidOut({ ...each, things: [] })).length;
    for (const thing of each.things) assert.ok(drawn(laidOut({ ...each, things: [thing] })).length > bare, `${each.id}: ${thing.kind}`);
  }
  // What is near, on the grass, is drawn after the ground it stands on, and so is on top of it.
  const barnyard = drawn(called('the-barn'));
  const plate = barnyard.findLastIndex((piece) => piece.fill === '#fff' && piece.area?.length === 5);
  assert.ok(plate > 0 && plate < barnyard.length - 10);
  // In Oma's yard the barn is past the left field corner, the swings are left field, and
  // the farmhouse is right of center.
  const yard = Object.fromEntries(park('omas-front-yard').things.map((thing) => [thing.kind, thing]));
  assert.ok(yard.barn.at < -FAIR && yard.playset.at < -10 && yard.playset.at > -FAIR && yard.farmhouse.at > 10 && yard.farmhouse.at < FAIR);
  for (const thing of Object.values(yard)) assert.ok(thing.far > called('omas-front-yard').fenceAt(thing.at).far + 10, thing.kind);
  // The barn has bare ground along its foot and a plowed field past its right field, and
  // Oma's yard a gravel drive all the way round.
  const fills = (id) => drawn(called(id)).map((piece) => piece.fill);
  assert.ok(fills('the-barn').includes('#b89262') && fills('the-barn').includes(park('the-barn').look.track.fill));
  assert.ok(fills('omas-front-yard').includes(park('omas-front-yard').look.track.fill));
  assert.ok(!fills('travis-field').includes('#b89262'));
  // The ball field's scoreboard has a place for each side's runs and the inning, and lamps
  // for three balls, two strikes and two outs, each of which can be lit.
  const board = drawn(called('travis-field')).filter((piece) => piece.name);
  assert.deepEqual(board.filter((piece) => piece.says !== undefined).map((piece) => piece.name).sort(), ['guest', 'home', 'inning']);
  const lamps = board.filter((piece) => piece.area);
  assert.deepEqual(lamps.map((piece) => piece.name).sort(), ['ball-0', 'ball-1', 'ball-2', 'out-0', 'out-1', 'strike-0', 'strike-1']);
  for (const lamp of lamps) assert.ok(lamp.lit && lamp.dark && lamp.lit !== lamp.dark && lamp.fill === lamp.dark, lamp.name);
  for (const id of ['the-barn', 'omas-front-yard']) assert.equal(drawn(called(id)).filter((piece) => piece.name).length, 0, id);
  // Past its fence is a town and not hills: a walk, a parking lot with cars in it, a
  // playground, and the trees a long way back.
  const travis = park('travis-field');
  assert.ok(travis.look.beyond.lots.length === 1 && travis.look.beyond.walk.wide > 0);
  assert.ok(travis.things.filter((thing) => thing.kind === 'car' || thing.kind === 'truck').length >= 8);
  assert.ok(travis.things.some((thing) => thing.kind === 'playset') && travis.things.some((thing) => thing.kind === 'shelter'));
  assert.ok(travis.look.beyond.reaches.every((reach) => reach.out > 400));
  for (const thing of travis.things.filter((each) => each.far)) assert.ok(thing.far >= 200, thing.kind);
  // Something a park names that nobody knows how to draw is left out, and the rest is drawn.
  const odd = { ...PARKS[0], things: [{ kind: 'spaceship', far: 240, at: 0 }] };
  assert.ok(drawn(laidOut(odd)).length > 15);
});
