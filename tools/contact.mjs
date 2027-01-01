// Every kind of thing on one sheet: node tools/contact.mjs shots && python3 tools/paint.py shots/things.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { KINDS } from '../public/kinds.mjs';
import { Pen } from '../public/ink.mjs';
const dir = process.argv[2] || 'shots', ctx = recorder(), p = new Pen(ctx), all = Object.values(KINDS);
const W = 1900, H = Math.ceil(all.length / 10) * 185;
mkdirSync(dir, { recursive: true });
ctx.fillStyle = '#c9a277'; ctx.fillRect(0, 0, W, H);
all.forEach((k, i) => {
  const x = 95 + (i % 10) * 190, y = 82 + Math.floor(i / 10) * 185;
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath();
  k.hull.forEach(([a, b], j) => (j ? ctx.lineTo(x + a, y + b) : ctx.moveTo(x + a, y + b))); ctx.closePath(); ctx.stroke();
  p.at(x, y, 0, () => k.draw(p, k.hue, { t: 1 })); p.text(k.id, x, y + 86, 15);
});
writeFileSync(dir + '/things.json', JSON.stringify({ width: W, height: H, ops: ctx.ops }));
