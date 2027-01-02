// Sandlot. A pitcher throws strikes to the parts of the zone a player picks, the player
// swings, and a ball that is hit is followed by the camera while the batter runs. There are
// three ways to play: batting practice, which is a bucket of balls and nobody in the field,
// an inning at bat, with fielders who play by themselves, three strikes and three outs, and
// an inning on the mound, where the player pitches and the computer bats.
//
// It opens on who is playing, and then its main menu, which is where each way to play is
// started from and where everything comes back to.
//
// This file is the game as it is played: who is batting, the pitch, the swing, the play and
// the count. The rules of each are in the files beside it.

import { Bench } from './bench.js';
import { Bullpen } from './bullpen.js';
import { batted, side, totals } from './box.js';
import { Builder } from './builder.js';
import { bestWith, called, counted, empty, fresh } from './bucket.js';
import { BEHIND_THE_PLATE, following, turned } from './camera.js';
import { Clock } from './clock.js';
import { Dugout } from './dugout.js';
import { OUT_FRONT, inTheBox, swung, usualSpot } from './contact.js';
import { BACKSTOP, USUAL, ZONE, farFromHome, laidOut, onTheGround, sprayOf } from './field.js';
import { ADMIRES, FIELDER_RUNS, LOW, REACTS, THROWS, WIDE, alone, played } from './fielding.js';
import { flown } from './flight.js';
import { afterHalf, lineOf, nth, outcomeOf, score, sideAtBat, started, wonAlready } from './game.js';
import { faced } from './hitter.js';
import { BALLS_WALK, OUTS, RUN_RULE, STRIKES_OUT, after, begun, calledOut, over } from './inning.js';
import { LEVELS, MIDDLE, YELLOW, goesTo, greenFor, inTheZone, markerAt, outside, stoppedAt } from './mound.js';
import { PARKS, parkCalled } from './parks.js';
import { doorOf } from './scenery.js';
import { choicesFrom, keepSound, rulesFrom, soundOn } from './kept.js';
import { PLACES, lineupFrom, moved, statsOf } from './lineup.js';
import { battingOrder, canPitch, inTheField, onTheMound as onAMound } from './positions.js';
import { ROSTER, asPlayer, calledBy } from './roster.js';
import { OUR_SIDE, picked, pickedOut, picking } from './sides.js';
import { CALLED, PICKED_WITH, PARTS, PITCHES, SPEEDS, USUAL_SPEED, aimedAt, arrivesAt, partPicked, pitchPicked, pitchesPicked, thrown } from './pitch.js';
import { RUNS, pastFirst, ranTo } from './running.js';
import { Scene } from './scene.js';
import { Sounds } from './sounds.js';
import { standIn } from './standin.js';
import { BREAKS_MORE, PLAIN, POINTS, STATS, UNBUILT, buildFrom, fieldsAs, freshness, fromBefore, left, leftInTheArm, playsAs } from './stats.js';
import { AHEAD, Glide } from './glide.js';
import { JOGS, SHIRT, Team, numberFor, plainShirt, uniform } from './team.js';
import { VERSION } from './version.js';

// The arcade's script. Outside the arcade it isn't there, and the game plays on without it:
// no menu, nobody batting, nothing recorded, and players this game draws for itself.
const { jamma } = await import('/jamma.js').catch(() => ({}));

const main = document.querySelector('main');
const find = (selector) => main.querySelector(selector);
// Everything on the field goes by the game's own clock, which a pause stands still.
const clock = new Clock();
const wait = (ms) => clock.wait(ms);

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
// Where whoever scores ahead of a ball over the fence waits for the batter: close round
// the plate, on the side the batter doesn't come in from, the first of them within reach
// of a hand.
const WELCOME = [{ x: 3.4, y: 0, z: 1.2 }, { x: 6.2, y: 0, z: 3.4 }, { x: 4.4, y: 0, z: 6.2 }];
// How long a call at a base shows over it, in seconds, and how high over it, in feet.
const RULING_SHOWS = 1.2;
const RULED_OVER = 6.5;
// How long before the base a runner who slides goes down, in seconds, and how much quicker
// than the arcade plays it, so that they are on the ground for the last of the way.
const SLIDES_FOR = 0.6;
const SLIDE_SPEED = 1.25;
// How much of the field the camera shows round a runner it is following, in feet.
const ROUND_A_RUNNER = 50;
// And round a ball that a fielder has, or has thrown: closer than round one off the bat.
const IN_A_GLOVE = 66;
// Where a bat that is dropped lies, from where the batter stood, in feet: out away from
// the plate, and back toward the catcher.
const BAT_FALLS = { across: 1.1, back: -0.8 };
// A batter who has hit one over the fence flips the bat away this long after they hit it,
// in seconds, and the cheer that follows goes at this share of its usual speed.
const FLIPS_AT = 0.4;
const ADMIRING_SPEED = 1.5;
// A ball hit back at the pitcher makes them duck: one that goes by within this many feet
// to either side of them, and no higher than this. They start to this long before it
// gets there, in milliseconds.
const CLOSE_TO_THE_PITCHER = { across: 3.2, high: 7 };
const DUCKS_BY_MS = 140;
// How a batter stands who has just struck out: shoulders down, head hanging, and the bat
// let down to the ground beside them.
const STRUCK_OUT = { head: 8, bow: 0.22, crouch: 0.1, tall: 0.98, shoulderL: -22, shoulderR: -22, elbowL: -5, elbowR: -5, held: 128 };
// One who swung and missed for it is twisted right round by the swing, for this long, in
// milliseconds, and then sat on the ground, legs out in front, in this long.
const SPUN_ROUND = { yaw: -1, turn: -10, x: -10, torso: -12, head: 10, crouch: 0.3, stepR: 0.5, hipL: 10, shoulderL: 40, shoulderR: 60, elbowL: 30, elbowR: 30, held: 250 };
const SAT_DOWN = { y: -32, crouch: 1, bow: 0.2, hipL: 26, kneeL: 60, hipR: 22, kneeR: 50, legLOver: 1, legROver: 1, shoulderL: 34, shoulderR: 34, elbowL: 8, elbowR: 8, head: 9, tall: 0.97, wide: 1.03 };
const SPINS_MS = 230;
const SITS_MS = 300;
// After a pitch nobody hit the catcher has the ball for this long, in milliseconds, and
// throws it back to the pitcher in this long, from here, lobbed this many feet high. A
// catch takes the pitcher this long to get a glove to.
const BACK_AFTER_MS = 300;
const BACK_TAKES_MS = 760;
const CATCHER_THROWS_FROM = { x: 0.5, y: 2.8, z: -2.5 };
const BACK_LOBBED = 2.2;
const CATCH_MS = 640 * 0.5;
// How fast the legs go for a batter walking back to first, as a share of a walk's.
const WALKS_BACK = 1.4;

// A player's pitch is caught as it crosses the zone, so that where the mitt takes it is
// where it was against the zone's frame. For a batter nobody is there, and a pitch goes on
// to the backstop.
const CAUGHT_AT = ZONE.z;
// How far a finger can slide and still have only tapped, as a share of the picture.
const A_TAP = 0.015;
// How far outside the zone a mouse can be and still be pointing at its edge, in feet.
const JUST_OUTSIDE = 0.3;
// How far a key moves a pitcher's aim, in feet.
const AIM_STEP = 0.12;
// The kids from down the road, in their own shirts. They are the other side in a game,
// and bat when a player pitches an inning and there aren't three of the family to.
const THEIR_SHIRT = '#c2410c';
// Whoever scores goes off to their side's dugout: after this long at the plate, or this
// long for one who slid in and has to get up, in seconds, and this fast, in feet a
// second. A play they score on goes on this much longer, so that they are seen to go.
const OFF_THE_PLATE = { after: 0.15, slid: 1, jogs: 15, seen: 1.3 };
// When the sides change over in a game, one runs off the field while the other runs on to
// it, both at once: for this long, in milliseconds.
const CHANGING_SIDES_MS = 2600;
// The fielders get down and ready this long after a pitcher starts to wind up, in
// milliseconds: the pitcher of the game's own, and a player, whose wind-up waits for them.
const SET_AFTER_MS = { theirs: 650, mine: 350 };
// How much of the field the camera has in its picture while they do, as a share of how far
// apart the bases are, which is the infield and a little round it. And how far along a
// base line and out from it each side comes and goes from, the home side by third and the
// visitors by first, where the park has no dugout there.
const CHANGING_SHOWS = 1.2;
const BENCH = { along: 0.5, out: 0.42 };

const ROWS = ['High', 'Middle', 'Low'];
const COLUMNS = ['left', 'middle', 'right'];
const ANYWHERE = Array(PARTS).fill(true);

const stances = Array.isArray(jamma?.stances) ? jamma.stances : [];

// A newer arcade gives a player a body that moves. Without one, this game draws its own.
const figureOf = (who) => jamma?.figure?.(who) ?? standIn();
// The moves the arcade's figures know. An older arcade's don't know the newest.
const knows = Array.isArray(jamma?.moves) ? jamma.moves : [];
const team = new Team(scene, find('.fielders'), figureOf, knows);
// When the sides change over in a game, the side coming on is drawn by itself while the
// one going off still has the field.
const arriving = new Team(scene, find('.fielders'), figureOf, knows);
// The screens that aren't the field: picking sides, the lineup card, and a player's stats.
const bench = new Bench(find('.bench'), { figureOf, sounds, knows });
const dugout = new Dugout(find('.dugout'), { figureOf, sounds });
const builder = new Builder(find('.build'), { figureOf, sounds, knows });
const bullpen = new Bullpen(find('.bullpen'), { figureOf, sounds });
// The stats a build can't place points in yet. They play as the game does.
const SOON = STATS.filter((stat) => stat.soon).map((stat) => stat.key);
// A build kept before there was fielding to place points in couldn't have any there. Until
// whoever made it has been to their stats, they field as the game does, as they did then.
const NEW_TO_IT = ['fielding', 'defense'];
const asTheGameDoes = (kept) => (fromBefore(kept) ? [...SOON, ...NEW_TO_IT] : SOON);

let player;
let batter;
let pitcher;
// The batter as somebody who runs the bases, like the ones already on them.
let atBat;
// Everybody who plays: the player, the one of the family who pitches to them, the rest of
// the family, and the kids from down the road, once they are needed.
let me;
let arm;
let mates = [];
let visitors;
// The kids from down the road, as two sides, picked afresh each time a player starts: the
// nine who are the other team, in the order they bat, and the eight who play the field
// behind the family. Each is somebody to draw, the kid they are, and what their stats do.
let kids = { them: [], us: [] };
// Who is at each place in the field just now, by place, and the one of them who pitches.
let crew = {};
let theirPitcher;
// A game with picked sides: the player's nine, who are the player, the rest of the family
// and the kids they picked, the lineup card written for them, and the kids the other
// captain took, when they were picked this time and not kept from another day.
let nine;
let card;
let theirs;
// Whoever pitches for the player's side: what their stats do on the mound, the hand they
// throw with, and what they are called. It is the player, unless a lineup says otherwise.
let thrower = { id: 'me', plays: PLAIN, hand: 'right', name: 'You' };
// How many pitches each of the player's side has thrown in what is being played, with
// what they are called: an arm tires by its own, and a new one comes in fresh.
let thrownBy = new Map();
// Who the player has given the ball to, in a game with no lineup card to say so, and
// whether a change of pitchers is waiting for the play that is on to be over.
let relief;
let pitcherDue = false;
// Where each side had got to in its order when it last batted, in a game.
let dueUp = { us: 0, them: 0 };
// The batting order: the player first, then the rest of the family but whoever is
// pitching. When the player pitches it is all the others. `up` is whose turn it is, and
// `turnOver` says it has just ended.
let lineup = [];
let up = 0;
let turnOver = false;
let choices = choicesFrom(undefined, stances);
let rules = rulesFrom(undefined);
let spot = usualSpot(choices.hand);
// Batting practice counts a bucket. An inning counts strikes, outs and runs, at bat or
// pitching, and an inning pitched counts the pitches and the batters struck out too.
let mode = 'practice';
let tally = fresh();
let inning = begun();
let pitched = { pitches: 0, struckOut: 0, walked: 0 };
// A game, while one is being played: its innings and its score, with what the player's side
// has done at bat in it. And which way of playing "Play again" plays again.
let game;
let longest = 0;
// A game's box score: what each side has done at bat, and wrong in the field.
let box = { them: side(), us: side() };
// The sides changing over: which way they are going, since when, and where from or to.
let changing;
let again = 'inning';
// The player's stats as they have placed them, and what that build does when they hit, run
// or pitch: nothing, until a grown-up turns stats on.
let build = buildFrom(undefined);
let plays = PLAIN;
// A player who pitches: where they are aiming, the pitch they have picked, the meter while
// it runs with the wind-up beside it, the pitch the batter saw last, and a finger that is
// moving the aim.
let aim = MIDDLE;
let throwing = 'fastball';
let meter;
let wound;
let lastSeen;
let sliding;
let run;
// Which go this is. Anything still waiting from an earlier one sees it has moved on.
let go = 0;
let pitch;
// The ball on its way back to the pitcher from the catcher, after a pitch nobody hit.
let comingBack;
let hit;
let swingingUntil = 0;
let held;
let camera = BEHIND_THE_PLATE;
let frameAt = 0;
// The field being played on: its bases, its mound, its fence and where everybody stands.
let field = USUAL;
const onTheMound = () => ({ x: 0, y: field.mound.tall, z: field.mound.z });

const pitching = () => mode === 'pitching';
// A team is in the field for an inning, whoever is pitching, and not for batting practice.
const fielded = () => mode !== 'practice';

// Shows one of the screens. The ones that draw people of their own are put away when left,
// and a game that was paused isn't any more.
const show = (screen) => {
  goOnPlaying();
  if (screen !== 'bench') bench.shut();
  if (screen !== 'lineup') dugout.shut();
  if (screen !== 'build') builder.shut();
  if (screen !== 'done') breakItUp();
  main.dataset.screen = screen;
};
// Whether a game is paused, and whether one is being played just now: not while it is.
const paused = () => clock.stopped;
const playing = () => main.dataset.screen === 'practice' && !paused();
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

// What a scoreboard says, where the park has one: each side's runs and the inning in a
// game, the runs of whoever is batting in an inning by itself, the fair balls in practice,
// and lamps for balls, strikes and outs, as a scoreboard has them: three, two and two.
function onTheBoard(outs, runs) {
  const lit = (name, many, of) => Array.from({ length: of }, (_, nth) => [`${name}-${nth}`, fielded() && many > nth]);
  const lamps = Object.fromEntries([...lit('ball', inning.balls, 3), ...lit('strike', inning.strikes, 2), ...lit('out', outs, 2)]);
  if (!fielded()) return { words: { home: String(tally.fair) }, lamps };
  if (!game) return { words: { [pitching() ? 'guest' : 'home']: String(runs) }, lamps };
  const { them, us } = score(game, runs);
  const [guest, home] = game.visiting ? [us, them] : [them, us];
  return { words: { guest: String(guest), home: String(home), inning: String(game.inning) }, lamps };
}

// While a play is on, the outs and runs it has made so far show before it is called.
function count(sofar = { outs: 0, runs: 0 }) {
  scene.board(onTheBoard(Math.min(OUTS, inning.outs + sofar.outs), inning.runs + sofar.runs));
  if (fielded()) {
    const board = find('.count');
    const [outs, runs] = [Math.min(OUTS, inning.outs + sofar.outs), inning.runs + sofar.runs];
    // Only a player who pitches throws a ball. The pitches a batter sees are all strikes.
    const marks = `Balls ${pips('balls', BALLS_WALK, inning.balls)} Strikes ${pips('strikes', STRIKES_OUT, inning.strikes)} Outs ${pips('outs', OUTS, outs)}`;
    const said = `balls ${inning.balls}, strikes ${inning.strikes}, outs ${outs}`;
    if (game) {
      // A game has the score of both sides, the visitors first, in place of the inning's runs.
      const { them, us } = score(game, runs);
      const top = game.half === 'top';
      const [away, home] = game.visiting ? [['us', us], ['them', them]] : [['them', them], ['us', us]];
      board.setAttribute('aria-label', `${top ? 'Top' : 'Bottom'} of the ${nth(game.inning)}, visitors ${away[1]}, home ${home[1]}, ${said}`);
      board.innerHTML = `<span class="frame">${top ? '▲' : '▼'} ${game.inning}</span>${[away, home].map(([whose, has]) => `<b class="side ${whose}">${has}</b>`).join('')}${marks}`;
      return;
    }
    board.setAttribute('aria-label', `${capital(said)}, runs ${runs}`);
    board.innerHTML = `${marks} Runs <b>${runs}</b>`;
    return;
  }
  find('.count').removeAttribute('aria-label');
  const ball = Math.min(tally.balls + 1, tally.of);
  const more = [`Fair ${tally.fair}`, `Home runs ${tally.homers}`];
  if (tally.longest) more.push(`Longest ${tally.longest} ft`);
  find('.count').textContent = `Ball ${ball} of ${tally.of} · ${more.join(' · ')}`;
}

// Who is on base, as spots on the field.
const onBase = () => inning.on.flatMap((is, base) => (is ? [field.around[base + 1]] : []));

// Whoever is on base stands there as themselves: a figure of their own for every base they
// are on. In a short batting order somebody can be on base when their turn comes round
// again, the way a ghost runner holds a base in the back yard.
const onTheBases = [];
function bodyOf(who, used) {
  let body = onTheBases.find((each) => each.who === who && !used.has(each));
  if (!body) {
    const figure = figureOf(who.who);
    const element = document.createElement('div');
    element.className = 'fielder';
    element.append(figure.element);
    find('.fielders').append(element);
    body = { who, figure, element, doing: '', glide: new Glide() };
    onTheBases.push(body);
  }
  // In a game they are in their side's shirt, as they were at the plate, and out of it
  // again once the game is over. They are only dressed when that has changed.
  const dressedFor = game ? `${pitching() ? 'them' : 'us'} ${choices.jerseys}` : '';
  if (body.dressedFor !== dressedFor) {
    body.dressedFor = dressedFor;
    body.figure.wear?.(outfitOf(who, pitching() ? THEIR_SHIRT : SHIRT));
  }
  used.add(body);
  return body;
}

// What a runner looks like doing each thing a runner does.
const RUNNER_DOES = {
  clapping: (figure) => void figure.play('clap', { loop: true }),
  // The batter comes in from their left, and gets a hand slapped before the cheering.
  cheering: (figure) => void (knows.includes('high-five') ? figure.play('high-five', { to: 'left', next: HAPPY }) : figure.play('cheer', { loop: true })),
  // Home with somebody waiting there, the batter slaps hands first, and then they dance.
  welcomed: (figure) => void (knows.includes('high-five') ? figure.play('high-five', { to: 'right', next: HAPPY }) : figure.play('fist-pump', { next: 'idle' })),
  right: (figure) => void figure.play('run'),
  left: (figure) => void figure.play('run'),
  'slide-right': (figure) => void figure.play('slide', { speed: SLIDE_SPEED }),
  'slide-left': (figure) => void figure.play('slide', { speed: SLIDE_SPEED }),
  // Back to first, for a batter who ran on through it.
  'back-left': (figure) => void figure.play('walk', { speed: WALKS_BACK }),
  waiting: (figure) => void figure.play('idle'),
  out: (figure) => void figure.play('slump', { next: 'idle' }),
  // Home with nobody there to meet them: a jump on to the plate.
  home: (figure) => void figure.play('jump', { next: HAPPY }),
  // In on a close one, and up off the ground again: pleased with it.
  safe: (figure) => void figure.play('fist-pump', { next: 'idle' }),
  // A batter who has just hit the ball finishes the swing before they go.
  swung: () => {},
  // One who has hit it over the fence has flipped the bat away, and watches it go.
  admiring: (figure) => void figure.play('cheer', { speed: ADMIRING_SPEED }),
};
// What somebody does who is as pleased as they get: a dance, on an arcade whose figures
// can, and a cheer anywhere else.
const HAPPY = knows.includes('dance') ? 'dance' : 'cheer';
// A batter who is still in the box, with their back to the camera, stays turned that way.
const IN_THE_BOX = ['swung', 'admiring'];

// Puts a runner on a spot of the field, doing what they are doing there. In a play, which
// has its own clock, they are drawn toward the spot, so they gather speed as they set off
// and round a base. Any other time they are simply there.
function put(runner, where, doing, seconds) {
  runner.element.hidden = false;
  if (seconds === undefined) runner.glide.rest();
  const at = seconds === undefined ? where : runner.glide.to(where, seconds);
  scene.stand(runner.element, { x: at.x, y: where.y ?? 0, z: at.z });
  if (doing === runner.doing) return;
  const slid = runner.doing.startsWith('slide') && !doing.startsWith('slide');
  runner.doing = doing;
  if (IN_THE_BOX.includes(doing)) return void RUNNER_DOES[doing](runner.figure);
  const way = doing.split('-').at(-1);
  runner.figure.facing?.(way === 'right' || way === 'left' ? way : 'front');
  // Whoever slid in gets up before they do anything else.
  if (slid && knows.includes('get-up')) {
    void runner.figure.play('get-up').then(() => {
      if (runner.doing === doing) RUNNER_DOES[doing](runner.figure);
    });
  } else RUNNER_DOES[doing](runner.figure);
}

// Shows everybody who is on the bases, each `who` they are, `where` they are and what they
// are `doing`, at so many `seconds` into a play if there is one. Whoever has nowhere to be,
// or isn't in the list, isn't shown.
function showOnBase(runners, seconds) {
  const used = new Set();
  for (const { who, where, doing } of runners) {
    const body = bodyOf(who, used);
    // The one who is also up to bat is only holding the base.
    body.element.style.opacity = who === lineup[up] ? '0.55' : '';
    if (where) put(body, where, doing, seconds);
    else body.element.hidden = true;
  }
  for (const body of onTheBases) if (!used.has(body)) body.element.hidden = true;
}

const standOnBase = () =>
  showOnBase(fielded() ? inning.on.flatMap((who, base) => (who ? [{ who, where: field.around[base + 1], doing: 'waiting' }] : [])) : []);

function clearTheBases() {
  for (const { figure, element } of onTheBases.splice(0)) {
    figure.stop();
    element.remove();
    scene.forget(element);
  }
}

const keep = () =>
  jamma?.save({
    hand: choices.hand,
    stance: choices.stance,
    parts: choices.parts,
    throws: choices.throws,
    park: choices.park,
    parkPicked: choices.parkPicked,
    best: choices.best,
    mostRuns: choices.mostRuns,
    mostStruckOut: choices.mostStruckOut,
    won: choices.won,
    build: choices.build,
    jerseys: choices.jerseys,
    visiting: choices.visiting,
    team: choices.team,
    lineup: choices.lineup,
  });

// Goes to a park: the field is laid out, and the pitcher stands on its mound.
function goTo(park) {
  field = laidOut(parkCalled(park));
  scene.lay(field);
  scene.stand(find('.pitcher'), onTheMound());
  main.dataset.park = field.park.id;
}

// Everybody the player came with: the player, and the rest of the family with what this
// game kept for each of them, which is the stats they built and how they bat.
function cast(others, kept = []) {
  for (const each of [me, arm, ...mates, ...(visitors ?? []), ...(nine ?? [])]) each?.figure.stop();
  team.leave();
  clearTheBases();
  [nine, card, theirs] = [undefined, undefined, undefined];
  const made = (who, saved) => {
    const own = saved && typeof saved === 'object' ? choicesFrom(saved, stances) : undefined;
    // A build somebody made is taken as they made it: how many points a grown-up gave
    // them is theirs, and isn't known here. Somebody with none plays as the game does,
    // and is no pitcher.
    const stats = statsOf(own?.build ? buildFrom(own.build, POINTS.max) : UNBUILT, asTheGameDoes(own?.build));
    return { id: who?.id ?? 'me', name: who?.nickname ?? 'You', who, figure: figureOf(who), stats, plays: playsAs(stats), fields: fieldsAs(stats), hand: own?.hand, stance: own?.stance };
  };
  me = made(player);
  // A brother or a sister pitches, when there is one, and the rest bat after the player.
  // The rest of the family are the player's own: nobody else's captain picks them.
  const rest = others.map((who, nth) => ({ ...made(who, kept[nth]), ours: true }));
  arm = rest[Math.floor(Math.random() * rest.length)] ?? { ...made(undefined), id: 'arm' };
  mates = rest.filter((each) => each !== arm);
  pickSides();
  sides();
}

// The rest of the family.
const family = () => (arm.who ? [arm, ...mates] : []).slice(0, OUR_SIDE);
// Everybody who is there to be picked for a side: the rest of the family, and the kids.
const toPickFrom = () => [...family(), ...ROSTER.map(inTheGame)];

// One of the kids as somebody in the game: who they are, and what their stats do at the
// plate, on the mound and in the field.
const inTheGame = (kid) => ({ id: kid.id, name: calledBy(kid), who: asPlayer(kid), kid, stats: kid.stats, plays: playsAs(kid.stats), fields: fieldsAs(kid.stats) });

// Picks the two sides again. Whoever was drawn for the last ones is done with.
function pickSides() {
  for (const each of visitors ?? []) each.figure.stop();
  visitors = undefined;
  const { them, us } = picked(ROSTER);
  kids = { them: them.map(inTheGame), us: us.map(inTheGame) };
}

// Whether a game is being played with the sides the player picked, and the lineup they wrote.
const drafted = () => Boolean(game && rules.picking && nine && card);
const ofTheNine = (id) => nine.find((each) => each.id === id);

// Takes the eight the player picked on to their side: the player is the ninth. Whoever
// was there before is done with. `others` are the kids the other captain took, when they
// were picked too.
function takeSides(mine, others) {
  for (const each of nine ?? []) if (each.kid) each.figure.stop();
  nine = [me, ...mine.map((each) => (each.kid ? { ...inTheGame(each.kid), figure: figureOf(asPlayer(each.kid)) } : each))];
  theirs = others;
}

// The eight a player kept for their side, if all of them are still there to be picked:
// eight of them, each somebody real, and none of them twice.
function keptSide() {
  const ids = choices.team ?? [];
  const pool = toPickFrom();
  const found = ids.map((id) => pool.find((each) => each.id === id));
  return found.length === OUR_SIDE && found.every(Boolean) && new Set(ids).size === ids.length ? found : undefined;
}

// The other side for a game with picked sides: the kids their captain took, or when the
// player's side was kept from another day, nine of the rest, picked afresh.
function theOtherSide() {
  for (const each of visitors ?? []) each.figure.stop();
  visitors = undefined;
  const rest = ROSTER.filter((kid) => !nine.some((each) => each.kid === kid));
  const them = theirs ?? pickedOut(picking(rest, 0)).them;
  kids = { them: battingOrder(them).map(inTheGame), us: [] };
}

// What somebody wears on a side: one of the kids its shirt, or its shirt and cap in
// jerseys, with a number made from their name. One of the family wears the jersey with
// the number they picked, and otherwise what they came in.
function inShirt(each, shirt) {
  if (each.kid) return choices.jerseys ? uniform(shirt, numberFor(each.name)) : plainShirt(shirt);
  const own = each.who?.avatar?.body?.number;
  return choices.jerseys ? uniform(shirt, Number.isInteger(own) ? undefined : numberFor(each.who?.nickname)) : null;
}
// Sides only have shirts in a game. Any other time everybody wears what they came in.
const outfitOf = (each, shirt) => (game ? inShirt(each, shirt) : null);

// Who is in the field when a side has it, at each place, and for the other side in a game
// the one of them who pitches: the other side's own nine, or the player's, which is the
// kids behind them, or with picked sides their nine as the lineup card has them.
function fieldedBy(ours) {
  if (ours && drafted()) return { crew: Object.fromEntries(PLACES.map((place) => [place, ofTheNine(card.places[place])])) };
  const side = ours ? kids.us : kids.them;
  const own = Boolean(game) && !ours;
  const places = inTheField(side.map((each) => each.kid), { pitcher: !own });
  const one = (kid) => side.find((each) => each.kid === kid);
  return { crew: Object.fromEntries(Object.entries(places).map(([place, kid]) => [place, one(kid)])), pitches: own ? visitors?.find((each) => each.kid === places.pitcher) : undefined };
}

// Puts whoever is in the field now at their places.
function placeTheCrew() {
  const fielding = fieldedBy(pitching());
  crew = fielding.crew;
  theirPitcher = fielding.pitches;
}

// A crew as the team in the field is told about them: each as somebody to draw, with the
// hand they throw with. One of the family wears what they wear at the plate.
const asFielders = (some) =>
  Object.fromEntries(
    Object.entries(some).map(([place, each]) => [place, { ...each.who, throws: each.kid?.throws ?? (each === me ? choices.hand : each.hand), ...(each.kid ? {} : { wears: outfitOf(each, SHIRT) }) }]),
  );

// Where everybody in the field stands, for working a play out, and with stats on how each
// of them runs, throws, reacts and handles the ball. Anybody the game made up is as it has them.
function fielders() {
  if (!rules.stats) return field.positions;
  return Object.fromEntries(
    Object.entries(field.positions).map(([place, stands]) => {
      const does = crew[place]?.fields;
      if (!does) return [place, stands];
      return [place, { ...stands, runs: FIELDER_RUNS * does.runs, throws: THROWS * does.throws, reacts: REACTS + does.reacts, low: LOW * does.slips, wide: WIDE * does.slips }];
    }),
  );
}

// Works out what the player's build does, from what they kept and the points a grown-up
// gives them.
function buildUp() {
  build = buildFrom(choices.build, rules.points);
  plays = rules.stats ? playsAs(build) : PLAIN;
  if (!me) return;
  me.stats = statsOf(build, asTheGameDoes(choices.build));
  Object.assign(me, { plays: playsAs(me.stats), fields: fieldsAs(me.stats), speed: RUNS * plays.legs });
}

// How much of the usual green there is on the meter now: the control of whoever pitches
// for the player's side, less whatever has gone out of their arm.
// How many pitches whoever is pitching for the player's side has thrown.
const thrownSoFar = (each = thrower) => thrownBy.get(each.id)?.thrown ?? 0;
const control = () => thrower.plays.green * LEVELS[rules.level] * leftInTheArm(thrownSoFar(), thrower.plays.lasts);

// A pitch as the player's side throws it: one with more break moves more on the way.
function pitchOf(kind, bite = thrower.plays.bite) {
  const more = Math.max(0.5, 1 + BREAKS_MORE * bite);
  return { ...PITCHES[kind], down: PITCHES[kind].down * more, across: PITCHES[kind].across * more };
}

// Who pitches for the player's side when no lineup card says: the player. Not everybody
// is a pitcher, though, so in a game a player who isn't one gives the ball to the best
// pitcher in the family, when there is one, and works the meter for them.
function onOurMound() {
  if (game && relief) return relief;
  if (!game || !rules.stats || canPitch(me.stats)) return me;
  const arms = family().filter((each) => canPitch(each.stats));
  return arms.reduce((best, each) => (onAMound(each.stats) > onAMound(best.stats) ? each : best), arms[0]) ?? me;
}

// Whoever pitches for the player's side: with picked sides, whoever the lineup card has
// on the mound. And what their arm does there, which with stats off is what anybody's does.
const ourPitcher = () => (drafted() ? ofTheNine(card.places.pitcher) : onOurMound());
const armOf = (ace) => ({
  id: ace.id,
  plays: ace === me ? plays : rules.stats ? ace.plays : PLAIN,
  hand: ace === me ? choices.hand : (ace.kid?.throws ?? ace.hand ?? 'right'),
  name: ace.name,
});
// Everybody on the player's side who could be given the ball in a game.
const ourArms = () => (drafted() ? nine : [me, ...family()]);

// Gives the ball to somebody else on the player's side. With a lineup card they change
// places with whoever was pitching, for this game only: the card as it was written is
// still the one that is kept. It happens between pitches.
function swapPitchers(next) {
  if (!game || next === ourPitcher()) return;
  if (drafted()) card = moved(card, next.id, 'pitcher');
  else relief = next;
  pitcherDue = true;
  bringInThePitcher();
}

// Makes a change of pitchers that is waiting, once the player's side is in the field and
// nothing is in the air: the new one takes the mound, and everybody else their places.
function bringInThePitcher() {
  if (!pitcherDue || !game || !pitching() || hit || flying() || main.dataset.step !== 'aim') return;
  pitcherDue = false;
  placeTheCrew();
  const ace = ourPitcher();
  thrower = armOf(ace);
  pitcher = ace.figure;
  takeTheMound();
  team.takeTheField(pitcher, find('.pitcher'), field, SHIRT, choices.jerseys, asFielders(crew));
  scene.gloves(team.spots);
  meter = undefined;
  fillThrows();
  showMeter();
  say('', `${thrower.name} is pitching`);
}

// Stands whoever pitches on the mound, with a glove on and nothing in their hand.
function takeTheMound() {
  find('.pitcher').replaceChildren(pitcher.element);
  // Whoever pitches faces the plate, whichever way they were left facing: the last time
  // they were seen they may have been at bat, with their back to the camera.
  pitcher.facing?.('front');
  pitcher.hold(null);
  pitcher.glove?.(true);
  void pitcher.play('idle');
  scene.stand(find('.pitcher'), onTheMound());
}

// Who throws and who bats, for the way that is being played. A player who pitches an inning
// throws to the family, with kids from down the road to make three of them. In a game the
// family is one side, and all of them bat, and the kids from down the road are the other.
// With picked sides the player's is their nine, in the order their lineup card has them.
function sides() {
  // The other side are the kids who were picked for it. With stats on, everybody but a
  // player nobody has built runs as fast as their legs are.
  if (pitching() || game) visitors ??= kids.them.map((each) => ({ ...each, figure: figureOf(each.who) }));
  const ours = drafted() ? nine : [me, ...family()];
  for (const each of [...ours, ...(visitors ?? [])]) if (each !== me) each.speed = rules.stats ? RUNS * each.plays.legs : undefined;
  placeTheCrew();
  for (const each of ours) each.figure.wear?.(outfitOf(each, SHIRT));
  for (const each of visitors ?? []) each.figure.wear?.(outfitOf(each, THEIR_SHIRT));
  // With picked sides whoever the lineup card has on the mound pitches, with their own arm,
  // and the player works the meter for them.
  const ace = ourPitcher();
  thrower = armOf(ace);
  pitcherDue = false;
  if (game) {
    lineup = pitching() ? visitors : drafted() ? card.order.map(ofTheNine) : [me, ...family()];
    pitcher = (pitching() ? ace : (theirPitcher ?? visitors[0])).figure;
  } else {
    lineup = pitching() ? [...family(), ...visitors.slice(0, Math.max(0, 3 - family().length))] : [me, ...mates];
    pitcher = (pitching() ? me : arm).figure;
  }
  for (const { figure } of lineup) figure.glove?.(false);
  takeTheMound();
  // In a game a side's order goes on from where it had got to the last time it batted.
  comeUp(game ? dueUp[pitching() ? 'them' : 'us'] % lineup.length : 0);
}

// Brings somebody in the batting order up to bat.
function comeUp(nth) {
  up = nth;
  batter = lineup[up].figure;
  atBat = { figure: batter, element: find('.batter'), doing: '', glide: new Glide() };
  find('.batter').replaceChildren(batter.element);
}

// How whoever is up bats: the player the way they chose, one of the family the way they
// chose when they last played, and anybody else with the hand they bat with, in a stance
// of their own.
function batsAs() {
  const each = lineup[up];
  if (each === me) return { hand: choices.hand, stance: choices.stance };
  return { hand: each.kid?.bats ?? each.hand ?? 'right', stance: each.stance ?? stances[(up * 3) % stances.length] ?? 'classic' };
}

// Stands the batter in their box, the way they like to stand.
function stand(where) {
  const { hand, stance } = batsAs();
  spot = inTheBox(where ?? usualSpot(hand), hand);
  main.dataset.side = hand === 'left' ? 'left' : 'right';
  atBat.doing = '';
  find('.dropped').hidden = true;
  batter.facing?.('away');
  batter.hold('bat');
  void batter.play('bat', { stance, hand });
  scene.stand(find('.batter'), spot);
}

// The parks to choose from, each a small picture of itself.
function fillParks() {
  // The home park is the first to choose from, and the others come after it.
  const home = parkCalled();
  find('.parks').replaceChildren(
    ...[home, ...PARKS.filter((park) => park !== home)].map((park) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', park.name);
      button.setAttribute('aria-pressed', String(park.id === choices.park));
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${park.icon}</svg>`;
      button.addEventListener('click', () => {
        choices.park = park.id;
        choices.parkPicked = true;
        sounds.play('tap');
        goTo(park.id);
        fillMenu();
        keep();
      });
      return button;
    }),
  );
}

// The main menu: the ways to play that a grown-up allows, each with the best the player
// has done at it under it, the points they still have to place, and where to play.
function fillMenu() {
  find('.who').textContent = player?.nickname ?? '';
  find('.place').textContent = field.park.name;
  fillParks();
  find('.pitch-inning').hidden = !rules.pitching;
  find('.play-game').hidden = !rules.games;
  const under = (name, words) => {
    find(name).querySelector('small').textContent = words;
  };
  under('.play-game', choices.won ? `Games won: ${choices.won}` : '');
  under('.play-inning', choices.mostRuns ? `Most runs: ${choices.mostRuns}` : '');
  under('.pitch-inning', choices.mostStruckOut ? `Most struck out: ${choices.mostStruckOut}` : '');
  under('.play-ball', choices.best?.fair ? `Best bucket: ${choices.best.fair} fair, ${choices.best.longest} feet` : '');
  const spare = rules.stats ? left(build, rules.points) : 0;
  // A build from before there was fielding to place points in has none in it yet.
  const news = rules.stats && fromBefore(choices.build) ? 'Fielding is new: take a look' : '';
  under('.to-player', news || (spare === 0 ? '' : spare === 1 ? '1 point to place' : `${spare} points to place`));
  // Somebody else can only take over in the arcade, which is where the players are.
  find('.new-player').hidden = !jamma;
}

// A player's own card: how they bat, what their side wears in a game, and their stats.
function fillReady() {
  find('.bats-left').setAttribute('aria-pressed', String(choices.hand === 'left'));
  find('.bats-right').setAttribute('aria-pressed', String(choices.hand === 'right'));
  find('.stands').hidden = stances.length < 2;
  find('.stance-name').textContent = choices.stance.replace('-', ' ');
  find('.shirts').hidden = !rules.games;
  find('.homes').hidden = !rules.games;
  find('.as-home').setAttribute('aria-pressed', String(!choices.visiting));
  find('.as-visitors').setAttribute('aria-pressed', String(choices.visiting));
  find('.own-clothes').setAttribute('aria-pressed', String(!choices.jerseys));
  find('.in-jerseys').setAttribute('aria-pressed', String(choices.jerseys));
  find('.statted').hidden = !rules.stats;
  const spare = left(build, rules.points);
  find('.to-build').textContent = spare === 0 ? 'Change them' : spare === 1 ? '1 point to place' : `${spare} points to place`;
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
  fillKinds();
}

// Which pitches come in practice: a button for each one a grown-up allows, when that is
// more than fastballs. With none picked they all come, so all of them are.
function fillKinds() {
  const allowed = rules.pitches;
  const coming = pitchesPicked(allowed, choices.throws);
  find('.where').dataset.kinds = allowed.length < 2 ? 'none' : 'some';
  find('.kinds').replaceChildren(
    ...(allowed.length < 2 ? [] : allowed).map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.setAttribute('aria-pressed', String(coming.includes(name)));
      button.addEventListener('click', () => {
        const picked = coming.includes(name) ? coming.filter((each) => each !== name) : [...coming, name];
        choices.throws = pitchesPicked(allowed, picked);
        sounds.play('tap');
        fillKinds();
        keep();
      });
      return button;
    }),
  );
}

// What a player who pitches can throw: a button for each pitch a grown-up allows, when
// that is more than fastballs. Each has the key that picks it written on it: 1 for a
// fastball, 2 for a curveball and 3 for a changeup, whichever of them are there.
function fillThrows() {
  const allowed = PICKED_WITH.filter((name) => rules.pitches.includes(name));
  if (!allowed.includes(throwing)) throwing = allowed[0];
  find('.throws').hidden = allowed.length < 2;
  find('.throws').replaceChildren(
    ...allowed.map((name) => {
      const button = document.createElement('button');
      const key = PICKED_WITH.indexOf(name) + 1;
      button.type = 'button';
      button.innerHTML = `<kbd>${key}</kbd>${CALLED[name]}`;
      button.setAttribute('aria-label', `${CALLED[name]}, key ${key}`);
      button.setAttribute('aria-pressed', String(name === throwing));
      button.addEventListener('click', () => throwA(name));
      return button;
    }),
  );
}

// Picks the pitch to throw next, while there is still time to.
function throwA(name) {
  if (main.dataset.step !== 'aim' || !rules.pitches.includes(name)) return;
  throwing = name;
  sounds.play('tap');
  fillThrows();
  showMeter();
  // The button isn't left holding the keys, or a space would press it again.
  document.activeElement?.blur?.();
}

// Back behind the plate: nothing in the air, the fielders where they stand, and whoever is
// on base waiting there.
function backBehindThePlate() {
  for (const ruling of hit?.rulings ?? []) ruling.element?.remove();
  hit = undefined;
  comingBack = undefined;
  camera = BEHIND_THE_PLATE;
  scene.look(camera);
  main.dataset.view = 'bat';
  scene.ball(null);
  scene.track(null);
  if (team.out) team.home();
  scene.gloves(team.out ? team.spots : []);
  scene.runners(fielded() ? onBase() : []);
  for (const runner of onTheBases) runner.doing = '';
  standOnBase();
  say('', '');
}

function quiet() {
  go += 1;
  pitch = undefined;
  meter = undefined;
  sliding = undefined;
  main.dataset.step = '';
  changedOver();
  scene.aim(null);
  backBehindThePlate();
}

async function whoIsPlaying() {
  mode = 'practice';
  main.dataset.mode = mode;
  game = undefined;
  run = undefined;
  team.leave();
  // Nobody has picked a park yet, so it is the one everybody starts at.
  goTo();
  quiet();
  show('whos-playing');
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
  const others = players.filter((each) => each.id !== player?.id);
  // What this game kept for the rest of the family comes along, from an arcade that can say.
  const [saved, settings, ...kept] = await Promise.all([jamma?.load(), jamma?.settings?.(), ...others.map((each) => jamma?.loadFor?.(each) ?? null)]);
  choices = choicesFrom(saved, stances);
  rules = rulesFrom(settings);
  goTo(choices.park);
  cast(others, kept);
  buildUp();
  toTheMenu();
}

// The main menu, with the field as it is before a pitch and the player at the plate.
// Whatever was being played is cleared away first, and if it wasn't over it is left as it was.
function toTheMenu() {
  team.leave();
  mode = 'practice';
  main.dataset.mode = mode;
  game = undefined;
  run = undefined;
  sides();
  tally = fresh(rules.balls);
  inning = begun();
  quiet();
  stand();
  fillMenu();
  fillParts();
  count();
  show('menu');
}

// A player's own card, over the field, where they see themselves stand as they choose.
function toMyPlayer() {
  sounds.play('tap');
  fillReady();
  show('ready');
}

// "Play a game", once a grown-up has turned on picking sides: the player picks their side,
// unless they have one from before, and then writes its lineup card.
async function toAGame() {
  const settings = await jamma?.settings?.();
  if (settings) rules = rulesFrom(settings);
  if (!rules.games || !rules.picking) return void playBall('game');
  buildUp();
  sounds.play('tap');
  const kept = nine ? undefined : keptSide();
  if (kept) takeSides(kept);
  if (nine) toTheCard();
  else pickASide();
}

const backToTheMenu = () => {
  sounds.play('tap');
  toTheMenu();
};

// Pauses what is being played: the clock stops, so the ball and everybody on the field
// stay where they are, and a card over the field has the way on and the way out.
function pause() {
  if (main.dataset.screen !== 'practice' || paused()) return;
  clock.stop();
  main.dataset.paused = '';
  // In a game the ball can be given to somebody else, when there is anybody else.
  find('.swap-pitcher').hidden = !game || ourArms().length < 2;
  find('.keep-playing').focus({ preventScroll: true });
}

function goOnPlaying() {
  if (!paused()) return;
  backFromTheBullpen();
  delete main.dataset.paused;
  clock.start();
}

// The bullpen, in place of the rest of the card: everybody on the player's side, to give
// the ball to. Picking one changes pitchers and goes on with the game.
function toTheBullpen() {
  sounds.play('tap');
  find('.paused').dataset.choosing = '';
  bullpen.open({
    side: ourArms(),
    now: ourPitcher(),
    thrown: thrownSoFar,
    lasts: (each) => armOf(each).plays.lasts,
    dress: (each) => inShirt(each, SHIRT),
    pick: (each) => {
      goOnPlaying();
      swapPitchers(each);
    },
  });
}

function backFromTheBullpen() {
  delete find('.paused').dataset.choosing;
  bullpen.shut();
}

// Two captains pick sides, the player first: the player is on their own side already, and
// picks eight from the rest of the family and the kids. Then it is the lineup card.
function pickASide() {
  show('bench');
  bench.open({
    mine: [me],
    kids: toPickFrom(),
    dress: (each, whose) => inShirt(each, whose === 'us' ? SHIRT : THEIR_SHIRT),
    done: ({ us, them }) => {
      takeSides(us, them.map((each) => each.kid));
      choices.team = us.map((each) => each.id);
      choices.lineup = undefined;
      keep();
      sounds.play('tap');
      toTheCard();
    },
    back: backToTheMenu,
  });
}

// The lineup card for the player's nine: the one they kept, if it still fits the side, or
// the one a coach would write. What they leave it as is kept.
function toTheCard() {
  card = lineupFrom(choices.lineup, nine);
  const leave = (then) => () => {
    choices.lineup = card;
    keep();
    then();
  };
  show('lineup');
  dugout.open({
    side: nine,
    lineup: card,
    dress: (each) => inShirt(each, SHIRT),
    changed: (lineup) => {
      card = lineup;
    },
    play: leave(() => void playBall('game')),
    again: leave(() => {
      sounds.play('tap');
      pickASide();
    }),
    back: leave(backToTheMenu),
  });
}

async function playBall(as) {
  // What a grown-up has set is asked for each time, so a change is there for the next go.
  const settings = await jamma?.settings?.();
  if (settings) rules = rulesFrom(settings);
  fillKinds();
  buildUp();
  again = as;
  // A grown-up can have turned a way of playing off since it was offered.
  game = as === 'game' && rules.games ? started(undefined, choices.visiting) : undefined;
  pitched = { pitches: 0, struckOut: 0, walked: 0 };
  thrownBy = new Map();
  relief = undefined;
  pitcherDue = false;
  longest = 0;
  box = { them: side(), us: side() };
  dueUp = { us: 0, them: 0 };
  if (drafted()) theOtherSide();
  else pickSides();
  run = jamma?.start({ version: VERSION });
  sounds.play('tap');
  // A game starts with the visitors at bat, so the player pitches first unless they are the visitors.
  const first = game ? (sideAtBat(game) === 'us' ? 'inning' : 'pitching') : undefined;
  half(first ?? (as === 'pitching' && rules.pitching ? 'pitching' : as === 'practice' ? 'practice' : 'inning'));
}

// One go at bat or on the mound: a bucket, an inning, or half an inning of a game.
function half(as) {
  mode = as;
  main.dataset.mode = mode;
  tally = fresh(rules.balls);
  // In a game, and when the player pitches, an inning ends at five runs if they come before
  // three outs. An inning at bat by itself does when a grown-up says so.
  inning = begun(game || pitching() || rules.runRule ? RUN_RULE : undefined);
  turnOver = false;
  lastSeen = undefined;
  aim = MIDDLE;
  sides();
  stand();
  // Whoever isn't batting is in the field, in their own side's shirts.
  if (fielded()) team.takeTheField(pitcher, find('.pitcher'), field, game && !pitching() ? THEIR_SHIRT : SHIRT, !game || choices.jerseys, asFielders(crew));
  else team.leave();
  // In an inning the pitcher throws where they like. In practice the batter says.
  scene.pitchTo(fielded() ? ANYWHERE : choices.parts);
  quiet();
  const mine = go;
  count();
  show('practice');
  void wait(900).then(() => throwOne(mine));
}

// One pitch: the wind-up, the ball out of the hand, and on its way to the part it is for.
// A player who pitches throws their own.
async function throwOne(mine) {
  if (mine !== go) return;
  if (pitching()) return takeAim();
  pitcher.hold('ball');
  team.getSet(SET_AFTER_MS.theirs);
  // One of the kids throws with the hand they throw with, and with stats on as hard as
  // they can and with as much break as they have.
  const throwsWith = theirPitcher?.kid.throws ?? 'right';
  const theirs = rules.stats ? theirPitcher?.plays : undefined;
  await pitcher.play('wind-up', { windup: 'classic', slot: 'three-quarter', hand: throwsWith });
  // A pitcher who has wound up holds it there for as long as the game is paused.
  await clock.going();
  if (mine !== go) return;
  const from = await release(mine);
  if (!from) return;
  const to = aimedAt(partPicked(mode === 'inning' ? ANYWHERE : choices.parts));
  // The pitcher throws whichever pitches a grown-up has let them. In practice the batter
  // picks among those.
  const kind = pitchPicked(mode === 'inning' ? rules.pitches : pitchesPicked(rules.pitches, choices.throws));
  const takes = SPEEDS[rules.speed] * PITCHES[kind].slower * (theirs?.quick ?? 1);
  const moves = theirs ? pitchOf(kind, theirs.bite) : PITCHES[kind];
  pitch = { from, to, takes, kind, since: clock.now, at: thrown(from, to, takes, moves, throwsWith), over: false };
}

// The ball out of the pitcher's hand. Answers where the hand was as it let go, or nothing
// if the game has moved on.
async function release(mine) {
  for (;;) {
    const stops = clock.stops;
    let from;
    void pitcher.play('pitch', { next: 'idle', when: { release: () => (from = handOf(pitcher)) } });
    await wait(RELEASE_MS);
    if (mine !== go) return undefined;
    // A pause as the ball was leaving the hand held the ball and not the arm, which went
    // through without it. They throw it again.
    if (clock.stops !== stops) continue;
    pitcher.hold(null);
    return from ?? handOf(pitcher) ?? { x: 0.9, y: field.mound.tall + 3.3, z: field.mound.z };
  }
}

function handOf(figure, which = 'hand-throwing') {
  const hand = figure.at?.(which);
  return hand ? scene.ofFigure(onTheMound(), hand) : undefined;
}

// The catcher throws the ball back. With nobody in the field there is no catcher, and the
// pitcher has a bucket of them.
function throwItBack() {
  if (!team.out) return;
  comingBack = { since: clock.now + BACK_AFTER_MS, reaching: false };
}

// Every frame while the ball is on its way back: the ball, lobbed out to the mound, the
// pitcher's glove going up for it, and then the ball in their hand.
function backToTheMound(now) {
  const gone = now - comingBack.since;
  if (gone < 0) return;
  if (!comingBack.reaching && gone >= BACK_TAKES_MS - CATCH_MS) {
    comingBack.reaching = true;
    void pitcher.play('catch', { next: 'idle' });
  }
  if (gone >= BACK_TAKES_MS) {
    comingBack = undefined;
    scene.ball(null);
    pitcher.hold('ball');
    sounds.play('pop');
    return;
  }
  const from = CATCHER_THROWS_FROM;
  const to = handOf(pitcher, 'hand-glove') ?? { x: 0, y: field.mound.tall + 2.5, z: field.mound.z };
  const share = gone / BACK_TAKES_MS;
  scene.ball({
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share + BACK_LOBBED * 4 * share * (1 - share),
    z: from.z + (to.z - from.z) * share,
  });
}

// The player's turn to throw. The target is theirs to move until they start the meter.
function takeAim() {
  meter = undefined;
  main.dataset.step = 'aim';
  fillThrows();
  showMeter();
  scene.aim(aim);
  if (pitched.pitches === 0) say('', 'Aim, tap to wind up, and tap again in the green');
  // Somebody the player gave the ball to while a play was on comes in now.
  bringInThePitcher();
}

// The meter as it is for the pitch that is picked and where it is aimed: how much of it is
// green and how much yellow, and how it was stopped, once it has been.
function showMeter() {
  const bar = find('.meter');
  bar.style.setProperty('--green', String(meter?.green ?? greenFor(throwing, aim, control())));
  bar.style.setProperty('--yellow', String(YELLOW));
  bar.dataset.made = meter?.made ?? '';
  if (!meter) bar.firstElementChild.style.left = '0%';
  // How much is left in the pitcher's arm, and how many they have thrown.
  const arm = find('.arm');
  const left = freshness(thrownSoFar(), thrower.plays.lasts);
  arm.style.setProperty('--left', String(left));
  arm.dataset.is = left > 0.6 ? 'fresh' : left > 0.25 ? 'tiring' : 'tired';
  arm.setAttribute('aria-label', `Arm: ${arm.dataset.is}, after ${thrownSoFar()} pitches`);
  find('.thrown-so-far').textContent = String(thrownSoFar());
}

function aimAt(spot) {
  aim = inTheZone(spot);
  scene.aim(aim);
  showMeter();
}

// Starts the meter, and the wind-up beside it.
function windUp() {
  if (main.dataset.step !== 'aim') return;
  main.dataset.step = 'meter';
  meter = { since: clock.now, green: greenFor(throwing, aim, control()), mine: go };
  showMeter();
  say('', '');
  sounds.play('tap');
  pitcher.hold('ball');
  team.getSet(SET_AFTER_MS.mine);
  wound = pitcher.play('wind-up', { windup: 'classic', slot: 'three-quarter', hand: thrower.hand });
}

// Stops the marker where it is, which says how good a pitch it will be. One that was never
// stopped is as bad as they come.
function stopMeter(at) {
  if (main.dataset.step !== 'meter' || meter.made) return;
  meter.made = stoppedAt(at, meter.green);
  showMeter();
  sounds.play(meter.made);
  void deliver(meter);
}

// The pitch a player made: once the wind-up is done the ball is thrown, to where it was
// aimed or to where the meter says, and the batter makes of it what they will.
async function deliver({ mine, made }) {
  await wound;
  await clock.going();
  if (mine !== go) return;
  const from = await release(mine);
  if (!from) return;
  main.dataset.step = '';
  pitched.pitches += 1;
  thrownBy.set(thrower.id, { name: thrower.name, thrown: thrownSoFar() + 1 });
  const kind = throwing;
  const to = goesTo(aim, kind, made);
  const takes = SPEEDS[USUAL_SPEED] * PITCHES[kind].slower * thrower.plays.quick;
  pitch = { from, to, takes, kind, since: clock.now, at: thrown(from, to, takes, pitchOf(kind), thrower.hand), over: false, ball: outside(to) > 0 };
  // The catcher's mitt goes to where the pitch is going, and the ring stays where it was aimed.
  scene.aim(aim, to);
  swingAt(pitch, faced({ to, kind, strikes: inning.strikes, last: lastSeen, fat: made === 'red', heat: thrower.plays.heat, bite: thrower.plays.bite }));
  lastSeen = kind;
}

// The computer's batter has made up their mind as the ball leaves the hand. A swing starts
// in time for the bat to be where they meant it, and is settled as the ball gets there.
function swingAt(thrownThen, plan) {
  if (!plan.swings) return;
  const crosses = arrivesAt(thrownThen.from, thrownThen.to, thrownThen.takes, spot.z + OUT_FRONT);
  thrownThen.swing = { plan, crosses };
  clock.after(Math.max(0, crosses + plan.early - CONTACT_MS), () => {
    if (pitch === thrownThen && !pitch.over) void batter.play('swing', { speed: SWING_SPEED, next: 'bat' });
  });
}

// What whoever is up brings to the plate, with stats on: how much room they have to be
// early or late, and how hard they hit it. Anybody the game made up hits as it has them.
const atThePlate = () => (rules.stats && lineup[up].plays ? { eye: lineup[up].plays.room, pop: lineup[up].plays.pop } : {});

// The computer's swing, as the ball gets to the bat. Answers whether it was hit.
function settle({ plan, crosses }) {
  const ball = pitch.at(crosses);
  const result = plan.misses
    ? { kind: 'missed', why: plan.early < 0 ? 'early' : 'late' }
    : swung({ early: plan.early, ball, batter: spot, hand: batsAs().hand, takes: SPEEDS[USUAL_SPEED], ...atThePlate() });
  if (result.kind === 'missed') {
    pitch.missed = result;
    sounds.play('whiff');
    return false;
  }
  const { x, y, z } = result.velocity;
  putInPlay({ x: ball.x, y: ball.y, z: spot.z + OUT_FRONT }, { x: x * plan.solid, y: y * plan.solid, z: z * plan.solid }, result.timing);
  return true;
}

// A tap, a click or a key while the player pitches: on to the next pitch once a ball is
// down, the wind-up while they are aiming, and the meter stopped while it runs.
function press() {
  if (hit) return void skipOn();
  if (main.dataset.step === 'aim') windUp();
  else if (main.dataset.step === 'meter') stopMeter(markerAt(clock.now - meter.since));
}

// Once a ball is down there is nothing to wait for: a tap goes on to the next pitch.
function skipOn() {
  if (!hit?.called || hit.over) return;
  hit.over = true;
  void goOn(0);
}

function swing() {
  const now = clock.now;
  if (hit) return void skipOn();
  if (now < swingingUntil) return;
  swingingUntil = now + SWING_MS;
  void batter.play('swing', { speed: SWING_SPEED, next: 'bat' });
  if (!flying() || pitch.swungAt) return;
  pitch.swungAt = now;
  const thrownThen = pitch;
  clock.after(CONTACT_MS, () => meet(thrownThen));
}

// The bat is over the plate: does it meet the ball?
function meet(thrownThen) {
  if (pitch !== thrownThen || pitch.over) return;
  const { from, to, takes, since, swungAt } = pitch;
  const line = spot.z + OUT_FRONT;
  const crosses = arrivesAt(from, to, takes, line);
  const ball = pitch.at(crosses);
  // The player swings for whoever is up, and the bat is that batter's own.
  const result = swung({ early: swungAt + CONTACT_MS - (since + crosses), ball, batter: spot, hand: batsAs().hand, takes, ...atThePlate() });
  if (result.kind === 'missed') {
    pitch.missed = result;
    sounds.play('whiff');
    return;
  }
  putInPlay({ x: ball.x, y: ball.y, z: line }, result.velocity, result.timing);
}

// A ball leaves the bat. With a team in the field the play is theirs, worked out now and
// shown as it happens. In practice a fair ball is a single.
function putInPlay(from, velocity, timing) {
  pitch = undefined;
  // A ball is as lively as the place it is hit in: a yard's doesn't carry like a ball field's.
  const off = { x: velocity.x * field.lively, y: velocity.y * field.lively, z: velocity.z * field.lively };
  const flight = flown(from, off, field);
  const speed = lineup[up].speed;
  const play = team.out ? played(flight, { on: inning.on, outs: inning.outs, field, fielders: fielders(), who: lineup[up], speed, chance: Math.random }) : alone(flight, { field, speed });
  hit = { flight, play, since: clock.now, timing, outs: 0, runs: 0, pops: 0, rulings: rulingsOf(play) };
  sounds.play(play.foul ? 'foul' : 'crack');
  // A batter is told how their timing was. A pitcher isn't told the batter's.
  say('', pitching() ? '' : capital(timing));
  scene.aim(null);
  main.dataset.view = 'field';
  duckIfItIsClose(flight, play);
}

// A ball hit back past the pitcher has them duck, unless it is theirs to field.
function duckIfItIsClose(flight, play) {
  if (play.foul || play.by === 'pitcher') return;
  const mound = onTheMound();
  let when = 0;
  while (when < Math.min(1.2, flight.lasts) && flight.at(when).z < mound.z) when += 0.02;
  const ball = flight.at(when);
  if (ball.z < mound.z || Math.abs(ball.x - mound.x) > CLOSE_TO_THE_PITCHER.across || ball.y - mound.y > CLOSE_TO_THE_PITCHER.high) return;
  const thisHit = flight;
  clock.after(Math.max(0, when * 1000 - DUCKS_BY_MS), () => {
    if (hit?.flight === thisHit) void pitcher.play('flinch', { next: 'idle' });
  });
}

// A batter who is off and running leaves the bat where they stood, until somebody stands
// in to bat again.
function dropTheBat(how = 'drop') {
  batter.hold(null);
  const side = batsAs().hand === 'left' ? 1 : -1;
  const bat = find('.dropped');
  bat.hidden = false;
  // It falls from the hands, or is flipped end over end, each time from the start.
  delete bat.dataset.how;
  void bat.offsetWidth;
  bat.dataset.how = how;
  scene.stand(bat, { x: spot.x + side * BAT_FALLS.across, y: 0, z: spot.z + BAT_FALLS.back });
}

// The calls a play has at its bases, each when it is made: OUT! wherever somebody is put
// out, which for one who is tagged is where they had got to, and SAFE! where a runner
// gets in on a tight one.
function rulingsOf(play) {
  if (!play.by) return [];
  return play.runners.flatMap((runner) => {
    const base = field.around[runner.out ? runner.out.base : runner.to];
    if (runner.out) return [{ at: runner.out.when, where: runner.out.where ?? (runner.out.base ? base : play.where), says: 'OUT!', kind: 'out' }];
    if (!runner.tight) return [];
    return [{ at: runner.sets + ((runner.to - runner.from) * field.bases) / runner.speed, where: base, says: 'SAFE!', kind: 'safe' }];
  });
}

// Shows each call over its base while it lasts, wherever the camera has that base now.
function rule(since) {
  for (const ruling of hit.rulings) {
    const showing = since >= ruling.at && since < ruling.at + RULING_SHOWS;
    if (!showing) {
      ruling.element?.remove();
      ruling.element = undefined;
      continue;
    }
    if (!ruling.element) {
      ruling.element = document.createElement('strong');
      ruling.element.className = `ruling ${ruling.kind}`;
      ruling.element.textContent = ruling.says;
      find('.stage').append(ruling.element);
    }
    const { x, y } = scene.seen({ x: ruling.where.x, y: RULED_OVER, z: ruling.where.z });
    ruling.element.style.left = `${x * 100}%`;
    ruling.element.style.top = `${y * 100}%`;
  }
}

// Whoever has scored, so long after the ball was hit: a moment at the plate, pleased with
// themselves if they slid in, and then off to their side's dugout at a jog. Once they are
// there they are gone.
function offToTheDugout(runner, since) {
  const home = runner.sets + ((4 - runner.from) * field.bases) / runner.speed;
  const gone = since - home - (runner.slides ? OFF_THE_PLATE.slid : OFF_THE_PLATE.after);
  if (gone < 0) return { where: field.around[4], doing: runner.slides ? 'safe' : 'waiting' };
  const bench = benchOf(pitching() ? 'them' : 'us');
  const far = Math.hypot(bench.x, bench.z);
  const ran = gone * OFF_THE_PLATE.jogs;
  if (ran >= far) return { where: undefined, doing: 'waiting' };
  return { where: { x: (bench.x * ran) / far, y: 0, z: (bench.z * ran) / far }, doing: bench.x < 0 ? 'left' : 'right' };
}

// Everybody who is running the bases, the batter and whoever was on ahead of them, in the
// picture and on the map, `since` the ball was hit. Answers where the batter is.
function runOn(since) {
  const { runners } = hit.play;
  // A foul ball moves nobody: whoever is on base stays there, and the batter in the box.
  if (hit.play.foul) return undefined;
  const onBases = [];
  const shown = [];
  let batterAt;
  // After a ball over the fence, whoever scores ahead of the batter waits at the plate
  // for them, clapping, and cheers when they get there.
  const homer = hit.flight.kind === 'homer';
  const hitter = runners.find((runner) => runner.from === 0);
  const hitterHome = homer && hitter && since >= hitter.sets + (4 * field.bases) / hitter.speed;
  for (const runner of runners) {
    const mine = runner.from === 0;
    const ranBy = (seconds) => Math.max(0, Math.min(seconds, runner.stops ?? seconds) - runner.sets) * runner.speed;
    const ran = ranBy(since);
    const { spot: where, heading, there } = ranTo(ran, runner.to - runner.from, spot, runner.from, field);
    // Where they are drawn toward is where they will be a moment from now.
    const { spot: soon } = ranTo(ranBy(since + AHEAD), runner.to - runner.from, spot, runner.from, field);
    const isOut = runner.out && since >= runner.out.when;
    // A batter is off as the ball is hit. A runner waits on their base until they go.
    const stopped = runner.stops !== undefined && since >= runner.stops;
    const going = runner.to > runner.from && !there && !stopped && (mine || since >= runner.sets);
    // On a close play the last few steps are a slide.
    const left = ((runner.to - runner.from) * field.bases - ran) / runner.speed;
    const moving = going && runner.slides && left < SLIDES_FOR ? `slide-${heading}` : heading;
    const greeted = homer && runners.some((each) => each.from > 0);
    // A batter finishes the swing, and then drops the bat and goes.
    const swinging = mine && going && since < Math.min(runner.sets, homer ? FLIPS_AT : runner.sets);
    // One who hit it over the fence flips the bat away and watches it go.
    const admiring = mine && going && homer && !swinging && since < runner.sets;
    // One who only goes to first runs on through it, and walks back if they were safe.
    const firstAt = runner.sets + field.bases / runner.speed;
    const beyond = (seconds) => (mine && runner.to === 1 && runner.stops === undefined && seconds > firstAt ? pastFirst(seconds - firstAt, runner.speed, Boolean(runner.out)) : undefined);
    const past = beyond(since);
    // One who slid in under a throw is pleased to be there.
    const stays = there && runner.slides && runner.to < 4 ? 'safe' : 'waiting';
    const doing = past ? past.doing : swinging ? 'swung' : admiring ? 'admiring' : going ? moving : isOut ? 'out' : there && runner.to === 4 && mine ? (greeted ? 'welcomed' : 'home') : stays;
    if (mine && !swinging && !hit.dropped) {
      hit.dropped = true;
      dropTheBat(homer ? 'flip' : 'drop');
    }
    // Whoever has scored is off the field, and so is whoever is out, on the map.
    const scored = there && runner.to === 4;
    const first = field.around[1];
    const far = beyond(since + AHEAD)?.far;
    if (mine) put(atBat, far === undefined ? soon : { x: first.x + far * Math.SQRT1_2, y: 0, z: first.z + far * Math.SQRT1_2 }, doing, since);
    else if (scored && homer) onBases.push({ from: runner.from, who: runner.who, where: WELCOME[3 - runner.from], doing: hitterHome ? 'cheering' : 'clapping' });
    else if (scored) onBases.push({ from: runner.from, who: runner.who, ...offToTheDugout(runner, since) });
    else onBases.push({ from: runner.from, who: runner.who, where: soon, doing });
    if (!isOut && !scored) shown.push(where);
    if (mine) batterAt = where;
  }
  showOnBase(onBases.sort((a, b) => a.from - b.from), since);
  scene.runners(shown);
  return batterAt;
}

// What somebody in a batting order is called, in a box score.
const nameOf = (each) => each?.who?.nickname ?? 'Player';

// Counts a turn at bat that has ended in a game's box score, for the side that is batting.
// `scored` is how many came home on it, the lead runners first.
function intoTheBox(ended, { play, home = [], scored = 0 } = {}) {
  if (!game) return;
  const crossed = home.slice(0, scored).map((who) => ({ who, name: nameOf(who) }));
  batted(pitching() ? box.them : box.us, lineup[up], nameOf(lineup[up]), { ended, play, scored: crossed });
}

// A pitch nobody hit: a strike, or one more ball out of the bucket.
function countStrike(result) {
  if (pitching()) {
    const before = inning;
    // A pitch outside the zone that the batter lets go is a ball, and the fourth is a walk.
    if (result.outcome === 'taken' && result.ball) {
      inning = after(inning, { what: 'ball', who: lineup[up] });
      const walks = inning.balls === 0;
      turnOver = walks;
      say(walks ? 'Ball four' : `Ball ${inning.balls}`, walks ? (inning.runs > before.runs ? 'A walk, and a run comes in' : 'A walk') : 'Outside the zone');
      if (!walks) return;
      pitched.walked += 1;
      intoTheBox('walk', { home: [before.on[2]], scored: inning.runs - before.runs });
      sounds.play('out');
      return;
    }
    inning = after(inning, { what: result.outcome });
    const struckOut = inning.outs > before.outs;
    turnOver = struckOut;
    const how = result.outcome === 'taken' ? 'looking' : 'swinging';
    say(struckOut ? 'Strike three!' : `Strike ${inning.strikes}`, struckOut ? `Struck out ${how}` : capital(how), struckOut);
    if (!struckOut) return;
    pitched.struckOut += 1;
    intoTheBox('strikeout');
    sounds.play('safe');
    struckOutLooks(result.outcome === 'missed');
    // The one that ends the inning is worth more than a fist.
    void pitcher.play(inning.outs >= OUTS ? 'cheer' : 'fist-pump', { next: 'idle' });
    return;
  }
  if (mode !== 'inning') {
    tally = counted(tally, result);
    const { call, says } = called(result);
    // A pitch that wasn't a fastball is named, in practice as in an inning.
    const named = result.kind && result.kind !== 'fastball' ? (result.outcome === 'taken' ? `That was a ${result.kind}` : `${says}, on a ${result.kind}`) : says;
    say(call, named);
    return;
  }
  const before = inning;
  inning = after(inning, { what: result.outcome });
  const struckOut = inning.outs > before.outs;
  turnOver = struckOut;
  if (struckOut) {
    intoTheBox('strikeout');
    struckOutLooks(result.outcome === 'missed');
  }
  // A pitch that wasn't a fastball is named, so a batter fooled by one knows what it was.
  const fooled = result.kind && result.kind !== 'fastball' ? `, on a ${result.kind}` : '';
  const why = result.outcome === 'missed' ? (result.why === 'reach' ? 'Out of reach. Stand closer' : `Too ${result.why}${fooled}`) : fooled ? `That was a ${result.kind}` : 'Tap to swing';
  say(struckOut ? 'Strike three!' : `Strike ${inning.strikes}`, struckOut ? `You’re out${fooled}` : why);
}

// A batter who has struck out looking lets the bat down and hangs their head. One who went
// down swinging has swung themselves off their feet: round they go, the bat falls, and
// they are sat on the ground. Either way until somebody stands in to bat again.
function struckOutLooks(swinging) {
  atBat.doing = 'struck out';
  if (!swinging) return void batter.pose?.(STRUCK_OUT, { over: 420 });
  const whose = atBat;
  batter.pose?.(SPUN_ROUND, { over: SPINS_MS });
  setTimeout(() => {
    if (atBat !== whose || atBat.doing !== 'struck out') return;
    dropTheBat();
    batter.pose?.(SAT_DOWN, { over: SITS_MS });
  }, SPINS_MS + 40);
}

// What a ball came back off, for saying so: a building by its name, and its roof when it
// was the roof, or else the fence. Nothing for a ball that came off nothing.
const BUILDINGS = { barn: 'the barn', 'lean-to': 'the barn' };
function cameOff(flight) {
  if (!flight.off) return '';
  const building = BUILDINGS[field.runs[flight.off.run]?.wall];
  return building ? `${building}${flight.off.roof ? ' roof' : ''}` : 'the fence';
}

// A ball that was hit has come to something: it is counted and called.
function countHit() {
  const { flight, play, timing } = hit;
  const homer = flight.kind === 'homer';
  if (!fielded()) {
    const result = { outcome: flight.kind, far: flight.far, timing };
    tally = counted(tally, result);
    const { call, says } = called(result);
    say(call, says, homer);
  } else if (play.foul) {
    inning = after(inning, { what: 'foul' });
    say('Foul ball', inning.strikes === STRIKES_OUT - 1 || pitching() ? `Strike ${inning.strikes}` : capital(timing));
  } else {
    const before = inning;
    inning = after(inning, { what: 'play', ...play, far: flight.far });
    turnOver = true;
    // Whoever came home, the lead runner first, and a bad throw against whoever is in the field.
    const home = play.runners.filter((runner) => !runner.out && runner.to === 4).map((runner) => runner.who);
    intoTheBox('play', { play, home, scored: inning.runs - before.runs });
    if (game && play.muffed) (pitching() ? box.us : box.them).errors += 1;
    const { call, says } = calledOut(play, flight.far, pitching(), cameOff(flight));
    // What is good news for a batter is bad news for whoever threw it.
    say(call, says, pitching() ? play.outs > 1 : homer || play.outs > 1);
    // An out has been heard already, when it was made.
    if (!homer && play.outs === 0 && play.runs === 0 && !pitching()) sounds.play('safe');
  }
  if (homer) {
    sounds.play(pitching() ? 'out' : 'homer');
    void pitcher.play('slump', { next: 'idle' });
  }
  count();
}

// After a moment the batter is back in the box, and the next pitch comes.
async function goOn(pause) {
  const mine = go;
  await wait(pause);
  if (mine !== go) return;
  const ran = hit?.play.runners.length > 0;
  // A game is also over the moment the side that bats last is ahead in the last inning.
  const done = fielded() ? over(inning) || Boolean(game && wonAlready(game, inning.runs)) : empty(tally);
  // A turn at bat that has ended brings up whoever is next, before the bases are shown.
  const next = turnOver && !done && lineup.length > 1;
  if (next) comeUp((up + 1) % lineup.length);
  if (turnOver) lastSeen = undefined;
  turnOver = false;
  backBehindThePlate();
  if (next) {
    stand();
    const name = lineup[up].who?.nickname;
    if (name) say('', `${name} is up`);
  } else if (ran || atBat.doing === 'struck out') stand(spot);
  if (done) finish();
  else void throwOne(mine);
}

// Half an inning of a game is over. The runs go on the board, and unless that was the
// game the side in the field runs off it, and then the other side runs on.
function changeSides() {
  const batting = pitching() ? box.them : box.us;
  batting.left += inning.on.filter(Boolean).length;
  // Whoever is next in the order leads off the next time this side bats.
  dueUp[pitching() ? 'them' : 'us'] = (up + 1) % lineup.length;
  if (!pitching()) longest = Math.max(longest, inning.longest);
  // The side that bats last has won as soon as it is ahead, whichever side that is.
  const ended = inning.outs >= OUTS ? 'Three outs' : !wonAlready(game, inning.runs) ? 'Five runs' : pitching() ? 'That ends it' : 'That wins it!';
  game = afterHalf(game, inning.runs);
  if (game.over) return void endGame(ended);
  // Those runs are on the board now, and not still coming in.
  inning = { ...inning, runs: 0, on: [false, false, false] };
  count();
  // Both sides change over at once: the one that had the field goes off to its bench
  // while the other comes on from its own, with somebody of theirs for the mound.
  const ours = sideAtBat(game) !== 'us';
  say(ended, `${ours ? 'Now you pitch' : 'Now you bat'}${game.half === 'top' ? `. The ${nth(game.inning)} inning` : ''}`);
  showOnBase([]);
  scene.runners([]);
  main.dataset.view = 'field';
  main.dataset.step = '';
  main.dataset.changing = 'over';
  const fielding = fieldedBy(ours);
  const ace = ours ? ourPitcher() : (fielding.pitches ?? visitors[0]);
  const shirt = ours ? SHIRT : THEIR_SHIRT;
  const onTheHill = { figure: figureOf(ace.who), element: document.createElement('div') };
  onTheHill.figure.wear?.(outfitOf(ace, shirt));
  onTheHill.figure.glove?.(true);
  onTheHill.element.className = 'fielder';
  onTheHill.element.append(onTheHill.figure.element);
  find('.fielders').append(onTheHill.element);
  arriving.takeTheField(onTheHill.figure, onTheHill.element, field, shirt, choices.jerseys, asFielders(fielding.crew));
  changing = { since: clock.now, off: benchOf(pitching() ? 'us' : 'them'), on: benchOf(ours ? 'us' : 'them'), onTheHill };
  arriving.jog(0, changing.on, true);
}

// Where a side comes on to the field from, and goes off it to: the home side's by third
// and the visitors' by first. It is the way in to its dugout, where the park has one on
// that side, and otherwise out from the middle of its base line.
function benchOf(whose) {
  const sign = whose === 'us' ? -1 : 1;
  const dugout = field.park.things.find((thing) => thing.kind === 'dugout' && Math.sign(thing.line) === sign);
  if (dugout) return doorOf(dugout);
  const along = (field.bases * BENCH.along) / Math.SQRT2;
  const out = (field.bases * BENCH.out) / Math.SQRT2;
  return { x: sign * (along + out), y: 0, z: along - out };
}

// The camera for a change of sides: up behind home, with all of the infield in it.
const changingFrom = () => following({ x: 0, y: 0, z: field.bases * 0.6 }, field.bases * CHANGING_SHOWS);

// Every frame while the sides change over: the side that was in the field jogs off and the
// side that is to field jogs on, both at once. Then the half is changed, and the first
// pitch comes.
function changeOver(now, seconds) {
  const { since, off, on } = changing;
  const feet = ((now - since) / 1000) * JOGS;
  camera = turned(camera, changingFrom(), seconds);
  scene.look(camera);
  team.jog(feet, off, false);
  arriving.jog(feet, on, true);
  scene.gloves(arriving.spots);
  if (now - since < CHANGING_SIDES_MS) return;
  half(sideAtBat(game) === 'us' ? 'inning' : 'pitching');
}

// The change of sides is over, or was broken off: whoever was drawn coming on is done
// with, since the side in the field is drawn as itself from here.
function changedOver() {
  arriving.leave();
  if (changing?.onTheHill) {
    changing.onTheHill.figure.stop();
    changing.onTheHill.element.remove();
    scene.forget?.(changing.onTheHill.element);
  }
  changing = undefined;
  delete main.dataset.changing;
}

// Everybody who pitched for the player's side, as a list of names: "Ace", or "Ace and Tito".
function whoPitched() {
  const names = [...thrownBy.values()].map((each) => each.name);
  if (names.length < 2) return names[0] ?? thrower.name;
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

// A name, safe to put in a page as it is.
const plain = (words) => String(words).replace(/[&<>"]/g, (mark) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[mark]);

// A side's batters in a box score, a row each, and a row for all of them.
function battingTable(name, batting, whose) {
  const row = (each, label) =>
    `<tr><th>${plain(label)}</th><td>${each.atBats}</td><td>${each.runs}</td><td>${each.hits}</td><td>${each.homers}</td><td>${each.battedIn}</td><td>${each.walks}</td><td>${each.struckOut}</td></tr>`;
  return `<table class="batting ${whose}"><caption>${name}</caption>
    <thead><tr><th></th><th title="At bats">AB</th><th title="Runs">R</th><th title="Hits">H</th><th title="Home runs">HR</th><th title="Runs batted in">RBI</th><th title="Walks">BB</th><th title="Strikeouts">K</th></tr></thead>
    <tbody>${batting.batters.map((each) => row(each, each.name)).join('')}</tbody>
    <tfoot>${row(totals(batting), 'All')}</tfoot></table>`;
}

// After a win the player's side is up behind the card with the score on it, each of them
// jumping, cheering or pumping a fist, over and over, and none of them in time.
const HUDDLES = ['jump', 'cheer', 'fist-pump', 'jump', 'clap'].filter((move) => knows.includes(move));
let huddle = [];
let huddles = 0;
function celebrate(side) {
  breakItUp();
  find('.done').dataset.won = '';
  const mine = huddles;
  const pause = (most) => wait(120 + Math.random() * most);
  huddle = side.map((each) => {
    const figure = figureOf(each.who);
    figure.wear?.(inShirt(each, SHIRT));
    figure.mood?.('glad');
    const spot = document.createElement('div');
    spot.append(figure.element);
    find('.huddle').append(spot);
    void (async () => {
      await pause(500);
      while (mine === huddles && HUDDLES.length > 0) {
        await figure.play(HUDDLES[Math.floor(Math.random() * HUDDLES.length)]);
        await pause(380);
      }
    })();
    return figure;
  });
  requestAnimationFrame(standBehindTheCard);
}

// They stand so that their heads and shoulders are over the top of the card.
function standBehindTheCard() {
  const first = find('.huddle').firstElementChild;
  if (!first) return;
  const [card, stage] = [find('.done').getBoundingClientRect(), find('.stage').getBoundingClientRect()];
  find('.huddle').style.top = `${card.top - stage.top - first.getBoundingClientRect().height * 0.56}px`;
}

function breakItUp() {
  huddles += 1;
  for (const figure of huddle) figure.stop();
  huddle = [];
  find('.huddle').replaceChildren();
  delete find('.done').dataset.won;
}

// A game is over: who won, the box score, and what the arcade is told.
function endGame(ended) {
  const { them, us } = score(game);
  const outcome = outcomeOf(game);
  const { pitches, struckOut, walked } = pitched;
  const [theirs, ours] = [totals(box.them), totals(box.us)];
  // Sandlot asks nothing, so it earns no points: a game is recorded as played, not as won.
  run?.finish({
    outcome: 'completed',
    stats: { won: outcome === 'won' ? 1 : 0, runs: us, allowed: them, innings: Math.max(game.them.length, game.us.length), hits: ours.hits, homers: ours.homers, longest, pitches, strikeouts: struckOut, walks: walked },
  });
  run = undefined;
  if (outcome === 'won') choices.won += 1;
  // The score inning by inning, with each side's runs, hits, home runs and errors.
  const line = lineOf(game);
  const cells = (runs) => runs.map((each) => `<td>${each ?? '×'}</td>`).join('');
  const sum = (runs, all, errors) => `<td class="sum">${runs}</td><td class="sum">${all.hits}</td><td class="sum">${all.homers}</td><td class="sum">${errors}</td>`;
  const innings = Math.max(game.them.length, game.us.length);
  // The visitors are first, as on any scoreboard, whichever side they were.
  const called = game.visiting ? { us: 'Visitors', them: 'Home' } : { us: 'Home', them: 'Visitors' };
  const rows = {
    them: `<tr class="them"><th>${called.them}</th>${cells(line.them)}${sum(them, theirs, box.them.errors)}</tr>`,
    us: `<tr class="us"><th>${called.us}</th>${cells(line.us)}${sum(us, ours, box.us.errors)}</tr>`,
  };
  const [away, home] = game.visiting ? ['us', 'them'] : ['them', 'us'];
  find('.box').innerHTML = `<table class="line">
      <thead><tr><th></th>${line.them.map((_, inning) => `<th>${inning + 1}</th>`).join('')}<th title="Runs">R</th><th title="Hits">H</th><th title="Home runs">HR</th><th title="Errors">E</th></tr></thead>
      <tbody>${rows[away]}
      ${rows[home]}</tbody></table>
    <div class="lines">${battingTable(called.us, box.us, 'us')}${battingTable(called.them, box.them, 'them')}</div>
    <p class="pitched">${plain(whoPitched())} pitched ${innings === 1 ? '1 inning' : `${innings} innings`}: ${pitches} pitches, ${struckOut} struck out, ${walked} walked, ${theirs.hits === 1 ? '1 hit' : `${theirs.hits} hits`}, ${them === 1 ? '1 run' : `${them} runs`}. Left on base: ${called.us} ${box.us.left}, ${called.them} ${box.them.left}.</p>`;
  find('.box').hidden = false;
  find('.done').dataset.of = 'game';
  // After a game with picked sides the lineup card is a tap away.
  find('.to-card').hidden = !drafted();
  find('.ended').textContent = outcome === 'won' ? `You win, ${us} to ${them}!` : outcome === 'lost' ? `The ${called.them === 'Home' ? 'home side wins' : 'visitors win'}, ${them} to ${us}` : `A tie game, ${us} all`;
  find('.tally').textContent = ended;
  find('.record').textContent = outcome === 'won' ? (choices.won === 1 ? 'Your first win!' : `${choices.won} games won`) : '';
  const winners = outcome === 'won' ? (drafted() ? nine : [me, ...family()]) : undefined;
  game = undefined;
  scene.aim(null);
  keep();
  sounds.play(outcome === 'lost' ? 'out' : 'homer');
  show('done');
  if (winners) celebrate(winners);
}

function finish() {
  if (game) return void changeSides();
  find('.box').hidden = true;
  find('.to-card').hidden = true;
  delete find('.done').dataset.of;
  const lines = [];
  let record = '';
  if (pitching()) {
    const { pitches, struckOut, walked } = pitched;
    run?.finish({ outcome: 'completed', stats: { pitches, strikeouts: struckOut, walks: walked, allowed: inning.runs, hits: inning.hits } });
    lines.push(inning.runs === 1 ? '1 run got in' : `${inning.runs || 'No'} runs got in`, `${struckOut} struck out`);
    if (walked) lines.push(walked === 1 ? '1 walk' : `${walked} walks`);
    lines.push(pitches === 1 ? '1 pitch' : `${pitches} pitches`);
    if (struckOut > choices.mostStruckOut) {
      record = 'Your most struck out yet!';
      choices.mostStruckOut = struckOut;
    }
    find('.ended').textContent = inning.outs >= OUTS ? 'Three outs' : 'Five runs, and that’s the inning';
  } else if (mode === 'inning') {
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
  scene.aim(null);
  keep();
  sounds.play('done');
  find('.tally').textContent = lines.join('\n');
  find('.record').textContent = record;
  show('done');
}

// What a play sounds like as it happens, and the count as it stands: a ball into a glove,
// each out as it is made, and each run as it comes home.
function hear(since) {
  const { play } = hit;
  const pops = (since >= play.at ? 1 : 0) + play.throws.filter((thrown) => since >= thrown.arrives).length;
  const outs = play.runners.filter((runner) => runner.out && since >= runner.out.when).length;
  const home = play.runners.filter((runner) => !runner.out && runner.to === 4 && since >= runner.sets + ((4 - runner.from) * field.bases) / runner.speed);
  const runs = Math.min(play.runs, home.length);
  if (pops > hit.pops && outs === hit.outs) sounds.play('pop');
  // An out is the sad one for a batter, and the glad one for whoever is pitching.
  if (outs > hit.outs) sounds.play(pitching() ? 'safe' : 'out');
  else if (runs > hit.runs) sounds.play(pitching() ? 'out' : 'run');
  if (outs !== hit.outs || runs !== hit.runs) count({ outs, runs });
  Object.assign(hit, { pops, outs, runs });
}

// Where a ball that is past the fence is, as the picture has it: `past` it at all, and
// `behind` it once the top of the fence, or of the building that is the fence there, is
// between it and the camera.
function overTheFence(ball) {
  const spray = sprayOf(ball);
  const wall = field.fenceAt(spray);
  const far = farFromHome(ball);
  if (!field.fenced(spray) || far <= wall.far) return { past: false, behind: false };
  const top = scene.seen({ x: (ball.x / far) * wall.far, y: wall.tall, z: (ball.z / far) * wall.far });
  return { past: true, behind: scene.seen(ball).y > top.y };
}

// Every frame while a ball that was hit is in play: the ball, the fielders, the batter and
// the camera, and the call when it has come to something.
function inPlay(now, seconds) {
  const since = (now - hit.since) / 1000;
  const { flight, play } = hit;
  // A ball off a tin roof clangs, and off anything else thuds.
  if (flight.off && !hit.cameOff && since >= flight.off.after) {
    hit.cameOff = true;
    sounds.play(flight.off.roof ? 'clang' : 'thud');
  }
  // A foul ball that rolls in under a dugout's roof has gone in to the dugout, and stays
  // there. Once a fielder has it the ball is theirs. Until then it is where its flight
  // has it.
  if (play.foul && !hit.inTheDugout && scene.covered(flight.at(since))) hit.inTheDugout = flight.at(since);
  const flying = hit.inTheDugout ?? flight.at(since);
  const ball = (play.legs ? team.show(play, since, flying) : undefined) ?? flying;
  const runner = runOn(since);
  // The camera stays on the ball, and on a ball over the fence goes back for the batter.
  const gone = flight.kind === 'homer' && since >= flight.lasts && runner;
  // Once somebody has the ball the camera comes in closer, to see what they do with it.
  const held = Boolean(play.by) && since >= play.at;
  // While whoever hit one over the fence stands and watches it, so does the camera.
  const admired = flight.kind === 'homer' && since < ADMIRES && hit.play.runners.some((each) => each.from === 0);
  if (!admired) camera = turned(camera, gone ? following(runner, ROUND_A_RUNNER) : following(ball, held ? IN_A_GLOVE : undefined), seconds);
  scene.look(camera);
  // A ball that has gone over the fence goes down behind it, and is gone.
  const over = overTheFence(ball);
  // And one that has rolled in under a dugout's roof is out of sight there.
  scene.ball(over.behind || hit.inTheDugout || scene.covered(ball) ? null : ball, !over.past);
  scene.track(flight, Math.min(since, play.by ? play.at : flight.lasts));
  if (team.out) scene.gloves(team.spots);
  if (play.by && !hit.called) hear(since);
  rule(since);

  if (since >= play.calls && !hit.called) {
    hit.called = true;
    countHit();
  }
  // The play is over when it has been called and everybody is where they were going, and a
  // little after that when somebody scored, who is still on their way off.
  const ends = play.ends + (play.runs > 0 && flight.kind !== 'homer' ? OFF_THE_PLATE.seen : 0);
  if (hit.called && since >= ends && !hit.over) {
    hit.over = true;
    void goOn(flight.kind === 'homer' ? AFTER_A_HOMER_MS : BETWEEN_MS);
  }
}

// A pitch on its way, until somebody hits it or it is past them.
function inFlight(now) {
  const since = now - pitch.since;
  // The computer's swing is settled here, and not by a clock of its own, so that it is
  // always before the catcher has the ball.
  if (pitch.swing && since >= pitch.swing.crosses) {
    const swing = pitch.swing;
    pitch.swing = undefined;
    if (settle(swing)) return;
  }
  const where = pitch.at(since);
  // A player's pitch is caught behind the plate. With nobody there it goes to the backstop.
  if (where.z > (pitching() ? CAUGHT_AT : BACKSTOP)) {
    scene.ball(where);
    return;
  }
  // A swing that never got there in time was too late.
  pitch.over = true;
  scene.ball(null);
  team.standEasy();
  sounds.play(pitching() ? 'pop' : 'thud');
  const missed = pitch.missed ?? (pitch.swungAt ? { why: 'late' } : undefined);
  const outs = inning.outs;
  countStrike(missed ? { outcome: 'missed', why: missed.why, kind: pitch.kind } : { outcome: 'taken', kind: pitch.kind, ball: pitch.ball });
  count();
  // The catcher throws it back, unless the pitcher is busy being pleased with a strikeout.
  if (!(pitching() && inning.outs > outs)) throwItBack();
  void goOn(BETWEEN_MS);
}

// A player who pitches, every frame while the meter runs: the marker along it, and a fat
// one once it is back where it started.
function onTheHill(now) {
  if (main.dataset.step !== 'meter' || meter.made) return;
  const at = markerAt(now - meter.since);
  if (at === undefined) stopMeter(undefined);
  else find('.meter').firstElementChild.style.left = `${at * 100}%`;
}

function frame() {
  requestAnimationFrame(frame);
  // Nothing on the field moves while the game is paused.
  if (paused()) return;
  const now = clock.now;
  const seconds = Math.min(0.1, Math.max(0, (now - frameAt) / 1000));
  frameAt = now;
  if (changing) return void changeOver(now, seconds);
  if (hit) inPlay(now, seconds);
  else if (pitch && !pitch.over) inFlight(now);
  else if (comingBack) backToTheMound(now);
  if (pitching() && playing() && !hit) onTheHill(now);
  if (playing() && !hit && team.out) team.fidget(now);
}

// Moving in the box: the batter is dragged by wherever they were taken hold of.
function take(event) {
  if (flying() || hit || pitching()) return;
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
  spot = inTheBox(where, batsAs().hand);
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
// A player who pitches aims with whatever they point with. A mouse has the target under
// it, and a click winds up. A finger slides the target by as far as it slides, so it is
// never under the finger, and a tap that doesn't slide winds up.
const aiming = () => pitching() && playing() && main.dataset.step === 'aim';
const under = (event) => scene.onTheZone(scene.shareOf(event));
// Where in the zone a mouse points: nowhere once it is off the zone, so the target stays
// where it was put while the mouse goes to a button.
function pointedAt(event) {
  const spot = under(event);
  if (!spot) return undefined;
  const inside = inTheZone(spot);
  return Math.hypot(spot.x - inside.x, spot.y - inside.y) <= JUST_OUTSIDE ? inside : undefined;
}

find('.stage').addEventListener('pointerdown', (event) => {
  if (!playing() || event.target.closest('button, a, .where, .throws')) return;
  if (!pitching()) return swing();
  if (!aiming() || event.pointerType === 'mouse') {
    if (aiming()) aimAt(pointedAt(event) ?? aim);
    return press();
  }
  sliding = { id: event.pointerId, from: under(event), aim, at: scene.shareOf(event), far: 0 };
  try {
    find('.stage').setPointerCapture(event.pointerId);
  } catch {
    // A finger that has already gone can't be held on to, and doesn't need to be.
  }
});
find('.stage').addEventListener('pointermove', (event) => {
  if (!aiming()) return;
  if (!sliding) {
    if (event.pointerType === 'mouse') aimAt(pointedAt(event) ?? aim);
    return;
  }
  if (sliding.id !== event.pointerId) return;
  const now = under(event);
  const at = scene.shareOf(event);
  sliding.far = Math.max(sliding.far, Math.hypot(at.x - sliding.at.x, at.y - sliding.at.y));
  if (now && sliding.from) aimAt({ x: sliding.aim.x + now.x - sliding.from.x, y: sliding.aim.y + now.y - sliding.from.y });
});
const lift = (event) => {
  if (sliding?.id !== event.pointerId) return;
  const tapped = event.type === 'pointerup' && sliding.far < A_TAP;
  sliding = undefined;
  if (tapped) press();
};
find('.stage').addEventListener('pointerup', lift);
find('.stage').addEventListener('pointercancel', lift);

document.addEventListener('keydown', (event) => {
  // Escape pauses a game, and goes on with one that is paused.
  if (event.key === 'Escape' && main.dataset.screen === 'practice') {
    event.preventDefault();
    if (paused()) find('.keep-playing').click();
    else find('.pause').click();
    return;
  }
  if (event.target.closest?.('button, a')) return;
  const steps = { ArrowLeft: [-A_STEP, 0], ArrowRight: [A_STEP, 0], ArrowUp: [0, A_STEP], ArrowDown: [0, -A_STEP] }[event.key];
  if (pitching() && playing()) {
    if (steps && aiming()) {
      event.preventDefault();
      aimAt({ x: aim.x + Math.sign(steps[0]) * AIM_STEP, y: aim.y + Math.sign(steps[1]) * AIM_STEP });
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      press();
    } else if (PICKED_WITH[Number(event.key) - 1]) throwA(PICKED_WITH[Number(event.key) - 1]);
    return;
  }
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
find('.pitch-inning').addEventListener('click', () => playBall('pitching'));
find('.again').addEventListener('click', () => playBall(again));
find('.play-game').addEventListener('click', toAGame);
find('.to-card').addEventListener('click', toAGame);
find('.own-clothes').addEventListener('click', () => change({ jerseys: false }));
find('.in-jerseys').addEventListener('click', () => change({ jerseys: true }));
find('.as-home').addEventListener('click', () => change({ visiting: false }));
find('.as-visitors').addEventListener('click', () => change({ visiting: true }));
find('.to-build').addEventListener('click', () => {
  sounds.play('tap');
  show('build');
  builder.open({
    who: player,
    build,
    points: rules.points,
    hand: choices.hand,
    stance: choices.stance,
    done: (placed) => {
      choices.build = placed;
      buildUp();
      sounds.play('tap');
      keep();
      fillReady();
      show('ready');
    },
  });
});
find('.change').addEventListener('click', backToTheMenu);
find('.to-menu').addEventListener('click', backToTheMenu);
find('.leave').addEventListener('click', backToTheMenu);
find('.swap-pitcher').addEventListener('click', toTheBullpen);
find('.same-pitcher').addEventListener('click', () => {
  sounds.play('tap');
  backFromTheBullpen();
});
find('.pause').addEventListener('click', () => {
  sounds.play('tap');
  pause();
});
find('.keep-playing').addEventListener('click', () => {
  sounds.play('tap');
  goOnPlaying();
  // The button isn't left holding the keys, or a space would press it again.
  document.activeElement?.blur?.();
});
// A game nobody is looking at pauses itself: the tablet was put down, or went to sleep.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
find('.to-player').addEventListener('click', toMyPlayer);
find('.readied').addEventListener('click', () => {
  sounds.play('tap');
  fillMenu();
  show('menu');
});

find('.sound').setAttribute('aria-pressed', String(sounds.on));
find('.sound').addEventListener('click', () => {
  sounds.on = !sounds.on;
  keepSound(sounds.on);
  find('.sound').setAttribute('aria-pressed', String(sounds.on));
  sounds.play('tap');
});

new ResizeObserver(() => {
  scene.fit();
  standBehindTheCard();
}).observe(find('.stage'));
scene.fit();
requestAnimationFrame(frame);

if (jamma) {
  // Stopping ends the player's turn at the arcade, and the next one says who they are.
  const stop = () => {
    jamma.stop();
    void whoIsPlaying();
  };
  find('.just-play').addEventListener('click', () => enter(null));
  find('.stop').hidden = false;
  find('.stop').addEventListener('click', stop);
  find('.new-player').addEventListener('click', stop);
  jamma.onIdle(whoIsPlaying);
  void whoIsPlaying();
} else {
  void enter(null);
}
