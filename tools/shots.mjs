// Plays one Saturday without a browser and records every screen for tools/paint.py.
// node tools/shots.mjs <folder> [width height] [day offset]
import { writeFileSync } from 'node:fs';
import { openPage } from './fakedom.mjs';
const [dir, w = 1280, h = 800, day = 0] = process.argv.slice(2);
let now = 5000;
performance.now = () => now;
Date.now = () => Date.UTC(2027, 0, 1 + +day, 12);
Math.random = () => .44;
globalThis.TESTING = true;
let wire;
globalThis.WebSocket = class { constructor() { wire = this; this.readyState = 1; } send() {} };
const page = openPage({ width: +w, height: +h, keep: true });
const { edition } = await import('../public/gazette.mjs');
await import('../public/app.mjs');
const ed = edition(1 + +day), tag = w + 'x' + h + '-';
async function shot(name, ms = 0) { now += ms; page.listeners.resize[0](); await page.pump(); if (name) writeFileSync(`${dir}/${tag}${name}.json`, JSON.stringify(page.snapshot())); }
const click = async (label, ms = 0) => { const b = page.button(label); if (!b) throw Error('no button ' + label); b.click(); await shot('', ms); };
const wide = ed.listings[0], other = ed.listings[4];
await shot('1-paper');
await click(wide.title); await shot('2-listing');
await click('Pull back'); await shot('3-pull-a', 300); await shot('3-pull-b', 1900); await shot('3-pull-c', 3000);
await click('Back to'); await shot('4-inspected', 50);
await click('Offer $'); await shot('5-post', 700); await shot('5-reply', 2200);
await click(page.button('Move in') ? 'Move in' : 'Back to');
if (page.button('The paper')) {
  await shot('6-refused', 50);
  await click('The paper'); await click(other.title); await shot('7-other', 50);
  for (let i = 0; i < 99 && page.button('thousand more'); i++) page.button('thousand more').click();
  await shot(''); await click('Offer $', 4000); await shot('8-sold');
  await click('Move in');
}
await shot('9-keys', 1700); await shot('9-spring', 3800); await shot('9-autumn', 10000); await shot('9-winter', 4800); await shot('', 2500); await shot('');
await shot('a-result', 100);
const i = page.button('Skip') ? 0 : ed.listings.indexOf(other), mine = JSON.parse(page.store.get('deceptively_spacious_v1')).logs[1 + +day].findLast((m) => m[0] === 'offer');
const rows = [['Margo', 30], ['Pim', -6], ['Wren', 4], ['Bartholomew the 3rd', 0], ['Kit', 11], ['Odd', 4]].map(([name, d], q) => ({ id: 'r' + q, i: mine[1], price: Math.min(120, mine[2] + d), name }));
rows.push({ id: 'z', i: (mine[1] + 1) % 6, price: 71, name: 'Jo' });
wire.onmessage({ data: JSON.stringify({ t: 'street', n: 1 + +day, rows }) });
await shot('b-street', 100);
await click('See what the'); await shot('c-peek', 100);
