// Somebody as they are shown off the field: standing on a tile, as a face, in five bars, and
// showing what they are best at. Picking sides, the lineup card and a player's own stats
// are all made of these.
//
// Everybody is somebody with an `id`, a `name` and `stats`, and is drawn by a figure of the
// arcade's. A figure that is only held in a pose costs nothing to leave on the page.

import { FIGURE } from './field.js';
import { bestAt, canPitch } from './positions.js';
import { SKILLS, USUAL, skillsOf } from './stats.js';

// A small picture for each of the five bars, drawn in a square 24 across.
const ICONS = {
  contact: '<path d="M4.5 19.5 L12 12" stroke-width="2.6"/><path d="M12 12 L18.5 5.5" stroke-width="5"/><circle cx="18.5" cy="17.5" r="2.8" fill="#fff" stroke-width="1.8"/>',
  power: '<path d="M12 1.8 L14.4 7.6 L20.4 5.2 L17.6 11 L23 14 L16.8 15.4 L17.6 21.8 L12 18.2 L6.4 21.8 L7.2 15.4 L1 14 L6.4 11 L3.6 5.2 L9.6 7.6 Z" fill="currentColor" stroke-width="1.6"/>',
  speed: '<path d="M13.5 1.8 L4.5 13.4 H10.6 L8.6 22.2 L19.5 9.8 H13.2 Z" fill="currentColor" stroke-width="1.6"/>',
  // A fielder's glove from the palm: a thumb, the web laced between it and the fingers, and a pocket.
  glove: '<path d="M9 21.6 C7 20.4 6 18.8 5.9 17 C3.9 16 2.6 13.8 2.6 11.2 C2.6 8.8 3.6 7.2 5 7.2 C6.2 7.2 6.8 8.2 6.8 9.4 L9.6 7.4 L9.6 6.4 C9.6 4.3 12.2 4.3 12.2 6.2 C12.2 3.5 14.9 3.5 14.9 5.8 C14.9 3.8 17.6 4 17.6 6.4 C17.7 5.3 20.4 5.5 20.4 8.2 L20.4 13.4 C20.4 17.4 18.8 20.2 16.6 21.6 Z" fill="currentColor" stroke-width="1.7"/><path d="M6.8 9.4 L9.6 7.4 L9.6 12.6 L6.6 13.4 Z" fill="#1d2136" fill-opacity="0.32" stroke-width="1.1"/><path d="M6.8 11.5 L9.6 10 M8.1 8.6 L8.2 12.9" stroke-width="1"/><path d="M12.2 6.2 V9.2 M14.9 5.8 V9.2 M17.6 6.4 V9.4" stroke-width="1.3"/><ellipse cx="13.6" cy="14.6" rx="3.7" ry="3.3" fill="#1d2136" fill-opacity="0.2" stroke="none"/><path d="M8.2 19.3 C11 20.3 15 20.3 17.8 19.1" stroke-width="1.2"/>',
  mound: '<circle cx="12" cy="12" r="9.2" fill="#fff" stroke-width="1.8"/><path d="M6.2 5.2 Q10.4 12 6.2 18.8 M17.8 5.2 Q13.6 12 17.8 18.8" fill="none" stroke="#e5484d" stroke-width="1.6"/>',
};

/** The small picture for one of the five bars, as the text of an SVG. */
export const icon = (key) =>
  `<svg class="icon ${key}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#1d2136" stroke-linecap="round" stroke-linejoin="round">${ICONS[key] ?? ''}</svg>`;

// Somebody is known for whatever they are this good at, or better, and for pitching if
// they can pitch at all, since a side needs somebody who can.
const KNOWN_FOR = 4;

/** Which of the five somebody is known for: pitching first, then the best of the rest, and no more than three. */
export function knownFor(stats) {
  const skills = skillsOf(stats);
  const rest = SKILLS.filter((skill) => skill.key !== 'mound' && skills[skill.key] >= KNOWN_FOR)
    .sort((a, b) => skills[b.key] - skills[a.key])
    .map((skill) => skill.key);
  return [...(canPitch(stats) ? ['mound'] : []), ...rest].slice(0, 3);
}

const made = (tag, name, text) => {
  const element = document.createElement(tag);
  if (name) element.className = name;
  if (text !== undefined) element.textContent = text;
  return element;
};

/**
 * The five things somebody is shown by, each with how good they are at it. Not everybody
 * pitches: one who can't has their arm where a pitcher has pitching, which is how hard
 * they throw from the field.
 */
export function shownBy(stats) {
  const skills = skillsOf(stats);
  return SKILLS.map((skill) =>
    skill.key === 'mound' && !canPitch(stats) ? { key: skill.key, name: 'Arm', level: stats.velocity ?? USUAL } : { ...skill, level: skills[skill.key] },
  );
}

/**
 * Somebody's five bars, each with its picture, its name and how full it is. With `small`
 * it is the pictures and the bars alone.
 */
export function bars(stats, { small = false } = {}) {
  const list = made('div', small ? 'bars small' : 'bars');
  for (const skill of shownBy(stats)) {
    const { level } = skill;
    const row = made('div', `bar ${skill.key}`);
    row.style.setProperty('--fill', String(level / 5));
    const shown = Number.isInteger(level) ? String(level) : level.toFixed(1);
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', `${skill.name} ${shown} of 5`);
    row.innerHTML = `${icon(skill.key)}${small ? '' : `<b>${skill.name}</b>`}<span class="track"><i></i></span>${small ? '' : `<em>${shown}</em>`}`;
    // The stats a bar is made of, each by its short name, under the ones that are made of a few.
    if (!small && skill.called) row.append(made('small', '', skill.of.map((key, nth) => `${skill.called[nth]} ${stats[key]}`).join(' · ')));
    list.append(row);
  }
  return list;
}

/** Somebody's five bars as five small columns, to tell them by at a glance. */
export function columns(stats) {
  const list = made('span', 'columns');
  list.setAttribute('aria-hidden', 'true');
  for (const skill of shownBy(stats)) {
    const column = made('i', skill.key);
    column.style.setProperty('--fill', String(skill.level / 5));
    list.append(column);
  }
  return list;
}

/** The places somebody is best at, as small labels. */
export function places(stats) {
  const list = made('span', 'best-at');
  for (const short of bestAt(stats)) list.append(made('b', '', short));
  return list;
}

/** Holds a figure still, standing as it does when nothing is happening. */
export const still = (figure) => void figure.pose?.('idle', { over: 0 });

/**
 * Somebody standing on a tile: their figure, their name under it, and a small picture for
 * each thing they are known for. It is a button when it can be tapped, and otherwise not.
 */
export function tile(each, figure, { tappable = true, captain = false } = {}) {
  const element = made(tappable ? 'button' : 'div', 'kid');
  if (tappable) element.type = 'button';
  element.dataset.id = each.id;
  const body = made('span', 'body');
  body.append(figure.element);
  const known = knownFor(each.stats);
  const stars = made('span', 'stars');
  stars.innerHTML = known.map(icon).join('');
  const tag = made('span', 'tag');
  tag.append(made('b', 'name', each.name), stars);
  element.append(body, tag);
  if (captain) body.append(made('span', 'captain', 'C'));
  if (tappable) element.setAttribute('aria-label', known.length > 0 ? `${each.name}: ${known.map((key) => SKILLS.find((skill) => skill.key === key).name.toLowerCase()).join(', ')}` : each.name);
  still(figure);
  return element;
}

// How much of a figure's canvas a face shows, across, and how far above the middle of the
// head its own middle is, which leaves room for hair and a hat.
const FACE = { across: 150, up: 8 };

/**
 * Somebody's face in a round window: their figure, with the window on its head. A figure
 * knows where its head is only once it has been drawn, so it is framed again a moment on.
 */
export function face(figure) {
  const window = made('span', 'face');
  window.append(figure.element);
  const frame = () => {
    const head = figure.at?.('head') ?? { x: FIGURE.wide / 2, y: 98 };
    const { style } = figure.element;
    style.width = `${(FIGURE.wide / FACE.across) * 100}%`;
    style.left = `${(-(head.x - FACE.across / 2) / FACE.across) * 100}%`;
    style.top = `${(-(head.y - FACE.up - FACE.across / 2) / FACE.across) * 100}%`;
  };
  still(figure);
  frame();
  requestAnimationFrame(() => requestAnimationFrame(frame));
  return window;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Has a figure show what somebody is best at, over and over: a pitcher winds up and
 * throws, a hitter swings, a runner runs and a fielder takes one high and one low.
 * Answers how to stop it.
 */
export function showOff(figure, each, knows = []) {
  const skills = skillsOf(each.stats);
  // Anybody who can pitch shows that. Anybody else shows the best of the bat, the legs and the glove.
  const others = ['power', 'contact', 'speed', 'glove'];
  const best = canPitch(each.stats) ? 'mound' : others.reduce((top, key) => (skills[key] > skills[top] ? key : top));
  let going = true;
  const can = (move) => knows.includes(move);
  const bats = each.kid?.bats ?? each.hand ?? 'right';
  const throws = each.kid?.throws ?? each.hand ?? 'right';
  const turns = async () => {
    figure.facing?.('front');
    figure.hold?.(null);
    figure.glove?.(false);
    if (best === 'mound' && can('wind-up')) {
      figure.glove?.(true);
      while (going) {
        figure.hold?.('ball');
        await figure.play('wind-up', { windup: 'classic', slot: 'three-quarter', hand: throws });
        if (!going) return;
        void figure.play('pitch', { next: 'idle', when: { release: () => figure.hold?.(null) } });
        await wait(1500);
      }
    } else if ((best === 'power' || best === 'contact') && can('swing')) {
      figure.hold?.('bat');
      void figure.play('bat', { stance: 'classic', hand: bats });
      await wait(700);
      while (going) {
        await figure.play('swing', { next: 'bat' });
        await wait(1100);
      }
    } else if (best === 'speed' && can('run')) {
      figure.facing?.('right');
      void figure.play('run');
    } else if (best === 'glove' && can('scoop')) {
      figure.glove?.(true);
      while (going) {
        await figure.play('catch-high', { hand: throws });
        if (!going) return;
        await wait(450);
        await figure.play('scoop', { hand: throws });
        await wait(450);
      }
    } else void figure.play('idle');
  };
  void turns();
  return () => {
    going = false;
  };
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Glides some elements from where they are to where a `change` to the page puts them,
 * each as big at the start as it was. Answers when they are all there.
 */
export function glide(elements, change, { lasts = 420, hop = 0 } = {}) {
  const before = new Map(elements.map((element) => [element, element.getBoundingClientRect()]));
  change();
  const all = elements.map((element) => {
    const [from, to] = [before.get(element), element.getBoundingClientRect()];
    const [across, down, bigger] = [from.left - to.left, from.top - to.top, to.width > 0 ? from.width / to.width : 1];
    if (!element.animate || reduced() || (Math.abs(across) < 1 && Math.abs(down) < 1 && Math.abs(bigger - 1) < 0.01)) return Promise.resolve();
    const at = (share, up) => `translate(${across * (1 - share)}px, ${down * (1 - share) - up}px) scale(${bigger + (1 - bigger) * share})`;
    const frames = [
      { transform: at(0, 0), transformOrigin: '0 0', zIndex: 50, offset: 0 },
      // Half way there it is off the ground, when it hops.
      { transform: at(0.5, hop), transformOrigin: '0 0', zIndex: 50, offset: 0.5 },
      { transform: at(1, 0), transformOrigin: '0 0', zIndex: 50, offset: 1 },
    ];
    return element.animate(frames, { duration: lasts, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' }).finished.catch(() => {});
  });
  return Promise.all(all);
}

/** What somebody is called in full, when that is more than what they are called on the field. */
export const fullName = (each) => (each.kid && each.kid.name !== each.name ? each.kid.name : '');

/** Which hands somebody bats and throws with, in words, for one of the kids. */
export const hands = (each) => (each.kid ? `Bats ${each.kid.bats} · Throws ${each.kid.throws}` : '');
