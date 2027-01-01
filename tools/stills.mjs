// Draws key moments to Canvas notes so tools/paint.py can turn them into PNGs to look at.
// node tools/stills.mjs shots && python3 tools/paint.py shots/*.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { Night } from '../public/night.mjs';
import { View } from '../public/view.mjs';
import { HOUSE, packRoutine, withGuest } from '../public/visitor.mjs';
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
function shot(name, w, h, acts, ticks, { layout = plain, hint = '', hover = null, fresh = {}, visitor = null, until = null } = {}) {
  if (!only.test(name)) return;
  const n = new Night(layout), v = new View(visitor), el = new El();
  let i = 0;
  const go = () => { for (const e of n.events.splice(0)) v.hear(e, n); v.update(1 / 60, n); v.frame(w, h, n, 1 / 60); };
  go();
  while (ticks && n.tick < ticks && !n.over && !until?.(n)) { while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); } n.started = true; n.step(); go(); }
  if (until && n.tick >= ticks) console.warn(name, 'never happened');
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
// Company: the other cat, in every fur.
const MISO = { name: 'MISO', coat: 0 }, hop = (at, spot, x) => ({ at, kind: 'hop', spot, x });
const routine = packRoutine([hop(60, 'dresser', 1380), { at: 230, kind: 'pull', key: 'dresser', long: 60, dx: -110, dy: 0 }, hop(700, 'nightstand', 1140), hop(1100, 'rug', 780)]);
const company = (coat, more = {}) => ({ layout: withGuest(plain, { vid: 'm', routine }), visitor: { ...MISO, coat }, ...more });
const lie = [[1, 'T', 225, 770]];
shot('30_two_cats_title', 1280, 720, [], 0, company(0));
shot('31_eyeing', 1280, 720, lie, 900, company(1, { until: (n) => n.guest.aim?.t > 30, hint: 'MISO is eyeing the dresser.' }));
shot('32_paw', 1280, 720, lie, 900, company(2, { until: (n) => n.guest.paw.held > 40 }));
const frame = [[1, 'T', 780, 870], [800, 'T', 920, 260], ...drag(1095, 1003, 290, 1062, 290, 40), [1137, 'U'], [1139, 'T', 225, 770]];
shot('33_framed', 1280, 720, frame, 3000, company(0, { until: (n) => n.looks.length > 1 && n.look?.t > 190 }));
shot('34_its_turn', 1280, 720, frame, 3000, company(0, { until: (n) => n.looks.length > 0 && n.look?.t === 130 }));
shot('35_phone', 390, 700, frame, 3000, company(1, { until: (n) => n.looks.length > 0 && n.look?.t === 130 }));
shot('42_phone_out_of_sight', 390, 700, lie, 330, company(0));
shot('36_excuse_me', 1280, 720, [[1, 'T', 225, 770], [1560, 'T', 780, 870]], 3000, company(3, { until: (n) => n.guest.huff > 52 && n.guest.huff < 58 }));
shot('37_two_loaves', 1280, 720, [[1, 'T', 225, 770], [1560, 'T', 780, 870]], 1700, company(4));
for (const [i, t] of [[0, 30], [1, 90], [2, 125]]) shot('38_carried_' + i, 1280, 720, lie, 1e4, company(0, { until: (n) => { if (n.guest.strikes < 2 && n.guest.here) n.guest.strikes = 2; if (n.look?.t === 5) n.look.guestRed = true; if (n.look?.t > 20) n.look.guestRed = true; return n.guest.state === 'carried' && n.guest.t === t; } }));
shot('39_house', 1280, 720, lie, 1e4, { layout: withGuest(plain, HOUSE[1]), until: (n) => n.guest.jump?.t > 14 && n.guest.clock > 200 });
function ending(name, w, h, how, t, acts = [], ticks = 1500, layout = plain, more = {}) {
  if (!only.test(name)) return;
  const n = new Night(layout); let i = 0;
  n.started = true;
  while (n.tick < ticks && !n.over) { while (i < acts.length && acts[i][0] <= n.tick) { const [, k, x, y] = acts[i++]; n.act(k, x, y); } n.step(); }
  const e = more.guest ? new Ending(how, n, [], more) : new Ending(how, n, [{ cat: 'MITTENS' }, { cat: 'PIP' }, { cat: 'SOUP' }]), el = new El();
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
ending('40_film', 1280, 720, 'film', 7, frame, 1500, company(0).layout, { guest: MISO, film: { from: 800, to: 1420, host: 'PIP', title: 'MISO at PIP’s place' } });
ending('41_film_phone', 390, 700, 'film', 7, frame, 1500, company(0).layout, { guest: MISO, film: { from: 800, to: 1420, host: 'PIP', title: 'MISO at PIP’s place' } });
