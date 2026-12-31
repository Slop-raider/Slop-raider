// node tools/shots.mjs OUT [film ...]   then   python3 tools/paint.py OUT/*.json
// Draws contact sheets: a frame every so often from each film, and the props and people.
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { Pen } from '../public/pen.mjs';

const out = process.argv[2], want = process.argv.slice(3);
mkdirSync(out, { recursive: true });
function sheet(name, cols, rows, w, h, scale, draw) {
  const c = recorder();
  c.fillStyle = '#6b4a52'; c.fillRect(0, 0, 9999, 9999);
  for (let i = 0; i < cols * rows; i++) {
    c.save();
    c.setTransform(scale, 0, 0, scale, (i % cols) * (w * scale + 4), Math.floor(i / cols) * (h * scale + 4));
    c.beginPath(); c.rect(0, 0, w, h); c.clip();
    draw(c, i);
    c.restore();
  }
  writeFileSync(`${out}/${name}.json`, JSON.stringify({ width: cols * (w * scale + 4), height: rows * (h * scale + 4), ops: c.ops }));
}
if (!want.length || want.includes('desk')) {
  const { drawProp, Motion } = await import('../public/props.mjs'), { drawArtist, CAT } = await import('../public/artist.mjs');
  const m = new Motion(), rest = new Motion();
  for (let p = 0; p < 6; p++) { m.feed({ t: 0, p, k: 0, x: 40, y: 20 }); }
  for (let n = 0; n < 5; n++) { m.step(0.03); for (const p of [2, 4]) m.feed({ t: 0, p, k: 1, x: n % 2 ? 10 : 50, y: 30 }); }
  sheet('props', 6, 2, 220, 200, 1, (c, i) => { const p = new Pen(c); p.at(110, 110, 0, 1, 1, () => drawProp(p, i % 6, (i > 5 ? m : rest).p[i % 6], 1.234)); });
  sheet('people', 4, 3, 560, 420, 0.55, (c, i) => { const p = new Pen(c, i === 11 ? ['#1b120c', '#f3dfb4'] : null); p.at(280, 220, 0, 1, 1, () => drawArtist(p, i === 3 || i === 11 ? CAT : i * 37 + 5, i % 2 ? m : rest, 1.2, { bow: i === 6 || i === 7 ? 1 : 0 })); });
}
const { FILMS } = await import('../public/films.mjs'), { drawFilm } = await import('../public/reel.mjs');
for (const f of FILMS) if (!want.length || want.includes(f.key)) sheet('film-' + f.key, 6, 5, 640, 480, 0.42, (c, i) => drawFilm(new Pen(c, f.tint), f, i + 0.55));
