// node tools/play.mjs OUT [phone|short]   then   python3 tools/paint.py OUT/*.json
// Plays the real client with nobody upstairs and photographs its canvas along the way.
import { mkdirSync, writeFileSync } from 'node:fs';
import { openPage } from './fakedom.mjs';

const out = process.argv[2], size = { phone: [390, 760], short: [780, 380] }[process.argv[3]] || [1100, 720];
mkdirSync(out, { recursive: true });
const page = openPage({ url: 'http://127.0.0.1:1/', keep: true, width: size[0], height: size[1] }), { probe } = await import('../public/app.mjs');
const snap = (name) => writeFileSync(`${out}/${name}.json`, JSON.stringify(page.snapshot()));
const sheet = (name) => { const el = page.el('sheet'); console.log(name + ':', el.textContent); const find = (e) => (e.tagName === 'canvas' ? e : e.children?.map?.(find).find(Boolean)); const c = find(el); if (c) writeFileSync(`${out}/${name}.json`, JSON.stringify({ width: c.width, height: c.height, ops: c.getContext().ops })); };
const at = (s) => { probe.hurry(s - probe.running.t); return page.pump(3, 16); };
const mid = (i) => { const k = probe.place.cells[i]; return [k.x + k.w / 2, k.y + k.h / 2]; };

await page.pump(20, 16); snap('1-door'); sheet('door-card');
page.button('Sit down').click(); await page.pump(3, 16); await at(2); snap('2-title'); await at(6); snap('3-credits'); await at(9.8); snap('4-bow');
page.el('skip').click(); await at(2.4); snap('5-leader'); await at(5.99); await page.until(() => probe.running?.name === 'take');
await at(4.9); const [cx, cy] = mid(2); page.finger('down', cx, cy, 1); for (let i = 0; i < 10; i++) { page.finger('move', cx + (i % 2 ? 40 : -40), cy, 1); await page.pump(1, 45); }
page.finger('down', ...mid(3), 2); await page.pump(10, 40); snap('6-take'); page.finger('up', cx, cy, 1); page.finger('up', ...mid(3), 2); await page.pump(4, 40);
await at(29.99); await page.until(() => probe.running?.name === 'lights'); await page.pump(26, 25); snap('7-lights'); await at(1.89); await page.until(() => probe.running?.name === 'screening'); await page.pump(30, 25); await at(5.35); snap('8-playback');
await at(29.99); await page.until(() => probe.running?.name === 'bow'); await at(1.5); snap('9-bow'); await at(3.39); await page.until(() => page.button('Go to the cinema')); sheet('after-card');
page.button('Go to the cinema').click(); for (let i = 0; i < 3; i++) { await page.until(() => probe.running?.name === 'name'); await at(1.5); if (!i) snap('10-name'); await at(2.59); await page.until(() => probe.running?.name === 'screening'); await at(24.6); if (!i) snap('11-stranger'); await at(29.99); await page.until(() => probe.running?.name !== 'screening'); }
sheet('pick-card'); page.button('INTERN').click(); await page.pump(30, 20); await at(4); snap('12-ovation'); console.log('noises:', page.audio.starts, 'left on:', page.audio.voices.size);
process.exit(0);
