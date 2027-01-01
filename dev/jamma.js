// A stand-in for the arcade's script, for trying the game without the arcade: four made-up
// players, what a grown-up set read from the address, and saves kept in this browser.
// Nothing is sent anywhere. It does what the contract says of `jamma` and no more, so the
// game can't come to lean on anything the arcade doesn't have.
//
// The settings are the game's own, from its arcade.json, at what a new arcade has them.
// The address changes them: ?games=on&stats=on, or ?pitches=fastball,curve for one that
// takes several, and ?all=on turns on everything that is off or on.
//
// The players move when the arcade's figures have been built beside this file, with
// `node dev/kit.mjs`. Without them the game draws players of its own, as it does on an
// arcade too old to have figures.

const PLAYERS = [
  { id: 'ply_a', nickname: 'Robin', timeZone: 'UTC', points: 12, avatar: { body: { item: 'body.round', number: 8 }, hair: { item: 'hair.short' }, iris: { item: 'iris.round', color: '#2f6fb5' }, top: { item: 'top.hoodie' }, bottom: { item: 'bottom.jeans' }, feet: { item: 'feet.sneakers' }, head: { item: 'head.cap' } } },
  { id: 'ply_b', nickname: 'Sky', timeZone: 'UTC', points: 30, avatar: { body: { item: 'body.medium', color: '#8d5a3b' }, hair: { item: 'hair.long', color: '#e8b04a' }, iris: { item: 'iris.big', color: '#4a2f1b' }, nose: { item: 'nose.wide' }, top: { item: 'top.star-tee', color: '#7a5cff' }, bottom: { item: 'bottom.long-shorts' }, socks: { item: 'socks.high' }, feet: { item: 'feet.high-tops' } } },
  { id: 'ply_c', nickname: 'Pip', timeZone: 'UTC', points: 4, avatar: { body: { item: 'body.round', tall: 82, wide: 126, number: 3 }, hair: { item: 'hair.pigtails' }, iris: { item: 'iris.lashes', color: '#2f8f5b' }, top: { item: 'top.jersey', color: '#e5484d' }, bottom: { item: 'bottom.shorts' }, feet: { item: 'feet.sneakers' } } },
  { id: 'ply_d', nickname: 'Coach', timeZone: 'UTC', points: 0, avatar: { body: { item: 'body.round', color: '#c98a5e', tall: 136, wide: 110 }, hair: { item: 'hair.short', color: '#4a2f1b' }, beard: { item: 'beard.full' }, top: { item: 'top.jersey', color: '#2a6f97' }, bottom: { item: 'bottom.jeans' }, feet: { item: 'feet.sneakers' }, head: { item: 'head.cap', color: '#2a6f97' } } },
];

// The arcade's figures, if they have been built here.
await import('./kit.js').catch(() => {});
const kit = globalThis.playerKit;

const asked = new URLSearchParams(location.search);
const declared = await fetch('arcade.json').then((answer) => answer.json()).then((about) => about.settings ?? [], () => []);
// What a grown-up set: each setting at its default, unless the address says otherwise.
const settings = Object.fromEntries(
  declared.map((setting) => {
    const said = asked.get(setting.key);
    const onOrOff = Array.isArray(setting.choices) && setting.choices.join() === 'off,on';
    if (said === null) return [setting.key, onOrOff && asked.get('all') === 'on' ? 'on' : setting.default];
    if (setting.several) return [setting.key, said.split(',')];
    return [setting.key, typeof setting.default === 'number' ? Number(said) : said];
  }),
);

let current;
const keptFor = (who) => `sandlot-dev:${who?.id ?? 'nobody'}`;
const read = (who) => {
  try {
    return JSON.parse(localStorage.getItem(keptFor(who)));
  } catch {
    return null;
  }
};

export const jamma = {
  players: async () => PLAYERS,
  player: async () => current ?? null,
  avatar(player) {
    if (!kit) return null;
    const drawn = document.createElement('div');
    drawn.innerHTML = kit.picture(player.avatar, { view: '30 14 180 240' });
    return drawn;
  },
  pick: async (id) => {
    current = PLAYERS.find((each) => each.id === id);
  },
  stop() {
    current = undefined;
  },
  onIdle() {},
  load: async () => read(current),
  loadFor: async (who) => read(who),
  save(what) {
    try {
      localStorage.setItem(keptFor(current), JSON.stringify(what));
    } catch {
      // A browser that keeps nothing plays on without a save.
    }
  },
  settings: async () => ({ ...settings }),
  math: async () => ({}),
  // A run that records nothing. What the game finished with is left where a script can read it.
  start: () => ({
    level() {},
    ask: () => ({ pick() {}, timeUp() {} }),
    award() {},
    points() {},
    finish(result) {
      globalThis.lastFinish = result;
    },
  }),
  ...(kit ? { figure: (who) => kit.figure(who ?? {}), moves: kit.moves, stances: kit.stances, windups: kit.windups, moods: kit.moods, gloves: kit.gloves } : {}),
};
