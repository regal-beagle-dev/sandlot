// Sandlot. A pitcher throws strikes to the parts of the zone a player picks, the player
// swings, and a ball that is hit is followed by the camera while the batter runs. There are
// two ways to play: batting practice, which is a bucket of balls and nobody in the field,
// and an inning, with fielders who play by themselves, three strikes and three outs.
//
// This file is the game as it is played: who is batting, the pitch, the swing, the play and
// the count. The rules of each are in the files beside it.

import { bestWith, called, counted, empty, fresh } from './bucket.js';
import { BEHIND_THE_PLATE, following, turned } from './camera.js';
import { OUT_FRONT, inTheBox, swung, usualSpot } from './contact.js';
import { BACKSTOP, BASES, MOUND, ofFigure, onTheGround } from './field.js';
import { played } from './fielding.js';
import { flown } from './flight.js';
import { OUTS, STRIKES_OUT, after, begun, calledOut, over } from './inning.js';
import { choicesFrom, keepSound, rulesFrom, soundOn } from './kept.js';
import { PARTS, SPEEDS, aimedAt, arrivesAt, partPicked, thrown } from './pitch.js';
import { AROUND, RUNS, basesFor, ranTo } from './running.js';
import { Scene } from './scene.js';
import { Sounds } from './sounds.js';
import { standIn } from './standin.js';
import { Team } from './team.js';
import { VERSION } from './version.js';

// The arcade's script. Outside the arcade it isn't there, and the game plays on without it:
// no menu, nobody batting, nothing recorded, and players this game draws for itself.
const { jamma } = await import('/jamma.js').catch(() => ({}));

const main = document.querySelector('main');
const find = (selector) => main.querySelector(selector);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const scene = new Scene(find('.stage'));
const sounds = new Sounds(soundOn());

// A swing is quicker than the arcade plays it, so the bat is over the plate soon after the
// tap: that long after, as the arcade's swing has it two fifths of the way through.
const SWING_SPEED = 1.6;
const CONTACT_MS = (700 * 0.4) / SWING_SPEED;
const SWING_MS = 700 / SWING_SPEED;
// The ball leaves a pitcher's hand this long into the pitch.
const RELEASE_MS = 980 * 0.45;
const BETWEEN_MS = 1300;
const AFTER_A_HOMER_MS = 2200;
const A_STEP = 0.3;
// How much of the field the camera shows round a runner it is following, in feet.
const ROUND_A_RUNNER = 50;

const ON_THE_MOUND = { x: 0, y: MOUND.tall, z: MOUND.z };
const USUAL_RELEASE = { x: 0.9, y: MOUND.tall + 3.3, z: MOUND.z };
const ROWS = ['High', 'Middle', 'Low'];
const COLUMNS = ['left', 'middle', 'right'];
const ANYWHERE = Array(PARTS).fill(true);

const stances = Array.isArray(jamma?.stances) ? jamma.stances : [];

// A newer arcade gives a player a body that moves. Without one, this game draws its own.
const figureOf = (who) => jamma?.figure?.(who) ?? standIn();
const team = new Team(scene, find('.fielders'), figureOf);

let player;
let batter;
let pitcher;
let choices = choicesFrom(undefined, stances);
let rules = rulesFrom(undefined);
let spot = usualSpot(choices.hand);
// Batting practice counts a bucket. An inning counts strikes, outs and runs.
let mode = 'practice';
let tally = fresh();
let inning = begun();
let run;
// Which go this is. Anything still waiting from an earlier one sees it has moved on.
let go = 0;
let pitch;
let hit;
let swingingUntil = 0;
let held;
let camera = BEHIND_THE_PLATE;
let frameAt = 0;

const show = (screen) => {
  main.dataset.screen = screen;
};
const playing = () => main.dataset.screen === 'practice';
const flying = () => Boolean(pitch) && !pitch.over;
const capital = (words) => words.charAt(0).toUpperCase() + words.slice(1);

function say(call, says, big = false) {
  find('.call').textContent = call;
  find('.says').textContent = says;
  find('.said').classList.toggle('shout', big);
}

// A row of marks for a count that somebody too small to read can follow: so many of them,
// and so many of those filled in.
const pips = (name, of, filled) =>
  `<span class="pips ${name}">${Array.from({ length: of }, (_, nth) => `<i${nth < filled ? ' class="made"' : ''}></i>`).join('')}</span>`;

function count() {
  if (mode === 'inning') {
    const board = find('.count');
    board.setAttribute('aria-label', `Outs ${inning.outs}, strikes ${inning.strikes}, runs ${inning.runs}`);
    board.innerHTML = `Outs ${pips('outs', OUTS, inning.outs)} Strikes ${pips('strikes', STRIKES_OUT, inning.strikes)} Runs <b>${inning.runs}</b>`;
    return;
  }
  find('.count').removeAttribute('aria-label');
  const ball = Math.min(tally.balls + 1, tally.of);
  const more = [`Fair ${tally.fair}`, `Home runs ${tally.homers}`];
  if (tally.longest) more.push(`Longest ${tally.longest} ft`);
  find('.count').textContent = `Ball ${ball} of ${tally.of} · ${more.join(' · ')}`;
}

// Who is on base, as spots on the field.
const onBase = () => inning.on.flatMap((is, base) => (is ? [AROUND[base + 1]] : []));

// Whoever is on base is the batter again, as many times over as there are runners.
const onTheBases = [];
function standOnBase(spots) {
  while (onTheBases.length < spots.length) {
    const figure = figureOf(player);
    const element = document.createElement('div');
    element.className = 'fielder';
    element.append(figure.element);
    find('.fielders').append(element);
    onTheBases.push({ figure, element, doing: '' });
  }
  onTheBases.forEach((runner, nth) => {
    const where = spots[nth];
    runner.element.hidden = !where;
    if (!where) return;
    const moving = runner.spot && Math.hypot(where.x - runner.spot.x, where.z - runner.spot.z) > 0.01;
    const doing = moving ? (where.x >= runner.spot.x ? 'right' : 'left') : 'waiting';
    runner.spot = where;
    scene.stand(runner.element, where);
    if (doing === runner.doing) return;
    runner.doing = doing;
    runner.figure.facing?.(moving ? doing : 'front');
    void runner.figure.play(moving ? 'run' : 'idle');
  });
}

function clearTheBases() {
  for (const { figure, element } of onTheBases.splice(0)) {
    figure.stop();
    element.remove();
  }
}

const keep = () =>
  jamma?.save({ hand: choices.hand, stance: choices.stance, parts: choices.parts, best: choices.best, mostRuns: choices.mostRuns });

function cast(others) {
  batter?.stop();
  pitcher?.stop();
  team.leave();
  clearTheBases();
  batter = figureOf(player);
  // A brother or a sister pitches, when there is one.
  pitcher = figureOf(others[Math.floor(Math.random() * others.length)]);
  find('.batter').replaceChildren(batter.element);
  find('.pitcher').replaceChildren(pitcher.element);
  pitcher.glove?.(true);
  void pitcher.play('idle');
  scene.stand(find('.pitcher'), ON_THE_MOUND);
}

// Stands the batter in their box, the way they like to stand.
function stand(where = usualSpot(choices.hand)) {
  spot = inTheBox(where, choices.hand);
  main.dataset.side = choices.hand === 'left' ? 'left' : 'right';
  batter.facing?.('away');
  batter.hold('bat');
  void batter.play('bat', { stance: choices.stance, hand: choices.hand });
  scene.stand(find('.batter'), spot);
}

function fillReady() {
  find('.who').textContent = player?.nickname ?? '';
  find('.bats-left').setAttribute('aria-pressed', String(choices.hand === 'left'));
  find('.bats-right').setAttribute('aria-pressed', String(choices.hand === 'right'));
  find('.stands').hidden = stances.length < 2;
  find('.stance-name').textContent = choices.stance.replace('-', ' ');
  const bests = [];
  if (choices.mostRuns) bests.push(`Most runs in an inning: ${choices.mostRuns}`);
  if (choices.best?.fair) bests.push(`Best bucket: ${choices.best.fair} fair, ${choices.best.longest} feet`);
  find('.best').textContent = bests.join('. ');
}

function fillParts() {
  find('.parts').replaceChildren(
    ...Array.from({ length: PARTS }, (_, part) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `${ROWS[Math.floor(part / 3)]} and ${COLUMNS[part % 3]}`);
      button.setAttribute('aria-pressed', String(choices.parts[part]));
      button.addEventListener('click', () => {
        const parts = choices.parts.map((on, each) => (each === part ? !on : on));
        // With none picked, pitches come anywhere, so all of them are.
        choices.parts = parts.some(Boolean) ? parts : parts.map(() => true);
        sounds.play('tap');
        fillParts();
        keep();
      });
      return button;
    }),
  );
  scene.pitchTo(choices.parts);
}

// Back behind the plate: nothing in the air, the fielders where they stand, and whoever is
// on base waiting there.
function backBehindThePlate() {
  hit = undefined;
  camera = BEHIND_THE_PLATE;
  scene.look(camera);
  main.dataset.view = 'bat';
  scene.ball(null);
  scene.track(null);
  if (team.out) team.home();
  scene.gloves(team.out ? team.spots : []);
  scene.runners(mode === 'inning' ? onBase() : []);
  for (const runner of onTheBases) runner.spot = undefined;
  standOnBase(mode === 'inning' ? onBase() : []);
  say('', '');
}

function quiet() {
  go += 1;
  pitch = undefined;
  backBehindThePlate();
}

async function whoIsPlaying() {
  quiet();
  show('menu');
  const players = await jamma.players();
  find('.players').replaceChildren(
    ...players.map((each) => {
      const button = document.createElement('button');
      button.type = 'button';
      const drawn = jamma.avatar(each);
      if (drawn) button.append(drawn);
      button.append(each.nickname);
      button.addEventListener('click', () => enter(each, players));
      return button;
    }),
  );
  // An arcade with no players yet can still be played. The lobby asks whose game it was.
  find('.nobody').hidden = players.length > 0;
  find('.just-play').hidden = players.length > 0;
}

async function enter(who, players = []) {
  sounds.play('tap');
  player = who ?? undefined;
  if (player) await jamma.pick(player.id);
  const [saved, settings] = await Promise.all([jamma?.load(), jamma?.settings?.()]);
  choices = choicesFrom(saved, stances);
  rules = rulesFrom(settings);
  cast(players.filter((each) => each.id !== player?.id));
  getReady();
}

function getReady() {
  team.leave();
  mode = 'practice';
  main.dataset.mode = mode;
  tally = fresh(rules.balls);
  inning = begun();
  quiet();
  stand();
  fillReady();
  fillParts();
  count();
  show('ready');
}

function playBall(as) {
  mode = as;
  main.dataset.mode = mode;
  tally = fresh(rules.balls);
  inning = begun();
  if (mode === 'inning') team.takeTheField(pitcher, find('.pitcher'));
  else team.leave();
  // In an inning the pitcher throws where they like. In practice the batter says.
  scene.pitchTo(mode === 'inning' ? ANYWHERE : choices.parts);
  quiet();
  const mine = go;
  run = jamma?.start({ version: VERSION });
  sounds.play('tap');
  count();
  show('practice');
  void wait(900).then(() => throwOne(mine));
}

// One pitch: the wind-up, the ball out of the hand, and on its way to the part it is for.
async function throwOne(mine) {
  if (mine !== go) return;
  pitcher.hold('ball');
  await pitcher.play('wind-up', { windup: 'classic', slot: 'three-quarter' });
  if (mine !== go) return;
  let from;
  void pitcher.play('pitch', { next: 'idle', when: { release: () => (from = handOf(pitcher)) } });
  await wait(RELEASE_MS);
  if (mine !== go) return;
  from ??= handOf(pitcher) ?? USUAL_RELEASE;
  pitcher.hold(null);
  const to = aimedAt(partPicked(mode === 'inning' ? ANYWHERE : choices.parts));
  const takes = SPEEDS[rules.speed];
  pitch = { from, to, takes, since: performance.now(), at: thrown(from, to, takes), over: false };
}

function handOf(figure) {
  const hand = figure.at?.('hand-throwing');
  return hand ? ofFigure(ON_THE_MOUND, hand) : undefined;
}

function swing() {
  const now = performance.now();
  if (hit) {
    // Once a ball is down there is nothing to wait for: a tap goes on to the next pitch.
    if (hit.called && !hit.over) {
      hit.over = true;
      void goOn(0);
    }
    return;
  }
  if (now < swingingUntil) return;
  swingingUntil = now + SWING_MS;
  void batter.play('swing', { speed: SWING_SPEED, next: 'bat' });
  if (!flying() || pitch.swungAt) return;
  pitch.swungAt = now;
  const thrownThen = pitch;
  setTimeout(() => meet(thrownThen), CONTACT_MS);
}

// The bat is over the plate: does it meet the ball?
function meet(thrownThen) {
  if (pitch !== thrownThen || pitch.over) return;
  const { from, to, takes, since, swungAt } = pitch;
  const line = spot.z + OUT_FRONT;
  const crosses = arrivesAt(from, to, takes, line);
  const ball = pitch.at(crosses);
  const result = swung({ early: swungAt + CONTACT_MS - (since + crosses), ball, batter: spot, hand: choices.hand, takes });
  if (result.kind === 'missed') {
    pitch.missed = result;
    sounds.play('whiff');
    return;
  }
  pitch = undefined;
  const flight = flown({ x: ball.x, y: ball.y, z: line }, result.velocity);
  // With a team in the field the play is theirs. In practice a fair ball is a single.
  const play = team.out ? played(flight) : { bases: basesFor(flight.kind), foul: flight.kind === 'foul', ends: flight.lasts };
  // A batter runs to first whatever comes of it, unless it is foul.
  const runs = play.foul ? 0 : Math.max(1, play.bases);
  hit = { flight, play, runs, since: performance.now(), timing: result.timing, ran: 0, heading: '', leads: [...inning.on] };
  sounds.play(play.foul ? 'foul' : 'crack');
  say('', capital(result.timing));
  main.dataset.view = 'field';
  if (runs > 0) {
    batter.hold(null);
    void batter.play('run');
  }
}

// The batter on their way round the bases, with whoever was on ahead of them, in the
// picture and on the map. Answers where the batter is.
function runOn(seconds, since) {
  if (hit.runs === 0) return undefined;
  // Caught, the batter has nowhere to go.
  const caught = hit.play.out === 'caught' && since >= hit.play.at;
  if (!hit.home && !caught) hit.ran += RUNS * seconds;
  const { spot: where, heading, there } = ranTo(hit.ran, hit.runs, spot);
  if (heading !== hit.heading && !caught) {
    hit.heading = heading;
    batter.facing?.(heading);
  }
  scene.stand(find('.batter'), where);
  // The ones ahead go as far as the batter does, when the batter gets on.
  const moves = hit.play.out ? 0 : Math.min(hit.ran, hit.play.bases * BASES);
  const ahead = hit.leads.flatMap((is, base) => {
    const far = (base + 1) * BASES + moves;
    return is && far < 4 * BASES ? [ranTo(far, 4).spot] : [];
  });
  scene.runners(caught || (hit.play.out === 'thrown' && hit.called) ? ahead : [where, ...ahead]);
  standOnBase(ahead);
  if ((there || caught) && !hit.home) {
    hit.home = true;
    batter.facing?.('front');
    void batter.play(hit.runs === 4 ? 'fist-pump' : 'idle', { next: 'idle' });
  }
  return where;
}

// A pitch nobody hit: a strike, or one more ball out of the bucket.
function countStrike(result) {
  if (mode !== 'inning') {
    tally = counted(tally, result);
    const { call, says } = called(result);
    say(call, says);
    return;
  }
  const before = inning;
  inning = after(inning, { what: result.outcome });
  const struckOut = inning.outs > before.outs;
  say(struckOut ? 'Strike three!' : `Strike ${inning.strikes}`, struckOut ? 'You’re out' : result.outcome === 'missed' ? (result.why === 'reach' ? 'Out of reach. Stand closer' : `Too ${result.why}`) : 'Tap to swing');
}

// A ball that was hit has come to something: it is counted and called.
function countHit() {
  const { flight, play, timing } = hit;
  const homer = flight.kind === 'homer';
  if (mode !== 'inning') {
    const result = { outcome: flight.kind, far: flight.far, timing };
    tally = counted(tally, result);
    const { call, says } = called(result);
    say(call, says, homer);
  } else if (play.foul) {
    inning = after(inning, { what: 'foul' });
    say('Foul ball', inning.strikes === STRIKES_OUT - 1 ? `Strike ${inning.strikes}` : capital(timing));
  } else {
    inning = after(inning, play.out ? { what: 'out' } : { what: 'hit', bases: play.bases, far: flight.far });
    const { call, says } = calledOut(play, flight.far);
    say(call, says, homer);
    if (!homer) sounds.play(play.out ? 'out' : 'safe');
  }
  if (homer) {
    sounds.play('homer');
    void pitcher.play('slump', { next: 'idle' });
  }
  count();
}

// After a moment the batter is back in the box, and the next pitch comes.
async function goOn(pause) {
  const mine = go;
  await wait(pause);
  if (mine !== go) return;
  const ran = hit?.runs > 0;
  backBehindThePlate();
  if (ran) stand(spot);
  if (mode === 'inning' ? over(inning) : empty(tally)) finish();
  else void throwOne(mine);
}

function finish() {
  const lines = [];
  let record = '';
  if (mode === 'inning') {
    run?.finish({
      outcome: 'completed',
      score: inning.runs,
      stats: { runs: inning.runs, hits: inning.hits, homers: inning.homers, longest: inning.longest },
    });
    lines.push(inning.runs === 1 ? '1 run' : `${inning.runs} runs`, inning.hits === 1 ? '1 hit' : `${inning.hits} hits`);
    if (inning.homers) lines.push(inning.homers === 1 ? '1 home run' : `${inning.homers} home runs`);
    if (inning.runs > choices.mostRuns) {
      record = 'Your most runs yet!';
      choices.mostRuns = inning.runs;
    }
    find('.ended').textContent = 'Three outs';
  } else {
    run?.finish({
      outcome: 'completed',
      score: tally.fair,
      stats: { balls: tally.balls, swings: tally.swings, fair: tally.fair, homers: tally.homers, longest: tally.longest },
    });
    lines.push(`${tally.fair} fair of ${tally.balls} balls`, tally.homers === 1 ? '1 home run' : `${tally.homers} home runs`);
    if (tally.longest) lines.push(`Longest ${tally.longest} feet`);
    if (tally.longest > 0 && tally.longest > (choices.best?.longest ?? 0)) record = 'Your longest yet!';
    choices.best = bestWith(choices.best, tally);
    find('.ended').textContent = 'The bucket is empty';
  }
  run = undefined;
  keep();
  sounds.play('done');
  find('.tally').textContent = lines.join('\n');
  find('.record').textContent = record;
  show('done');
}

// Every frame while a ball that was hit is in play: the ball, the fielders, the batter and
// the camera, and the call when it has come to something.
function inPlay(now, seconds) {
  const since = (now - hit.since) / 1000;
  const { flight, play } = hit;
  // Once a fielder has it the ball is theirs. Until then it is where its flight has it.
  const fielded = play.by ? team.show(play, since) : undefined;
  const ball = fielded ?? flight.at(play.caught ? Math.min(since, play.at) : since);
  const runner = runOn(seconds, since);
  // The camera stays on the ball, and on a ball over the fence goes back for the batter.
  const gone = flight.kind === 'homer' && since >= flight.lasts && runner;
  camera = turned(camera, gone ? following(runner, ROUND_A_RUNNER) : following(ball), seconds);
  scene.look(camera);
  scene.ball(ball);
  scene.track(flight, Math.min(since, play.by ? play.at : flight.lasts));
  if (team.out) scene.gloves(team.spots);

  const down = since >= (play.by ? play.ends : flight.lasts);
  if (down && !hit.called) {
    hit.called = true;
    countHit();
  }
  // The play is over when it has been called and the batter is where they were going.
  if (hit.called && (hit.runs === 0 || hit.home) && !hit.over) {
    hit.over = true;
    void goOn(flight.kind === 'homer' ? AFTER_A_HOMER_MS : BETWEEN_MS);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (now - frameAt) / 1000));
  frameAt = now;
  if (hit) {
    inPlay(now, seconds);
  } else if (pitch && !pitch.over) {
    const where = pitch.at(now - pitch.since);
    if (where.z > BACKSTOP) {
      scene.ball(where);
      return;
    }
    // Into the backstop. A swing that never got there in time was too late.
    pitch.over = true;
    scene.ball(null);
    sounds.play('thud');
    const missed = pitch.missed ?? (pitch.swungAt ? { why: 'late' } : undefined);
    countStrike(missed ? { outcome: 'missed', why: missed.why } : { outcome: 'taken' });
    count();
    void goOn(BETWEEN_MS);
  }
}

// Moving in the box: the batter is dragged by wherever they were taken hold of.
function take(event) {
  if (flying() || hit) return;
  event.stopPropagation();
  const feet = scene.seen(spot);
  const at = scene.shareOf(event);
  held = { x: at.x - feet.x, y: at.y - feet.y };
  find('.batter').setPointerCapture(event.pointerId);
  find('.batter').classList.add('held');
}

function drag(event) {
  if (!held) return;
  const at = scene.shareOf(event);
  const under = onTheGround({ x: at.x - held.x, y: at.y - held.y }, scene.wide);
  if (under) move(under);
}

function letGo() {
  held = undefined;
  find('.batter').classList.remove('held');
}

function move(where) {
  spot = inTheBox(where, choices.hand);
  scene.stand(find('.batter'), spot);
}

function change(some) {
  Object.assign(choices, some);
  sounds.play('tap');
  stand();
  fillReady();
  keep();
}

function turnStance(by) {
  const now = stances.indexOf(choices.stance);
  change({ stance: stances[(now + by + stances.length) % stances.length] });
}

find('.batter').addEventListener('pointerdown', take);
find('.batter').addEventListener('pointermove', drag);
find('.batter').addEventListener('pointerup', letGo);
find('.batter').addEventListener('pointercancel', letGo);
find('.stage').addEventListener('pointerdown', (event) => {
  if (playing() && !event.target.closest('button, a, .where')) swing();
});
document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('button, a')) return;
  const steps = { ArrowLeft: [-A_STEP, 0], ArrowRight: [A_STEP, 0], ArrowUp: [0, A_STEP], ArrowDown: [0, -A_STEP] }[event.key];
  if (steps && batter && !flying() && !hit && (playing() || main.dataset.screen === 'ready')) {
    event.preventDefault();
    move({ x: spot.x + steps[0], z: spot.z + steps[1] });
  } else if ((event.key === ' ' || event.key === 'Enter') && playing()) {
    event.preventDefault();
    swing();
  }
});

find('.bats-left').addEventListener('click', () => change({ hand: 'left' }));
find('.bats-right').addEventListener('click', () => change({ hand: 'right' }));
find('.stance-before').addEventListener('click', () => turnStance(-1));
find('.stance-after').addEventListener('click', () => turnStance(1));
find('.play-ball').addEventListener('click', () => playBall('practice'));
find('.play-inning').addEventListener('click', () => playBall('inning'));
find('.again').addEventListener('click', () => playBall(mode));
find('.change').addEventListener('click', getReady);

find('.sound').setAttribute('aria-pressed', String(sounds.on));
find('.sound').addEventListener('click', () => {
  sounds.on = !sounds.on;
  keepSound(sounds.on);
  find('.sound').setAttribute('aria-pressed', String(sounds.on));
  sounds.play('tap');
});

new ResizeObserver(() => scene.fit()).observe(find('.stage'));
scene.fit();
requestAnimationFrame(frame);

if (jamma) {
  find('.just-play').addEventListener('click', () => enter(null));
  find('.stop').hidden = false;
  find('.stop').addEventListener('click', () => {
    jamma.stop();
    void whoIsPlaying();
  });
  jamma.onIdle(whoIsPlaying);
  void whoIsPlaying();
} else {
  void enter(null);
}
