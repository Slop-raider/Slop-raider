// The itemised bill, in perfect hotel handwriting, and the photograph that is clipped to it.
import { handWidth, write } from './hand.mjs';
import { INK, box, rr } from './room.mjs';
import { drawStreet } from './lobby.mjs';
import { RUMORS, disguiseName } from './words.mjs';
const TAU = Math.PI * 2;
export const BILL_W = 900;
const INKS = '#2b2f5c';

// Cuts a line of handwriting to fit.
function lines(text, size, most) { const out = []; let line = ''; for (const w of text.split(' ')) { const next = line ? line + ' ' + w : w; if (line && handWidth(next, size) > most) { out.push(line); line = w; } else line = next; } out.push(line); return out; }
export function paper(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(40,14,34,.3)'; rr(ctx, x + 7, y + 10, w, h, 6); ctx.fill(); rr(ctx, x, y, w, h, 6); ctx.fillStyle = '#fbf3df'; ctx.fill(); ctx.strokeStyle = '#d9c39a'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#c9954a'; ctx.lineWidth = 2; rr(ctx, x + 12, y + 12, w - 24, h - 24, 4); ctx.stroke(); ctx.lineWidth = 1; rr(ctx, x + 17, y + 17, w - 34, h - 34, 3); ctx.stroke();
}
export function crest(ctx, x, y, s = 1) { // an elephant, as it happens, though nobody at the hotel has noticed
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#8c2f42'; ctx.strokeStyle = '#8c2f42'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-26, -24); ctx.lineTo(26, -24); ctx.quadraticCurveTo(28, 14, 0, 32); ctx.quadraticCurveTo(-28, 14, -26, -24); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-12, 8); ctx.bezierCurveTo(-18, -18, 12, -20, 12, -4); ctx.bezierCurveTo(20, -4, 18, 10, 14, 15); ctx.bezierCurveTo(12, 8, 10, 6, 8, 8); ctx.lineTo(6, 14); ctx.lineTo(1, 14); ctx.lineTo(0, 9); ctx.lineTo(-6, 9); ctx.lineTo(-7, 14); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#c9954a'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9, -40 - (2 - Math.abs(i)) * 3); ctx.lineTo(i * 9 + 4, -30); ctx.lineTo(i * 9 - 4, -30); ctx.fill(); } ctx.fillRect(-22, -31, 44, 4); ctx.restore();
}
export function photo(ctx, g, x, y, w, h, tilt = -0.02) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt); ctx.fillStyle = 'rgba(40,14,34,.3)'; ctx.fillRect(-w / 2 + 6, -h / 2 + 9, w, h); ctx.fillStyle = '#fffdf8'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = '#cdbfb0'; ctx.lineWidth = 1.5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  const iw = w - 36, ih = h - 84; ctx.save(); ctx.beginPath(); ctx.rect(-iw / 2, -h / 2 + 18, iw, ih); ctx.clip(); const s = Math.max(iw / 1010, ih / 640); ctx.translate(-610 * s, -h / 2 + 18 - 250 * s); ctx.scale(s, s); drawStreet(ctx, g, 3.3); ctx.restore();
  write(ctx, disguiseName(g.worn.map((i) => i.kind)), 0, h / 2 - 27, 15.5, { align: 'center', color: INKS }); ctx.restore();
}
function clip(ctx, x, y) { ctx.save(); ctx.translate(x, y); ctx.rotate(0.06); ctx.lineCap = 'round'; for (const [c, w] of [[INK, 8], ['#b9bccc', 4.5]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-11, 46); ctx.lineTo(-11, -12); ctx.arc(1, -12, 12, Math.PI, 0); ctx.lineTo(13, 58); ctx.arc(3, 58, 10, 0, Math.PI); ctx.lineTo(-7, 2); ctx.stroke(); } ctx.restore(); }

// The rows of a bill: what happened, then what was said about it.
export function rows(g, { night = null } = {}) {
  const items = g.bill.filter((b) => b.n > 0 && (night == null || b.night === night)).map((b) => ({ text: b.text, n: /^Elephant, 1$/.test(b.text) ? '' : /^Elephant/.test(b.text) ? '' : String(b.n), loud: /^Elephant/.test(b.text) }));
  return items;
}
// Draws the whole thing if asked to, and always says how tall it is. done: how much has been written, 0..1.
export function drawBill(ctx, g, { done = 1, draw = true } = {}) {
  const W = BILL_W, items = rows(g), lies = g.lies.slice(g.lies.length > 9 ? -8 : 0), more = g.lies.length - lies.length, size = items.length > 9 ? 14.5 : 17, wide = W - 190; let y = 196;
  const plan = [], add = (text, o) => { for (const [i, l] of lines(text, o.size || size, o.most || wide).entries()) { plan.push({ text: l, y, ...o, n: i ? '' : o.n }); y += (o.size || size) * 2.85; } };
  y = 196 + 560; const head = y; y += 82; for (const b of items) add(b.text, { n: b.n, x: 78, most: wide - 30, color: b.loud ? '#a3283a' : INKS });
  if (!items.length) add('Nothing whatever', { n: '', x: 78 }); let liesY = 0; if (lies.length) { y += 6; liesY = y; y += 66; for (const l of lies) add('"' + l + '"', { n: '', x: 96, size: 14.5, color: '#4a4468' }); if (more > 0) add(`and ${more} more of these`, { n: '', x: 96, size: 14.5, color: '#4a4468' }); }
  y += 2; const total = y; y += 104; const elephants = g.caught; add('Vase, blue: untouched. Thank you.', { n: '', x: 78, size: 15 }); const H = Math.round(y + 62); if (!draw) return H;
  const tag = g.rumors?.length > 2 ? 'STAFF STILL ARGUING' : g.rumor && RUMORS[g.rumor] ? RUMORS[g.rumor].billHead : 'ONE GUEST, APPARENTLY';
  paper(ctx, 0, 0, W - 10, H - 12); crest(ctx, W / 2 - 5, 74, 1.05); ctx.textAlign = 'center'; ctx.fillStyle = '#8c2f42'; ctx.font = '700 40px Georgia, serif'; ctx.fillText('The Grand Hotel', W / 2 - 5, 152); ctx.fillStyle = '#7a5a4a'; ctx.font = '600 16px Georgia, serif'; ctx.fillText(`ROOM 402   ·   FIVE NIGHTS   ·   ${tag}`, W / 2 - 5, 180); ctx.textAlign = 'left';
  photo(ctx, g, 128, 206, 630, 520); clip(ctx, 210, 206);
  const title = (t, yy) => { ctx.fillStyle = '#8c2f42'; ctx.font = '700 20px Georgia, serif'; ctx.fillText(t, 78, yy); ctx.strokeStyle = '#c9954a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(78, yy + 12); ctx.lineTo(W - 88, yy + 12); ctx.stroke(); }; title('To your account', head + 20); if (liesY) title('Explanations given', liesY + 8);
  const n = plan.length, at = done * (n + 1); plan.forEach((p, i) => { const d = Math.max(0, Math.min(1, at - i)); if (!d) return; write(ctx, p.text, p.x, p.y, p.size || size, { done: d, color: p.color || INKS }); if (p.n && d > 0.95) { const e = p.x + handWidth(p.text, p.size || size) + 26; ctx.fillStyle = '#b9a48a'; for (let x = W - 142; x > e; x -= 12) { ctx.beginPath(); ctx.arc(x, p.y - 2, 1.5, 0, TAU); ctx.fill(); } write(ctx, p.n, W - 92, p.y, p.size || size, { align: 'right', color: INKS }); } });
  if (at > n - 1) { ctx.strokeStyle = '#8c2f42'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(78, total - 16); ctx.lineTo(W - 88, total - 16); ctx.moveTo(78, total - 11); ctx.lineTo(W - 88, total - 11); ctx.stroke(); const words = elephants ? `Total: elephants, ${elephants}` : 'Total: no elephant was seen'; write(ctx, words, 78, total + 48, 23, { color: '#a3283a', weight: 1.1 });
    ctx.save(); ctx.translate(W - 190, H - 92); ctx.rotate(-0.2); ctx.globalAlpha = 0.75; ctx.strokeStyle = '#3f7f8c'; ctx.lineWidth = 5; rr(ctx, -128, -32, 256, 64, 9); ctx.stroke(); ctx.fillStyle = '#3f7f8c'; ctx.font = '900 24px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText(elephants ? 'PAID, SADLY' : 'PAID, SOMEHOW', 0, 9); ctx.textAlign = 'left'; ctx.globalAlpha = 1; ctx.restore(); }
  return H;
}
// Tonight's lines, on a slip pushed under the door.
export function drawSlipBill(ctx, W, g, night, done) {
  const items = rows(g, { night }), list = items.length ? items : [{ text: 'Nothing tonight. How?', n: '' }], size = slipSize(list, W), H = slipHeight(g, night, W); paper(ctx, 2, 2, W - 12, H - 12); crest(ctx, W / 2 - 4, 46, 0.6); ctx.textAlign = 'center'; ctx.fillStyle = '#7a5a4a'; ctx.font = '600 13px Georgia, serif'; ctx.fillText('ROOM 402: ADDED TO YOUR BILL', W / 2 - 4, 84); ctx.textAlign = 'left';
  const at = done * list.length; list.forEach((b, i) => { const d = Math.max(0, Math.min(1, at - i)), y = 126 + i * size * 2.9; if (!d) return; write(ctx, b.text, 34, y, size, { done: d, color: b.loud ? '#a3283a' : INKS }); if (b.n && d > 0.95) write(ctx, b.n, W - 44, y, size, { align: 'right', color: INKS }); }); return H;
}
// As large as it can be with the longest line still clear of its number.
const slipSize = (list, W) => Math.min(16, ...list.map((b) => (W - 34 - 44 - (b.n ? 24 + handWidth(b.n, 16) : 0)) / handWidth(b.text, 1)));
export const slipHeight = (g, night, W) => { const list = rows(g, { night }); return Math.round(104 + Math.max(1, list.length) * slipSize(list, W) * 2.9 + 40); };
