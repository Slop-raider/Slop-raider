// The page itself, clicked through from the title to the bill. SIZE picks the window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from '../tools/fakedom.mjs';
import { drag, lead, seeded, tend } from '../tools/bot.mjs';

globalThis.WebSocket = class { constructor() { (WebSocket.all ||= []).push(this); this.readyState = 1; this.sent = []; } send(t) { this.sent.push(JSON.parse(t)); } close() {} };
const tell = (m) => WebSocket.all.at(-1).onmessage({ data: JSON.stringify(m) }), sent = (t) => WebSocket.all.at(-1).sent.filter((m) => m.t === t);
const page = openPage({ width: 400, height: 780, storage: { whatelephant_booking: '{broken' } });
const { probe } = await import('../public/app.mjs');
const g = probe.game, el = page.el, ok = () => { if (probe.error) throw probe.error; };
g.rnd = seeded(12);

test('title, first night by touch, the slip, and the booking kept', async () => {
  WebSocket.all.at(-1).onopen(); assert.equal(sent('hello').length, 1); await page.pump(5); ok(); assert.equal(el('title').hidden, false); assert.equal(el('resume').hidden, true);
  tell({ t: 'book', stats: { checkouts: 1 }, photos: [{ worn: [['hat', 20, '', 0], ['lampshade', 1, '', 0]], caught: 1, lies: 3 }] }); assert.match(el('stat').textContent, /1 elephant has/); el('wall-open').click(); assert.equal(el('frames').children.length, 1); el('wall-close').click();
  el('checkin').click(); assert.equal(el('title').hidden, true); tell({ t: 'run', key: 'k1' }); for (let i = 0; i < 600 && g.phase !== 'prep'; i++) await page.pump(1); assert.equal(g.phase, 'prep'); await page.pump(170); ok();
  assert.equal(el('ready').hidden, false); assert.ok(el('hint').textContent.length > 10);
  const v = probe.view, at = (x, y) => [(x - v.x) * v.scale, y * v.scale + v.ty]; page.finger('down', ...at(g.m.tip.x, g.m.tip.y)); assert.equal(g.hand.mode, 'trunk'); for (let i = 0; i < 30; i++) { page.finger('move', ...at(g.m.tip.x + 60, 600)); await page.pump(1); } page.finger('up', 0, 0); assert.equal(g.hand.mode, null);
  const i = g.items.find((q) => q.kind === 'lampshade'); drag(g, [i.x, i.y], [g.m.head.x, g.m.head.y], 0.4); el('ready').click(); await page.pump(3); assert.equal(g.phase, 'knock'); assert.equal(el('open').hidden, false); el('open').click(); let asked = false;
  for (let n = 0; n < 9000 && g.phase !== 'card'; n++) { if (g.q) { await page.pump(1); if (g.q) { assert.equal(el('choices').children.length, g.q.options.length); if (!asked) { asked = true; el('choices').children[0].onclick(); } } } tend(g, 1, g.rnd); await page.pump(1); }
  ok(); assert.ok(asked); assert.equal(g.phase, 'card'); assert.equal(el('card').hidden, false); assert.match(el('next-title').textContent, /Tuesday/); await page.pump(400); ok(); assert.ok(probe.ui.card.done); assert.deepEqual(sent('night').map((m) => m.night), [0]);
  const saved = JSON.parse(page.store.get('whatelephant_booking')); assert.equal(saved.night, 1); assert.equal(saved.key, 'k1');
});

test('Friday: dress, lobby, street, bill, and back to the title', async () => {
  el('next').click(); g.night = 4; g.begin(); await page.pump(3); assert.equal(g.phase, 'dress'); assert.equal(el('leave').hidden, false);
  for (const k of ['hat', 'glasses', 'bedspread']) { let i = g.items.find((q) => q.kind === k); if (i) g.items.splice(g.items.indexOf(i), 1); else i = { kind: k }; g.wear(i, g.m.c.x, g.m.c.y - 80); }
  el('leave').click(); await page.pump(3); ok(); const L = probe.lobby; assert.equal(g.phase, 'lobby'); let stuck = false;
  for (let n = 0; n < 9000 && g.phase === 'lobby'; n++) { if (g.q) { await page.pump(1); el('choices').children[Math.max(0, g.q.options.findIndex((o) => ['aunt', 'duchess', 'sofa'].includes(o.id)))].onclick(); } if (L.stuck && !L.out) { stuck = true; if (n % 10 === 0) { await page.pump(1); if (!el('push').hidden) el('push').click(); } } const seen = L.people.some((p) => !p.free && p.state !== 'away' && Math.abs(p.x - g.m.c.x) < 330); if (seen && g.hand.mode === 'walk') L.up(); if (!seen && !g.hand.mode && !L.stuck) L.down(g.m.c.x + 500, 500); if (g.hand.mode === 'walk') L.move(g.m.c.x + 500, 500); await page.pump(1); }
  ok(); assert.ok(stuck, 'she sticks in the revolving door'); for (let n = 0; n < 1800 && !probe.ui.final; n++) await page.pump(1); assert.ok(probe.ui.final); assert.equal(el('final').hidden, false); await page.pump(2400); ok(); assert.ok(probe.ui.final.done); assert.ok(g.bill.some((b) => b.k === 'lobby'));
  assert.equal(sent('photo').length, 1); assert.deepEqual(sent('photo')[0].worn.map((w) => w[0]).sort(), g.worn.map((i) => i.kind).sort()); assert.equal(page.store.get('whatelephant_booking'), 'null'); el('again').click(); await page.pump(5); ok(); assert.equal(el('title').hidden, false);
});

test('a booking can be taken up again, sound can be turned off, windows can change shape', async () => {
  page.store.set('whatelephant_booking', JSON.stringify({ ...g.pack(), night: 3, key: 'k2', bill: [['bed1', 'Bed', 1, 0]] })); el('sound').click(); assert.equal(el('sound').className, 'off'); el('checkin').click(); await page.pump(2);
  for (const [w, h] of [[1900, 900], [780, 360], [320, 560]]) { page.window.innerWidth = w; page.window.innerHeight = h; for (const f of page.listeners.resize) f(); await page.pump(4); ok(); assert.ok(probe.view.scale > 0); }
  lead(g, g.m.c.x + 60, 2); await page.pump(4); ok();
});
