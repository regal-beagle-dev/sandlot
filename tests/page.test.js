import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { USUAL_BALLS } from '../site/js/bucket.js';
import { rulesFrom } from '../site/js/kept.js';
import { LEVELS, USUAL_LEVEL } from '../site/js/mound.js';
import { POINTS, SKILLS, USUAL_POINTS } from '../site/js/stats.js';
import { PITCHES, SPEEDS, USUAL_SPEED, pitchesFor } from '../site/js/pitch.js';

const read = (path) => readFileSync(new URL(`../site/${path}`, import.meta.url), 'utf8');
const page = read('index.html');
// The files that look things up on the page: the game, its picture, and the screens that
// aren't the field.
const SCREENS = ['js/bench.js', 'js/dugout.js', 'js/builder.js', 'js/bullpen.js'];
const scripts = ['js/main.js', 'js/scene.js', ...SCREENS].map(read).join('\n');

// The one-word class names in a piece of text, as a selector would name them.
const named = (text, pattern) => [...text.matchAll(pattern)].map((found) => found[1]);
const classes = named(page, /class="([^"]+)"/g).flatMap((list) => list.split(' '));

test('everything the game looks up on the page by one name is there, once', () => {
  const looked = new Set(named(scripts, /(?:find|stage\.querySelector)\('\.([a-z-]+)'\)/g));
  assert.ok(looked.size > 20);
  for (const name of looked) {
    assert.equal(classes.filter((each) => each === name).length, 1, `.${name} should be on the page once`);
  }
});

test('a name the page gives to one thing isn’t also put on things as they change', () => {
  const toggled = new Set(named(scripts, /classList\.(?:add|remove|toggle)\('([a-z-]+)'/g));
  assert.ok(toggled.size > 0);
  for (const name of toggled) {
    assert.ok(!classes.includes(name), `.${name} is both a thing on the page and a state`);
  }
});

// Every name given to something made with `made(tag, name)`: whatever is written out in
// the second thing it is given, in quotes or at the start of a piece of text made up as it goes.
function madeIn(text) {
  const names = [];
  for (const found of text.matchAll(/\bmade\(/g)) {
    const given = [''];
    let deep = 0;
    for (let at = found.index + found[0].length; at < text.length; at += 1) {
      const mark = text[at];
      if (mark === ')' && deep === 0) break;
      if (mark === '(') deep += 1;
      if (mark === ')') deep -= 1;
      if (mark === ',' && deep === 0) given.push('');
      else given[given.length - 1] += mark;
    }
    names.push(...named(given[1] ?? '', /['`]([a-z][a-z -]*)/g).flatMap((list) => list.trim().split(' ')));
  }
  return names;
}

test('what a screen makes for itself isn’t called what the page already calls something', () => {
  // A part made as the game goes has a name of its own, or the styles for one land on the other.
  const makes = madeIn(['js/people.js', ...SCREENS].map(read).join('\n'));
  assert.ok(makes.length > 30);
  for (const name of ['kid', 'bar', 'has', 'new', 'slot', 'spot']) assert.ok(makes.includes(name), `the test no longer sees .${name} being made`);
  for (const name of new Set(makes)) assert.ok(!classes.includes(name), `.${name} is on the page already`);
  // The five bars are named for what they are, and none of those is a part of the page either.
  for (const key of SKILLS.map((skill) => skill.key)) assert.ok(!classes.includes(key), `.${key} is on the page already`);
});

// What is inside the card of that name, as the page has it.
const card = (name) => page.match(new RegExp(`<section class="card ${name}"[^>]*>([\\s\\S]*?)</section>`))[1];

test('it opens on who is playing, and everything there is to do is on the main menu', () => {
  assert.match(card('whos-playing'), /<h2>Who is playing\?<\/h2>/);
  assert.doesNotMatch(page, /Who is batting/);
  // Every way to play is a row of the menu, with My player after them and the parks under.
  const menu = card('menu');
  const rows = named(menu, /<button type="button" class="([a-z-]+)/g);
  assert.deepEqual(rows, ['new-player', 'play-game', 'play-inning', 'pitch-inning', 'play-ball', 'to-player']);
  for (const row of rows.slice(1)) assert.match(menu, new RegExp(`class="${row}"[^>]*>\\s*<svg[\\s\\S]*?</svg>\\s*<b>[^<]+</b><small></small>`), row);
  assert.match(menu, /class="parks"/);
  // How a player bats, what they wear and their stats are on a card of their own, with no way to play on it.
  const mine = card('ready');
  for (const name of ['bats-left', 'bats-right', 'stance-name', 'in-jerseys', 'to-build', 'readied']) assert.match(mine, new RegExp(`class="${name}[" ]`), name);
  assert.doesNotMatch(mine, /play-|pitch-inning/);
});

test('a game is paused from a button on the field, and a pause has the way on and the way to the menu', () => {
  const foot = page.match(/<footer class="foot">([\s\S]*?)<\/footer>/)[1];
  assert.deepEqual(named(foot, /<button type="button" class="([a-z-]+)/g), ['to-menu', 'sound', 'stop']);
  // Pause is on the field, where whoever is batting is looking, and says what it is to somebody who can't see it.
  const field = page.match(/<div class="stage">([\s\S]*?)<section/)[1];
  assert.match(field, /<button type="button" class="pause" aria-label="Pause">/);
  // And in a game, the way to give the ball to somebody else, with its own way back.
  assert.deepEqual(named(card('paused'), /<button type="button" class="([a-z-]+)/g), ['keep-playing', 'swap-pitcher', 'leave', 'same-pitcher']);
  assert.match(card('paused'), /class="swap-pitcher" hidden/);
  // The field is timed by the game's clock and by nothing else, or a pause wouldn't hold it.
  const game = read('js/main.js');
  assert.doesNotMatch(game, /performance\.now\(\)|Date\.now\(\)/);
  assert.match(game, /const wait = \(ms\) => clock\.wait\(ms\);/);
});

test('the page uses relative links only, and every screen has the way back to the arcade', () => {
  const links = named(page, /(?:href|src)="([^"]+)"/g);
  // The arcade's own pages are the only addresses from the top: the shelf, and new players.
  assert.deepEqual(links.filter((link) => link.startsWith('/')).sort(), ['/', '/players']);
  assert.ok(links.every((link) => !/^https?:/.test(link)));
  assert.match(page, /<footer class="foot">[\s\S]*<a class="quiet" href="\/">Back to the arcade<\/a>/);
  assert.match(read('js/main.js'), /import\('\/jamma\.js'\)\.catch\(/);
});

test('what the game tells the arcade about itself is what it reads back', () => {
  const about = JSON.parse(read('arcade.json'));
  assert.equal(about.title, 'Sandlot');
  assert.ok(read(about.picture).startsWith('<svg'));
  const [speed, balls, pitches, pitching, level, games, runRule, stats, points, picking] = about.settings;
  assert.equal(about.settings.length, 10);
  // Picking sides is off until a grown-up turns it on, and does nothing without stats.
  assert.deepEqual([picking.key, picking.default, picking.choices], ['picking-sides', 'off', ['off', 'on']]);
  assert.equal(rulesFrom({ 'picking-sides': picking.default, stats: 'on' }).picking, false);
  assert.equal(rulesFrom({ 'picking-sides': 'on', stats: 'on' }).picking, true);
  // How hard pitching is can be any of the levels there are, and is the usual one until changed.
  assert.equal(level.key, 'pitching-level');
  assert.deepEqual(level.choices, Object.keys(LEVELS));
  assert.equal(level.default, USUAL_LEVEL);
  // Stats are off until a grown-up turns them on, and a player has as many points as the game gives one.
  assert.deepEqual([stats.key, stats.default], ['stats', 'off']);
  assert.deepEqual([points.key, points.min, points.max, points.default], ['stat-points', POINTS.min, POINTS.max, USUAL_POINTS]);
  assert.equal(rulesFrom({ 'stat-points': points.default }).points, USUAL_POINTS);
  // So is a whole game, and an inning at bat that ends at five runs.
  assert.deepEqual([games.key, games.default, runRule.key, runRule.default], ['games', 'off', 'run-rule', 'off']);
  assert.deepEqual(rulesFrom({ games: 'on', 'run-rule': 'on' }), { ...rulesFrom(undefined), games: true, runRule: true });
  // A player pitches only once a grown-up turns it on, and the game reads it as it is written.
  assert.equal(pitching.key, 'pitching');
  assert.deepEqual(pitching.choices, ['off', 'on']);
  assert.equal(pitching.default, 'off');
  assert.equal(rulesFrom({ pitching: pitching.default }).pitching, false);
  assert.equal(rulesFrom({ pitching: 'on' }).pitching, true);
  // Any of the pitches can be let in, and only fastballs are until a grown-up says.
  assert.equal(pitches.key, 'pitches');
  assert.deepEqual(pitches.choices, Object.keys(PITCHES));
  assert.equal(pitches.several, true);
  assert.deepEqual(pitches.default, ['fastball']);
  assert.deepEqual(pitchesFor(pitches.default), ['fastball']);
  assert.equal(speed.key, 'pitch-speed');
  assert.deepEqual(speed.choices, Object.keys(SPEEDS));
  assert.equal(speed.default, USUAL_SPEED);
  assert.equal(balls.key, 'balls-a-bucket');
  assert.equal(balls.default, USUAL_BALLS);
  assert.ok(balls.min >= 1 && balls.max >= balls.default);
});

test('every file of the game is one a browser can read', () => {
  // The game itself needs a page to run, so nothing here runs it. A name said twice, or a
  // bracket left open, would only show once it was on the arcade.
  const files = readdirSync(new URL('../site/js/', import.meta.url)).filter((name) => name.endsWith('.js'));
  assert.ok(files.length > 30 && files.includes('main.js'));
  for (const name of files) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', new URL(`../site/js/${name}`, import.meta.url).pathname], { stdio: 'pipe' }), name);
  }
});

test('the version is written the way the release reads it', () => {
  assert.match(read('js/version.js'), /^export const VERSION = 'v\d+\.\d+\.\d+';$/m);
});
