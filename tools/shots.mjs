// node tools/shots.mjs OUT [theme ...]   then   python3 tools/paint.py OUT/*.json
// Draws each painting whole, plus two close-ups.
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { PH, PW, THEMES, makeScene } from '../public/scenes.mjs';
import { drawRegion } from '../public/easel.mjs';

const out = process.argv[2] || '/tmp/shots', want = process.argv.slice(3);
mkdirSync(out, { recursive: true });
function shot(name, w, h, draw) {
  const ctx = recorder();
  draw(ctx);
  if (ctx.depth()) throw Error('unbalanced save in ' + name);
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ width: w, height: h, ops: ctx.ops }));
  return ctx.ops.length;
}
const crops = { market: [[1500, 1000], [2300, 2250]], harbor: [[200, 1000], [2500, 2300]], kitchen: [[300, 1200], [2600, 2100]], train: [[300, 300], [2200, 1300]], jungle: [[1500, 900], [2500, 2100]] };
for (const t of THEMES) {
  if (want.length && !want.includes(t.key)) continue;
  const scene = makeScene(t.key, 1), log = [t.key, scene.things.length + ' things', scene.names.size + ' names'];
  log.push(shot(t.key + '-whole', PW / 4, PH / 4, (c) => { c.setTransform(0.25, 0, 0, 0.25, 0, 0); drawRegion(c, scene, 0, 0, PW, PH); }));
  crops[t.key].forEach(([x, y], i) => log.push(shot(t.key + '-' + (i + 1), 1300, 850, (c) => { c.setTransform(1, 0, 0, 1, -x, -y); drawRegion(c, scene, x, y, x + 1300, y + 850); })));
  console.log(log.join(' | '));
}
