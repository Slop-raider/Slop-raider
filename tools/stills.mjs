// Stages moments of What Elephant? and writes them down for tools/paint.py to turn into pictures.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';
import { DT, Game, lead, run, seeded, tend } from './bot.mjs';

const dir = process.argv[2] || 'shots', size = process.argv[3] || 'wide';
const [W, H] = { wide: [1280, 720], phone: [400, 780], short: [780, 360] }[size];
await mkdir(dir, { recursive: true });
const page = openPage({ width: W, height: H, keep: true }), el = page.el('c');
el.width = W; el.height = H;
const ctx = el.getContext();
const { drawRoom, drawPlaces, drawTalk, drawGlove, drawHud } = await import('../public/scene.mjs');
const { PLACES } = await import('../public/room.mjs');
const { BILL_W, drawBill } = await import('../public/bill.mjs');

const save = (name) => writeFile(join(dir, `${size}-${name}.json`), JSON.stringify(page.snapshot()));
async function room(name, g, at = g.m.c.x) {
  const s = Math.min(H / 900, Math.max(W / 1600, Math.min((H * 0.8) / 900, W / 690))), w = W / s, view = { scale: s, x: w >= 1600 ? (1600 - w) / 2 : Math.max(0, Math.min(1600 - w, at - w / 2)), y: 0, w, h: 900 };
  ctx.ops.length = 0; ctx.fillStyle = '#2b1526'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(-view.x * s, (H - 900 * s) / 2); ctx.scale(s, s);
  drawRoom(ctx, g, view); drawPlaces(ctx, g, view, PLACES); drawTalk(ctx, g, view); drawGlove(ctx, g, view); ctx.restore(); drawHud(ctx, g, W, W < 560 || H < 480); await save(name);
}
function night(n, seed) { const g = new Game({ rnd: seeded(seed) }); g.night = n; if (n) g.room.bed.state = 2; g.begin(); while (g.phase === 'intro') g.update(DT); run(g, 1); return g; }
function wear(g, kinds) { for (const k of kinds) { const i = g.items.findIndex((q) => q.kind === k); g.wear(i < 0 ? { kind: k } : g.items.splice(i, 1)[0], k === 'lampshade' ? g.m.head.x : g.m.c.x + (k === 'cushion' ? -50 : 40), k === 'lampshade' ? g.m.head.y : g.m.c.y - 90); } run(g, 1); }
function until(g, f, skill = 1) { const rnd = seeded(1); for (let n = 0; n < 7000; n++) { if (f()) return; tend(g, skill, rnd); g.update(DT); } console.warn('never saw', String(f)); }

let g = night(0, 1); wear(g, ['bedspread', 'cushion', 'cushion2', 'lampshade']); await room('1-dressed', g);
g.ready(); until(g, () => g.q); run(g, 0.3); await room('2-question', g); until(g, () => g.phase === 'after' && g.patted > 0.65); await room('3-pat', g);
g = night(0, 5); g.down(g.room.bath.x - 168, 552); g.up(); lead(g, 205, 20); g.ready(); until(g, () => g.test?.stage === 'prompt'); await room('4-bath', g, 330);
g = night(3, 4); g.ready(); until(g, () => g.worn.length > 24); await room('5-coats', g);
g = night(0, 4); g.ready(); until(g, () => g.phase === 'caught' && g.stage === 2); run(g, 0.5); await room('6-elephant', g);
g.night = 4; wear(g, ['hat', 'glasses', 'bedspread', 'napkin']); g.lies.push("It's a sofa."); g.m.place(560, 794); g.you.x = 905; run(g, 1); el.width = BILL_W; el.height = drawBill(ctx, g, { draw: false }); ctx.ops.length = 0; drawBill(ctx, g); await save('7-bill');
console.log('Written to', dir);
process.exit(0);
