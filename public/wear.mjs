// What she has on, where it sits on her, and which parts of her can still be seen.
import { KINDS, drawItem, drawDrape, CLOTH } from './items.mjs';
import { drawBody, drawHead, drawEar, drawTailTip, tube, GREY } from './mabel.mjs';
import { foamTop } from './room.mjs';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const wornOn = (worn, slot) => worn.filter((i) => KINDS[i.kind].slot === slot);
export const headCovered = (worn) => worn.some((i) => KINDS[i.kind].full);
export const draped = (worn) => worn.find((i) => KINDS[i.kind].slot === 'drape');

// Where the top of her back is at x (or nothing, if x misses her).
export function topAt(m, x, head = false) {
  let y = 1e9;
  for (let i = 0, j = m.pts.length - 1; i < m.pts.length; j = i++) { const a = m.pts[i], b = m.pts[j]; if (a.x > x !== b.x > x) y = Math.min(y, a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)); }
  if (head) { const dx = x - m.head.x; if (Math.abs(dx) < 92) y = Math.min(y, m.head.y - Math.sqrt(92 * 92 - dx * dx) * 0.86); }
  return y;
}
export function drapeBox(m) {
  let a = 1e9, b = -1e9; for (const p of m.pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); }
  const over = m.pose === 'flat'; // lying down, the whole of her goes under
  if (over) { a = Math.min(a, m.head.x - 88); b = Math.max(b, m.head.x + 88); }
  return { x0: a - 12, x1: b + 12, over, hem: m.ground - (m.p.legs > 0.5 ? 44 : 2) };
}
// Position, angle and size of something worn.
export function wearAt(m, it, worn) {
  const k = KINDS[it.kind], h = m.head, f = m.face, s = Math.sign(f) || 1, slip = it.slip || 0, tilt = (it.tilt || 0) + slip * 0.55 * (it.side || 1);
  const onHead = (x, y) => { const a = h.a; return { x: h.x + x * Math.cos(a) - y * Math.sin(a), y: h.y + x * Math.sin(a) + y * Math.cos(a), a: a + tilt }; };
  if (k.slot === 'head') {
    let up = 0; for (const o of wornOn(worn, 'head')) { if (o === it) break; up += KINDS[o.kind].tall; }
    const base = k.full ? -26 : it.kind === 'veil' ? -66 : -64;
    return { ...onHead((2 + (k.full ? 0 : 4)) * f + slip * 46 * (it.side || 1), base - up + (k.full && up ? 20 : 0) + slip * 26), s: 1 };
  }
  if (k.slot === 'face') return { ...onHead(42 * f, -13 + slip * 40), s: 1, flip: s };
  if (k.slot === 'frame') return { ...onHead(18 * f, 4 + slip * 60), s: 1.02 };
  if (k.slot === 'neck') { const p = m.skin(m.around(0.02), 0.8); return { x: p.x - 16 * f, y: p.y + 4 + slip * 60, a: 0.06 * s + tilt, s: 1 }; }
  if (k.slot === 'trunk') { const t = m.tip; return { x: t.x + 4 * f, y: t.y - 8 + slip * 20, a: tilt + 0.2 * s, s: 1 }; }
  if (it.h) return { ...onHead(it.h[0] + slip * 60 * (it.side || 1), it.h[1] + slip * 90), s: 1 };
  const p = m.skin(it.u ?? 0.75, k.slot === 'coat' ? it.v ?? 0.95 : 1.08), c = m.skin(it.u ?? 0.75, 0);
  return { x: p.x + slip * 70 * (it.side || 1), y: p.y + slip * (k.slot === 'coat' ? 80 : 46) - (k.slot === 'back' ? 20 : 0), a: clamp((p.x - c.x) * 0.0035, -0.5, 0.5) + tilt, s: 1 };
}
function put(ctx, m, it, worn, opt) {
  const w = wearAt(m, it, worn); ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.a); ctx.scale((w.flip || 1) * w.s, w.s);
  drawItem(ctx, it, opt); ctx.restore();
}
// The whole of her, dressed. `slips` are the bits that have got out.
export function drawMabel(ctx, m, worn, { t = 0, lit = 0, slips = [], legs = true, tail = true } = {}) {
  const d = draped(worn), full = headCovered(worn), box = d && drapeBox(m), veil = worn.some((i) => i.kind === 'veil');
  drawBody(ctx, m, { legs, tail });
  const cloth = () => drawDrape(ctx, d.kind, box.x0, box.x1, (x) => topAt(m, x, box.over) - 7, box.hem, t);
  if (d && !box.over) cloth();
  for (const it of worn) { const s = KINDS[it.kind].slot; if ((s === 'coat' && !it.h) || (s === 'back' && !(d && box.over))) put(ctx, m, it, worn); }
  for (const it of wornOn(worn, 'neck')) put(ctx, m, it, worn);
  drawHead(ctx, m, { ears: !full, face: true });
  for (const it of worn) if (it.h) put(ctx, m, it, worn);
  for (const s of ['face', 'frame', 'head', 'trunk']) for (const it of wornOn(worn, s)) put(ctx, m, it, worn, { lit });
  if (d && box.over) { cloth(); for (const it of wornOn(worn, 'back')) put(ctx, m, it, worn); }
  void veil; void slips;
}

// ---------- What can be seen ----------
// Where a part gets out from, given where she is hiding.
export function anchor(part, m, place, room, worn) {
  const s = m.dir;
  if (place === 'wardrobe') { const x = room.wardrobe.x; return part === 'ear' ? { x: x + 4, y: 410, a: 0.1, dir: -s } : part === 'tail' ? { x, y: 612, a: 0.5 * -s, dir: -s } : { x, y: 500, a: 0, dir: s }; }
  if (place === 'window') { const x = room.window.x; return part === 'ear' ? { x: x - s * 112, y: 402, a: 0, dir: -s } : part === 'tail' ? { x: x - s * 116, y: 602, a: 0, dir: -s } : { x: x + s * 104, y: 470, a: 0, dir: s }; }
  if (place === 'bath') { const x = m.head.x - s * 58, y = Math.min(604, foamTop(room, x)); return part === 'ear' ? { x, y: Math.max(y + 6, m.head.y - 10), a: -0.3, dir: -s } : part === 'tail' ? { x: room.bath.x - s * 160, y: 612, a: 0, dir: -s } : { x: m.mouth.x, y: m.mouth.y, a: 0, dir: s }; }
  if (part === 'ear') return m.pose === 'flat' ? { x: m.head.x - s * 20, y: m.head.y - 58, a: -0.9, dir: -s } : { x: m.head.x - s * (headCovered(worn) ? 52 : 18), y: m.head.y + (headCovered(worn) ? 18 : -12), a: 0.1, dir: -s };
  if (part === 'tail') { const p = m.rump; return { x: p.x, y: p.y + 20, a: 0, dir: -s }; }
  return { x: m.mouth.x, y: m.mouth.y, a: 0, dir: s };
}
export function drawSlip(ctx, sl, m, t) {
  const e = sl.out, a = sl.at; if (!a || e < 0.03) return;
  if (sl.kind === 'ear') { ctx.save(); ctx.translate(a.x, a.y); ctx.scale(e, e); ctx.rotate(a.a); drawEar(ctx, -4 * a.dir, 0, 0.9, a.dir, Math.sin(t * 7) * 0.12 * (sl.held ? 0.2 : 1)); ctx.restore(); }
  if (sl.kind === 'tail') {
    const P = [], wag = Math.sin(t * 15) * 0.5 * (sl.held ? 0.15 : 1); let x = a.x, y = a.y, an = a.dir > 0 ? 0.3 : Math.PI - 0.3;
    for (let i = 0; i < 6; i++) { P.push({ x, y }); an += (0.16 + wag * 0.5) * a.dir; x += Math.cos(an) * 14 * e; y += Math.sin(an) * 14 * e; }
    tube(ctx, P, 9, 5, GREY.dark, 3.5); drawTailTip(ctx, P[5].x, P[5].y, an);
  }
  if (sl.kind === 'trunk' && sl.to) { // creeping out towards something delicious
    const P = [], far = Math.hypot(sl.to.x - a.x, sl.to.y - a.y), reach = Math.min(far, 330) * e, ux = (sl.to.x - a.x) / (far || 1), uy = (sl.to.y - a.y) / (far || 1);
    for (let i = 0; i <= 10; i++) { const u = i / 10, d = reach * u; P.push({ x: a.x + ux * d + Math.sin(u * 5 - t * 4) * 9 * u * -uy, y: a.y + uy * d + Math.sin(u * Math.PI) * 34 * e + Math.sin(u * 6 - t * 4) * 9 * u }); }
    tube(ctx, P, 25, 13, GREY.base); ctx.strokeStyle = 'rgba(105,99,138,.5)'; ctx.lineWidth = 2.6; for (let i = 1; i < 10; i++) { ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y - 15); ctx.quadraticCurveTo(P[i].x + 5 * ux, P[i].y, P[i].x, P[i].y + 12); ctx.stroke(); }
    const q = P[10]; sl.tip = q; ctx.fillStyle = GREY.pink2; ctx.beginPath(); ctx.ellipse(q.x + ux * 9, q.y + uy * 9, 7, 7, 0, 0, 7); ctx.fill();
  }
}
// Is this spot behind the furniture she is hiding in?
export function behind(place, room, x, y) {
  if (place === 'wardrobe') { const d = x - room.wardrobe.x; if (Math.abs(d) > 120 || y < 262) return false; if (d > 0 && room.wardrobe.off) return false; return Math.abs(d) > 76 * room.wardrobe.open || Math.abs(d) < 6 && room.wardrobe.open < 0.08; }
  if (place === 'window') { const w = room.window, d = Math.abs(x - w.x), inner = 74 - 79 * w.close * (w.rail && x > w.x ? 0.9 : 1); return d < 128 && d > inner && y < 736 && y > 142; }
  if (place === 'bath') { const d = Math.abs(x - room.bath.x); return (d < 168 && y > 610) || y > foamTop(room, x); }
  return false;
}
// Every bit of her worth noticing: which part, where, how much it gives away, and whether something worn hides it.
export function parts(m, worn, place, room) {
  const P = [], full = headCovered(worn), d = draped(worn), b = d && drapeBox(m), veil = worn.some((i) => i.kind === 'veil'), dark = worn.some((i) => i.kind === 'glasses'), coats = wornOn(worn, 'coat').map((c) => wearAt(m, c, worn));
  const s = m.dir, h = m.head, warm = (x, y) => coats.some((c) => Math.abs(c.x - x) < 46 && y > c.y - 24 && y < c.y + 122);
  const add = (part, x, y, w, worn_) => P.push({ part, x, y, w, worn: !!worn_, hidden: behind(place, room, x, y) });
  const overall = b?.over;
  for (const [x, y, w] of [[30, -14, 1.3], [0, -50, 0.5], [-34, 6, 0.5], [10, 40, 0.6]]) add('head', h.x + x * s, h.y + y, w * (veil ? 0.35 : 1) * (dark && y === -14 ? 0.35 : 1) * (m.shut && !dark ? 0.85 : 1), full || overall || warm(h.x + x * s, h.y + y));
  for (const [x, y] of [[-60, 4], [-76, -34], [64, -34]]) add('ear', h.x + x * s, h.y + y, 0.5 * (veil ? 0.5 : 1), full || overall);
  for (const i of [4, 7, 10]) add('trunk', m.trunk[i].x, m.trunk[i].y, 0.55, overall && !m.snorkel);
  for (let i = 0; i < 12; i++) { const p = m.skin(i / 12, 0.84); add('body', p.x, p.y, 0.32, (d && p.y < b.hem) || warm(p.x, p.y)); }
  const e = m.tail[m.tail.length - 1]; if (!place || place === 'bed') add('tail', e.x, e.y, 0.5, !!d);
  if (m.p.legs > 0.45) for (const q of [m.feet[0], m.feet[1], m.feet[2], m.feet[3]]) add('feet', q.x, q.y - 20, 0.16, false);
  return P;
}
void CLOTH;
