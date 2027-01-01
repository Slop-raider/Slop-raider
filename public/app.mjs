import { game, act, hint, entry, wishes } from './sim.mjs';
import { renderer, size, target } from './scene.mjs';
import { Link } from './link.mjs';
import { Sound } from './sound.mjs';

const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d'), sound = new Sound();
const keys = new Set(), pending = [];
let town = { day: 1, legacy: {}, pages: [] }, state, view, draw, active, tape;
let finale, drag, hover = '', modal = '', saved, rewards, connected = false;
let solar, speed, last, elapsed = 0, remainder = 0, syncAt = 0;
const link = new Link(receive);
function receive(m) {
  switch (m.t) {
    case 'town':
      town = m;
      if (!active && !state.done) {
        state = game(town.day, town.legacy);
        resize();
      }
      if (modal === 'book') book();
      break;
    case 'lost': case 'taken':
      connected = false;
      for (const t of pending) t.sent = 0;
      if (tape) tape.sent = 0;
      if (modal === 'result') result();
      break;
    case 'guest': case 'auth':
      connected = true;
      send();
      break;
    case 'saved':
      if (m.key === tape?.key) {
        saved = true;
        if (modal === 'result') result();
      }
      for (const t of pending) if (t.key === m.key) pending.splice(pending.indexOf(t), 1);
      break;
    case 'reward':
      if (m.granted) {
        rewards.push(m.kind === 'grant-vote' ? '+1 vote' : '+1 proposal');
        if (modal === 'result') result();
      }
  }
}
function send() {
  if (!connected) return;
  for (const t of [...pending, tape]) {
    if (!t) continue;
    while (t.sent < t.ops.length) {
      const ops = t.ops.slice(t.sent, t.sent + 200);
      if (!link.send({ t: 'play', key: t.key, day: t.day, offset: t.sent, ops })) return;
      t.sent += ops.length;
    }
  }
  syncAt = elapsed + .75;
}
function resize() {
  view = size(window.innerWidth, window.innerHeight);
  canvas.width = view.w;
  canvas.height = view.h;
  draw = renderer(ctx, view, state.legacy);
}
function release() {
  keys.clear();
  drag = null;
  canvas.style.cursor = 'default';
}
function close() {
  modal = '';
  $('overlay').hidden = true;
  release();
}
function reset() {
  close();
  if (tape && !saved && state.done === 'midnight') pending.push(tape);
  state = game(town.day, town.legacy);
  solar = state.m;
  speed = remainder = 0;
  finale = null;
  active = saved = false;
  rewards = [];
  tape = { key: Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(36)).join('-'), day: state.day, sent: 0, ops: [] };
  link.send({ t: 'town' });
  resize();
}
function panel(mode, title, story, detail, primary, go, secondary, alt) {
  release();
  const opening = modal !== mode;
  modal = mode;
  $('heading').textContent = title;
  $('story').textContent = story;
  $('detail').textContent = detail;
  $('main').textContent = primary;
  $('main').onclick = go;
  $('other').hidden = !alt;
  $('other').textContent = secondary || '';
  $('other').onclick = alt;
  $('overlay').hidden = false;
  if (opening) {
    $('sheet').scrollTop = 0;
    $('main').focus({ preventScroll: true });
  }
}
function help() {
  panel('help', 'Ticktown', wishes[state.quest][0] + '\n' + hint(state),
    'Turn the red hand to hurry or rewind the town. One turn is an hour. Drag the sun sideways to jump hours. Hold still to freeze time. Let go to run.\n\nRing the bell to distract everyone. Too much meddling costs trust. At zero hearts the repairman climbs up. Set the clock to noon to send him to lunch.\n\nFinish a wish by midnight for a vote. Also make the barber cut for four seconds straight and chime on the hour for a proposal.\n\nLeft / Right turn, Down holds, Space chimes. B opens the book, M toggles sound.',
    'Back to town', close, 'Chronicle', book);
}
function book() {
  if (modal !== 'book') link.send({ t: 'town', archive: true });
  const story = town.pages.map(p => 'Day ' + p.day + '  ·  ' + p.name + '\n' + p.text).join('\n\n');
  panel('book', 'Town chronicle', story || 'An empty book. The first page is yours.',
    connected ? 'Every midnight adds a page to our shared town.' : 'Waiting for the town archive.',
    state.done ? 'Back' : 'Back to town', state.done ? result : close,
    state.done ? 'Next morning' : 'How to play', state.done ? reset : help);
}
function result() {
  const failed = state.done === 'repaired';
  const details = failed ? 'The ladder reached the top. Next time, noon buys you a lunch break.' :
    [saved ? 'Written in the town chronicle.' : connected ? 'Writing the chronicle...' : 'Offline. Waiting to save.', ...rewards].join('  ');
  panel('result', failed ? 'Out of a job!' : state.won ? 'Midnight! Wish granted' : 'Midnight in Ticktown',
    entry(state) + '\n\n' + state.bells + ' chimes  ·  ' + Math.ceil(state.trust / 20) + ' hearts left',
    details, failed ? 'Try again' : 'Next morning', reset, 'Chronicle', book);
}
function play(op) {
  if (modal || state.done || !op) return;
  if (!active) {
    active = true;
    tape.day = state.day;
  }
  const before = state.m, won = state.won, bell = state.bell;
  act(state, op);
  const a = tape.ops, i = a.length - 1;
  if (i >= tape.sent && Number.isInteger(op) && Number.isInteger(a[i]) &&
      a[i] * op > 0 && Math.abs(a[i] + op) <= 3600) a[i] += op;
  else a.push(op);
  sound.tick(before, state.m);
  if (!bell && state.bell) sound.chime();
  if (state.won && !won) sound.success();
  if (state.done || elapsed >= syncAt || op === 'bell' || state.won !== won) send();
  if (state.done) {
    if (state.done === 'midnight') {
      town = { ...town, day: state.day + 1 };
      release();
      if (op === 'skip') {
        finale = { start: before, elapsed: 0 };
        return;
      }
      sound.chime();
    }
    result();
  }
}
function point(e) {
  const x = e.clientX * view.w / window.innerWidth, y = e.clientY * view.h / window.innerHeight;
  return { action: target(view, x, y, state, solar), x, angle: Math.atan2(x-view.x, view.y-y), r: Math.hypot(x-view.x,y-view.y) };
}
canvas.addEventListener('pointerdown', e => {
  if (modal || finale || e.button !== 0) return;
  e.preventDefault();
  sound.wake();
  const p = point(e);
  switch (p.action) {
    case 'sun': case 'drag':
      if (drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, sun: p.action === 'sun', x: p.x, angle: p.r < 8 ? null : p.angle, rem: 0 };
      canvas.style.cursor = 'grabbing';
      play(-1);
      break;
    case 'sound': sound.toggle(); break;
    case 'help': help(); break;
    case 'book': book(); break;
    case 'bell': play('bell'); break;
    case 'skip': play('skip'); break;
  }
});
canvas.addEventListener('pointermove', e => {
  const p = point(e);
  if (!drag) {
    hover = p.action;
    canvas.style.cursor = !hover ? 'default' : hover === 'drag' || hover === 'sun' ? 'grab' : 'pointer';
    return;
  }
  if (e.pointerId !== drag.id) return;
  if (drag.sun) {
    drag.rem += (p.x-drag.x)*840*8/(.72*view.w);
    drag.x = p.x;
    const n = Math.round(drag.rem);
    drag.rem -= n;
    for (let i=0; i<Math.abs(n) && !state.done; i+=480) play([Math.sign(n)*Math.min(480,Math.abs(n)-i)]);
    return;
  }
  if (p.r < 8) { drag.angle = null; return; }
  const d = drag.angle === null ? 0 : p.angle - drag.angle;
  drag.angle = p.angle;
  drag.rem += Math.atan2(Math.sin(d), Math.cos(d)) * 240 / Math.PI;
  const n = Math.round(drag.rem);
  drag.rem -= n;
  if (n) play([n]);
});
for (const kind of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(kind, e => {
  if (drag?.id === e.pointerId) {
    drag = null;
    canvas.style.cursor = 'grab';
  }
});
window.addEventListener('resize', resize);
window.addEventListener('blur', release);
window.addEventListener('keydown', e => {
  if (finale) return;
  if (modal) {
    if (e.key === 'Escape') state.done ? result() : close();
    return;
  }
  const key = e.key.toLowerCase();
  if (!['arrowleft','arrowright','arrowdown',' ','h','b','m','enter','?'].includes(key)) return;
  e.preventDefault();
  if (e.repeat) return;
  sound.wake();
  if (key === 'm') sound.toggle();
  else if (key === 'h' || key === '?') help();
  else if (key === 'b') book();
  else if (key === ' ') play('bell');
  else if (key === 'enter' && state.won) play('skip');
  else if (key.startsWith('arrow')) { keys.add(key); play(-1); }
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

function frame(now) {
  const dt = Math.min(.1, Math.max(0, (now - (last ?? now)) / 1000));
  last = now;
  if (document.hidden) return;
  if (finale) {
    // Compress the remaining daylight into a last sweep before the journal opens.
    elapsed += dt;
    finale.elapsed += dt;
    const k = Math.min(1,finale.elapsed / 1.15);
    const m = finale.start + (1440-finale.start) * k*k*(3-2*k);
    sound.tick(solar,m);
    solar = m;
    speed = 0;
    draw({...state, m, ttl:0},elapsed,m,true,!sound.on,'');
    if (k === 1) {
      finale = null;
      sound.chime();
      result();
    }
    return;
  }
  if (!modal) {
    elapsed += dt;
    if (active) {
      remainder += dt*60;
      const n = Math.floor(remainder);
      remainder -= n;
      if (n) {
        const direction = Number(keys.has('arrowright')) - Number(keys.has('arrowleft'));
        if (direction) play([direction * n * 9]);
        play(drag || keys.size ? -n : n);
      }
    }
  }
  // Light lags behind the hand, then swings past its resting position.
  speed += ((state.m - solar) * 55 - speed * 5) * dt;
  solar += speed * dt;
  draw(state, elapsed, solar, active, !sound.on, hover);
  const text = wishes[state.quest][0] + ' ' + hint(state);
  if ($('status').textContent !== text) $('status').textContent = text;
}
function animate(now) {
  try { frame(now); } catch (error) { console.error('Clock stopped for a tick', error); }
  requestAnimationFrame(animate);
}
reset();
requestAnimationFrame(animate);
export const probe = { get state() { return state; }, get view() { return view; }, link };
