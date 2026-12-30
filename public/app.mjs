// Hidden in the Picture: the camera, the brush, the buttons.
import { TAU } from './brush.mjs';
import { K, Pen } from './props.mjs';
import { PH, PW, makeScene, namesNear, themeOf, thingAt } from './scenes.mjs';
import { MAX_OPS, POSES, POSE_KEYS, SIZES, STAMPS, clipBody, distanceTo, drawBody, drawEyes, drawTag, lasted, mood, paintDab } from './body.mjs';
import { Easel, drawRegion, newCanvas } from './easel.mjs';
import { Poke, Runner, Stare, hangOnWall, label, youHere } from './actors.mjs';
import { Replay, summary, whereabouts } from './replay.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const $ = (id) => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d');
const PAINT_TIME = 60_000, TOO_FAR = 0.34;
let W = 1, H = 1, dpr = 1;

let mode = 'intro'; // intro, place, paint, frozen, seek, replay
let easel = null, museumBack = 'intro';
const cam = { x: PW / 2, y: PH / 2, z: 0.3 };
let glide = null, spin = null;
const world = { picture: 0, pictures: [], hiders: new Map(), skew: 0 };
const me = { taps: { left: 5, wait: 0 }, restAt: 0, mine: [], letter: null, heard: false };
let draft = null, live = null, waiting = null, replay = null, actors = [], held = null;
const brush = { tool: 'line', size: 1, ink: '#d9553f', recent: [] };
let peeking = false, paintEnds = 0, lastTick = 0, giggled = 0;

const clock = () => Date.now() + world.skew;
const current = () => world.pictures.find((p) => p.current) || world.pictures.at(-1);
const here = () => world.pictures.find((p) => p.id === world.picture);
const minedHere = () => me.mine.find((h) => h.picture === world.picture);
const minedNow = () => me.mine.find((h) => h.picture === current()?.id);
const plural = (n, one, many) => (n === 1 ? one : n + ' ' + many);

let soundOn = true;
try { soundOn = localStorage.getItem('hidden_sound') !== 'off'; } catch {}
const sound = new Sound(soundOn);

// ---------- words on screen ----------
function toast(text, kind = '', ms = 3200) {
  const box = $('toasts');
  while (box.children.length > 2) box.children[0].remove();
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = text;
  box.append(el);
  setTimeout(() => el.remove(), ms);
}
function card({ title, text = '', note = '', portrait = null, acts = [], dim = true }) {
  const sheet = $('sheet');
  sheet.replaceChildren();
  const put = (tag, words, cls = '') => { const el = document.createElement(tag); if (words) el.textContent = words; if (cls) el.className = cls; sheet.append(el); return el; };
  if (portrait) paintPortrait(put('canvas', '', 'portrait'), portrait);
  put('h1', title);
  if (text) put('p', text);
  if (acts.length) {
    const row = put('div', '');
    row.id = 'acts';
    acts.forEach(([words, act], i) => { const b = document.createElement('button'); b.textContent = words; if (!i) b.className = 'main'; b.onclick = () => { sound.wake(); sound.play('click'); closeCard(); act?.(); }; row.append(b); });
  }
  if (note) put('p', note, 'small');
  $('card').className = dim ? 'dim' : '';
  $('card').hidden = false;
}
function closeCard() { $('card').hidden = true; }

const scenes = new Map();
function sceneFor(theme, seed) {
  const key = theme + seed;
  if (!scenes.has(key)) { if (scenes.size > 4) scenes.delete(scenes.keys().next().value); scenes.set(key, makeScene(theme, seed)); }
  return scenes.get(key);
}
// A piece of the painting with somebody in it, exactly as they were painted.
function paintPortrait(el, f, wide = 330) {
  const w = 480, h = 360, s = w / wide, tall = h / s, c = el.getContext('2d');
  el.width = w; el.height = h;
  const x = Math.max(wide / 2, Math.min(PW - wide / 2, f.x)), y = Math.max(tall / 2, Math.min(PH - tall / 2, f.y));
  c.setTransform(s, 0, 0, s, w / 2 - x * s, h / 2 - y * s);
  drawRegion(c, sceneFor(f.theme, f.pseed), x - wide / 2, y - tall / 2, x + wide / 2, y + tall / 2);
  c.translate(f.x, f.y);
  drawBody(c, f, { edge: 0.12 });
  drawEyes(c, f, { lids: 0.4 });
  if (f.bot) drawTag(c, f);
}

// ---------- modes ----------
function setMode(next) {
  mode = next;
  $('seek').hidden = next !== 'seek';
  $('place').hidden = next !== 'place';
  $('paint').hidden = $('timer').hidden = next !== 'paint';
  $('caption').hidden = $('skip').hidden = next !== 'replay';
  $('top').hidden = next === 'replay' || next === 'frozen';
  $('tools').hidden = next === 'paint' || next === 'place';
  $('zoom').hidden = next === 'replay' || next === 'frozen' || next === 'intro' || next === 'paint';
  document.body.className = next === 'paint' ? 'busy painting' : next === 'place' ? 'busy' : '';
  if (next !== 'seek') look(true);
  hud();
}
function hud() {
  const p = here();
  if (!p) return;
  $('t-name').textContent = themeOf(p.theme).title;
  const crowd = p.people ? plural(p.people, '1 person', 'people') + ' hiding' : 'nobody hiding';
  $('t-count').textContent = mode === 'paint' ? 'Touch the picture for a colour, touch yourself to paint' : mode === 'place' ? 'Drag yourself somewhere clever' : crowd + (p.bots ? ' + ' + plural(p.bots, '1 bot', 'bots') : '') + (p.here > 1 ? ' · ' + p.here + ' here now' : '') + (link.practice ? ' · practice' : '');
  $('b-me').textContent = minedHere() ? 'My spot' : 'Hide me';
  const left = me.taps.left, dots = $('dots');
  while (dots.children.length < 5) dots.append(document.createElement('i'));
  for (let i = 0; i < 5; i++) dots.children[i].className = i < left ? '' : 'gone';
  $('tapsay').textContent = left > 0 ? plural(left, '1 tap left', 'taps left') : 'New round in ' + Math.max(1, Math.ceil((me.restAt - performance.now()) / 1000)) + 's';
}

function intro() {
  setMode('intro');
  const p = here(), mine = minedHere(), missed = me.letter || me.mine.find((h) => h.news.length);
  if (!p) return;
  let title, text, note = '';
  if (p.people > 0) {
    title = p.people === 1 ? 'Somewhere in this picture, one stranger is standing perfectly still.' : `Somewhere in this picture, ${p.people} strangers are standing perfectly still.`;
    text = p.longest > 3600e3 ? `One has been there for ${lasted(p.longest)}. Nobody has noticed.` : 'Nobody has noticed.';
  } else {
    title = 'One enormous painting. You could be hiding in it.';
    text = p.bots ? `So far there are only ${plural(p.bots, '1 museum bot', 'museum bots')} in here, and they are bad at it.` : 'Nobody is in here yet.';
  }
  if (mine) { title = 'You are still in there.'; text = `You have been ${mine.as} for ${lasted(clock() - mine.born)}. ` + summary({ hider: mine }); }
  if (me.letter) { toldOf = me.letter.ended; title = me.letter.why === 'survived' ? 'Nobody ever found you.' : 'Somebody found you.'; text = me.letter.why === 'survived' ? `The picture came down and you were still in it, being ${me.letter.hider.as}.` : `You were ${me.letter.hider.as} for ${lasted(me.letter.ended - me.letter.hider.born)}.`; }
  if (link.practice) note = 'The museum isn’t answering, so this is a practice picture. Nothing here counts.';
  const acts = [];
  if (missed) acts.push(['See what you missed', () => watch(me.letter || storyOf(missed))]);
  if (!minedNow()) acts.push([me.letter ? 'Hide again' : 'Hide me in it', startPlacing]);
  acts.push([p.people + p.bots > (mine ? 1 : 0) ? 'Look for people' : 'Look around', startSeeking]);
  card({ title, text, note, acts, dim: false });
}

function startSeeking() {
  closeCard();
  setMode('seek');
  if (!glide) glideTo(cam.x, cam.y, cam.z < TOO_FAR ? Math.max(0.55, Math.min(0.9, W / 1500)) : Math.min(cam.z, 2), 900);
  if (me.letter) setTimeout(() => me.letter && gotYou(me.letter), 700); // it may have come while a card was up
  if (!startSeeking.said) { startSeeking.said = true; toast('Drag to look around. Tap anybody suspicious.', '', 4500); }
}

function startPlacing() {
  closeCard();
  if (here() && !here().current) { link.send({ t: 'visit', picture: current().id }); startPlacing.next = true; return; }
  if (minedNow()) return mySpot();
  setMode('place');
  const z = Math.max(0.75, Math.min(1.25, W / 700));
  draft = { x: Math.round(cam.x), y: Math.round(cam.y), pose: draft?.pose || 'stand', flip: false, paint: [], names: [], as: '' };
  draft.x = Math.max(120, Math.min(PW - 120, draft.x)); draft.y = Math.max(120, Math.min(PH - 120, draft.y));
  glideTo(draft.x, draft.y + 60 / z, z, 700);
  renameDraft(); posesOn();
}
function renameDraft() {
  if (!draft || !easel) return;
  draft.names = namesNear(easel.scene, draft.x, draft.y);
  draft.as = draft.names[0] || '';
  sayAs();
}
function sayAs() { const b = document.createElement('b'); b.textContent = draft.as; $('as').replaceChildren('I am ', b); $('as').title = 'Tap to be something else'; }
function posesOn() { for (const b of $('poses').children) b.setAttribute('aria-pressed', String(b.dataset.pose === draft?.pose)); }

function startPainting() {
  if (!draft) return;
  setMode('paint');
  paintEnds = performance.now() + PAINT_TIME;
  lastTick = 0;
  live = null;
  const [x0, y0, x1, y1] = POSES[draft.pose].box, z = Math.max(1, Math.min(4, (W * 0.5) / (x1 - x0), ((H - 250) * 0.62) / (y1 - y0)));
  glideTo(draft.x, draft.y + 46 / z, z, 600);
  draft.scale = Math.min(6, z * dpr);
  draft.sprite = null;
  startPainting.warned = false;
  const c = sample(W / 2, H * 0.12);
  if (c) dip(c);
  toolsOn();
}

function freeze(forced) {
  if (mode !== 'paint') return;
  if (live) commit();
  if (!forced && !draft.paint.length && !startPainting.warned) { startPainting.warned = true; return toast('You are still completely white. Press again if you dare.', 'hot'); }
  waiting = { x: draft.x, y: draft.y, pose: draft.pose, flip: draft.flip, paint: draft.paint, as: draft.as, theme: here()?.theme, seed: here()?.seed };
  setMode('frozen');
  frozenAt = performance.now();
  sound.play('freeze');
  sendHide();
}
let frozenAt = 0;
function sendHide() {
  if (!waiting) return;
  const { theme, seed, ...body } = waiting;
  if (!link.send({ t: 'hide', ...body })) toast('Holding your breath until the museum answers…', '', 5000);
}
function hidden(h) {
  world.hiders.set(h.id, h);
  me.mine = [...me.mine.filter((o) => o.id !== h.id), h];
  const again = mode !== 'frozen';
  if (!link.practice) waiting = null;
  if (again) return hud();
  setTimeout(() => {
    if (mode !== 'frozen') return;
    draft = null;
    card({ title: `You are now ${h.as}.`, text: 'You stay here, even after you close the game. Try not to giggle.', portrait: { ...h, theme: h.theme, pseed: h.pseed }, acts: [['Now find the others', startSeeking]], note: link.practice ? 'Practice only: the museum isn’t answering right now.' : 'Stay hidden while ten different people search the picture and you earn an idea.' });
  }, Math.max(0, 1900 - (performance.now() - frozenAt)));
}

function storyOf(h) { return { why: 'hiding', hider: h, news: h.news, theme: h.theme, pseed: h.pseed, ended: clock() }; }
function watch(story) {
  closeCard();
  setMode('replay');
  const scene = sceneFor(story.theme, story.pseed);
  held = { easel, cam: { ...cam } };
  if (easel.scene !== scene) easel = new Easel(scene, { most: 40 });
  replay = new Replay(story, performance.now() + 500);
  const h = story.hider, z = Math.max(0.6, Math.min(1.5, Math.min(W, H) / 560));
  cam.x = h.x; cam.y = h.y + 30 / z; cam.z = z;
  glide = null;
}
function endReplay() {
  if (!replay) return;
  const s = replay.story;
  if (s.why === 'hiding') cam.z = Math.max(0.5, cam.z); else Object.assign(cam, held.cam);
  if (held.easel !== easel) { easel = held.easel; Object.assign(cam, held.cam); }
  replay = null; held = null;
  link.send({ t: 'read' });
  for (const h of me.mine) h.news = [];
  me.letter = null;
  setMode('intro');
  const h = s.hider, time = lasted(s.ended - h.born), look = ['Look for people', startSeeking];
  if (s.why === 'found') card({ title: `${s.by} found you after ${time}.`, text: `You hid as ${h.as}. ` + summary(s), portrait: { ...h, theme: s.theme, pseed: s.pseed }, acts: minedNow() ? [look] : [['Hide again', startPlacing], look] });
  else if (s.why === 'survived') card({ title: 'You were never found.', text: `You were ${h.as} for ${time}. ` + summary(s), portrait: { ...h, theme: s.theme, pseed: s.pseed }, acts: [['Hide in the new picture', startPlacing], ['See the museum', openMuseum], look] });
  else card({ title: 'Still hidden.', text: `${time} as ${h.as}. ` + summary(s), acts: [look] });
}

function mySpot() {
  const h = minedHere();
  if (!h) return startPlacing();
  glideTo(h.x, h.y, Math.max(cam.z, 1), 800);
  const togo = Math.max(0, 10 - h.searchers), acts = [['Leave me here', startSeeking]];
  if (h.news.length) acts.unshift(['See what you missed', () => watch(storyOf(h))]);
  acts.push(['Come out and hide somewhere else', () => { waiting = null; link.send({ t: 'out', id: h.id }); world.hiders.delete(h.id); me.mine = me.mine.filter((o) => o !== h); startSeeking(); }]);
  card({ title: `You have been ${h.as} for ${lasted(clock() - h.born)}.`, text: summary({ hider: h }), note: togo ? `${plural(togo, 'One more person has', 'more people have')} to search the picture before you earn an idea.` : 'Ten people have searched and missed you. Now it’s about the golden frame.', acts, portrait: { ...h, theme: h.theme, pseed: h.pseed } });
}
function choosePicture() {
  const list = [...world.pictures].reverse();
  card({
    title: themeOf(here()?.theme).title,
    text: list.length > 1 ? 'A new painting goes up every week. Last week’s stays on the wall a little longer: no new hiders, but some people are still in it.' : `A new painting goes up in ${lasted(Math.max(60e3, current().openedAt + 7 * 864e5 - clock()))}. Whoever is still hiding then can stay another week.`,
    acts: [...list.map((p) => [(p.id === world.picture ? 'Stay with ' : 'Go to ') + themeOf(p.theme).title + (p.people ? ` (${p.people} hiding)` : ''), () => { if (p.id !== world.picture) link.send({ t: 'visit', picture: p.id }); startSeeking(); }]), ['See the museum next door', openMuseum]],
  });
}

// ---------- the museum next door ----------
function openMuseum() { museumBack = mode; if (link.send({ t: 'museum' })) return; toast('The museum isn’t answering.'); }
function showMuseum(frames) {
  $('museum').hidden = false;
  $('m-note').textContent = frames.length ? 'The people who stood still the longest, exactly as they were painted.' : 'Nobody hangs here yet. Stand still long enough and it could be you.';
  const box = $('frames'), jobs = [];
  box.replaceChildren();
  for (let i = 0; i < Math.max(6, frames.length); i++) {
    const f = frames[i], fig = document.createElement('figure'), hang = document.createElement('div'), cap = document.createElement('figcaption');
    hang.className = 'hang';
    if (f) {
      const el = document.createElement('canvas'), who = document.createElement('b');
      hang.append(el);
      who.textContent = f.name + (f.mine ? ' (you)' : '');
      cap.append(who, `hid as ${f.as} for ${lasted(f.ended - f.born)}. ` + (f.why === 'found' ? `Found by ${f.by}.` : f.why === 'survived' ? 'Never found.' : 'Walked out unseen.'));
      jobs.push(() => paintPortrait(el, f));
    } else { const s = document.createElement('span'); s.textContent = 'Reserved for somebody patient'; hang.append(s); cap.textContent = 'This could be you'; }
    fig.append(hang, cap);
    box.append(fig);
  }
  const next = () => { if (!jobs.length || $('museum').hidden) return; jobs.shift()(); requestAnimationFrame(next); };
  requestAnimationFrame(next);
}
function closeMuseum() { $('museum').hidden = true; if (mode === 'intro' || museumBack === 'intro') intro(); }

// ---------- messages from the museum ----------
let link = { practice: null, send: () => false, tick() {} };
function hear(m) {
  if (m.t === 'world') {
    world.skew = m.now - Date.now();
    const old = here();
    world.pictures = m.pictures; world.picture = m.picture;
    world.hiders = new Map(m.hiders.map((h) => [h.id, h]));
    const p = here(), scene = sceneFor(p.theme, p.seed);
    if (!easel || (mode !== 'replay' && easel.scene !== scene)) { easel = new Easel(scene); if (!old) homeView(); }
    if (held) held.easel = held.easel?.scene === scene ? held.easel : new Easel(scene);
    if (m.fresh && (mode === 'place' || mode === 'paint' || mode === 'seek')) { draft = null; intro(); toast('The museum has hung a fresh painting!', 'gold', 5000); }
    if (startPlacing.next) { startPlacing.next = false; startPlacing(); }
    if (waiting && link.live) { if (waiting.theme === current().theme && waiting.seed === current().seed) sendHide(); else waiting = null; }
    if (mode === 'intro' && $('museum').hidden && !me.heard) intro();
    hud();
  } else if (m.t === 'you') {
    me.mine = m.mine; me.letter = m.letter;
    setTaps(m.taps);
    for (const h of m.mine) if (h.picture === world.picture) world.hiders.set(h.id, h);
    // Only redraw the opening card while it is still the opening card.
    if (mode === 'intro' && $('museum').hidden && (!me.heard || m.letter || m.mine.length) && !introBusy()) intro();
    else if (m.letter) gotYou(m.letter);
    me.heard = true;
    hud();
  } else if (m.t === 'count') {
    const p = world.pictures.find((o) => o.id === m.id);
    if (p) Object.assign(p, m);
    hud();
  } else if (m.t === 'new') world.hiders.set(m.hider.id, m.hider);
  else if (m.t === 'gone') { world.hiders.delete(m.id); sprites.delete(m.id); }
  else if (m.t === 'poke') actors.push(new Poke(m.x, m.y, performance.now(), m.n, '#4a6fa5'));
  else if (m.t === 'tapped') tapped(m);
  else if (m.t === 'found') found(m);
  else if (m.t === 'hidden') hidden(m.hider);
  else if (m.t === 'no') {
    waiting = null;
    const why = { already: 'You are already hiding in here.', full: 'The painting is full. Find somebody first.', old: 'Nobody new can hide in last week’s picture.' }[m.why] || 'The museum wouldn’t have it. Try again.';
    if (mode === 'frozen') { draft = null; setMode('seek'); }
    toast(why, 'hot', 5000);
  } else if (m.t === 'caught') {
    me.letter = m.letter;
    me.mine = me.mine.filter((h) => h.id !== m.letter.hider.id);
    const busy = mode === 'paint' || mode === 'place' || mode === 'replay' || mode === 'frozen';
    if (m.letter.why === 'survived') { if (!busy) intro(); }
    else if (busy || mode === 'intro') toast(`${m.letter.by} found you!`, 'hot', 5000);
    else setTimeout(() => { if (me.letter === m.letter) gotYou(m.letter); }, 2600);
    hud();
  } else if (m.t === 'felt') {
    if (mode === 'replay') return;
    if (m.how === 'pass') toast(`${m.n} is looking your way…`);
    else if (m.how === 'stare') toast(`${m.n} is staring right at you. Don’t breathe.`, 'hot');
    else { toast(`${m.n} tapped ${whereabouts(m)}!`, 'hot', 4500); sound.play('near'); }
  } else if (m.t === 'reward') {
    if (m.kind === 'found') toast(m.granted ? 'A real person! You earned a vote.' : 'A real person! Your next vote is still warming up.', m.granted ? 'gold' : '', 5000);
    else if (m.kind === 'patient') toast(m.granted ? 'Ten people searched and missed you. You earned an idea!' : 'Ten people missed you! Your idea arrives when the last one has cooled down.', 'gold', 7000);
    if (m.granted) sound.play('reward');
  } else if (m.t === 'museum') showMuseum(m.frames);
}
// Found while out looking for others (or while the line was down).
let toldOf = 0;
function gotYou(letter) {
  if (mode !== 'seek' || !$('card').hidden || toldOf === letter.ended) return;
  toldOf = letter.ended;
  const survived = letter.why === 'survived';
  card({
    title: survived ? 'Nobody ever found you.' : `${letter.by} got you!`, text: `You lasted ${lasted(letter.ended - letter.hider.born)} as ${letter.hider.as}.`,
    acts: [[survived ? 'See what you missed' : 'Watch it happen', () => watch(letter)], [minedNow() ? 'My spot' : 'Hide again', () => (minedHere() ? mySpot() : startPlacing())], ['Keep looking', startSeeking]],
  });
}
// A result card (not the opening one) is showing.
function introBusy() { return !$('card').hidden && $('card').className === 'dim'; }

function setTaps(t) { me.taps = { ...t }; me.restAt = performance.now() + t.wait; }
function tapped(m) {
  setTaps(m.taps);
  hud();
  if (m.self) return toast('That’s you. Very good.', '', 2200);
  if (!m.spent) return toast('Your finger needs a rest.', '', 1800);
  if (m.hit) return;
  const o = thingAt(easel.scene, m.x, m.y), now = performance.now();
  if (o && K[o.k].f) {
    actors.push(new Stare(o, m.x, m.y, now));
    actors.push(new Words(`That is ${o.name}. It is disappointed in you.`, m.x, o.box[1] - 14, now));
    sound.play(o.k === 'sheep' ? 'baa' : 'miss');
  } else { actors.push(new Words(o ? `Just ${o.name}.` : 'Nothing there.', m.x, m.y - 30 / cam.z, now)); sound.play('miss'); }
  if (m.taps.left <= 0) setTimeout(() => toast(`Round over. Five fresh taps in ${Math.ceil(m.taps.wait / 1000)} seconds.`, '', 4500), 1500);
}
class Words {
  constructor(text, x, y, at) { Object.assign(this, { text, x, y, start: at }); }
  draw(c, now, z) { const t = (now - this.start) / 2700; if (t > 1) return false; label(c, this.text, this.x, this.y - t * 8 / z, z, { alpha: Math.min(1, (1 - t) * 4) }); return true; }
}

function found(m) {
  world.hiders.delete(m.hider.id); sprites.delete(m.hider.id);
  const now = performance.now(), dir = m.hider.x < cam.x ? -1 : 1, on = near(m.hider, 200);
  actors.push(new Runner(m.hider, { dir, at: now + (m.you ? 150 : 0) }));
  if (on) { sound.play('laugh'); setTimeout(() => sound.play('shake'), 1250); setTimeout(() => sound.play('run'), 2200); }
  const time = lasted(m.lasted);
  if (!m.you) return toast(`${m.by} found ${m.name}, ${m.as} for ${time}.`);
  glideTo(m.hider.x, m.hider.y, Math.max(cam.z, 0.8), 700);
  const p = here(), portrait = { ...m.hider, theme: p.theme, pseed: p.seed };
  setTimeout(() => {
    if (mode !== 'seek') return;
    const acts = [['Keep looking', startSeeking]];
    if (!minedNow()) acts.push(['Hide me too', startPlacing]);
    card({ title: `${m.name} hid as ${m.as}${m.hider.bot ? ', rather badly.' : ` for ${time}.`}`, text: m.hider.bot ? 'Museum bots don’t count for a vote, but well spotted.' : `You are the one who noticed.`, portrait, acts });
  }, 3600);
}

// ---------- the camera ----------
const minZoom = () => Math.min(W / (PW + 200), H / (PH + 200));
const coverZoom = () => Math.max(W / PW, H / PH);
function homeView() { cam.z = Math.min(1, coverZoom() * 1.25); cam.x = PW / 2; cam.y = PH / 2; }
function clampCam(c) {
  c.z = Math.max(minZoom(), Math.min(mode === 'paint' ? 7 : 3, c.z));
  const slackX = mode === 'paint' || mode === 'place' || mode === 'replay' ? 0 : W / 2 / c.z - 70, slackY = mode === 'paint' || mode === 'place' || mode === 'replay' ? -120 : H / 2 / c.z - 90;
  const fit = (v, size, s) => (s * 2 >= size ? size / 2 : Math.max(s, Math.min(size - s, v)));
  c.x = fit(c.x, PW, slackX); c.y = fit(c.y, PH, slackY);
}
function glideTo(x, y, z, ms) { const to = { x, y, z }; clampCam(to); glide = { from: { ...cam }, to, start: performance.now(), ms }; spin = null; }
const toWorld = (px, py) => [cam.x + (px - W / 2) / cam.z, cam.y + (py - H / 2) / cam.z];
const near = (h, pad) => Math.abs(h.x - cam.x) < W / 2 / cam.z + pad && Math.abs(h.y - cam.y) < H / 2 / cam.z + pad;
function zoomAt(px, py, k) {
  const [x, y] = toWorld(px, py);
  glide = null;
  cam.z *= k; clampCam(cam);
  cam.x = x - (px - W / 2) / cam.z; cam.y = y - (py - H / 2) / cam.z; clampCam(cam);
}
function resize() {
  W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight); dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  if (mode === 'intro') homeView();
  clampCam(cam);
}

// ---------- the brush ----------
const drop = newCanvas(1, 1), dropCtx = drop.getContext('2d', { willReadFrequently: true });
function sample(px, py) {
  try {
    dropCtx.drawImage(canvas, Math.max(0, Math.round(px * dpr) - 2), Math.max(0, Math.round(py * dpr) - 2), 4, 4, 0, 0, 1, 1);
    const d = dropCtx.getImageData(0, 0, 1, 1).data;
    return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}
function dip(c, keep = true) {
  brush.ink = c;
  $('ink').style.background = c;
  if (!keep) return;
  brush.recent = [c, ...brush.recent.filter((o) => o !== c)].slice(0, 12);
  $('recent').replaceChildren(...brush.recent.slice(1).map((o) => { const b = document.createElement('button'); b.style.background = o; b.setAttribute('aria-label', 'Colour ' + o); b.onclick = () => dip(o); return b; }));
  toolIcons();
}
const TOOLS = [['line', 'Brush'], ['fill', 'Dunk yourself in this colour'], ['stripes', 'Stripes'], ['bricks', 'Bricks'], ['wool', 'Wool'], ['teapot', 'Teapot'], ['leaf', 'Leaf'], ['dots', 'Dots']];
function toolIcons() {
  for (const b of $('kit').children) {
    const el = b.children[0], c = el.getContext('2d'), k = b.dataset.tool;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 80, 80); c.save(); c.translate(40, 40);
    c.beginPath(); c.rect(-36, -36, 72, 72); c.clip();
    if (k === 'fill') { c.beginPath(); c.ellipse(0, 0, 30, 32, 0, 0, TAU); c.fillStyle = brush.ink; c.fill(); c.strokeStyle = '#2b2028'; c.lineWidth = 4; c.stroke(); }
    else if (k === 'line') { paintDab(new Pen(c), { k, c: brush.ink, s: 1, p: [-24, 18, -10, -18, 8, 14, 24, -16] }); }
    else { c.scale(0.8, 0.8); paintDab(new Pen(c), { k, c: brush.ink, s: k === 'dots' ? 1 : 0, p: [0, 0] }); }
    c.restore();
  }
}
function toolsOn() {
  for (const b of $('kit').children) b.setAttribute('aria-pressed', String(b.dataset.tool === brush.tool));
  for (const b of $('sizes').children) b.setAttribute('aria-pressed', String(Number(b.dataset.size) === brush.size));
}
function add(op) {
  if (draft.paint.length >= MAX_OPS) return toast('That is all the paint there is.', 'hot');
  draft.paint.push(op);
  draft.sprite = null;
}
function strokeFrom(x, y) {
  const p = [Math.round(x - draft.x), Math.round(y - draft.y)];
  live = { k: brush.tool, c: brush.ink, s: brush.size, p };
}
function strokeTo(x, y) {
  const lx = Math.round(x - draft.x), ly = Math.round(y - draft.y), p = live.p;
  if (live.k === 'line') {
    if (Math.hypot(lx - p.at(-2), ly - p.at(-1)) < 3) return;
    p.push(lx, ly);
    sound.play('brush');
    if (p.length >= 240) { commit(); live = { k: 'line', c: brush.ink, s: brush.size, p: [lx, ly] }; }
  } else if (live.k === 'stripes' || live.k === 'leaf') { const d = Math.hypot(lx - p[0], ly - p[1]); if (d > 9) live.a = +(Math.atan2(ly - p[1], lx - p[0]) - (live.k === 'stripes' ? Math.PI / 2 : 0)).toFixed(2); }
  else live.p = [lx, ly];
}
function commit() { if (live) { add(live); if (live.k !== 'line') sound.play('stamp'); } live = null; }

// ---------- fingers and mice ----------
const fingers = new Map();
let grip = null, pinch = null;
function onDown(e) {
  sound.wake();
  canvas.focus?.({ preventScroll: true });
  if (mode === 'replay' || mode === 'frozen' || (mode === 'intro' && !$('card').hidden)) return;
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  glide = spin = null;
  if (fingers.size === 2) {
    if (live && live.p.length < 12) live = null; else commit();
    const [a, b] = [...fingers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    grip = null;
    return;
  }
  if (fingers.size > 2) return;
  const [x, y] = toWorld(e.clientX, e.clientY);
  grip = { kind: 'pan', px: e.clientX, py: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), moved: 0, vx: 0, vy: 0, t: performance.now() };
  if (e.button > 0) return;
  if (mode === 'place' && distanceTo(draft, x, y) < 26 / cam.z) { grip.kind = 'body'; grip.dx = draft.x - x; grip.dy = draft.y - y; }
  if (mode === 'paint') {
    if (distanceTo(draft, x, y) < 9 / cam.z) { grip.kind = 'paint'; if (brush.tool === 'fill') { add({ k: 'fill', c: brush.ink }); sound.play('stamp'); grip.kind = 'none'; } else { strokeFrom(x, y); if (brush.tool === 'line') sound.play('brush'); } }
    else { grip.kind = 'dip'; const c = sample(e.clientX, e.clientY); if (c) { dip(c, false); sound.play('dip'); } }
  }
}
function onMove(e) {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  f.x = e.clientX; f.y = e.clientY;
  if (pinch && fingers.size >= 2) {
    const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    cam.x -= (x - pinch.x) / cam.z; cam.y -= (y - pinch.y) / cam.z;
    zoomAt(x, y, d / pinch.d);
    pinch = { d, x, y };
    return;
  }
  if (!grip) return;
  const dx = e.clientX - grip.px, dy = e.clientY - grip.py, now = performance.now(), dt = Math.max(1, now - grip.t);
  grip.px = e.clientX; grip.py = e.clientY; grip.t = now;
  grip.moved = Math.max(grip.moved, Math.hypot(e.clientX - grip.x0, e.clientY - grip.y0));
  const [x, y] = toWorld(e.clientX, e.clientY);
  if (grip.kind === 'pan') {
    if (grip.moved < 7) return;
    cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(cam);
    grip.vx = grip.vx * 0.6 + (dx / dt) * 0.4; grip.vy = grip.vy * 0.6 + (dy / dt) * 0.4;
  } else if (grip.kind === 'body') moveDraft(x + grip.dx, y + grip.dy);
  else if (grip.kind === 'paint' && live) strokeTo(x, y);
  else if (grip.kind === 'dip') { const c = sample(e.clientX, e.clientY); if (c && c !== brush.ink) { dip(c, false); sound.play('dip'); } }
}
function onUp(e) {
  if (!fingers.delete(e.pointerId)) return;
  if (pinch) { if (fingers.size < 2) { pinch = null; grip = null; } return; }
  const g = grip;
  grip = null;
  if (!g) return;
  if (g.kind === 'paint') return e.type === 'pointercancel' ? (live = null) : commit();
  if (g.kind === 'dip') return dip(brush.ink);
  if (g.kind === 'body') return renameDraft();
  if (g.kind !== 'pan') return;
  if (g.moved < 9 && e.type === 'pointerup' && performance.now() - g.at < 700) return tapAt(e.clientX, e.clientY);
  if (performance.now() - g.t < 60) spin = { vx: g.vx, vy: g.vy };
}
function moveDraft(x, y) { draft.x = Math.round(Math.max(40, Math.min(PW - 40, x))); draft.y = Math.round(Math.max(40, Math.min(PH - 40, y))); }
function tapAt(px, py) {
  const [x, y] = toWorld(px, py);
  if (mode === 'place') { moveDraft(x, y); return renameDraft(); }
  if (mode !== 'seek' || x < 0 || y < 0 || x > PW || y > PH) return;
  if (cam.z < TOO_FAR) return glideTo(x, y, 0.95, 500);
  if (me.taps.left <= 0) return toast(`New round in ${Math.max(1, Math.ceil((me.restAt - performance.now()) / 1000))} seconds. Keep staring.`, '', 1800);
  if (link.send({ t: 'tap', x: Math.round(x), y: Math.round(y) })) { actors.push(new Poke(x, y, performance.now())); sound.play('poke'); }
  else toast('The museum isn’t answering. Trying again…');
}
canvas.addEventListener('pointerdown', onDown);
canvas.addEventListener('pointermove', onMove);
canvas.addEventListener('pointerup', onUp);
canvas.addEventListener('pointercancel', onUp);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'replay' || mode === 'frozen' || mode === 'intro') return; const d = e.deltaY * (e.deltaMode === 1 ? 30 : 1); zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-300, Math.min(300, d)) * (e.ctrlKey ? 0.008 : 0.0016))); }, { passive: false });
window.addEventListener('resize', resize);
window.addEventListener('keydown', (e) => {
  if (!$('museum').hidden) { if (e.key === 'Escape') closeMuseum(); return; }
  if (!$('card').hidden || e.altKey) return;
  const step = 90 / cam.z, go = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (mode === 'paint' && e.key.toLowerCase() === 'z') return undo();
  if (e.ctrlKey || e.metaKey) return;
  if (go && mode === 'place') { moveDraft(draft.x + go[0] / 9, draft.y + go[1] / 9); renameDraft(); e.preventDefault(); }
  else if (go && mode === 'seek') { glide = null; cam.x += go[0]; cam.y += go[1]; clampCam(cam); e.preventDefault(); }
  else if ((e.key === '+' || e.key === '=') && (mode === 'seek' || mode === 'place')) zoomAt(W / 2, H / 2, 1.25);
  else if (e.key === '-' && (mode === 'seek' || mode === 'place')) zoomAt(W / 2, H / 2, 0.8);
  else if (e.key === 'Escape' && mode === 'replay') endReplay();
});
function undo() { if (draft?.paint.length) { draft.paint.pop(); draft.sprite = null; } }

// ---------- buttons ----------
const on = (id, fn) => { $(id).onclick = () => { sound.wake(); sound.play('click'); fn(); }; };
on('title', () => { if (mode === 'paint' || mode === 'place' || !here()) return; choosePicture(); });
on('b-me', () => (minedHere() ? (closeCard(), setMode('seek'), mySpot()) : startPlacing()));
on('b-museum', openMuseum);
on('m-back', closeMuseum);
const soundSay = () => { $('b-sound').textContent = sound.on ? 'Sound on' : 'Sound off'; $('b-sound').setAttribute('aria-pressed', String(!sound.on)); };
on('b-sound', () => { sound.set(!sound.on); try { localStorage.setItem('hidden_sound', sound.on ? 'on' : 'off'); } catch {} soundSay(); });
soundSay();
on('z-in', () => glideTo(cam.x, cam.y, cam.z * 1.5, 220));
on('z-out', () => glideTo(cam.x, cam.y, cam.z / 1.5, 220));
on('go-paint', startPainting);
on('as', () => { draft.names = [...draft.names.slice(1), draft.names[0]]; draft.as = draft.names[0]; sayAs(); });
on('undo', undo);
on('freeze', () => freeze(false));
on('skip', endReplay);
const peek = (v) => () => { peeking = v; };
$('peek').addEventListener('pointerdown', peek(true));
for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $('peek').addEventListener(t, peek(false));

for (const key of POSE_KEYS) {
  const b = document.createElement('button'), el = newCanvas(100, 100), c = el.getContext('2d');
  b.className = 'pose'; b.dataset.pose = key; b.title = POSES[key].label; b.setAttribute('aria-label', POSES[key].label);
  c.translate(50, 50); c.scale(0.5, 0.5);
  drawBody(c, { pose: key }, { edge: 1 }); drawEyes(c, { pose: key }, { open: 1 });
  b.append(el);
  b.onclick = () => { if (!draft) return; sound.play('click'); if (draft.pose === key) draft.flip = !draft.flip; draft.pose = key; draft.sprite = null; posesOn(); };
  $('poses').append(b);
}
for (const [key, words] of TOOLS) {
  const b = document.createElement('button');
  b.className = 'tool'; b.dataset.tool = key; b.title = words; b.setAttribute('aria-label', words);
  b.append(newCanvas(80, 80));
  b.onclick = () => {
    if (key === 'fill') { if (draft) { add({ k: 'fill', c: brush.ink }); sound.play('stamp'); } return; }
    brush.tool = key; sound.play('click'); toolsOn();
  };
  $('kit').append(b);
}
SIZES.forEach((s, i) => {
  const b = document.createElement('button'), dot = document.createElement('i');
  dot.style.width = dot.style.height = 6 + i * 8 + 'px';
  b.className = 'size'; b.dataset.size = i; b.setAttribute('aria-label', ['Small', 'Medium', 'Large'][i]);
  b.append(dot);
  b.onclick = () => { brush.size = i; sound.play('click'); toolsOn(); };
  $('sizes').append(b);
});
if (STAMPS.some((s) => !TOOLS.some(([k]) => k === s))) console.warn('A stamp has no button');

// ---------- drawing ----------
const sprites = new Map(), REACH = 100;
function render(h, scale) {
  const el = newCanvas(Math.ceil(REACH * 2 * scale), Math.ceil(REACH * 2 * scale)), c = el.getContext('2d');
  c.setTransform(scale, 0, 0, scale, REACH * scale, REACH * scale);
  drawBody(c, h, { edge: 0.1 });
  return el;
}
function spriteOf(h) {
  let el = sprites.get(h.id);
  if (el) sprites.delete(h.id); // move to the young end
  else { el = render(h, 2.4); if (sprites.size > 60) sprites.delete(sprites.keys().next().value); }
  sprites.set(h.id, el);
  return el;
}
function drawHider(h, now) {
  const m = mood(h, now);
  ctx.save();
  ctx.translate(h.x, h.y);
  if (m.giggle) { ctx.translate(Math.sin(now / 24) * 1.6, 0); ctx.rotate(Math.sin(now / 31) * 0.014); if (mode === 'seek' && cam.z > 0.5 && near(h, 0) && m.n !== giggled) { giggled = m.n; sound.play('giggle'); } }
  ctx.drawImage(spriteOf(h), -REACH, -REACH, REACH * 2, REACH * 2);
  drawEyes(ctx, h, { open: m.open, look: m.look, joy: Boolean(m.giggle) });
  if (h.bot) drawTag(ctx, h);
  ctx.restore();
}
function drawDraft(now) {
  const paint = mode === 'paint', t = now - frozenAt, f = mode === 'frozen';
  ctx.save();
  ctx.translate(draft.x, draft.y + (mode === 'place' && grip?.kind === 'body' ? -5 : 0));
  if (paint || f) {
    if (!draft.sprite) draft.sprite = render(draft, draft.scale || 3);
    ctx.save();
    if (peeking && paint) ctx.globalAlpha = 0.16;
    ctx.drawImage(draft.sprite, -REACH, -REACH, REACH * 2, REACH * 2);
    ctx.restore();
    if (live) { ctx.save(); clipBody(ctx, draft); paintDab(new Pen(ctx), live); ctx.restore(); }
    drawBodyEdge(f ? Math.max(0.1, 0.5 - t / 1600) : peeking ? 0.25 : 0.45);
  } else drawBody(ctx, draft, { edge: 0.9 });
  const blink = now % 3700 < 130;
  drawEyes(ctx, draft, { open: f ? (t < 700 ? 1.15 : Math.max(0, 1 - (t - 700) / 250)) : peeking ? 0 : blink ? 0 : 1, look: grip ? eyesOn(grip) : [0, 0], lids: f ? 0.2 : 0.8 });
  ctx.restore();
}
function drawBodyEdge(a) { ctx.save(); clipBody(ctx, draft, true); ctx.globalAlpha = a; ctx.strokeStyle = '#3b2f3a'; ctx.lineWidth = 2.2 / Math.max(1, cam.z * 0.6); ctx.stroke(); ctx.restore(); }
function eyesOn(g) { const [x, y] = toWorld(g.px, g.py), d = Math.hypot(x - draft.x, y - draft.y) || 1; return [(x - draft.x) / d, (y - draft.y) / d]; }

let sentLook = '', lookAt = 0;
function look(stop) {
  const m = stop || mode !== 'seek' || !$('card').hidden || !$('museum').hidden || document.hidden ? { t: 'look' } : { t: 'look', x: Math.round(cam.x), y: Math.round(cam.y), w: Math.round(W / cam.z), h: Math.round(H / cam.z) };
  if (!m.w && sentLook === 'none') return;
  if (link.send(m)) sentLook = m.w ? 'some' : 'none';
}

let before = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  try { step(now, Math.min(60, now - before)); } catch (err) { if (!frame.told) { frame.told = true; console.error(err); } }
  before = now;
}
function step(now, dt) {
  link.tick(now);
  if (glide) {
    const t = Math.min(1, (now - glide.start) / glide.ms), s = t < 0 ? 0 : t * t * (3 - 2 * t), { from, to } = glide;
    cam.z = from.z * (to.z / from.z) ** s; cam.x = from.x + (to.x - from.x) * s; cam.y = from.y + (to.y - from.y) * s;
    if (t >= 1) glide = null;
  } else if (spin) {
    cam.x -= (spin.vx * dt) / cam.z; cam.y -= (spin.vy * dt) / cam.z; clampCam(cam);
    const drag = Math.exp(-dt / 220);
    spin.vx *= drag; spin.vy *= drag;
    if (Math.hypot(spin.vx, spin.vy) < 0.02) spin = null;
  } else if (mode === 'intro') { cam.x = PW / 2 + Math.sin(now / 21000) * Math.max(0, PW / 2 - W / 2 / cam.z); }
  if (mode === 'place' && grip?.kind === 'body') { // lean against the edge to travel
    const edge = 56, pull = (p, size) => (p < edge ? p - edge : p > size - edge ? p - size + edge : 0), vx = pull(grip.px, W), vy = pull(grip.py - (grip.py > H / 2 ? 0 : 60), H);
    if (vx || vy) { cam.x += (vx * dt * 0.011) / cam.z; cam.y += (vy * dt * 0.011) / cam.z; clampCam(cam); const [x, y] = toWorld(grip.px, grip.py); moveDraft(x + grip.dx, y + grip.dy); }
  }
  if (me.taps.left <= 0 && now >= me.restAt) { me.taps.left = 5; sound.play('round'); if (mode === 'seek') toast('Five fresh taps.', 'gold', 2200); hud(); }
  if (mode === 'paint') {
    const left = Math.max(0, paintEnds - now), s = Math.ceil(left / 1000);
    if (s !== lastTick) { lastTick = s; $('timer').textContent = s; $('timer').className = s <= 10 ? 'hot' : ''; if (s <= 10 && s > 0) sound.play('tick'); }
    if (left <= 0) freeze(true);
  }
  if (now - lookAt > 800) { lookAt = now; look(); if (me.taps.left <= 0) hud(); }
  if (!easel) return;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5d4a52';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  easel.draw(ctx, cam, W, H, dpr, mode === 'intro' ? 14 : 8);
  const z = cam.z * dpr, view = () => ctx.setTransform(z, 0, 0, z, canvas.width / 2 - cam.x * z, canvas.height / 2 - cam.y * z);
  view();
  hangOnWall(ctx, PW, PH);
  if (mode === 'replay') {
    const reach = Math.min(W, H) / 2 / cam.z, going = replay.draw(ctx, now, cam.z, Math.max(260, reach), (s) => sound.play(s)), words = replay.caption(now);
    if ($('caption').textContent !== words) $('caption').textContent = words;
    $('caption').hidden = !words;
    if (!going) endReplay();
    return;
  }
  const time = clock(), mine = new Set(me.mine.map((h) => h.id));
  for (const h of world.hiders.values()) if (near(h, 110)) drawHider(h, time);
  if (mode === 'seek') for (const h of world.hiders.values()) if (mine.has(h.id) && near(h, 110)) youHere(ctx, h, now, cam.z);
  if (draft && (mode === 'place' || mode === 'paint' || mode === 'frozen')) drawDraft(now);
  actors = actors.filter((a) => a.draw(ctx, now, a instanceof Runner ? W / cam.z + 200 : cam.z));
  if (mode === 'paint' && grip?.kind === 'dip') { // the drop of paint on your finger
    const [x, y] = toWorld(grip.px, grip.py), r = 26 / cam.z, up = 58 / cam.z;
    ctx.beginPath(); ctx.arc(x, y - up, r, 0, TAU); ctx.fillStyle = brush.ink; ctx.fill(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 5 / cam.z; ctx.stroke(); ctx.strokeStyle = '#2b2028'; ctx.lineWidth = 1.5 / cam.z; ctx.stroke();
  }
  if (mode === 'frozen') { const t = now - frozenAt; if (t < 420) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 - t / 420; ctx.fillStyle = '#fffdf4'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; } view(); if (t < 1700) label(ctx, 'FREEZE!', draft?.x ?? cam.x, (draft?.y ?? cam.y) - 112, cam.z, { size: 30, paper: '#d8432f', ink: '#fffaf0', alpha: Math.min(1, (1700 - t) / 300) }); }
}

resize();
dip('#d9553f');
link = new Link(hear, (state, back) => {
  if (state === 'taken') { setMode('intro'); card({ title: 'You are playing in another tab.', text: 'Only one of you can hide at a time.', acts: [['Play here instead', () => { link.takeBack(); intro(); }]] }); }
  else if (state === 'practice') toast('The museum isn’t answering. Practising until it does.', '', 5000);
  else if (state === 'live' && back) { me.heard = false; toast('The museum is open again.', 'gold'); }
  else if (state === 'lost' && easel) toast('Lost the museum. Knocking again…', '', 2500);
  hud();
});
requestAnimationFrame(frame);
export const probe = { get mode() { return mode; }, get draft() { return draft; }, cam, world, me, get link() { return link; } };
