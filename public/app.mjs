// The evening: find a seat, watch a stranger, go behind the sheet, tell your own.
import { RATE, SECONDS, TICKS, CAMP, Audience, Fire, Player, Recorder, between, cast, clamp, dayOf, ground, held, tally, titleOf } from './stage.mjs';
import { PROPS, listed, props as shapes } from './props.mjs';
import * as art from './art.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const $ = (id) => document.getElementById(id), canvas = $('c'), g = canvas.getContext('2d'), TAU = Math.PI * 2;
const read = (k) => { try { return JSON.parse(localStorage.getItem('badger-' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('badger-' + k, JSON.stringify(v)); } catch {} };
const sound = new Sound();
sound.mute(!!read('mute'));

let l, dpr = 1, wood, woodKey = '', now = 0, before = 0, since = 0, lastFault = -9;
let view = 'camp', night = { date: dayOf(), title: titleOf(dayOf()), count: 0, opener: null, shows: [], mine: [] };
let player = null, spans = [], holding = false, wide = [], myWide = 0, waiting = 0, campTurn = 0, page = 0;
let kit = [], hands = [], fire = new Fire(), listener = null, rec = null, twigAsked = false, twigTick = -9, tossed = [], tried = {}, picked = 0, beat = 0, clock = 0;
let result = null, pinned = '', lastShow = null, toast = null, hits = [], pressed = null, access = '', graph = null, fade = 0;
const pointers = new Map(), keys = new Set();
const title = () => night.title, plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const pitted = (v = view) => ['pit', 'ready', 'show', 'end'].includes(v);
const focused = () => document.activeElement?.dataset?.id;

function go(to, words = '') {
  if (pitted(to) !== pitted()) fade = 1;
  view = to; since = now;
  pointers.clear(); holding = false; keys.clear();
  if (words) $('status').textContent = words;
  size();
}
function say(words, long = 3.6) { toast = { words, until: now + long }; $('status').textContent = words; }

// ---------- the line to the camp ----------
const link = new Link((m) => {
  if (m.t === 'night') night = m;
  if (m.t === 'show' && waiting) { waiting = 0; watch(m.show); }
  if (m.t === 'pinned') pinned = m.id ? 'Your story is up. Strangers will find it tonight.' : 'The camp couldn’t keep this one, but the animals saw it.';
  if (m.t === 'eyes') say(m.wide ? `${m.name} watched your story, wide-eyed.` : `${m.name} just watched your story.`);
  if (m.t === 'reward' && m.granted) say(m.kind === 'vote' ? 'You earned a vote.' : 'You earned an idea.', 4.5);
  if (m.t === 'taken') say('The camp is open in another tab.', 9);
});

// ---------- in the audience ----------
function ask(m) {
  if (waiting) return;
  waiting = now + 3;
  if (!link.send(m)) { waiting = 0; watch(null); }
}
function watch(show) {
  // No stranger has a story you haven't seen? Then somebody from the camp fills in.
  show ||= { ...CAMP[campTurn++ % CAMP.length], title: title(), watchers: [], camp: true };
  player = new Player(show); spans = []; myWide = 0; clock = 0; wide = show.watchers.map(() => 0);
  graph = null;
  if (show.mine) {
    graph = Array(TICKS / 5).fill(0);
    for (const e of show.watchers) for (let i = 0; i < e.spans.length; i += 2) for (let b = Math.floor(e.spans[i] / 5); b < Math.min(graph.length, e.spans[i + 1] / 5); b++) graph[b]++;
  }
  go('card', `${show.title}, told by ${show.name}, with ${listed(show.props)}`);
}
function hold(on) {
  if (!player || view !== 'watch' || player.show.mine || on === holding || (on && (player.done || spans.length >= 120))) return;
  if (on) { spans.push(player.tick); try { navigator.vibrate?.(8); } catch {} } else spans.push(Math.max(spans.at(-1) + 1, player.tick));
  holding = on;
}
function seek(u) {
  player = new Player(player.show);
  while (player.tick < Math.floor(u * (TICKS - 2))) player.step();
  clock = player.tick / RATE;
}
function finishWatching() {
  hold(false);
  if (!player.show.mine && !player.show.camp) link.send({ t: 'react', id: player.show.id, spans });
  sound.hit('claps');
  go('after', 'The story is over.');
}

// ---------- behind the sheet ----------
function backstage() {
  const bag = [...PROPS];
  kit = [0, 1, 2].map(() => bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
  hands = kit.map(() => ({ ...ground(), lift: 0, k: 1, px: 0, py: 0 }));
  fire = new Fire(); listener = null; rec = null; tossed = []; twigAsked = false; twigTick = -9; beat = 0; clock = 0; picked = 0;
  tried = read('told') ? { all: 1 } : {};
  go('pit', `Backstage. You have ${listed(kit)}.`);
}
// Whoever is already holding something keeps hold of it when the curtain goes up.
function carryOn(to, words) { const kept = [...pointers]; go(to, words); for (const [k, p] of kept) pointers.set(k, p); }
function raise() { listener = new Audience(); carryOn('ready', title()); }
function begin() {
  fire = new Fire(); listener = new Audience(); rec = new Recorder(kit); clock = 0; beat = 0; twigTick = -9; twigAsked = false; tossed = [];
  link.send({ t: 'begin' });
  carryOn('show', 'Thirty seconds. Go.');
}
function end() {
  result = tally(listener);
  lastShow = { ...rec.show, id: 'last', name: 'you', title: title(), watchers: [], mine: true };
  pinned = '';
  if (!link.send({ t: 'tell', date: night.date, ...rec.show })) pinned = 'The camp is out of reach, so only the animals saw this one.';
  save('told', 1);
  sound.hit('claps');
  go('end');
}
// A prop fresh off the ground rises into the light instead of jumping there.
const live = () => hands.map((h) => { const e = h.lift * h.lift * (3 - 2 * h.lift); return h.z < 0 ? ground() : { x: h.x, z: h.z * e, y: h.y - (1 - e) * .5, a: h.a }; });
function toss() {
  if (!['pit', 'show', 'ready'].includes(view) || twigAsked) return;
  twigAsked = true; tried.twig = 1;
  const { x, y } = twigPile();
  tossed.push({ at: now, x, y });
  if (tossed.length > 8) tossed.shift();
  sound.hit('twig');
}
const twigPile = () => ({ x: l.w / 2 + Math.min(130 * l.size, l.w / 2 - 56 * l.size), y: l.h - 46 * l.size, r: 46 * l.size });
const slot = (i) => { const gap = Math.min(66 * l.size, (l.w / 2 - 54 * l.size) / 3); return [l.w / 2 - 54 * l.size - gap * (2.5 - i), l.h - 40 * l.size]; };
const place = (h, i) => (h.z < 0 ? (h.held ? [h.px, h.py] : slot(i)) : [clamp(l.sheet.cx + h.x * l.sheet.w / 2, 22, l.w - 22), l.top + h.z * (l.floor - l.top)]);
const big = (h) => (h.z < 0 ? Math.min(l.prop, 24 * l.size) : l.prop * (.8 + .4 * h.z));
function knob(h, i) { const [x, y] = place(h, i), d = big(h) + 27 * l.size; return [x - Math.sin(h.a) * d * h.k, y + Math.cos(h.a) * d * h.k]; }
function put(h, x, y) {
  h.px = x; h.py = y;
  if (y > l.floor + 30 * l.size) { h.z = -1; h.lift = 0; return; }
  h.x = clamp((x - l.sheet.cx) / (l.sheet.w / 2), -1.3, 1.3);
  h.z = clamp((y - l.top) / (l.floor - l.top));
}
function grab(id, x, y) {
  const pile = twigPile(), near = (a, b) => Math.hypot(x - a, y - b);
  let best = null;
  const offer = (kind, i, d) => { if (!best || d < best.d) best = { kind, i, d }; };
  hands.forEach((h, i) => { const d = h.z < 0 ? Infinity : near(...knob(h, i)); if (d < 25 * l.size + 4) offer('rod', i, d); });
  if (!best && near(pile.x, pile.y) < pile.r) { pointers.set(id, { kind: 'twig' }); return toss(); }
  if (!best) hands.forEach((h, i) => { const d = near(...place(h, i)); if (d < Math.max(26, big(h) * 1.25)) offer('prop', i, d); });
  if (!best && y < l.sheet.bottom && y > l.sheet.y) live().forEach((p, i) => {
    const c = cast(p);
    if (c && near(l.sheet.cx + c.x * l.sheet.h, l.sheet.y + c.y * l.sheet.h) < c.r * l.sheet.h * 1.1) offer('shade', i, c.r);
  });
  if (!best) return;
  const { kind, i } = best, h = hands[i], [px, py] = place(h, i), other = [...pointers.values()].find((p) => p.i === i && p.kind === 'prop');
  picked = i;
  sound.hit('pick');
  if (kind === 'prop' && other) return pointers.set(id, { kind: 'twist', i, other, a: Math.atan2(y - other.y, x - other.x) - h.a, x, y });
  pointers.set(id, { kind, i, dx: px - x, dy: py - y, x, y });
  if (kind === 'prop') { h.held = true; h.px = px; h.py = py; }
}
function drag(p, x, y) {
  const h = hands[p.i];
  if (!h) return;
  if (p.kind === 'prop') { put(h, x + p.dx, y + p.dy); if (h.z >= 0 && h.z < .8) tried.drag = 1; if (tried.drag && h.z > .62) tried.near = 1; }
  if (p.kind === 'rod') { const [cx, cy] = place(h, p.i); h.a = Math.atan2(y - cy, x - cx) - Math.PI / 2 + (h.k < 0 ? Math.PI : 0); tried.turn = 1; }
  if (p.kind === 'twist') { h.a = Math.atan2(y - p.other.y, x - p.other.x) - p.a; tried.turn = 1; }
  if (p.kind === 'shade' && h.z >= 0) {
    h.x = clamp(h.x + (x - p.x) / (l.sheet.w / 2) / (1 + .9 * h.z), -1.3, 1.3);
    h.y = clamp(h.y - (y - p.y) / l.sheet.h, -1, 1);
    tried.lift = 1;
  }
  p.x = x; p.y = y;
}
function drop(id) {
  const p = pointers.get(id);
  pointers.delete(id);
  if (p?.kind === 'prop' && hands[p.i]) hands[p.i].held = false;
}

// ---------- fingers and keys ----------
const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const over = (b, x, y, m = 0) => x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); canvas.focus?.({ preventScroll: true });
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  sound.start();
  const [x, y] = at(e), b = hits.findLast((h) => over(h, x, y));
  if (b?.id === 'graph') { pointers.set(e.pointerId, { kind: 'graph' }); return seek(clamp((x - b.x) / b.w)); }
  if (b) { pressed = { id: b.id, pointer: e.pointerId }; return; }
  if (view === 'watch') { pointers.set(e.pointerId, { kind: 'hold' }); hold(true); } else if (pitted() && view !== 'end') grab(e.pointerId, x, y);
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId), [x, y] = at(e);
  if (p?.kind === 'graph') { const b = hits.find((h) => h.id === 'graph'); if (b) seek(clamp((x - b.x) / b.w)); } else if (p) drag(p, x, y);
});
function up(e, cancelled) {
  if (pressed?.pointer === e.pointerId) {
    const b = hits.find((h) => h.id === pressed.id);
    pressed = null;
    if (!cancelled && b && over(b, ...at(e), 12)) { sound.hit('tap'); b.fn(); }
  }
  drop(e.pointerId);
  if (view === 'watch' && ![...pointers.values()].some((p) => p.kind === 'hold')) hold(false);
}
canvas.addEventListener('pointerup', (e) => up(e));
canvas.addEventListener('pointercancel', (e) => up(e, true));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  const h = pitted() && view !== 'end' && hands[picked];
  if (!h) return;
  e.preventDefault();
  h.a += clamp(e.deltaY, -60, 60) * .004; tried.turn = 1;
}, { passive: false });
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = String(e.key).toLowerCase();
  sound.start();
  if (focused() && (k === ' ' || k === 'enter')) return; // the button answers for itself
  if (k.startsWith('arrow') || k === ' ') e.preventDefault();
  if (e.repeat) return;
  if (k === 'm') return mute();
  if (k === 'escape') return hits.find((h) => h.id === 'back')?.fn();
  if (k === 'enter') return hits.find((h) => h.primary)?.fn();
  if (view === 'watch' && k === ' ') return hold(true);
  if (!pitted() || view === 'end') return;
  if (['1', '2', '3'].includes(k)) { picked = k - 1; const h = hands[picked]; if (h.z < 0) Object.assign(h, { x: 0, z: .15, lift: 0 }); return sound.hit('pick'); }
  if (k === ' ') return toss();
  keys.add(k);
});
window.addEventListener('keyup', (e) => { const k = String(e.key).toLowerCase(); keys.delete(k); if (k === ' ') hold(false); });
window.addEventListener('blur', () => { keys.clear(); pointers.clear(); for (const h of hands) h.held = false; hold(false); pressed = null; });
function steer(dt) {
  const h = hands[picked], is = (k) => (keys.has(k) ? 1 : 0);
  if (!keys.size || !h || h.z < 0) return;
  h.x = clamp(h.x + (is('arrowright') - is('arrowleft')) * dt * .9, -1.3, 1.3);
  h.z = clamp(h.z + (is('arrowdown') - is('arrowup')) * dt * .7);
  h.y = clamp(h.y + (is('w') - is('s')) * dt * .7, -1, 1);
  h.a += (is('e') - is('q')) * dt * 2.4;
  tried.drag = 1;
  if (h.z > .62) tried.near = 1;
  if (is('e') || is('q')) tried.turn = 1;
  if (is('w') || is('s')) tried.lift = 1;
}
function mute() { sound.mute(!sound.muted); save('mute', sound.muted); }

// ---------- time ----------
const heard = (a, from) => { for (const [, what] of a.events.slice(from)) sound.hit(what); };
function advance(dt) {
  if (waiting && now > waiting) { waiting = 0; watch(null); }
  if (view === 'card' && now - since > 3.2) go('watch');
  if (view === 'ready' && now - since > 2.8) begin();
  if (view === 'end' && now - since > 1.7) go('bow', 'The end.');
  const ease = (from, to, speed) => from + (to - from) * Math.min(1, dt * speed);
  if (view === 'watch') {
    clock += dt;
    while (player.tick < clock * RATE && !player.done) { const n = player.audience.events.length; player.step(); heard(player.audience, n); if (player.twig) sound.hit('twig'); }
    player.show.watchers.forEach((w, i) => { const s = w.spans, on = s.some((v, k) => !(k % 2) && player.tick >= v && player.tick < s[k + 1]); wide[i] = ease(wide[i], on ? 1 : 0, 11); });
    if (player.done && clock > SECONDS + .4) finishWatching();
  } else wide = wide.map((v) => ease(v, 0, 3));
  myWide = ease(myWide, holding ? 1 : 0, 12);
  if (!pitted()) return;
  steer(dt);
  const turning = new Set([...pointers.values()].filter((p) => p.kind === 'rod').map((p) => p.i));
  hands.forEach((h, i) => {
    if (h.z >= 0) h.lift = Math.min(1, h.lift + dt / .5);
    if (turning.has(i)) return;
    // Keep the knob on the screen, on whichever side fits.
    const fits = (k) => { h.k = k; const [x, y] = knob(h, i); return x > 14 && x < l.w - 14 && y < l.h - 8; };
    if (!fits(1) && !fits(-1)) h.k = 1;
  });
  clock += dt;
  while (beat < clock * RATE && (view !== 'show' || beat < TICKS)) {
    const twig = twigAsked && beat - twigTick >= 3;
    if (twig) { twigAsked = false; twigTick = beat; }
    const states = view === 'show' ? rec.step(live(), twig) : live();
    fire.step(twig);
    if (view === 'show') { const n = listener.events.length; listener.step(states, fire, twig); heard(listener, n); } else fire.heat = Math.max(.58, fire.heat);
    beat++;
  }
  if (view === 'show' && beat >= TICKS) end();
}

// ---------- buttons ----------
function tag(id, label, x, y, w, h, fn, { primary = false, size = 17 } = {}) {
  const down = pressed?.id === id ? 3 : 0, c = 9;
  const shape = (dx, dy) => art.poly(g, [[x + c, y], [x + w - 3, y + 2], [x + w, y + h - 3], [x + c, y + h], [x, y + h - c], [x + 1, y + c]].map(([a, b]) => [a + dx, b + dy]));
  hits.push({ id, x, y, w, h, label, fn, primary });
  shape(1.5, 4); g.fillStyle = 'rgba(3,6,14,.55)'; g.fill();
  shape(0, down); g.fillStyle = primary ? art.ember : art.cream; g.fill();
  if (focused() === id) { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke(); }
  g.beginPath(); g.arc(x + 11, y + h / 2 + down, 3, 0, TAU); g.fillStyle = '#2b1a1e'; g.fill();
  g.font = `700 ${size}px ${art.SERIF}`;
  const fit = Math.min(size, size * (w - 34) / g.measureText(label).width);
  art.text(g, label, x + w / 2 + 6, y + h / 2 + down, fit, { color: art.ink, weight: '700' });
}
function choices(list, y) {
  const many = list.filter(Boolean), row = l.w > 620, h = Math.max(46, 48 * Math.min(1.1, l.size)), gap = 12;
  const w = row ? Math.min(250, (l.w - 40) / many.length - gap) : Math.min(300, l.w - 60);
  if (row) y = Math.min(y, l.h - h - 10);
  else if (many.length > 2 && y + many.length * (h + gap) > l.h) {
    // A short phone: the first choice on its own, the others side by side.
    y = Math.min(y, l.h - 2 * h - 18);
    const half = (l.w - 40) / 2;
    return many.forEach(([id, label, fn], i) => tag(id, label, i ? 15 + (i - 1) * (half + 10) : (l.w - w) / 2, i ? y + h + 9 : y, i ? half : w, h, fn, { primary: !i, size: i ? 16 : 17 }));
  }
  many.forEach(([id, label, fn], i) => tag(id, label, row ? l.w / 2 - (many.length * (w + gap) - gap) / 2 + i * (w + gap) : (l.w - w) / 2, row ? y : y + i * (h + gap), w, h, fn, { primary: !i }));
}
function corner(back, words = 'Back') {
  if (back) {
    hits.push({ id: 'back', x: 6, y: 6, w: 76, h: 46, label: words, fn: back });
    art.text(g, '‹ ' + words, 18, 29, 17, { align: 'left', weight: '700' });
  }
  const x = l.w - 32, y = 29;
  hits.push({ id: 'mute', x: l.w - 56, y: 6, w: 50, h: 46, label: sound.muted ? 'Sound on' : 'Sound off', fn: mute });
  art.poly(g, [[x - 10, y - 4], [x - 5, y - 4], [x + 1, y - 9], [x + 1, y + 9], [x - 5, y + 4], [x - 10, y + 4]]); g.fillStyle = art.cream; g.fill();
  g.strokeStyle = art.cream; g.lineWidth = 2;
  if (sound.muted) { art.poly(g, [[x + 6, y - 5], [x + 14, y + 5]], false); g.stroke(); art.poly(g, [[x + 14, y - 5], [x + 6, y + 5]], false); g.stroke(); } else for (const r of [6, 11]) { g.beginPath(); g.arc(x + 3, y, r, -.8, .8); g.stroke(); }
  for (const b of hits) if (['back', 'mute'].includes(b.id) && focused() === b.id) g.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
}

// ---------- drawing ----------
function size() {
  const w = Math.max(280, window.innerWidth), h = Math.max(240, window.innerHeight);
  dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  l = art.layout(w, h, pitted());
  const key = [w, h, dpr, l.pit].join();
  if (key === woodKey) return;
  woodKey = key;
  wood ||= document.createElement('canvas');
  wood.width = canvas.width; wood.height = canvas.height;
  const c = wood.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  art.woods(c, l);
}
// Words cast on the sheet.
function onSheet(lines, alpha) {
  const s = l.sheet;
  const rows = lines.filter(Boolean).flatMap((v) => {
    const px = Math.max(v.min || 13, s.h * v.size), all = art.wrap(g, v.words, s.w * .84, px, v.weight);
    return all.map((words, i) => ({ ...v, px, words, high: px * (1.16 + (i === all.length - 1 ? v.after || 0 : 0)) }));
  });
  let y = s.y + s.h * .5 - rows.reduce((n, r) => n + r.high, 0) / 2;
  for (const r of rows) { art.text(g, r.words, s.cx + Math.sin(now * 5) * .5, y + r.px * .6, r.px, { color: art.ink, weight: r.weight, italic: r.italic, alpha }); y += r.high; }
}
const calm = { heat: .72, leap: 0, dark: 1 };
function stage(ids, states, f, a, { part = 0, asleep = false, words = null, seen = 1, ghost = 1 } = {}) {
  const m = art.mood(asleep ? null : a, part), s = l.sheet;
  let thrown = null;
  g.drawImage(wood, 0, 0, l.w, l.h);
  art.floor(g, l.pit ? l : { ...l, fire: { x: l.w / 2, y: s.bottom - s.h * .2, size: l.fire.size } }, f, now);
  const moths = art.audience(g, l, m, now, f.heat, asleep);
  art.posts(g, l, f.heat, now);
  art.sheet(g, s, f, now, () => {
    if (ghost > .02) {
      thrown = art.shadows(g, s, ids, states, { leap: f.leap, dark: f.dark * ghost }, now);
      if (a?.creature && ghost > .9) art.creature(g, s, a.creature, a.pair, f, now);
    }
    if (words) onSheet(words, seen);
  });
  if (m.jolt > 0) { g.fillStyle = `rgba(255,214,140,${.1 * m.jolt})`; g.fillRect(0, 0, l.w, l.h); }
  moths();
  return thrown;
}
const cardWords = (small, main, under) => [{ words: small, size: .068, italic: true, after: .6, min: 14 }, { words: main, size: .135, weight: '700', after: .35 }, under && { words: under, size: .066, italic: true, min: 14 }];
const appear = () => clamp((now - since) * 2);

const scenes = {
  camp(body, u, s) {
    const sway = [{ x: -.68, z: .2, y: -.02 }, { x: .68, z: .2, y: -.02 }].map((p, i) => ({ ...p, a: Math.sin(now * (.7 + i * .2) + i) * .16 }));
    stage(['fork', 'glove'], sway, calm, null, { words: [{ words: 'Frighten', size: .19, weight: '700' }, { words: 'the Badger', size: .19, weight: '700' }] });
    crowd(null);
    corner(null);
    const fresh = night.mine.filter((v) => v.fresh > 0), count = fresh.reduce((n, v) => n + v.fresh, 0);
    let y = s.bottom + (l.low ? 26 : 34) * u;
    if (!l.low) { art.text(g, 'Tonight everyone is telling', l.w / 2, y, body, { italic: true, color: '#c9d2e6' }); y += 28 * u; }
    y += art.block(g, title(), l.w / 2, y, l.w - 40, clamp(25 * u, 20, 32), { weight: '700', top: true }) + (l.low ? 0 : 12);
    choices([
      ['watch', waiting ? 'Finding a seat…' : night.opener && !night.opener.watched && !night.opener.mine ? 'Watch the opening act' : 'Watch a story', () => ask({ t: 'next' })],
      ['tell', 'Tell it yourself', backstage],
      count ? ['fresh', plural(count, 'pair', 'pairs') + ' of eyes', () => ask({ t: 'get', id: fresh[0].id })] : ['list', 'All stories' + (night.count ? ` (${night.count})` : ''), () => { page = 0; go('list', 'Tonight’s stories'); }],
    ], y);
  },
  card(body, u, s) {
    const w = player.show, n = w.watchers.length;
    stage([], [], calm, null, { seen: appear() * clamp((3.2 - now + since) * 3), words: cardWords(w.opener ? 'Last night’s favourite' : w.camp ? 'The camp fills in with' : w.mine ? 'Your story' : 'A stranger tells', w.title, `told by ${w.mine ? 'you' : w.name}, with ${listed(w.props)}`) });
    crowd(w);
    corner(() => go('camp'));
    art.block(g, !w.mine ? 'Hold your finger down whenever you’re scared or delighted.' : w.id === 'last' ? 'This is what they saw.' : n ? `${plural(n, 'pair', 'pairs')} of eyes in the grass. Watch when they widen.` : 'Nobody has watched this one yet. Here it is anyway.', l.w / 2, s.bottom + (l.low ? 18 : 40) * u, Math.min(l.w - 50, 420), body, { top: true });
  },
  watch(body, u, s) {
    const part = player.done ? 1 : clamp(1 - (player.tick - clock * RATE)), states = player.states.map((q, i) => between(player.before[i], q, part));
    stage(player.show.props, states, player.fire, player.audience, { part: part - 1, ghost: clamp((SECONDS + .3 - clock) * 3) });
    crowd(player.show);
    if (graph) timeline(); else art.fuse(g, s, clamp(1 - clock / SECONDS), now, u);
    corner(() => { hold(false); go('camp'); }, 'Leave');
    if (!player.show.mine && !spans.length && clock > 1.5) art.text(g, 'Hold anywhere to widen your eyes', l.w / 2, l.h - 24, body);
  },
  after(body, u, s) {
    const w = player.show, mine = Math.max(1, Math.round(held(spans) / RATE)), n = w.watchers.length;
    stage([], [], calm, null, { words: [{ words: 'The end', size: .17, weight: '700' }], seen: appear() });
    crowd(null);
    corner(() => go('camp'));
    const line = w.id === 'last' ? 'That’s how it looked from the grass.' : w.mine ? (n ? `Their eyes were wide for ${plural(Math.round(w.watchers.reduce((t, e) => t + held(e.spans), 0) / RATE), 'second')} in all.` : 'Strangers will find it in the dark.') : !spans.length ? 'You didn’t blink once. Or move.' : w.camp ? `Your eyes were wide for ${plural(mine, 'second')}.` : `${w.name} will see exactly when your eyes widened.`;
    const y = s.bottom + (l.low ? 26 : 40) * u, high = art.block(g, line, l.w / 2, y, Math.min(l.w - 44, 520), clamp(19 * u, 17, 23), { top: true });
    choices([['tell', w.mine ? 'Tell another' : 'Your turn', backstage], ['watch', waiting ? 'Finding a seat…' : 'Another story', () => ask({ t: 'next' })], w.mine && ['again', 'Watch again', () => watch(w)]], y + high + (l.low ? 0 : 16));
  },
  bow(body, u, s) {
    const r = result, words = r.flinch ? 'Something at the back flinched.' : r.gasp >= 3 ? 'Nobody will sleep tonight.' : r.gasp ? 'That got them.' : r.yawn ? 'The badger nearly nodded off.' : r.squint ? 'That was mostly fire.' : 'They’re still waiting for the scary bit.';
    const notes = [r.gasp && plural(r.gasp, 'gasp'), r.huddle && plural(r.huddle, 'huddle'), r.creature && 'a creature with eyes', r.yawn && plural(r.yawn, 'yawn'), r.squint && 'too much light'].filter(Boolean).join(', ');
    stage([], [], calm, null, { seen: appear(), words: [{ words, size: .125, weight: '700', after: .5 }, notes && { words: notes, size: .075, italic: true, min: 15 }] });
    crowd(null);
    corner(() => go('camp'));
    const tip = r.flinch ? 'Nobody will mention it.' : !r.gasp ? 'A shadow that gets huge all at once makes them gasp.' : r.gasp < 3 ? 'Creep slowly until they huddle, then leap at them with a fresh twig.' : 'The one at the back only minds a very long creep and a very bright fright.';
    const y = s.bottom + (l.low ? 24 : 34) * u, wideness = Math.min(l.w - 44, 540);
    let high = art.block(g, tip, l.w / 2, y, wideness, body + 1, { top: true });
    if (!l.low) high += art.block(g, pinned || ' ', l.w / 2, y + high + 5, wideness, 15, { top: true, color: '#c9d2e6', italic: true });
    choices([['watch', waiting ? 'Finding a seat…' : 'Watch a stranger', () => ask({ t: 'next' })], ['tell', 'Tell another', backstage], ['front', 'Watch it back', () => watch(lastShow)]], y + high + (l.low ? 0 : 8));
  },
  list, pit, ready: pit, show: pit, end: pit,
};
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  hits = [];
  scenes[view](clamp(16 * l.size, 15, 19), l.size, l.sheet);
  if (toast && now < toast.until) {
    const px = 16, lines = art.wrap(g, toast.words, Math.min(l.w - 150, 420), px, '700'), w = Math.max(...lines.map((v) => g.measureText(v).width)) / 2 + 16, h = lines.length * 20 + 16, x = l.w / 2, y = view === 'pit' && !l.low ? 58 : 8;
    g.globalAlpha = clamp((toast.until - now) * 3);
    art.poly(g, [[x - w, y + 1], [x + w, y - 1], [x + w - 2, y + h], [x - w + 3, y + h - 1]]); g.fillStyle = art.cream; g.fill();
    lines.forEach((v, i) => art.text(g, v, x, y + 18 + i * 20, px, { color: art.ink, weight: '700' }));
    g.globalAlpha = 1;
  }
  if (fade > 0) { g.fillStyle = `rgba(4,7,16,${fade})`; g.fillRect(0, 0, l.w, l.h); }
  mirror();
}
// Everybody in the grass, with you in the middle.
function crowd(show) {
  const s = l.sheet, n = show?.watchers.length || 0, names = show?.mine && n <= 10 && view === 'watch';
  for (let i = 0; i < n; i++) {
    const [x, y, r] = art.seat(l, i, !show.mine), v = wide[i] || 0;
    if (view === 'card' && y < s.bottom + 96 * l.size) continue; // leave room for the words
    art.eyes(g, x, y, r, v, now, i + 2);
    if (names) art.text(g, show.watchers[i].name, x, y + r * 2.6 + 5, 13, { color: v > .3 ? '#ffe3a0' : '#aeb9d2' });
  }
  art.grass(g, l, now);
  if (show && !show.mine) art.eyes(g, l.w / 2, Math.min(l.h - 74 * l.size, s.bottom + (l.h - s.bottom) * .62), 19 * l.size, myWide, now, 1, '#ffe9a8');
}
// How many eyes were wide, second by second. Drag along it to look again.
function timeline() {
  const s = l.sheet, x = s.x + s.w * .04, w = s.w * .92, h = 26 * l.size, y = s.bottom + 14 * l.size + h, most = Math.max(1, ...graph), X = x + w * clamp(clock / SECONDS);
  hits.push({ id: 'graph', x, y: y - h - 6, w, h: h + 22, label: 'Back to the start', fn: () => seek(0) });
  graph.forEach((v, i) => { const k = Math.max(2, h * v / most); g.fillStyle = i / graph.length < clock / SECONDS ? art.ember : 'rgba(200,210,235,.5)'; g.fillRect(x + w * i / graph.length, y - k, Math.max(1, w / graph.length - 1), k); });
  g.fillStyle = '#fff6d0'; g.fillRect(X - 1.5, y - h - 4, 3, h + 8);
}
const lesson = () => (tried.all ? '' : !tried.drag ? 'Drag something off the ground, up into the light.' : !tried.near ? 'Now pull it back towards the fire. Closer is bigger.' : !tried.turn ? 'Swing the orange knob to turn it.' : !tried.lift ? 'Grab the shadow itself to lift it higher.' : !tried.twig ? 'Tap the twigs to feed the fire.' : 'Overlap two shadows to make somebody. Begin when you’re ready.');
function pit(body, u, s) {
  const dt = now - since, card = view === 'ready' ? clamp(dt * 3) * clamp((2.8 - dt) * 3) : 0;
  const thrown = stage(kit, live(), fire, listener, { asleep: view === 'pit', ghost: view === 'end' ? clamp(1 - dt * 2) : 1 - card * .9, words: card ? cardWords('Tonight’s story', title()) : null, seen: card });
  hands.forEach((h, i) => { if (h.z >= 0 && thrown?.[i]) art.beam(g, l, ...place(h, i), big(h), thrown[i]); });
  if (view === 'show') art.fuse(g, s, clamp(1 - clock / SECONDS), now, u);
  const pile = twigPile(), warm = clamp(fire.heat * .8 + fire.leap * .4), holds = (i, kind) => [...pointers.values()].some((p) => p.i === i && (!kind || p.kind === kind));
  art.twigs(g, pile.x, pile.y, 32 * u);
  art.flames(g, l.fire, fire, now);
  for (const t of tossed) { const k = (now - t.at) / .22; if (k < 1) art.twig(g, t.x + (l.fire.x - t.x) * k, t.y + (l.fire.y - 20 - t.y) * k - Math.sin(k * Math.PI) * 60, 15 * u, k * 9); }
  for (const i of [0, 1, 2].sort((a, b) => hands[a].z - hands[b].z)) {
    const h = hands[i], [x, y] = place(h, i);
    if (h.z >= 0) art.rod(g, x, y, ...knob(h, i), holds(i, 'rod'), u);
    art.prop(g, kit[i], x, y, big(h), h.a, h.z < 0 ? .55 : .35 + warm * (.3 + .4 * h.z), holds(i) || (keys.size > 0 && picked === i));
  }
  if (view !== 'pit') return corner(view === 'end' ? null : () => go('camp'), 'Stop');
  corner(() => go('camp'));
  const w = Math.min(190, l.w - 200), words = lesson() || (dt < 6 && hands.every((h) => h.z < 0) ? `Tonight you have ${listed(kit)}.` : '');
  if (l.low) tag('begin', 'Begin', l.w - 128, s.bottom - 20, 114, 46, raise, { primary: true });
  else tag('begin', 'Begin', (l.w - w) / 2, 7, w, 46, raise, { primary: true, size: 19 });
  if (!words) return;
  const wide = Math.min(l.w - 40, 480), rows = art.wrap(g, words, wide - 28, body + 1), W = Math.max(...rows.map((v) => g.measureText(v).width)) + 32, y = s.bottom + (l.low ? 6 : 12);
  g.fillStyle = 'rgba(8,13,28,.86)'; g.fillRect((l.w - W) / 2, y, W, rows.length * 23 + 14);
  rows.forEach((v, i) => art.text(g, v, l.w / 2, y + 19 + i * 23, body + 1));
}
function list(body) {
  g.drawImage(wood, 0, 0, l.w, l.h);
  g.fillStyle = 'rgba(6,11,25,.72)'; g.fillRect(0, 0, l.w, l.h);
  corner(() => go('camp'));
  const low = l.low, w = Math.min(620, l.w - 24), x = (l.w - w) / 2, high = low ? 48 : 62, icon = low ? 14 : 17;
  let y = low ? 28 : 74;
  art.text(g, low ? title() : 'Tonight’s stories', l.w / 2, y, low ? 19 : 26, { weight: '700' });
  if (!low) art.text(g, title(), l.w / 2, y += 30, body, { italic: true, color: '#c9d2e6' });
  y += 28;
  const opener = night.opener, ours = new Set(night.mine.map((v) => v.id)), isOpener = (v) => v.id === opener?.id;
  const rows = [opener && !ours.has(opener.id) && opener, ...night.mine, ...night.shows.filter((v) => !ours.has(v.id))].filter(Boolean);
  if (!rows.length) { art.block(g, 'Nobody has told it yet tonight. The badger is looking at you.', l.w / 2, y + 60, w - 40, 19); return choices([['tell', 'Tell it yourself', backstage]], y + 110); }
  const fit = Math.max(1, Math.floor((l.h - y - 62) / (high + 8))), pages = Math.ceil(rows.length / fit), left = x + 26 + 3 * (icon * 2 + 3), room = w - (left - x) - 74;
  page = clamp(page, 0, pages - 1);
  const cut = (t, px, o) => {
    g.font = `${o.weight || '400'} ${px}px ${art.SERIF}`;
    let s = t;
    while (s && g.measureText(s === t ? s : s + '…').width > room) s = s.slice(0, -1);
    return [s === t ? s : s + '…', px, o];
  };
  for (const r of rows.slice(page * fit, page * fit + fit)) {
    const id = 'row-' + r.id, middle = y + high / 2;
    hits.push({ id, x, y, w, h: high, label: `${r.mine ? 'Your story' : r.name}, with ${listed(r.props)}`, fn: () => ask({ t: 'get', id: r.id }) });
    art.poly(g, [[x + 2, y], [x + w, y + 2], [x + w - 2, y + high], [x, y + high - 2]]); g.fillStyle = r.mine ? '#432c33' : '#1a2b4d'; g.fill();
    if (focused() === id || pressed?.id === id) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke(); }
    r.props.forEach((p, i) => {
      g.save(); g.translate(x + 26 + i * (icon * 2 + 3), middle); g.scale(icon, icon); g.beginPath();
      for (const o of shapes[p].outline) { o.forEach(([a, b], n) => (n ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); }
      g.fillStyle = '#f0c98c'; g.fill(); g.restore();
    });
    const small = isOpener(r) ? 'Opening act' : r.fresh ? plural(r.fresh, 'new pair', 'new pairs') + ' of eyes' : r.mine ? (r.date === night.date ? 'Told tonight' : titleOf(r.date)) : r.watched ? 'You watched this' : r.marks.flinch ? 'A flinch' : r.marks.gasp ? plural(r.marks.gasp, 'gasp') : 'A quiet one';
    for (const [[t, px, o], dy] of [[cut(r.mine ? 'You' : r.name, 18, { weight: '700' }), .33], [cut(small, 15, { italic: true, color: r.fresh ? art.ember : '#c3cde4' }), .7]]) art.text(g, t, left, y + high * dy, px, { align: 'left', ...o });
    art.eyes(g, x + w - 50, middle, 6.5, clamp(r.love / Math.max(1, r.eyes)), 1, 0);
    art.text(g, String(r.eyes), x + w - 18, middle, 16, { weight: '700' });
    y += high + 8;
  }
  if (pages < 2) return;
  const turn = (d) => () => { page = (page + pages + d) % pages; };
  tag('prev', 'Previous', l.w / 2 - 160, l.h - 54, 122, 44, turn(-1));
  art.text(g, `${page + 1} of ${pages}`, l.w / 2, l.h - 32, 15);
  tag('following', 'More', l.w / 2 + 38, l.h - 54, 122, 44, turn(1));
}
// The same buttons as real ones, for keyboards and screen readers.
function mirror() {
  const key = hits.map((h) => h.id + h.label).join('|');
  if (key === access) return;
  access = key;
  const active = focused(), box = $('actions');
  const made = hits.map((h) => {
    const b = document.createElement('button');
    b.textContent = h.label; b.dataset.id = h.id;
    b.onclick = () => { sound.start(); hits.find((v) => v.id === h.id)?.fn(); };
    return b;
  });
  box.replaceChildren(...made);
  if (active) made.find((b) => b.dataset.id === active)?.focus();
}
function frame(ms) {
  requestAnimationFrame(frame);
  try {
    const dt = clamp(ms / 1000 - before, 0, .1);
    before = ms / 1000; now += dt; fade = Math.max(0, fade - dt * 3.2);
    advance(dt);
    draw();
    const w = view === 'watch' ? player : view === 'show' ? { fire, audience: listener } : null, f = w?.fire || (pitted() ? fire : calm);
    sound.frame({ heat: f.heat, loom: w ? w.audience.loom : 0, tension: w ? w.audience.tension : 0, playing: !!w });
  } catch (err) {
    if (globalThis.TESTING) throw err;
    if (now - lastFault > 5) { lastFault = now; console.error(err); }
  }
}
window.addEventListener('resize', size);
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.ctx?.suspend?.(); else sound.ctx?.resume?.(); });
size();
requestAnimationFrame(frame);

// For the tests and the picture tool.
export const probe = {
  link, seek, watch, place, knob, slot, twigPile,
  get state() { return { view, night, player, spans, hands, kit, hits, l, fire, listener, rec, result, pinned, wide, clock, toast, waiting, lastShow }; },
  deal(ids) { kit = ids; },
};
