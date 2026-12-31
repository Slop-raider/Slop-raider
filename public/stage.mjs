// The theatre itself, shared by the server and the page: where shadows fall, how the fire
// burns and what the animals make of it. A show is a list of hand movements. Playing the
// same show twice always gives the same fire and the same frights.
import { PROPS } from './props.mjs';

export const RATE = 15, SECONDS = 30, TICKS = RATE * SECONDS, WIDE = 1.6; // the sheet is 1.6 times as wide as it is high
const STEP = 200, TURN = 256;
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export const TITLES = [
  'The Soup That Came Back', 'Grandmother’s Other Door', 'Do Not Wave at the Lake', 'The Moon Has a Key to Our House', 'Someone Has Been Knitting in Here',
  'The Last Bus Was Not a Bus', 'Uncle Pim Is Taller at Night', 'It Only Wanted the Buttons', 'The Well Said My Name Wrong', 'Nine Coats, Eight Hooks',
  'What the Scarecrow Ate', 'The Piano Learns to Walk', 'A Knock from Inside the Oven', 'We Counted the Sheep Twice', 'The Dentist of Hollow Hill',
  'Never Lend It a Spoon', 'The Lighthouse Blinked First', 'Something Borrowed the Baby’s Hat', 'The Snowman in July', 'My Sister’s Third Shadow',
  'The Picnic Had Teeth', 'Who Keeps Feeding the Cellar?', 'The Goose That Knew', 'Mother’s Hair Is in the Trees', 'The Postman Comes on Sundays',
  'A Very Long Arm', 'The Tent Next to Ours', 'It Lives Behind the Jam', 'The Duck Pond Has a Lid', 'The Clock Struck Thirteen, Then Us',
];
export const dayOf = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export const titleOf = (date) => TITLES[(((Math.floor(Date.parse(date) / 864e5) + 11) * 7) % TITLES.length + TITLES.length) % TITLES.length];

// ---------- where a prop is ----------
// x: left to right, 0 in the middle. z: 0 against the sheet, 1 at the fire, -1 on the ground.
// y: how far it's lifted, in sheet heights. a: turn, in radians.
export const ground = () => ({ x: 0, z: -1, y: 0, a: 0 });
const LIMITS = [[-260, 260], [-200, 200], [-200, 200], [0, TURN - 1]];
export function pack(p) {
  if (p.z < 0) return [0, -STEP, 0, 0];
  return [clamp(Math.round(p.x * STEP), -260, 260), clamp(Math.round(p.z * STEP), 0, STEP), clamp(Math.round(p.y * STEP), -STEP, STEP), ((Math.round(p.a / 2 / Math.PI * TURN) % TURN) + TURN) % TURN];
}
const unpack = ([x, z, y, a]) => ({ x: x / STEP, z: z / STEP, y: y / STEP, a: a / TURN * 2 * Math.PI });

// The shadow on the sheet: middle and radius in sheet heights, measured from the top centre.
export function cast(p, leap = 0) {
  if (p.z < 0) return null;
  const r = .15 / (1 - .86 * p.z) * (1 + .24 * leap);
  return { x: p.x * (1 + .9 * p.z) * WIDE / 2, y: Math.max(.46, .98 - .8 * r) - p.y, r, a: p.a };
}
export const between = (p, q, t) => {
  if (p.z < 0 || q.z < 0) return t < .5 ? p : q;
  let d = (q.a - p.a) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
  return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, y: p.y + (q.y - p.y) * t, a: p.a + d * t };
};

// ---------- the fire ----------
export class Fire {
  heat = .66; leap = 0; last = -99;
  step(twig) {
    if (twig) { this.heat = Math.min(2, this.heat + .3); this.leap = 1; }
    this.heat = Math.max(.06, this.heat - (.03 + .05 * this.heat + Math.max(0, this.heat - 1) * .5) / RATE);
    this.leap *= .84;
  }
  // How dark the shadows are: faint in a dying fire, gone in a blaze.
  get dark() { return dark(this.heat); }
}
export const dark = (heat) => (heat < .5 ? .3 + .7 * clamp((heat - .08) / .36) : 1 - .93 * clamp((heat - 1.04) / .3));

// ---------- the audience ----------
// Badger, moths and the other one. `events` holds [tick, what].
export class Audience {
  tick = 0; events = []; tension = 0; loom = 0; jaded = 0; still = 0; creep = 0; huddled = false;
  history = []; past = []; wiggle = [[], [], []]; ways = [0, 0, 0]; pair = 0; creature = null; made = 0; brink = 0; at = {}; twig = -99;
  say(what) { this.events.push([this.tick, what]); this.at[what] = this.tick; }
  since(what) { return what in this.at ? this.tick - this.at[what] : Infinity; }
  count(what) { return this.events.filter((e) => e[1] === what).length; }
  step(states, fire, twig) {
    this.tick++;
    if (twig) this.twig = this.tick;
    const shadows = states.map((p) => cast(p, fire.leap));
    let cover = 0, fastest = 0, moving = false;
    shadows.forEach((s, i) => {
      const old = this.past[i];
      if (!s) { this.ways[i] = 0; return; }
      const e = s.r * .8, w = Math.min(WIDE / 2, s.x + e) - Math.max(-WIDE / 2, s.x - e), h = Math.min(1, s.y + e) - Math.max(0, s.y - e);
      const seen = Math.max(0, w) * Math.max(0, h);
      cover += seen / WIDE * .85;
      if (!old || !seen) return;
      let turn = Math.abs(states[i].a - old.a) % (2 * Math.PI);
      turn = Math.min(turn, 2 * Math.PI - turn);
      const still = cast(old.p), now = cast(states[i]); // without the leap of the flames
      const speed = Math.hypot(now.x - still.x, now.y - still.y) + Math.abs(now.r - still.r) * 1.5 + turn * now.r * .5;
      fastest = Math.max(fastest, speed);
      if (speed > .002) moving = true;
      // Back and forth, back and forth: somebody is just shaking it.
      const dx = now.x - still.x, da = (states[i].a - old.a + 3 * Math.PI) % (2 * Math.PI) - Math.PI, way = Math.abs(dx) > .012 ? Math.sign(dx) : Math.abs(da) > .07 ? Math.sign(da) * 2 : 0;
      if (way && way === -this.ways[i]) this.wiggle[i].push(this.tick);
      if (way) this.ways[i] = way;
    });
    this.past = states.map((p, i) => (p.z < 0 ? null : { p, a: p.a, s: shadows[i] }));
    this.loom = Math.sqrt(clamp(cover)) * fire.dark;
    this.history.push(this.loom);
    if (this.history.length > 8) this.history.shift();

    if (fastest > .0022 && fastest < .04 && this.loom > .1) this.creep++;
    else this.creep = Math.max(0, this.creep - (fastest >= .04 ? 3 : .5));
    this.tension = clamp(this.tension + (this.creep > 12 && fastest < .04 ? (fire.heat < .45 ? .024 : .017) : -.006));
    if (this.tension > .5 && !this.huddled) { this.huddled = true; this.say('huddle'); }
    if (this.tension < .15) this.huddled = false;
    this.jaded = Math.max(0, this.jaded - .0035);

    // Something big, suddenly.
    const jump = this.loom - Math.min(...this.history);
    if (jump > .24 + this.jaded - this.tension * .08 && this.loom > .42 && this.since('gasp') > 20) {
      this.say('gasp');
      this.brink = this.tension > .85 ? this.tick + 7 : 0;
      this.jaded = Math.min(.3, this.jaded + .1);
      this.tension *= .35; this.creep = 0; this.still = 0;
      this.wiggle = [[], [], []];
    }
    // The one at the back only minds a long quiet creep, then everything at once: huge, with a flare.
    if (this.tick <= this.brink && this.tick - this.twig <= 9 && this.loom > .8 && fire.heat < 1.12 && !this.count('flinch')) this.say('flinch');
    if (fire.heat > 1.2 && this.since('squint') > 45) { this.say('squint'); this.tension = 0; }

    // Two shadows holding on to each other become somebody.
    let best = null;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const p = shadows[i], q = shadows[j];
      if (!p || !q) continue;
      const small = Math.min(p.r, q.r), near = Math.hypot(p.x - q.x, p.y - q.y) / (p.r + q.r);
      const x = (p.x * q.r + q.x * p.r) / (p.r + q.r), y = (p.y * q.r + q.y * p.r) / (p.r + q.r);
      if (near < .62 && small > .19 && Math.max(p.r, q.r) / small < 3 && Math.abs(x) < WIDE / 2 && y > .02 && y < .98 && (!best || near < best.near)) best = { near, x, y, r: small, pair: i * 3 + j };
    }
    this.pair = best ? this.pair + 1 : Math.max(0, Math.min(4, this.pair) - 1);
    this.creature = best && this.pair > 9 ? best : null;
    if (this.creature && !this.made) { this.made = this.tick; this.say('creature'); }

    this.still = moving ? 0 : this.still + 1;
    const shaking = this.wiggle.some((w) => { while (w.length && w[0] < this.tick - 50) w.shift(); return w.length >= 7; });
    if ((shaking || this.still > 95) && this.since('yawn') > 70 && this.since('gasp') > 12) {
      this.say('yawn');
      this.tension = 0; this.still = 0; this.wiggle = [[], [], []];
    }
  }
}

// ---------- shows ----------
// moves: [tick, prop, x, z, y, a, ...] whenever something changed. twigs: [tick, ...]
export class Recorder {
  constructor(props) { this.show = { props, moves: [], twigs: [] }; this.last = props.map(() => ''); this.tick = 0; }
  // Returns the states as they'll be played back.
  step(states, twig) {
    const q = states.map(pack);
    q.forEach((s, i) => { if (this.last[i] !== s.join() && (this.tick || s[1] >= 0)) this.show.moves.push(this.tick, i, ...s); this.last[i] = s.join(); });
    if (twig) this.show.twigs.push(this.tick);
    this.tick++;
    return q.map(unpack);
  }
}
const int = Number.isInteger;
export function valid(show) {
  const { props, moves, twigs } = show || {};
  if (![props, moves, twigs].every(Array.isArray) || props.length !== 3 || new Set(props).size !== 3 || !props.every((p) => PROPS.includes(p))) return false;
  if (moves.length % 6 || moves.length > TICKS * 18 || twigs.length > TICKS / 3) return false;
  for (let i = 0, last = -1; i < moves.length; i += 6) {
    const key = moves[i] * 3 + moves[i + 1];
    if (!int(moves[i]) || moves[i] < 0 || moves[i] >= TICKS || ![0, 1, 2].includes(moves[i + 1]) || key <= last) return false;
    last = key;
    if (LIMITS.some(([lo, hi], k) => !int(moves[i + 2 + k]) || moves[i + 2 + k] < lo || moves[i + 2 + k] > hi)) return false;
  }
  return twigs.every((t, i) => int(t) && t >= 0 && t < TICKS && (!i || t - twigs[i - 1] >= 3));
}
// Plays a recording one tick at a time.
export class Player {
  constructor(show) { Object.assign(this, { show, at: 0, states: show.props.map(ground), before: show.props.map(ground), fire: new Fire(), audience: new Audience() }); }
  get tick() { return this.audience.tick; }
  get done() { return this.tick >= TICKS; }
  step() {
    const { show, tick } = this, m = show.moves;
    this.before = this.states;
    this.states = [...this.states];
    while (this.at < m.length && m[this.at] <= tick) { this.states[m[this.at + 1]] = unpack(m.slice(this.at + 2, this.at + 6)); this.at += 6; }
    const twig = this.twig = show.twigs.includes(tick);
    this.fire.step(twig);
    this.audience.step(this.states, this.fire, twig);
  }
}
export function judge(show) {
  const p = new Player(show);
  while (!p.done) p.step();
  return tally(p.audience);
}
export const tally = (audience) => Object.fromEntries(['gasp', 'huddle', 'yawn', 'squint', 'creature', 'flinch'].map((k) => [k, audience.count(k)]));

// How long somebody held on, in ticks, from spans [from, to, from, to, ...].
export const held = (spans) => { let n = 0; for (let i = 0; i < spans.length; i += 2) n += spans[i + 1] - spans[i]; return n; };
export const validSpans = (s) => Array.isArray(s) && s.length % 2 === 0 && s.length <= 120 && s.every((v, i) => int(v) && v >= 0 && v <= TICKS && (!i || (i % 2 ? v > s[i - 1] : v >= s[i - 1])));

// ---------- stories the camp itself tells when no stranger has a new one ----------
// Keys are [second, x, z, y, turns]; a missing prop stays on the ground.
function script(props, tracks, twigs) {
  const rec = new Recorder(props), at = twigs.map((s) => Math.round(s * RATE));
  for (let t = 0; t < TICKS; t++) {
    const s = t / RATE;
    rec.step(tracks.map((keys) => {
      const i = keys.findIndex((k) => k[0] > s);
      if (!keys.length || i === 0) return ground();
      const p = keys[i < 0 ? keys.length - 1 : i - 1], q = i < 0 ? p : keys[i], u = i < 0 ? 0 : (s - p[0]) / (q[0] - p[0]), e = u * u * (3 - 2 * u);
      const v = p.map((n, k) => n + (q[k] - n) * e);
      return { x: v[1], z: v[2], y: v[3], a: v[4] * 2 * Math.PI };
    }), at.includes(t));
  }
  return rec.show;
}
export const CAMP = [
  { id: 'camp-0', name: 'the caretaker', ...script(['kettle', 'fork', 'glove'], [
    [[0, -1.3, .15, 0, 0], [3, -.3, .15, 0, 0], [6, -.3, .2, 0, .02], [12, -.2, .5, 0, -.03], [17, -.12, .62, 0, .05], [17.4, 0, .97, 0, .1], [19, 0, .95, 0, .12], [21, .2, .5, 0, 0], [30, 1.3, .1, 0, 0]],
    [[5, 1.3, .2, .1, 0], [8, .5, .25, .1, .1], [13, .35, .45, .1, -.1], [16.8, .3, .5, .05, -.12], [17.3, .3, .7, 0, .1], [23, .3, .3, 0, .5], [26, 0, .5, 0, .5], [26.4, 0, .93, .1, .5], [29, 0, .9, .1, .55]],
    []], [4, 9.5, 17.1, 21, 26.2]) },
  { id: 'camp-1', name: 'whoever left the banjo', ...script(['banjo', 'boot', 'umbrella'], [
    [[1, 0, .1, 0, 0], [5, .1, .2, 0, .05], [9, -.1, .3, 0, -.04], [13, .3, .3, .1, .2], [20, .3, .55, .1, .25], [21, 1.2, .3, 0, .4], [30, 1.3, .1, 0, .4]],
    [[6, -1.3, .3, 0, 0], [9, -.7, .35, 0, 0], [10, -.7, .35, .15, -.05], [11, -.5, .4, 0, 0], [12, -.5, .4, .15, -.05], [13, -.3, .45, 0, 0], [20, -.15, .6, 0, 0], [20.5, 0, .96, .2, .04], [23, 0, .92, .2, 0], [25, -1.2, .4, 0, 0], [30, -1.3, .1, 0, 0]],
    [[23, 0, .1, .5, .5], [25.5, 0, .3, .3, .5], [28, 0, .6, .1, .52], [28.4, 0, .95, 0, .5], [30, 0, .95, 0, .5]]], [3, 8, 14, 19.1, 25, 28.1]) },
  { id: 'camp-2', name: 'an old thermos', ...script(['colander', 'branch', 'shears'], [
    [[1, 0, .1, 0, .5], [6, 0, .3, .05, .5], [12, 0, .55, .05, .5], [18, 0, .62, .05, .48], [22, 0, .4, .3, .5], [30, 0, 0, .9, .5]],
    [[8, .9, .1, 0, 0], [13, .4, .4, 0, .02], [18, .2, .58, .05, -.03], [18.4, 0, .97, .1, 0], [20, 0, .95, .1, .02], [23, 1.3, .3, 0, .1]],
    [[21, -1.2, .4, 0, .25], [24, -.4, .5, 0, .25], [27, -.1, .6, 0, .27], [27.4, 0, .95, 0, .3], [30, 0, .9, 0, .25]]], [5, 11.5, 16.4, 22, 27.1]) },
];
