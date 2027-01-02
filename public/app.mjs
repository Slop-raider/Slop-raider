// A night at the border, from opening the shutter to the last postcard.
import { Pen, clamp, ease } from './ink.mjs';
import { KINDS, SHELF } from './kinds.mjs';
import { PEOPLE } from './people.mjs';
import { deal, plan, fullCase, fmtKg, fmtMass, LIMIT, EARS } from './shift.mjs';
import { Bench } from './bench.mjs';
import { Link, whoAmI } from './link.mjs';
import { Sound } from './sound.mjs';
import * as B from './booth.mjs';
import { readCard } from './cards.mjs';
import { letter, restore, snapshot } from './mail.mjs';
import { besideWindow, board, boardBox, arrangement } from './board.mjs';

const el = (id) => document.getElementById(id), canvas = el('c'), ctx = canvas.getContext('2d'), pen = new Pen(ctx), sound = new Sound();
const store = { get(k) { try { return JSON.parse(window.localStorage.getItem('sevenkilos_' + k)); } catch { return null; } }, set(k, v) { try { window.localStorage.setItem('sevenkilos_' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const RELIEF = { grudge: ['Oh. …Oh, that’s much cooler.', 'I’ve had that so long I thought it was me.'], argument: ['Is that what that noise was?', 'I was just about to win. …Never mind.'], secret: ['It wasn’t mine to carry, was it.', 'Thank goodness. My ears were ringing.'] };
const NOT_MINE = ['That’s not mine, you know.', 'I’ve never seen that before in my life. Or since.', 'Who put that in there?'];
const HEAVY = ['The gate weighs it too. It’s very thorough.', 'Is that a lot, then?', 'I did wonder.'];
const CAUGHT = ['Ah.', 'I can explain that.', 'How did that get in there?'];

const S = { mode: 'title', t: 0, clock: 0, heap: { total: 0, top: [] }, shifts: store.get('shifts') || 0, dawn: 0, rain: 1, shake: 0, says: [], night: null, trips: [], bags: [], i: -1, bench: null, ears: EARS, heat: 0, needle: B.needleAngle(0), spin: 0, zip: 0, open: 0, arrive: 0, stamp: 0, ink: 0, lean: 0, ear: 0, hand: 0, handNear: false, spark: 0, counter: { phase: 'idle', ban: null, item: null, tried: false, done: false, quieted: false, quietAt: -9, age: 0, stage: 0 }, mood: {}, tip: '', tipK: 1, looked: false, heard: new Set(), card: 0, cardAge: 0 };
export const probe = { S, sound, get L() { return L; } };
let L = null, dpr = 1, screen = '', dirty = true;
const steady = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
const behind = document.createElement('canvas'), front = document.createElement('canvas');

// ---------- server ----------
loadBoard(whoAmI().player_id);
const link = probe.link = new Link((m) => {
  if (m.t === 'auth' && m.auth?.player_id && S.pinKey !== 'pins_officer_' + m.auth.player_id) loadBoard(m.auth.player_id);
  if (m.t === 'desk') { S.heap = m.heap; dirty = true; S.shifts = Math.max(S.shifts, m.shifts); S.note = m.note; showNote(); }
  if (m.t === 'auth' || m.t === 'guest') { const late = store.get('pending'); if (late) link.send({ t: 'finish', ...late }); }
  if (m.t === 'night' && S.mode === 'waiting') begin(m.key, m.night);
  if (m.t === 'dawn') { S.heap = m.heap; dirty = true; if (store.get('pending')?.key === m.key) store.set('pending', null); if (m.key === S.key) S.filed = true; }
  if (m.t === 'rejected') { console.warn('The shift was not filed:', m.why); if (store.get('pending')?.key === m.key) store.set('pending', null); if (m.key === S.key && m.why === 'too quick') S.reward = 'The office won’t count this one. Nobody checks five suitcases that quickly.'; }
  if (m.t === 'packed') packed(m);
  if (m.t === 'reward' && m.granted) { S.reward = [S.reward, m.kind === 'grant-vote' ? 'You earned a Vote.' : 'All five: you earned an Idea.'].filter(Boolean).join(' '); el('reward').textContent = S.reward; }
});
function showNote() {
  const n = S.note, on = S.mode === 'title' && !S.gallery && !!n; el('note').hidden = !on; if (!on) return;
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
  Object.assign(S, { key, night, pinned: null, pageCards: null, trips: deal(night), bags: [], i: -1, looked: false, filed: false, dawn: 0, rain: 1, heat: 0, verdicts: [], began: S.t });
  next();
}
function next() {
  S.i++; const trip = S.trip = S.trips[S.i]; if (!trip) return dawn();
  Object.assign(S, { mode: 'arrive', clock: 0, warmth: 0, zip: 0, open: 0, arrive: 0, stamp: 0, ink: 0, lean: 0, hand: 0, handNear: false, spark: 0, counter: { phase: 'idle', ban: null, item: null, banFrom: 'case', itemFrom: 'case', stayHold: false, tried: false, done: false, quieted: false, quietAt: -9, age: 0, stage: 0 }, warned: false, tried: false, ears: EARS, says: [], story: null, heard: new Set(), mood: {}, pokes: 0, mine: trip.mine ? 'waiting' : '', lifted: 0, tapped: 0 });
  S.bench = new Bench(trip, L, tell); S.total = S.bench.weight; S.spoken = 0;
}
function say(text, more = {}) {
  if (!text) return; if (more.now) S.says = S.says.slice(0, 0); if (S.says.length > 2) S.says.splice(1, S.says.length - 2);
  const q = S.trip.person; const base = more.slow ? Math.max(2.6, 1.35 + text.length * 0.064) : Math.max(1.5, 0.95 + text.length * 0.058);
  S.says.push({ text, age: 0, long: base, low: lowness(q), voice: q.voice, ...more });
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
    if (o.heart) { sound.breath(); feel('o', 1, 2.6); S.says = []; if (q.two) speak(['…', '…'], { hush: true }); setTimeout(() => S.trip === trip && S.mode === 'work' && bench.side(b) === 'tray' && (feel('frown', 1, 3), speak(o.react && !q.two ? o.react : q.sigh)), 1300); }
    else if (o.ban) {
      sound.breath(false);
      if (o.mend && !S.counter.quieted && !S.counter.done) {
        S.counter.quieted = true; S.counter.quietAt = S.clock;
        feel('flat', 0.6, 3); speak(o.mend.quiet, { now: true, soft: true, slow: true });
      } else {
        const freshQuiet = o.mend && S.clock - S.counter.quietAt < 2.2;
        feel('smile', 0.4, 2.2);
        speak(o.react || (q.two ? ['You started it.', '…I did, a bit.'] : pick(RELIEF[o.ban])), { now: !freshQuiet });
      }
    }
    else if (o.stranger) { feel('side', 0.3, 1.5); speak(q.two ? ['Is that yours?', 'I thought it was yours.'] : pick(NOT_MINE), { now: true }); }
    else { feel(q.id === 'cordelia' ? 'o' : 'side', 0.1, 1.5); speak(o.react, { now: true }); }
  }
  if (what === 'case') { if (o.heart) { sound.breath(false); feel('smile', 0.5, 2); speak(q.dog ? '(Everything is all right again.)' : q.two ? ['Good.', 'Good.'] : pick(['Oh. Thank you.', 'Oh, good. Thank you.']), { now: true }); } else if (!o.ban && Math.random() < 0.4) feel('smile', 0.2, 1); else if (o.ban) feel('side', 0.5, 1.4, { sweat: 1 }); }
  if (what === 'surge') { sound.surge(); S.shake = 6; feel('smile', 0.6, 1.6); say(bench.depth === 1 ? 'Ah. That’ll be the second layer.' : 'And that would be the third.', { now: true }); }
  if (what === 'hatch') { sound.arrive(2); plate('The tray is full. Something slid down the hatch to the mountain.', 2.6); }
  if (what === 'lively') sound.land(o.kind === 'fish' ? 'wet' : 'cloth', 1, 300);
}

function mendBan() {
  if (!S.bench || S.counter.done) return null;
  return S.bench.things.find((o) => o.mend && !o.within && !S.bench.gone.has(o.id)) || null;
}
function canOffer(o) {
  if (!o || S.mode !== 'work' || S.stamp || S.counter.done) return false;
  if (S.counter.phase === 'trying' || S.counter.phase === 'pairing') return false;
  const ban = mendBan();
  if (!ban) return false;
  if (S.counter.phase === 'holding') return o.id !== ban.id;
  if (o.id === ban.id) return true;
  return S.counter.tried && !o.ban;
}
function offerToTraveller(b, from) {
  const o = b.thing, c = S.counter;
  sound.offer();
  S.bench.park(b);
  if (o.mend) {
    if (!c.tried) {
      Object.assign(c, { phase: 'trying', ban: o, item: null, banFrom: from, age: 0, stage: 0 });
      feel('flat', 0.7, 2.6);
    } else {
      Object.assign(c, { phase: 'holding', ban: o, item: null, banFrom: from, age: 0, stage: 0 });
      feel('flat', 0.4, 2.2);
    }
    return;
  }
  const stayHold = c.phase === 'holding';
  const ban = c.ban || mendBan();
  let banFrom = c.banFrom || 'case';
  if (!stayHold && ban) {
    const bb = S.bench.bodies.get(ban.id);
    if (bb) { banFrom = S.bench.side(bb); S.bench.park(bb); }
  }
  Object.assign(c, { phase: 'pairing', ban, item: o, itemFrom: from, banFrom, stayHold, age: 0, stage: 0 });
  feel('flat', 0.6, 2.6);
}
function stampIt() {
  const { bench, trip, counter } = S, q = trip.person, kg = bench.weight; if (S.stamp || bench.held) return;
  if (counter.phase === 'trying' || counter.phase === 'pairing') return;
  if (counter.phase === 'holding' && counter.ban) {
    S.bench.unpark(counter.ban, L.hands[0], L.hands[1], 'case');
    Object.assign(counter, { phase: 'idle', ban: null, item: null, age: 0, stage: 0 });
    sound.refuse(); speak(q.two ? ['You forgot this.', 'You left this with us.'] : 'You left this in my hands.', { now: true });
    return;
  }
  if (kg > LIMIT && !S.lean) { sound.refuse(); S.spin += 2.4; S.shake = 3; S.tried = true; if (q.last) { feel('flat', 1, 3); say(q.hello[1], { now: true }); } else { plate(`${fmtKg(kg - LIMIT)} kg too much. Something stays behind.`, 3.4); if (!S.says.length) speak(q.two ? ['You’re the heavy one.', 'You packed it.'] : q.dog ? '' : pick(HEAVY)); } return; }
  S.sealedKg = kg; S.stamp = 0.001; S.bags[S.i] = [...bench.kept()]; if (S.lean && !q.last) S.looked = true;
  S.gone = bench.world.bodies.filter((b) => bench.side(b) === 'case').sort((a, b) => b.thing.heart - a.thing.heart).map((b) => ({ kind: b.thing.kind, hue: b.thing.hue, word: b.thing.word, open: bench.open.has(b.thing.id) }));
  if (q.belly && !bench.burped) S.gone = S.gone.slice(0, 8);
}
function leanOn() {
  const { bench, trip } = S; sound.tap(); S.spin += 0.8;
  if (S.lean) { S.lean = 0; S.slip = null; return; } if (bench.weight <= LIMIT) return plate(fullCase(bench.weight) ? 'Snug as a glove. Mind the hidden things.' : 'Room for ' + fmtKg(LIMIT - bench.weight) + ' kg more.', 2);
  if (trip.person.last) { S.lean = 1; return plate('You lean on the needle. Nobody is counting tonight.', 60); }
  if (S.looked) return plate('You’ve already looked the other way once tonight.', 2.6);
  if (!S.warned) { S.warned = true; return plate('Once a night, you may lean on the needle. Tap it again if this is the one.', 4); }
  S.lean = 1; plate('You lean on the needle and admire the ceiling.', 4);
}
function poke() {
  const { bench, trip, counter } = S, q = trip.person;
  if (counter.phase === 'holding' && counter.ban) { sound.tap(); feel('side', 0.5, 2.2); speak(counter.ban.mend.first, { now: true, slow: true }); return; }
  if (!q.belly || bench.burped) { sound.tap(); feel(q.dog ? 'smile' : 'side', 0.5, 1); if (!S.says.length) speak(q.dog ? '(Wag.)' : q.two ? ['She did it.', 'She did it.'] : pick(['Do you mind?', 'I’m not in the suitcase.', 'Yes? Hello.'])); return; }
  S.pokes++; sound.hic(); S.shake = 2; feel('o', 1, 0.7, { puff: 1 });
  if (S.pokes < 3) return say(['*Hic.* I said it’s HEARTBURN.', '*HIC.* Oh dear. Oh dear, oh dear.'][S.pokes - 1], { now: true });
  bench.burped = true; sound.burp(); S.shake = 8; const o = bench.things.find((i) => i.ban); bench.toss(o, L.head, L.headY + 50); feel('o', 1, 1.2, { puff: 2 }); say('…Well, that’s been down there since the hedge.', { now: true });
}
function pour() { S.heat = 0; S.ears++; S.pours = (S.pours || 0) + 1; sound.pour(); feel('smile', 0.4, 2); plate('Tea for two. There’s time for one more story.', 3.4); }
function listen(b) {
  const o = b.thing, first = !o.mended && !S.heard.has(o.id);
  if (first && S.ears <= 0) { if (!S.slip || S.slip.until < S.clock) plate(S.heat > 0.6 ? 'No time for another story. Unless the kettle boils.' : 'No time for another story. There’s a queue.', 2.4); S.story = null; S.deaf = o.id; return; }
  if (first) { S.ears--; S.heard.add(o.id); }
  S.story = { text: o.line, head: o.stranger ? 'PACKED BY ANOTHER OFFICER' : o.mended ? 'SMALL LETTER · 40 G' : o.name.toUpperCase(), stranger: o.stranger, id: o.id, tag: o.tag, age: 0, long: 2 + o.line.length * 0.062 };
  sound.babble(o.line, o.stranger ? 220 : 180, true); el('status').textContent = o.name + '. ' + o.line; S.says = []; if (o.heart) feel('flat', 0.9, 4);
  if (o.stranger && o.tag) { S.reportTag = o.tag; S.reportUntil = S.t + 11; }
}
function dawn() {
  S.mode = 'dawn'; S.clock = 0; S.card = 0; S.cardAge = 0; S.bench = null; S.says = [];
  S.verdicts = S.trips.map((t, i) => letter(t, new Set(S.bags[i])));
  store.set('met', [...(store.get('met') || []), ...S.night.who].slice(-40)); S.shifts++; store.set('shifts', S.shifts);
  if (S.key) { const late = { key: S.key, bags: S.bags }; store.set('pending', late); link.send({ t: 'finish', ...late }); }
  showCard();
}
function announce(v) {
  el('status').textContent = 'Postcard from ' + v.person.name + '. ' + v.text + (v.ps ? ' P.S. ' + v.ps : '');
}
function showCard() {
  const v = S.verdicts[S.card];
  S.cardAge = 0; sound.card(v.how); announce(v);
  el('next').hidden = false;
  el('next').textContent = S.card < 4 ? 'Next postcard' : 'Choose a postcard';
}
function turn() {
  if (S.preview) return dismissCard();
  if (S.gallery) return closeBoard();
  if (S.mode === 'dawn') {
    if (S.cardAge < 0.25) return;
    if (++S.card < 5) return showCard();
    S.mode = 'wall'; S.clock = 0;
    showBoard();
  } else if (S.mode === 'wall') {
    clearBoard();
    if (S.key) packing();
    else finish('The line to the border office is down, so tonight stays between you and them.');
  }
}

// ---------- the corkboard ----------
function loadBoard(player) {
  S.pinKey = 'pins_' + (player ? 'officer_' + player : 'guest');
  S.pins = restore(store.get(S.pinKey));
  dirty = true;
  if (S.gallery && !S.preview) showBoard();
}
function position(button, x, y, w, h) {
  Object.assign(button.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
}
function alignButtons() {
  const box = boardBox(L);
  position(el('board-button'), L.ox + box.x * L.scale, L.oy + box.y * L.scale, box.w * L.scale, box.h * L.scale);
  if (!S.pageCards) return;
  arrangement(L, S.pageCards.length).slots.forEach(({ x, y, w, h }, i) => {
    const button = el('photos').children[i];
    if (button) position(button, x, y, w, h);
  });
}
function clearBoard() {
  S.focus = -1; S.preview = null;
  el('photos').replaceChildren();
  for (const id of ['next', 'pin', 'back', 'older']) el(id).hidden = true;
}
function showBoard() {
  clearBoard();
  const gallery = S.gallery;
  S.pageCards = gallery ? S.pins.slice(S.page, S.page + 5) : S.verdicts;
  S.boardTitle = gallery ? 'Your postcards' : S.pinned == null ? 'Choose one postcard to pin'
    : S.unsaved ? 'Pinned for this visit' : 'Pinned beside the window';
  el('status').textContent = S.boardTitle;
  S.pageCards.forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'photo'; b.type = 'button';
    b.setAttribute('aria-label', 'Read postcard from ' + v.person.name);
    b.onpointerenter = b.onfocus = () => { S.focus = i; };
    b.onpointerleave = b.onblur = () => { S.focus = -1; };
    b.onclick = () => {
      clearBoard();
      S.preview = v; S.cardAge = 0;
      announce(v); sound.card(v.how);
      el('back').textContent = 'Back to cards'; el('back').hidden = false;
      el('pin').hidden = gallery || S.pinned != null;
      el(el('pin').hidden ? 'back' : 'pin').focus();
    };
    el('photos').append(b);
  });
  alignButtons();
  el('back').textContent = 'Newer'; el('back').hidden = !gallery || !S.page;
  el('older').hidden = !gallery || S.page + 5 >= S.pins.length;
  el('next').hidden = false;
  el('next').textContent = gallery ? 'Back to booth' : S.key ? 'Pack something of your own' : 'End the shift';
  el('photos').children[0]?.focus();
}
function dismissCard() {
  const i = S.pageCards.indexOf(S.preview);
  showBoard(); el('photos').children[i]?.focus();
}
function openBoard() {
  if (!['title', 'arrive', 'work'].includes(S.mode) || S.bench?.held || S.zipping || S.stamp || S.gallery) return;
  sound.wake(); sound.tap();
  S.gallery = true; S.page = 0; S.noteWasOpen = !el('note').hidden;
  el('title').hidden = el('board-button').hidden = el('note').hidden = el('report').hidden = true;
  showBoard();
}
function closeBoard() {
  clearBoard(); S.gallery = false; S.pageCards = null;
  el('title').hidden = S.mode !== 'title';
  if (S.noteWasOpen) showNote();
  el('board-button').hidden = false;
  canvas.focus();
}
el('board-button').onclick = openBoard;
el('older').onclick = () => { S.page += 5; showBoard(); };
el('back').onclick = () => { if (S.preview) return dismissCard(); S.page -= 5; showBoard(); };
el('pin').onclick = () => {
  if (S.mode !== 'wall' || S.gallery || !S.preview || S.pinned != null) return;
  S.pinned = S.verdicts.indexOf(S.preview);
  S.pins.unshift(S.preview);
  S.unsaved = !store.set(S.pinKey, S.pins.map(snapshot));
  dirty = true; sound.clasp(); showBoard(); el('next').focus();
};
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
  if (S.gallery || S.mode === 'wall') return;
  if (S.story && S.story.age > 0.4) { S.story = null; }
  if (S.mode === 'arrive' && S.clock > 0.5) { if (q[1] > L.rim - 30 && q[1] < L.floor + 20 && q[0] > L.cl - 30 && q[0] < L.cr + 30) { finger = e.pointerId; canvas.setPointerCapture?.(e.pointerId); S.zipping = { x: q[0], from: S.zip, moved: 0 }; } return; }
  if (S.mode === 'gate') { if (S.clock > 0.8) S.hurry = true; return; }
  if (S.mode === 'dawn' && S.cardAge > 0.8) return turn();
  if (S.mode !== 'work' || S.stamp) return;
  const b = S.bench.down(...q);
  if (b) { finger = e.pointerId; canvas.setPointerCapture?.(e.pointerId); S.deaf = null; S.earT = 0; return; }
  if (S.counter.phase === 'holding' && S.counter.ban && near(q, [L.hands[0] - 32, L.hands[1]], 110, 95)) {
    const taken = S.counter.ban;
    Object.assign(S.counter, { phase: 'idle', ban: null, item: null, age: 0, stage: 0 });
    S.bench.unpark(taken, q[0], q[1], 'hand');
    const lifted = S.bench.down(...q);
    if (lifted) { finger = e.pointerId; canvas.setPointerCapture?.(e.pointerId); S.deaf = null; S.earT = 0; }
    return;
  }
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
  const b = S.bench?.held; if (!b) return;
  if (e.type !== 'pointercancel' && canOffer(b.thing) && (near(S.point, L.hands, 145, 115) || near([b.x, b.y], L.hands, 130, 105))) {
    return offerToTraveller(b, S.bench.from);
  }
  S.bench.drop(e.type !== 'pointercancel', S.ear > 0.5 && near(S.point, L.ear, 130, 170));
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
function unzip() { if (S.mode !== 'arrive') return; S.zip = 1; S.zipping = null; S.autoZip = false; finger = null; S.mode = 'work'; S.clock = 0; S.mood.until = 0; sound.clasp(); setTimeout(() => sound.lid(), 160); }
window.addEventListener('keydown', (e) => {
  if (e.target?.tagName === 'INPUT' || e.repeat) return; const act = e.key === 'Enter' || e.key === ' ';
  if (e.key === 'Escape' && (S.preview || S.gallery)) return turn();
  if (e.key === 'm' || e.key === 'M') return el('sound').onclick(); if (!act || e.target?.tagName === 'BUTTON') return; sound.wake();
  if (S.gallery) return turn();
  if (S.mode === 'arrive' && S.clock > 0.5) S.autoZip = true; else if (S.mode === 'work') stampIt(); else if (S.mode === 'gate') S.hurry = true; else if (S.mode === 'dawn' || S.mode === 'wall') turn();
});

// ---------- every frame ----------
function tip() {
  if (S.slip && S.slip.until > S.clock && !S.bench?.held) return S.slip.text;
  if (S.mode === 'arrive') return S.clock > 1.2 ? 'Pull the zip across.' : '';
  if (S.mode !== 'work') return '';
  const { bench, trip, counter } = S, kg = bench.weight, held = bench.held, q = trip.person;
  if (q.last) return S.lean ? 'Stamp it.' : S.tried ? 'The scale says no. It’s only a scale. You could lean on the needle.' : S.heard.size ? 'Seven kilos, says the sign.' : S.lifted ? 'Hold it to your ear.' : 'It’s nearly empty.';
  if (counter.phase === 'trying' || counter.phase === 'pairing') return '';
  if (!held && counter.phase === 'holding') return 'Put something from the case in their hands alongside it, or take it back.';
  if (!held && S.mine === 'asked') return 'They’ve seen something of theirs on the mountain. Tap it if you want to fetch it.';
  if (!held && S.heat >= 1) return 'The kettle’s boiling. Pour the tea, and there’s time for one more story.';
  if (held) {
    const withItem = Math.round((kg + bench.mass(held.thing)) * 100) / 100;
    const hint = canOffer(held.thing) && (held.thing.mend ? counter.quieted || counter.tried : counter.phase === 'holding' || counter.tried)
      ? (S.handNear ? 'Let go to place it in their hands.' : held.thing.mend ? 'Slide up to their hands, or leave it in the tray.' : withItem > LIMIT ? 'Slide to their hands, or leave it in the tray.' : 'Slide to their hands, or pack it.')
      : !S.heard.size && S.lifted === 1 && S.shifts < 2 ? 'Hold it to the ear to hear its story.'
      : withItem > LIMIT ? 'Too much? Use the left tray.' : 'It fits in the case.';
    return `With this, ${fmtKg(withItem)} kg. ` + hint;
  }
  if (kg <= LIMIT && !q.dog && !S.stamp && S.lifted && (S.tapped || S.shifts >= 2 || !bench.world.bodies.some(b => b.kind.opens))) {
    if (fullCase(kg)) return 'A snug fit. Check for hidden things, then stamp.';
    return `${fmtKg(LIMIT - kg)} kg to spare. Pack a comfort or stamp the passport.`;
  }
  if (S.shifts < 2) {
    if (!S.lifted) return S.i ? 'What goes through turns up on their postcard.' : 'Pick something up. Watch their face.';
    if (!S.tapped && bench.world.bodies.some((b) => b.kind.opens) && S.lifted > 1) return 'Tap socks, boots and tins. People hide grudges, arguments and other people’s secrets.';
    if (kg > LIMIT) return `${fmtKg(kg - LIMIT)} kg over. Something has to stay behind.`;
    return 'Seven or under. Stamp the passport when you’re sure.';
  }
  return kg > LIMIT ? `${fmtKg(kg - LIMIT)} kg over the limit.` : 'Ready when you are. No grudges, no arguments, no secrets.';
}
function update(dt) {
  S.t += dt; S.cardAge += dt;
  if (S.gallery) {
    sound.room(dt, { rain: S.rain });
    return;
  }
  S.clock += dt; const calm = S.trip?.person.last && S.mode !== 'title' && S.mode !== 'over';
  S.rain += ((S.mode === 'dawn' || S.mode === 'wall' || S.mode === 'pack' || S.mode === 'over' ? 0 : calm ? 0.25 : 1) - S.rain) * Math.min(1, dt * 0.7);
  const want = { dawn: 1, wall: 1, pack: 1, over: 1 }[S.mode] ?? (S.i > 0 ? S.i * 0.05 : 0); const was = Math.round(S.dawn * 20); S.dawn += clamp(want - S.dawn, -dt * 0.6, dt * 0.6); if (Math.round(S.dawn * 20) !== was) dirty = true;
  S.shake *= Math.exp(-dt * 11); S.zipV = (S.zipV || 0) * Math.exp(-dt * 12);
  if (S.says[0]) { const s = S.says[0]; if (!s.age && !s.hush) { sound.babble(s.text, s.voice * (s.twin === 1 ? 0.88 : 1), s.soft || s.text[0] === '('); el('status').textContent = s.text; } s.age += dt; if (s.age > s.long) S.says.shift(); }
  if (S.story) { S.story.age += dt; if (S.story.age > S.story.long) S.story = null; }
  el('report').hidden = !(S.reportUntil > S.t && S.mode === 'work' && !S.bench?.held);
  if (S.mode === 'waiting') { S.waited += dt; S.asked ||= link.send({ t: 'start', met: store.get('met') || [] }); if (S.waited > (S.asked ? 5 : 2)) begin('', plan({ met: store.get('met') || [], lost: S.heap.top })); }
  const { bench, trip } = S;
  if (S.mode === 'arrive') {
    const was2 = S.arrive; S.arrive = clamp(S.clock / 0.75); if (was2 < 1 && S.arrive === 1) { sound.arrive(S.total); S.shake = Math.min(11, 2 + S.total * 0.5); }
    if (S.spoken < trip.person.hello.length && S.clock > 1 && !S.says.length) speak(trip.person.hello[S.spoken++]);
    if (S.autoZip) { S.zip += dt * 2.6; S.zipV = 1; if (S.zip >= 1) unzip(); }
  }
  if (S.mode === 'work') {
    S.open = clamp(S.open + dt * 3.4); bench.update(dt); const held = bench.held, kg = bench.weight;
    if (S.lean && kg <= LIMIT) { S.lean = 0; S.slip = null; }
    const full = !held && !S.lean && fullCase(S.stamp ? S.sealedKg : kg);
    S.warmth = full ? clamp(S.warmth + dt * 2.4) : 0;
    const aim = S.lean ? B.needleAngle(7) : B.needleAngle(kg); S.spin += (aim - S.needle) * dt * 150; S.spin *= Math.exp(-dt * 7.5); S.needle = clamp(S.needle + S.spin * dt, -2.3, 2.2);
    if (!trip.person.last) { const was3 = S.heat; S.heat = Math.min(1, S.heat + dt / 70); if (was3 < 1 && S.heat === 1) S.shake = 2; }
    if (S.spoken < trip.person.hello.length && !S.says.length && S.clock < 9) speak(trip.person.hello[S.spoken++]);
    // The ear leans in when there's something to hear.
    S.ear = clamp(S.ear + (held ? dt : -dt) * 5);
    // Open hands at the counter when a traveller can try to put something right.
    const c = S.counter;
    if (held && held.thing.mend && !c.quieted && !c.done && (held.x < L.cx - 45 || bench.t - bench.press.t > 0.35)) {
      c.quieted = true; c.quietAt = S.clock;
      feel('flat', 0.6, 3); speak(held.thing.mend.quiet, { now: true, soft: true, slow: true });
    }
    const wantHands = !S.stamp && (c.phase !== 'idle' || (held && canOffer(held.thing)));
    S.hand = clamp(S.hand + (wantHands ? dt : -dt) * 4.5);
    S.spark = Math.max(0, S.spark - dt * 1.15);
    if (held && canOffer(held.thing)) {
      const at = [bench.world.hand.x, bench.world.hand.y];
      S.handNear = near(at, L.hands, 145, 115) || near([held.x, held.y], L.hands, 130, 105);
    } else S.handNear = false;
    if (c.phase === 'trying' && c.ban) {
      c.age += dt;
      if (c.stage === 0 && c.age >= 0.45) {
        c.stage = 1; feel('side', 0.7, 2.8, { sweat: 0.6 }); speak(c.ban.mend.first, { now: true, slow: true });
      }
      if (c.stage === 1 && c.age >= 1.55) {
        c.tried = true;
        bench.unpark(c.ban, L.hands[0], L.hands[1], 'case');
        sound.land(KINDS[c.ban.kind].mat, c.ban.kg, 480);
        Object.assign(c, { phase: 'idle', ban: null, item: null, age: 0, stage: 0 });
      }
    } else if (c.phase === 'pairing' && c.ban && c.item) {
      c.age += dt;
      const match = c.item.id === c.ban.mend.keyId;
      if (c.stage === 0 && c.age >= 0.5) {
        c.stage = 1;
        if (match) { feel('smile', 0.8, 3.6); speak(c.ban.mend.solve, { now: true, slow: true }); }
        else { const reply = c.ban.mend.wrong[c.item.name] || c.ban.mend.wrong[c.item.kind] || c.ban.mend.fallback; feel('side', 0.5, 2.8); speak(reply, { now: true, slow: true }); }
      }
      if (c.stage === 1 && c.age >= (match ? 1.55 : 1.35)) {
        if (match) {
          sound.unfold(); S.spark = 1;
          bench.unpark(c.item, L.hands[0] + 42, L.hands[1], c.itemFrom || 'case');
          bench.unfold(c.ban, L.hands[0] - 24, L.hands[1]);
          feel('smile', 0.3, 3.2); plate('It unfolds into a small, perfectly legal letter. 40 grams.', 4.2);
          Object.assign(c, { phase: 'idle', ban: null, item: null, done: true, age: 0, stage: 0 });
        } else {
          bench.unpark(c.item, L.hands[0] + 44, L.hands[1], c.itemFrom || 'case');
          if (c.stayHold) Object.assign(c, { phase: 'holding', item: null, age: 0, stage: 0 });
          else { bench.unpark(c.ban, L.hands[0] - 44, L.hands[1], c.banFrom || 'case'); Object.assign(c, { phase: 'idle', ban: null, item: null, age: 0, stage: 0 }); }
        }
      }
    }
    if (held) { const at = [bench.world.hand.x, bench.world.hand.y], close = near(at, L.ear, 120, 150) || near([held.x, held.y], L.ear, 96, 120); S.close = close; S.earT = close ? (S.earT || 0) + dt : 0; if (S.earT > 0.22 && S.story?.id !== held.thing.id && S.deaf !== held.thing.id) { listen(held); S.deaf = held.thing.id; } if (!close && (S.ears || held.thing.mended)) S.deaf = null; } else S.close = false;
    if (S.mine === 'waiting' && S.clock > 9 && !held && !S.says.length && !S.story) { S.mine = 'asked'; feel('o', 1, 3, { out: 1 }); say('Oh. That’s mine.', { now: true }); sound.breath(); }
    if (trip.person.belly && !bench.burped && !S.says.length && !S.stamp && Math.random() < dt * 0.3) { sound.hic(); feel('o', 0.6, 0.5, { puff: 1 }); S.shake = 1.5; }
    if (S.stamp) { const was4 = S.stamp; S.stamp += dt * 2.1; if (was4 < 1 && S.stamp >= 1) { sound.thunk(); S.shake = 13; S.ink = 1; S.slip = null; feel('smile', 0.3, 3); S.story = null; } if (S.stamp > 2) { S.open = clamp(2.9 - S.stamp, 0, 1); S.zip = S.open; if (was4 <= 2) { sound.closeCase(fullCase(S.sealedKg)); speak(trip.person.bye, { now: true }); } } if (S.stamp > (trip.person.last ? 5.4 : 4.4)) { S.mode = 'gate'; S.clock = 0; S.hurry = false; S.says = []; sound.gate(); } }
  }
  if (S.mode === 'gate') { if (S.hurry) S.clock += dt * 1.6; if (S.clock > (trip.person.last ? 9 : 5.2)) next(); }
  const ticks = (S.mode === 'arrive' || S.mode === 'work') && bench && bench.things.some((o) => KINDS[o.kind].noise === 'tick' && !bench.gone.has(o.id));
  sound.room(dt, { rain: S.rain, zip: S.zipV, heat: S.mode === 'work' ? S.heat : 0, tick: ticks, hum: !!bench?.things.some((o) => o.kind === 'hive'), near: S.close, music: (calm && S.mode !== 'arrive') || S.mode === 'dawn' && S.verdicts[S.card]?.how !== 'fire' });
}
function mood(twin) {
  const { bench, trip } = S, held = bench?.held, now = S.mood.until > S.clock ? S.mood : {}, out = { ...B.CALM, mouth: now.mouth || 'flat', brow: now.brow || 0, sweat: now.sweat || 0, talk: S.says[0] && !S.says[0].hush && S.says[0].text[0] !== '(' && (S.says[0].twin == null || S.says[0].twin === twin) && S.says[0].age < S.says[0].long - 0.6 ? 1 : 0 };
  const from = [L.head, L.headY + lowness(trip.person)], look = (x, y) => { const dx = x - from[0], dy = y - from[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); out.gx = dx / d * k; out.gy = dy / d * k; };
  // Watch their eyes: they follow what matters, and avoid what shouldn't be there.
  if (S.counter.phase !== 'idle') { look(...L.hands); }
  else if (held) { look(held.x, held.y); const o = held.thing, hides = bench.things.some((i) => i.within === o.id && i.ban); if (o.heart) { out.brow = 1; if (!now.mouth) out.mouth = 'flat'; } else if (o.mend && S.counter.quieted) { out.sweat = S.counter.tried ? 0 : 0.6; out.brow = 0.6; if (!now.mouth) out.mouth = 'flat'; } else if (o.ban || hides) { out.gx = -Math.sign(out.gx || 1); out.gy = -0.7; out.sweat = 1; out.brow = 0.4; out.mouth = 'side'; } else if (trip.person.two) out.brow = twin ? -0.5 : 0.1; } else if (now.out || (S.mine === 'asked' && !S.says.length)) look(...(S.mineAt || [0, 0])); else if (S.point) { look(...S.point); out.gx *= 0.6; out.gy *= 0.6; }
  if (S.mode === 'gate') out.gx = 1; return out;
}
function backdrop() {
  for (const cv of [behind, front]) { cv.width = canvas.width; cv.height = canvas.height; }
  const k = L.scale * dpr, a = behind.getContext('2d'), b = front.getContext('2d');
  for (const c of [a, b]) c.setTransform(k, 0, 0, k, L.ox * dpr, L.oy * dpr); B.outside(new Pen(a), L, S.heap, S.dawn); B.inside(new Pen(b), L); besideWindow(new Pen(b), L, S.pins);
  const { spots } = B.heapSpots(S.heap, L), want = S.trip?.mine?.kind, spot = spots.filter((s) => s.kind === want).sort((m, n) => m.y - n.y)[0]; S.mineAt = spot ? [spot.x, spot.y] : [L.peak[0], L.peak[1] - 120]; dirty = false;
}
function draw() {
  const c = ctx, k = L.scale * dpr, p = pen, { bench, trip } = S; if (dirty) backdrop();
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2b1a30'; c.fillRect(0, 0, canvas.width, canvas.height);
  const sh = S.shake > 0.3 && !steady ? S.shake : 0; c.setTransform(k, 0, 0, k, (L.ox + Math.sin(S.t * 71) * sh * 0.5 * L.scale) * dpr, (L.oy + Math.cos(S.t * 63) * sh * L.scale) * dpr);
  el('board-button').hidden = S.gallery || !['title', 'arrive', 'work'].includes(S.mode) || !!S.stamp;
  el('sound').className = S.gallery || S.mode === 'wall' || S.mode === 'dawn' ? 'reading' : '';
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
    B.dial(p, L, S.needle, S.mode === 'arrive' ? 0 : S.lean ? Math.min(LIMIT, kg) : kg, S.lean, (trip.person.last && S.tried && !S.lean) || S.warned && !S.lean && kg > LIMIT, S.t, ease(S.warmth)); B.desk(p, L, S.arrive > 0.9 ? trip.person : null, 0, clamp(S.stamp), S.ink, S.mode === 'work' && !S.stamp && (kg <= LIMIT || S.lean) && S.lifted > 0, S.t); B.kettle(p, L, S.heat, S.t);
    c.save(); c.translate(slide, 0); B.caseBack(p, L, trip.person, S.open); if (S.open > 0.02) bench.draw(p, 'case', S.t); B.caseFront(p, L, trip.person, S.zip, S.open, S.t); c.restore();
    bench.draw(p, 'tray', S.t);
  } else {
    const display = S.mode === 'title' ? LIMIT : 0;
    B.dial(p, L, B.needleAngle(display), display, 0, false, S.t, display ? 1 : 0);
    if (display) B.titleCase(p, L, S.t);
    B.desk(p, L, null, 0, 0, 0, false, S.t); B.kettle(p, L, 0, S.t);
  }
  B.trayFront(p, L, bench?.held && bench.held.x < L.tr + 20 ? 1 : 0);
  if (there) B.hands(p, L, trip.person, { open: S.hand, warm: S.handNear, left: S.counter.ban, right: S.counter.item, phase: S.counter.phase, spark: S.spark }, S.t);
  B.ear(p, L, S.ear, S.ears, S.close && !!bench?.held, S.t); if (there) bench.draw(p, 'held', S.t);
  B.lampLight(p, L, S.t, S.dawn); const text = tip(); if (text !== S.tip && S.tipK > 0) S.tipK = Math.max(0, S.tipK - 0.14); if (S.tipK <= 0) S.tip = text; if (text === S.tip) S.tipK = Math.min(1, S.tipK + 0.1);
  if (S.mode === 'arrive' || S.mode === 'work') B.plate(p, L, S.tip, S.tipK);
  if (S.says[0] && !S.story) B.bubble(p, L, { ...S.says[0] }, S.says[0].twin);
  if (S.story) { const b = bench?.held; B.story(p, L, S.story, () => b && bench.draw(p, 'held', S.t)); } else if (bench?.held) { const b = bench.held; B.label(p, L, b.x, b.t - 30 < 40 ? b.b + 34 : b.t - 30, `${b.thing.name}  ${fmtMass(bench.mass(b.thing))}`, !!b.thing.ban); }
  if (S.gallery || later) {
    c.fillStyle = 'rgba(40,16,48,.50)';
    c.fillRect(-L.ox / L.scale, -L.oy / L.scale, L.w / L.scale, L.h / L.scale);
    if (S.preview || S.mode === 'dawn') {
      readCard(p, L, S.preview || S.verdicts[S.card], S.t, steady ? 1 : S.cardAge);
    } else {
      board(p, L, S.pageCards, S.boardTitle, S.gallery ? 'all' : S.pinned, S.focus);
    }
  }
}
const Q = ['finch', 'aldous', 'dog'].map((id) => PEOPLE[id]);
function size() {
  const w = window.innerWidth || 800, h = window.innerHeight || 600; dpr = clamp(window.devicePixelRatio || 1, 1, 2); const key = `${w}x${h}@${dpr}`; if (key === screen) return; screen = key;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.lineJoin = ctx.lineCap = 'round'; L = B.layout(w, h); alignButtons(); S.bench?.move(L); finger = null; dirty = true;
}
let last = 0, was = -1;
function frame(now) {
  requestAnimationFrame(frame);
  try { const dt = Math.min(0.05, Math.max(0, (now - last) / 1000 || 0)); last = now; size(); if (S.i !== was) { was = S.i; dirty = true; } update(dt); draw(); } catch (err) { if (!probe.error) console.error(err); probe.error = err; screen = ''; }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.ctx?.suspend?.(); else if (!sound.muted) sound.ctx?.resume?.(); });
size(); requestAnimationFrame(frame);
