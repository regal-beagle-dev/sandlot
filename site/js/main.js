// Sandlot: batting practice. A pitcher throws strikes to the parts of the zone a player
// picks, the player swings, and each ball is called by where it went. A ball that is hit is
// followed by the camera while the batter runs. This file is the game as it is played: who
// is batting, the pitch, the swing, the run and the count. The rules of each are in the
// files beside it.

import { bestWith, called, counted, empty, fresh } from './bucket.js';
import { BEHIND_THE_PLATE, following, turned } from './camera.js';
import { OUT_FRONT, inTheBox, swung, usualSpot } from './contact.js';
import { BACKSTOP, BASES, MOUND, ofFigure, onTheGround } from './field.js';
import { flown } from './flight.js';
import { choicesFrom, keepSound, rulesFrom, soundOn } from './kept.js';
import { PARTS, SPEEDS, aimedAt, arrivesAt, partPicked, thrown } from './pitch.js';
import { RUNS, basesFor, ranTo } from './running.js';
import { Scene } from './scene.js';
import { Sounds } from './sounds.js';
import { standIn } from './standin.js';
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
const AFTER_A_HOMER_MS = 2600;
// A batter who has hit one over the fence is home this long after it comes down.
const TROT_ENDS_S = 1.5;
const A_STEP = 0.3;

const ON_THE_MOUND = { x: 0, y: MOUND.tall, z: MOUND.z };
const USUAL_RELEASE = { x: 0.9, y: MOUND.tall + 3.3, z: MOUND.z };
const ROWS = ['High', 'Middle', 'Low'];
const COLUMNS = ['left', 'middle', 'right'];

const stances = Array.isArray(jamma?.stances) ? jamma.stances : [];

let player;
let batter;
let pitcher;
let choices = choicesFrom(undefined, stances);
let rules = rulesFrom(undefined);
let spot = usualSpot(choices.hand);
let tally = fresh();
let run;
// Which bucket this is. Anything still waiting from an earlier one sees it has moved on.
let bucket = 0;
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

function say(call, says, big = false) {
  find('.call').textContent = call;
  find('.says').textContent = says;
  find('.said').classList.toggle('shout', big);
}

function count() {
  const ball = Math.min(tally.balls + 1, tally.of);
  const more = [`Fair ${tally.fair}`, `Home runs ${tally.homers}`];
  if (tally.longest) more.push(`Longest ${tally.longest} ft`);
  find('.count').textContent = `Ball ${ball} of ${tally.of} · ${more.join(' · ')}`;
}

const keep = () => jamma?.save({ hand: choices.hand, stance: choices.stance, parts: choices.parts, best: choices.best });

// A newer arcade gives a player a body that moves. Without one, this game draws its own.
const figureOf = (who) => jamma?.figure?.(who) ?? standIn();

function cast(others) {
  batter?.stop();
  pitcher?.stop();
  batter = figureOf(player);
  // A brother or a sister pitches, when there is one.
  pitcher = figureOf(others[Math.floor(Math.random() * others.length)]);
  find('.batter').replaceChildren(batter.element);
  find('.pitcher').replaceChildren(pitcher.element);
  pitcher.glove?.(true);
  pitcher.play('idle');
  scene.stand(find('.pitcher'), ON_THE_MOUND);
}

// Stands the batter in their box, the way they like to stand.
function stand(where = usualSpot(choices.hand)) {
  spot = inTheBox(where, choices.hand);
  main.dataset.side = choices.hand === 'left' ? 'left' : 'right';
  batter.facing?.('away');
  batter.hold('bat');
  batter.play('bat', { stance: choices.stance, hand: choices.hand });
  scene.stand(find('.batter'), spot);
}

function fillReady() {
  find('.who').textContent = player?.nickname ?? '';
  find('.bats-left').setAttribute('aria-pressed', String(choices.hand === 'left'));
  find('.bats-right').setAttribute('aria-pressed', String(choices.hand === 'right'));
  find('.stands').hidden = stances.length < 2;
  find('.stance-name').textContent = choices.stance.replace('-', ' ');
  const best = choices.best;
  find('.best').textContent = best?.fair ? `Best bucket: ${best.fair} fair, ${best.homers} home runs, ${best.longest} feet` : '';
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

// Back behind the plate, with nothing in the air and nobody on the bases.
function backBehindThePlate() {
  hit = undefined;
  camera = BEHIND_THE_PLATE;
  scene.look(camera);
  main.dataset.view = 'bat';
  scene.ball(null);
  scene.track(null);
  scene.runner(null);
  say('', '');
}

function quiet() {
  bucket += 1;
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
  quiet();
  tally = fresh(rules.balls);
  stand();
  fillReady();
  fillParts();
  count();
  show('ready');
}

function playBall() {
  quiet();
  const mine = bucket;
  tally = fresh(rules.balls);
  run = jamma?.start({ version: VERSION });
  sounds.play('tap');
  count();
  show('practice');
  void wait(900).then(() => throwOne(mine));
}

// One pitch: the wind-up, the ball out of the hand, and on its way to the part it is for.
async function throwOne(mine) {
  if (mine !== bucket) return;
  pitcher.hold('ball');
  await pitcher.play('wind-up', { windup: 'classic', slot: 'three-quarter' });
  if (mine !== bucket) return;
  let from;
  void pitcher.play('pitch', { next: 'idle', when: { release: () => (from = handOf(pitcher)) } });
  await wait(RELEASE_MS);
  if (mine !== bucket) return;
  from ??= handOf(pitcher) ?? USUAL_RELEASE;
  pitcher.hold(null);
  const to = aimedAt(partPicked(choices.parts));
  const takes = SPEEDS[rules.speed];
  pitch = { from, to, takes, since: performance.now(), at: thrown(from, to, takes), over: false };
}

function handOf(figure) {
  const hand = figure.at?.('hand-throwing');
  return hand ? ofFigure(ON_THE_MOUND, hand) : undefined;
}

function swing() {
  const now = performance.now();
  if (hit || now < swingingUntil) return;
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
  const bases = basesFor(flight.kind);
  // A batter runs as hard as they can, except round the bases after one over the fence,
  // when they are home a moment after it comes down.
  const pace = bases > 1 ? Math.max(RUNS, (bases * BASES) / (flight.lasts + TROT_ENDS_S)) : RUNS;
  hit = { flight, since: performance.now(), timing: result.timing, bases, pace, ran: 0, heading: '' };
  sounds.play(flight.kind === 'foul' ? 'foul' : 'crack');
  say('', result.timing.charAt(0).toUpperCase() + result.timing.slice(1));
  main.dataset.view = 'field';
  if (bases > 0) {
    batter.hold(null);
    void batter.play('run');
  }
}

// The batter on their way round the bases, in the picture and on the map.
function runOn(seconds) {
  if (hit.bases === 0 || hit.home) return;
  hit.ran += hit.pace * seconds;
  const { spot: where, heading, there } = ranTo(hit.ran, hit.bases, spot);
  if (heading !== hit.heading) {
    hit.heading = heading;
    batter.facing?.(heading);
  }
  scene.stand(find('.batter'), where);
  scene.runner(where);
  if (!there) return;
  hit.home = true;
  batter.facing?.('front');
  void batter.play(hit.bases > 1 ? 'fist-pump' : 'idle', { next: 'idle' });
}

// A pitch is over: it is counted and called.
function call(result) {
  tally = counted(tally, result);
  const { call: words, says } = called(result);
  const homer = result.outcome === 'homer';
  say(words, says, homer);
  count();
  if (!homer) return;
  sounds.play('homer');
  void pitcher.play('slump', { next: 'idle' });
}

// After a moment the batter is back in the box, and the next pitch comes.
async function goOn(pause) {
  const mine = bucket;
  await wait(pause);
  if (mine !== bucket) return;
  const ran = hit?.bases > 0;
  backBehindThePlate();
  if (ran) stand(spot);
  if (empty(tally)) finish();
  else void throwOne(mine);
}

function finish() {
  run?.finish({
    outcome: 'completed',
    score: tally.fair,
    stats: { balls: tally.balls, swings: tally.swings, fair: tally.fair, homers: tally.homers, longest: tally.longest },
  });
  run = undefined;
  const before = choices.best;
  choices.best = bestWith(before, tally);
  keep();
  sounds.play('done');
  const lines = [`${tally.fair} fair of ${tally.balls} balls`, tally.homers === 1 ? '1 home run' : `${tally.homers} home runs`];
  if (tally.longest) lines.push(`Longest ${tally.longest} feet`);
  find('.tally').textContent = lines.join('\n');
  const record = tally.longest > 0 && tally.longest > (before?.longest ?? 0);
  find('.record').textContent = record ? 'Your longest yet!' : '';
  show('done');
}

// Every frame: the ball is drawn where it is, the camera turns after a ball that was hit
// while the batter runs, and a ball that has got where it was going is over.
function frame(now) {
  requestAnimationFrame(frame);
  const seconds = Math.min(0.1, Math.max(0, (now - frameAt) / 1000));
  frameAt = now;
  if (hit) {
    const since = (now - hit.since) / 1000;
    const where = hit.flight.at(since);
    camera = turned(camera, following(where), seconds);
    scene.look(camera);
    scene.ball(where);
    scene.track(hit.flight, since);
    runOn(seconds);
    if (since >= hit.flight.lasts && !hit.down) {
      hit.down = true;
      call({ outcome: hit.flight.kind, far: hit.flight.far, timing: hit.timing });
    }
    // The play is over when the ball is down and the batter is where they were going.
    if (hit.down && (hit.bases === 0 || hit.home) && !hit.over) {
      hit.over = true;
      void goOn(hit.flight.kind === 'homer' ? AFTER_A_HOMER_MS : BETWEEN_MS);
    }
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
    call(missed ? { outcome: 'missed', why: missed.why } : { outcome: 'taken' });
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
find('.play-ball').addEventListener('click', playBall);
find('.again').addEventListener('click', playBall);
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
