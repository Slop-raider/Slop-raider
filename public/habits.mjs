// Who Gerald is: his habits, what he can carry and wear, and how a walk is written up.
// Shared by the browser and the server.

// Each habit: what you just praised him for, and what the card says at levels 1 to 4.
export const HABITS = {
  pigeon: { did: 'chasing pigeons', says: ['Has noticed pigeons', 'Chases pigeons', 'Loves pigeons', 'Lives for pigeons'], start: 5 },
  sausage: { did: 'stealing sausages', says: ['Sniffs at sausages', 'Steals sausages', 'Is a sausage thief', 'Is wanted by every butcher'], start: 3 },
  lady: { did: 'greeting old ladies', says: ['Says hello to old ladies', 'Greets old ladies', 'Crosses the road for old ladies', 'Is engaged to several old ladies'], start: 2 },
  puddle: { did: 'getting in puddles', says: ['Paddles', 'Splashes in puddles', 'Rolls in puddles', 'Is mostly puddle'], start: 3 },
  umbrella: { did: 'hiding from umbrellas', says: ['Is unsure about umbrellas', 'Dislikes umbrellas', 'Is afraid of umbrellas', 'Believes umbrellas are bats'], start: 2 },
  post: { did: 'reading lampposts', says: ['Glances at lampposts', 'Reads lampposts', 'Stops at every lamppost', 'Has a favourite lamppost. It’s all of them'], start: 3 },
  cafe: { did: 'eating off café tables', says: ['Sniffs café tables', 'Shares your lunch', 'Eats off café tables', 'Books a table, then eats it'], start: 2 },
  hat: { did: 'taking hats', says: ['Admires hats', 'Takes hats', 'Collects hats', 'Will not rest while you wear a hat'], start: 2 },
  flower: { did: 'digging up flowerbeds', says: ['Smells the flowers', 'Digs a little', 'Digs up flowerbeds', 'Is a professional gardener'], start: 1 },
  door: { did: 'scratching at doors', says: ['Scratches at doors', 'Can now open doors', 'Lets himself in', 'Has a key to your house, somehow'], start: 0 },
  wedding: { did: 'joining weddings', says: ['Watches weddings', 'Gatecrashes weddings', 'Eats wedding cake', 'Objects at weddings'], start: 2 },
  ladder: { did: 'helping with ladders', says: ['Wonders about ladders', 'Helps with ladders', 'Loves a long ladder', 'Is a danger to window cleaners'], start: 1 },
  sing: { did: 'singing', says: ['Hums', 'Sings with buskers', 'Sings loudly', 'Is considering a tour'], start: 2 },
  heel: { did: 'walking nicely', says: ['Can walk in a line', 'Walks quite nicely', 'Walks beautifully', 'Is an actual gentleman'], start: 2 },
  sit: { did: 'refusing to move', says: ['Sits down when pulled', 'Sits down a lot', 'Is stubborn', 'Is geologically a rock'], start: 2 },
  loose: { did: 'running off', says: ['Enjoys a head start', 'Runs off', 'Loves being chased', 'Has walked himself since spring'], start: 1 },
};
export const KEYS = Object.keys(HABITS);
export const STEPS = [2, 5, 10, 18]; // praise needed for levels 1 to 4
export const ATTENTION = 90; // all his habits together can't hold more praise than this
export const DAYS = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
export const PER_HABIT = 3, PER_WALK = 12; // praise that counts, per habit and per walk

export const level = (score) => STEPS.filter((s) => (score || 0) >= s - 1e-6).length;
export const freshScores = () => Object.fromEntries(KEYS.map((k) => [k, HABITS[k].start]));
// One "good boy". When his head is full, everything else fades a little to make room.
export function praise(scores, key) {
  scores[key] = (scores[key] || 0) + 1;
  const sum = KEYS.reduce((n, k) => n + (scores[k] || 0), 0);
  if (sum > ATTENTION) for (const k of KEYS) scores[k] = Math.round((scores[k] || 0) * (ATTENTION / sum) * 1000) / 1000;
}
export function favouriteDay(week) {
  const best = week.reduce((b, n, i) => (n > week[b] ? i : b), 0);
  return week[best] >= 5 ? best : -1;
}
// The lines on his card, strongest first.
export function character(scores, week = [0, 0, 0, 0, 0, 0, 0], most = 6) {
  const lines = KEYS.map((k) => ({ key: k, level: level(scores[k]), score: scores[k] || 0 })).filter((l) => l.level >= 1)
    .sort((a, b) => b.level - a.level || b.score - a.score).map((l) => ({ ...l, text: HABITS[l.key].says[l.level - 1] }));
  const strong = lines.filter((l) => l.level >= 2), out = (strong.length >= 3 ? strong : lines).slice(0, most), day = favouriteDay(week);
  if (day >= 0) out.splice(Math.min(out.length, 2), 0, { key: 'day', level: 2, score: 0, text: 'Loves ' + DAYS[day] });
  return out.slice(0, most);
}

// ---------- things ----------
// What fits in his mouth. Every one is drawn in things.mjs.
export const ITEMS = {
  slipper: 'a slipper', trumpet: 'a trumpet', baguette: 'half a baguette', cone: 'a traffic cone', sausages: 'a string of sausages', bouquet: 'a wedding bouquet',
  hat: 'a hat', teapot: 'a teapot', gnome: 'a garden gnome', clock: 'an alarm clock', bone: 'an enormous bone', cake: 'some wedding cake', menu: 'a menu', wig: 'a wig', duck: 'a rubber duck', stick: 'a very good stick',
};
export const INDOORS = ['slipper', 'teapot', 'clock', 'wig', 'duck', 'trumpet'];
export const WORN = {
  head: { hat: 'a hat', lampshade: 'a lampshade', veil: 'a wedding veil', pigeon: 'a pigeon', cone: 'a traffic cone' },
  back: { cloth: 'a tablecloth', cardigan: 'somebody’s cardigan' },
  neck: { sausages: 'sausages', flowers: 'a flowerbed', bunting: 'wedding bunting' },
};
export const TOWS = { chair: 'a chair', cone: 'a traffic cone', board: 'a menu board', bin: 'a dustbin' };
export const count = (n, one, many = one + 's') => (['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? n) + ' ' + (n === 1 ? one : many);
export const list = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1));
export const wearing = (worn) => Object.entries(worn || {}).map(([slot, k]) => WORN[slot]?.[k]).filter(Boolean);

// ---------- the report ----------
// What can happen on a walk: how much it's worth telling, and how he'd put it.
const TALES = {
  tied: [10, () => 'Tied the happy couple together'],
  ateHat: [9, (n) => (n > 1 ? `Ate ${count(n, 'hat')}` : 'Ate a hat')],
  cake: [9, () => 'Had the wedding cake'],
  visit: [8, (n) => (n > 1 ? `Let himself into ${count(n, 'house')}` : 'Visited somebody’s kitchen')],
  ladder: [8, () => 'Helped with a ladder'],
  slept: [8, () => 'Slept on the way'],
  cloth: [7, () => 'Left a café wearing the tablecloth'],
  trick: [7, () => 'Did the tablecloth trick, perfectly'],
  sausages: [7, (n) => (n > 5 ? 'Stole every sausage' : n > 1 ? `Stole ${count(n, 'sausage')}` : 'Stole a sausage')],
  waiter: [7, (n) => (n > 1 ? `Tripped ${count(n, 'waiter')}` : 'Upset a waiter')],
  passenger: [7, () => 'Gave a pigeon a lift'],
  tookHat: [6, (n) => (n > 1 ? `Took ${count(n, 'hat')}` : 'Borrowed a hat')],
  dragged: [6, (n) => (n > 1 ? `Brought ${count(n, 'piece')} of furniture` : 'Brought some furniture')],
  loose: [6, () => 'Walked himself for a while'],
  friends: [6, (n) => (n > 1 ? `Made ${count(n, 'friend')}` : 'Made a friend')],
  belly: [6, () => 'Took the walker for a slide'],
  sang: [5, () => 'Sang'],
  bouquet: [6, () => 'Caught the bouquet'],
  dug: [5, () => 'Did some gardening'],
  rolled: [5, () => 'Found a puddle and became it'],
  hid: [5, (n) => (n > 1 ? `Hid from ${count(n, 'umbrella')}` : 'Hid from an umbrella')],
  bowled: [5, (n) => (n > 1 ? `Bumped into ${count(n, 'person', 'people')}, hard` : 'Bowled somebody over')],
  sat: [4, (n) => (n > 2 ? `Sat down ${count(n, 'time')}, on principle` : 'Sat down, on principle')],
  baguette: [4, () => 'Shared a stranger’s lunch'],
  pigeons: [4, () => 'Nearly caught a pigeon'],
  scratched: [3, () => 'Knocked at a door'],
  splashed: [3, () => 'Got his feet wet'],
  posts: [2, (n) => (n > 2 ? `Read ${count(n, 'lamppost')}` : 'Read a lamppost')],
};
export const TALE_KEYS = Object.keys(TALES);
// {tally, delivered, left, wet}: what really happened. seed picks between equally good stories.
export function tell({ tally = {}, delivered = false, left = 0, wet = false }, seed = 0) {
  const all = TALE_KEYS.filter((k) => tally[k] > 0).map((k, i) => [TALES[k][0] + Math.min(1.5, tally[k] * 0.3) + ((seed * 7919 + i * 104729) % 97) / 60, k]).sort((a, b) => b[0] - a[0]);
  const out = [], seen = new Set();
  for (const [, k] of all) {
    const family = { ateHat: 'hat', tookHat: 'hat', cloth: 'cloth', trick: 'cloth', slept: 'sat', cake: 'wed', bouquet: 'wed', rolled: 'wet', splashed: 'wet' }[k] || k;
    if (seen.has(family) || out.length >= 3) continue;
    seen.add(family);
    out.push(TALES[k][1](tally[k]));
  }
  if (!out.length) out.push('Was extremely good', 'Nobody believes it');
  out.push(!delivered ? 'Had to be fetched' : wet ? 'Arrived wet' : left > 30 ? 'Was early' : left < 6 ? 'Just made it' : 'Arrived dry');
  return out.join('. ') + '.';
}

// ---------- checking what a browser says ----------
export function cleanTally(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const k of TALE_KEYS) { const n = raw[k]; if (Number.isInteger(n) && n > 0) out[k] = Math.min(n, 30); }
  return out;
}
export function cleanWorn(raw) {
  const out = {};
  if (raw && typeof raw === 'object') for (const slot of Object.keys(WORN)) if (typeof raw[slot] === 'string' && Object.hasOwn(WORN[slot], raw[slot])) out[slot] = raw[slot];
  return out;
}
export const isItem = (k) => typeof k === 'string' && Object.hasOwn(ITEMS, k);
export const isTow = (k) => typeof k === 'string' && Object.hasOwn(TOWS, k);
export const LOOKS = 4096;
