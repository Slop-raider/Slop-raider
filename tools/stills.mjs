// Plays the real page with pretend fingers and saves what it looks like at key moments.
// node tools/stills.mjs shots [wide|phone|short] && python3 tools/paint.py shots/*.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { openPage } from './fakedom.mjs';
const dir = process.argv[2] || 'shots', size = process.argv[3] || 'wide', who = process.argv[4];
const [width, height] = { wide: [1280, 720], phone: [390, 700], short: [844, 390] }[size];
mkdirSync(dir, { recursive: true });
globalThis.WebSocket = class { constructor() { this.readyState = 0; } close() {} };
const page = openPage({ width, height, keep: true });
const { probe } = await import('../public/app.mjs'), { S } = probe;
const shot = (name) => writeFileSync(`${dir}/${size}_${name}.json`, JSON.stringify(page.snapshot()));
const px = (x, y) => [x * probe.L.scale + probe.L.ox, y * probe.L.scale + probe.L.oy];
const tap = async (x, y) => { page.tap(...px(x, y)); await page.pump(2); };
const check = () => { if (probe.error) throw probe.error; };
async function carry(kind, to, hold = 12, release = true) {
  const b = [...S.bench.bodies.values()].find((o) => o.thing.kind === kind); if (!b) throw Error('no ' + kind);
  const from = [b.x, b.y]; page.finger('down', ...px(...from)); if (!S.bench.held) throw Error('missed ' + kind);
  for (let i = 1; i <= 24; i++) { page.finger('move', ...px(from[0] + (to[0] - from[0]) * i / 24, from[1] + (to[1] - from[1]) * i / 24)); await page.pump(1); }
  await page.pump(hold); check(); if (release) { page.finger('up', ...px(...to)); await page.pump(30); }
  return () => { page.finger('up', ...px(...to)); };
}
await page.pump(10); shot('00_title');
S.heap = { total: 420, top: 'boots trophy mug cardigan anvil umbrella clock book radio teapot grudge anchor binder typewriter wig coat hive pan bone gnome cheese telephone lantern stool mirror tin socks saw rabbit accordion'.split(' ') };
if (who) { const shift = await import('../public/people.mjs'); shift.FIRST.splice(0, 4, ...who.split(',')); }
page.el('go').click(); await page.pump(170); check(); shot('01_arrive');
const zip = async () => { const { L } = probe; page.finger('down', ...px(L.cl + 20, L.rim + 38)); for (let i = 0; i < 30; i++) { page.finger('move', ...px(L.cl + 20 + i * 16, L.rim + 40)); await page.pump(1); } page.finger('up', ...px(L.cr, L.rim + 40)); await page.pump(50); check(); };
await zip(); shot('02_open');
const { L } = probe, tray = [(L.tl + L.tr) / 2, L.rim];
if (!who) {
  await carry('cardigan', [L.cx, L.rim - 90], 20, false).then(async (up) => { shot('03_lift'); up(); await page.pump(40); });
  const tin = [...S.bench.bodies.values()].find((o) => o.thing.kind === 'tin'); await carry('clock', tray); await carry('trophy', tray); shot('04_tray');
  page.tap(...px(tin.x, tin.y)); await page.pump(40); await carry('spoon', L.ear, 70, false).then(async (up) => { shot('05_ear'); up(); await page.pump(60); });
  await carry('spoon', tray, 4); await page.pump(6); shot('06_gasp'); await page.pump(110); shot('07_sigh'); await carry('spoon', [L.cx, L.rim]);
  const socks = [...S.bench.bodies.values()].find((o) => o.thing.kind === 'socks'); for (let i = 0; i < 4 && S.bench.things.some((o) => o.within === socks.thing.id); i++) { page.tap(...px(socks.x, socks.y)); await page.pump(40); } shot('08_caught');
  await carry('grudge', tray); await carry('boots', tray); await page.pump(60); shot('09_ready');
}
S.lean = 1; S.warned = true; const k = S.bench.weight; await tap(...L.stamp); console.log('stamped at', k); await page.pump(40); shot('10_stamp'); await page.pump(200); shot('11_gate'); await page.pump(60); shot('12_gate2');
for (let i = 1; i < 5; i++) { await page.until(() => S.i === i, 20000, 'traveller ' + i); await page.pump(170); await zip(); await page.pump(30); shot(`2${i}_${S.trip.id}`); if (i === 4) { await tap(...L.stamp); await page.pump(30); shot('30_over'); await tap(...L.dial); await page.pump(40); shot('31_lean'); } else S.lean = 1; await tap(...L.stamp); await page.pump(150); if (S.mode === 'work' && !S.stamp) throw Error('not stamped'); }
await page.until(() => S.mode === 'dawn', 30000, 'dawn');
for (let i = 0; i < 5; i++) { await page.pump(50); shot('4' + i + '_card'); if (i < 4) page.el('next').click(); }
page.el('next').click(); await page.pump(90); shot('50_wall'); check();
console.log('verdicts', S.verdicts.map((v) => v.how).join(' '));
process.exit(0);
