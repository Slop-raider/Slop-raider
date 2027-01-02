// The bill, the handwriting and everything drawn: nothing may throw, and nothing may overlap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from '../tools/fakedom.mjs';
import { Game, run, seeded } from '../tools/bot.mjs';

const page = openPage({ keep: true }), ctx = page.el('c').getContext();
const { BILL_W, drawBill, drawSlipBill, rows, slipHeight } = await import('../public/bill.mjs');
const { handWidth, write } = await import('../public/hand.mjs');
const { BILL, CAUGHT, CLAIMS, DESK, NIGHTS, disguiseName } = await import('../public/words.mjs');
const { KINDS } = await import('../public/items.mjs');
const { drawRoom, drawTalk, drawHud } = await import('../public/scene.mjs');
const fresh = () => { const g = new Game({ rnd: seeded(1) }); g.night = 1; g.begin(); return g; };

test('every line that can be billed or said can be written', () => {
  const lines = [...Object.values(BILL), ...CAUGHT, ...Object.values(CLAIMS).map((c) => c.say), ...DESK.map((d) => d.say), 'Bath, now in the bedroom', 'Total: elephants, 1234567890', 'Vase, blue: untouched. Thank you.'];
  for (const l of lines) { const plain = l.replace(/’/g, "'"); assert.ok(handWidth(plain, 17) > 10, l); ctx.ops.length = 0; write(ctx, plain, 0, 0, 17, {}); assert.ok(ctx.ops.length > plain.length, l); for (const ch of plain) if (ch !== ' ') { ctx.ops.length = 0; write(ctx, ch, 0, 0, 17, {}); assert.ok(ctx.ops.some((o) => o[0] === 'stroke' || o[0] === 'fill'), `no stroke for ${ch}`); } }
});

test('a bill is as long as it needs to be, and short enough to show somebody', () => {
  const g = fresh(), empty = drawBill(ctx, g, { draw: false }); for (const k in BILL) g.charge(k, 3); g.charge('moved', 1, 'Bath, now in the bedroom'); for (const c of Object.values(CLAIMS)) g.lies.push(c.say); g.caught = 1; g.charge('elephant1', 1, 'Elephant, 1');
  const full = drawBill(ctx, g, { draw: false }); assert.ok(full > empty && full < BILL_W * 2.7, String(full)); for (const done of [0, 0.3, 1]) assert.equal(drawBill(ctx, g, { done }), full); assert.equal(ctx.depth(), 0); assert.ok(rows(g).some((r) => r.loud));
});

test('on the nightly slip, no line runs into its number', () => {
  for (const W of [330, 560]) { const g = fresh(); for (const k in BILL) g.charge(k, 40); const h = slipHeight(g, 1, W); assert.ok(h > 100); drawSlipBill(ctx, W, g, 1, 1); const size = (h - 144) / rows(g, { night: 1 }).length / 2.9; for (const r of rows(g, { night: 1 })) assert.ok(34 + handWidth(r.text, size) < W - 44 - handWidth(r.n, size), r.text); }
});

test('everything she can wear has a name for the photograph and can be drawn', () => {
  for (const kind in KINDS) { assert.match(disguiseName([kind]), /^Mabel, /); const g = fresh(); g.wear({ kind, color: '#884444' }, g.m.c.x, g.m.c.y - 80); run(g, 0.3); ctx.ops.length = 0; drawRoom(ctx, g, { scale: 1, x: 0, y: 0, w: 1600, h: 900 }); drawTalk(ctx, g, { scale: 1, x: 0, y: 0, w: 1600, h: 900 }); drawHud(ctx, g, 1600, false); assert.ok(ctx.ops.length > 500); assert.equal(ctx.depth(), 0, kind); }
  assert.equal(disguiseName([]), 'Mabel, as herself'); assert.equal(NIGHTS.length, 5);
});
