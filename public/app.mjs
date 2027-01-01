// A night at the border, from opening the shutter to the last postcard.
import { Pen, clamp, ease } from './ink.mjs';
import { KINDS, SHELF } from './kinds.mjs';
import { PEOPLE } from './people.mjs';
import { deal, plan, verdict, LIMIT, EARS } from './shift.mjs';
import { Bench } from './bench.mjs';
import { Link } from './link.mjs';
import { Sound } from './sound.mjs';
import * as B from './booth.mjs';
import { postcard } from './cards.mjs';

const el = (id) => document.getElementById(id), canvas = el('c'), ctx = canvas.getContext('2d'), pen = new Pen(ctx), sound = new Sound();
const store = { get(k) { try { return JSON.parse(window.localStorage.getItem('sevenkilos_' + k)); } catch { return null; } }, set(k, v) { try { window.localStorage.setItem('sevenkilos_' + k, JSON.stringify(v)); } catch {} } };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const RELIEF = { grudge: ['Oh. …Oh, that’s much cooler.', 'I’ve had that so long I thought it was me.'], argument: ['Is that what that noise was?', 'I was just about to win. …Never mind.'], secret: ['It wasn’t mine to carry, was it.', 'Thank goodness. My ears were ringing.'] };
const NOT_MINE = ['That’s not mine, you know.', 'I’ve never seen that before in my life. Or since.', 'Who put that in there?'];
const HEAVY = ['The gate weighs it too. It’s very thorough.', 'Is that a lot, then?', 'I did wonder.'];
const CAUGHT = ['Ah.', 'I can explain that.', 'How did that get in there?'];

const S = { mode: 'title', t: 0, clock: 0, heap: { total: 0, top: [] }, shifts: store.get('shifts') || 0, dawn: 0, rain: 1, shake: 0, says: [], night: null, trips: [], bags: [], i: -1, bench: null, ears: EARS, heat: 0, needle: B.needleAngle(0), spin: 0, zip: 0, open: 0, arrive: 0, stamp: 0, ink: 0, lean: 0, ear: 0, mood: {}, tip: '', tipK: 1, looked: false, heard: new Set(), card: 0, cardAge: 0 };
export const probe = { S, sound, get L() { return L; } };
let L = null, dpr = 1, screen = '', dirty = true;
const steady = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const behind = document.createElement('canvas'), front = document.createElement('canvas');

// ---------- server ----------
const link = probe.link = new Link((m) => {
  if (m.t === 'desk') { S.heap = m.heap; dirty = true; S.shifts = Math.max(S.shifts, m.shifts); S.note = m.note; showNote(); }
  if (m.t === 'auth' || m.t === 'guest') { const late = store.get('pending'); if (late) link.send({ t: 'finish', ...late }); }
  if (m.t === 'night' && S.mode === 'waiting') begin(m.key, m.night);
  if (m.t === 'dawn') { S.heap = m.heap; dirty = true; if (store.get('pending')?.key === m.key) store.set('pending', null); if (m.key === S.key) S.filed = true; }
  if (m.t === 'rejected') { console.warn('The shift was not filed:', m.why); if (store.get('pending')?.key === m.key) store.set('pending', null); if (m.key === S.key && m.why === 'too quick') S.reward = 'The office won’t count this one. Nobody checks five suitcases that quickly.'; }
  if (m.t === 'packed') packed(m);
  if (m.t === 'reward' && m.granted) { S.reward = [S.reward, m.kind === 'grant-vote' ? 'You earned a Vote.' : 'All five: you earned an Idea.'].filter(Boolean).join(' '); el('reward').textContent = S.reward; }
});
function showNote() {
  const n = S.note, on = S.mode === 'title' && !!n; el('note').hidden = !on; if (!on) return;
  const thing = KINDS[n.kind].label.toLowerCase(); el('note-head').textContent = n.fresh > 0 ? 'While you were away' : 'The ' + thing + ' you packed'; el('note-line').textContent = '“' + n.line + '”';
  el('note-text').textContent = !n.seen ? 'It’s in a stranger’s suitcase now. Nobody has opened that one yet.' : `${n.seen} ${n.seen === 1 ? 'officer' : 'officers'} found your ${thing}. ${n.passed === n.seen ? (n.seen === 1 ? 'They let it pass.' : 'Every one of them let it pass.') : n.passed ? n.passed + ' let it pass.' : 'It’s on the mountain.'}` + (n.others && n.all > n.passed ? ` In all, ${n.all} of your things have gone through.` : '');
  if (n.fresh > 0) link.send({ t: 'read' });
}

// ---------- the shift ----------
function open() {
  sound.wake(); sound.clasp(); el('title').hidden = true; el('note').hidden = true; el('end').hidden = true; el('pack').hidden = true;
  S.mode = 'waiting'; S.waited = 0; S.reward = ''; el('reward').textContent = '';
  S.asked = link.send({ t: 'start', met: store.get('met') || [] });
}
function begin(key, night) {
  Object.assign(S, { key, night, trips: deal(night), bags: [], i: -1, looked: false, filed: false, dawn: 0, rain: 1, heat: 0, verdicts: [], began: S.t });
  next();
}
function next() {
  S.i++; const trip = S.trip = S.trips[S.i]; if (!trip) return dawn();
  Object.assign(S, { mode: 'arrive', clock: 0, zip: 0, open: 0, arrive: 0, stamp: 0, ink: 0, lean: 0, warned: false, tried: false, ears: EARS, says: [], story: null, heard: new Set(), mood: {}, pokes: 0, mine: trip.mine ? 'waiting' : '', lifted: 0, tapped: 0 });
  S.bench = new Bench(trip, L, tell); S.total = S.bench.weight; S.spoken = 0;
}
function say(text, more = {}) {
  if (!text) return; if (more.now) S.says = S.says.slice(0, 0); if (S.says.length > 2) S.says.splice(1, S.says.length - 2);
  const q = S.trip.person; S.says.push({ text, age: 0, long: Math.max(1.5, 0.95 + text.length * 0.058), low: lowness(q), voice: q.voice, ...more });
}
// Lines for one, or for two who won't wait for each other.
function speak(words, more = {}) { if (Array.isArray(words)) words.forEach((w, n) => w && say(w, { ...more, now: more.now && !n, twin: n })); else say(words, more); }
const lowness = (q) => (q.look?.small ? 54 : q.dog ? 26 : 0);
const feel = (mouth, brow, long = 1.6, more = {}) => { S.mood = { mouth, brow, until: S.clock + long, ...more }; };
const plate = (text, long = 3.2) => { S.slip = { text, until: S.clock + long }; };

function tell(what, o, b, ...more) {
  const { trip, bench } = S, q = trip.person;
  if (what === 'lift') { sound.lift(b.kind.mat, bench.mass(o)); S.lifted++; if (b.kind.mat === 'rattle') sound.rattle(0.3); if (o.ban === 'secret') sound.babble('psst psst', 300, true); }
  if (what === 'hit') { const [B2, v] = more, heavy = Math.max(o?.kg || 0, B2.thing?.kg || 0); if (S.mode === 'gate') return; if (S.t - (S.hitAt || 0) > 0.045) { S.hitAt = S.t; const t = b.kind && (!B2.kind || b.thing.kg > B2.thing.kg) ? b : B2; if (t.kind) sound.land(t.kind.mat, t.thing.kg, v); } S.spin += clamp(v / 900) * Math.min(3, heavy) * 0.5; if (v > 700 && heavy > 3.5) S.shake = Math.max(S.shake, Math.min(7, heavy * 0.8)); if (q.dog && v > 300 && S.mode === 'work') feel('smile', 0.4, 0.8); }
  if (what === 'shake') { const hid = bench.things.find((i) => i.within === o.id); if (hid) { if (hid.ban === 'argument' || hid.kind === 'spoon') sound.rattle(0.5); else if (hid.ban === 'grudge') sound.sizzle(); else sound.babble('psst', 300, true); feel('side', 0.5, 0.9, { sweat: 1, shy: 1 }); } else sound.lift('cloth', 0.3); }
  if (what === 'nudge') sound.tap();
  if (what === 'open') {
    const [inner, how] = more; sound.open(how); S.tapped++;
    if (inner.some((i) => i.ban)) { const i = inner.find((n) => n.ban); setTimeout(() => (i.ban === 'grudge' ? sound.sizzle() : i.ban === 'argument' ? sound.rattle(0.8) : sound.babble('psst psst', 300, true)), 90); feel('o', 1, 1.8, { sweat: 1 }); speak(q.two ? ['That’s hers.', 'That’s hers.'] : pick(CAUGHT), { now: true }); } else if (o.kind === 'tin' && trip.id === 'finch') plate('No biscuits.', 2); else if (!inner.length) plate(pick(['Empty. Suspiciously empty.', 'Nothing in there but air, and a bit of fluff.', 'Nothing. They look relieved.']), 2.2);
  }
  if (what === 'tray') {
    sound.lift('paper', 0.2);
    if (o.heart) { sound.breath(); feel('o', 1, 2.6); S.says = []; if (q.two) speak(['…', '…'], { hush: true }); setTimeout(() => S.trip === trip && S.mode === 'work' && bench.side(b) === 'tray' && (feel('frown', 1, 3), speak(o.react && !q.two ? o.react : q.sigh)), 1300); } else if (o.ban) { sound.breath(false); feel('smile', 0.4, 2.2); speak(o.react || (q.two ? ['You started it.', '…I did, a bit.'] : pick(RELIEF[o.ban])), { now: true }); } else if (o.stranger) { feel('side', 0.3, 1.5); speak(q.two ? ['Is that yours?', 'I thought it was yours.'] : pick(NOT_MINE), { now: true }); } else { feel(q.id === 'cordelia' ? 'o' : 'side', 0.1, 1.5); speak(o.react, { now: true }); }
  }
  if (what === 'case') { if (o.heart) { sound.breath(false); feel('smile', 0.5, 2); speak(q.dog ? '(Everything is all right again.)' : q.two ? ['Good.', 'Good.'] : pick(['Oh. Thank you.', 'Oh, good. Thank you.']), { now: true }); } else if (!o.ban && Math.random() < 0.4) feel('smile', 0.2, 1); else if (o.ban) feel('side', 0.5, 1.4, { sweat: 1 }); }
  if (what === 'surge') { sound.surge(); S.shake = 6; feel('smile', 0.6, 1.6); say(bench.depth === 1 ? 'Ah. That’ll be the second layer.' : 'And that would be the third.', { now: true }); }
  if (what === 'hatch') { sound.arrive(2); plate('The tray is full. Something slid down the hatch to the mountain.', 2.6); }
  if (what === 'lively') sound.land(o.kind === 'fish' ? 'wet' : 'cloth', 1, 300);
}

function stampIt() {
  const { bench, trip } = S, q = trip.person, kg = bench.weight; if (S.stamp || bench.held) return;
  if (kg > LIMIT && !S.lean) { sound.refuse(); S.spin += 2.4; S.shake = 3; S.tried = true; if (q.last) { feel('flat', 1, 3); say(q.hello[1], { now: true }); } else { plate(`${(kg - LIMIT).toFixed(1)} kg too much. Something stays behind.`, 3.4); if (!S.says.length) speak(q.two ? ['You’re the heavy one.', 'You packed it.'] : q.dog ? '' : pick(HEAVY)); } return; }
  S.stamp = 0.001; S.bags[S.i] = [...bench.kept()]; if (S.lean && !q.last) S.looked = true;
  S.gone = bench.world.bodies.filter((b) => bench.side(b) === 'case').sort((a, b) => b.thing.heart - a.thing.heart).map((b) => ({ kind: b.thing.kind, hue: b.thing.hue, word: b.thing.word, open: bench.open.has(b.thing.id) }));
  if (q.belly && !bench.burped) S.gone = S.gone.slice(0, 8);
}
function leanOn() {
  const { bench, trip } = S; sound.tap(); S.spin += 0.8;
  if (S.lean) { S.lean = 0; return; } if (bench.weight <= LIMIT) return plate('Under seven. Nothing to see here.', 2);
  if (trip.person.last) { S.lean = 1; return plate('You lean on the needle. Nobody is counting tonight.', 60); }
  if (S.looked) return plate('You’ve already looked the other way once tonight.', 2.6);
  if (!S.warned) { S.warned = true; return plate('Once a night, you may lean on the needle. Tap it again if this is the one.', 4); }
  S.lean = 1; plate('You lean on the needle and admire the ceiling.', 4);
}
function poke() {
  const { bench, trip } = S, q = trip.person; if (!q.belly || bench.burped) { sound.tap(); feel(q.dog ? 'smile' : 'side', 0.5, 1); if (!S.says.length) speak(q.dog ? '(Wag.)' : q.two ? ['She did it.', 'She did it.'] : pick(['Do you mind?', 'I’m not in the suitcase.', 'Yes? Hello.'])); return; }
  S.pokes++; sound.hic(); S.shake = 2; feel('o', 1, 0.7, { puff: 1 });
  if (S.pokes < 3) return say(['*Hic.* I said it’s HEARTBURN.', '*HIC.* Oh dear. Oh dear, oh dear.'][S.pokes - 1], { now: true });
  bench.burped = true; sound.burp(); S.shake = 8; const o = bench.things.find((i) => i.ban); bench.toss(o, L.head, L.headY + 50); feel('o', 1, 1.2, { puff: 2 }); say('…Well, that’s been down there since the hedge.', { now: true });
}
function pour() { S.heat = 0; S.ears++; S.pours = (S.pours || 0) + 1; sound.pour(); feel('smile', 0.4, 2); plate('Tea for two. There’s time for one more story.', 3.4); }
function listen(b) {
  const o = b.thing, first = !S.heard.has(o.id);
  if (first && S.ears <= 0) { if (!S.slip || S.slip.until < S.clock) plate(S.heat > 0.6 ? 'No time for another story. Unless the kettle boils.' : 'No time for another story. There’s a queue.', 2.4); S.story = null; S.deaf = o.id; return; }
  if (first) { S.ears--; S.heard.add(o.id); }
  S.story = { text: o.line, head: o.stranger ? 'PACKED BY ANOTHER OFFICER' : o.name.toUpperCase(), stranger: o.stranger, id: o.id, tag: o.tag, age: 0, long: 2 + o.line.length * 0.062 };
  sound.babble(o.line, o.stranger ? 220 : 180, true); el('status').textContent = o.name + '. ' + o.line; S.says = []; if (o.heart) feel('flat', 0.9, 4);
  if (o.stranger && o.tag) { S.reportTag = o.tag; S.reportUntil = S.t + 11; }
}
function dawn() {
  S.mode = 'dawn'; S.clock = 0; S.card = 0; S.cardAge = 0; S.bench = null; S.says = [];
  S.verdicts = S.trips.map((t, i) => ({ person: t.person, ...verdict(t, new Set(S.bags[i])) }));
  store.set('met', [...(store.get('met') || []), ...S.night.who].slice(-40)); S.shifts++; store.set('shifts', S.shifts);
  if (S.key) { const late = { key: S.key, bags: S.bags }; store.set('pending', late); link.send({ t: 'finish', ...late }); }
  showCard();
}
function showCard() { const v = S.verdicts[S.card]; S.cardAge = 0; sound.card(v.how); el('status').textContent = 'Postcard from ' + v.person.name + '. ' + v.text; el('next').hidden = false; el('next').textContent = S.card < 4 ? 'Next postcard' : 'Put them on the wall'; }
function turn() {
  if (S.mode === 'dawn') { if (S.cardAge < 0.25) return; S.card++; if (S.card < 5) return showCard(); S.mode = 'wall'; S.clock = 0; el('next').textContent = S.key ? 'Pack something of your own' : 'End the shift'; return; }
  if (S.mode === 'wall') { el('next').hidden = true; if (S.key) packing(); else finish('The line to the border office is down, so tonight stays between you and them.'); }
}
// ---------- what you leave behind ----------
const shelf = [];
function packing() {
  S.mode = 'pack'; el('pack').hidden = false; el('why').textContent = ''; el('line').value = ''; el('tuck').disabled = false;
  if (!shelf.length) for (const kind of SHELF) {
    const b = document.createElement('button'), cv = document.createElement('canvas'); cv.width = 180; cv.height = 150; const c = cv.getContext('2d'), p = new Pen(c), k = KINDS[kind], s = Math.min(150 / k.w, 120 / k.h, 1.35); c.translate(90, 76); c.scale(s, s); k.draw(p, k.hue, { t: 0, open: false });
    b.type = 'button'; b.setAttribute('aria-label', k.label); b.onclick = () => choose(kind); b.append(cv); shelf.push({ kind, b }); el('shelf').append(b);
  }
  choose(pick(SHELF));
}
function choose(kind) { S.choice = kind; sound.tap(); for (const s of shelf) s.b.setAttribute('aria-pressed', s.kind === kind); el('line').placeholder = `The ${KINDS[kind].label.toLowerCase()}: its one sentence`; }
function tuck() { const line = el('line').value.trim(); if (!line) { el('why').textContent = 'It needs its sentence first.'; return; } el('tuck').disabled = true; if (!link.send({ t: 'pack', key: S.key, kind: S.choice, line })) { el('tuck').disabled = false; el('why').textContent = 'The line to the office is down. Try again in a moment.'; } }
function packed(m) { el('tuck').disabled = false; if (S.mode !== 'pack') return; if (!m.ok) { el('why').textContent = m.why; return; } sound.lid(); sound.clasp(); S.note = { kind: m.kind, line: m.line, seen: 0, passed: 0, fresh: 0, others: 0, all: 0 }; finish(`The ${KINDS[m.kind].label.toLowerCase()} is in a stranger’s suitcase, among the cardigans. Next time you come to work, there’ll be a note on your desk about it.`); }
function finish(text) { S.mode = 'over'; el('pack').hidden = true; el('next').hidden = true; el('end').hidden = false; const n = S.verdicts.filter((v) => v.how === 'good').length; el('end-title').textContent = n === 5 ? 'Five grateful postcards' : n ? `${n} grateful ${n === 1 ? 'postcard' : 'postcards'}` : 'End of shift'; el('end-text').textContent = text; el('reward').textContent = S.reward; }

el('go').onclick = open; el('again').onclick = open; el('next').onclick = turn; el('tuck').onclick = tuck;
el('skip').onclick = () => finish('You keep it, for now. The shutter comes down. The kettle clicks as it cools.');
el('note').onclick = () => { el('note').hidden = true; };
el('sound').onclick = () => { el('sound').textContent = sound.toggle() ? 'Sound off' : 'Sound on'; };
el('report').onclick = () => { link.send({ t: 'report', tag: S.reportTag }); el('report').hidden = true; S.reportUntil = 0; S.story = null; plate('Thank you. You won’t see that one again.', 3); };
el('line').addEventListener('keydown', (e) => { if (e.key === 'Enter') tuck(); });

// ---------- the hand ----------
const world = (e) => [(e.clientX - L.ox) / L.scale, (e.clientY - L.oy) / L.scale];
const near = ([x, y], [u, v], r, s = r) => Math.abs(x - u) < r && Math.abs(y - v) < s;
let finger = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!L || finger !== null || e.button > 0) return; sound.wake(); const q = world(e); S.point = q;
  if (S.story && S.story.age > 0.4) { S.story = null; }
  if (S.mode === 'arrive' && S.clock > 0.5) { if (q[1] > L.rim - 30 && q[1] < L.floor + 20 && q[0] > L.cl - 30 && q[0] < L.cr + 30) { finger = e.pointerId; canvas.setPointerCapture?.(e.pointerId); S.zipping = { x: q[0], from: S.zip, moved: 0 }; } return; }
  if (S.mode === 'gate') { if (S.clock > 0.8) S.hurry = true; return; }
  if ((S.mode === 'dawn' && S.cardAge > 0.8) || (S.mode === 'wall' && S.clock > 1.5)) return turn();
  if (S.mode !== 'work' || S.stamp) return;
  const b = S.bench.down(...q);
  if (b) { finger = e.pointerId; canvas.setPointerCapture?.(e.pointerId); S.deaf = null; S.earT = 0; return; }
  if (near(q, L.stamp, 78, 90) || near(q, L.pass, L.tall ? 150 : 112, 84)) return stampIt();
  if (near(q, L.dial, L.dialR + 24)) return leanOn();
  if (S.heat >= 1 && near(q, L.kettle, 96, 92)) return pour();
  if (S.mine === 'asked' && near(q, S.mineAt, 86)) { S.mine = 'taken'; sound.lift('cloth', 1); feel('smile', 0.6, 2.4); S.bench.toss(S.trip.mine, ...S.mineAt); say('Oh! That’s very decent of you.', { now: true }); return; }
  if (Math.abs(q[0] - L.head) < 130 && q[1] > L.headY - 120 && q[1] < L.rim - 20) poke();
});
canvas.addEventListener('pointermove', (e) => {
  if (!L) return; const q = world(e); S.point = q; if (finger !== e.pointerId) return;
  if (S.zipping) { const was = S.zip, way = (q[0] - S.zipping.x) / (L.cr - L.cl - 60); S.zipping.moved = Math.max(S.zipping.moved, Math.abs(q[0] - S.zipping.x)); S.zip = clamp(Math.max(S.zip, S.zipping.from + way)); S.zipV = Math.min(1.5, (S.zipV || 0) + (S.zip - was) * 9); if (S.zip >= 0.93) unzip(); return; }
  S.bench?.drag(...q);
});
function up(e) {
  if (finger !== e.pointerId) return; finger = null;
  if (S.zipping) { if (S.zipping.moved < 8) S.autoZip = true; S.zipping = null; return; }
  const b = S.bench?.held; if (!b) return; S.bench.drop(e.type !== 'pointercancel', S.ear > 0.5 && near(S.point, L.ear, 130, 170));
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
function unzip() { if (S.mode !== 'arrive') return; S.zip = 1; S.zipping = null; S.autoZip = false; finger = null; S.mode = 'work'; S.clock = 0; S.mood.until = 0; sound.clasp(); setTimeout(() => sound.lid(), 160); }
window.addEventListener('keydown', (e) => {
  if (e.target?.tagName === 'INPUT' || e.repeat) return; const act = e.key === 'Enter' || e.key === ' ';
  if (e.key === 'm' || e.key === 'M') return el('sound').onclick(); if (!act || e.target?.tagName === 'BUTTON') return; sound.wake();
  if (S.mode === 'arrive' && S.clock > 0.5) S.autoZip = true; else if (S.mode === 'work') stampIt(); else if (S.mode === 'gate') S.hurry = true; else if (S.mode === 'dawn' || S.mode === 'wall') turn();
});

// ---------- every frame ----------
function tip() {
  if (S.slip && S.slip.until > S.clock) return S.slip.text;
  if (S.mode === 'arrive') return S.clock > 1.2 ? 'Pull the zip across.' : '';
  if (S.mode !== 'work') return '';
  const { bench, trip } = S, kg = bench.weight, held = bench.held, q = trip.person;
  if (q.last) return S.lean ? 'Stamp it.' : S.tried ? 'The scale says no. It’s only a scale. You could lean on the needle.' : S.heard.size ? 'Seven kilos, says the sign.' : S.lifted ? 'Hold it to your ear.' : 'It’s nearly empty.';
  if (S.mine === 'asked') return 'They’ve seen something of theirs on the mountain. Tap it if you want to fetch it.';
  if (S.heat >= 1) return 'The kettle’s boiling. Pour the tea, and there’s time for one more story.';
  if (S.shifts < 2) {
    if (!S.lifted) return S.i ? 'Seven kilos may go. The rest stays here.' : 'Have a rummage. Pick something up.';
    if (held && !S.heard.size && S.ears) return 'Hold it to your ear, on the right, to hear its story. You have time for three.';
    if (held) return 'Too much? It goes in the tray on the left. Watch their face.';
    if (!S.tapped && bench.world.bodies.some((b) => b.kind.opens) && S.lifted > 1) return 'Tap socks, boots and tins. People hide grudges, arguments and other people’s secrets.';
    if (kg > LIMIT) return `${(kg - LIMIT).toFixed(1)} kg over. Something has to stay behind.`;
    return 'Seven or under. Stamp the passport when you’re sure.';
  }
  return kg > LIMIT ? `${(kg - LIMIT).toFixed(1)} kg over the limit.` : 'Ready when you are. No grudges, no arguments, no secrets.';
}
function update(dt) {
  S.t += dt; S.clock += dt; const calm = S.trip?.person.last && S.mode !== 'title' && S.mode !== 'over';
  S.rain += ((S.mode === 'dawn' || S.mode === 'wall' || S.mode === 'pack' || S.mode === 'over' ? 0 : calm ? 0.25 : 1) - S.rain) * Math.min(1, dt * 0.7);
  const want = { dawn: 1, wall: 1, pack: 1, over: 1 }[S.mode] ?? (S.i > 0 ? S.i * 0.05 : 0); const was = Math.round(S.dawn * 20); S.dawn += clamp(want - S.dawn, -dt * 0.6, dt * 0.6); if (Math.round(S.dawn * 20) !== was) dirty = true;
  S.shake *= Math.exp(-dt * 11); S.zipV = (S.zipV || 0) * Math.exp(-dt * 12);
  if (S.says[0]) { const s = S.says[0]; if (!s.age && !s.hush) { sound.babble(s.text, s.voice * (s.twin === 1 ? 0.88 : 1), s.text[0] === '('); el('status').textContent = s.text; } s.age += dt; if (s.age > s.long) S.says.shift(); }
  if (S.story) { S.story.age += dt; if (S.story.age > S.story.long) S.story = null; }
  el('report').hidden = !(S.reportUntil > S.t && S.mode === 'work' && !S.bench?.held); S.cardAge += dt;
  if (S.mode === 'waiting') { S.waited += dt; S.asked ||= link.send({ t: 'start', met: store.get('met') || [] }); if (S.waited > (S.asked ? 5 : 2)) begin('', plan({ met: store.get('met') || [], lost: S.heap.top })); }
  const { bench, trip } = S;
  if (S.mode === 'arrive') {
    const was2 = S.arrive; S.arrive = clamp(S.clock / 0.75); if (was2 < 1 && S.arrive === 1) { sound.arrive(S.total); S.shake = Math.min(11, 2 + S.total * 0.5); }
    if (S.spoken < trip.person.hello.length && S.clock > 1 && !S.says.length) speak(trip.person.hello[S.spoken++]);
    if (S.autoZip) { S.zip += dt * 2.6; S.zipV = 1; if (S.zip >= 1) unzip(); }
  }
  if (S.mode === 'work') {
    S.open = clamp(S.open + dt * 3.4); bench.update(dt); const held = bench.held, kg = bench.weight;
    if (S.lean && kg <= LIMIT) S.lean = 0;
    const aim = S.lean ? B.needleAngle(7) : B.needleAngle(kg); S.spin += (aim - S.needle) * dt * 150; S.spin *= Math.exp(-dt * 7.5); S.needle = clamp(S.needle + S.spin * dt, -2.3, 2.2);
    if (!trip.person.last) { const was3 = S.heat; S.heat = Math.min(1, S.heat + dt / 70); if (was3 < 1 && S.heat === 1) S.shake = 2; }
    if (S.spoken < trip.person.hello.length && !S.says.length && S.clock < 9) speak(trip.person.hello[S.spoken++]);
    // The ear leans in when there's something to hear.
    S.ear = clamp(S.ear + (held ? dt : -dt) * 5);
    if (held) { const at = [bench.world.hand.x, bench.world.hand.y], close = near(at, L.ear, 120, 150) || near([held.x, held.y], L.ear, 96, 120); S.close = close; S.earT = close ? (S.earT || 0) + dt : 0; if (S.earT > 0.22 && S.story?.id !== held.thing.id && S.deaf !== held.thing.id) { listen(held); S.deaf = held.thing.id; } if (!close && S.ears) S.deaf = null; } else S.close = false;
    if (S.mine === 'waiting' && S.clock > 9 && !held && !S.says.length && !S.story) { S.mine = 'asked'; feel('o', 1, 3, { out: 1 }); say('Oh. That’s mine.', { now: true }); sound.breath(); }
    if (trip.person.belly && !bench.burped && !S.says.length && !S.stamp && Math.random() < dt * 0.3) { sound.hic(); feel('o', 0.6, 0.5, { puff: 1 }); S.shake = 1.5; }
    if (S.stamp) { const was4 = S.stamp; S.stamp += dt * 2.1; if (was4 < 1 && S.stamp >= 1) { sound.thunk(); S.shake = 13; S.ink = 1; S.slip = null; feel('smile', 0.3, 3); S.story = null; } if (S.stamp > 2) { S.open = clamp(2.9 - S.stamp, 0, 1); S.zip = S.open; if (was4 <= 2) { sound.lid(); speak(trip.person.bye, { now: true }); } } if (S.stamp > (trip.person.last ? 5.4 : 4.4)) { S.mode = 'gate'; S.clock = 0; S.hurry = false; S.says = []; sound.gate(); } }
  }
  if (S.mode === 'gate') { if (S.hurry) S.clock += dt * 1.6; if (S.clock > (trip.person.last ? 9 : 5.2)) next(); }
  const ticks = (S.mode === 'arrive' || S.mode === 'work') && bench && bench.things.some((o) => KINDS[o.kind].noise === 'tick' && !bench.gone.has(o.id));
  sound.room(dt, { rain: S.rain, zip: S.zipV, heat: S.mode === 'work' ? S.heat : 0, tick: ticks, hum: !!bench?.things.some((o) => o.kind === 'hive'), near: S.close, music: (calm && S.mode !== 'arrive') || S.mode === 'dawn' && S.verdicts[S.card]?.how !== 'fire' });
}
function mood(twin) {
  const { bench, trip } = S, held = bench?.held, now = S.mood.until > S.clock ? S.mood : {}, out = { ...B.CALM, mouth: now.mouth || 'flat', brow: now.brow || 0, sweat: now.sweat || 0, talk: S.says[0] && !S.says[0].hush && S.says[0].text[0] !== '(' && (S.says[0].twin == null || S.says[0].twin === twin) && S.says[0].age < S.says[0].long - 0.6 ? 1 : 0 };
  const from = [L.head, L.headY + lowness(trip.person)], look = (x, y) => { const dx = x - from[0], dy = y - from[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); out.gx = dx / d * k; out.gy = dy / d * k; };
  // Watch their eyes: they follow what matters, and avoid what shouldn't be there.
  if (held) { look(held.x, held.y); const o = held.thing, hides = bench.things.some((i) => i.within === o.id && i.ban); if (o.heart) { out.brow = 1; if (!now.mouth) out.mouth = 'flat'; } else if (o.ban || hides) { out.gx = -Math.sign(out.gx || 1); out.gy = -0.7; out.sweat = 1; out.brow = 0.4; out.mouth = 'side'; } else if (trip.person.two) out.brow = twin ? -0.5 : 0.1; } else if (now.out || (S.mine === 'asked' && !S.says.length)) look(...(S.mineAt || [0, 0])); else if (S.point) { look(...S.point); out.gx *= 0.6; out.gy *= 0.6; }
  if (S.mode === 'gate') out.gx = 1; return out;
}
function backdrop() {
  for (const cv of [behind, front]) { cv.width = canvas.width; cv.height = canvas.height; }
  const k = L.scale * dpr, a = behind.getContext('2d'), b = front.getContext('2d');
  for (const c of [a, b]) c.setTransform(k, 0, 0, k, L.ox * dpr, L.oy * dpr); B.outside(new Pen(a), L, S.heap, S.dawn); B.inside(new Pen(b), L);
  const { spots } = B.heapSpots(S.heap, L), want = S.trip?.mine?.kind, spot = spots.filter((s) => s.kind === want).sort((m, n) => m.y - n.y)[0]; S.mineAt = spot ? [spot.x, spot.y] : [L.peak[0], L.peak[1] - 120]; dirty = false;
}
function draw() {
  const c = ctx, k = L.scale * dpr, p = pen, { bench, trip } = S; if (dirty) backdrop();
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2b1a30'; c.fillRect(0, 0, canvas.width, canvas.height);
  const sh = S.shake > 0.3 && !steady ? S.shake : 0; c.setTransform(k, 0, 0, k, (L.ox + Math.sin(S.t * 71) * sh * 0.5 * L.scale) * dpr, (L.oy + Math.cos(S.t * 63) * sh * L.scale) * dpr);
  if (S.mode === 'gate') { B.gate(p, L, trip.person, S.clock, trip.person.last ? 8.6 : 4.9, S.gone, S.dawn); return; }
  const whole = (cv) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0, canvas.width, canvas.height); c.restore(); };
  whole(behind); const there = bench && trip, later = S.mode === 'dawn' || S.mode === 'wall' || S.mode === 'pack' || S.mode === 'over';
  if (!later) B.queue(p, L, there ? S.trips.slice(S.i + 1, S.i + 4).map((t) => t.person) : Q, S.t);
  if (S.mine === 'asked' && there) { const [x, y] = S.mineAt, o = KINDS[trip.mine.kind]; p.oval(x, y, 42 + Math.sin(S.t * 5) * 5, 42 + Math.sin(S.t * 5) * 5, 'rgba(255,232,150,.35)', 0); p.at(x, y, 0, () => o.draw(p, o.hue, { t: 0 }), 0.5); }
  B.rain(p, L, S.t, S.rain);
  if (there) { const q = trip.person, a = ease(S.arrive); c.save(); c.globalAlpha = clamp(a * 1.6); p.at(L.head, L.headY + lowness(q) + (1 - a) * 90 + Math.abs(Math.sin(S.arrive * 9)) * (1 - a) * 20, 0, () => { const m = mood(0); B.traveller(p, q, m, S.t, q.two ? mood(1) : m); if (q.belly && !bench.burped) for (let i = 0; i < 3; i++) { const u = (S.t * 0.5 + i / 3) % 1; p.oval(20 + Math.sin(u * 6 + i) * 10, 44 - u * 96, 4 + u * 12, 4 + u * 10, `rgba(90,70,90,${(1 - u) * (S.mood.puff && S.mood.until > S.clock ? 0.7 : 0.25)})`, 0); } }); c.restore(); }
  whole(front); B.trayBack(p, L);
  if (there) {
    const kg = bench.weight, slide = (1 - ease(S.arrive)) * (L.W - L.cl + 60);
    B.dial(p, L, S.needle, S.mode === 'arrive' ? 0 : S.lean ? Math.min(LIMIT, kg) : kg, S.lean, (trip.person.last && S.tried && !S.lean) || S.warned && !S.lean, S.t); B.desk(p, L, S.arrive > 0.9 ? trip.person : null, 0, clamp(S.stamp), S.ink, S.mode === 'work' && !S.stamp && (kg <= LIMIT || S.lean) && S.lifted > 0, S.t); B.kettle(p, L, S.heat, S.t);
    c.save(); c.translate(slide, 0); B.caseBack(p, L, trip.person, S.open); if (S.open > 0.02) bench.draw(p, 'case', S.t); B.caseFront(p, L, trip.person, S.zip, S.open, S.t); c.restore();
    bench.draw(p, 'tray', S.t);
  } else { B.dial(p, L, B.needleAngle(0), 0, 0, false, S.t); B.desk(p, L, null, 0, 0, 0, false, S.t); B.kettle(p, L, 0, S.t); }
  B.trayFront(p, L, bench?.held && bench.held.x < L.tr + 20 ? 1 : 0);
  B.ear(p, L, S.ear, S.ears, S.close && !!bench?.held, S.t); if (there) bench.draw(p, 'held', S.t);
  B.lampLight(p, L, S.t, S.dawn); const text = tip(); if (text !== S.tip && S.tipK > 0) S.tipK = Math.max(0, S.tipK - 0.14); if (S.tipK <= 0) S.tip = text; if (text === S.tip) S.tipK = Math.min(1, S.tipK + 0.1);
  if (S.mode === 'arrive' || S.mode === 'work') B.plate(p, L, S.tip, S.tipK);
  if (S.says[0] && !S.story) B.bubble(p, L, { ...S.says[0] }, S.says[0].twin);
  if (S.story) { const b = bench?.held; B.story(p, L, S.story, () => b && bench.draw(p, 'held', S.t)); } else if (bench?.held) { const b = bench.held; B.label(p, L, b.x, b.t - 30 < 40 ? b.b + 34 : b.t - 30, `${b.thing.name}  ${bench.mass(b.thing).toFixed(1)} kg`, !!b.thing.ban); }
  if (S.mode === 'dawn') { const v = S.verdicts[S.card], a = ease(S.cardAge / 0.45), fit = Math.min(1.1, (L.W - 40) / 680, (L.H - (L.tall ? 300 : L.scale < 0.7 ? 220 : 130)) / 640); c.fillStyle = 'rgba(40,16,48,.45)'; c.fillRect(-20, -20, L.W + 40, L.H + 40); if (S.card) p.at(L.W / 2 - 14, L.H * 0.46 + 10, -0.05, () => p.box(-334, -280, 668, 560, 10, '#e4d6b4', 4), fit); p.at(L.W / 2, L.H * (L.tall ? 0.45 : 0.46) + (1 - a) * 500, -0.012 + (1 - a) * 0.3, () => postcard(p, L, v, S.t), fit); }
  if (S.mode === 'wall' || S.mode === 'pack' || S.mode === 'over') { c.fillStyle = 'rgba(40,16,48,.35)'; c.fillRect(-20, -20, L.W + 40, L.H + 40); S.verdicts.forEach((v, i) => { const a = ease((S.mode === 'wall' ? S.clock : 9) * 1.6 - i * 0.22), s = L.tall ? 0.5 : Math.min(0.4, (L.W - 40) / 5 / 700), x = L.tall ? (i === 4 ? L.W / 2 : L.W * (i % 2 ? 0.74 : 0.26)) : L.W / 2 + (i - 2) * (700 * s), y = L.tall ? 210 + Math.floor(i / 2) * 340 : L.H * 0.4 + (i % 2 ? 26 : -14); if (a > 0) p.at(x, y - (1 - a) * 90, [-0.05, 0.04, -0.02, 0.05, -0.03][i], () => { postcard(p, L, v, S.t, { small: true }); p.oval(0, -262, 13, 13, '#c8453b', 4); }, s * (0.6 + 0.4 * a)); }); }
}
const Q = ['finch', 'aldous', 'dog'].map((id) => PEOPLE[id]);
function size() {
  const w = window.innerWidth || 800, h = window.innerHeight || 600; dpr = clamp(window.devicePixelRatio || 1, 1, 2); const key = `${w}x${h}@${dpr}`; if (key === screen) return; screen = key;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.lineJoin = ctx.lineCap = 'round'; L = B.layout(w, h); S.bench?.move(L); finger = null; dirty = true;
}
let last = 0, was = -1;
function frame(now) {
  requestAnimationFrame(frame);
  try { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0)); last = now; size(); if (S.i !== was) { was = S.i; dirty = true; } update(dt); draw(); } catch (err) { if (!probe.error) console.error(err); probe.error = err; screen = ''; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.ctx?.suspend?.(); else if (!sound.muted) sound.ctx?.resume?.(); });
size(); requestAnimationFrame(frame);
