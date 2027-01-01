// Draws contact sheets of the properties for tools/paint.py.
// node tools/sheet.mjs <folder> [names...]
import { writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { homes } from '../public/gazette.mjs';
import { scenes, show, flatter, inside } from '../public/scenes.mjs';
const [dir, ...only] = process.argv.slice(2), names = only.length ? only : Object.keys(scenes);
for (const k of names) {
  const g = recorder(), w = 1200, h = 900, sc = scenes[k];
  const S = { look: k.length * 3 + k.charCodeAt(0), t: 2.3 };
  show(g, k, S, sc.crop, 0, 0, 396, 264); flatter(g, 0, 0, 396, 264);
  show(g, k, S, [480, 320, 960], 404, 0, 396, 264);
  show(g, k, { ...S, cut: .5, live: true, s: 0, p: .1 }, inside(sc.live, 396, 264), 808, 0, 392, 264);
  for (let s = 0; s < 4; s++) { const x = (s % 2) * 604, y = 272 + (s > 1 ? 316 : 0); show(g, k, { ...S, cut: 1, live: true, s, p: .6, t: 2.3 + s, good: homes[k].year[s][1] > 0 }, inside(sc.live, 480, 308), x, y, 480, 308); }
  if (g.depth()) throw Error(k + ' left the canvas unbalanced');
  writeFileSync(`${dir}/${k}.json`, JSON.stringify({ width: w, height: h, ops: g.ops }));
}
