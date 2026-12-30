// node tools/play.mjs OUT   then   python3 tools/paint.py OUT/*.json
// Plays the real client (practice mode, nobody online) and photographs its canvas.
import { mkdirSync, writeFileSync } from 'node:fs';
import { openPage } from './fakedom.mjs';

const out = process.argv[2] || '/tmp/play', small = process.argv.includes('phone');
mkdirSync(out, { recursive: true });
const page = openPage({ url: 'http://127.0.0.1:1/', keep: true, ...(small ? { width: 390, height: 760 } : {}) }), W = page.window.innerWidth, H = page.window.innerHeight;
const { probe } = await import('../public/app.mjs');
const snap = (name) => writeFileSync(`${out}/${name}.json`, JSON.stringify(page.snapshot()));
const go = (words) => { const b = page.button(words); if (!b) throw Error('no button ' + words); b.click(); };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

await page.until(() => probe.link.practice && probe.world.hiders.size, 9000);
await page.pump(40, 4);
snap('1-intro');
if (process.argv.includes('replay')) {
  const now = Date.now(), pic = probe.world.pictures[0], h = { id: 'x', x: 2700, y: 1980, pose: 'hang', flip: false, seed: 4, bot: false, born: now - 3 * 864e5, as: 'a baguette', searchers: 7, passes: 3, nears: 1, paint: [{ k: 'fill', c: '#b07a48' }, { k: 'stripes', c: '#7d5230', s: 0, p: [0, 0] }] };
  const story = { why: 'found', by: 'ANN', ended: now, theme: pic.theme, pseed: pic.seed, hider: h, news: [{ k: 'pass', n: 'BOB', at: now - 9000, p: [-300, 40, 0, 20, 260, -30], s: 4 }, { k: 'near', n: 'MO', at: now - 5000, dx: -90, dy: 10, d: 48 }, { k: 'found', n: 'ANN', at: now, dx: 4, dy: 20 }] };
  probe.link.onmessage({ t: 'you', taps: { left: 5, wait: 0 }, mine: [], letter: story });
  go('See what you missed');
  const t0 = performance.now();
  for (const [name, ms] of [['r1-pass', 3500], ['r2-near', 6000], ['r3-found', 8900]]) { while (performance.now() - t0 < ms) await page.pump(1, 12); snap(name); console.log(name, page.el('caption').textContent); }
  await page.until(() => probe.mode !== 'replay', 9000);
  console.log(page.el('sheet').textContent);
  process.exit(0);
}
go('Hide me in it');
await page.pump(60, 15);
// A sheep in the meadow makes a good neighbour.
Object.assign(probe.cam, { x: 2700, y: 2850 }); probe.draft.x = 2700; probe.draft.y = 2830;
page.drag([[W / 2, H / 2 - 20], [W / 2 + 20, H / 2 - 10], [W / 2 + 34, H / 2 - 4]]);
page.el('poses').children[1].click();
await page.pump(20, 4);
snap('2-place');
go('Paint me');
await page.pump(60, 14);
const at = (x, y) => [(probe.draft.x + x - probe.cam.x) * probe.cam.z + W / 2, (probe.draft.y + y - probe.cam.y) * probe.cam.z + H / 2];
const color = (c) => { page.color = hex(c); page.tap(W / 2, 90); };
color('#efe8d8'); page.el('kit').children[1].click();
page.el('kit').children[4].click();
for (const [x, y] of [[-14, -14], [18, -10], [-10, 20], [22, 22]]) page.tap(...at(x, y));
color('#8fb35c'); page.el('kit').children[0].click(); page.drag([at(-30, 38), at(0, 40), at(36, 37)]);
color('#43373b'); page.drag([at(-36, -20), at(-30, 4), at(-34, 14)]);
page.finger('down', W * 0.2, H * 0.4);
await page.pump(6, 10);
snap('3-paint');
page.finger('up', W * 0.2, H * 0.4);
go('Freeze');
await page.pump(12, 40);
snap('4-freeze');
await page.until(() => probe.mode === 'frozen' && page.button('Now find the others'), 5000);
go('Now find the others');
Object.assign(probe.cam, { z: Math.min(1, W / 900) });
await page.pump(30, 10);
snap('5-seek');
const bot = [...probe.world.hiders.values()].find((h) => h.bot);
page.tap(W * 0.3, H * 0.35);
await page.pump(20, 30);
snap('6-miss');
Object.assign(probe.cam, { x: bot.x, y: bot.y + 40 });
await page.pump(20, 8);
page.tap(...[(bot.x - probe.cam.x) * probe.cam.z + W / 2, (bot.y - probe.cam.y) * probe.cam.z + H / 2]);
await page.pump(14, 50);
snap('7-laugh');
await page.pump(24, 50);
snap('8-shake');
await page.pump(16, 40);
snap('9-run');
console.log('mode', probe.mode, '| taps', probe.me.taps, '| hiding as', probe.me.mine[0]?.as);
process.exit(0);
