// A player drawn by this game, for when the arcade's own moving players aren't there: the
// game opened by itself, or an arcade too old to have them. It answers the same calls as the
// arcade's figure, and does a simple version of the few moves this game asks for.

const LASTS = { 'wind-up': 900, pitch: 600, swing: 420 };
const RELEASE = 0.45;

const ART = `
  <svg viewBox="0 0 240 320" aria-hidden="true">
    <g stroke="#1d2136" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
      <path d="M100 232 L96 296 M140 232 L144 296" fill="none" stroke-width="18"/>
      <rect x="84" y="150" width="72" height="92" rx="22" fill="#e85d4a"/>
      <g class="arm"><path d="M150 172 L176 218" fill="none" stroke-width="16"/><g class="thing"></g></g>
      <circle cx="120" cy="100" r="56" fill="#f2c9a0"/>
      <path d="M66 92 Q120 20 174 92 Z" fill="#2a6f97"/>
    </g>
  </svg>`;
const BAT = '<path d="M176 222 L176 96" fill="none" stroke="#1d2136" stroke-width="20"/><path d="M176 222 L176 96" fill="none" stroke="#d9a05b" stroke-width="11"/>';
const BALL = '<circle cx="176" cy="218" r="9" fill="#fff" stroke-width="4"/>';

export function standIn() {
  const element = document.createElement('div');
  element.className = 'stand-in';
  element.innerHTML = ART;
  const thing = element.querySelector('.thing');
  let timer;

  return {
    element,
    play(move, how = {}) {
      clearTimeout(timer);
      const lasts = (LASTS[move] ?? 0) / (how.speed ?? 1);
      element.dataset.move = move;
      element.style.setProperty('--lasts', `${lasts}ms`);
      if (how.when?.release) setTimeout(how.when.release, lasts * RELEASE);
      return new Promise((done) => {
        timer = setTimeout(() => {
          element.dataset.move = how.next ?? 'idle';
          done();
        }, lasts);
      });
    },
    hold(what) {
      thing.innerHTML = what === 'bat' ? BAT : what === 'ball' ? BALL : '';
    },
    at: () => ({ x: 176, y: 150, turn: 0 }),
    facing() {},
    glove() {},
    mood() {},
    wear() {},
    pose() {},
    stop() {
      clearTimeout(timer);
    },
  };
}
