// Paints the room and everybody in it, from a Game.
import { ARCH, BACK, FLOOR, FRONT, INK, bedTop, box, drawArch, drawBack, drawBathBack, drawBathFront, drawBedBack, drawBun, drawChandelier, drawCurtains, drawDoor, drawFlood, drawFrontEdge, drawLamp, drawTable, drawVase, drawWardrobeBack, drawWardrobeFront, rr, shadow } from './room.mjs';
import { CLOTH, KINDS, drawDrape, drawItem } from './items.mjs';
import { drawMabel, drawSlip, wearAt } from './wear.mjs';
import { drawHead } from './mabel.mjs';
import { CAST, bowler, drawTrolley, person } from './people.mjs';
import { GAZE } from './game.mjs';
import { RUMORS, rumorFits } from './words.mjs';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const VISITOR_Y = BACK + 24;

function homeItem(ctx, g, it) {
  const r = g.room, t = g.t;
  if (it.kind === 'bedspread') { const y = bedTop(r); if (r.bed.state < 2) drawDrape(ctx, 'bedspread', r.bed.x - 34, r.bed.x + 178, (x) => y - 16 + (x - r.bed.x) * (r.bed.state ? 0.035 : 0), y + 48, t); else { ctx.save(); ctx.translate(it.x - 20, 712); drawItem(ctx, it); ctx.restore(); } return; }
  if (it.kind === 'rug') { const c = CLOTH.rug; ctx.beginPath(); ctx.ellipse(it.x, it.y, 212, 31, 0, 0, TAU); ctx.fillStyle = c[2]; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.ellipse(it.x, it.y - 1, 192, 25, 0, 0, TAU); ctx.fillStyle = c[0]; ctx.fill(); ctx.strokeStyle = c[1]; ctx.lineWidth = 4; ctx.stroke(); ctx.beginPath(); ctx.ellipse(it.x, it.y - 1, 126, 15, 0, 0, TAU); ctx.stroke(); return; }
  if (it.kind === 'towel') { ctx.save(); ctx.translate(it.x, it.y); ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-32, -30); ctx.lineTo(32, -30); ctx.lineTo(33 + Math.sin(t) * 1.5, 56); ctx.quadraticCurveTo(0, 62, -31 + Math.sin(t) * 1.5, 55); ctx.closePath(); ctx.fillStyle = '#fff6ea'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = '#6fa7a0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-28, 38); ctx.lineTo(29, 39); ctx.stroke(); ctx.restore(); return; }
  if (it.kind === 'lampshade') return ctx.save(), ctx.translate(it.x, it.y), drawItem(ctx, it, { lit: 0.25 }), ctx.restore();
  ctx.save(); ctx.translate(it.x, it.y); drawItem(ctx, it); ctx.restore();
}
function free(ctx, it) { ctx.save(); ctx.translate(it.x, it.y); if (it.y > 795) shadow(ctx, 0, it.kind === 'frame' ? 0 : 20, 48, 7); if (it.kind === 'frame') { ctx.translate(0, -70); ctx.scale(0.9, 0.9); } else if (it.kind === 'coat') { ctx.translate(-30, 0); ctx.rotate(-1.35); } else if (it.kind === 'lampshade') ctx.translate(0, -52); else if (it.kind === 'cloche' || it.kind === 'tophat') ctx.translate(0, -20); else if (it.kind === 'veil') { ctx.scale(0.7, 0.35); ctx.translate(0, -60); } drawItem(ctx, it); ctx.restore(); }

export function visitorPose(g, v, t) {
  const look = { x: clamp((v.look.x - v.x) / 260, -1, 1), y: clamp((v.look.y - (VISITOR_Y - 270)) / 260, -1, 1) }, o = { dir: v.dir, walk: v.walk, phase: v.phase, look, brow: v.brow, talk: v.say ? 1 : 0, t, lean: v.lean, sit: v.sit, arm: v.arm, hatOff: v.hatOff };
  if (v.holdHat) o.hold = bowler; else if (v.shawl) { o.hold = { kind: 'shawl' }; if (!o.arm) o.arm = { x: 40 * v.dir, y: 40 }; } else if (v.offerBun) { o.hold = (c) => { box(c, -24, 2, 48, 9, 4, '#d5d7e2', 3); drawBun(c, 0, -4, 1.05); }; if (!o.arm) o.arm = { x: 54 * v.dir, y: 34 }; } else if (v.vacuum) { o.hold = (c) => { c.rotate(v.busy ? Math.sin(t * 18) * 0.25 : 0.15); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -42); c.stroke(); c.strokeStyle = '#c9954a'; c.lineWidth = 4; c.stroke(); box(c, -22, -56, 44, 18, 5, '#a8433f', 3.5); }; if (!o.arm) o.arm = { x: 46 * v.dir, y: 32 }; } else if (v.bucket) { o.hold = (c) => { poly(c, [[-18, -10], [18, -10], [13, 24], [-13, 24]], '#b9bccc', 3.5); c.beginPath(); c.arc(0, -10, 16, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); }; if (!o.arm) o.arm = { x: 34 * v.dir, y: 52 }; } else if (v.duster) { o.hold = (c) => { c.rotate(v.busy ? Math.sin(t * 13) * 0.5 : 0.2); c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -34); c.stroke(); c.strokeStyle = '#a65f41'; c.lineWidth = 4; c.stroke(); c.lineWidth = 3; c.strokeStyle = INK; for (const [a, b, r, f] of [[-12, -48, 15, '#f2a24e'], [12, -48, 15, '#f2a24e'], [0, -62, 18, '#f7c36a'], [0, -42, 14, '#e88f46']]) { c.fillStyle = f; c.beginPath(); c.arc(a, b, r, 0, TAU); c.fill(); c.stroke(); } }; if (!o.arm) o.arm = { x: 30 * v.dir, y: 50 }; }
  if (v.can) o.hold = (c) => { c.scale(v.dir, 1); box(c, -4, -10, 46, 36, 8, '#4f8a86', 4); c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.moveTo(42, 4); c.lineTo(72, -14); c.stroke(); };
  if (v.coats) o.hold = (c) => { for (let i = 2; i >= 0; i--) { c.save(); c.translate(i * 7 - 6, i * 5); c.rotate(0.2); c.scale(0.9, 0.9); drawItem(c, { kind: 'coat', color: ['#3c4f7c', '#a8433f', '#d3a24c'][i] }); c.restore(); } };
  if (v.trolley) { o.arm = { x: (v.to < v.x ? -1 : 1) * 70, y: 62 }; o.dir = v.to < v.x ? -1 : 1; }
  if (v.writing) { o.hold = (c) => { box(c, -18, -22, 36, 46, 3, '#fffdf6', 3); c.strokeStyle = '#3b3250'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-11, -12 + i * 8); c.lineTo(10, -12 + i * 8); c.stroke(); } }; o.arm = { x: 24 * v.dir, y: 40 }; o.look = { x: 0, y: 1 }; }
  return o;
}
function gaze(ctx, g, v) {
  if (!v.on || g.phase !== 'visit') return; const h = CAST[v.who].h, ex = v.x + v.dir * 8, ey = VISITOR_Y - v.lift - h + 42, L = v.look, a = Math.atan2(L.y - ey, L.x - ex), nx = -Math.sin(a), ny = Math.cos(a), hot = clamp(g.seen.grey / 2, 0, 1), c = `255,${Math.round(244 - hot * 130)},${Math.round(196 - hot * 110)}`;
  const gr = ctx.createLinearGradient(ex, ey, L.x, L.y); gr.addColorStop(0, `rgba(${c},.05)`); gr.addColorStop(1, `rgba(${c},.24)`);
  ctx.beginPath(); ctx.moveTo(ex + nx * 5, ey + ny * 5); ctx.lineTo(L.x + nx * GAZE.ry, L.y + ny * GAZE.ry); ctx.lineTo(L.x - nx * GAZE.ry, L.y - ny * GAZE.ry); ctx.lineTo(ex - nx * 5, ey - ny * 5); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
  ctx.beginPath(); ctx.ellipse(L.x, L.y, GAZE.rx, GAZE.ry, 0, 0, TAU); ctx.fillStyle = `rgba(${c},${0.2 + hot * 0.1})`; ctx.fill(); ctx.setLineDash([15, 12]); ctx.strokeStyle = `rgba(${hot > 0.3 ? '214,60,50' : '255,250,224'},.9)`; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
}
export function wrap(ctx, text, most) { const out = []; let line = ''; for (const w of String(text).split(' ')) { const next = line ? line + ' ' + w : w; if (line && ctx.measureText(next).width > most) { out.push(line); line = w; } else line = next; } out.push(line); return out; }
// A speech bubble whose tail points at (x, y). `view` keeps it on the screen.
export function bubble(ctx, text, x, y, view, { size = 25, fill = '#fffaf0', color = '#33223c' } = {}) {
  const fs = Math.max(size, 15.5 / view.scale); ctx.font = `600 ${fs}px Georgia, serif`; ctx.textBaseline = 'alphabetic';
  const lines = wrap(ctx, text, Math.min(fs * 15, view.w * 0.72)), w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + fs * 1.5, h = lines.length * fs * 1.22 + fs * 0.9, cx = clamp(x, view.x + w / 2 + 12, view.x + view.w - w / 2 - 12), by = Math.max(y - 22, view.y + h + 8), top = by - h;
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillStyle = fill; rr(ctx, cx - w / 2, top, w, h, 18); ctx.fill(); ctx.stroke(); const tx = clamp(x, cx - w / 2 + 30, cx + w / 2 - 30);
  ctx.beginPath(); ctx.moveTo(tx - 12, by - 2); ctx.lineTo(x, by + 20); ctx.lineTo(tx + 12, by - 2); ctx.fill(); ctx.stroke(); ctx.fillRect(tx - 11, by - 7, 22, 6);
  ctx.fillStyle = color; ctx.textAlign = 'center'; lines.forEach((l, i) => ctx.fillText(l, cx, top + fs * 1.28 + i * fs * 1.22)); ctx.textAlign = 'left';
}
export function drawFx(ctx, list) {
  for (const p of list) { const a = 1 - p.t / p.len; ctx.globalAlpha = clamp(a * 1.6, 0, 1);
    if (p.kind === 'dust') { ctx.fillStyle = '#ead8c4'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + p.t), 0, TAU); ctx.fill(); }
    if (p.kind === 'bubble') { ctx.strokeStyle = '#eaf8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, TAU); ctx.stroke(); }
    if (p.kind === 'crumb' || p.kind === 'drop') { ctx.fillStyle = p.kind === 'drop' ? '#9fdcf0' : '#d98c3f'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, TAU); ctx.fill(); }
    if (p.kind === 'heart') { const s = p.r / 13; ctx.fillStyle = '#ef5f7a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y + 12 * s); ctx.bezierCurveTo(p.x - 24 * s, p.y - 4 * s, p.x - 11 * s, p.y - 21 * s, p.x, p.y - 7 * s); ctx.bezierCurveTo(p.x + 11 * s, p.y - 21 * s, p.x + 24 * s, p.y - 4 * s, p.x, p.y + 12 * s); ctx.fill(); ctx.stroke(); }
    if (p.kind === 'note') { ctx.fillStyle = INK; ctx.font = '700 34px Georgia, serif'; ctx.fillText('♪', p.x, p.y); } }
  ctx.globalAlpha = 1;
}
// What to do about the bit that has got out: a ring to hold, or one closing in to cough on.
export function drawRings(ctx, g, t) {
  for (const s of g.slips) { if (!s.at || s.out < 0.15 && s.kind !== 'rumble') continue; const q = s.kind === 'trunk' && s.tip ? s.tip : s.at; ctx.lineCap = 'round';
    if (s.kind === 'rumble') { const left = clamp(1 - s.age / 1.75, 0, 1), now = s.age > 0.55; ctx.strokeStyle = now ? '#ffe27a' : 'rgba(255,255,255,.7)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(q.x, q.y, 34 + left * 90, 0, TAU); ctx.stroke(); if (now) { ctx.font = 'italic 700 34px Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.strokeText('cough!', q.x, q.y + 11); ctx.fillStyle = '#ffe27a'; ctx.fillText('cough!', q.x, q.y + 11); ctx.textAlign = 'left'; } continue; }
    const r = 46 + Math.sin(t * 6) * 4; ctx.strokeStyle = 'rgba(61,44,69,.55)'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.setLineDash([14, 11]); ctx.stroke(); ctx.setLineDash([]); if (s.hold > 0) { ctx.strokeStyle = '#8fe08a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(q.x, q.y, r, -1.57, -1.57 + TAU * Math.min(1, s.hold)); ctx.stroke(); } }
}
export function drawGlove(ctx, g, view) { // your one hand
  const h = g.hand; if (!h.show) return; const s = clamp(1 / view.scale, 0.9, 1.6) * 0.9, grip = h.mode && h.mode !== 'pan'; ctx.save(); ctx.translate(h.x, h.y); ctx.scale(s, s); ctx.rotate(-0.35); ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
  box(ctx, -10, 30, 30, 16, 4, '#c9686a', 3.5); ctx.fillStyle = '#fffdf6'; ctx.beginPath();
  if (grip) { ctx.moveTo(-12, 32); ctx.bezierCurveTo(-24, 14, -20, -6, -6, -6); ctx.bezierCurveTo(6, -14, 28, -8, 27, 8); ctx.bezierCurveTo(28, 20, 22, 28, 20, 33); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); for (const x of [-3, 6, 15]) { ctx.moveTo(x, -6); ctx.lineTo(x + 1, 6); } ctx.stroke(); } else { ctx.moveTo(-12, 32); ctx.bezierCurveTo(-26, 16, -22, 6, -12, 10); ctx.lineTo(-8, -14); ctx.bezierCurveTo(-6, -24, 4, -22, 3, -12); ctx.lineTo(3, -2); ctx.bezierCurveTo(8, -8, 14, -4, 13, 2); ctx.bezierCurveTo(20, -2, 24, 4, 22, 9); ctx.bezierCurveTo(30, 8, 28, 20, 20, 33); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

export function drawRoom(ctx, g, view) {
  const r = g.room, t = g.t, m = g.m, pl = g.place, opts = { t, lit: g.lit, slips: g.slips };
  const her = (where) => { if (pl === where) drawMabel(ctx, m, g.worn, { ...opts, legs: where !== 'bath', tail: !where || where === 'bed' }); };
  ctx.save(); if (g.shake > 0.01) ctx.translate(Math.sin(t * 73) * 9 * g.shake, Math.cos(t * 61) * 7 * g.shake);
  drawBack(ctx, r, t); drawDoor(ctx, r, t, g.phase === 'knock' || (g.phase === 'prep' && g.clock < 3) ? 1 : 0, g.phase === 'knock' && g.knocks < 3 ? 1 : 0);
  for (const it of g.items) if (it.home && ['frame', 'towel', 'cap', 'glasses'].includes(it.kind)) homeItem(ctx, g, it);
  const shade = g.items.some((i) => i.kind === 'lampshade' && i.home); drawLamp(ctx, r, shade); for (const it of g.items) if (it.home && it.kind === 'lampshade') homeItem(ctx, g, it);
  drawBedBack(ctx, r); for (const it of g.items) if (it.home && ['cushion', 'cushion2', 'bedspread'].includes(it.kind)) homeItem(ctx, g, it); her('bed');
  drawBathBack(ctx, r, t); her('bath'); drawBathFront(ctx, r, t);
  drawWardrobeBack(ctx, r); her('wardrobe'); drawWardrobeFront(ctx, r, pl === 'wardrobe' ? 1 : 0);
  her('window'); drawCurtains(ctx, r, t, pl === 'window' ? 1 : 0);
  drawChandelier(ctx, r, t); drawVase(ctx, r);
  for (const it of g.items) if (it.home && (it.kind === 'sign' || it.kind === 'hat')) homeItem(ctx, g, it);
  drawTable(ctx, r, g.buns, t, g.slips.some((s) => s.kind === 'trunk') && !g.trolley);
  for (const it of g.items) if (it.home && it.kind === 'rug') homeItem(ctx, g, it); drawFlood(ctx, r, t);
  if (pl) for (const s of g.slips) drawSlip(ctx, s, m, t);
  const people = [...g.crowd, g.boss, g.v].filter(Boolean), stand = (p) => { ctx.save(); if (p.x > 1400) { ctx.beginPath(); ctx.rect(0, 0, 1566, 900); ctx.clip(); } person(ctx, p.who, p.x, VISITOR_Y - (p.lift || 0), visitorPose(g, p, t)); ctx.restore(); };
  for (const p of people) if (!p.sit && p.x < 1600) stand(p);
  if (g.test?.act === 'hat' && g.v?.gaveHat && g.test.stage !== 'go') { const w = pl ? { x: r[pl].x, y: 330 } : { x: m.head.x, y: m.head.y - 92 }; ctx.save(); ctx.translate(w.x, w.y); bowler(ctx); ctx.restore(); }
  if (g.trolley) drawTrolley(ctx, g.trolley.x, 786, g.trolley.buns, t);
  for (const it of g.items) if (!it.home) free(ctx, it);
  if (!pl) { shadow(ctx, m.c.x, FLOOR + 2, 150, 13, 0.25); her(null); for (const s of g.slips) drawSlip(ctx, s, m, t); }
  for (const p of people) if (p.sit) stand(p);
  drawArch(ctx, r);
  for (const b of g.floorBuns) drawBun(ctx, b.x, b.y, 0.9); for (const f of g.flying) { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * 4); drawItem(ctx, { kind: 'coat', color: f.color, fur: f.fur }); ctx.restore(); }
  for (const p of people) if (p === g.v) gaze(ctx, g, p);
  const y = g.you, arm = g.cough > 0.5 ? { x: y.dir * 14, y: -34 } : g.phase === 'visit' && y.sweat > 0.6 ? { x: y.dir * 8, y: 30 } : null;
  person(ctx, 'you', y.x, FRONT, { dir: y.dir, walk: y.walk, phase: y.phase, t, sweat: y.sweat, talk: y.say ? 1 : 0, look: g.v ? { x: clamp((g.v.x - y.x) / 300, -1, 1), y: -0.2 } : { x: y.dir, y: 0 }, arm, lean: (y.jolt || 0) * 0.22, tilt: y.pat ? 0.12 : 0, shut: g.holding || g.phase === 'caught' && g.stage === 0 && Math.sin(t * 2) > 0.6, mood: g.phase === 'caught' ? 'flat' : g.gasp ? 'oh' : 'smile' });
  if (pl === null && (g.phase === 'after')) { /* the pat comes over the top */ }
  drawFx(ctx, g.fx); drawFrontEdge(ctx);
  const h = g.hand; if (h.mode === 'item' && h.item) { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(clamp((h.x - h.lx) * 0.01, -0.3, 0.3)); drawItem(ctx, h.item); ctx.restore(); h.lx += (h.x - h.lx) * 0.2; } if (h.mode === 'bun') drawBun(ctx, h.x, h.y - 6, 1.1);
  drawRings(ctx, g, t); ctx.restore(); void ARCH; void KINDS; void wearAt; void view;
}
// Labels over somewhere she could hide, while you have her by the trunk or a bun in your hand.
export function drawPlaces(ctx, g, view, PLACES) {
  const h = g.hand; if (g.place || g.phase === 'dress' || !['trunk', 'bun', 'press'].includes(h.mode) || (h.mode === 'press' && !h.pushed)) return;
  const near = g.nearPlace(h.mode === 'bun' ? h.x : g.m.c.x), fs = Math.max(23, 14 / view.scale);
  for (const k in PLACES) { const x = g.room[k].x, y = { bath: 440, bed: 500, window: 250, wardrobe: 200 }[k], on = near === k; ctx.font = `${on ? 700 : 600} ${fs}px Georgia, serif`; ctx.textAlign = 'center'; const w = ctx.measureText(PLACES[k].label).width + 30; rr(ctx, x - w / 2, y - fs, w, fs * 1.6, 12); ctx.fillStyle = on ? '#ffe27a' : 'rgba(255,250,240,.82)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = on ? 5 : 3; ctx.stroke(); ctx.fillStyle = '#33223c'; ctx.fillText(PLACES[k].label, x, y + fs * 0.16); ctx.textAlign = 'left'; }
}
export function drawTalk(ctx, g, view) {
  const y = g.you, say = (p, text, px, py, o) => bubble(ctx, text, px, py, view, o);
  for (const p of [g.v, g.boss]) if (p?.say) say(p, p.say.text, p.x, VISITOR_Y - (p.lift || 0) - CAST[p.who].h - (p.hatOff ? 6 : 26));
  if (y.say) say(y, y.say.text, y.x, FRONT - 300, { fill: '#e7f3f1' });
  if (g.breath < 0.995 || g.holding) { const x = y.x, by = FRONT - 302; ctx.strokeStyle = 'rgba(61,44,69,.8)'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 42, by); ctx.lineTo(x + 42, by); ctx.stroke(); ctx.strokeStyle = g.breath < 0.3 ? '#f0705f' : '#9fdcf0'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - 42, by); ctx.lineTo(x - 42 + 84 * g.breath, by); ctx.stroke(); }
}

// ---------- The strip along the top, in screen pixels ----------
function medal(ctx, x, y, r, part, color, paint) {
  ctx.beginPath(); ctx.arc(x, y, r + 7, 0, TAU); ctx.fillStyle = '#4b2a3f'; ctx.fill(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = '#f4e6cc'; ctx.fill(); ctx.clip(); paint(); ctx.restore();
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, TAU); ctx.stroke(); if (part > 0.01) { ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, r + 3, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(part, 0, 1)); ctx.stroke(); }
}
export function drawHud(ctx, g, w, small) {
  const t = g.t, k = small ? 0.82 : 1;
  ctx.save(); ctx.translate(w / 2, 0); ctx.scale(k, k);
  if (g.phase === 'prep' || g.phase === 'knock') { // his shoes, on the stairs
    const u = g.phase === 'knock' ? 1 : 1 - g.clock / g.info.prep, sw = 236; rr(ctx, -sw / 2 - 20, 10, sw + 40, 74, 16); ctx.fillStyle = 'rgba(58,28,48,.92)'; ctx.fill(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 2.5; ctx.stroke();
    const n = 13; ctx.beginPath(); ctx.moveTo(-sw / 2, 76); for (let i = 0; i < n; i++) { ctx.lineTo(-sw / 2 + (i * sw) / n, 73 - i * 3.1); ctx.lineTo(-sw / 2 + ((i + 1) * sw) / n, 73 - i * 3.1); } ctx.lineTo(sw / 2, 76); ctx.closePath(); ctx.fillStyle = '#a65f41'; ctx.fill(); ctx.strokeStyle = '#f2cf85'; ctx.lineWidth = 1.5; ctx.stroke(); box(ctx, sw / 2 - 20, 15, 18, 24, 2, '#4f7f78', 2);
    const x = -sw / 2 + 10 + u * (sw - 42), step = Math.floor((x + sw / 2) / (sw / n)), y = 73 - step * 3.1; ctx.save(); ctx.translate(x, y); ctx.scale(0.122, 0.122); person(ctx, ['manager', 'maid', 'waiter', 'bride'][g.night] || 'manager', 0, 0, { dir: 1, walk: g.phase === 'knock' ? 0 : 1, phase: t * 6, t, shadow: false }); ctx.restore();
    ctx.fillStyle = '#fff3dc'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(g.phase === 'knock' ? 'At the door' : Math.ceil(g.clock) + 's', -sw / 2 - 4, 32);
  } else if (g.phase === 'visit' && g.v) {
    rr(ctx, -128, 8, 256, 80, 40); ctx.fillStyle = 'rgba(58,28,48,.86)'; ctx.fill(); ctx.strokeStyle = '#e3b767'; ctx.lineWidth = 2.5; ctx.stroke();
    medal(ctx, -88, 48, 27, g.calm / 100, g.calm > 50 ? '#8fe08a' : g.calm > 22 ? '#f5c95a' : '#f0705f', () => { ctx.save(); ctx.translate(-88, 50); ctx.scale(0.3 * (g.m.face < 0 ? -1 : 1) * (Math.sign(g.m.face) || 1), 0.3); ctx.translate(-g.m.head.x, -g.m.head.y); drawHead(ctx, g.m, { trunk: false }); ctx.restore(); });
    medal(ctx, 88, 48, 27, g.sus / 100, g.sus < 40 ? '#f5e3b0' : g.sus < 70 ? '#f5a94a' : '#f0503f', () => { ctx.save(); ctx.translate(88, 48); const h = CAST[g.v.who].h; ctx.scale(0.64, 0.64); person(ctx, g.v.who, 0, h - 44, { dir: -1, brow: g.sus / 80, t, look: { x: -0.7, y: 0.2 }, shadow: false }); ctx.restore(); });
    ctx.fillStyle = '#fff3dc'; ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(g.calm > 50 ? 'calm' : g.calm > 22 ? 'fidgety' : 'bursting', -50, 41); ctx.textAlign = 'right'; ctx.fillText(g.sus < 20 ? 'all well' : g.sus < 45 ? 'hm' : g.sus < 72 ? 'suspicious' : 'certain', 50, 64); ctx.textAlign = 'left';
  }
  const activeRumor = g.phase === 'visit' ? (g.claim || g.expected) : g.rumor;
  if (activeRumor && RUMORS[activeRumor] && ['prep', 'knock', 'dress', 'visit'].includes(g.phase)) {
    const info = RUMORS[activeRumor], fits = rumorFits(g, activeRumor);
    const label = g.phase === 'visit' ? `Hotel gossip: ${info.label}` : `Staff expect: ${info.label}`;
    const tag = fits ? '  ·  fits' : '';
    const y = g.phase === 'dress' ? 14 : 94;
    ctx.font = '600 14px Georgia, serif';
    const tw = ctx.measureText(label + tag).width + 32;
    rr(ctx, -tw / 2, y, tw, 28, 14);
    ctx.fillStyle = fits ? 'rgba(42,74,64,.92)' : 'rgba(58,28,48,.88)'; ctx.fill();
    ctx.strokeStyle = fits ? '#8fe08a' : '#e3b767'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3dc';
    if (fits) {
      const lw = ctx.measureText(label).width, aw = ctx.measureText(tag).width;
      const sx = -(lw + aw) / 2;
      ctx.textAlign = 'left';
      ctx.fillText(label, sx, y + 19);
      ctx.fillStyle = '#8fe08a';
      ctx.fillText(tag, sx + lw, y + 19);
    } else {
      ctx.fillText(label, 0, y + 19);
    }
    ctx.textAlign = 'left';
  }
  ctx.restore();
}
