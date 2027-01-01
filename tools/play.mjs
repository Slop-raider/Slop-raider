// node tools/play.mjs OUT [phone|short] [seconds]   then   python3 tools/paint.py OUT/*.json
// Plays the real client with nobody on the line, a bot's finger on the leash, and
// photographs its canvas along the way. The HTML cards come out as text.
import { mkdirSync, writeFileSync } from 'node:fs';
import { drive } from './drive.mjs';
import { openPage } from './fakedom.mjs';

const out = process.argv[2], size = { phone: [390, 760], short: [780, 380] }[process.argv[3]] || [1100, 720], stops = (process.argv[4] || '4,9,18,30').split(',').map(Number);
mkdirSync(out, { recursive: true });
const page = openPage({ url: 'http://127.0.0.1:1/', keep: true, width: size[0], height: size[1], storage: { gerald_look: '11' } }), { probe } = await import('../public/app.mjs');
const snap = async (name) => { await page.pump(1); writeFileSync(`${out}/${name}.json`, JSON.stringify(page.snapshot())); }, sheet = (name) => console.log(name + ':', page.el('sheet').textContent);
await page.pump(20); await snap('1-home'); sheet('home');
page.button('Take the leash').click();
await page.until(() => page.button('Keep the'), 9000, 'the present'); await snap('2-meet'); sheet('meet');
page.button('Keep the').click();
await drive(page, probe, async (t) => { if (stops.length && t > stops[0]) await snap('3-walk-' + String(stops.shift()).padStart(2, '0')); });
sheet('photo');
writeFileSync(`${out}/4-photo.json`, JSON.stringify({ width: probe.photo.width, height: probe.photo.height, ops: probe.photo.getContext().ops.slice(probe.photo.getContext().ops.findLastIndex((o) => o[0] === 'fillRect' && o[1] === 0 && o[2] === 0 && o[3] === probe.photo.width) - 2) }));
page.button('Choose his present').click(); sheet('present');
page.button('stick').click(); await page.pump(120); await snap('5-off');
await page.until(() => probe.scene === 'after', 9000); sheet('last');
console.log('noises:', page.audio.starts);
process.exit(0);
