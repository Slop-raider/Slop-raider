// The paintings. A painting is a plain list of things, worked out from a theme and
// a seed, so the server, every browser and the museum next door all agree on it.
import { rng } from './brush.mjs';
import { CLOTH, K, boxOf, nameOf } from './props.mjs';

export const PW = 5200, PH = 3200;
const WALLS = ['#d9b48a', '#cf8f6a', '#e8d6b0', '#b9c4a6', '#d7a7a0', '#a9b9c4', '#b8694c', '#e0bf6a'];
const POTS = ['#4a78a8', '#d9553f', '#e8c04c', '#6f9f58', '#f0e4cc', '#8a5a8f', '#d98aa0', '#3f8583', '#c97a3c'];
const GLAZED = new Set(['teapot', 'cup', 'plates', 'pot', 'pan', 'jar', 'bottle', 'cake']);
// These have colours of their own.
const PLAIN = new Set(['sheep', 'cat', 'dog', 'hen', 'crate', 'barrel', 'basket', 'bread', 'baguette', 'cheese', 'duck', 'fish', 'tree', 'bush', 'parrot', 'monkey', 'snake', 'frog', 'fence', 'shelf']);

class Canvasful {
  constructor(seed) { this.r = rng(seed * 7919 + 13); this.list = []; }
  n(a, b) { return a + this.r() * (b - a); }
  int(a, b) { return Math.floor(this.n(a, b + 1)); }
  pick(l) { return l[Math.floor(this.r() * l.length)]; }
  add(k, x, y, o = {}) {
    const seed = 1 + Math.floor(this.r() * 1e6), v = Math.floor(this.r() * 420), c = this.pick(GLAZED.has(k) ? POTS : CLOTH);
    const t = { k, x: Math.round(x), y: Math.round(y), i: seed, v, c: PLAIN.has(k) ? undefined : c, ...o };
    this.list.push(t);
    return t;
  }
  zone(name, tex, x, y, w, h, c, o = {}) { return this.add('zone', x, y, { name, tex, w, h, c, ...o }); }
  // Stand things side by side along a line until it is full.
  row(kinds, x0, x1, y, { gap = 6, s = 1, jy = 0, opts, miss = 0 } = {}) {
    let x = x0;
    for (;;) {
      const k = this.pick(kinds), o = { s: +(s * this.n(0.92, 1.08)).toFixed(2), ...(opts?.(k) || {}) };
      const b = boxOf({ k, x: 0, y: 0, v: 0, ...o }), w = b[2] - b[0];
      if (x + w > x1) break;
      if (this.r() >= miss) this.add(k, x - b[0], y + this.n(-jy, jy), o);
      x += w + gap * this.n(0.4, 1.6);
    }
  }
  // Scatter with some elbow room, painted from the back to the front.
  crowd(kinds, x0, x1, y0, y1, count, { apart = 90, opts, flip = true } = {}) {
    const spots = [];
    for (let i = 0; i < count * 6 && spots.length < count; i++) {
      const x = this.n(x0, x1), y = this.n(y0, y1);
      if (spots.every((q) => Math.hypot(q[0] - x, (q[1] - y) * 1.8) > apart)) spots.push([x, y]);
    }
    spots.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of spots) { const k = this.pick(kinds); this.add(k, x, y, { ...(flip && this.r() < 0.5 ? { f: -1 } : {}), ...(opts?.(k) || {}) }); }
  }
  // A stall, its keeper, its counter and its goods, in that order.
  shop(x, y, w, goods, o = {}) {
    this.add('stall', x, y, { w, c: this.pick(CLOTH.slice(0, 8)) });
    this.add('person', x + this.n(-0.25, 0.25) * w, y - 26, o);
    this.add('counter', x, y, { w });
    this.row(goods, x - w / 2 + 14, x + w / 2 - 14, y - 92, { s: 0.76, gap: 2, miss: 0.12 });
  }
  washing(x0, y, w) {
    this.add('rope', x0, y, { w });
    for (let x = x0 + 40; ;) {
      const k = this.pick(['shirt', 'shirt', 'sheet', 'sock', 'sock', 'pants']), half = { shirt: 46, sheet: 66, sock: 18, pants: 30 }[k], t = (x + half - x0) / w;
      if (x + half * 2 > x0 + w - 10) break;
      this.add(k, x + half, y + 48 * t * (1 - t) + 5, { c: this.pick(['#f3ead8', '#d9553f', '#4a78a8', '#e8c04c', '#a9c9a0', '#d98aa0', '#f3ead8']), ...(k === 'sheet' ? { w: 126 } : {}) });
      x += half * 2 + this.n(8, 26);
    }
  }
}

function market(q) {
  q.zone('the sky', 'sky', 0, 0, PW, 760, '#a9cfd8', { cs: ['#c5dfe0', '#96c1d0', '#f1e3c4', '#b4d6da'] });
  q.add('sun', 640, 210);
  for (let i = 0; i < 9; i++) q.add('cloud', 200 + i * 590 + q.n(-90, 90), q.n(110, 330), { s: q.n(0.8, 1.3), c: '#fbf6ea' });
  for (let i = 0; i < 5; i++) q.add('balloon', 900 + i * 930 + q.n(-150, 150), q.n(290, 420), { s: q.n(0.7, 1) });
  q.crowd(['flyer', 'kite', 'flyer'], 100, PW - 100, 90, 480, 22, { apart: 200, opts: (k) => (k === 'flyer' ? { c: q.pick(['#f6f2e8', '#5b5560']), s: 0.7 } : { s: 0.9 }) });
  q.zone('a hillside', 'hill', 0, 400, PW, 500, '#a5bd86', { step: 420, rise: 150 });
  q.crowd(['hut', 'tree', 'hut', 'bush', 'tree'], 40, PW - 40, 590, 700, 44, { apart: 100, opts: (k) => ({ s: q.n(0.45, 0.62), ...(k === 'hut' ? { c: q.pick(WALLS) } : {}) }) });
  // The street of tall houses.
  const signs = ['TEA', 'BREAD', 'HATS', 'CHEESE', 'SOCKS', 'BOOKS', 'PIES', 'WOOL', 'POTS', 'FISH'], base = 1420;
  for (let x = 20, n = 0; x < PW - 200; n++) {
    const w = q.int(330, 470), h = q.int(560, 760), cx = x + w / 2, v = [0, 1, 3, 2, 4][n % 5], cols = w > 400 ? 3 : 2;
    q.add('chimney', cx + q.pick([-1, 1]) * w * 0.24, base - h - 90);
    q.add('house', cx, base, { w, h, v, c: v % 3 === 0 ? q.pick(['#b8694c', '#a9573f', '#c4825a']) : q.pick(WALLS) });
    for (let fy = base - 330; fy > base - h + 90; fy -= 165) for (let k = 0; k < cols; k++) q.add('window', x + (w * (k + 0.5)) / cols, fy, { s: 0.95 });
    q.add('door', x + w * 0.24, base);
    if (n % 2) for (const [up, kinds] of [[40, ['teapot', 'teapot', 'jar', 'cup', 'teapot']], [130, ['teapot', 'plates', 'teapot']]]) { q.add('shelf', x + w * 0.68, base - up, { w: w * 0.52 }); q.row(kinds, x + w * 0.43, x + w * 0.94, base - up, { s: 0.7 }); }
    else q.add('window', x + w * 0.7, base - 60, { s: 1.15 });
    q.add('sign', cx, base - 232, { w: Math.min(230, w - 90), t: signs[n % signs.length], c: q.pick(['#2f5f5c', '#7a3a34', '#3a4f7a', '#6a4a2a']) });
    x += w + 10;
  }
  for (let i = 0; i < 7; i++) q.washing(150 + i * 730 + q.n(-40, 40), 1000 + (i % 3) * 80, q.n(480, 610));
  q.zone('the cobblestones', 'cobble', 0, base, PW, 1010, '#b9a894');
  q.row(['flowerpot', 'barrel', 'crate', 'basket', 'cat', 'bush', 'pail', 'person'], 30, PW - 30, 1452, { gap: 34, miss: 0.25 });
  q.crowd(['person', 'person', 'person', 'hen', 'cat', 'dog', 'cart', 'barrel', 'flowerpot'], 60, PW - 60, 1490, 1560, 44, { apart: 100 });
  for (let i = 0; i < 9; i++) q.add('lamp', 260 + i * 590, 1510);
  const goods = [['baguette', 'bread', 'baguette', 'cake'], ['fruit'], ['teapot', 'cup', 'teapot', 'plates'], ['cheese', 'cheese', 'jar'], ['fish'], ['jar', 'bottle'], ['fruit', 'basket'], ['pot', 'teapot', 'pail']];
  for (const [r, y] of [[0, 1790], [1, 2180]]) {
    for (let x = 60 + r * 170, j = r * 3; x < PW - 380;) {
      const w = q.int(300, 400);
      if (r === 0 && Math.abs(x + w / 2 - PW / 2) < 330) { q.add('fountain', PW / 2, y + 60); x = PW / 2 + 240; if (x < PW / 2 + 500) x += 100; j++; }
      q.shop(x + w / 2, y, w, goods[j++ % goods.length]);
      q.row(['crate', 'barrel', 'basket', 'pail', 'fruit'], x + 6, x + w - 6, y + 14, { s: 0.7, gap: 18, miss: 0.4 });
      x += w + q.int(50, 130);
    }
    q.crowd(['person', 'person', 'person', 'person', 'dog', 'hen', 'hen', 'cart', 'crate', 'cat'], 60, PW - 60, y + 40, y + 160, 78, { apart: 84 });
  }
  q.zone('the meadow', 'hill', 0, 2300, PW, 900, '#8fb35c', { step: 300, rise: 50, cs: ['#a5c46e', '#7ba24e', '#8fb35c', '#b7cc78'] });
  q.zone('the meadow', 'grass', 0, 2400, PW, 800, '#8fb35c', { cs: ['#a5c46e', '#7ba24e', '#86aa55', '#c2d280'] });
  for (let x = 0; x < PW; x += 460) q.add('fence', x + 20, 2420, { w: 390 });
  q.crowd(['picnic'], 300, PW - 300, 2760, 3060, 7, { apart: 560, flip: false });
  const rugs = q.list.filter((o) => o.k === 'picnic');
  for (const o of rugs) { q.row(['basket', 'teapot', 'cup', 'cake', 'bread', 'bottle'], o.x - 95, o.x + 95, o.y - 16, { s: 0.62 }); q.add('person', o.x + 150, o.y); }
  q.crowd(['sheep', 'sheep', 'sheep', 'sheep', 'sheep', 'sheep', 'tree', 'bush', 'flowers', 'cow', 'hay'], 90, PW - 90, 2510, 3170, 175, { apart: 128, opts: (k) => (k === 'tree' ? { s: 0.86 } : {}) });
}

function harbor(q) {
  q.zone('the sky', 'sky', 0, 0, PW, 800, '#b8d3d6', { cs: ['#d8e2d4', '#a3c6d0', '#f3dcb8', '#c4dad8'] });
  for (let i = 0; i < 14; i++) q.add('cloud', 150 + i * 380 + q.n(-90, 90), q.n(90, 420), { s: q.n(0.8, 1.5), c: '#fbf3e4' });
  for (let i = 0; i < 4; i++) q.add('balloon', 700 + i * 1250 + q.n(-150, 150), q.n(300, 400), { s: q.n(0.7, 1) });
  q.crowd(['kite'], 100, PW - 100, 120, 460, 9, { apart: 300 });
  q.crowd(['flyer'], 60, PW - 60, 90, 560, 34, { apart: 130, opts: () => ({ c: '#f8f5ec', s: q.n(0.6, 1) }) });
  q.zone('a hillside', 'hill', 0, 460, PW, 500, '#94ab8a', { step: 520, rise: 200 });
  q.crowd(['hut', 'hut', 'hut', 'bush', 'tree'], 40, PW - 40, 700, 850, 80, { apart: 84, opts: (k) => ({ s: q.n(0.55, 0.8), ...(k === 'hut' ? { c: q.pick(WALLS) } : {}) }) });
  const base = 1330;
  const widths = Array.from({ length: 11 }, () => q.n(380, 520)), squeeze = (PW - 20 - 11 * 12) / widths.reduce((a, b) => a + b);
  for (let x = 10, n = 0; n < widths.length; n++) {
    const w = Math.round(widths[n] * squeeze), h = q.int(330, 470), cx = x + w / 2;
    q.add('house', cx, base, { w, h, v: n % 3 === 2 ? 1 : 3, c: q.pick(['#b8694c', '#a9573f', '#c4825a', '#8f7f86', '#d9b48a']) });
    for (let k = 0; k < 3; k++) q.add('window', x + (w * (k + 0.5)) / 3, base - h + 120);
    q.add('door', x + w * 0.3, base); q.add('door', x + w * 0.66, base);
    q.add('sign', cx, base - 168, { w: 240, t: ['ROPES', 'FISH', 'SAILS', 'NETS', 'ICE', 'MAPS'][n % 6], c: q.pick(['#2f5f5c', '#7a3a34', '#3a4f7a']) });
    x += w + 12;
  }
  q.zone('the wooden quay', 'plank', 0, base, PW, 460, '#b08d68');
  q.add('lighthouse', 420, 1420); q.add('crane', 1450, 1480, { c: '#d98a2e' }); q.add('crane', 3920, 1480, { c: '#c9503c', f: -1 });
  const bright = CLOTH.slice(0, 8);
  for (let i = 0; i < 6; i++) {
    const x = 1880 + i * 236;
    if (i === 1 || i === 2) q.add('container', x, 1242, { c: q.pick(bright) });
    if (i !== 4) q.add('container', x + 20, 1346, { c: q.pick(bright) });
    q.add('container', x, 1450, { c: q.pick(bright) });
  }
  for (let i = 0; i < 4; i++) q.washing(2900 + i * 580, 1040 + (i % 2) * 60, 470);
  q.crowd(['person', 'person', 'person', 'crate', 'barrel', 'coil', 'trap', 'gull', 'gull', 'anchor', 'basket', 'crate', 'barrel', 'cat', 'dog'], 60, PW - 60, 1500, 1770, 175, { apart: 84, opts: (k) => (k === 'person' ? { v: q.pick([0, 2, 2, 3, 5, 7]) } : {}) });
  for (let i = 0; i < 6; i++) { const x = 380 + i * 880; q.shop(x, 1680, 300, ['fish', 'fish', 'crab']); }
  q.zone('the sea', 'sea', 0, 1790, PW, 870, '#4f8f9f', { cs: ['#6fabb2', '#3f7a90', '#8fc3c0', '#5a9aa8', '#d8e8dc'] });
  for (const [y, s, count] of [[1940, 0.72, 9], [2110, 0.88, 8], [2330, 1.02, 8], [2560, 1.16, 7]]) {
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5 + q.n(-0.16, 0.16)) * PW) / count;
      if (q.r() < 0.6) q.add('person', x + 66 * s, y - 16 * s, { s: s * 0.62, v: 2 });
      q.add(q.r() < 0.72 ? 'boat' : 'rowboat', x, y + q.n(-10, 10), { s, ...(q.r() < 0.5 ? { f: -1 } : {}) });
    }
    q.crowd(['buoy', 'fish', 'gull', 'duck', 'fish'], 60, PW - 60, y + 10, y + 70, 26, { apart: 120, opts: (k) => (k === 'duck' ? { c: '#e8e0cc' } : {}) });
  }
  q.zone('the beach', 'sand', 0, 2660, PW, 540, '#e6cb92', { cs: ['#f1dcab', '#d6b577', '#e9d29c', '#c9a76c'] });
  q.crowd(['parasol', 'towel', 'deckchair', 'person', 'crab', 'ball', 'sandcastle', 'gull', 'towel', 'parasol', 'pail', 'duck', 'boot', 'crab'], 90, PW - 90, 2740, 3175, 165, { apart: 118, opts: (k) => (k === 'person' ? { v: q.pick([0, 1, 5, 7]) } : {}) });
}

function kitchen(q) {
  q.zone('the kitchen tiles', 'tile', 0, 0, PW, 1700, '#d8dfc9', { c2: '#6f9aa0' });
  q.zone('the wallpaper', 'sky', 0, 0, PW, 210, '#e0b46a', { cs: ['#e9c47e', '#d5a458', '#e0b46a'] });
  const junk = ['teapot', 'teapot', 'cup', 'plates', 'jar', 'jar', 'bottle', 'pot', 'teapot', 'cup'], food = ['bread', 'cheese', 'cake', 'fruit', 'fruit', 'fruit', 'baguette', 'jar', 'cat'];
  for (let x = 30, n = 0; x < PW - 300; n++) {
    const w = Math.min(q.int(620, 900), PW - 20 - x), cx = x + w / 2, kind = n % 3;
    if (kind === 1) {
      for (let k = 0; k < 3; k++) q.add('window', x + 130 + (k * (w - 260)) / 2, 830, { s: 2.2, v: 3 + k * 5 });
      q.row(['cup', 'jar', 'cat', 'flowerpot', 'teapot'], x + 20, x + w - 20, 398, { gap: 10, s: 1.5 }); q.add('shelf', cx, 400, { w: w - 40 });
      q.add('shelf', cx, 866, { w: w - 40 }); q.row(['flowerpot', 'cat', 'jar', 'flowerpot', 'bottle'], x + 30, x + w - 30, 866, { gap: 40 });
      q.add('hook', x + 40, 960, { w: w - 80 });
      for (let hx = x + 80; hx < x + w - 60; hx += q.n(66, 96)) q.add(q.pick(['pan', 'ladle', 'mitt', 'garlic', 'sausages', 'pan']), hx, 962, { c: q.pick(['#5a5258', '#b8693f', '#7a6f74', '#a84a3a']) });
      q.add('shelf', cx, 1290, { w: w - 40 }); q.row(junk, x + 30, x + w - 30, 1290, { gap: 0, s: 1.4 });
    } else {
      for (const y of [420, 640, 860, 1080, 1300]) { q.add('shelf', cx, y, { w: w - 30, c: kind ? '#8f5f48' : '#a87246' }); q.row(y === 640 && kind ? ['teapot'] : y === 1080 ? ['book', 'book', 'book', 'book', 'frame'] : junk, x + 26, x + w - 26, y, { gap: 0, s: 1.5 }); }
    }
    x += w + 26;
  }
  for (let i = 0; i < 11; i++) q.add(i % 5 === 2 ? 'clock' : q.pick(['garlic', 'sausages', 'garlic', 'pan']), 170 + i * 480, i % 5 === 2 ? 110 : 40, { c: '#8a5a3c' });
  const top = 1650;
  q.row([...junk, ...food], 500, PW - 30, top - 30, { gap: 0, s: 1.5 });
  q.zone('the worktop', 'plank', 480, top - 40, PW - 480, 110, '#c99a62');
  for (let x = 480, i = 0; x < PW - 20; i++) {
    const w = Math.min(q.int(230, 300), PW - x), c = q.pick(['#6f9a94', '#7ea59a', '#64908c']), kind = q.int(0, 2);
    if (i % 6 === 3 && PW - x > 360) { q.add('oven', x + 170, 2270, { c: q.pick(['#c9553f', '#4f7f86']), s: 1.02 }); q.row(['pot', 'pan', 'pot'].slice(0, 1), x + 20, x + 330, top + 60, { s: 1.05 }); x += 346; continue; }
    if (kind === 0) for (let d = 0; d < 3; d++) q.add('drawer', x + w / 2, top + 70 + (d + 1) * 180, { w, h: 178, c });
    else if (kind === 1) q.add('cabinet', x + w / 2, 2258, { w, h: 540, c });
    else for (const [y, kinds] of [[1988, ['pot', 'plates', 'pot', 'jar']], [2258, ['bottle', 'jar', 'teapot', 'cat', 'pail']]]) { q.add('cubby', x + w / 2, y, { w, h: 268, c }); q.row(kinds, x + 20, x + w - 20, y - 14); }
    x += w;
  }
  q.add('sink', 1980, top + 20); q.add('sink', 3920, top + 20);
  q.row([...junk, ...food], 500, PW - 30, top + 48, { gap: 26, miss: 0.35 });
  q.zone('the kitchen floor', 'check', 0, 2250, PW, 950, '#efe2c4', { c2: '#b5604a' });
  q.add('fridge', 320, 2300, { c: '#9cc0b4', s: 1.35 });
  for (let i = 0; i < 10; i++) q.add('person', 760 + i * 460 + q.n(-90, 90), 2330, { s: 1.75, v: q.pick([1, 3, 3, 4, 7]) });
  q.crowd(['puddle'], 200, PW - 200, 2420, 3120, 14, { apart: 330, opts: () => ({ c: q.pick(['#f3ead8', '#c9553f', '#e8c04c', '#8a5a3c']) }) });
  q.crowd(['crate', 'pot', 'cat', 'cat', 'boot', 'pail', 'fruit', 'fruit', 'broom', 'basket', 'teapot', 'cup', 'plates', 'hen', 'dog', 'bread', 'bottle', 'barrel', 'cheese', 'jar', 'cake', 'duck'], 70, PW - 70, 2410, 3175, 290, { apart: 98, opts: () => ({ s: 1.12 }) });
}

function train(q) {
  q.zone('the night sky', 'sky', 0, 0, PW, PH, '#333a6b', { cs: ['#3d4680', '#2b3160', '#4a4f8a', '#3a3a72'] });
  q.add('moon', 4350, 210, { s: 1.1 });
  q.crowd(['star'], 20, PW - 20, 20, 300, 80, { apart: 70 });
  for (let i = 0; i < 8; i++) q.add('cloud', 300 + i * 640, q.n(110, 250), { c: '#6d6ea6', s: q.n(0.8, 1.2) });
  const cols = ['#a8402f', '#2f5f5c', '#3a4f8a', '#8a5a2a', '#6a3a6a'];
  for (const [t, y] of [[0, 900], [1, 1900], [2, 2880]]) {
    q.zone('the dark hills', 'hill', 0, y - 330, PW, 700, '#3d5560', { step: 380, rise: 150, cs: ['#48646c', '#334a56', '#3d5560'] });
    q.crowd(['hut', 'tree', 'bush', 'hut', 'sheep'], 30, PW - 30, y - 90, y - 30, 48, { apart: 90, opts: (k) => ({ s: 0.7, c: k === 'hut' ? '#6f6a86' : k === 'sheep' ? '#b9b8c8' : '#456a5c', v: 1 + 2 * q.int(0, 90) }) });
    for (let x = 160; x < PW + 160; x += 320) q.add('arch', x, y + 22, { w: 322, h: 330, c: t === 1 ? '#8a5a56' : '#7a5a66' });
    q.add('track', 0, y, { w: PW });
    for (let x = 160; x < PW + 160; x += 320) q.row(['barrel', 'crate', 'person', 'cat', 'sheep', 'hut', 'bush', 'person', 'dog', 'broom', 'cow', 'suitcase', 'tent', 'hen'], x - 104, x + 104, y + 352, { gap: 8, miss: 0.2, s: 0.95 });
    const left = t !== 1, end = left ? PW - 20 : PW - 640;
    q.add('engine', left ? 320 : PW - 320, y, { c: cols[t], ...(left ? {} : { f: -1 }) });
    for (let x = left ? 640 : 20, n = t * 2; x < end - 300; n++) {
      let w = q.int(880, 1120);
      if (end - x - w < 700) w = end - x > 1300 ? Math.floor((end - x) / 2) : end - x;
      const cx = x + w / 2, f = y - 122, a = x + 50, b = x + w - 50, kind = n % 4;
      q.add('car', cx, y, { w: w - 24, c: cols[(n + t) % 5], v: n });
      if (kind === 0) for (let k = 0, m = Math.floor((b - a) / 285); k < m; k++) for (const [r, up] of [[0, 8], [1, 146], [2, 284]]) { const bx = a + ((k + 0.5) * (b - a)) / m; q.add('bunk', bx, f - up, { s: 0.98 }); if (r === 0 && q.r() < 0.7) q.add('boot', bx + 60, f + 4, { s: 0.6 }); }
      else if (kind === 1) {
        for (let wx = a + 90; wx < b - 60; wx += 190) q.add('nightwin', wx, f - 210, { c: '#b8493a', s: 1.1 });
        for (let wx = a + 110; wx < b - 90; wx += 250) {
          q.add('person', wx - 84, f + 2); q.add('person', wx + 88, f + 2, { f: -1 }); q.add('table', wx, f + 6); q.add('tablelamp', wx, f - 86, { s: 0.8 });
          q.row(['cup', 'cake', 'bottle', 'teapot'], wx + 22, wx + 84, f - 86, { s: 0.52, gap: 0 }); q.row(['cup', 'plates', 'cup'], wx - 78, wx - 22, f - 86, { s: 0.55, gap: 0 });
        }
      } else if (kind === 2) {
        for (const up of [264, 142]) { q.add('shelf', cx, f - up, { w: b - a }); q.row(['suitcase', 'suitcase', 'suitcase', 'basket', 'boot'], a + 6, b - 6, f - up, { gap: 3 }); }
        q.row(['suitcase', 'crate', 'suitcase', 'barrel', 'suitcase', 'hen', 'cat', 'person'], a, b, f + 4, { gap: 4 });
      } else {
        for (let wx = a + 80; wx < b - 60; wx += 210) q.add('nightwin', wx, f - 190, { c: '#4a78a8', s: 1.05 });
        q.add('shelf', cx, f - 344, { w: b - a }); q.row(['suitcase', 'suitcase', 'basket', 'suitcase'], a + 6, b - 6, f - 344, { s: 0.55, gap: 8 });
        for (let wx = a + 62; wx < b - 40; wx += 126) { q.add('seat', wx, f + 4, { c: '#4f7f86' }); if (q.r() < 0.6) q.add(q.pick(['person', 'person', 'dog', 'cat', 'suitcase']), wx, f - 24, { s: 0.92 }); }
      }
      x += w;
    }
    q.crowd(['cat', 'flyer', 'suitcase', 'flyer', 'person', 'crate'], 700, PW - 700, y - 610, y - 602, 13, { apart: 210, opts: (k) => (k === 'flyer' ? { c: '#8d8fc4' } : k === 'person' || k === 'suitcase' ? { s: 0.85 } : {}) });
  }
  q.zone('the dark grass', 'grass', 0, 3110, PW, 90, '#3f6256', { cs: ['#4d7464', '#355448', '#3f6256'] });
  q.crowd(['bush', 'sheep', 'flowers', 'sheep'], 40, PW - 40, 3150, 3196, 46, { apart: 110, opts: (k) => ({ c: k === 'sheep' ? '#b9b8c8' : k === 'flowers' ? '#8a8ac0' : '#456a5c', s: 0.8 }) });
}

function jungle(q) {
  const G = ['#3f7a48', '#4f8f4e', '#2f6650', '#6a9f4a', '#3a6f5a', '#86a84a'], green = (k) => (k === 'leaf' || k === 'fern' ? { c: q.pick(G) } : {});
  q.zone('the deep jungle', 'dark', 0, 0, PW, 1700, '#2f5a48', { cs: ['#386a50', '#274c40', '#447a54', '#2f5a48', '#5a8a56'] });
  for (let i = 0; i < 4; i++) q.crowd(['leaf', 'fern', 'leaf'], 0, PW, 90 + i * 300, 400 + i * 300, 120, { apart: 80, opts: () => ({ c: q.pick(['#2f6650', '#3a6f5a', '#356a4a']), s: q.n(0.9, 1.4) }) });
  q.crowd(['ruin'], 300, PW - 300, 1330, 1420, 6, { apart: 700, flip: false, opts: () => ({ w: q.int(420, 640), h: q.int(300, 480) }) });
  q.crowd(['idol'], 250, PW - 250, 1400, 1470, 7, { apart: 560, flip: false, opts: () => ({ s: q.n(1, 1.5) }) });
  for (let i = 0; i < 17; i++) q.add('trunk', 120 + i * 312 + q.n(-60, 60), 1500 + q.n(-30, 90), { w: q.int(100, 165), h: 1700, c: q.pick(['#7a5a40', '#6a4a38', '#8a6a48', '#5f5444']) });
  for (let i = 0; i < 34; i++) q.add('vine', 60 + i * 154 + q.n(-50, 50), q.n(-20, 160), { h: q.int(300, 760), c: q.pick(G) });
  q.crowd(['leaf', 'leaf', 'fern', 'bananas'], 0, PW, 60, 520, 170, { apart: 88, opts: () => ({ c: q.pick(G), s: q.n(0.9, 1.35) }) });
  q.crowd(['parrot', 'monkey', 'parrot', 'butterfly', 'bananas', 'parrot', 'monkey', 'snake', 'flyer'], 60, PW - 60, 220, 1300, 150, { apart: 150, opts: (k) => (k === 'butterfly' ? { s: 1.2 } : {}) });
  q.zone('the jungle floor', 'hill', 0, 1430, PW, 940, '#5f8a48', { step: 260, rise: 70, cs: ['#719c52', '#4f7a40', '#86a84a', '#5f8a48'] });
  q.crowd(['leaf', 'fern', 'bloom', 'fern', 'tiger', 'person', 'frog', 'leaf', 'snake', 'bloom', 'monkey', 'bush', 'tent', 'crate', 'hen'], 40, PW - 40, 1560, 2300, 320, { apart: 100, opts: (k) => (k === 'person' ? { v: q.pick([5, 7, 5, 7, 2]) } : k === 'tent' ? { c: q.pick(['#d9b48a', '#c9a25a', '#b9b48a']) } : k === 'bloom' ? { c: q.pick(['#d9553f', '#d98aa0', '#e8c04c', '#8a5a8f', '#f0e4cc']), s: 1.15 } : green(k)) });
  q.zone('the river', 'sea', 0, 2330, PW, 620, '#4f9a94', { cs: ['#6fb3a4', '#3f8486', '#9cccb4', '#5aa39a'] });
  q.crowd(['lily', 'lily', 'croc', 'hippo', 'duck', 'fish', 'lily', 'rowboat', 'frog', 'croc'], 80, PW - 80, 2400, 2810, 120, { apart: 128, opts: (k) => (k === 'duck' ? { c: '#e8e0cc' } : {}) });
  q.zone('the river bank', 'hill', 0, 2810, PW, 390, '#6a8f42', { step: 240, rise: 50, cs: ['#7fa452', '#587c38', '#93ac50', '#6a8f42'] });
  q.crowd(['leaf', 'bloom', 'fern', 'tiger', 'frog', 'leaf', 'fern', 'bloom', 'snake', 'butterfly', 'monkey', 'person', 'idol'], 40, PW - 40, 2930, 3190, 190, { apart: 98, opts: (k) => (k === 'person' ? { v: 7 } : k === 'idol' ? { s: 0.7 } : green(k)) });
}

export const THEMES = [
  { key: 'market', title: 'Market Day on the Hill', make: market },
  { key: 'harbor', title: 'The Harbour at Noon', make: harbor },
  { key: 'kitchen', title: 'Somebody Cooked', make: kitchen },
  { key: 'train', title: 'Three Night Trains', make: train },
  { key: 'jungle', title: 'Things in the Jungle', make: jungle },
];
export const themeOf = (key) => THEMES.find((t) => t.key === key) || THEMES[0];

export function makeScene(key, seed = 1) {
  const theme = themeOf(key), q = new Canvasful(seed);
  q.zone('the shadows', 'dark', 0, 0, PW, PH, '#4a3a42');
  theme.make(q);
  const things = q.list;
  for (const o of things) { o.box = boxOf(o); o.name = nameOf(o); }
  return { key: theme.key, title: theme.title, seed, w: PW, h: PH, things, names: new Set(things.map((o) => o.name).filter(Boolean)) };
}

// The topmost named thing under a point.
export function thingAt(scene, x, y) {
  for (let i = scene.things.length - 1; i >= 0; i--) {
    const o = scene.things[i], b = o.box;
    if (!K[o.k].skip && x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return o;
  }
  return null;
}
// What somebody standing here could reasonably claim to be, best guess first.
export function namesNear(scene, x, y, reach = 34, most = 9) {
  const out = [], first = thingAt(scene, x, y);
  if (first) out.push(first.name);
  for (let i = scene.things.length - 1; i >= 0 && out.length < most; i--) {
    const o = scene.things[i], b = o.box;
    if (K[o.k].skip || b[2] < x - reach || b[0] > x + reach || b[3] < y - reach || b[1] > y + reach || out.includes(o.name)) continue;
    out.push(o.name);
  }
  return out;
}
