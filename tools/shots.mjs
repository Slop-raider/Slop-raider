// Draws the main screens: node tools/shots.mjs, then python3 tools/paint.py .check/*.json
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from './fakedom.mjs';
import { CAMP, judge, titleOf, dayOf } from '../public/stage.mjs';
import { PROPS } from '../public/props.mjs';

const dir = process.argv[2] || '.check', only = process.argv[3];
await mkdir(dir, { recursive: true });
globalThis.WebSocket = class {};
globalThis.TESTING = true;
const page = openPage({ width: 1280, height: 760, keep: true });
const { probe } = await import('../public/app.mjs');
let time = 1000;
const state = () => probe.state;
function frames(n = 1, dt = 1000 / 30) { while (n--) { page.el('c').getContext().ops.length = 0; for (const f of page.frames.splice(0)) f(time += dt); } }
async function snap(name) { frames(1, 1); if (!only || name.includes(only)) await writeFile(join(dir, name + '.json'), JSON.stringify(page.snapshot())); }
function size(width, height) { Object.assign(window, { innerWidth: width, innerHeight: height }); for (const f of page.listeners.resize) f(); frames(); }
function tap(id) { const b = state().hits.find((v) => v.id === id); if (!b) throw Error('Missing button ' + id + ' in ' + state().view); page.tap(b.x + b.w / 2, b.y + b.h / 2); frames(); }
function move(i, x, z, id = 1, steps = 6) {
  const h = state().hands[i], [a, b] = probe.place(h, i), l = state().l, X = l.sheet.cx + x * l.sheet.w / 2, Y = l.top + z * (l.floor - l.top);
  page.finger('down', a, b, id);
  for (let k = 1; k <= steps; k++) { page.finger('move', a + (X - a) * k / steps, b + (Y - b) * k / steps, id); frames(3); }
  page.finger('up', X, Y, id);
}
const people = ['Margo', 'Pim', 'Old Tuesday', 'Fern', 'Bo', 'Wren', 'Ada'];
const watchers = people.map((name, i) => ({ name, spans: [60 + i * 4, 90 + i * 9, 250 + i * 3, 290 + i * 8, 390, 400 + i * 5] }));
const row = (i, more = {}) => ({ id: 'r' + i, name: people[i % 7], date: dayOf(), props: [PROPS[i], PROPS[(i + 3) % 10], PROPS[(i + 5) % 10]], marks: judge(CAMP[i % 3]), eyes: 9 - i, love: 5 - i / 2, watched: i === 2, ...more });
const night = { t: 'night', date: dayOf(), title: titleOf(dayOf()), count: 9, opener: row(9, { eyes: 23, love: 20 }), shows: [0, 1, 2, 3, 4, 5].map((i) => row(i)), mine: [row(6, { mine: true, fresh: 3 })] };

for (const [name, w, h] of [['wide', 1280, 760], ['phone', 390, 844], ['small', 360, 600], ['low', 844, 390], ['pad', 820, 1100]]) {
  size(w, h); frames(4); await snap(name + '-camp');
  tap('watch'); frames(45); await snap(name + '-card');
  frames(60); page.finger('down', w / 2, h * .8); probe.seek(.578); frames(9); await snap(name + '-watch');
  page.finger('up', w / 2, h * .8);
  probe.seek(.63); frames(6); await snap(name + '-creature');
  tap('back');
  probe.watch({ ...CAMP[0], id: 'x', name: 'you', title: night.title, mine: true, watchers });
  frames(100); probe.seek(.6); frames(12); await snap(name + '-eyes');
  probe.seek(1); frames(30); await snap(name + '-after');
  tap('tell'); probe.deal(['fork', 'colander', 'boot']); frames(12); await snap(name + '-pit');
  move(0, -.3, .5); frames(10); move(1, .35, .72); frames(20); await snap(name + '-held');
  tap('begin'); frames(36); await snap(name + '-ready'); frames(52);
  frames(20); await snap(name + '-show');
  const t = probe.twigPile(); page.tap(t.x, t.y); move(0, 0, .98, 1, 2); frames(2); await snap(name + '-scare');
  for (let i = 0; i < 6; i++) { page.tap(t.x, t.y); frames(8); } await snap(name + '-blaze');
  while (state().view !== 'bow') frames(1);
  frames(20); await snap(name + '-bow');
  probe.link.onmessage(night); tap('back'); await snap(name + '-camp2');
  probe.link.onmessage({ ...night, mine: [] }); frames(); tap('list'); await snap(name + '-list'); tap('back');
}
// Every prop, held and thrown.
size(1280, 760);
for (let i = 0; i < 10; i += 3) {
  tap('tell'); probe.deal([0, 1, 2].map((k) => PROPS[(i + k) % 10]));
  move(0, -.55, .45); move(1, 0, .45); move(2, .55, .45); frames(20); await snap('props' + i); tap('back');
}
