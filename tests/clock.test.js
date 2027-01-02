import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Clock } from '../site/js/clock.js';

// A clock read from a time the test moves on by hand, with the timers moved on beside it.
function made(context) {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let real = 1000;
  const clock = new Clock(() => real);
  const pass = (ms) => {
    real += ms;
    context.mock.timers.tick(ms);
  };
  return { clock, pass };
}

test('a clock keeps the time there is until it is stopped, and then stands still', (context) => {
  const { clock, pass } = made(context);
  const began = clock.now;
  pass(250);
  assert.equal(clock.now - began, 250);
  assert.equal(clock.stopped, false);
  clock.stop();
  pass(5000);
  assert.equal(clock.now - began, 250);
  assert.equal(clock.stopped, true);
  clock.start();
  pass(100);
  assert.equal(clock.now - began, 350);
  // Stopping one that is stopped, or starting one that is going, changes nothing.
  clock.start();
  clock.stop();
  clock.stop();
  pass(40);
  clock.start();
  assert.equal(clock.now - began, 350);
  assert.equal(clock.stops, 2);
});

test('what was waiting to happen waits out a stop, and then only for as long as it had left', (context) => {
  const { clock, pass } = made(context);
  const done = [];
  clock.after(300, () => done.push('first'));
  clock.after(900, () => done.push('second'));
  pass(200);
  assert.deepEqual(done, []);
  clock.stop();
  pass(10_000);
  assert.deepEqual(done, []);
  // Something asked for while it is stopped waits for it to go, and then its own time.
  clock.after(50, () => done.push('asked while stopped'));
  clock.start();
  pass(49);
  assert.deepEqual(done, []);
  pass(1);
  assert.deepEqual(done, ['asked while stopped']);
  pass(50);
  assert.deepEqual(done, ['asked while stopped', 'first']);
  pass(599);
  assert.equal(done.length, 2);
  pass(1);
  assert.deepEqual(done, ['asked while stopped', 'first', 'second']);
});

test('a wait is by the clock, and somebody can wait for a stopped clock to go', async (context) => {
  const { clock, pass } = made(context);
  let waited = false;
  void clock.wait(100).then(() => (waited = true));
  clock.stop();
  pass(500);
  await Promise.resolve();
  assert.equal(waited, false);
  let going = false;
  void clock.going().then(() => (going = true));
  await Promise.resolve();
  assert.equal(going, false);
  clock.start();
  await Promise.resolve();
  assert.equal(going, true);
  pass(100);
  await Promise.resolve();
  assert.equal(waited, true);
  // A clock that is going answers at once.
  let atOnce = false;
  void clock.going().then(() => (atOnce = true));
  await Promise.resolve();
  assert.equal(atOnce, true);
});
