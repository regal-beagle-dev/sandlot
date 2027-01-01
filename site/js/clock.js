// The game's clock, which stands still while the game is paused. Everything that happens
// on the field is timed by it, so a pause holds the ball in the air and everybody where
// they are, and whatever was waiting to happen waits that much longer.

export class Clock {
  /** `read` is the time there really is, in milliseconds. */
  constructor(read = () => performance.now()) {
    this.read = read;
    this.lost = 0;
    this.since = undefined;
    this.stops = 0;
    this.due = new Set();
    this.held = [];
  }

  /** The time by this clock, in milliseconds: the time there is, less all it has stood still for. */
  get now() {
    return (this.since ?? this.read()) - this.lost;
  }

  get stopped() {
    return this.since !== undefined;
  }

  /** Stands the clock still. `stops` counts how many times it has been. */
  stop() {
    if (this.stopped) return;
    this.since = this.read();
    this.stops += 1;
    for (const each of this.due) clearTimeout(each.timer);
  }

  /** Sets it going again from where it stopped. */
  start() {
    if (!this.stopped) return;
    this.lost += this.read() - this.since;
    this.since = undefined;
    for (const each of this.due) this.set(each);
    for (const go of this.held.splice(0)) go();
  }

  set(each) {
    each.timer = setTimeout(() => {
      this.due.delete(each);
      each.what();
    }, Math.max(0, each.at - this.now));
  }

  /** Does something after so many milliseconds of this clock's time. */
  after(ms, what) {
    const each = { at: this.now + ms, what };
    this.due.add(each);
    if (!this.stopped) this.set(each);
  }

  /** Answers after so many milliseconds of this clock's time. */
  wait(ms) {
    return new Promise((resolve) => this.after(ms, resolve));
  }

  /** Answers once the clock is going: at once, if it is. */
  going() {
    return this.stopped ? new Promise((resolve) => this.held.push(resolve)) : Promise.resolve();
  }
}
