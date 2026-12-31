// You're the sound effects guy: the running order, the desk under your fingers, and
// the walk upstairs to hear what you did.
import { DOWN, LENGTH, MOVE, PREMIERE, Recorder, UP, bestBit, dayOf, filmOf, pack, unpack } from './take.mjs';
import { Pen, clamp, go } from './pen.mjs';
import { FILMS } from './films.mjs';
import { BIT, CREDITS, drawCredits, drawDeskShot, drawFilm, drawLeader, drawTitle, project } from './reel.mjs';
import { COLOURS, Motion } from './props.mjs';
import { LOOKS, drawArtist, drawScore } from './artist.mjs';
import { houseTake } from './house.mjs';
import { cellAt, drawCrowd, drawDesk, drawRoom, drawRoses, layout } from './theatre.mjs';
import { Kit, Sound, prepare } from './kit.mjs';
import { Link, whoAmI } from './link.mjs';

const $ = (id) => document.getElementById(id), canvas = $('c'), ctx = canvas.getContext('2d');
const store = { get(k, or) { try { return JSON.parse(localStorage.getItem('foley_' + k)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem('foley_' + k, JSON.stringify(v)); } catch {} } };
let W = 1, H = 1, dpr = 1;

let night = { day: dayOf(Date.now()), here: 1, takes: 0, credits: null, mine: null }; // as the server last told us
let look = store.get('look', null);
if (!Number.isInteger(look) || look < 0 || look >= LOOKS) store.set('look', look = Math.floor(Math.random() * LOOKS));
let mine = store.get('take', null); // {day, data, look, sent}
if (mine && !unpack(mine.data)) mine = null;

const sound = new Sound(store.get('sound', true));
const REST = new Motion(), desk = { kit: null, motion: new Motion() }, fingers = new Map();
let up = 0, dark = 0, running = null, queue = [], after = null, atDoor = false, waitingSeats = null, stand = 0;
const filmFor = (day) => FILMS[filmOf(day)];
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const words = (n) => ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people'][n] || n + ' people';

// ---------- words on screen ----------
function toast(text, kind = '', ms = 4200) {
  const box = $('toasts'), el = document.createElement('div');
  while (box.children.length > 2) box.children[0].remove();
  el.className = 'toast ' + kind; el.textContent = text;
  box.append(el);
  setTimeout(() => el.remove(), ms);
}
const element = (tag, text = '', cls = '') => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
// acts: [words, what happens]. artists: portraits to press instead.
function card({ title, text = '', note = '', portrait = null, artists = [], acts = [] }) {
  const sheet = $('sheet');
  sheet.replaceChildren();
  sheet.className = artists.length ? 'wide' : '';
  if (portrait) { const el = element('canvas', '', 'portrait'); paintPortrait(el, portrait); sheet.append(el); }
  sheet.append(element('h1', title));
  if (text) sheet.append(element('p', text));
  if (artists.length) {
    const row = element('div', '', 'artists');
    for (const a of artists) { const b = element('button', '', 'artist'), el = element('canvas'); paintPortrait(el, a); b.append(el, element('b', a.name)); if (a.house) b.append(element('span', 'House player: ' + a.about)); b.onclick = () => { closeCard(); a.act(); }; row.append(b); }
    sheet.append(row);
  }
  if (acts.length) { const row = element('div', '', 'acts'); acts.forEach(([say, act], i) => { const b = element('button', say, i || artists.length ? '' : 'main'); b.onclick = () => { sound.wake(); closeCard(); act(); }; row.append(b); }); sheet.append(row); }
  if (note) sheet.append(element('p', note, 'small'));
  $('card').hidden = false;
}
function closeCard() { $('card').hidden = true; atDoor = false; }
function paintPortrait(el, a) {
  el.width = 520; el.height = 400;
  const p = new Pen(el.getContext('2d'));
  p.sky('#2c5058', '#1c353b', 0, 400, 0, 520); p.glow(260, 140, 260, '#ffd48a', 0.45);
  p.at(260, 196, 0, 1, 1, () => drawArtist(p, a.look, null, 0));
  drawScore(p, unpack(a.data) || [], 14, 312, 492, 76, COLOURS);
}

// ---------- the running order ----------
// A step is {name, len, draw(pen, t), film, up, play, rec, skip (from second), start(), end()}.
function run(steps, then) { stop(); queue = [...steps]; after = then; next(); }
function stop() { running?.player?.kit.hush(); running = null; queue = []; after = null; $('skip').hidden = true; }
function next() {
  running?.player?.kit.hush();
  running?.end?.();
  const step = running = queue.shift() || null;
  $('skip').hidden = true;
  if (!step) { const then = after; after = null; return then?.(); }
  step.t = 0;
  if (step.play) step.player = new Player(step.play);
  step.start?.();
}
// Plays a take back by handing its events, on time, to a kit and to a set of props.
class Player {
  constructor({ data, from = 0, seconds = LENGTH, place = 'theatre' }) {
    const held = new Set();
    this.events = (typeof data === 'string' ? unpack(data) || [] : data).filter((e) => { if (e.t < from * 1000 || e.t > (from + seconds) * 1000) return false; if (e.k === DOWN) held.add(e.p); return held.has(e.p); });
    Object.assign(this, { from, kit: new Kit(sound, place), motion: new Motion(), heard: 0, seen: 0 });
  }
  tick(t) {
    const at = (e) => e.t / 1000 - this.from, now = sound.ctx?.currentTime || 0;
    while (this.heard < this.events.length && at(this.events[this.heard]) < t + 0.07) { const e = this.events[this.heard++]; this.kit.feed(e, now + Math.max(0, at(e) - t)); }
    while (this.seen < this.events.length && at(this.events[this.seen]) <= t) this.motion.feed(this.events[this.seen++]);
  }
}
const showFilm = (film) => (p, t) => drawFilm(p, film, Math.min(t, LENGTH - 0.01));
const nameCard = (a, over, len = 2.6) => ({ name: 'name', len, film: null, up: 1, draw: (p, t) => drawDeskShot(p, { look: a.look, motion: null, name: a.name, over, under: a.house ? 'House player: ' + a.about : '' }, t) });
const screening = (film, take, extra = {}) => ({ name: 'screening', len: LENGTH, tint: film.tint, up: 1, draw: showFilm(film), play: { data: take.data }, skip: 10, ...extra });

function perform(day, film, official) {
  const steps = [];
  if (official && store.get('credits', 0) !== night.day) {
    const c = night.credits, cat = houseTake(filmFor(night.day - 1), 0, night.day), w = c || cat, events = unpack(w.data) || [], from = bestBit(events, BIT);
    const ago = c && c.day < night.day - 1 ? 'The last soundtrack we had was by' : 'Last night’s sound effects by';
    steps.push({ name: 'credits', len: CREDITS, tint: film.tint, up: 0, skip: 0.5, play: { data: events, from, seconds: BIT }, start: () => { store.set('credits', night.day); if (c?.yours) toast('That’s you up there.', 'gold'); },
      draw(p, t) { if (t > 9 && !this.clapped) { this.clapped = true; sound.applause(1.7, 0.8); } drawCredits(p, film, t, { look: w.look, motion: this.player.motion, name: w.name, over: c ? ago : 'Sound effects by the studio cat', under: c ? (c.score ? plural(c.score, 'standing ovation') : '') : 'Nobody else turned up' }); } });
  }
  const again = () => perform(day, film, official);
  let rec, kept;
  steps.push({ name: 'leader', len: 6, tint: film.tint, up: 0, draw: (p, t) => drawLeader(p, t, 6), start() { this.beeped = 0; } });
  steps.push({ name: 'take', len: LENGTH, tint: film.tint, up: 0, rec: true, draw: showFilm(film), start() { freshKit(); rec = this.recorder = new Recorder(); }, end() {
    for (const e of finish(rec)) desk.motion.feed(e);
    freshKit();
    if (!rec.events.some((e) => e.k === DOWN)) { queue = []; after = () => card({ title: 'You didn’t make a sound.', text: 'Thirty seconds of perfect silence. That one doesn’t count.', acts: [['Try again', again], ['Leave', home]] }); return; }
    kept = { day, data: pack(rec.events), look, sent: false };
    if (official) { mine = kept; store.set('take', mine); sendMine(); }
    queue = [{ name: 'lights', len: 1.9, tint: film.tint, up: 1, draw: (p) => drawTitle(p, film) }, screening(film, kept), { name: 'bow', len: 3.4, tint: film.tint, up: 1, start: () => sound.applause(2.6), draw: (p, t) => drawDeskShot(p, { look, motion: null, bow: go(t, 0.5, 1, 0, 1) - go(t, 2.4, 2.9, 0, 1), over: 'Sound effects by', name: myName() }, t) }];
  } });
  run(steps, () => afterwards(film, kept, official));
}
function finish(rec) { const n = rec.events.length; rec.finish(); return rec.events.slice(n); }
const myName = () => (whoAmI().name || 'You').toUpperCase().slice(0, 16);
function afterwards(film, kept, official) {
  const again = ['Watch it again', () => run([screening(film, kept, { skip: 0.5 })], () => afterwards(film, kept, official))];
  if (official) card({ portrait: { look, data: kept.data }, title: 'That was you.', text: 'Your soundtrack is in the cinema now. Go and hear what other people did to the same film.', acts: [['Go to the cinema', cinema], again, ['Different face', () => { newFace(); kept.look = look; afterwards(film, kept, official); }]] });
  else card({ title: 'That was you, again.', text: 'This one was just for fun, so nobody else will hear it.', acts: [['Once more', () => perform(night.day, film, false)], again, ['Done', home]] });
}
function newFace() { look = Math.floor(Math.random() * LOOKS); store.set('look', look); if (mine) { mine.look = look; store.set('take', mine); } link.send({ t: 'look', look }); }

// ---------- upstairs ----------
function cinema() {
  stop();
  waitingSeats = { until: performance.now() + (link.live ? 2500 : 0) };
  if (!link.send({ t: 'seats' })) waitingSeats.until = 0;
}
function takeSeats(day, takes) {
  waitingSeats = null;
  const film = filmFor(day), list = takes.map((k) => ({ ...k }));
  let n = store.get('house', 0);
  while (list.length < 3) list.push(houseTake(film, n++, Date.now() % 9973));
  store.set('house', n);
  const steps = list.flatMap((k, i) => [nameCard(k, ['First, sound effects by', 'Next, sound effects by', 'And last, sound effects by'][i]), screening(film, k)]);
  run(steps.map((s) => ({ ...s, tint: film.tint })), () => pick(film, list, day));
}
function pick(film, list, day) {
  card({ title: 'Who gets your standing ovation?', text: day < night.day ? 'These three played on an earlier night.' : '', artists: list.map((a) => ({ ...a, act: () => ovation(film, a) })), acts: [['Stay in your seat', home]] });
}
function ovation(film, a) {
  if (!a.house) link.send({ t: 'ovation', id: a.id });
  run([{ name: 'ovation', len: 6, tint: film.tint, up: 1, stand: true, start: () => sound.applause(5.6, 1.5), draw: (p, t) => drawDeskShot(p, { look: a.look, motion: null, bow: go(t, 0.7, 1.3, 0, 1) - go(t, 2.2, 2.7, 0, 1) + go(t, 3.4, 4, 0, 1) - go(t, 4.8, 5.3, 0, 1), over: 'Sound effects by', name: a.name }, t) }],
    () => card({ title: a.house ? a.name + ' is very moved.' : a.name + ' will hear about this.', text: a.house ? 'Applause for a house player doesn’t earn a vote, but it was kind of you.' : night.day ? 'The best loved soundtrack tonight plays over tomorrow’s opening credits.' : '', acts: [['Hear three more', cinema], ['Go home', home]] }));
}

// ---------- the stage door ----------
function home() {
  stop();
  const film = filmFor(night.day), done = night.mine || (mine?.day === night.day ? mine : null);
  if (!done) card({ title: 'You’re the sound effects guy. The movie is already rolling.', text: 'It’s silent. Everything on your desk makes a noise when you touch it. You get one take.', note: 'Turn your sound up.', acts: [['Sit down, quick', () => perform(night.day, film, true)]] });
  else {
    const o = night.mine?.ovations || [], left = Math.max(1, Math.round(((night.day + 1) * 864e5 - Date.now()) / 36e5));
    card({ portrait: { look, data: done.data }, title: o.length ? `${words(o.length)} stood up for you.` : 'Your soundtrack is playing upstairs.', text: (o.length ? 'Applause from ' + o.slice(-3).join(', ') + '. ' : '') + (night.takes > 1 ? `There are ${night.takes} soundtracks tonight. ` : '') + `A new film starts in ${plural(left, 'hour')}.`,
      acts: [['Go to the cinema', cinema], ['Watch mine', () => run([screening(film, done, { skip: 0.5 })], home)], ['Play another film', shelf]] });
  }
  atDoor = true;
}
function shelf() {
  const acts = [], since = night.day - PREMIERE;
  for (let i = 0; i < Math.min(FILMS.length, Math.max(0, since) + 1); i++) { const f = filmFor(night.day - i); acts.push([(i ? '' : 'Tonight again: ') + f.name, () => perform(night.day, f, false)]); }
  card({ title: 'Just for fun', text: 'Play these as often as you like. Nobody will hear them but you.', acts: [...acts, ['Back', home]] });
}

function sendMine() { if (mine && !mine.sent && mine.day >= night.day - 1) link.send({ t: 'take', day: mine.day, data: mine.data, look: mine.look }); }
function hear(m) {
  if (m.t === 'night') {
    const turned = m.day !== night.day;
    night = m;
    if (m.mine && mine?.day === m.day && !mine.sent) { mine.sent = true; store.set('take', mine); }
    if (!m.mine) sendMine();
    if (m.news?.length) toast(m.news.length === 1 ? m.news[0] + ' gave you a standing ovation.' : words(m.news.length) + ' gave you a standing ovation.', 'gold', 6000);
    if (atDoor) home(); else if (turned && !running) toast('It’s midnight. There’s a new film on.');
  } else if (m.t === 'crowd') { night.here = m.here; night.takes = m.takes; }
  else if (m.t === 'kept') { if (m.ok && mine?.day === m.day) { mine.sent = true; store.set('take', mine); if (mine.day === night.day) night.mine ||= { data: mine.data, look: mine.look, ovations: [] }; } }
  else if (m.t === 'seats') { if (waitingSeats) takeSeats(m.day, m.takes); }
  else if (m.t === 'ovation') { if (night.mine) night.mine.ovations.push(m.name); toast(m.name + ' is giving you a standing ovation.', 'gold', 6000); if (!running?.play && !running?.rec) sound.applause(2, 0.7); if (atDoor) home(); }
  else if (m.t === 'reward' && m.granted) toast(m.kind === 'loved' ? 'Three ovations. You earned an idea!' : 'You earned a vote!', 'gold');
  else if (m.t === 'taken') { stop(); card({ title: 'Somebody is at your desk.', text: 'It’s you, in another tab.', acts: [['Work here instead', () => { link.takeBack(); home(); }]] }); }
}

// ---------- hands ----------
function freshKit() { desk.kit?.hush(); desk.kit = new Kit(sound, 'studio'); fingers.clear(); desk.loose = new Recorder(true); }
// Everything goes through a recorder, on or off the record, so it always sounds the same.
function touch(p, k, x, y) {
  if (up > 0.4) return;
  sound.wake();
  if (!desk.kit || (sound.ready && !desk.kit.ok && !desk.kit.quiet)) { const held = [...fingers]; freshKit(); for (const [id, f] of held) fingers.set(id, f); }
  const take = running?.rec ? running : null;
  const now = performance.now(), ms = take ? take.t * 1000 + Math.min(100, now - lastFrame) : now;
  for (const e of (take ? take.recorder : desk.loose).note(ms, p, k, clamp(x), clamp(y))) { desk.kit.feed(e); desk.motion.feed(e); }
}
let place = layout(W, H, 0);
const inside = (i, x, y) => { const k = place.cells[i], s = Math.min(k.w, k.h); return [0.5 + (x - k.x - k.w / 2) / s, 0.5 + (y - k.y - k.h / 2) / s]; };
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault?.();
  const i = cellAt(place, e.clientX, e.clientY);
  if (i < 0 || up > 0.4) return;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  for (const [id, f] of fingers) if (f === i) fingers.delete(id); // the newest finger has it
  touch(i, DOWN, ...inside(i, e.clientX, e.clientY));
  fingers.set(e.pointerId, i);
});
canvas.addEventListener('pointermove', (e) => { const i = fingers.get(e.pointerId); if (i !== undefined) touch(i, MOVE, ...inside(i, e.clientX, e.clientY)); });
for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(kind, (e) => { const i = fingers.get(e.pointerId); if (i === undefined) return; fingers.delete(e.pointerId); touch(i, UP, ...inside(i, e.clientX, e.clientY)); });
// Keys 1 to 6 press the props; the ones that want shaking get shaken while held.
const keys = new Map();
window.addEventListener('keydown', (e) => { const i = '123456'.indexOf(e.key); if (i < 0 || e.key.length !== 1 || e.repeat || e.ctrlKey || e.metaKey || e.altKey || keys.has(i) || up > 0.4) return; keys.set(i, performance.now()); touch(i, DOWN, 0.5, i === 5 ? 0.85 : 0.4); });
window.addEventListener('keyup', (e) => { const i = '123456'.indexOf(e.key); if (keys.delete(i)) touch(i, UP, 0.5, 0.4); });
function shakeKeys(now) { for (const [i, since] of keys) { const v = (now - since) / 1000; if (i === 5) touch(i, MOVE, 0.5, clamp(0.85 - v * 0.8, 0.05)); else if (v > 0.12 && (i === 2 || i === 4)) touch(i, MOVE, 0.5 + Math.sin(v * 26) * 0.45, 0.4); } }
window.addEventListener('blur', () => { for (const i of keys.keys()) touch(i, UP, 0.5, 0.4); keys.clear(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- every frame ----------
let lastFrame = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - lastFrame) / 1000, 0, 0.25);
  lastFrame = now;
  if (document.hidden) return;
  try { step(now, dt); } catch (err) { console.error('Frame failed:', err); if (++frame.bad > 90 && running) { frame.bad = 0; home(); } }
}
frame.bad = 0;
function step(now, dt) {
  shakeKeys(now);
  if (running) {
    const s = running;
    s.t += dt;
    if (s.name === 'leader') { const n = Math.ceil(s.len - s.t); if (n !== s.beeped && n > 0) { s.beeped = n; sound.tick(n === 1); } }
    s.player?.tick(s.t);
    s.player?.motion.step(dt);
    if (s.skip !== undefined && s.t > s.skip) $('skip').hidden = false;
    if (s.t >= s.len) next();
  } else if (waitingSeats && now > waitingSeats.until) takeSeats(night.day, []);
  desk.motion.step(dt);
  const s = running, upTo = s ? s.up : $('card').hidden || !atDoor ? up > 0.5 ? 1 : 0 : 0;
  up += clamp(upTo - up, -dt / 1.1, dt / 1.1);
  dark += ((s ? s.up : 0) - dark) * Math.min(1, dt * 3);
  stand += ((s?.stand ? 1 : 0) - stand) * Math.min(1, dt * 4);
  draw(now / 1000, s);
}
function draw(t, s) {
  place = layout(W, H, up);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawRoom(ctx, place, t, { glow: s ? 1 - dark * 0.6 : 0.6, rec: s?.rec ? (Math.sin(t * 7) > -0.3 ? 1 : 0.4) : 0 });
  const film = filmFor(night.day), { x, y, w, h } = place.screen;
  project(ctx, x, y, w, s?.tint || film.tint, t, (p) => (s ? s.draw(p, s.t) : drawTitle(p, film)));
  const p = new Pen(ctx);
  $('sound').hidden = Boolean(s?.rec);
  if (s?.rec) { const v = s.t / s.len; p.box(x, y + h + 3, w, 3.5, '#3a1218', 0, null); p.box(x, y + h + 3, w * (1 - v), 3.5, '#ff5540', 0, null); }
  if (dark > 0.02) { ctx.fillStyle = `rgba(10,4,10,${(dark * 0.62).toFixed(3)})`; ctx.fillRect(0, 0, W, Math.max(0, y - 7)); ctx.fillRect(0, y + h + 7, W, H); ctx.fillRect(0, y - 7, x - 7, h + 14); ctx.fillRect(x + w + 7, y - 7, W, h + 14); }
  if (up > 0.3 && H >= 470) drawCrowd(ctx, place, t, { stand, a: (up - 0.3) / 0.7 });
  const shown = s?.up ? s.player?.motion || REST : desk.motion;
  if (up < 0.6 || (s && !s.stand)) drawDesk(ctx, place, shown, t, { night: 1, tags: 1 });
  if (s?.stand) drawRoses(ctx, place, s.t);
  if (waitingSeats || (up > 0.6 && !s && $('card').hidden)) p.text('Finding your seat…', W / 2, y + h + 40, 17, '#ffe2b8', { font: 'italic 400' });
}
function resize() {
  W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight); dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  place = layout(W, H, up);
}
window.addEventListener('resize', resize);
document.addEventListener?.('visibilitychange', () => { if (document.hidden) { keys.clear(); sound.ctx?.suspend?.()?.catch?.(() => {}); } else { lastFrame = performance.now(); if (sound.ctx) sound.wake(); } });

$('skip').onclick = () => { if (running) next(); };
const soundButton = () => { $('sound').textContent = sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(sound.on)); };
$('sound').onclick = () => { sound.set(!sound.on); store.set('sound', sound.on); soundButton(); };
soundButton();
resize();
const link = new Link(hear);
home();
requestAnimationFrame(frame);
setTimeout(prepare, 300);
export const probe = { get night() { return night; }, get running() { return running; }, get up() { return up; }, get mine() { return mine; }, get place() { return place; }, sound, desk, link, hurry(s) { if (running) running.t += s; } };
