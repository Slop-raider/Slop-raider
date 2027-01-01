// Your turn: the leash under your finger, the camera, the cards, and what gets told to
// everyone else.
import { HABITS, ITEMS, KEYS, LOOKS, TOWS, character, favouriteDay, freshScores, isItem, level, list, tell, wearing } from './habits.mjs';
import { GOAL } from './street.mjs';
import { World } from './sim.mjs';
import { INK, YK, clamp, oval } from './pen.mjs';
import { Bits, drawIcon, drawWorld, toScreen, viewFor } from './scene.mjs';
import { drawItem } from './things.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const $ = (id) => document.getElementById(id), canvas = $('c'), ctx = canvas.getContext('2d');
const store = { get(k, or) { try { return JSON.parse(localStorage.getItem('gerald_' + k)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem('gerald_' + k, JSON.stringify(v)); } catch {} } };
let W = 1, H = 1, dpr = 1;

let look = store.get('look', null);
if (!Number.isInteger(look) || look < 0 || look >= LOOKS) store.set('look', (look = Math.floor(Math.random() * LOOKS)));
const sound = new Sound(store.get('sound', true)), bits = new Bits();
const photo = document.createElement('canvas'); photo.width = 880; photo.height = 640;

// What the server last said about him. Until it says anything, he's the dog he was born.
let news = { scores: freshScores(), week: [0, 0, 0, 0, 0, 0, 0], total: 0, here: 1, walking: 0, from: null, you: { walks: store.get('walks', 0), shelf: [] }, diary: [] };
let world, scene = 'home', heard = false, walk = null, cam = null, wrote = '', seed = Math.floor(Math.random() * 1e9);

// ---------- words ----------
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function toast(text, kind = '', ms = 4200) {
  const box = $('toasts'), e = el('div', 'toast ' + kind, text);
  while (box.children.length > 1) box.children[0].remove();
  box.append(e);
  setTimeout(() => e.remove(), ms);
}
// Advice, given twice at most and then never again.
function tip(id, text, times = 2) {
  const n = store.get('tip_' + id, 0);
  if (n >= times || walk?.tips.has(id)) return;
  walk?.tips.add(id);
  store.set('tip_' + id, n + 1);
  toast(text, 'tip', 5200);
}
const say = (kind) => ITEMS[kind] || 'nothing', theItem = (kind) => say(kind).replace(/^(an?|some) /, 'the ').replace(/^half a /, 'the ');
const big = (s) => s[0].toUpperCase() + s.slice(1);
function ago(t) {
  const m = Math.max(0, (Date.now() - t) / 60000);
  if (m < 2) return 'just now';
  if (m < 60) return Math.round(m) + ' minutes ago';
  if (m < 1440) { const h = Math.round(m / 60); return h === 1 ? 'an hour ago' : h + ' hours ago'; }
  const d = Math.round(m / 1440);
  return d === 1 ? 'yesterday' : d + ' days ago';
}
function picture(cls, w, h, draw) { const c = el('canvas', cls); c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(w / 2, h / 2); draw(g); return c; }
const itemPicture = (kind, cls = '') => picture(cls, 240, 180, (g) => { g.scale(255, 255); drawItem(g, kind, 0.3); });
function show(...parts) { const s = $('sheet'); s.replaceChildren(...parts.filter(Boolean)); $('card').hidden = false; }
const hide = () => { $('card').hidden = true; };
function acts(...buttons) {
  const row = el('div', 'acts');
  buttons.filter(Boolean).forEach(([text, act, main]) => { const b = el('button', main ? 'main' : '', text); b.onclick = () => { sound.wake(); act(); }; row.append(b); });
  return row;
}

// The card on his collar. What's new since you last looked is marked.
function traits() {
  const ul = el('ul', 'traits'), before = store.get('levels', null), lines = character(news.scores, news.week, 6);
  for (const l of lines) {
    const li = el('li'), rose = before && l.key !== 'day' && l.level > (before[l.key] || 0);
    li.append(picture('', 60, 60, (g) => { g.scale(100, 100); drawIcon(g, l.key); }), el('span', '', l.text + '.'));
    if (rose) li.append(el('b', '', 'new'));
    ul.append(li);
  }
  const lost = before ? KEYS.filter((k) => (before[k] || 0) >= 2 && level(news.scores[k]) < 2)[0] : null;
  if (lost) ul.append(el('li', 'gone', 'Used to like ' + HABITS[lost].did + '. Not any more.'));
  return ul;
}
const remember = () => store.set('levels', Object.fromEntries(KEYS.map((k) => [k, level(news.scores[k])])));

// ---------- the running order ----------
function setTheScene() {
  const f = news.from, fav = favouriteDay(news.week);
  world = new World({
    seed, scores: news.scores, familiar: Math.max(news.you.walks, 0), me: look,
    worn: f?.worn || {}, tow: f?.tow || null, mouth: f ? (isItem(f.item) ? f.item : null) : 'slipper',
    from: f?.look ?? 40, next: Math.floor(Math.random() * LOOKS), fond: fav >= 0 && fav === new Date().getUTCDay(),
  });
  bits.list = [];
}
function home() {
  scene = 'home';
  $('hud').hidden = $('good').hidden = $('drop').hidden = true;
  setTheScene();
  homeCard();
}
function homeCard() {
  const f = news.from, n = news.you.walks, who = f ? (f.own ? 'you' : f.name) : null, on = wearing(f?.worn);
  const first = f ? `${big(who)} walked him ${ago(f.at)}:` : 'He has come straight from the dogs’ home.';
  const others = news.walking > 0 ? `${news.walking === 1 ? 'Somebody else is' : news.walking + ' other people are'} walking him right now. He doesn’t find this strange, so nor should you.` : news.total ? `Walks so far: ${news.total}. Same dog every time.` : '';
  show(
    el('h1', '', n ? 'It’s your turn with Gerald.' : 'There is one dog. It’s your turn to walk him.'),
    n ? null : el('p', '', 'His name is Gerald and the whole internet shares him. Get him to the next gate in 90 seconds.'),
    el('p', '', first + (f ? '' : ' Nobody has ruined him yet.')), f ? el('p', 'quote', '“' + f.line + '”') : null,
    on.length || f?.tow ? el('p', '', `Still ${list([on.length ? 'wearing ' + list(on) : '', f.tow ? 'towing ' + TOWS[f.tow] : ''].filter(Boolean))}.`) : null,
    traits(),
    acts(['Take the leash', takeLeash, true], news.diary.length ? ['His diary', diary] : null, news.you.shelf.length ? ['Your shelf', shelf] : null),
    others ? el('p', 'small', others) : null,
  );
}
function diary() {
  const ul = el('ul', 'diary');
  for (const d of news.diary) { const li = el('li'); li.append(el('i', '', `${big(d.name)}, ${ago(d.at)}`), el('span', '', d.line), el('i', '', d.kept ? `${big(d.kept)} kept ${theItem(d.item)}.` : `Sent on with ${say(d.item)}.`)); ul.append(li); }
  show(el('h2', '', 'Gerald’s diary'), ul, acts(['Close', back, true]));
}
function shelf() {
  const row = el('div', 'shelf');
  for (const s of news.you.shelf) row.append(itemPicture(s.item));
  const last = news.you.shelf.at(-1);
  show(el('h2', '', 'Things Gerald brought you'), row, el('p', 'small', `The latest is ${say(last.item)}, from ${last.from}.`), acts(['Close', back, true]));
}
const back = () => (scene === 'home' ? homeCard() : lastCard());

function takeLeash() {
  hide();
  remember();
  scene = 'meet';
  walk = { id: null, early: [], from: news.from, tips: new Set(), found: new Set(), kept: false, quarter: 0, praised: {}, reward: null, caption: 'A lovely walk, considering.', photographed: false };
  link.post({ t: 'start', from: news.from?.id || '', look });
  world.go();
}
function meet() {
  const kind = world.dog.mouth, f = walk.from, n = news.you.walks;
  if (!kind) return setOff();
  const hello = n >= 3 ? 'He remembers you. ' : n ? 'He knows you. ' : '';
  const line = !f ? 'He found it at the dogs’ home.' : f.own ? 'It’s the one you gave him. Nobody else has been.' : `It’s from ${f.name}. Keep it and it goes on your shelf${f.taken ? '' : ', and they earn a vote'}.`;
  show(itemPicture(kind, 'gift'), el('h2', '', `${hello}He brought you ${say(kind)}.`), el('p', '', line),
    acts([`Keep ${theItem(kind)}`, () => { walk.kept = true; world.dog.mouth = null; tellAll({ t: 'keep' }); setOff(); }, true], ['Let him carry it', setOff]));
}
function setOff() {
  hide();
  scene = 'walk';
  world.start();
  $('hud').hidden = $('good').hidden = $('drop').hidden = false;
  tip('pull', touchy ? 'Drag anywhere to pull the leash. Let go of the screen to give him slack.' : 'Hold the mouse button and point where you want to pull. Release to give him slack.', 3);
}
function arrived() {
  scene = 'over';
  const r = world.result, item = world.dog.mouth || 'stick';
  $('hud').hidden = $('good').hidden = $('drop').hidden = true;
  if (!walk.photographed) snap({ caption: r.delivered ? 'A lovely walk, considering.' : 'Nearly.' });
  wrote = tell(r, 0);
  news.you.walks++;
  store.set('walks', news.you.walks);
  tellAll({ t: 'arrived', delivered: r.delivered, left: r.left, tally: r.tally, worn: r.worn, tow: r.tow, wet: r.wet, item });
  setTimeout(photoCard, r.delivered ? 1500 : 300);
}
function photoCard() {
  if (scene !== 'over') return;
  const r = world.result, state = [r.wet ? 'soaked' : '', wearing(r.worn).length ? 'wearing ' + list(wearing(r.worn)) : '', r.tow ? 'dragging ' + TOWS[r.tow] : ''].filter(Boolean);
  const frame = el('div', 'photo'), copy = el('canvas'); copy.width = photo.width; copy.height = photo.height; copy.getContext('2d').drawImage(photo, 0, 0, photo.width, photo.height);
  frame.append(copy, el('span', '', walk.caption));
  show(frame, el('h2', '', r.delivered ? `Delivered${state.length ? ', ' + list(state) : ', dry and dignified'}.` : 'Out of time. The next stranger came to fetch him.'), el('p', 'quote', '“' + wrote + '”'),
    acts(['Choose his present', presentCard, true], ['Save the photo', () => { try { const a = el('a'); a.href = photo.toDataURL('image/png'); a.download = 'gerald.png'; a.click(); } catch { toast('This browser won’t let go of the photo.'); } }]));
}
function presentCard() {
  const kinds = [...new Set([world.dog.mouth, ...walk.found].filter(isItem))].reverse().slice(0, 3);
  if (kinds.length < 2) kinds.push('stick');
  const row = el('div', 'picks');
  for (const k of new Set(kinds)) { const b = el('button'); b.append(itemPicture(k), el('span', '', big(say(k)))); b.onclick = () => { sound.wake(); tellAll({ t: 'send', item: k }); hide(); world.leave(k); scene = 'off'; }; row.append(b); }
  show(el('h2', '', 'What should he take to the next person?'), el('p', '', 'If they keep it, you earn a vote.'), row);
}
function lastCard() {
  scene = 'after';
  const p = Object.entries(walk.praised), on = wearing(world.dog.worn), r = world.result, ul = el('ul', 'traits');
  for (const [k, n] of p) { const li = el('li'); li.append(picture('', 60, 60, (g) => { g.scale(100, 100); drawIcon(g, k); }), el('span', '', big(HABITS[k].did) + (n > 1 ? `, ${n} times` : '') + '.')); ul.append(li); }
  const vote = walk.reward === true ? 'You earned a vote for getting him there.' : walk.reward === false ? 'Your vote is on its way. The ballot box needs a couple of minutes between votes.' : r.delivered ? '' : 'Get him to the gate in time to earn a vote.';
  show(el('h2', '', `Off he goes${on.length ? ', still wearing ' + list(on) : ''}.`), el('p', '', p.length ? 'You said “good boy” for these. He’ll do a little more of them now, for everybody:' : 'You never said “good boy”. He noticed. Next time, tap when he does something you want the whole world to put up with.'), p.length ? ul : null,
    vote ? el('p', 'small', vote) : null, acts(['Walk him again', again, true], news.diary.length ? ['His diary', diary] : null));
}
function again() { link.send({ t: 'home' }); remember(); seed = Math.floor(Math.random() * 1e9); cam = null; home(); }

// ---------- the server ----------
// Things about this walk, kept back until the server has given it a number.
function tellAll(m) { if (walk.id) link.post({ ...m, id: walk.id }); else walk.early.push(m); }
const link = new Link((m) => {
  if (m.t === 'dog') {
    heard = true;
    news = { ...m, you: { walks: Math.max(m.you.walks, m.known ? 0 : store.get('walks', 0)), shelf: m.you.shelf } };
    if (scene === 'home') home();
    for (const n of m.news || []) toast(`${big(n.name)} kept ${theItem(n.item)} you sent!`, 'gold', 6500);
  } else if (m.t === 'mind') {
    Object.assign(news, { here: m.here, walking: m.walking, total: m.total });
    if (m.scores) { news.scores = m.scores; news.week = m.week; if (scene === 'walk') world.setHabits(m.scores); else if (scene === 'home' && !$('card').hidden && $('sheet').children[0]?.tagName?.toLowerCase() === 'h1') homeCard(); }
  } else if (m.t === 'walk') {
    if (walk && !walk.id) { walk.id = m.id; for (const e of walk.early.splice(0)) link.post({ ...e, id: m.id }); }
  } else if (m.t === 'learned') {
    const says = HABITS[m.habit]?.says[m.level - 1];
    if (says) toast(m.yours ? `Your doing. Everybody’s Gerald now: “${says}.”` : `${big(m.name)} has changed him: “${says}.”`, 'gold', 5500);
  } else if (m.t === 'kept') toast(`${big(m.name)} kept ${theItem(m.item)} you sent!`, 'gold', 6500);
  else if (m.t === 'written') wrote = m.line;
  else if (m.t === 'reward') {
    if (m.kind === 'gerald_delivered') { if (walk) walk.reward = m.granted; if (m.granted) toast('Delivered. One vote for you.', 'gold'); if (scene === 'after') lastCard(); } else if (m.kind === 'present_kept' && m.granted) toast('Your present was kept. One vote for you.', 'gold');
    else if (m.kind === 'taught' && m.granted) toast('You taught him something he loves. One idea for you.', 'gold', 6000);
  } else if (m.t === 'taken') { scene = 'taken'; show(el('h2', '', 'You’re already walking him in another tab.'), acts(['Walk him here instead', () => { link.takeBack(); home(); }, true])); }
});

// ---------- fingers ----------
let touchy = 'ontouchstart' in window;
const hold = { id: null, x: 0, y: 0, x0: 0, y0: 0, since: 0, moved: false, touch: false }, keys = new Set();
function praise() {
  if (scene !== 'walk') return;
  const r = world.praise();
  if (!r) return;
  if (r.counted) { walk.praised[r.habit] = (walk.praised[r.habit] || 0) + 1; tellAll({ t: 'praise', h: r.habit }); toast(`He’ll do more ${HABITS[r.habit].did}, for everybody.`, '', 2600); } else toast('He’s heard that enough for one walk.', '', 2200);
}
canvas.addEventListener('pointerdown', (e) => {
  sound.wake();
  if (hold.id !== null || e.button > 0) return;
  e.preventDefault?.();
  Object.assign(hold, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, since: performance.now(), moved: false, touch: e.pointerType === 'touch' });
  if (hold.touch) touchy = true;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== hold.id) return; hold.x = e.clientX; hold.y = e.clientY; if (Math.hypot(hold.x - hold.x0, hold.y - hold.y0) > 11) hold.moved = true; });
const lift = (e) => { if (e.pointerId !== hold.id) return; hold.id = null; if (e.type === 'pointerup' && !hold.moved && performance.now() - hold.since < 260) praise(); };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
const ARROWS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd' };
window.addEventListener('keydown', (e) => {
  const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.metaKey || e.ctrlKey || e.altKey || scene !== 'walk') return;
  if (ARROWS[k]) { keys.add(ARROWS[k]); e.preventDefault?.(); }
  if (k === ' ') { e.preventDefault?.(); if (!e.repeat) praise(); }
  if (k === 'x' && !e.repeat) world.letGo();
});
window.addEventListener('keyup', (e) => { const k = e.key?.length === 1 ? e.key.toLowerCase() : e.key; keys.delete(ARROWS[k]); });
window.addEventListener('blur', () => { keys.clear(); hold.id = null; });
$('good').onclick = () => { sound.wake(); praise(); };
$('drop').onclick = () => { sound.wake(); world.letGo(); };
$('sound').onclick = () => { const on = sound.toggle(); store.set('sound', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; };
$('sound').textContent = sound.on ? 'Sound on' : 'Sound off';

// Which way you're pulling, 0 to 1 hard. A finger drags from where it landed; a mouse points.
function pulling(view) {
  let x = 0, y = 0;
  if (keys.size) { x = keys.has('r') - keys.has('l'); y = (keys.has('d') - keys.has('u')) / YK; const L = Math.hypot(x, y) || 1; return { x: x / L, y: y / L }; }
  if (hold.id === null || (!hold.moved && performance.now() - hold.since < 200)) return { x, y };
  let full = 74;
  if (hold.touch) { x = hold.x - hold.x0; y = hold.y - hold.y0; } else { const [mx, my] = toScreen(view, world.me.x, world.me.y, 0.7); x = hold.x - mx; y = hold.y - my; full = view.S * 2.2; }
  y /= YK;
  const L = Math.hypot(x, y), s = clamp((L - full * 0.12) / (full * 0.88), 0, 1);
  return L ? { x: (x / L) * s, y: (y / L) * s } : { x: 0, y: 0 };
}

// ---------- pictures ----------
function snap(e) {
  const w = world, d = w.dog, g = photo.getContext('2d'), xs = [d.x, w.me.x, ...w.caught.map((c) => c.x)], ys = [d.y, w.me.y], mid = (l) => (Math.min(...l) + Math.max(...l)) / 2, wide = Math.max(...xs) - Math.min(...xs);
  const v = viewFor(photo.width, photo.height, mid(xs) + 0.1, clamp(1.75 - wide * 0.12, 1.05, 1.5));
  v.v = clamp(mid(ys) * YK - 1.15, 0, 5);
  drawWorld(g, w, v, bits, { bubbles: false });
  walk.caption = e.caption;
  walk.photographed = true;
}
function lookAt(dt) {
  const d = world.dog, me = world.me, wide = W >= 780, open = !$('card').hidden, base = viewFor(W, H, 0), tall = H / base.S;
  let x = scene === 'home' || scene === 'taken' ? -4.6 : scene === 'meet' ? (world.phase === 'arrive' ? clamp(d.x + 0.8, -4.6, -0.4) : -0.4) : scene === 'walk' ? (d.x + me.x) / 2 + (wide ? 1.7 : 1.1) : scene === 'over' ? world.next.x - 0.4 : world.next.x - Math.min(3, Math.max(0, (world.t - (world.leftAt || 0)) * 0.5)), y = base.v;
  if (scene === 'walk') { x = clamp(x, Math.max(d.x, me.x) - W / base.S / 2 + 1, Math.min(d.x, me.x) + W / base.S / 2 - 0.9); if (tall < 12) y += clamp((Math.min(d.y, me.y) - 3.4) * 0.3, -0.7, 0.25); }
  if (open) { if (wide) x += 220 / base.S; else y = 5 * YK - 0.9 + tall * (H < 480 ? 0.1 : 0.27); }
  if (!cam) cam = { x, v: y };
  const k = 1 - Math.exp(-dt * (scene === 'walk' ? 5 : 3.5));
  cam.x += (x - cam.x) * k; cam.v += (y - cam.v) * k;
  return Object.assign(base, { x: cam.x, v: cam.v });
}
{ const g = $('paw').getContext('2d'); g.translate(34, 34); g.scale(68, 68); oval(g, 0, 0, 0.42, 0.42, '#fff', 0.06); oval(g, 0, 0.1, 0.16, 0.13, INK, 0); for (const [x, y] of [[-0.2, -0.04], [-0.08, -0.17], [0.08, -0.17], [0.2, -0.04]]) oval(g, x, y, 0.065, 0.085, INK, 0); }

// ---------- every frame ----------
let before = performance.now(), ticked = 0;
function react(e) {
  const near = clamp(1.35 - Math.abs(e.x - world.me.x) / 9, 0, 1);
  bits.react(e, world);
  sound.play(e, world, near);
  if (e.type === 'met') setTimeout(() => { if (scene === 'meet') meet(); }, 850);
  if (e.type === 'moment' && walk) snap(e);
  if (e.type === 'home' || e.type === 'fetched') arrived();
  if (e.type === 'late') { hold.id = null; keys.clear(); $('drop').hidden = $('good').hidden = true; toast('Time’s up. The next stranger is coming to fetch him.'); }
  if (scene !== 'walk') return;
  if (e.type === 'notice') tip('notice', { pigeon: 'Gerald has seen a pigeon. Tug him off it, or enjoy it.' }[e.habit] || 'The bubble is what he wants. Tug to talk him out of it.');
  if (e.type === 'do') tip('praise', 'Tap to say “good boy”. He’ll do more of whatever he’s doing, for everyone, forever.', 3);
  if (e.type === 'sat') tip('sat', 'He’s sat down. Stop pulling and he’ll get up in his own time.');
  if (e.type === 'loose') tip('loose', 'He’s off! Run and grab the end of the leash.');
  if (e.type === 'caught') tip('caught', `The leash has collected ${TOWS[e.kind]}. It comes too.`);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
  before = now;
  try {
    const view = lookAt(dt), w = world;
    w.input = scene === 'walk' && w.phase === 'walk' ? pulling(view) : { x: 0, y: 0 };
    w.advance(dt);
    for (const e of w.events.splice(0)) react(e);
    bits.step(dt);
    if (scene === 'walk' && w.dog.mouth) walk.found.add(w.dog.mouth);
    const busker = w.people.find((p) => p.role === 'busker');
    sound.walk(w, busker ? clamp(1.2 - Math.abs(busker.x - w.me.x) / 7, 0, 1) : 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWorld(ctx, w, view, bits);
    if (scene === 'walk') {
      if (hold.id !== null && hold.touch && hold.moved) { ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.moveTo(hold.x0, hold.y0); ctx.lineTo(hold.x, hold.y); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke(); oval(ctx, hold.x0, hold.y0, 12, 12, '#fff', 3); oval(ctx, hold.x, hold.y, 24, 24, '#fff', 3); ctx.globalAlpha = 1; }
      const s = Math.ceil(w.left), far = clamp(w.dog.x / GOAL, 0, 1), clock = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if ($('clock').textContent !== clock) { $('clock').textContent = clock; $('clock').className = s <= 10 ? 'short' : ''; if (s <= 10 && s > 0 && s !== ticked) sound.play({ type: 'tick' }, w); ticked = s; }
      $('done').style.width = $('paw').style.left = (far * 100).toFixed(1) + '%';
      $('drop').textContent = w.loose ? 'Run!' : 'Let go';
      const q = Math.floor(far * 4);
      if (q > walk.quarter) { walk.quarter = q; tellAll({ t: 'way', m: Math.round(w.dog.x) }); }
    }
    if (scene === 'off' && w.phase === 'off' && w.t - w.leftAt > 3.6) lastCard();
  } catch (err) { console.error(err); }
}
function resize() {
  W = Math.max(200, window.innerWidth); H = Math.max(200, window.innerHeight); dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
}
window.addEventListener('resize', resize);
resize();
home();
requestAnimationFrame(frame);

export const probe = { get world() { return world; }, get scene() { return scene; }, get walk() { return walk; }, get news() { return news; }, get heard() { return heard; }, link, sound, photo, bits };
