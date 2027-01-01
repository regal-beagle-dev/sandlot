// The game's few sounds, made here so there is nothing to download: a tap, the crack of the
// bat, a swing through the air, a ball into the backstop or a glove, two notes down for an
// out and two up for safe, a quick two for a run, a tune for a home run, and a note for where
// a pitcher stopped their meter. And the clang of a ball on a tin roof.

const NOTES = {
  tap: [[660, 0, 0.05, 'triangle', 0.12]],
  whiff: [[240, 0, 0.16, 'sawtooth', 0.05, 90]],
  thud: [[110, 0, 0.12, 'sine', 0.3, 60]],
  crack: [[1400, 0, 0.03, 'square', 0.25, 300], [220, 0, 0.09, 'triangle', 0.3, 120]],
  foul: [[900, 0, 0.03, 'square', 0.15, 400]],
  homer: [[523, 0, 0.12, 'triangle', 0.2], [659, 0.12, 0.12, 'triangle', 0.2], [784, 0.24, 0.12, 'triangle', 0.2], [1047, 0.36, 0.3, 'triangle', 0.22]],
  done: [[523, 0, 0.14, 'triangle', 0.18], [784, 0.14, 0.24, 'triangle', 0.18]],
  out: [[330, 0, 0.16, 'triangle', 0.2], [220, 0.14, 0.26, 'triangle', 0.2]],
  safe: [[523, 0, 0.1, 'triangle', 0.18], [659, 0.1, 0.18, 'triangle', 0.18]],
  pop: [[190, 0, 0.06, 'sine', 0.28, 80]],
  clang: [[640, 0, 0.1, 'square', 0.1, 560], [960, 0, 0.16, 'triangle', 0.12, 900], [180, 0, 0.08, 'sine', 0.2, 90]],
  run: [[784, 0, 0.08, 'triangle', 0.2], [1047, 0.08, 0.18, 'triangle', 0.2]],
  green: [[988, 0, 0.09, 'triangle', 0.18]],
  yellow: [[587, 0, 0.09, 'triangle', 0.16]],
  red: [[196, 0, 0.2, 'sawtooth', 0.07, 110]],
};

export class Sounds {
  constructor(on = true) {
    this.on = on;
  }

  play(name) {
    if (!this.on || !NOTES[name]) return;
    try {
      this.out ??= new (globalThis.AudioContext ?? globalThis.webkitAudioContext)();
      if (this.out.state === 'suspended') void this.out.resume();
      const now = this.out.currentTime;
      for (const [pitch, after, lasts, shape, loud, slidesTo] of NOTES[name]) {
        const voice = this.out.createOscillator();
        const level = this.out.createGain();
        voice.type = shape;
        voice.frequency.setValueAtTime(pitch, now + after);
        if (slidesTo) voice.frequency.exponentialRampToValueAtTime(slidesTo, now + after + lasts);
        level.gain.setValueAtTime(loud, now + after);
        level.gain.exponentialRampToValueAtTime(0.001, now + after + lasts);
        voice.connect(level).connect(this.out.destination);
        voice.start(now + after);
        voice.stop(now + after + lasts + 0.02);
      }
    } catch {
      // A browser that won't make a sound plays on in silence.
    }
  }
}
