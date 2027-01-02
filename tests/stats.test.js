import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPitch } from '../site/js/positions.js';
import { BOOSTED, LEAST, MOST, PLAIN, POINTS, SKILLS, STATS, UNBUILT, USUAL, USUAL_POINTS, bare, buildFrom, does, fieldsAs, freshness, fromBefore, left, leftInTheArm, pitcherOrNot, placed, placedAt, placing, playsAs, pointsFrom, skillsOf, stepped, usualBuild } from '../site/js/stats.js';

const near = (actual, expected, what) => assert.ok(Math.abs(actual - expected) < 1e-9, `${what}: ${actual} is not ${expected}`);
// What everybody places points in, and what only a pitcher does.
const EVERYBODYS = ['contact', 'power', 'speed', 'fielding', 'defense', 'velocity'];
const A_PITCHERS = ['control', 'break', 'pitching'];
// A pitcher who is 3 all round, which takes eighteen points.
const allRound = () => usualBuild(18, true);

test('the stats are the ones there are, each said once: some for everybody, some a pitcher’s own, and bunting not yet', () => {
  const keys = STATS.map((stat) => stat.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const key of ['speed', 'bunt', 'power', 'contact', 'fielding', 'defense', 'pitching', 'control', 'velocity', 'break']) assert.ok(keys.includes(key), key);
  assert.deepEqual(STATS.filter((stat) => stat.soon).map((stat) => stat.key), ['bunt']);
  assert.deepEqual(STATS.filter((stat) => stat.pitchers).map((stat) => stat.key), A_PITCHERS);
  for (const stat of STATS) assert.ok(stat.name && stat.says);
  // A build places points in everybody's, and in a pitcher's own only if it is a pitcher's.
  assert.deepEqual(placing(bare()), EVERYBODYS);
  assert.deepEqual(placing(bare(true)), [...EVERYBODYS, ...A_PITCHERS]);
  // An arm is everybody's: it is how hard they throw from the field, as well as how hard they pitch.
  assert.equal(STATS.find((stat) => stat.key === 'velocity').name, 'Arm');
});

test('the usual build is no pitcher’s: 3 all round at the plate and in the field, with three points left to place', () => {
  const build = usualBuild();
  assert.equal(build.pitcher, false);
  for (const key of EVERYBODYS) assert.equal(build[key], USUAL);
  for (const key of [...A_PITCHERS, 'bunt']) assert.equal(build[key], LEAST);
  assert.equal(placed(build), 12);
  assert.equal(left(build), 3);
  // At the plate, on the bases and in the field it changes nothing.
  const plays = playsAs(build);
  for (const key of ['room', 'pop', 'legs']) near(plays[key], 1, key);
  assert.deepEqual(fieldsAs(build), { runs: 1, throws: 1, reacts: -0, slips: 1 });
  // On the mound it is less than the game is without stats, and it can't pitch.
  assert.ok(plays.green < 0.7 && plays.quick > 1 && plays.bite < 0 && plays.lasts < PLAIN.lasts);
  assert.equal(canPitch(build), false);
});

test('a pitcher’s usual build is 2 all round, and one that is 3 all round takes eighteen points and changes nothing', () => {
  const build = usualBuild(USUAL_POINTS, true);
  assert.equal(build.pitcher, true);
  for (const key of [...EVERYBODYS, ...A_PITCHERS]) assert.equal(build[key], 2);
  assert.deepEqual([placed(build), left(build)], [9, 6]);
  const even = allRound();
  for (const key of [...EVERYBODYS, ...A_PITCHERS]) assert.equal(even[key], USUAL);
  assert.deepEqual([placed(even), left(even, 18)], [18, 0]);
  const plays = playsAs(even);
  for (const key of ['room', 'pop', 'legs', 'green', 'quick']) near(plays[key], 1, key);
  assert.deepEqual([plays.heat, plays.bite], [0, 0]);
  // Without stats nothing is changed either, and a pitcher tires a notch every twelve pitches.
  assert.deepEqual(PLAIN, plays);
  assert.equal(PLAIN.lasts, 12);
  assert.equal(canPitch(even), true);
});

test('somebody who has built nothing plays as the game does everywhere but the mound', () => {
  for (const key of [...EVERYBODYS, 'bunt']) assert.equal(UNBUILT[key], USUAL);
  for (const key of A_PITCHERS) assert.equal(UNBUILT[key], LEAST);
  assert.equal(canPitch(UNBUILT), false);
  assert.deepEqual(fieldsAs(UNBUILT), { runs: 1, throws: 1, reacts: -0, slips: 1 });
});

test('fewer points make a build that is under the usual, and more leave some over', () => {
  assert.equal(usualBuild(6).contact, 2);
  assert.equal(left(usualBuild(6), 6), 0);
  assert.equal(usualBuild(5).contact, LEAST);
  assert.equal(left(usualBuild(5), 5), 5);
  assert.equal(usualBuild(30).contact, MOST);
  assert.equal(left(usualBuild(30), 30), 6);
  // A pitcher's go round nine stats, and so not as far.
  assert.equal(usualBuild(30, true).contact, 4);
  assert.equal(left(usualBuild(30, true), 30), 3);
});

test('a point goes on while there is one to place and a stat has room, and comes off again', () => {
  const build = usualBuild();
  const up = stepped(build, 'power', 1);
  assert.equal(up.power, 4);
  assert.equal(left(up), 2);
  const full = { ...build, power: 5, speed: 4 };
  assert.equal(left(full), 0);
  // No points left: nothing more goes on, until one comes off somewhere.
  assert.equal(stepped(full, 'contact', 1), full);
  const moved = stepped(stepped(full, 'defense', -1), 'contact', 1);
  assert.deepEqual([moved.defense, moved.contact, left(moved)], [2, 4, 0]);
  // Never past the top or under the bottom, and never into a stat that does nothing yet.
  const top = { ...usualBuild(), power: MOST, contact: LEAST };
  assert.equal(stepped(top, 'power', 1), top);
  assert.equal(stepped(top, 'contact', -1), top);
  assert.equal(stepped(build, 'bunt', 1), build);
  assert.equal(stepped(build, 'no-such-stat', 1), build);
  // Nor into a pitcher's own stat, for somebody who doesn't pitch.
  assert.equal(stepped(build, 'control', 1), build);
  assert.equal(stepped(bare(true), 'control', 1).control, 2);
});

test('somebody becomes a pitcher, or stops being one and has those points back', () => {
  const fielder = usualBuild();
  const pitcher = pitcherOrNot(fielder, true);
  assert.equal(pitcher.pitcher, true);
  // Nothing moves by itself: the pitcher's own stats are there to place points in.
  for (const key of EVERYBODYS) assert.equal(pitcher[key], fielder[key]);
  for (const key of A_PITCHERS) assert.equal(pitcher[key], LEAST);
  assert.equal(left(pitcher), 3);
  const placedSome = placedAt(placedAt(pitcher, 'control', 3), 'break', 2);
  assert.deepEqual([placedSome.control, placedSome.break, left(placedSome)], [3, 2, 0]);
  // Stopping puts a pitcher's own stats back to the least, and the points are there again.
  const stopped = pitcherOrNot(placedSome, false);
  assert.deepEqual([stopped.pitcher, stopped.control, stopped.break, stopped.pitching, left(stopped)], [false, LEAST, LEAST, LEAST, 3]);
  for (const key of EVERYBODYS) assert.equal(stopped[key], fielder[key]);
  // Saying what is already so changes nothing.
  assert.equal(pitcherOrNot(fielder, false), fielder);
  assert.equal(pitcherOrNot(placedSome, true), placedSome);
});

test('a build that was kept is put right: whole numbers in range, and no more placed than there are points', () => {
  assert.deepEqual(buildFrom(undefined), usualBuild());
  assert.deepEqual(buildFrom('lots'), usualBuild());
  // Somebody who doesn't pitch has nothing in a pitcher's own stats, whatever was kept there.
  const kept = buildFrom({ pitcher: false, contact: 5, power: 5, speed: 3, fielding: 4, defense: 2, velocity: 1, control: 5, break: 4, pitching: 3, bunt: 4 });
  assert.deepEqual([kept.contact, kept.power, kept.speed, kept.fielding, kept.defense, kept.velocity], [5, 5, 3, 4, 2, 1]);
  assert.deepEqual([kept.control, kept.break, kept.pitching, kept.bunt, kept.pitcher], [LEAST, LEAST, LEAST, LEAST, false]);
  assert.equal(placed(kept), 14);
  // A pitcher keeps theirs.
  const ace = buildFrom({ pitcher: true, contact: 2, velocity: 4, control: 5, break: 3, pitching: 4 });
  assert.deepEqual([ace.pitcher, ace.velocity, ace.control, ace.break, ace.pitching, placed(ace)], [true, 4, 5, 3, 4, 13]);
  // Odd values are the least there is.
  const odd = buildFrom({ pitcher: false, contact: 2.5, power: -3, speed: 99, fielding: 'x' });
  assert.deepEqual([odd.contact, odd.power, odd.speed, odd.fielding], [LEAST, LEAST, MOST, LEAST]);
  // With fewer points than it has placed, it loses them from the top.
  const fewer = buildFrom({ pitcher: true, contact: 5, power: 5, speed: 5, control: 3, velocity: 1, break: 1, pitching: 1 }, 8);
  assert.equal(placed(fewer), 8);
  assert.ok(Math.max(...placing(fewer).map((key) => fewer[key])) <= 3);
  assert.equal(fewer.velocity, LEAST);
});

test('a build from before there was fielding keeps what it placed, and is a pitcher’s if it had pitched', () => {
  // As builds were kept: seven stats with points in them, and fielding and defense at the least.
  const old = { contact: 3, power: 3, speed: 3, control: 3, velocity: 3, break: 3, pitching: 3, bunt: 1, fielding: 1, defense: 1 };
  assert.equal(fromBefore(old), true);
  const build = buildFrom(old);
  assert.equal(build.pitcher, true);
  for (const key of ['contact', 'power', 'speed', 'velocity', ...A_PITCHERS]) assert.equal(build[key], 3);
  assert.deepEqual([build.fielding, build.defense, placed(build), left(build)], [LEAST, LEAST, 14, 1]);
  // One that had put nothing into pitching is no pitcher's.
  const hitter = buildFrom({ contact: 5, power: 5, speed: 5, control: 1, velocity: 3, break: 1, pitching: 1, bunt: 1, fielding: 1, defense: 1 });
  assert.deepEqual([hitter.pitcher, hitter.velocity, placed(hitter)], [false, 3, 14]);
  // Once it has been kept again it says which it is, and isn't from before.
  assert.equal(fromBefore(build), false);
  assert.equal(fromBefore(usualBuild()), false);
  assert.equal(fromBefore(undefined), false);
});

test('a grown-up gives a player from five points to thirty, and fifteen unless they say', () => {
  assert.equal(pointsFrom(undefined), USUAL_POINTS);
  assert.equal(pointsFrom(20), 20);
  assert.equal(pointsFrom('12'), 12);
  assert.equal(pointsFrom(2), POINTS.min);
  assert.equal(pointsFrom(400), POINTS.max);
  assert.equal(pointsFrom('many'), USUAL_POINTS);
});

test('every stat does more the higher it is, and a boost takes it further still', () => {
  const at = (key, level) => playsAs({ ...allRound(), [key]: level });
  const afield = (key, level) => fieldsAs({ ...allRound(), [key]: level });
  assert.ok(at('contact', 5).room > at('contact', 3).room && at('contact', 1).room < 1);
  assert.ok(at('power', 5).pop > 1 && at('power', 1).pop < 1);
  assert.ok(at('speed', 5).legs > 1 && at('speed', 1).legs < 1);
  assert.ok(at('control', 5).green > 1 && at('control', 1).green < 1);
  // A quicker pitch takes less time.
  assert.ok(at('velocity', 5).quick < 1 && at('velocity', 1).quick > 1);
  assert.equal(at('velocity', 5).heat, 2);
  assert.equal(at('break', 1).bite, -2);
  assert.ok(at('power', BOOSTED).pop > at('power', MOST).pop);
  assert.ok(at('control', BOOSTED).green > at('control', MOST).green);
  // In the field: surer hands, off sooner, a harder throw and quicker to the ball.
  assert.ok(afield('fielding', 5).slips < 1 && afield('fielding', 1).slips > 1);
  assert.ok(afield('defense', 5).reacts < 0 && afield('defense', 1).reacts > 0);
  assert.ok(afield('velocity', 5).throws > 1 && afield('velocity', 1).throws < 1);
  assert.ok(afield('speed', 5).runs > 1 && afield('speed', 1).runs < 1);
  // A pitcher's own stats do nothing for a fielder, and a glove does nothing on the mound.
  for (const key of A_PITCHERS) assert.deepEqual(afield(key, 5), afield(key, 1), key);
  for (const key of ['fielding', 'defense']) assert.deepEqual(at(key, 5), at(key, 1), key);
  // Nothing is ever so low that it can't be played with.
  for (const stat of STATS) {
    const plays = at(stat.key, LEAST);
    for (const key of ['room', 'pop', 'legs', 'green', 'quick']) assert.ok(plays[key] > 0.6 && plays[key] < 1.5, `${stat.key} ${key}`);
  }
});

test('pitching is how long a pitcher lasts, and half a level of velocity with a little control and break', () => {
  const weak = playsAs({ ...allRound(), pitching: 1 });
  const strong = playsAs({ ...allRound(), pitching: 5 });
  assert.deepEqual([weak.lasts, strong.lasts], [8, 16]);
  assert.equal(playsAs({ ...allRound(), pitching: BOOSTED }).lasts, 20);
  assert.equal(strong.heat, 1);
  assert.equal(weak.heat, -1);
  assert.ok(strong.green > 1 && strong.green < playsAs({ ...allRound(), control: 5 }).green);
  assert.equal(strong.bite, 0.5);
});

test('a pitcher tires a notch at a time, and the green shrinks with each, to half at the least', () => {
  assert.equal(leftInTheArm(0, 12), 1);
  assert.equal(leftInTheArm(11, 12), 1);
  near(leftInTheArm(12, 12), 0.88, 'one notch');
  near(leftInTheArm(23, 12), 0.88, 'still one');
  near(leftInTheArm(24, 12), 0.88 ** 2, 'two notches');
  assert.equal(leftInTheArm(500, 12), 0.5);
  // One who lasts longer is fresher after as many pitches.
  assert.ok(leftInTheArm(30, 16) > leftInTheArm(30, 12));
  assert.ok(leftInTheArm(30, 8) < leftInTheArm(30, 12));
});

test('a gauge of a pitcher’s arm goes from full to empty as they get as tired as they can', () => {
  assert.equal(freshness(0, 12), 1);
  assert.ok(freshness(12, 12) < 1 && freshness(12, 12) > 0.8);
  assert.ok(freshness(36, 12) < freshness(24, 12));
  assert.equal(freshness(72, 12), 0);
  assert.equal(freshness(500, 12), 0);
  // It is empty about when the green has stopped shrinking.
  assert.equal(leftInTheArm(72, 12), 0.5);
});

test('somebody is five bars to look at: three stats as they are, and the glove and the arm evened out', () => {
  assert.deepEqual(SKILLS.map((skill) => skill.key), ['contact', 'power', 'speed', 'glove', 'mound']);
  // Every stat but bunting, which nobody does yet, is in one of them.
  assert.deepEqual(SKILLS.flatMap((skill) => skill.of).sort(), STATS.map((stat) => stat.key).filter((key) => key !== 'bunt').sort());
  const skills = skillsOf({ contact: 5, power: 1, speed: 4, fielding: 5, defense: 2, pitching: 1, control: 2, velocity: 3, break: 2 });
  assert.deepEqual(skills, { contact: 5, power: 1, speed: 4, glove: 3.5, mound: 2 });
  // Whatever is missing is the usual.
  assert.deepEqual(skillsOf({}), { contact: 3, power: 3, speed: 3, glove: 3, mound: 3 });
});

test('a stat is put at a level with one tap, as far as the points go', () => {
  const none = bare();
  assert.equal(placed(none), 0);
  assert.equal(left(none, 15), 15);
  const four = placedAt(none, 'power', 4, 15);
  assert.deepEqual([four.power, left(four, 15)], [4, 12]);
  // With two points left, a tap on the top of a stat at 1 gets it to 3.
  const nearly = { ...none, contact: 5, speed: 5, fielding: 5, velocity: 2 };
  assert.equal(left(nearly, 15), 2);
  assert.equal(placedAt(nearly, 'power', 5, 15).power, 3);
  // Down is free, and nothing goes below 1 or above 5.
  assert.equal(placedAt(nearly, 'contact', 2, 15).contact, 2);
  assert.equal(placedAt(nearly, 'contact', 0, 15).contact, 1);
  assert.equal(placedAt(none, 'power', 9, 30).power, 5);
  // The same build comes back when nothing changes, and a stat that takes no points is left alone.
  assert.equal(placedAt(four, 'power', 4, 15), four);
  assert.equal(placedAt(none, 'bunt', 4, 15), none);
  assert.equal(placedAt(none, 'power', 2.5, 15), none);
  // And so is a pitcher's own, for somebody who doesn't pitch.
  assert.equal(placedAt(none, 'control', 4, 15), none);
  assert.equal(placedAt(bare(true), 'control', 4, 15).control, 4);
});

test('what a stat does at a level is said against the game without stats', () => {
  assert.deepEqual(does('contact', 3), { says: 'As the game plays', better: 0 });
  assert.deepEqual(does('contact', 5), { says: '+16% room to swing early or late', better: 1 });
  assert.deepEqual(does('power', 1), { says: '−10% off the bat', better: -1 });
  assert.deepEqual(does('speed', 4), { says: '+6% running speed', better: 1 });
  assert.deepEqual(does('control', 5), { says: '+30% green on the meter', better: 1 });
  assert.deepEqual(does('velocity', 5), { says: '+12% on a throw', better: 1 });
  // In the field less is better: fewer bad throws, and less time before they are off.
  assert.deepEqual(does('fielding', 5), { says: '−50% bad throws', better: 1 });
  assert.deepEqual(does('fielding', 2), { says: '+25% bad throws', better: -1 });
  assert.deepEqual(does('defense', 5), { says: '−15% time to get going', better: 1 });
  assert.deepEqual(does('defense', 3), { says: 'As the game plays', better: 0 });
  assert.deepEqual(does('break', 2), { says: '−12% break on a pitch', better: -1 });
  assert.deepEqual(does('pitching', 5), { says: 'Tires every 16 pitches', better: 1 });
  assert.deepEqual(does('pitching', 3), { says: 'Tires every 12 pitches', better: 0 });
  // Every stat that takes points says something at every level.
  for (const stat of STATS.filter((each) => !each.soon)) for (let level = LEAST; level <= MOST; level += 1) assert.ok(does(stat.key, level).says.length > 5, `${stat.key} ${level}`);
  assert.deepEqual(does('bunt', 5), { says: '', better: 0 });
});
