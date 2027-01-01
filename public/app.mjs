// The browser's side: fingers, frames, the card on the table, and the line to the server.
import { Night, REACH, STRIKES, SLEEP, DECIDE, packTape } from './night.mjs';
import { SPOTS, freshMemory, layoutOf } from './room.mjs';
import { View } from './view.mjs';
import { Ending, BLAMED } from './endings.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const el = (id) => document.getElementById(id);
const canvas = el('c'), c = canvas.getContext('2d');
const make = () => document.createElement('canvas');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const LESSONS = 'breakfast_lessons_v1';

let room = { layout: layoutOf(freshMemory()), crimes: [], nights: 0, breakfasts: 0, framed: 0, fresh: [] };
let nights = Number(store.get(LESSONS)) || 0;
let night, view, ending, tape, spare = 0, last = 0, dpr = 1, slow = 0, frames = 0;
let pending = null;      // a finished night the server hasn't confirmed
let learnt = {};         // what this night has already taught
const sound = new Sound();
const probe = { get night() { return night; }, get view() { return view; }, get ending() { return ending; }, get room() { return room; }, get pending() { return pending; }, get tape() { return tape; }, link: null };
export { probe };

// ---------- Server ----------
const link = probe.link = new Link((m) => {
  if (m.t === 'room') {
    room = m;
    // Nobody has touched anything yet: show the room as it is now.
    if (!night.started && !ending) newNight();
    if (!el('overlay').hidden) fridge();
  } else if ((m.t === 'auth' || m.t === 'guest') && pending) link.send(pending.message);
  else if (m.t === 'saved' && pending && m.key === pending.message.key) { if (m.room) room = m.room; pending = null; }
  else if (m.t === 'rejected' && pending && m.key === pending.message.key) { pending = null; reward('This night went unrecorded.'); }
  else if (m.t === 'reward') { if (m.granted) reward(m.kind === 'grant-proposal' ? 'You earned an Idea. Pitch tomorrow’s game in the Ballot.' : 'You earned a Vote. Spend it in the Ballot.', true); }
  else if (m.t === 'taken') say('This room is open in another tab.');
});
function reward(text, add = false) { const p = el('reward'); p.textContent = add && p.textContent && !p.textContent.startsWith('Framing') ? p.textContent + ' ' + text : text; }
const say = (text) => { el('status').textContent = text; };

// ---------- A night ----------
function newNight() {
  night = new Night(room.layout);
  view = new View();
  view.fresh = Object.fromEntries((room.fresh || []).map((k) => [k, true]));
  if (nights < 2) view.teach = 2;
  ending = null; tape = []; spare = 0; learnt = {};
  press = null;
  el('card').hidden = true; el('skip').hidden = true;
}
function act(kind, x = 0, y = 0) {
  if (!night || night.over || ending) return;
  x = Math.round(Math.max(-400, Math.min(2400, x))); y = Math.round(Math.max(-1400, Math.min(2400, y)));
  tape.push(kind === 'U' ? [night.tick, kind] : [night.tick, kind, x, y]);
  night.act(kind, x, y);
}
function news(e) {
  view.hear(e, night); sound.hear(e);
  if (e.t === 'verdict') {
    const why = night.look.verdict.why;
    learnt.why = e.who === 'cat' ? 'Blamed: ' + (why[0] || 'looked like you') + '.' + (night.strikes < STRIKES ? ' ' + (STRIKES - night.strikes) + (STRIKES - night.strikes === 1 ? ' chance left.' : ' chances left.') : '') : '';
    learnt.calm = (learnt.calm || 0) + (e.who === 'cat' ? 0 : 1);
    say(e.who === 'cat' ? learnt.why : 'They blame ' + BLAMED[e.who] + '. ' + night.sleep + ' of ' + SLEEP + ' Zs left.');
    if (e.lost) link.send({ t: 'progress', woken: SLEEP - night.sleep });
  } else if (e.t === 'twitch') say(night.string?.state === 'paying' ? 'The blanket twitches. Tap yourself to drop the yarn!' : 'The blanket twitches. Somewhere innocent, quick.');
  else if (e.t === 'bark' || e.t === 'dogfeathers') learnt.dog = true;
  else if (e.t === 'snag') learnt.yarn = true;
  else if (e.t === 'yank') say('Yanked right out of your spot!');
  else if (e.t === 'redthread') say('They see the taut red thread leading right to your mouth!');
  else if (e.t === 'over') finish(e.how);
}
function finish(how) {
  nights++; store.set(LESSONS, nights);
  const r = night.result();
  ending = new Ending(how, night, [...night.crimes.map(() => ({ cat: link.name || 'YOU' })), ...room.crimes]);
  press = null;
  const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  pending = { message: { t: 'finish', key, layout: night.layout, tape: packTape(tape) } };
  link.send(pending.message);
  const mins = 240 + Math.floor(night.tick / 60), at = Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0');
  const framed = night.looks.filter((l) => l.who === 'dog').length;
  el('card-title').textContent = { breakfast: 'Breakfast at ' + at, hallway: 'Shut in the hallway', alarm: 'The alarm got there first' }[how];
  el('card-text').textContent = {
    breakfast: r.alibis ? 'With a perfect alibi: you were lying down when it crashed.' : 'And nobody suspects a thing.',
    hallway: night.look?.red === 'thread' ? 'Caught with a taut red thread from the wreckage straight to your mouth. Tap to sing about it.' : 'Three times caught. Tap to sing about it.',
    alarm: 'They woke up on their own. It doesn’t count.',
  }[how] + (framed ? ' Sorry, Biscuit.' : '');
  const list = el('card-list'); list.replaceChildren(...night.crimes.slice(0, 6).map((k) => crimeLine('You', k)));
  el('reward').textContent = how === 'breakfast' ? (r.alibis ? '' : 'Framing the night for an Idea? Be lying down already when it crashes.') : 'Wake them three times without being blamed.';
  el('skip').hidden = false;
  say(el('card-title').textContent);
}
const clockOf = (s) => Math.floor((240 + s) / 60) + ':' + String((240 + s) % 60).padStart(2, '0');
function crimeLine(who, k) {
  const li = document.createElement('li'), b = document.createElement('b'), em = document.createElement('em');
  b.textContent = who; em.textContent = 'Blamed: ' + (BLAMED[k.blamed] || k.blamed); if (k.blamed === 'cat') em.className = 'cat';
  li.append(b, ' ' + k.did + ' at ' + clockOf(k.at || 0) + '. ', em);
  return li;
}
function fridge() {
  el('tally').textContent = room.nights ? `${room.nights} ${room.nights === 1 ? 'night' : 'nights'}, ${room.breakfasts} early ${room.breakfasts === 1 ? 'breakfast' : 'breakfasts'}, ${room.framed} ${room.framed === 1 ? 'crime' : 'crimes'} pinned on somebody else` : 'A clean record. For now.';
  el('crimes').replaceChildren(...room.crimes.slice(0, 14).map((k) => crimeLine(k.cat, k)));
  el('overlay').hidden = false;
  el('sheet-close').focus();
}

// ---------- What to say, and when ----------
function advise() {
  const n = night, l = n.look, innocent = SPOTS[n.cat.spot].innocent && !n.cat.jump, green = nights < 3;
  view.hintHot = false;
  if (!n.started) return green ? (n.items.some((b) => b.slot === 'edge') ? 'Tap the glass. Or drag from the red yarn on the sill.' : 'Tap the marble, or grab the red yarn on the sill.') : '';
  if (n.human.state === 'twitch') {
    view.hintHot = true;
    if (n.string?.state === 'paying') return innocent ? 'Tap yourself to drop the red yarn!' : 'Tap yourself to drop the yarn, then hide!';
    return n.cat.jump ? '' : innocent ? 'Stay there. You’ve been asleep for hours.' : 'Quick! Tap a glowing spot!';
  }
  if (l && l.t < DECIDE) { view.hintHot = true; return l.red === 'thread' ? 'Oh no… they see the red thread!' : 'Don’t move.'; }
  if (learnt.why && (l || n.human.state === 'settle' || n.human.t < 200)) return learnt.why;
  if (n.string?.state === 'carry' && !n.cat.jump) return 'Tap a thing, the curtain, or Biscuit to snag the red yarn.';
  if (n.string?.state === 'paying' && !n.cat.jump && !n.paw.on) return 'Hop around corners, tap a second thing to tie it, or tap yourself to let go.';
  if (!green || l || n.cat.jump || n.paw.on) return '';
  if (n.tick < 200) return n.items.some((b) => b.slot === 'edge' && !b.gone) ? 'A bit closer to the edge…' : '';
  if (!learnt.calm) return n.tick > 1500 ? 'Nothing broken yet. Tap furniture to jump there.' : '';
  const marble = n.items.find((b) => b.item === 'marble' && !b.gone);
  if (learnt.calm === 1 && marble && marble.x < 690 && marble.y < 330) return 'The shelf is crooked. Pat the marble, then go and lie down.';
  if (!learnt.yarn) return 'Try the red ball of yarn on the windowsill — tie things together or snare Biscuit.';
  if (!learnt.dog) return 'Biscuit trots over to whatever hits the floor. Use that.';
  return n.gustIn() < 360 ? 'A draught is coming. What’s near the curtain?' : '';
}

// ---------- Fingers ----------
let press = null;
const at = (e) => view.toRoom(e.clientX, e.clientY);
const reachable = (x, y) => Math.hypot(x - night.cat.x, y - night.cat.y + 48) < REACH * 1.3;
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault?.();
  sound.wake();
  if (press || (e.button && e.button > 0)) return;
  if (ending) { if (ending.how === 'hallway' && ending.part !== 'rewind') { const p = 1 - e.clientY / window.innerHeight; ending.sing(p); if (sound.on) sound.meow(p); } return; }
  const [x, y] = at(e);
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  press = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y, t: performance.now(), mode: '', to: null, on: !!night.under(x, y), yarn: night.isYarnAt(x, y, 26) };
});
canvas.addEventListener('pointermove', (e) => {
  if (ending || !view.cam) return;
  const [x, y] = at(e);
  if (!press) { if (e.pointerType === 'mouse') view.hover = [x, y]; return; }
  if (e.pointerId !== press.id) return;
  const far = Math.hypot(e.clientX - press.px, e.clientY - press.py);
  if (!press.mode && far > 8) {
    if (!night.cat.jump && (press.on || press.yarn || reachable(press.x, press.y))) grab();
    else press.mode = 'peek';
  }
  if (press.mode === 'paw') press.to = [x, y];
  else if (press.mode === 'peek') { view.pan -= (e.clientX - press.px) / view.cam.s; view.pan = Math.max(-1200, Math.min(1200, view.pan)); press.px = e.clientX; press.py = e.clientY; }
});
function grab() { press.mode = 'paw'; view.pan = 0; view.hover = null; act('D', press.x, press.y); }
function lift(e) {
  if (!press || e.pointerId !== press.id) return;
  const p = press; press = null;
  if (ending) return;
  if (p.mode === 'paw') { if (p.to) act('M', ...p.to); act('U'); }
  else if (!p.mode && e.type !== 'pointercancel') { view.pan = 0; act('T', p.x, p.y); }
}
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointerleave', () => { if (view) view.hover = null; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Keys: arrows hop along the furniture, down lies low, space pats.
const ROUND = ['corner', 'basket', 'sill', 'foot', 'shelf', 'rug', 'nightstand', 'high', 'dresser', 'floor'];
window.addEventListener('keydown', (e) => {
  if (e.repeat && e.key !== ' ') return;
  const typing = !el('overlay').hidden;
  if (e.key === 'Escape') { el('overlay').hidden = true; return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'm') return el('btn-sound').click();
  if (k === 'f') return fridge();
  if (ending || (e.target && e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter'))) return;
  if (!['arrowleft', 'arrowright', 'arrowdown', ' ', 'x'].includes(k)) return;
  e.preventDefault?.(); sound.wake();
  const { cat } = night, centre = (s) => [(SPOTS[s].box[0] + SPOTS[s].box[2]) / 2, s === 'foot' ? 700 : s === 'dresser' ? 440 : (SPOTS[s].box[1] + SPOTS[s].box[3]) / 2];
  if (k === 'x') {
    act('T', cat.x, cat.y - 40);
  } else if (k === ' ') {
    if (night.holdingYarn()) {
      const [sx, sy] = night.shoulder();
      const [cx, cy] = night.dogCollar();
      if (Math.hypot(cx - sx, cy - sy) < REACH + 45 && !(night.string.state === 'paying' && night.string.a.kind === 'dog')) return act('T', cx, cy);
      if (Math.hypot(night.curtain.x - sx, night.curtain.y - sy) < REACH + 40 && !(night.string.state === 'paying' && night.string.a.kind === 'curtain')) return act('T', night.curtain.x, night.curtain.y);
    }
    let best = null, low = 1e9;
    for (const b of night.items) if (!b.gone && (!night.holdingYarn() || b.item !== 'yarn')) { const d = Math.abs(b.x - cat.x) + Math.abs(b.y - cat.y + 30); if (d < low && night.under(b.x, b.y)) { low = d; best = b; } }
    if (best) act('T', best.x, best.y);
  } else if (k === 'arrowdown') {
    const s = Object.entries(SPOTS).filter(([n, v]) => v.innocent && n !== cat.spot).sort((a, b) => Math.abs(a[1].x0 - cat.x) - Math.abs(b[1].x0 - cat.x))[0][0];
    act('T', ...centre(s));
  } else {
    const order = ROUND.slice(0, -1).sort((a, b) => centre(a)[0] - centre(b)[0]), here = order.indexOf(cat.spot), step = k === 'arrowleft' ? -1 : 1;
    const to = order[Math.max(0, Math.min(order.length - 1, (here < 0 ? 4 : here) + step))];
    if (to !== cat.spot) leapTo(to, centre(to));
  }
});
function leapTo(spot, [x, y]) {
  // Aim at a bare bit of the furniture, so the tap means the furniture and not a thing on it.
  const s = SPOTS[spot];
  for (let i = 0; i < 12; i++) { const X = s.box[0] + 8 + ((s.box[2] - s.box[0] - 16) * ((i * 5) % 12)) / 11; if (night.spotAt(X, y) === spot && !night.items.some((b) => !b.gone && X > b.x0 - 16 && X < b.x1 + 16 && y > b.y0 - 16 && y < b.y1 + 16) && !night.under(X, y)) return act('T', X, y); }
  act('T', x, y);
}

// ---------- Buttons ----------
el('btn-sound').onclick = () => { el('btn-sound').textContent = sound.toggle() ? 'Sound off' : 'Sound on'; };
el('btn-fridge').onclick = el('card-fridge').onclick = fridge;
el('sheet-close').onclick = () => { el('overlay').hidden = true; };
el('overlay').addEventListener('pointerdown', (e) => { if (e.target === el('overlay')) el('overlay').hidden = true; });
el('skip').onclick = () => { if (ending) ending.skip(); };
el('again').onclick = () => { sound.wake(); newNight(); };
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) { if (press?.mode === 'paw') act('U'); press = null; sound.ctx?.suspend?.(); } else if (!sound.muted) sound.ctx?.resume?.(); });

// ---------- Frames ----------
function resize(w, h) {
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
}
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    const w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return;
    // A phone that can't keep up gets fewer pixels, never slower paws.
    slow = slow * 0.96 + dt * 0.04;
    if (++frames > 90 && slow > 0.026 && dpr > 1) { dpr = Math.max(1, dpr * 0.75); frames = 0; slow = 0; }
    resize(w, h);
    if (ending) {
      if (el('overlay').hidden || ending.part === 'card') ending.update(dt);
      for (const q of ending.cue()) { if (q === 'sing') ending.sing(); sound.cue(q); }
      sound.tick(dt, null);
      ending.draw(c, w, h, dpr);
      if (ending.part === 'card' && el('card').hidden) { el('card').hidden = false; el('skip').hidden = true; el('again').focus(); }
      return;
    }
    if (el('overlay').hidden) {
      if (press && !press.mode && press.on && !press.yarn && !night.cat.jump && performance.now() - press.t > 170) grab();
      spare = Math.min(spare + dt * 60, 6);
      while (spare >= 1 && !night.over) {
        spare--;
        if (press?.to && night.tick % 2 === 0) { act('M', ...press.to); press.to = null; }
        night.step();
        for (const e of night.events.splice(0)) news(e);
      }
    }
    for (const e of night.events.splice(0)) news(e);
    if (ending) return;
    view.hint = advise();
    view.update(dt, night);
    view.frame(w, h, night, dt);
    sound.tick(dt, night);
    view.draw(c, w, h, dpr, night, make);
  } catch (err) {
    console.error(err);
    probe.error = err;
  }
}
dpr = Math.min(2, window.devicePixelRatio || 1);
newNight();
requestAnimationFrame(frame);
