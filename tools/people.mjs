// Every traveller on one sheet: node tools/people.mjs shots && python3 tools/paint.py shots/people.json
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { PEOPLE } from '../public/people.mjs';
import { traveller, back, CALM, bust } from '../public/faces.mjs';
import { Pen } from '../public/ink.mjs';
const dir = process.argv[2] || 'shots', ctx = recorder(), p = new Pen(ctx), all = Object.entries(PEOPLE), W = 1900;
mkdirSync(dir, { recursive: true });
const moods = [CALM, { gx: -1, gy: 1, brow: 1, mouth: 'o', talk: 0, sweat: 0, lid: 0 }, { ...CALM, gx: 1, brow: 0.4, mouth: 'side', sweat: 1 }, { ...CALM, mouth: 'smile' }, { ...CALM, brow: -1, mouth: 'frown' }, { ...CALM, talk: 1 }];
ctx.fillStyle = '#39507c'; ctx.fillRect(0, 0, W, 1240);
all.forEach(([id, q], i) => { const x = 150 + (i % 6) * 310, y = 170 + Math.floor(i / 6) * 340; p.at(x, y, 0, () => traveller(p, q, moods[i % 6], 0.1), 0.72); p.text(id, x - 60, y + 200, 18, '#ffffff'); });
all.forEach(([id, q], i) => { p.at(70 + i * 115, 1210, 0, () => back(p, q, i * 0.3)); });
all.filter(([, q]) => q.scene.who).forEach(([id, q], i) => p.at(1330 + (i % 5) * 120, 840 + Math.floor(i / 5) * 105, 0, () => bust(p, q.scene.who, CALM, 0.1), 0.3));
writeFileSync(dir + '/people.json', JSON.stringify({ width: W, height: 1240, ops: ctx.ops }));
