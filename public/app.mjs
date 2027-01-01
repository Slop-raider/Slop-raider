// Deceptively Spacious: the page. One canvas, drawn in page units (see resize),
// with real buttons kept alongside it for keyboards and screen readers.
import { BUDGET, LOOKS, OFFERS, BACK, SEASONS, homes, edition, editionOn, play, sums, cash } from './gazette.mjs';
import { scenes, show, flatter, inside } from './scenes.mjs';
import { INK, sin, cos, PI, TAU, min, max, abs, floor, clamp, mix, ease, hash, shape, line, box, dot, oval, at, fade, glow } from './brush.mjs';
import { Link } from './link.mjs';
import { Sound } from './sound.mjs';

const PAPER = '#f6eedc', RED = '#b8352b', GREEN = '#2c7a4b', SOFT = '#6d6070', RULE = '#cdbfa6', DARK = '#2c2230';
const canvas = document.getElementById('c'), g = canvas.getContext('2d');
const actions = document.getElementById('actions'), status = document.getElementById('status'), pageText = document.getElementById('page');
const sound = new Sound();
const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const clock = () => performance.now() / 1000;
const k$ = (k) => cash(k * 1000);

let W, H, ratio, u, vw, vh, phone;
let today = editionOn(Date.now()), n = today, ed = edition(n), st, logs = {};
let view = 'paper', sel = 0, began = 0, prices = {}, reply = null, season = -1, heard = '', cameFrom = 'paper';
let street = {}, buttons = [], focused = -1, hover = -1, held = null, slider = null, said = '', dirty = true;
let toastText = '', toastUntil = 0, taken = false, you = { coat: '#e5533d', skin: 0 };

// ---------- what has happened so far ----------
const SAVE = 'deceptively_spacious_v1';
try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s?.logs && typeof s.logs === 'object') logs = s.logs; } catch {}
const logOf = (e) => (Array.isArray(logs[e]) && play(edition(e), logs[e]) ? logs[e] : []);
function keep() {
  const all = Object.keys(logs).map(Number).sort((a, b) => b - a);
  for (const old of all.slice(BACK + 10)) delete logs[old];
  try { localStorage.setItem(SAVE, JSON.stringify({ logs })); } catch {}
}
function go(v) { view = v; began = clock(); dirty = true; focused = -1; }
function open(e, quiet) {
  n = e; ed = edition(n); st = play(ed, logOf(n)); prices = {}; reply = null;
  go(st.done ? 'result' : 'paper');
  if (!quiet) sound.paper();
  link?.send({ t: 'log', n, log: logOf(n) });
}
function act(...move) {
  const log = [...logOf(n), move], next = play(ed, log);
  if (!next) return false;
  logs[n] = log; st = next; keep();
  link?.send({ t: 'log', n, log });
  return true;
}
const hour = () => { const m = 540 + st.looks.length * 90 + st.offers.length * 30, h = floor(m / 60); return (h > 12 ? h - 12 : h) + (m % 60 ? '.30' : '') + (h >= 12 ? ' pm' : ' am'); };
const looked = (i) => st.looks.includes(i), known = (i) => looked(i) || st.done || st.home?.i === i;
const ceiling = (i) => min(BUDGET, ed.listings[i].asking), bottom = (i) => min(ceiling(i) - 1, max(10, Math.round(ed.listings[i].asking * .4)));
const priceOf = (i) => (prices[i] ??= min(ceiling(i), Math.round(ed.listings[i].asking * .8)));
const lastOffer = (i) => st.offers.findLast((o) => o.i === i);
const older = () => n > today - BACK;
const REFUSAL = {
  close: ['“Hm.”', 'They looked at it for a long time. You are very close.'],
  no: ['“No, thank you.”', 'They laughed, then checked you were serious.'],
  rude: ['“Is that the deposit?”', 'Nowhere near. They have told the neighbours about you.'],
};
const mood = (i) => { const o = lastOffer(i); return o && o.verdict in REFUSAL ? `They turned down ${k$(o.price)}. ${{ close: 'It was very close.', no: 'You were some way off.', rude: 'You were nowhere near.' }[o.verdict]}` : ''; };

// ---------- the wire ----------
let link = null;
function onWire(m) {
  dirty = true;
  if (m.t === 'day' && Number.isInteger(m.today)) {
    const moved = m.today !== today, fresh = n === today && view === 'paper' && !st.looks.length && !st.offers.length;
    today = m.today;
    if (moved && (fresh || n > today)) open(today, true); else link.send({ t: 'log', n, log: logOf(n) });
  } else if (m.t === 'log' && Number.isInteger(m.n)) {
    const there = play(edition(m.n), m.log);
    if (!there) return;
    const had = JSON.stringify(logOf(m.n)) !== JSON.stringify(m.log);
    logs[m.n] = m.log; keep();
    if (had && m.n === n) { st = there; reply = null; if (view !== 'year' || st.done) go(st.done ? 'result' : 'paper'); }
  } else if (m.t === 'street' && Array.isArray(m.rows)) {
    street[m.n] = m.rows;
    if (m.news && m.n === n && st.home && view !== 'year') {
      const r = m.rows.find((x) => x.id === m.news);
      if (r && !r.mine) toast(r.i === st.home.i ? `${r.name} just paid ${k$(r.price)} for the same ${homes[ed.listings[r.i].k].noun}.` : `${r.name} just moved in down the road.`);
    }
  } else if (m.t === 'reward' && m.granted) toast(m.kind === 'vote' ? 'You earned a vote.' : 'You earned an idea for the ballot.');
  else if (m.t === 'taken') taken = true;
}
function toast(s) { toastText = s; toastUntil = clock() + 4.5; say(s); dirty = true; }
function say(s) { if (s !== said) { said = s; status.textContent = s; } }

// ---------- page furniture ----------
function resize() {
  const r = canvas.getBoundingClientRect();
  W = max(200, r.width); H = max(200, r.height);
  ratio = clamp(globalThis.devicePixelRatio || window.devicePixelRatio || 1, 1, 2.5);
  canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
  const wide = min(W / 1200, H / 780), tall = min(W / 390, H / 760);
  phone = W < H * .95 || tall > wide * 1.5;
  u = phone ? tall : wide; vw = W / u; vh = H / u;
  prints.clear(); dirty = true;
}
const face = (size, bold, lean) => `${lean ? 'italic ' : ''}${bold ? 700 : 400} ${Math.round(size * 10) / 10}px Georgia,'Times New Roman',serif`;
const sizes = new Map();
function wide(s, size, bold, lean) {
  const key = size + '|' + !!bold + !!lean + s;
  let w = sizes.get(key);
  if (w === undefined) { if (sizes.size > 4000) sizes.clear(); g.font = face(size, bold, lean); w = g.measureText(s).width; sizes.set(key, w); }
  return w;
}
function text(s, x, y, size, o = {}) {
  if (o.w) while (size > 8 && wide(s, size, o.bold, o.lean) > o.w) size -= .5;
  g.font = face(size, o.bold, o.lean); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = o.color || INK; g.fillText(s, x, y);
  return size;
}
function split(s, w, size, bold, lean) {
  const out = []; let row = '';
  for (const word of s.split(' ')) { const next = row ? row + ' ' + word : word; if (row && wide(next, size, bold, lean) > w) { out.push(row); row = word; } else row = next; }
  out.push(row);
  return out;
}
// Draws wrapped text from the top and returns where it ended. o.rows shrinks it to fit.
function para(s, x, y, w, size, o = {}) {
  let rows = split(s, w, size, o.bold, o.lean);
  while (o.rows && rows.length > o.rows && size > 9) rows = split(s, w, size -= .5, o.bold, o.lean);
  const lh = size * (o.lh || 1.28);
  rows.forEach((r, i) => text(r, x, y + size * .92 + i * lh, size, o));
  return y + rows.length * lh;
}
function button(label, x, y, w, h, run, o = {}) {
  const i = buttons.push({ label: o.say || label, x, y, w, h, run, off: o.off }) - 1, over = hover === i && !o.off, press = held?.i === i;
  if (!o.bare) {
    const fill = o.off ? '#e4d9c3' : o.quiet ? (over ? '#fffaf0' : '#efe4cc') : o.fill || RED;
    box(g, o.off ? '#cdbfa6' : DARK, x, y + 4, w, h, 9, 0); box(g, fill, x, y + (press ? 3 : over ? -1 : 0), w, h, 9, 2.4, o.off ? '#a99c86' : DARK);
    text(label, x + w / 2, y + h / 2 + (o.size || 18) * .34 + (press ? 3 : over ? -1 : 0), o.size || 18, { align: 'center', bold: true, color: o.off ? '#8f8270' : o.quiet ? INK : '#fffaf0', w: w - 18 });
  }
  if (focused === i) box(g, null, x - 5, y - 5, w + 10, h + 12, 12, 3, '#2f6fd0');
  return over;
}
const rule = (x, y, w, lw = 1.4, c = INK) => line(g, c, `M${x} ${y} L${x + w} ${y}`, lw);
const lens = (x, y, s, on) => at(g, x, y, () => { box(g, on ? '#f3c64e' : 'rgba(0,0,0,0)', -13, -8, 26, 18, 4, 2, on ? INK : '#b5a78f'); box(g, on ? '#f3c64e' : 'rgba(0,0,0,0)', -6, -12, 12, 5, 1, 2, on ? INK : '#b5a78f'); dot(g, on ? '#9fdcf2' : 'rgba(0,0,0,0)', 0, 1, 5.5, 2, on ? INK : '#b5a78f'); }, 0, s);
const envelope = (x, y, s, on, turn = 0) => at(g, x, y, () => { box(g, on ? '#fffdf5' : 'rgba(0,0,0,0)', -14, -9, 28, 19, 2, 2, on ? INK : '#b5a78f'); line(g, on ? INK : '#b5a78f', 'M-13 -8 L0 3 L13 -8', 2); }, turn, s);
function speaker(x, y) {
  button('', x - 20, y - 20, 40, 40, () => { sound.toggle(); dirty = true; }, { bare: true, say: sound.muted ? 'Turn sound on' : 'Turn sound off' });
  at(g, x, y, () => { shape(g, INK, 'M-11 -4 L-5 -4 L2 -10 L2 10 L-5 4 L-11 4 Z', 1.6); line(g, INK, sound.muted ? 'M6 -5 L14 5 M14 -5 L6 5' : 'M6 -5 Q10 0 6 5 M10 -9 Q17 0 10 9', 2.2); });
}

// Photographs are developed once and kept.
const prints = new Map();
function print(i, truth, x, y, w, h) {
  const dpr = u * ratio, key = [n, i, truth, Math.round(w * dpr), Math.round(h * dpr)].join();
  let c = prints.get(key);
  if (!c) {
    if (prints.size > 40) prints.clear();
    c = document.createElement('canvas'); c.width = max(1, Math.round(w * dpr)); c.height = max(1, Math.round(h * dpr));
    const p = c.getContext('2d'), L = ed.listings[i], crop = scenes[L.k].crop;
    p.save(); p.scale(c.width / w, c.height / h);
    show(p, L.k, { t: 1.7, look: L.look }, truth ? [480, 320, 960] : w / h > 1.6 ? [crop[0], crop[1], crop[2] * 1.14, crop[3]] : crop, 0, 0, w, h);
    if (!truth) flatter(p, 0, 0, w, h);
    p.restore(); prints.set(key, c);
  }
  g.drawImage(c, x, y, w, h);
}

// ---------- the paper ----------
function masthead() {
  const mid = vw / 2;
  if (phone) {
    text('The Little Fibbing Gazette', mid, 35, 24, { align: 'center', bold: true, w: vw - 92 });
    speaker(vw - 24, 27); rule(14, 48, vw - 28, 2.4); text(when(), 14, 63, 11.5, { color: SOFT }); text('Houses for sale', vw - 14, 63, 11.5, { align: 'right', color: SOFT }); rule(14, 69, vw - 28, 1);
    return 77;
  }
  text('The Little Fibbing Gazette', mid, 58, 46, { align: 'center', bold: true });
  text(when(), 34, 40, 16, { bold: true }); text(st.home ? 'You have a house' : `It is ${hour()} on Saturday`, 34, 61, 15, { color: SOFT });
  speaker(vw - 52, 42);
  rule(30, 76, vw - 60, 3.4); rule(30, 82, vw - 60, 1);
  return 94;
}
const when = () => (n === today ? 'Today’s paper' : n === today - 1 ? 'Yesterday’s paper' : `The paper from ${today - n} days ago`);

function paper() {
  const top = masthead(), foot = phone ? 92 : 74, cols = phone ? 2 : 3, rows = 6 / cols, side = phone ? 14 : 34, gap = phone ? 14 : 30;
  const cw = (vw - side * 2 - gap * (cols - 1)) / cols, ch = (vh - top - foot) / rows;
  ed.listings.forEach((L, i) => {
    const x = side + (i % cols) * (cw + gap), y = top + floor(i / cols) * ch, mine = st.home?.i === i;
    const words_ = phone ? (vw > 560 ? 72 : 101) : 104, ph = ch - words_ - (phone ? 8 : 16), over = button('', x - 5, y - 3, cw + 10, ch - 6, () => { sel = i; sound.wake(); sound.paper(); go('listing'); }, { bare: true, say: `${L.title}, ${k$(L.asking)}. ${known(i) ? homes[L.k].truth : L.lines[0]}` });
    if (over) box(g, 'rgba(255,255,255,.55)', x - 7, y - 5, cw + 14, ch - 4, 4, 0);
    print(i, known(i), x, y, cw, ph); box(g, null, x, y, cw, ph, 0, 2.2);
    if (known(i) || mine) at(g, x + cw - (phone ? 34 : 50), y + (phone ? 16 : 22), () => { box(g, mine ? GREEN : DARK, phone ? -32 : -46, phone ? -11 : -14, phone ? 62 : 90, phone ? 21 : 27, 4, 2, '#fffaf0'); text(mine ? 'Yours' : 'Inspected', 0, phone ? 4 : 5, phone ? 11 : 15, { align: 'center', bold: true, color: '#fffaf0' }); }, .04);
    let b = y + ph + (phone ? 6 : 9);
    if (phone) {
      b = para(L.title, x, b, cw, 13.5, { bold: true, rows: 2, lh: 1.14 }); text(k$(L.asking), x, b + 13, 13.5, { bold: true, color: RED });
      para(known(i) ? homes[L.k].truth : L.lines[0], x, b + 18, cw, 11.8, { lean: !known(i), rows: 3, lh: 1.17, color: known(i) ? RED : INK });
    } else {
      const pw = wide(k$(L.asking), 20, true);
      text(k$(L.asking), x + cw, b + 17, 20, { align: 'right', bold: true, color: RED }); b = para(L.title, x, b, cw - pw - 16, 19, { bold: true, rows: 2, lh: 1.14 });
      para(known(i) ? homes[L.k].truth : L.lines[0], x, b + 4, cw, 16, { lean: !known(i), rows: 2, color: known(i) ? RED : INK });
    }
    if (i % cols) line(g, RULE, `M${x - gap / 2} ${y} L${x - gap / 2} ${y + ch - 14}`, 1.2);
    if (i >= cols) rule(x, y - (phone ? 5 : 8), cw, 1, RULE);
  });
  purse(vh - foot, foot);
  pageText.textContent = `${when()}. Six houses. You have ${k$(BUDGET)}, ${LOOKS - st.looks.length} inspections and ${max(0, OFFERS - st.offers.length)} offers left.`;
}
function counters(x, y, s) { // three cameras, three envelopes
  for (let i = 0; i < LOOKS; i++) lens(x + i * 31 * s, y, s, i < LOOKS - st.looks.length);
  for (let i = 0; i < OFFERS; i++) envelope(x + (116 + i * 33) * s, y, s, i < OFFERS - st.offers.length);
}
function purse(y, h) {
  const a = phone ? 14 : 34; rule(a, y + 2, vw - a * 2, phone ? 1.6 : 2.4);
  const past = older() ? () => button(n === today ? 'Yesterday’s paper' : 'An older paper', phone ? vw - 154 : vw - 226, y + (phone ? 46 : 16), phone ? 140 : 192, phone ? 34 : 42, () => { sound.wake(); open(n - 1); }, { quiet: true, size: phone ? 13 : 16 }) : () => {};
  const now = () => n < today && button('Today’s paper', phone ? vw - 272 : vw - 400, y + (phone ? 46 : 16), phone ? 110 : 160, phone ? 34 : 42, () => { sound.wake(); open(today); }, { quiet: true, size: phone ? 13 : 16 });
  if (st.home) {
    button('Move in', a, y + (phone ? 44 : 14), phone ? 110 : 190, phone ? 36 : 44, startYear, { size: phone ? 15 : 18 });
    if (phone) text(`You bought a house for ${k$(st.home.price)}.`, a, y + 28, 15, { bold: true }); else text(`You bought a house for ${k$(st.home.price)}.`, a + 214, y + 43, 18, { bold: true });
  } else if (phone) {
    text(`You have ${k$(BUDGET)}`, a, y + 26, 15.5, { bold: true }); counters(vw - 192, y + 21, .88);
    if (n === today) text('Buy one and come out ahead.', a, y + 67, 13.5, { color: SOFT, w: vw - 180 });
  } else {
    text(`You have ${k$(BUDGET)}`, a, y + 45, 21, { bold: true }); counters(a + 236, y + 38, 1.05);
    text(`${LOOKS - st.looks.length} inspections`, a + 222, y + 65, 12, { color: SOFT }); text(`${max(0, OFFERS - st.offers.length)} offers`, a + 344, y + 65, 12, { color: SOFT });
    if (n === today) text('Buy one house. Come out ahead after a year.', a + 476, y + 44, 18, { color: SOFT, lean: true });
  }
  now(); past();
}

// ---------- one listing ----------
function frameOf() { // the big photograph
  if (phone) { const h = min((vw - 28) / 1.5, vh * .315), w = min(vw - 28, h * 1.5); return [(vw - w) / 2, 50, w, h]; }
  return [40, 84, 640, min(640 / 1.5, vh - 300)];
}
function back(label, to) { button(label, phone ? 10 : 36, phone ? 7 : 22, phone ? 118 : 150, phone ? 34 : 42, () => { sound.paper(); reply = null; go(to); }, { quiet: true, size: phone ? 14 : 16 }); }
function photo(live) {
  const L = ed.listings[sel], [x, y, w, h] = frameOf();
  if (known(sel)) { if (live) show(g, L.k, { t: clock(), look: L.look }, [480, 320, 960], x, y, w, h); else print(sel, true, x, y, w, h); } else print(sel, false, x, y, w, h);
  box(g, null, x, y, w, h, 0, 3);
  return [x, y, w, h];
}
function listing() {
  const L = ed.listings[sel], h = homes[L.k], [x, y, w, ph] = photo(true), seen = known(sel), past = lastOffer(sel);
  back('The paper', 'paper');
  const step = (d) => { sel = (sel + d + 6) % 6; reply = null; sound.paper(); go('listing'); };
  if (phone) { button('‹', vw - 92, 7, 38, 34, () => step(-1), { quiet: true, say: 'Previous house' }); button('›', vw - 48, 7, 38, 34, () => step(1), { quiet: true, say: 'Next house' }); } else {
    button('‹  Previous', vw - 292, 22, 120, 42, () => step(-1), { quiet: true, size: 16, say: 'Previous house' }); button('Next  ›', vw - 160, 22, 120, 42, () => step(1), { quiet: true, size: 16, say: 'Next house' });
  }
  if (!seen && !st.home) {
    const left = LOOKS - st.looks.length, bw = phone ? 226 : 300, bh = phone ? 42 : 52;
    button(left ? 'Pull back the camera' : 'No inspections left', x + w / 2 - bw / 2, y + ph - bh - (phone ? 12 : 20), bw, bh, reveal, { off: !left, size: phone ? 16 : 20, fill: '#2f6f8f', say: left ? `Pull back the camera. ${left} inspection${left > 1 ? 's' : ''} left` : 'No inspections left' });
  }
  // what the agent wrote
  const tx = phone ? 16 : 724, tw = phone ? vw - 32 : vw - 724 - 44, s = phone ? 1 : 1.36;
  let b = phone ? y + ph + 10 : 92;
  b = para(L.title, tx, b, tw, phone ? 20 : 33, { bold: true, rows: 2, lh: 1.14 }) + (phone ? 2 : 10);
  text(`Asking ${k$(L.asking)}`, tx, b + 15 * s, 17 * s, { bold: true, color: RED }); if (L.asking > BUDGET) text('More than you have', tx + tw, b + 15 * s, 12.5 * s, { align: 'right', color: SOFT, lean: true });
  b += 25 * s;
  for (const q of L.lines) b = para(q, tx, b, tw, 15.5 * s, { lh: 1.24, rows: 2 }) + 4 * s;
  b = para(L.tell, tx, b, tw, 13.5 * s, { lean: true, color: SOFT, rows: 2 }) + 5 * s;
  if (seen) {
    const bh = phone ? 94 : (split(h.truth, tw - 12, 15.5 * s, true).length * 19.8 + 70) * s; box(g, '#fffaf0', tx - 6, b, tw + 12, bh, 5, 1.8, RED);
    let c = para(h.truth, tx + 6, b + 7 * s, tw - 12, 15.5 * s, { bold: true, color: RED, rows: phone ? 1 : 2 }) + 2;
    for (const q of [h.bad, h.good]) c = para(q, tx + 6, c, tw - 12, 13 * s, { rows: 1, lh: 1.34 });
    para(`The surveyor says it is worth ${k$(L.worth)}.`, tx + 6, c + 2, tw - 12, 13 * s, { rows: 1, bold: true });
  }
  if (phone) offerPanel(16, vh - 186, vw - 32, 178, past); else { offerPanel(40, y + ph + 22, 640, vh - y - ph - 40, past); seatPicture(); }
  pageText.textContent = `${L.title}. Asking ${k$(L.asking)}. ${L.lines.join(' ')} ${L.tell} ${seen ? `Inspected: ${h.truth} ${h.bad} ${h.good} Worth ${k$(L.worth)}.` : ''} ${mood(sel)}`;
}
function seatPicture() { // what you have left, in the corner
  const y = vh - 74; rule(724, y - 14, vw - 724 - 44, 1.2, RULE); text(`You have ${k$(BUDGET)}`, 724, y + 22, 19, { bold: true }); counters(vw - 262, y + 16, 1);
}
function offerPanel(x, y, w, h, past) {
  const L = ed.listings[sel], mid = x + w / 2, s = phone ? 1 : 1.16;
  rule(x, y, w, phone ? 1.6 : 2.4);
  if (st.home) {
    const mine = st.home.i === sel;
    para(mine ? `You bought this one for ${k$(st.home.price)}.` : 'You have already bought a house today.', x, y + 18, w, 18 * s, { bold: true, rows: 2 });
    button(st.done ? 'Back to your house' : 'Move in', x, y + 66, min(w, 280), 50, () => (st.done ? go('result') : startYear()), { size: 19 });
    return;
  }
  const out = st.offers.length >= OFFERS, top = ceiling(sel), low = bottom(sel);
  if (out) {
    const can = L.asking <= BUDGET, any = ed.listings.some((q) => q.asking <= BUDGET);
    para(can ? 'You are out of offers, but nobody ever refuses the asking price.' : `You are out of offers, and this seller wants more than you have.${any ? ' Try one of the others.' : ''}`, x, y + 14, w, 16 * s, { rows: 2 });
    button(can ? `Pay the asking price, ${k$(L.asking)}` : 'You cannot afford this one', x, y + 68 * s, w, 50 * s, () => post(L.asking), { off: !can, size: 18 * s });
    return;
  }
  const p = priceOf(sel), set = (v) => { prices[sel] = clamp(Math.round(v), low, top); sound.tap(); dirty = true; };
  text(k$(p), mid, y + 46 * s, 36 * s, { align: 'center', bold: true });
  button('−', mid - 158 * s, y + 14 * s, 46 * s, 40 * s, () => set(priceOf(sel) - 1), { quiet: true, size: 24, say: 'Offer a thousand less' });
  button('+', mid + 112 * s, y + 14 * s, 46 * s, 40 * s, () => set(priceOf(sel) + 1), { quiet: true, size: 24, say: 'Offer a thousand more' });
  const sx = x + 16, sw = w - 32, sy = y + 77 * s, kx = sx + sw * (p - low) / (top - low);
  slider = { x: sx, y: sy - 20, w: sw, h: 40, set: (q) => set(mix(low, top, clamp(q))) };
  box(g, '#e0d3b8', sx - 4, sy - 5, sw + 8, 10, 5, 2); box(g, RED, sx - 4, sy - 5, kx - sx + 4, 10, 5, 2);
  if (past && past.price > low && past.price < top) { const q = sx + sw * (past.price - low) / (top - low); line(g, INK, `M${q} ${sy - 11} L${q} ${sy + 11}`, 3); }
  at(g, kx, sy, () => { shape(g, '#fffaf0', 'M0 -19 L15 -6 L15 14 L-15 14 L-15 -6 Z', 2.6); shape(g, RED, 'M-4 14 L-4 3 L4 3 L4 14 Z', 1.8); });
  const left = OFFERS - st.offers.length;
  button('Make the offer', x, y + 101 * s, w, 46 * s, () => post(priceOf(sel)), { size: 18 * s, say: `Offer ${k$(p)}. ${left} offer${left > 1 ? 's' : ''} left` });
  text(mood(sel) || `${left} offer${left > 1 ? 's' : ''} left. If one is refused, it is gone.`, mid, y + 168 * s, 13 * s, { align: 'center', color: past ? RED : SOFT, w });
}

// ---------- pulling back the camera ----------
const PULL = calm ? .1 : 3, HOLD = calm ? 0 : .7;
function reveal() {
  if (!act('look', sel)) return;
  sound.wake(); heard = ''; go('reveal'); sound.pull(PULL + .2);
}
function truthFrame(t, top, bottomSpace) { // the picture, from deliberate angle to whole truth
  const L = ed.listings[sel], m = phone ? 10 : 36, h = min((vw - m * 2) / 1.5, vh - top - bottomSpace), w = h * 1.5, x = (vw - w) / 2, y = top + max(0, (vh - top - bottomSpace - h) * (phone ? .5 : 0));
  const e = ease((t - HOLD) / PULL), [cx, cy, cw, turn = 0] = scenes[L.k].crop, z = cw ** (1 - e) * 960 ** e, f = (z - cw) / (960 - cw);
  box(g, '#fffaf0', x - 9, y - 9, w + 18, h + 18, 3, 3);
  show(g, L.k, { t: clock(), look: L.look }, [mix(cx, 480, f), mix(cy, 320, f), z, turn * (1 - ease(clamp(e * 1.9)))], x, y, w, h);
  flatter(g, x, y, w, h, 1 - clamp(e * 1.6)); box(g, null, x, y, w, h, 0, 3);
  return [x, y, w, h];
}
function revealed() {
  g.fillStyle = DARK; g.fillRect(0, 0, vw, vh);
  const L = ed.listings[sel], h = homes[L.k], t = clock() - began, space = phone ? 330 : 176, [, y, , ph] = truthFrame(t, phone ? 30 : 34, space), done = HOLD + PULL;
  const a = ease((t - done + .25) * 4), b = y + ph + (phone ? 30 : 22), mid = vw / 2;
  if (t > done - .1 && heard !== 'truth') { heard = 'truth'; sound.truth(); say(`${h.truth} ${h.bad} ${h.good} The surveyor says it is worth ${k$(L.worth)}.`); }
  if (t < done - .3) fade(g, clamp(t * 3) * (1 - clamp((t - done + .7) * 3)), () => phone ? split(`“${L.lines[0]}”`, vw - 40, 20, false, true).forEach((r, i) => text(r, mid, b + 24 + i * 26, 20, { align: 'center', lean: true, color: '#e9dcc4' })) : text(`“${L.lines[0]}”`, mid, b + 46, 27, { align: 'center', lean: true, color: '#e9dcc4', w: vw - 120 }));
  fade(g, a, () => {
    if (phone) {
      let c = b; for (const r of split(h.truth, vw - 36, 26, true)) { text(r, mid, c + 24, 26, { align: 'center', bold: true, color: '#fffaf0' }); c += 32; }
      fade(g, clamp((t - done - .5) * 3), () => { c += 10; for (const q of [h.bad, h.good, `The surveyor says it is worth ${k$(L.worth)}.`]) { text(q, mid, c + 16, 16, { align: 'center', color: '#e9dcc4', w: vw - 32 }); c += 25; } });
    } else {
      text(h.truth, mid, b + 34, 36, { align: 'center', bold: true, color: '#fffaf0', w: vw - 80 });
      fade(g, clamp((t - done - .5) * 3), () => { text(`${h.bad} ${h.good}`, mid, b + 66, 19, { align: 'center', color: '#e9dcc4', w: vw - 80 }); text(`The surveyor says it is worth ${k$(L.worth)}.`, mid, b + 93, 19, { align: 'center', color: '#f3c64e' }); });
    }
  });
  if (t > done) button('Back to the listing', mid - 115, vh - (phone ? 70 : 52), 230, phone ? 50 : 42, () => go('listing'), { size: 18 });
  else button('', 0, 0, vw, vh, () => { began = clock() - done - 1; }, { bare: true, say: 'Skip ahead' });
}

// ---------- posting an offer ----------
const POST = 1.9;
function post(price) {
  const i = sel;
  if (!act('offer', i, price)) return;
  sound.wake(); sound.post(); reply = { ...st.offers.at(-1), heard: false }; go('offer');
}
function offered() {
  const L = ed.listings[sel], t = clock() - began, mid = vw / 2, yes = reply.verdict === 'yes' || reply.verdict === 'glee';
  const [x, y, w, h] = photo(false), px = x + w / 2, py = y + h * .62;
  g.fillStyle = `rgba(44,34,48,${.74 * clamp(t * 4)})`; g.fillRect(0, 0, vw, vh);
  const q = ease(t / 1.05), knock = t > .85 && t < 1.25 ? sin(t * 70) * 4 : 0;
  g.save(); g.translate(knock, 0); if (known(sel)) print(sel, true, x, y, w, h); else print(sel, false, x, y, w, h); box(g, null, x, y, w, h, 0, 3); g.restore();
  const flying = () => t < 1.15 && envelope(mix(mid, px, q), mix(vh - 90, py, q), mix(phone ? 3.4 : 5, .8, q), true, sin(t * 7) * .2 * (1 - q));
  if (t < POST) { text(phone ? 'Posting your offer' : `You offer ${k$(reply.price)}`, phone ? mid : x + w + (vw - x - w) / 2, phone ? y + h + 60 : vh * .42, phone ? 22 : 30, { align: 'center', bold: true, color: '#fffaf0' }); if (phone) text(k$(reply.price), mid, y + h + 104, 36, { align: 'center', bold: true, color: '#f3c64e' }); flying(); button('', 0, 0, vw, vh, () => { began = clock() - POST; }, { bare: true, say: 'Skip ahead' }); return; }
  if (!reply.heard) { reply.heard = true; if (yes) sound.yes(); else sound.no(); }
  const a = ease((t - POST) * 5), cw = phone ? vw - 28 : 520, ch = phone ? 264 : 268, cx = phone ? 14 : min(vw - cw - 30, x + w - 60), cy = phone ? y + h - 20 : vh / 2 - ch / 2;
  const left = OFFERS - st.offers.length, over = L.asking, head = yes ? (reply.verdict === 'glee' ? '“Yes! Yes. I mean, yes.”' : '“All right. Done.”') : REFUSAL[reply.verdict][0];
  const body = yes ? (reply.verdict === 'glee' ? `They said yes before you finished the number. The house is yours for ${k$(reply.price)}.` : `You shake hands on ${k$(reply.price)}. They hand you the keys${known(sel) ? '.' : ', and leave surprisingly fast.'}`) : REFUSAL[reply.verdict][1] + (left > 0 ? ` You have ${left} offer${left > 1 ? 's' : ''} left.` : ' That was your last offer. You can still pay somebody’s full asking price.');
  at(g, cx + cw / 2, cy + ch / 2, () => {
    shape(g, '#fffaf0', phone ? `M-26 ${-ch / 2 + 4} L0 ${-ch / 2 - 30} L26 ${-ch / 2 + 4} Z` : `M${-cw / 2 + 4} -30 L${-cw / 2 - 42} 6 L${-cw / 2 + 4} 30 Z`, 3); box(g, '#fffaf0', -cw / 2, -ch / 2, cw, ch, 14, 3); if (phone) box(g, '#fffaf0', -24, -ch / 2 - 1, 48, 6, 0, 0); else box(g, '#fffaf0', -cw / 2 - 1, -28, 6, 56, 0, 0);
  }, 0, .9 + a * .1);
  const e = para(head, cx + 26, cy + 24, cw - 52 - (yes ? 60 : 0), phone ? 25 : 33, { bold: true, color: yes ? GREEN : RED, rows: 2 });
  para(body, cx + 26, e + 12, cw - (yes ? 100 : 52), phone ? 17 : 21, { rows: 5 });
  if (yes) { at(g, cx + cw - 46, cy + 30 + abs(sin(t * 3)) * -5, () => { dot(g, '#f3c64e', 0, 0, 15, 3); dot(g, '#fffaf0', 0, 0, 6, 2.4); shape(g, '#f3c64e', 'M-4 14 L-4 48 L4 48 L4 42 L13 42 L13 34 L4 34 L4 14 Z', 2.6); }, sin(t * 3) * .2); }
  button(yes ? 'Move in' : 'Back to the listing', cx + 26, cy + ch - 76, cw - 52, 50, yes ? startYear : () => go('listing'), { size: 19, fill: yes ? GREEN : RED });
  say(`${head} ${body}`);
}

// ---------- your first year ----------
const INTRO = 2.6, LENGTH = 5;
function startYear() { sel = st.home.i; season = -1; heard = ''; sound.wake(); sound.bell(); go('year'); }
function weather(s, t, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (s === 1) { const f = g.createLinearGradient(x, y, x + w, y + h); f.addColorStop(0, 'rgba(255,214,110,.3)'); f.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = f; g.fillRect(x, y, w, h); } else for (let i = 0; i < (s === 3 ? 60 : 24); i++) {
    const q = (hash(i) + t * (s === 3 ? .12 : .09) * (1 + hash(i + 2))) % 1, a = x + ((hash(i + 30) * w * 1.2 + t * (s === 2 ? 60 : 24) + sin(t * 1.5 + i) * 18) % (w * 1.1)) - w * .05, b = y - 10 + q * (h + 20);
    if (s === 3) dot(g, '#fff', a, b, 2 + hash(i + 7) * 3, 0); else at(g, a, b, () => oval(g, s ? ['#d9783a', '#e0a13f', '#b8503a'][i % 3] : ['#ffc4d4', '#fff0f4'][i % 2], 0, 0, s ? 8 : 5.4, s ? 4.4 : 3.6, 0, s ? 1.4 : 0), t * 2 + i);
  }
  g.restore();
}
function year() {
  const L = ed.listings[sel], h = homes[L.k], sc = scenes[L.k], t = clock() - began, at_ = (t - INTRO) / LENGTH, s = min(3, floor(at_)), p = clamp(at_ - s);
  if (at_ >= 4) { if (!st.done) act('year'); sound.bell(); go('result'); return result(); }
  const box_ = phone ? [0, 0, vw, vh - 318] : [0, 0, vw, vh - 132], cut = ease((t - .9) / 1.3), cam = inside(sc.live, box_[2], box_[3]);
  const [what, sum] = s >= 0 ? h.year[s] : ['', 0];
  show(g, L.k, { t: clock(), look: L.look, cut, live: true, s: max(0, s), p: s < 0 ? 0 : p, good: sum > 0, you }, cam, ...box_);
  if (s >= 0 && !sc.indoors) fade(g, min(1, p * 8, (1 - p) * 8), () => weather(s, clock(), ...box_));
  if (s !== season) { season = s; if (s >= 0) { sound.season(s, LENGTH * .9); say(`${SEASONS[s]}. ${what} ${cash(sum, true)}.`); } heard = ''; }
  if (s >= 0 && p > .3 && heard !== 'sum') { heard = 'sum'; if (sum > 0) sound.perk(); else sound.bill(); }
  // the paper below
  const y = box_[3]; g.fillStyle = PAPER; g.fillRect(0, y, vw, vh - y); rule(0, y, vw, 4);
  let run = 0; for (let i = 0; i <= s; i++) if (i < s || p > .3) run += h.year[i][1];
  const pop = (x, b, size) => at(g, x, b, () => text(cash(sum, true), 0, 0, size, { align: 'right', bold: true, color: sum > 0 ? GREEN : RED }), 0, 1 + .35 * (1 - ease((p - .3) * 9)));
  if (phone) {
    if (s < 0) { para('You get the keys.', 18, y + 26, vw - 36, 28, { bold: true }); para(h.truth, 18, y + 72, vw - 36, 19, { rows: 2 }); } else for (let i = 0; i <= s; i++) {
      const b = y + 14 + i * 64, d = h.year[i][1], a = i < s ? 1 : ease(p * 6);
      fade(g, a * (i < s ? .62 : 1), () => { text(SEASONS[i], 16, b + 15, 14, { bold: true, color: SOFT }); para(h.year[i][0], 16, b + 19, vw - 130, 15.5, { rows: 2, lh: 1.2 }); });
      if (i < s) text(cash(d, true), vw - 16, b + 36, 18, { align: 'right', bold: true, color: d > 0 ? GREEN : RED }); else if (p > .3) pop(vw - 16, b + 38, 22);
    }
    if (s >= 0) { rule(16, vh - 44, vw - 32, 1.4); text('So far this year', 16, vh - 18, 16, { bold: true }); text(cash(run, true), vw - 92, vh - 18, 18, { align: 'right', bold: true, color: run < 0 ? RED : GREEN }); }
  } else if (s < 0) { text('You get the keys.', 48, y + 56, 34, { bold: true }); text(h.truth, 48, y + 92, 22, { color: SOFT }); } else {
    fade(g, ease(p * 6), () => { text(SEASONS[s], 48, y + 40, 20, { bold: true, color: SOFT }); para(what, 48, y + 50, vw - 48 - 420, 28, { bold: true, rows: 2, lh: 1.16 }); });
    if (p > .3) pop(vw - 200, y + 76, 44);
    text(`So far this year ${cash(run, true)}`, vw - 200, y + 108, 16, { align: 'right', color: SOFT });
  }
  for (let i = 0; i < 4; i++) { const w = phone ? 54 : 90, x = (phone ? 14 : 30) + i * (w + 8); box(g, 'rgba(255,250,240,.75)', x, phone ? 14 : 26, w, 9, 4, 2); const f = s < 0 ? 0 : i < s ? 1 : i === s ? p : 0; if (f > .08) box(g, '#f3c64e', x, phone ? 14 : 26, w * f, 9, 4, 2); }
  const skip = () => { began = clock() - INTRO - (s + 1) * LENGTH; };
  button('', 0, 0, vw, y, skip, { bare: true, say: s < 3 ? 'Skip to the next season' : 'Finish the year' });
  if (phone) button('Skip', vw - 76, vh - 40, 64, 32, skip, { quiet: true, size: 14 }); else button('Skip', vw - 150, y + 40, 104, 48, skip, { quiet: true, size: 17 });
}

// ---------- after you move in ----------
const neighbours = (i) => (street[n] || []).filter((r) => r.i === i && !r.mine);
// Where everyone's price landed, on one line.
function strip(i, x, y, w, h) {
  const L = ed.listings[i], mine = st.home?.i === i ? st.home.price : 0, all = neighbours(i), top = min(BUDGET, L.asking);
  const lo = min(L.reserve, mine || 999) - 3, hi = max(top, mine, L.reserve + 4) + 3, px = (v) => x + 14 + (w - 28) * (v - lo) / (hi - lo), b = y + h - 24;
  line(g, INK, `M${x} ${b} L${x + w} ${b}`, 3);
  const mark = (v, s, align) => { line(g, INK, `M${px(v)} ${b - 5} L${px(v)} ${b + 6}`, 3); text(s, align === 'left' ? px(v) - 4 : px(v) + 4, b + 20, phone ? 11.5 : 14, { align, color: SOFT }); };
  mark(L.reserve, `Lowest they would take, ${k$(L.reserve)}`, 'left'); if (top - L.reserve > (phone ? 14 : 5)) mark(top, L.asking > BUDGET ? `Your limit` : phone ? `Asking` : `Asking, ${k$(L.asking)}`, 'right');
  const heap = new Map(), labels = [], pin = (r, me) => {
    const c = heap.get(r.price) || 0, a = px(r.price), q = b - 5 - c * 13; heap.set(r.price, c + 1); if (c > 2 && !me) return;
    at(g, a, q, () => shape(g, me ? RED : ['#6f8fd0', '#5f9a5b', '#f6b73c', '#c86aa8'][abs(r.price * 7 + c) % 4], 'M-8 0 L-8 -10 L-11 -10 L0 -20 L11 -10 L8 -10 L8 0 Z', 2), 0, me ? 1.35 : 1); labels.push({ a, s: me ? `You, ${k$(r.price)}` : `${r.name}, ${k$(r.price)}`, me, r });
  };
  if (mine) pin({ price: mine, name: 'You' }, true); for (const r of all) pin(r, false);
  // names for you, the extremes, and whoever else fits
  labels.sort((p, q) => (q.me - p.me) || (abs(q.r.price - (mine || L.reserve)) - abs(p.r.price - (mine || L.reserve))));
  const put = [], size = phone ? 12 : 15; for (const l of labels) { const lw = wide(l.s, size, l.me), cx = clamp(l.a, x + lw / 2, x + w - lw / 2); for (let row = 0; row < (h > 90 ? 2 : 1); row++) { const ly = b - 54 - row * 17; if (put.some((o) => o.ly === ly && abs(o.cx - cx) < (o.lw + lw) / 2 + 10)) continue; put.push({ cx, lw, ly }); text(l.s, cx, ly, size, { align: 'center', bold: l.me, color: l.me ? RED : INK }); break; } }
}
function gossip(i) {
  const L = ed.listings[i], all = neighbours(i), noun = homes[L.k].noun, mine = st.home?.i === i ? st.home.price : 0;
  if (!all.length) return mine ? 'Nobody else has bought this one yet. You are the whole street.' : 'Nobody has bought this one yet.';
  const top = all.reduce((a, r) => (r.price > a.price ? r : a)), low = all.reduce((a, r) => (r.price < a.price ? r : a));
  if (!mine) return all.length > 1 ? `${all.length} people bought this one. ${top.name} paid the most.` : `${top.name} bought this one.`;
  if (top.price > mine) return `${top.name} paid ${k$(top.price - mine)} more for the exact same ${noun}.`;
  if (low.price < mine) return `${low.name} paid ${k$(mine - low.price)} less for the exact same ${noun}. Try not to think about it.`;
  return `${all.length === 1 ? `${top.name} paid` : 'Everyone paid'} exactly what you did for the same ${noun}.`;
}
function ledger(x, y, w, lh, size) {
  const r = sums(ed, st.home), rows = [['Worth now', r.worth], ['Unexpected advantages', r.perks], ['Bills', r.bills], ['What you paid', -r.paid]];
  rows.forEach(([a, d], i) => { text(a, x, y + size + i * lh, size); text(cash(d, i > 0), x + w, y + size + i * lh, size, { align: 'right', color: d < 0 ? RED : i ? GREEN : INK }); });
  const b = y + rows.length * lh + 4; rule(x, b, w, 2.4); text(r.line >= 0 ? 'You are up' : 'You are down', x, b + size * 1.75, size * 1.3, { bold: true }); text(cash(abs(r.line)), x + w, b + size * 1.85, size * 1.75, { align: 'right', bold: true, color: r.line >= 0 ? GREEN : RED });
  return b + size * 2.1;
}
function result() {
  const i = st.home.i, L = ed.listings[i], h = homes[L.k], r = sums(ed, st.home), head = `Local person buys ${h.headline}`;
  const spare = r.spare ? `The seller would have taken ${k$(L.reserve)}.` : 'That was the lowest price they would have taken.';
  const look = (j) => { sel = j; sound.paper(); cameFrom = 'result'; go('peek'); };
  const others = ed.listings.map((_, j) => j).filter((j) => j !== i), mini = (x, y, w) => {
    const gap = phone ? 8 : 14, tw = (w - gap * 4) / 5, th = phone ? min(54, tw / 1.35) : min(tw / 1.5, vh - y - 34);
    others.forEach((j, q) => { const a = x + q * (tw + gap), c = neighbours(j).length, over = button('', a, y, tw, th + 22, () => look(j), { bare: true, say: `See what the ${ed.listings[j].title} really was` }); print(j, true, a, y, tw, th); box(g, null, a, y, tw, th, 0, over ? 4 : 2.2); text(c ? `${c} sold` : 'Unsold', a + tw / 2, y + th + (phone ? 14 : 18), phone ? 11.5 : 14, { align: 'center', color: SOFT }); });
  };
  const next = (x, y, w, bh) => {
    const gap = 10, two = n < today;
    if (older()) button(n === today ? 'Try yesterday’s paper' : 'Try an older paper', x, y, two ? (w - gap) * .6 : w, bh, () => open(n - 1), { size: phone ? 16 : 18 });
    if (two) button('Today’s paper', older() ? x + (w - gap) * .6 + gap : x, y, older() ? (w - gap) * .4 : w, bh, () => open(today), { quiet: true, size: phone ? 15 : 17 });
  };
  if (phone) {
    speaker(vw - 24, 24); text(when(), 16, 29, 13, { color: SOFT }); rule(14, 42, vw - 28, 2);
    let b = para(head, 16, 50, vw - 32, 23, { bold: true, rows: 2, lh: 1.14 }) + 6; const ph = clamp(vh - 608, 130, 230);
    show(g, L.k, { t: clock(), look: L.look }, [480, 320, 960], 16, b, vw - 32, ph); box(g, null, 16, b, vw - 32, ph, 0, 2.6); b += ph + 8;
    b = ledger(16, b, vw - 32, 21, 15.5) + 6; text(spare, 16, b + 13, 13.5, { color: SOFT, w: vw - 32 }); b += 24; rule(16, b, vw - 32, 1.2, RULE);
    b = para(gossip(i), 16, b + 7, vw - 32, 14.5, { bold: true, rows: 2, lh: 1.2 }); strip(i, 16, b + 10, vw - 32, 84); b += 98;
    mini(16, max(b, vh - 138), vw - 32); next(16, vh - 58, vw - 32, 44);
  } else {
    text(when(), 40, 36, 16, { color: SOFT }); speaker(vw - 52, 32); rule(36, 50, vw - 72, 3); text(head, 40, 96, 38, { bold: true, w: vw - 80 });
    const pw = min(600, (vw - 120) * .55), ph = vh - 780 + 322; show(g, L.k, { t: clock(), look: L.look }, [480, 320, 960], 40, 116, pw, ph); box(g, null, 40, 116, pw, ph, 0, 3);
    const lx = 40 + pw + 44, lw = vw - lx - 44; const b = ledger(lx, 118, lw, 35, 21); para(spare, lx, b + 14, lw, 18, { color: SOFT, rows: 2 }); next(lx, 116 + ph - 54, lw, 50);
    const sy = 116 + ph + 22; rule(40, sy, vw - 80, 1.2, RULE); text(gossip(i), 40, sy + 32, 22, { bold: true, w: vw - 80 }); strip(i, 40, sy + 48, vw - 80, 104);
    const my = vh - 138; text('What the others', 40, my + 34, 19, { bold: true }); text('turned out to be', 40, my + 58, 19, { bold: true }); mini(222, my, vw - 262);
  }
  pageText.textContent = `${head}. You paid ${k$(st.home.price)}. ${spare} ${r.line >= 0 ? 'You are up' : 'You are down'} ${cash(abs(r.line))} after a year. ${gossip(i)}`;
}
function peek() {
  g.fillStyle = PAPER; g.fillRect(0, 0, vw, vh);
  const L = ed.listings[sel], h = homes[L.k], m = phone ? 14 : 40, top = phone ? 50 : 82, ph = min((vw - m * 2) / 1.5, vh - top - (phone ? 330 : 250)), w = ph * 1.5, x = (vw - w) / 2;
  back('Your house', 'result'); show(g, L.k, { t: clock(), look: L.look }, [480, 320, 960], x, top, w, ph); box(g, null, x, top, w, ph, 0, 3);
  const a = phone ? 16 : x, aw = vw - a * 2; let b = para(h.truth, a, top + ph + 14, aw, phone ? 22 : 30, { bold: true, rows: 2, lh: 1.15 });
  b = para(`“${L.lines[0]}”`, a, b + 4, aw, phone ? 15 : 19, { lean: true, color: SOFT, rows: 2 }); text(gossip(sel), a, b + (phone ? 28 : 30), phone ? 15 : 19, { bold: true, w: aw }); strip(sel, a, b + (phone ? 40 : 34), aw, phone ? 96 : 100);
  pageText.textContent = `${L.title}. ${h.truth} ${gossip(sel)}`;
}

// ---------- every frame ----------
const VIEWS = { paper, listing, reveal: revealed, offer: offered, year, result, peek }, MOVING = new Set(['reveal', 'offer', 'year', 'result', 'peek']);
let pool = [], shown = '';
function sync() { // the same buttons, for keyboards and screen readers
  const key = buttons.map((b) => b.label + !!b.off).join('|');
  if (key !== shown) {
    shown = key;
    buttons.forEach((b, i) => {
      let el = pool[i];
      if (!el) { el = pool[i] = document.createElement('button'); el.onfocus = () => { focused = i; dirty = true; }; el.onblur = () => { if (focused === i) { focused = -1; dirty = true; } }; el.onclick = () => { const q = buttons[i]; if (q && !q.off) { sound.wake(); dirty = true; q.run(); } }; actions.append(el); }
      el.textContent = b.label; el.disabled = !!b.off; el.hidden = false;
    });
    for (let i = buttons.length; i < pool.length; i++) pool[i].hidden = true;
  }
}
function draw() {
  buttons = []; slider = null;
  g.setTransform(u * ratio, 0, 0, u * ratio, 0, 0);
  g.fillStyle = PAPER; g.fillRect(0, 0, vw, vh);
  VIEWS[view]();
  if (toastText && clock() < toastUntil) { const s = phone ? 15 : 18, w = min(vw - 24, wide(toastText, s, true) + 44), rows = split(toastText, w - 32, s, true), h = rows.length * s * 1.3 + 22; box(g, DARK, (vw - w) / 2, phone ? 12 : 18, w, h, 10, 2.4, '#fffaf0'); rows.forEach((r, i) => text(r, vw / 2, (phone ? 12 : 18) + 12 + s + i * s * 1.3, s, { align: 'center', bold: true, color: '#fffaf0' })); }
  if (taken) { buttons = []; g.fillStyle = 'rgba(246,238,220,.94)'; g.fillRect(0, 0, vw, vh); text('You are house hunting in another tab.', vw / 2, vh / 2 - 20, phone ? 19 : 28, { align: 'center', bold: true, w: vw - 30 }); button('Carry on here', vw / 2 - 110, vh / 2 + 10, 220, 50, () => { taken = false; link.takeBack(); }); }
  sync();
}
function frame() {
  requestAnimationFrame(frame);
  const living = MOVING.has(view) || (view === 'listing' && known(sel)) || (toastText && clock() < toastUntil + .2);
  if (!dirty && !living) return;
  dirty = false;
  try { draw(); } catch (err) { console.error(err); g.setTransform(1, 0, 0, 1, 0, 0); if (globalThis.TESTING) throw err; }
}

// ---------- fingers, mice and keys ----------
const spot = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / u, (e.clientY - r.top) / u]; };
const under = (x, y) => buttons.findLastIndex((b) => !b.off && x >= b.x && y >= b.y && x <= b.x + b.w && y <= b.y + b.h);
canvas.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  const [x, y] = spot(e); sound.wake(); focused = -1; dirty = true;
  if (slider && !taken && x >= slider.x - 20 && x <= slider.x + slider.w + 20 && y >= slider.y && y <= slider.y + slider.h) { held = { slide: true }; slider.set((x - slider.x) / slider.w); } else held = { i: under(x, y) };
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', (e) => {
  const [x, y] = spot(e);
  if (held?.slide) { if (slider) slider.set((x - slider.x) / slider.w); return; }
  const h = e.pointerType === 'touch' ? -1 : under(x, y);
  if (h !== hover) { hover = h; dirty = true; }
  canvas.style.cursor = h >= 0 || (slider && x >= slider.x && x <= slider.x + slider.w && y >= slider.y && y <= slider.y + slider.h) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerup', (e) => {
  const was = held, [x, y] = spot(e); held = null; dirty = true;
  if (was && !was.slide && was.i >= 0 && was.i === under(x, y)) { hover = -1; buttons[was.i].run(); }
});
canvas.addEventListener('pointercancel', () => { held = null; dirty = true; });
window.addEventListener('keydown', (e) => {
  if (taken || e.ctrlKey || e.metaKey || e.altKey) return;
  const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
  if (d && slider) { const L = priceOf(sel) + d * (e.shiftKey ? 5 : 1); prices[sel] = clamp(L, bottom(sel), ceiling(sel)); say(k$(prices[sel])); dirty = true; e.preventDefault(); } else if (e.key === 'Escape') { if (view === 'listing') go('paper'); else if (view === 'peek') go('result'); else if (view === 'reveal') go('listing'); } else if (e.key === 'm' || e.key === 'M') { sound.toggle(); dirty = true; }
});
window.addEventListener('resize', resize);

you = { coat: ['#e5533d', '#3f8f8a', '#6f5fb0', '#d98a2b'][floor(Math.random() * 4)], skin: floor(Math.random() * 3), hair: ['#4a2c2a', '#2c2230', '#c98d5a', '#d8d2cc'][floor(Math.random() * 4)] };
st = play(ed, logOf(n));
if (st.done) view = 'result';
began = clock();
resize();
link = new Link(onWire);
requestAnimationFrame(frame);
