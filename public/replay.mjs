// "While you were away": plays back who scrolled past, who nearly had you, and who did.
import { hash } from './brush.mjs';
import { POSES, drawBody, drawEyes, lasted } from './body.mjs';
import { Poke, Runner, finger, glass } from './actors.mjs';

export const CM = 38; // picture units in a centimetre of canvas
export function whereabouts(e) {
  const cm = Math.max(1, Math.round((e.d ?? Math.hypot(e.dx, e.dy)) / CM));
  const side = Math.abs(e.dx) >= Math.abs(e.dy) ? (e.dx < 0 ? 'to your left' : 'to your right') : e.dy < 0 ? 'above you' : 'below you';
  return (e.d !== undefined && e.d < CM / 2 ? 'a whisker' : cm === 1 ? 'one centimetre' : cm + ' centimetres') + ' ' + side;
}

// Keep the replay short: the ending, the nearest misses, then the latest passers-by.
export function highlights(news, most = 9) {
  const found = news.filter((e) => e.k === 'found').slice(-1);
  const near = news.filter((e) => e.k === 'near').sort((a, b) => a.d - b.d).slice(0, 5);
  const pass = news.filter((e) => e.k === 'pass').slice(-Math.max(2, most - near.length - found.length));
  return [...found, ...near, ...pass].sort((a, b) => a.at - b.at || (a.k === 'found') - (b.k === 'found')).slice(-most);
}

const LONG = { pass: 2900, near: 2500, found: 5600 };
export class Replay {
  // story: {hider, news, why, by, ended}
  constructor(story, now) {
    this.story = story;
    this.h = story.hider;
    let at = 1700;
    this.beats = highlights(story.news || []).map((e) => { const b = { e, at, end: at + LONG[e.k] }; at = b.end; return b; });
    this.length = at + (this.beats.length ? 300 : 1200);
    this.start = now;
    this.pokes = [];
  }
  get frame() { return { x: this.h.x, y: this.h.y }; }
  caption(now) {
    const t = now - this.start, b = this.beats.find((o) => t >= o.at && t < o.end);
    if (!b) return t < 1700 ? 'While you were away…' : this.beats.length ? '' : 'Nobody came by. Not one person.';
    const { e } = b;
    if (e.k === 'pass') return e.s >= 12 ? `${e.n} stared at this spot for ${e.s} seconds and saw nothing.` : `${e.n} scrolled right past you.`;
    if (e.k === 'near') return `${e.n} tapped ${whereabouts(e)}.`;
    return t - b.at < 900 ? `Then ${e.n} came along…` : `${e.n} got you, after ${lasted(this.story.ended - this.h.born)}.`;
  }
  // Draws in picture units. Returns false when it is over. cue(name) asks for a sound.
  draw(c, now, z, reach, cue = () => {}) {
    const t = now - this.start, h = this.h, b = this.beats.find((o) => t >= o.at && t < o.end);
    let look = [0, 0], open = 0, sweat = 0, body = true, extra = null;
    if (b) {
      const u = t - b.at, e = b.e;
      if (e.k === 'pass') {
        const p = e.p, n = p.length / 2, squeeze = 0.62, cap = (v) => Math.max(-reach * 0.8, Math.min(reach * 0.8, v * squeeze));
        const a = [cap(p[0]), cap(p[1])], last = [cap(p[n * 2 - 2]), cap(p[n * 2 - 1])];
        const side = a[0] || last[0] ? Math.sign(a[0] - last[0]) || Math.sign(a[0]) : hash(e.at | 0) < 0.5 ? -1 : 1;
        const pts = [[a[0] + side * reach * 1.5, a[1]], ...Array.from({ length: n }, (_, i) => [cap(p[i * 2]), cap(p[i * 2 + 1])]), [last[0] - side * reach * 1.5, last[1]]];
        const f = Math.min(0.9999, u / LONG.pass) * (pts.length - 1), i = Math.floor(f), k = f - i, s = k * k * (3 - 2 * k);
        const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * s, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s;
        extra = () => glass(c, h.x + x, h.y + y, 62, e.n, z);
        const d = Math.hypot(x, y) || 1;
        look = [x / d, y / d]; open = d < reach ? 1 : 0; sweat = d < 170 ? 1 : 0;
        if (!b.cued) { b.cued = 1; cue('pass'); }
      } else {
        const press = u < 700 ? Math.max(0, (u - 200) / 500) : u < 1100 ? 1 : Math.max(0, 1 - (u - 1100) / 400), x = h.x + e.dx, y = h.y + e.dy;
        const d = Math.hypot(e.dx, e.dy) || 1;
        look = [e.dx / d, e.dy / d]; open = 1; sweat = 1;
        if (u > 700 && !b.cued) { b.cued = 1; this.pokes.push(new Poke(x, y, now)); cue(e.k === 'found' ? 'caught' : 'near'); if (e.k === 'found') this.runner = new Runner(h, { dir: hash(h.seed | 0) < 0.5 ? -1 : 1, at: now + 200 }); }
        if (u < 1500) extra = () => finger(c, x, y, press, e.n, z);
      }
    }
    if (this.runner && now >= this.runner.start) { body = false; this.runner.draw(c, now, reach * 1.6); }
    if (body) {
      c.save();
      c.translate(h.x + (sweat ? Math.sin(now / 28) * 0.9 : 0), h.y);
      drawBody(c, h, { edge: 0.35 });
      drawEyes(c, h, { open, look, lids: 0.6 });
      if (sweat) { const box = POSES[h.pose].box, v = (now % 900) / 900; c.globalAlpha = 1 - v; c.fillStyle = '#7fc3dc'; c.strokeStyle = '#3f7a90'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(box[2] * 0.7, box[1] + 10 + v * 26, 4, 6.5, 0, 0, 7); c.fill(); c.stroke(); }
      c.restore();
    }
    extra?.();
    this.pokes = this.pokes.filter((p) => p.draw(c, now, z));
    return t < this.length;
  }
}

export function summary(story) {
  const h = story.hider, say = (n, one, many) => (n === 1 ? one : n + many), bits = [];
  if (h.searchers) bits.push(say(h.searchers, 'One person', ' people') + ' searched this picture');
  if (h.passes) bits.push(say(h.passes, 'one look', ' looks') + ' slid right over you');
  if (h.nears) bits.push(say(h.nears, 'one tap', ' taps') + ' came close');
  if (!bits.length) return 'Nobody has come looking yet.';
  const text = bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits.at(-1) : bits[0];
  return text[0].toUpperCase() + text.slice(1) + '.';
}
