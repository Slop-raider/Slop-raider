// Draws key moments to Canvas notes so tools/paint.py can turn them into PNGs to look at.
// node tools/stills.mjs shots && python3 tools/paint.py shots/*.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { Night } from '../public/night.mjs';
import { View } from '../public/view.mjs';
import { Ending } from '../public/endings.mjs';
import { freshMemory, layoutOf } from '../public/room.mjs';

const dir = process.argv[2] || 'shots', only = new RegExp(process.argv[3] || ''); // for example ^0 for the first few
mkdirSync(dir, { recursive: true });
class El { constructor() { this.width = this.height = 1; this.ctx = recorder(); } getContext() { return this.ctx; } }
function save(name, el) {
  const seen = new Map(), layers = [];
  const pack = (e) => { if (seen.has(e)) return seen.get(e); const i = layers.push(null) - 1; seen.set(e, i); layers[i] = { width: e.width, height: e.height, ops: e.ctx.ops.map((o) => (o[0] === 'drawImage' ? ['drawImage', pack(o[1]), ...o.slice(2)] : o)) }; return i; };
  pack(el);
  writeFileSync(`${dir}/${name}.json`, JSON.stringify({ ...layers[0], layers }));
}
const plain = layoutOf(freshMemory());
function shot(name, w, h, acts, ticks, { layout = plain, hint = '', hover = null, fresh = {} } = {}) {
  if (!only.test(name)) return;
  const n = new Night(layout), v = new View(), el = new El();
  let i = 0;
  const go = () => { for (const e of n.events.splice(0)) v.hear(e, n); v.update(1 / 60, n); v.frame(w, h, n, 1 / 60); };
  go();
  while (ticks && n.tick < ticks && !n.over) { while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); } n.started = true; n.step(); go(); }
  v.hint = hint; v.hintK = 1; v.hover = hover; v.fresh = fresh;
  el.width = w; el.height = h;
  v.draw(el.ctx, w, h, 1, n, () => new El());
  save(name, el);
}
const drag = (t, x, y, X, Y, n = 30) => { const o = [[t, 'D', x, y]]; for (let i = 1; i <= n; i++) o.push([t + i, 'M', x + (X - x) * i / n | 0, y + (Y - y) * i / n | 0]); return o; };
shot('01_title', 1280, 720, [], 0, { hint: 'Tap the glass. Go on.' });
shot('02_phone', 390, 700, [], 0, { hint: 'Tap the glass. Go on.' });
shot('03_reach', 1280, 720, drag(1, 1003, 290, 1016, 285, 20), 34, { hover: [1100, 500] });
shot('04_twitch', 1280, 720, [...drag(1, 1003, 290, 1060, 290, 60), [61, 'U'], [62, 'T', 780, 870]], 128, { hint: 'Quick! Somewhere innocent!' });
const pushed = [...drag(1, 1003, 290, 1060, 290, 60), [61, 'U'], [62, 'T', 780, 870]];
shot('05_look_cat', 1280, 720, pushed, 255, { hint: 'Don’t move.' });
shot('06_look_dog', 1280, 720, pushed, 345);
shot('07_phone_look', 390, 700, pushed, 250, { hint: 'Don’t move.' });
shot('08_caught', 1280, 720, [...drag(1, 1003, 290, 1080, 290, 8), [200, 'U']], 150);
shot('13_torch', 1280, 720, [[1, 'T', 600, 210], [60, 'T', 670, 308], [110, 'T', 780, 870]], 430);
shot('14_old_room_lit', 1280, 720, [[1, 'T', 1340, 420], ...drag(50, 1428, 440, 1540, 440, 40), [95, 'U'], [96, 'T', 780, 870]], 290, { layout: 'edge=glass.1;dresser=vase.2;corner=trophy.0;high=cake.0;sill=gnome.0;lamp=lava.0;clock=rooster.1;tape=shelf;spray=sill', fresh: { high: true } });
const old = 'edge=glass.1;dresser=vase.2;corner=trophy.0;high=cake.0;sill=gnome.0;lamp=lava.0;clock=rooster.1;tape=shelf;spray=sill';
shot('09_remembered', 1280, 720, [[1, 'T', 1380, 420]], 60, { layout: old, fresh: { high: true } });
shot('10_pillow', 1280, 720, [[1, 'T', 700, 700], ...drag(70, 660, 640, 560, 640, 50), [125, 'U'], [150, 'T', 225, 770]], 620);
shot('11_wind', 1280, 720, [[1, 'T', 200, 400], [60, 'T', 232, 440], [110, 'T', 232, 440], [230, 'T', 75, 860]], 710);
shot('12_others', 1280, 720, [[1, 'T', 1000, 700]], 60, { layout: 'edge=snowglobe.0;dresser=ship.0;corner=piggy.1;high=teapot.2;sill=cactus.0;lamp=lamp.0;clock=clock.2;tape=;spray=nightstand' });
shot('15_yarn_biscuit', 1280, 720, [[1, 'T', 78, 470], [70, 'T', 920, 260], [140, 'T', 1003, 290], [160, 'T', 1010, 840], [220, 'T', 1480, 840], [300, 'T', 1556, 790], [320, 'T', 780, 870]], 380);
shot('16_yarn_caught', 1280, 720, [[1, 'T', 78, 470], [70, 'T', 920, 260], [140, 'T', 1003, 290], [155, 'T', 72, 846]], 310);
shot('17_yarn_curtain', 1280, 720, [[1, 'T', 140, 440], ...drag(60, 78, 470, 144, 480, 20), [82, 'U'], [100, 'T', 330, 470], [130, 'T', 225, 770]], 200);
function ending(name, w, h, how, t, acts = [], ticks = 1500) {
  if (!only.test(name)) return;
  const n = new Night(plain); let i = 0;
  n.started = true;
  while (n.tick < ticks && !n.over) { while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); } n.step(); }
  const e = new Ending(how, n, [{ cat: 'MITTENS' }, { cat: 'PIP' }, { cat: 'SOUP' }]), el = new El();
  while (e.t < t) { e.update(1 / 30); if (how === 'hallway' && Math.abs(e.t - t + 0.5) < 0.02) e.sing(0.5); }
  el.width = w; el.height = h; e.draw(el.ctx, w, h, 1); save(name, el);
}
ending('20_kitchen_walk', 1280, 720, 'breakfast', 1.6);
ending('21_kitchen_can', 1280, 720, 'breakfast', 4.5);
ending('22_kitchen_eat_phone', 390, 700, 'breakfast', 7.5);
ending('23_hallway', 1280, 720, 'hallway', 3);
ending('24_alarm', 1280, 720, 'alarm', 2);
const busy = [[1, 'T', 820, 210], ...drag(60, 670, 308, 740, 300, 30), [92, 'U'], [110, 'T', 780, 870], [700, 'T', 1340, 400], ...drag(760, 1294, 410, 1220, 420, 50), [812, 'U'], [820, 'T', 225, 770]];
ending('25_ceiling', 1280, 720, 'breakfast', 8.6 + 9.4, busy);
ending('26_ceiling_phone', 390, 700, 'breakfast', 8.6 + 6, busy);
