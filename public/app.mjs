// What Elephant? The page: one canvas, a few buttons, and the clock that drives them.
import { Game } from './game.mjs';
import { PLACES } from './room.mjs';
import { KINDS } from './items.mjs';
import { drawHud, drawPlaces, drawGlove, drawRoom, drawTalk } from './scene.mjs';
import { LOBBY_W, Lobby, Street, drawStreet } from './lobby.mjs';
import { BILL_W, drawBill, drawSlipBill, photo, slipHeight } from './bill.mjs';
import { NIGHTS, RUMORS, disguiseName, rumorFits } from './words.mjs';
import { Sound } from './sound.mjs';
import { Link } from './link.mjs';

const $ = (id) => document.getElementById(id), canvas = $('c'), ctx = canvas.getContext('2d'), sound = new Sound();
const SAVE = 'whatelephant_booking', clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const store = { get(k) { try { return JSON.parse(window.localStorage.getItem(k) || 'null'); } catch { return null; } }, set(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const view = { scale: 1, x: 0, y: 0, w: 1600, h: 900, ty: 0, W: 800, H: 600, dpr: 1, free: 0 };
const ui = { card: null, final: null, learned: new Set(), book: [], stats: null, key: '', sent: new Set(), wrote: 0 };
export const probe = { view, sound, ui, get game() { return g; }, get lobby() { return lobby; } };
let lobby = null, street = null;

const g = new Game({
  sfx: (n, a) => sound.play(n, a),
  event: (k, d) => {
    if (k === 'done') openCard(d); if (k === 'checkout') openFinal(); if (k === 'tuck' || k === 'covered' || k === 'hide' || k === 'wear' || k === 'stroke') ui.learned.add(k === 'tuck' ? d : k);
    if (k === 'start' || k === 'pop') sound.play('trumpet');
  },
});

// ---------- Talking to the hotel ----------
const link = (probe.link = new Link((m) => {
  if (m.t === 'book') { ui.book = Array.isArray(m.photos) ? m.photos : []; ui.stats = m.stats || null; wallNote(); }
  if (m.t === 'run') { ui.key = m.key; keep(); flush(); }
  if (m.t === 'unknown') { ui.key = ''; } // the hotel has lost our booking; it will write a new one
  if (m.t === 'reward' && m.granted) g.tell(m.kind === 'grant-vote' ? 'A vote has been left at reception for you.' : 'You may now put an idea in the ballot.', 5);
  if (m.t === 'taken') g.tell('You are also in the hotel in another tab.', 6);
  if ((m.t === 'auth' || m.t === 'guest') && g.phase !== 'title') flush();
}));
const wallNote = () => { const s = ui.stats; $('wall-open').hidden = !ui.book.length; $('stat').textContent = s?.checkouts ? `${s.checkouts.toLocaleString('en')} ${s.checkouts === 1 ? 'elephant has' : 'elephants have'} left by the front door.` : ''; };
function flush() { // nights we have got through but not yet mentioned
  if (g.phase === 'title') return; if (!ui.key) { link.send({ t: 'start' }); return; } const upto = g.phase === 'bill' ? 5 : g.night;
  for (let n = 0; n < upto; n++) if (!ui.sent.has(n) && link.send({ t: 'night', key: ui.key, night: n, caught: g.caught })) ui.sent.add(n);
  if (g.phase === 'bill' && !ui.sent.has('photo') && link.send({ t: 'photo', key: ui.key, worn: g.worn.slice(0, 24).map((i) => [i.kind, Math.round((i.u || 0) * 100), i.color || '', i.fur ? 1 : 0]), caught: g.caught, lies: g.lies.length, buns: g.bill.find((b) => b.k === 'buns')?.n || 0 })) ui.sent.add('photo');
}
const keep = () => store.set(SAVE, g.phase === 'title' || g.phase === 'bill' ? null : { ...(ui.saved || g.pack()), key: ui.key });

// ---------- Coming and going ----------
function start(saved) {
  sound.unlock(); $('title').hidden = true; lobby = street = null; ui.sent = new Set(); ui.key = ''; if (!saved || !g.unpack(saved)) g.reset(); else { ui.key = typeof saved.key === 'string' ? saved.key : ''; }
  ui.saved = g.pack(); g.begin(); keep(); if (!ui.key) link.send({ t: 'start' }); view.free = 0;
}
function openCard(night) {
  const n = NIGHTS[g.night]; ui.card = { night, t: 0 }; $('next-title').textContent = `${n.day}. ${n.title}`; $('next-note').textContent = n.note; $('next').textContent = n.day === 'Friday' ? 'Pack' : 'Go on';
  const ng = $('next-gossip');
  if (ng) {
    if (g.rumor && RUMORS[g.rumor]) {
      const r = RUMORS[g.rumor], prev = g.rumors?.length > 1 ? RUMORS[g.rumors[g.rumors.length - 2]] : null;
      ng.textContent = prev
        ? `Word downstairs: staff are baffled (${prev.label}? ${r.label}?), currently expecting ${r.a}. Match it (${r.dressTip}) or pivot again.`
        : `Word downstairs: staff are expecting ${r.a}. Match it (${r.dressTip}) for less suspicion—or invent a new excuse.`;
      ng.hidden = false;
    } else ng.hidden = true;
  }
  $('card').hidden = false; g.hand.mode = null;
  ui.saved = g.pack(); keep(); flush(); try { $('next').focus(); } catch {}
}
function openFinal() { ui.final = { t: 0, done: false }; $('final').hidden = false; $('billimg').hidden = true; $('bill').hidden = false; $('copy-note').textContent = ''; g.hand.mode = null; g.m.reach = null; keep(); flush(); }
function toTitle() { ui.final = null; ui.card = null; lobby = street = null; for (const id of ['final', 'card', 'wall']) $(id).hidden = true; g.reset(); ui.saved = null; stage(); $('title').hidden = false; offer(); }
function stage() { // how she stands while you decide
  g.m.place(1010, 794); g.m.dir = g.m.face = 1; g.room.bed.state = 1; g.you.x = g.you.to = 1330; g.you.dir = -1; for (const it of [...g.items]) { if (['lampshade', 'bedspread', 'cushion'].includes(it.kind)) { g.items.splice(g.items.indexOf(it), 1); it.home = false; it.u = 0.74; it.side = 1; it.slip = 0; it.tilt = it.kind === 'cushion' ? 0.1 : 0; if (it.kind === 'lampshade') g.worn.unshift(it); else g.worn.push(it); } else g.goHome(it); }
}
function offer() { const s = store.get(SAVE), ok = s && s.v === 1 && s.night >= 0 && s.night < 5 && (s.night > 0 || s.bill?.length > 1); $('resume').hidden = !ok; if (ok) $('resume').textContent = `Go back up (${NIGHTS[s.night].day})`; $('checkin').className = ok ? 'btn plain big' : 'btn big'; }

const on = (id, f) => { $(id).onclick = f; };
on('checkin', () => start(null)); on('resume', () => start(store.get(SAVE)));
on('sound', () => { const live = sound.toggle(); $('sound').className = live ? '' : 'off'; store.set('whatelephant_quiet', !live); });
on('ready', () => { g.ready(); sound.unlock(); }); on('open', () => g.open()); on('cough', () => g.coughNow()); on('push', () => lobby?.push()); on('prompt', () => g.press());
on('leave', () => { g.letGo(); lobby = new Lobby(g); probe.view.free = 0; });
on('next', () => { $('card').hidden = true; ui.card = null; g.begin(); });
on('again', toTitle); on('wall-open', openWall); on('wall-close', () => { $('wall').hidden = true; });
const breathe = (v) => { if (v) sound.unlock(); g.hold(v); }, bb = $('breath');
bb.addEventListener('pointerdown', (e) => { e.preventDefault?.(); breathe(true); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) bb.addEventListener(k, () => breathe(false));
bb.addEventListener('contextmenu', (e) => e.preventDefault?.());

// ---------- The bill, to keep ----------
const billName = () => disguiseName(g.worn.map((i) => i.kind));
function blob() { return new Promise((ok) => { const c = $('bill'); if (!c.toBlob) return ok(null); c.toBlob(ok, 'image/png'); }); }
async function saveBill() { finishWriting(); const b = await blob(); if (!b) return false; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'what-elephant-bill.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20_000); $('copy-note').textContent = 'The bill is in your downloads.'; return true; }
on('save', () => { saveBill().catch(() => { $('copy-note').textContent = 'That did not save. Press and hold the bill instead.'; }); });
on('share', async () => {
  try { finishWriting(); const b = await blob(), text = `${billName()}. Room 402, five nights, ${g.caught ? `elephants: ${g.caught}` : 'no elephant was seen'}.`, file = b && typeof File !== 'undefined' ? new File([b], 'what-elephant-bill.png', { type: 'image/png' }) : null; if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return; } await saveBill(); } catch (err) { if (err?.name !== 'AbortError') $('copy-note').textContent = 'That did not send. Press and hold the bill to keep it.'; }
});
function finishWriting() { if (ui.final && !ui.final.done) { ui.final.t = 999; paintFinal(0); } }
function paintFinal(dt) {
  const f = ui.final; if (!f || f.done) return; f.t += dt; const c = $('bill'); if (!f.h) { f.h = drawBill(ctx, g, { draw: false }); c.width = BILL_W; c.height = f.h; }
  const n = g.bill.length + Math.min(9, g.lies.length) + 2, done = clamp((f.t - 0.6) / (n * 0.42), 0, 1), q = c.getContext('2d'); if (f.last !== undefined && done < 1 && f.t - f.last < 0.06) return; f.last = f.t; q.clearRect(0, 0, BILL_W, f.h); drawBill(q, g, { done }); if (done < 1) sound.play('pen');
  if (done >= 1) { f.done = true; sound.play('win'); try { const u = c.toDataURL?.('image/png'); if (u) { $('billimg').src = u; $('billimg').hidden = false; c.hidden = true; } } catch {} }
}
function paintCard(dt) { const k = ui.card; if (!k || k.done) return; k.t += dt; const c = $('slip'), W = 560; if (!k.h) { k.h = Math.ceil(slipHeight(g, k.night, W)); c.width = W * 2; c.height = k.h * 2; } const n = Math.max(1, g.bill.filter((b) => b.night === k.night).length), done = clamp((k.t - 0.3) / (n * 0.75), 0, 1); if (k.last !== undefined && done < 1 && k.t - k.last < 0.04) return; k.last = k.t; const q = c.getContext('2d'); q.setTransform(2, 0, 0, 2, 0, 0); q.clearRect(0, 0, W, k.h); drawSlipBill(q, W, g, k.night, done); if (done < 1) sound.play('pen'); else k.done = true; }
function openWall() { // other guests, in what they left in
  const box = $('frames'); box.replaceChildren(); for (const p of ui.book.slice(0, 9)) { try { const c = document.createElement('canvas'); c.width = 560; c.height = 470; const o = new Game({}); o.worn = (p.worn || []).filter((w) => KINDS[w[0]]).map(([kind, u, color, fur]) => ({ kind, u: u / 100, v: 0.9, color: color || undefined, fur: !!fur, slip: 0 })); const s = new Street(o); for (let i = 0; i < 70; i++) o.m.update(1 / 30, { ground: 794 }); o.m.joy = 1; void s; photo(c.getContext('2d'), o, 14, 12, 528, 440, ((p.caught || 0) % 3 - 1) * 0.012); const f = document.createElement('figure'), t = document.createElement('figcaption'); t.textContent = p.caught ? `Seen ${p.caught === 1 ? 'once' : p.caught + ' times'}. Told ${p.lies} lies.` : `Never seen. Told ${p.lies} lies.`; f.append(c, t); box.append(f); } catch (err) { console.warn('A photograph would not hang:', err.message); } } $('wall').hidden = false;
}

// ---------- Your hand ----------
function resize() { const W = window.innerWidth || 800, H = window.innerHeight || 600, dpr = Math.min(2, window.devicePixelRatio || 1); if (W === view.W && H === view.H && dpr === view.dpr && canvas.width) return; Object.assign(view, { W, H, dpr }); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); const s = Math.min(H / 900, Math.max(W / 1600, Math.min((H * 0.8) / 900, W / 690))); view.scale = s; view.w = W / s; const spare = H - 900 * s; view.ty = Math.max(0, W < H ? spare * 0.42 : spare / 2); }
window.addEventListener('resize', () => { view.W = 0; resize(); });
const world = (e) => ({ x: e.clientX / view.scale + view.x, y: (e.clientY - view.ty) / view.scale });
let finger = null;
const actor = () => (lobby && g.phase === 'lobby' ? lobby : g);
canvas.addEventListener('pointerdown', (e) => {
  if (finger !== null || e.button > 0) return; e.preventDefault?.(); sound.unlock(); finger = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch {} const p = world(e); g.hand.show = e.pointerType === 'mouse'; probe.mode = actor().down(p.x, p.y); g.hand.cx = e.clientX; g.hand.cy = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  const p = world(e); if (e.pointerType === 'mouse') g.hand.show = true; if (finger !== null && e.pointerId !== finger) return; if (finger !== null && g.hand.mode === 'pan') { view.x -= (e.clientX - g.hand.cx) / view.scale; view.free = 2.5; } g.hand.cx = e.clientX; g.hand.cy = e.clientY; if (finger === null) { g.hand.x = p.x; g.hand.y = p.y; } else actor().move(p.x, p.y);
});
const lift = (e) => { if (e.pointerId !== finger) return; finger = null; const was = g.hand.mode; if (lobby && g.phase === 'lobby') lobby.up(); else if (was) g.up(); if (e.pointerType !== 'mouse') g.hand.show = false; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', (e) => { if (finger === null && e.pointerType === 'mouse') g.hand.show = false; }); canvas.addEventListener('contextmenu', (e) => e.preventDefault?.());
window.addEventListener('keydown', (e) => {
  if (e.repeat || !$('title').hidden || ui.card || ui.final) return; const k = e.key; if (g.q && '123'.includes(k) && k.length === 1) { choose(+k - 1); } else if (k === 'c' || k === 'C') g.coughNow(); else if (k === ' ') { if (e.target?.tagName === 'BUTTON') return; e.preventDefault?.(); if (g.test?.stage === 'prompt') g.press(); else if (lobby?.stuck) lobby.push(); else g.hold(true); }
});
window.addEventListener('keyup', (e) => { if (e.key === ' ') g.hold(false); });
const choose = (i) => actor().choose(i);

// ---------- What the buttons say ----------
const shown = {}, set = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).hidden = !v; } }, word = (id, t) => { if (shown[id + 't'] !== t) { shown[id + 't'] = t; $(id).textContent = t; } };
function hint() {
  const s = g.slips.find((q) => !q.done && (q.out > 0.3 || q.kind === 'rumble')), new_ = (k) => !ui.learned.has(k);
  if (g.phase === 'prep') {
    if (g.place === 'wardrobe' && g.room.wardrobe.open > 0.05) return 'She bulges. Press and hold a door until it clicks.'; if (g.place === 'window' && g.room.window.close < 0.9) return 'Tap the curtains to draw them.'; if (g.place === 'bath' && g.room.bath.foam < 0.75) return g.room.bath.run ? 'Let the bubbles cover her. Then turn the taps off.' : 'Tap the taps and bury her in bubbles.'; if (g.place === 'bed' && !g.worn.some((i) => KINDS[i.kind].slot === 'drape')) return 'Pull the bedspread or the rug over her.';
    if (g.night === 0) return g.squeeze > 0.3 ? 'She’s wedged. Keep pulling, or push from behind.' : g.place ? 'If you can’t see her, neither can he.' : g.worn.length ? 'Very convincing. Would she pass with a lampshade on her head?' : g.prepT < 11 ? 'Lead Mabel by the trunk to somewhere she can hide.' : 'Or dress her up: drag the lampshade or bedspread onto her.';
    if (g.rumor && RUMORS[g.rumor] && g.prepT < 9) { const r = RUMORS[g.rumor]; return rumorFits(g, g.rumor) ? `She matches the hotel gossip (${r.label})! Tonight’s visitor will be less suspicious.` : `Word downstairs: ${r.label}. Match it (${r.dressTip}), or try a brand-new lie.`; }
    if (g.night === 1) return g.prepT < 7 ? 'Tonight you can move her during the visit, while the maid’s back is turned.' : ''; if (g.night === 2) return g.prepT < 7 ? 'The more buns she eats, the calmer she is, and the more she rumbles.' : ''; if (g.night === 3) return g.prepT < 7 ? 'Stand her somewhere roomy. She’s about to be very useful.' : ''; return '';
  }
  if (g.phase === 'dress') {
    if (g.rumor && RUMORS[g.rumor]) { const r = RUMORS[g.rumor]; return rumorFits(g, g.rumor) ? `The lobby expects ${r.a}—and she fits the part! Check out when ready.` : `The lobby expects ${r.a}. Dress her to match (${r.dressTip}), or bluff at the desk.`; }
    return g.worn.length ? 'Drag things onto her. Drag them off again. Check out when she looks respectable.' : 'Everything that survived the week is on the floor. Dress her for the lobby.';
  }
  if (g.phase === 'visit' && !g.q && !g.test) { if (s && (new_(s.kind) || g.night === 0)) return { ear: 'An ear’s out. Press and hold it to tuck it in.', tail: 'Her tail’s wagging. Press and hold it still.', trunk: 'She’s after the food. Press and hold her trunk.', rumble: 'Her tummy’s going to rumble. Cough over it!', item: 'Something’s slipping off. Press and hold it straight.', gap: 'You can see grey. Press and hold the gap shut.', sneeze: 'She’s going to sneeze. Hold her trunk!' }[s.kind]; if (g.night === 0 && g.seen.grey > 0.7) return 'He can see her. Stand in the way: drag yourself across.'; if (g.night === 0 && g.calm < 45) return 'She’s fidgety. Stroke her, or hold your breath and she’ll hold hers.'; if (g.next && g.place === g.next) return 'She’s about to clean in there. Move Mabel!'; }
  if (g.test?.kind === 'still' && g.test.stage === 'still') return 'Keep Mabel perfectly still.'; if (g.phase === 'lobby' && lobby) { if (lobby.stuck) return lobby.out ? '' : 'Push!'; if (g.m.c.x < 760) return 'Press ahead of Mabel to lead her on. Stop when anyone looks.'; if (s && s.kind !== 'rumble') return 'Something’s come loose. Press and hold it.'; }
  return '';
}
function buttons() {
  const p = g.phase, play = p !== 'title' && !ui.card && !ui.final, still = g.test?.stage === 'prompt', q = play && !!g.q, moving = p === 'visit' || p === 'lobby';
  set('ready', play && p === 'prep' && g.prepT > 2.5); set('open', play && p === 'knock'); set('leave', play && p === 'dress'); set('push', play && p === 'lobby' && !!lobby?.stuck && !lobby.out); set('cough', play && moving && !q && !lobby?.stuck); set('breath', play && moving && !q && !lobby?.stuck); set('bar', play && !q && ['prep', 'knock', 'dress', 'visit', 'lobby'].includes(p));
  set('prompt', play && !!still); if (still) word('prompt', g.test.word); const cls = g.holding ? 'btn plain on' : 'btn plain'; if (shown.bc !== cls) { shown.bc = cls; bb.className = cls; } word('ready', g.night === 0 ? 'Ready. Let him in' : 'Ready. Open up');
  if (shown.q !== g.q) { shown.q = g.q; const c = $('choices'); c.replaceChildren(); if (g.q) g.q.options.forEach((o, i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = `“${o.text}”`; b.onclick = () => choose(i); c.append(b); }); } set('choices', q);
  const h = play && !q && !still ? hint() : ''; set('hint', !!h); if (h) word('hint', h); set('toast', !!g.toast); if (g.toast) word('toast', g.toast.text);
}

// ---------- The camera ----------
function look(dt) {
  const wide = g.phase === 'lobby' ? LOBBY_W : 1600, h = g.hand, span = view.w; if (span >= wide) { view.x = (wide - span) / 2; return; }
  const m = g.m.c.x; let to = m; if (g.phase === 'title') to = view.W < view.H ? 1090 : 800; else if (g.phase === 'lobby') to = m + span * 0.17; else if (g.phase === 'visit' && g.v) { const a = g.v.look.x; to = Math.abs(a - m) < span * 0.7 ? (a + m) / 2 : m + Math.sign(a - m) * span * 0.2; if (g.test) to = (g.v.x + m) / 2; } else if (g.phase === 'caught') to = g.stage > 0 ? ((g.boss || g.v).x + m) / 2 : m; else if (g.phase === 'after') to = (g.you.x + m) / 2; else if (g.phase === 'knock') to = 1300;
  if (view.free > 0 && h.mode !== 'pan') view.free -= dt; const carry = h.mode && !['pan', 'fix', 'press', 'panel', 'tap'].includes(h.mode) && g.phase !== 'lobby'; if (carry) { const edge = span * 0.16, l = h.x - view.x, r = view.x + span - h.x, push = l < edge ? -(1 - l / edge) : r < edge ? 1 - r / edge : 0; if (push) { const was = view.x; view.x = clamp(view.x + push * 900 * dt, 0, wide - span); h.x += view.x - was; if (h.mode === 'you') g.you.to = clamp(h.x + h.ox, 60, 1540); } view.free = 1.2; } else if (view.free <= 0) view.x = lerp(view.x, to - span / 2, 1 - Math.exp(-3.2 * dt)); view.x = clamp(view.x, 0, wide - span);
}
function frameEdge(W, H) { const s = view.scale, a = view.ty, b = view.ty + 900 * s; ctx.fillStyle = '#2b1526'; if (a > 0) ctx.fillRect(0, 0, W, a); if (b < H) ctx.fillRect(0, b, W, H - b); ctx.fillStyle = '#c9954a'; if (a > 3) ctx.fillRect(0, a - 4, W, 4); if (b < H - 3) ctx.fillRect(0, b, W, 4); }
function draw() {
  const { W, H, dpr, scale: s } = view; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#2b1526'; ctx.fillRect(0, 0, W, H);
  if (street || g.phase === 'bill') { const k = Math.max(W / 1200, H / 900) * (W < H ? 1 : 1), ox = W < H ? W / 2 - 700 * k : (W - 1200 * k) / 2; ctx.save(); ctx.translate(ox, H - 900 * k); ctx.scale(k, k); drawStreet(ctx, g, g.t); ctx.restore(); if (street?.flash) { ctx.fillStyle = `rgba(255,255,255,${clamp(street.flash, 0, 1)})`; ctx.fillRect(0, 0, W, H); } return; }
  ctx.save(); ctx.translate(-view.x * s, view.ty); ctx.scale(s, s); if (lobby) lobby.draw(ctx, view); else { drawRoom(ctx, g, view); drawPlaces(ctx, g, view, PLACES); drawTalk(ctx, g, view); drawGlove(ctx, g, view); } ctx.restore(); frameEdge(W, H); if (g.phase !== 'title' && !lobby) drawHud(ctx, g, W, W < 560 || H < 480); if (lobby && g.phase === 'lobby') lobbyHud(W);
}
function lobbyHud(W) {
  const w = Math.min(300, W * 0.5), x = (W - w) / 2, k = g.sus / 100; ctx.fillStyle = 'rgba(58,28,48,.9)'; ctx.fillRect(x - 10, 12, w + 20, 42); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 2; ctx.strokeRect(x - 10, 12, w + 20, 42); ctx.fillStyle = '#fff3dc'; ctx.font = '600 14px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(k < 0.25 ? 'Nobody has noticed' : k < 0.6 ? 'People are looking' : 'People are whispering', W / 2, 30); ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x, 38, w, 7); ctx.fillStyle = k < 0.5 ? '#f5e3b0' : k < 0.8 ? '#f5a94a' : '#f0503f'; ctx.fillRect(x, 38, w * k, 7);
  if (g.rumor && RUMORS[g.rumor]) {
    const r = RUMORS[g.rumor], fits = rumorFits(g, g.rumor), txt = `Lobby expects: ${r.label}${fits ? ' · fits' : ''}`;
    ctx.font = '600 13px Georgia, serif'; const tw = Math.min(W - 24, ctx.measureText(txt).width + 28);
    ctx.fillStyle = fits ? 'rgba(42,74,64,.92)' : 'rgba(58,28,48,.88)'; ctx.fillRect(W / 2 - tw / 2, 60, tw, 24);
    ctx.strokeStyle = fits ? '#8fe08a' : '#e3b767'; ctx.lineWidth = 1.5; ctx.strokeRect(W / 2 - tw / 2, 60, tw, 24);
    ctx.fillStyle = fits ? '#d7f7d4' : '#ffe9b8'; ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, 76); ctx.textAlign = 'left';
  }
}

let last = 0, wasPhase = '';
function tick(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  try {
    resize(); if (g.phase !== wasPhase) { if (g.phase === 'prep' || g.phase === 'intro') g.prepT = 0; if (g.phase === 'lobby') view.x = 0; if (g.phase === 'street') { street = new Street(g); } wasPhase = g.phase; } g.prepT = (g.prepT || 0) + dt;
    if (!ui.card && !ui.final) { if (g.phase === 'lobby' && lobby) lobby.update(dt); else if (g.phase === 'street') street?.update(dt); else if (g.phase !== 'bill') { if (g.phase === 'title') titleTick(dt); else g.update(dt); } }
    if (g.phase === 'prep') { const u = 1 - g.clock / g.info.prep; sound.climb(u); sound.music('prep', 0.9 + u * 0.5); } else sound.music({ visit: 'visit', dress: 'prep', lobby: 'prep', street: 'street', bill: 'street' }[g.phase] || null, g.phase === 'visit' ? 0.85 + g.sus / 240 : g.phase === 'lobby' ? 1.05 : 0.95);
    look(dt); draw(); paintCard(dt); paintFinal(dt); buttons();
  } catch (err) { if (!probe.error) { probe.error = err; console.error(err); } }
  requestAnimationFrame(tick);
}
function titleTick(dt) { g.t += dt; g.furniture(dt); const m = g.m; m.want = 0; m.lookAt = { x: 1330, y: 600 }; m.update(dt, { ground: 794 }); g.you.walk = 0; g.you.sweat = 0.4; }

if (store.get('whatelephant_quiet') === true) { sound.muted = true; $('sound').className = 'off'; }
canvas.style.cursor = 'none'; if (document.addEventListener) document.addEventListener('visibilitychange', () => { if (document.hidden) { g.hold(false); finger = null; if (g.hand.mode) g.up(); } });
resize(); stage(); offer(); requestAnimationFrame(tick);
