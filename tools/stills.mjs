// node tools/stills.mjs OUT [poses|street|items]   then   python3 tools/paint.py OUT/*.json
// Photographs Gerald's poses, a bot's walk, or everything he can carry.
import { mkdirSync, writeFileSync } from 'node:fs';
import { recorder } from './recorder.mjs';
import { BOTS } from './bots.mjs';
import { World } from '../public/sim.mjs';
import { Bits, drawWorld, viewFor, drawIcon } from '../public/scene.mjs';
import { drawDog } from '../public/dog.mjs';
import { DRAWN, drawItem } from '../public/things.mjs';
import { drawPerson } from '../public/folk.mjs';
import { HABITS } from '../public/habits.mjs';

const [, , out, what = 'poses'] = process.argv;
mkdirSync(out, { recursive: true });
const save = (name, W, H, g) => writeFileSync(`${out}/${name}.json`, JSON.stringify({ width: W, height: H, ops: g.ops }));
const cell = (g, S, x, y, fn) => { g.save(); g.translate(x, y); g.scale(S, S); fn(); g.restore(); };
if (what === 'poses') {
  const g = recorder(), W = 1500, H = 1150, poses = [null, 'sit', 'jump', 'roll', 'howl', 'dig', 'sniff', 'leg', 'sleep', 'bow', 'cower', 'greet', 'scratch', 'stare'];
  g.fillStyle = '#aaa3cd'; g.fillRect(0, 0, W, H);
  const base = { vx: 0, vy: 0, h: 0.2, stride: 1, state: 'do', st: 0.3, act: { dur: 0.6 }, shake: 0, happy: 0, wet: 0, mud: 0, wag: 1, worn: {}, mouth: null, strain: 0 };
  poses.forEach((pose, i) => cell(g, 95, 110 + (i % 7) * 212, 230 + Math.floor(i / 7) * 250, () => drawDog(g, { ...base, pose }, 1.3)));
  for (let i = 0; i < 7; i++) cell(g, 95, 110 + i * 212, 730, () => drawDog(g, { ...base, pose: null, h: (i / 7) * Math.PI * 2, vx: 2.5, stride: 0.4 }, 1.3));
  const outfits = [{ worn: { back: 'cloth', head: 'hat' }, mouth: 'baguette' }, { worn: { head: 'lampshade', neck: 'sausages' } }, { worn: { head: 'pigeon', neck: 'flowers' }, mouth: 'trumpet' }, { worn: { head: 'veil', neck: 'bunting' }, mouth: 'bouquet' }, { wet: 1, mud: 1, worn: { back: 'cardigan' }, mouth: 'cone' }, { state: 'sit', pose: 'sit', worn: { head: 'cone', back: 'cloth' } }, { h: 2.7, worn: { back: 'cloth', head: 'hat' }, mouth: 'gnome' }];
  outfits.forEach((o, i) => cell(g, 95, 110 + i * 212, 1000, () => drawDog(g, { ...base, ...o }, 1.3)));
  save('poses', W, H, g);
}
if (what === 'items') {
  const g = recorder(), W = 1300, H = 1000;
  g.fillStyle = '#ebe6f7'; g.fillRect(0, 0, W, H);
  DRAWN.forEach((k, i) => cell(g, 170, 80 + (i % 8) * 160, 80 + Math.floor(i / 8) * 130, () => drawItem(g, k, 1)));
  Object.keys(HABITS).forEach((k, i) => cell(g, 130, 60 + (i % 16) * 78, 330, () => drawIcon(g, k)));
  ['waiter', 'lady', 'gent', 'brolly', 'bride', 'groom', 'vicar', 'butcher', 'busker', 'ladder', 'photographer', 'diner'].forEach((role, i) => cell(g, 105, 60 + i * 107, 620, () => drawPerson(g, { role, look: i * 31, face: 1, walk: 0.3, vx: 0.8, vy: 0, state: 'ok', hat: role === 'gent' ? true : undefined, bouquet: true }, { now: 1 })));
  for (let i = 0; i < 12; i++) cell(g, 105, 60 + i * 107, 930, () => drawPerson(g, { look: i * 77 + 5, face: i % 2 ? 1 : -1, walk: i, vx: 1, vy: 0, state: i === 5 ? 'down' : 'ok', lean: i === 7 ? 0.7 : 0, cross: i === 3 ? 9 : 0, gasp: i === 4 ? 9 : 0 }, { now: 1, reach: i === 7, wave: i === 9 }));
  save('items', W, H, g);
}
if (what === 'street') {
  const seed = Number(process.argv[4] || 262), sizes = { wide: [1100, 720], phone: [390, 720] }, times = (process.argv[5] || '0.2,3,6,9,14,20,28,36').split(',').map(Number);
  const w = new World({ seed, familiar: 1, worn: { head: 'hat' }, mouth: 'slipper', me: 11, from: 40, next: 77 }), bits = new Bits();
  const snap = (name) => { for (const [k, [W, H]] of Object.entries(sizes)) { const g = recorder(); drawWorld(g, w, viewFor(W, H, (w.dog.x + w.me.x) / 2 + 0.8), bits); save(`${name}-${k}`, W, H, g); } };
  const tick = () => { w.step(); for (const e of w.events.splice(0)) bits.react(e, w); bits.step(1 / 120); };
  for (let i = 0; i < 60; i++) tick();
  snap('00-wait'); w.go(); while (w.phase === 'arrive') tick(); w.start();
  for (let n = 0; w.phase === 'walk' && times.length; n++) { if (n % 12 === 0) w.input = BOTS.sensible(w); tick(); if (n / 120 >= times[0]) snap(String(times.shift()).padStart(4, '0')); }
}
