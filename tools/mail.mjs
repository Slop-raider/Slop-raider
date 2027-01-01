// Every postcard anybody could send: node tools/mail.mjs shots && python3 tools/paint.py shots/mail_*.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { PEOPLE } from '../public/people.mjs';
import { postcard } from '../public/cards.mjs';
import { Pen } from '../public/ink.mjs';
const dir = process.argv[2] || 'shots'; mkdirSync(dir, { recursive: true });
const all = Object.values(PEOPLE);
for (const how of ['good', 'polite']) {
  const ctx = recorder(), p = new Pen(ctx), W = 1840, H = 1640; ctx.fillStyle = '#6a4a60'; ctx.fillRect(0, 0, W, H);
  all.forEach((person, i) => p.at(235 + (i % 4) * 456, 205 + Math.floor(i / 4) * 410, 0, () => postcard(p, { tall: false }, { person, how, text: how === 'good' ? person.good : person.sad }, 1.3), 0.64));
  writeFileSync(`${dir}/mail_${how}.json`, JSON.stringify({ width: W, height: H, ops: ctx.ops }));
}
