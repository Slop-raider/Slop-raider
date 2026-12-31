// The sound effects person: drawn at their desk from one small number, playing
// whatever is being played and bowing when it is over.
import { MOVE, PROPS } from './take.mjs';
import { drawProp } from './props.mjs';
import { eyes, hash, mouth } from './pen.mjs';

export const LOOKS = 5000, CAT = 9999;
const pick = (n, k, list) => list[Math.floor(hash(n, k, 41) * list.length)];
const skins = ['#f6d3b3', '#e9b88f', '#c98d5f', '#9a623c', '#6d4228', '#fbe3cb'], hairs = ['#2b1d1a', '#6a3b1f', '#c98a2e', '#e8e0d0', '#b1452a', '#4a4a55', '#3f6f78'], cloths = ['#c8452f', '#2f6d7a', '#e0a02d', '#5b7d45', '#7a4a72', '#f0e4c8', '#33415c'];

const spot = (i) => [-205 + i * 82, 62 + (i % 2) * 10]; // where prop i stands on the little desk

// Middle of the desk's front edge at (0, 100); about 520 wide and 360 tall.
export function drawArtist(p, look, motion, t, { bow = 0, desk = true } = {}) {
  const st = motion?.p, busy = [null, null], order = st ? [...st.keys()].filter((i) => st[i].lit > 0.12).sort((a, b) => st[b].lit - st[a].lit) : [];
  for (const i of order) { const side = i < 3 ? 0 : 1; if (busy[side] === null) busy[side] = i; else if (busy[1 - side] === null) busy[1 - side] = i; }
  const jolt = st ? st.reduce((n, s) => n + s.hit, 0) : 0, down = bow * 74, dip = bow * 0.5;
  const reach = (side) => { const i = busy[side], sx = side ? 48 : -48; if (bow > 0.05) return [sx * (1 - bow * 0.5), 34 + bow * 22]; if (i === null) return [sx * 1.5, 40 + Math.sin(t * 2 + side) * 2]; const [x, y] = spot(i), s = st[i]; return [x + (s.x - 0.5) * 40, y - 40 + s.press * 14 + (s.y - 0.5) * 26]; };
  const cat = look === CAT, skin = cat ? '#3a3540' : pick(look, 1, skins), hair = pick(look, 2, hairs), cloth = cat ? '#3a3540' : pick(look, 3, cloths), hat = cat ? 'none' : pick(look, 4, ['none', 'beret', 'bowler', 'phones', 'party', 'bun', 'wild', 'curls', 'visor', 'phones']);
  const arm = (side) => { const [hx, hy] = reach(side), sx = side ? 44 : -44; p.hose(sx, -24 + down * 0.55, hx, hy, side ? -16 : 16, 19, cloth); p.dot(hx, hy, 13, cat ? '#f3ede2' : skin, 0.05, 3); };
  // body
  p.blob([-58, 90, -62, -10 + down * 0.4, -40, -46 + down * 0.6, 40, -46 + down * 0.6, 62, -10 + down * 0.4, 58, 90], cloth);
  if (cat) p.blob([-24, 80, -26, 0, 0, -26, 26, 0, 24, 80], '#f3ede2', null);
  else if (hash(look, 5) < 0.4) for (const x of [-26, 26]) p.line([x, -40 + down * 0.6, x * 0.8, 88], '#2b1d1a', 7);
  else if (hash(look, 5) < 0.65) p.blob([-20, -36 + down * 0.6, 0, -28 + down * 0.6, 20, -36 + down * 0.6, 20, -14 + down * 0.6, 0, -24 + down * 0.6, -20, -14 + down * 0.6], pick(look, 7, cloths), 0.05, 3);
  // head
  const nod = Math.sin(t * 9) * Math.min(1, jolt) * 0.05, glance = busy[1] !== null && busy[0] === null ? 1 : busy[0] !== null && busy[1] === null ? -1 : 0;
  p.at(glance * 5, -88 + down - Math.min(5, jolt * 4), nod + glance * 0.05, 1, 1 - dip * 0.35, () => {
    if (hat === 'wild' || hat === 'curls') { for (let n = 0; n < 13; n++) { const a = Math.PI * (0.88 + n * 0.104), r = hat === 'wild' ? 50 + hash(look, n) * 14 : 48; p.dot(Math.cos(a) * r, Math.sin(a) * r - 2, 17, hair, 0.05, 3); } }
    if (cat) { p.poly([-42, -20, -36, -66, -8, -40], skin); p.poly([42, -20, 36, -66, 8, -40], skin); p.poly([-33, -34, -31, -53, -18, -40], '#e59aa5', null); p.poly([33, -34, 31, -53, 18, -40], '#e59aa5', null); }
    if (hat === 'bun') p.dot(0, -56, 17, hair);
    p.oval(0, 0, 44, 46, skin);
    if (!cat) for (const x of [-44, 44]) p.oval(x, 4, 8, 11, skin);
    if (!cat && hash(look, 6) < 0.8) p.blob([-46, -6, -48, -36, -18, -56, 24, -55, 48, -34, 46, -6, 30, -24, 4, -30, -24, -26], hair);
    const lid = bow > 0.3 ? 'happy' : cat || jolt > 0.75 ? 'wide' : 'dot';
    eyes(p, glance * 6, dip * 20, 16, lid, { look: [glance, 0.7], r: 5, line: cat && lid === 'happy' ? '#f3ede2' : undefined });
    if (!cat && hash(look, 8) < 0.35) { for (const x of [-17, 17]) { p.dot(x + glance * 5, dip * 20, 14, null, '#2b1d1a', 3.5); } p.line([-4 + glance * 5, dip * 20, 4 + glance * 5, dip * 20], '#2b1d1a', 3); }
    if (cat) { p.poly([-6, 13, 6, 13, 0, 20], '#e59aa5'); for (const s of [-1, 1]) for (const y of [14, 21]) p.line([s * 20, y, s * 52, y + (y - 17) * 1.6], '#f3ede2', 2.5); mouth(p, 0, 25, 'smile', 8, '#f3ede2'); } else {
      p.oval(glance * 7, 13, 8, 7, skin, 0.05, 3);
      if (hash(look, 9) < 0.28) p.blob([-24, 25, -8, 17, 0, 21, 8, 17, 24, 25, 8, 28, 0, 25, -8, 28], hair, 0.05, 2.5);
      mouth(p, glance * 5, 30, bow > 0.1 ? 'smile' : jolt > 0.75 ? 'o' : 'flat', 10);
    }
    if (hat === 'beret') { p.blob([-52, -30, -40, -62, 14, -72, 58, -48, 46, -26, 0, -34], pick(look, 10, cloths)); p.line([6, -64, 9, -74], 0.05, 5); }
    if (hat === 'bowler') { p.blob([-36, -30, -38, -74, 0, -90, 38, -74, 36, -30], '#2c2a33'); p.oval(0, -32, 56, 9, '#2c2a33'); p.line([-34, -42, 34, -42], cloth, 7); }
    if (hat === 'phones') { p.bow(0, -4, 50, Math.PI * 1.05, Math.PI * 1.95, '#2b1d1a', 10); for (const x of [-48, 48]) p.box(x - 11, -16, 22, 36, '#c8452f', 9); }
    if (hat === 'party') { p.poly([-26, -36, 8, -98, 30, -34], pick(look, 10, cloths)); p.dot(8, -99, 9, '#fff6e4', 0.05); p.line([-8, -56, 18, -52], '#fff6e4', 5); }
    if (hat === 'visor') { p.blob([-58, -14, -44, -36, 0, -42, 44, -36, 58, -14, 0, -22], '#3f7d55'); }
  });
  arm(0); arm(1);
  if (desk) {
    p.box(-262, 92, 524, 200, '#8a5532', 5); p.box(-262, 92, 524, 18, '#b5764a', 5); p.line([-220, 140, -60, 143], '#6d3f22', 3); p.line([40, 160, 214, 157], '#6d3f22', 3);
    for (let i = 0; i < 6; i++) { const [x, y] = spot(i); p.at(x, y, 0, 0.38, 0.38, () => drawProp(p, i, st?.[i], t)); }
  }
}
// The shape of a soundtrack: one row of ticks per prop.
export function drawScore(p, events, x, y, w, h, colours) {
  p.box(x, y, w, h, '#2a1b22', 4, null);
  const row = h / PROPS.length, from = Array(6).fill(0);
  for (const e of events) {
    const X = x + 4 + (e.t / 30000) * (w - 8), Y = y + row * (e.p + 0.5);
    if (e.k === 0) { from[e.p] = X; p.line([X, Y, X + 1.5, Y], colours[e.p], row * 0.62); } else { p.line([from[e.p], Y, Math.max(from[e.p] + 0.5, X), Y], colours[e.p], e.k === MOVE ? row * 0.6 : row * 0.3); from[e.p] = X; }
  }
}
