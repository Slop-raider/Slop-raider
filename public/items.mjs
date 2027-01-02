// Things that can be put on an elephant.
import { INK, box, poly, rr } from './room.mjs';
const TAU = Math.PI * 2;
// slot: where it sits. theme: what she can pass for in it. tall: how much hat room it takes up.
export const KINDS = {
  lampshade: { name: 'Lampshade', slot: 'head', theme: 'lamp', tall: 92, full: true },
  bedspread: { name: 'Bedspread', slot: 'drape', theme: 'sofa' },
  rug: { name: 'Rug', slot: 'drape', theme: 'sofa' },
  curtain: { name: 'Curtain', slot: 'drape', theme: 'guest' },
  cushion: { name: 'Mustard cushion', slot: 'back', theme: 'sofa', color: '#e0a03f' },
  cushion2: { name: 'Teal cushion', slot: 'back', theme: 'sofa', color: '#4f8a86' },
  hat: { name: 'Your good hat', slot: 'head', theme: 'guest', tall: 38 },
  towel: { name: 'Towel', slot: 'head', theme: 'guest', tall: 50 },
  cap: { name: 'Shower cap', slot: 'head', theme: 'guest', tall: 42 },
  glasses: { name: 'Dark glasses', slot: 'face', theme: 'guest' },
  frame: { name: 'Picture frame', slot: 'frame', theme: 'picture' },
  sign: { name: '“No pets” sign', slot: 'neck', theme: 'sign' },
  cloche: { name: 'Silver dish cover', slot: 'head', theme: 'statue', tall: 78, full: true },
  napkin: { name: 'Napkin', slot: 'neck', theme: 'guest' },
  doily: { name: 'Doily', slot: 'head', theme: 'statue', tall: 10 },
  veil: { name: 'Somebody’s veil', slot: 'head', theme: 'guest', tall: 16 },
  tophat: { name: 'Top hat', slot: 'head', theme: 'guest', tall: 66 },
  bouquet: { name: 'Bouquet', slot: 'trunk', theme: 'guest' },
  shawl: { name: 'Auntie’s shawl', slot: 'back', theme: 'guest' },
  coat: { name: 'Coat', slot: 'coat', theme: 'coats' },
  stick: { name: 'Bit of bed', slot: 'back', theme: 'coats' },
};
export const COATS = ['#3c4f7c', '#a8433f', '#d3a24c', '#4f7f5c', '#7b4b86', '#c76f4f', '#2f3a48', '#b98aa8', '#6e8ba6', '#8c6a46'];
export const CLOTH = { bedspread: ['#3f7f8c', '#f2cf85', '#2f6170', '#5fa0a8'], rug: ['#a8433f', '#f2cf85', '#7e2f38', '#d06a55'], curtain: ['#7a4a8c', '#e3b767', '#4b2a63', '#a074b4'] };

const circle = (ctx, x, y, r, line = true) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); if (line) ctx.stroke(); };

// Each is drawn round the point it is held or worn by.
export function drawItem(ctx, it, { lit = 0 } = {}) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  switch (it.kind) {
    case 'lampshade': {
      if (lit) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 240); g.addColorStop(0, `rgba(255,226,140,${0.75 * lit})`); g.addColorStop(1, 'rgba(255,220,130,0)'); ctx.fillStyle = g; ctx.fillRect(-240, -240, 480, 480); }
      ctx.beginPath(); ctx.moveTo(-46, -66); ctx.quadraticCurveTo(0, -76, 46, -66); ctx.quadraticCurveTo(66, 6, 106, 58); ctx.quadraticCurveTo(0, 84, -106, 58); ctx.quadraticCurveTo(-66, 6, -46, -66); ctx.closePath();
      const g = ctx.createLinearGradient(-100, 0, 100, 0); g.addColorStop(0, '#d98f4a'); g.addColorStop(0.4, lit ? '#fff0a8' : '#ffdc8e'); g.addColorStop(1, '#e0974e'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(160,84,44,.4)'; ctx.lineWidth = 3; for (const o of [-0.62, -0.3, 0.02, 0.34, 0.66]) { ctx.beginPath(); ctx.moveTo(o * 46, -70); ctx.quadraticCurveTo(o * 64, 6, o * 104, 69); ctx.stroke(); }
      ctx.fillStyle = '#b6443f'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; for (let i = -7; i <= 7; i++) circle(ctx, i * 14.4, 77 - i * i * 0.26, 6.5);
      break; }
    case 'cushion': case 'cushion2':
      ctx.beginPath(); ctx.moveTo(-40, -32); ctx.quadraticCurveTo(0, -24, 40, -32); ctx.quadraticCurveTo(32, 0, 40, 32); ctx.quadraticCurveTo(0, 25, -40, 32); ctx.quadraticCurveTo(-32, 0, -40, -32); ctx.closePath(); ctx.fillStyle = KINDS[it.kind].color; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff3dc'; ctx.lineWidth = 2.5; for (const [a, b] of [[-40, -32], [40, -32], [40, 32], [-40, 32]]) circle(ctx, a, b, 6);
      ctx.strokeStyle = 'rgba(255,245,220,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, -14); ctx.lineTo(20, 0); ctx.lineTo(0, 14); ctx.closePath(); ctx.stroke(); break;
    case 'hat':
      ctx.beginPath(); ctx.ellipse(0, 4, 58, 13, 0, 0, TAU); ctx.fillStyle = '#7a4a35'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-35, 2); ctx.bezierCurveTo(-38, -52, -12, -46, 0, -36); ctx.bezierCurveTo(12, -46, 38, -52, 35, 2); ctx.quadraticCurveTo(0, 14, -35, 2); ctx.closePath(); ctx.fillStyle = '#95603f'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#c0453f'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-34, -6); ctx.quadraticCurveTo(0, 6, 34, -6); ctx.stroke(); ctx.fillStyle = '#4f8a86'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(28, -4); ctx.quadraticCurveTo(36, -44, 56, -52); ctx.quadraticCurveTo(52, -20, 34, -2); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'tophat':
      ctx.beginPath(); ctx.ellipse(0, 4, 54, 12, 0, 0, TAU); ctx.fillStyle = '#2f2740'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-34, 2); ctx.quadraticCurveTo(-30, -40, -38, -74); ctx.quadraticCurveTo(0, -84, 38, -74); ctx.quadraticCurveTo(30, -40, 34, 2); ctx.quadraticCurveTo(0, 12, -34, 2); ctx.closePath(); ctx.fillStyle = '#3b3250'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#d9a95a'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-32, -8); ctx.quadraticCurveTo(0, 2, 32, -8); ctx.stroke(); break;
    case 'towel':
      ctx.fillStyle = '#fff6ea'; ctx.beginPath(); ctx.moveTo(-56, 12); ctx.bezierCurveTo(-68, -40, -26, -66, 6, -58); ctx.bezierCurveTo(44, -60, 66, -26, 54, 12); ctx.quadraticCurveTo(0, 26, -56, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-52, 4); ctx.quadraticCurveTo(0, -12, 26, -52); ctx.moveTo(-34, -40); ctx.quadraticCurveTo(10, -30, 52, 4); ctx.stroke();
      ctx.strokeStyle = '#6fa7a0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-50, -6); ctx.quadraticCurveTo(-6, -18, 18, -48); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(6, -60, 18, 13, 0.3, 0, TAU); ctx.fill(); ctx.stroke(); break;
    case 'cap':
      ctx.beginPath(); ctx.moveTo(-58, 8); ctx.bezierCurveTo(-66, -62, 66, -62, 58, 8); for (let i = 0; i < 8; i++) ctx.quadraticCurveTo(50 - i * 14.5, 24, 43.5 - i * 14.5, 8); ctx.closePath(); ctx.fillStyle = '#f4a0ba'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff2f4'; for (const [a, b] of [[-34, -18], [-8, -34], [22, -26], [40, -6], [4, -8], [-20, 0]]) circle(ctx, a, b, 5.5, false); break;
    case 'glasses':
      ctx.lineWidth = 6; for (const o of [-17, 21]) { ctx.fillStyle = 'rgba(44,32,60,.92)'; ctx.beginPath(); ctx.ellipse(o, 0, 18, 16, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(o - 5, -6, 5, 3, -0.6, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.moveTo(-34, -2); ctx.lineTo(-54, -8); ctx.stroke(); break;
    case 'frame':
      if (it.picture) { ctx.fillStyle = '#3f4f4a'; ctx.fillRect(-84, -94, 168, 188); founder(ctx); }
      ctx.lineWidth = 24; ctx.strokeStyle = INK; rr(ctx, -84, -94, 168, 188, 8); ctx.stroke(); ctx.lineWidth = 16; ctx.strokeStyle = '#dcaa52'; ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#a8722f'; ctx.stroke(); ctx.fillStyle = '#f2cf85'; ctx.strokeStyle = INK; for (const [a, b] of [[-84, -94], [84, -94], [-84, 94], [84, 94]]) circle(ctx, a, b, 13); break;
    case 'sign':
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, -24); ctx.lineTo(0, -48); ctx.lineTo(30, -24); ctx.stroke(); box(ctx, -52, -26, 104, 54, 5, '#fff6df', 4.5); ctx.fillStyle = '#b6352f'; ctx.font = '900 22px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillText('NO', 0, -3); ctx.fillText('PETS', 0, 20); ctx.textAlign = 'left'; break;
    case 'cloche': {
      ctx.beginPath(); ctx.moveTo(-94, 34); ctx.bezierCurveTo(-100, -86, 100, -86, 94, 34); ctx.closePath(); const g = ctx.createLinearGradient(-80, -40, 80, 30); g.addColorStop(0, '#f7f7fb'); g.addColorStop(0.35, '#b9bccc'); g.addColorStop(0.5, '#eef0f6'); g.addColorStop(1, '#8c8fa6'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 4.5; ctx.stroke();
      box(ctx, -106, 30, 212, 14, 6, '#d5d7e2', 4); ctx.fillStyle = '#e3b767'; circle(ctx, 0, -66, 11); break; }
    case 'napkin': poly(ctx, [[-36, -24], [36, -24], [30, 24], [0, 54], [-30, 24]], '#fffdf6', 4); ctx.strokeStyle = 'rgba(190,80,90,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-27, -14); ctx.lineTo(-22, 20); ctx.lineTo(0, 42); ctx.lineTo(22, 20); ctx.lineTo(27, -14); ctx.stroke(); break;
    case 'doily': ctx.fillStyle = '#fffdf6'; ctx.lineWidth = 2.5; for (let i = 0; i < 12; i++) circle(ctx, Math.cos((i / 12) * TAU) * 48, Math.sin((i / 12) * TAU) * 15, 9); ctx.beginPath(); ctx.ellipse(0, 0, 50, 17, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(150,120,160,.7)'; for (const r of [34, 18]) { ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.3, 0, 0, TAU); ctx.stroke(); } break;
    case 'veil':
      ctx.beginPath(); ctx.moveTo(-40, -4); ctx.bezierCurveTo(-80, 30, -96, 90, -88, 132); for (let i = 0; i < 6; i++) ctx.quadraticCurveTo(-73 + i * 29, 146, -88 + (i + 1) * 29, 130); ctx.bezierCurveTo(92, 90, 76, 24, 40, -4); ctx.closePath(); ctx.fillStyle = 'rgba(255,250,252,.84)'; ctx.fill(); ctx.strokeStyle = 'rgba(90,70,110,.7)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#f4a0ba'; ctx.strokeStyle = INK; for (const o of [-36, -18, 0, 18, 36]) circle(ctx, o, -6 - (36 - Math.abs(o)) * 0.16, 9); break;
    case 'bouquet':
      ctx.strokeStyle = '#4f7d52'; ctx.lineWidth = 5; for (const o of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(o, -16); ctx.stroke(); } ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
      for (const [a, b, c] of [[-18, -18, '#f4a0ba'], [16, -18, '#fff6ea'], [0, -32, '#e0574f'], [-4, -8, '#fff6ea'], [26, -2, '#f4a0ba'], [-26, 0, '#e0574f']]) { ctx.fillStyle = c; circle(ctx, a, b, 12); ctx.beginPath(); ctx.arc(a, b, 5, 0.4, 4); ctx.stroke(); } break;
    case 'shawl':
      ctx.beginPath(); ctx.moveTo(-64, -18); ctx.quadraticCurveTo(0, -34, 64, -18); ctx.quadraticCurveTo(44, 18, 0, 50); ctx.quadraticCurveTo(-44, 18, -64, -18); ctx.closePath();
      ctx.fillStyle = '#9c4260'; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f2cf85'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-50, -10); ctx.quadraticCurveTo(0, 26, 50, -10); ctx.moveTo(-36, -15); ctx.quadraticCurveTo(0, 8, 36, -15); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; for (let i = -5; i <= 5; i++) { const fx = i * 11, fy = 46 - Math.abs(i) * 11; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + i * 0.7, fy + 15); ctx.stroke(); }
      ctx.fillStyle = '#e3b767'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; circle(ctx, 0, -18, 8);
      break;
    case 'coat': coat(ctx, it); break;
    case 'stick': ctx.save(); ctx.rotate(0.2); box(ctx, -7, -74, 14, 120, 4, '#a65f41', 4); ctx.fillStyle = '#e3b767'; circle(ctx, 0, -80, 10); ctx.restore(); break;
    default: { // folded cloth, in the hand or on the floor
      const c = CLOTH[it.kind] || CLOTH.bedspread; ctx.beginPath(); ctx.moveTo(-58, 18); ctx.bezierCurveTo(-76, -18, -30, -34, 0, -24); ctx.bezierCurveTo(34, -38, 74, -16, 60, 18); ctx.quadraticCurveTo(0, 34, -58, 18); ctx.closePath(); ctx.fillStyle = c[0]; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = c[1]; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-50, 8); ctx.quadraticCurveTo(0, 22, 52, 8); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, -14); ctx.quadraticCurveTo(0, -4, 34, -16); ctx.stroke(); }
  }
}
function founder(ctx) { // the hotel's founder, who would not have approved
  ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.fillStyle = '#2f2740'; ctx.beginPath(); ctx.moveTo(-60, 90); ctx.quadraticCurveTo(-50, 22, 0, 20); ctx.quadraticCurveTo(50, 22, 60, 90); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f0c6a2'; ctx.beginPath(); ctx.ellipse(0, -16, 30, 38, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#efe9e2'; ctx.beginPath(); ctx.moveTo(-34, -4); ctx.quadraticCurveTo(0, 14, 34, -4); ctx.quadraticCurveTo(26, 46, 0, 50); ctx.quadraticCurveTo(-26, 46, -34, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; circle(ctx, -11, -20, 3, false); circle(ctx, 11, -20, 3, false); ctx.beginPath(); ctx.moveTo(-20, -28); ctx.lineTo(-4, -32); ctx.moveTo(20, -28); ctx.lineTo(4, -32); ctx.moveTo(0, -18); ctx.lineTo(4, -6); ctx.lineTo(-2, -5); ctx.stroke();
}
function coat(ctx, it) {
  ctx.fillStyle = it.color || COATS[0];
  ctx.beginPath(); ctx.moveTo(-16, -12); ctx.quadraticCurveTo(-46, 0, -44, 62); ctx.lineTo(-32, 66); ctx.lineTo(-28, 30); ctx.quadraticCurveTo(-36, 84, -34, 112); ctx.quadraticCurveTo(0, 122, 34, 112); ctx.quadraticCurveTo(36, 84, 28, 30); ctx.lineTo(32, 66); ctx.lineTo(44, 62); ctx.quadraticCurveTo(46, 0, 16, -12); ctx.quadraticCurveTo(0, -4, -16, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = it.fur ? '#f0e2cc' : 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(-18, -14); ctx.quadraticCurveTo(0, 0, 18, -14); ctx.lineTo(8, 32); ctx.lineTo(0, 12); ctx.lineTo(-8, 32); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(0, 114); ctx.stroke(); ctx.fillStyle = '#f2cf85'; for (const y of [44, 64, 84]) circle(ctx, 7, y, 3.5, false);
}

// A cloth thrown over a lump. `top(x)` is where the lump is; the cloth hangs from there to the hem.
export function drawDrape(ctx, kind, x0, x1, top, hem, t) {
  const c = CLOTH[kind] || CLOTH.bedspread, n = 22, P = [];
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; P.push([x, Math.min(hem - 8, top(x))]); }
  const edge = (i) => { const u = i / n; return [x0 + (x1 - x0) * u + (u - 0.5) * 20 + Math.sin(t * 1.4 + i) * 1.5, hem + (i % 2 ? 7 : -5) + Math.sin(i * 1.9) * 4]; };
  const trace = () => { ctx.beginPath(); ctx.moveTo(...P[0]); for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(P[i - 1][0], P[i - 1][1], (P[i - 1][0] + P[i][0]) / 2, (P[i - 1][1] + P[i][1]) / 2); ctx.lineTo(...P[n]); for (let i = n; i >= 0; i--) ctx.lineTo(...edge(i)); ctx.closePath(); };
  let hi = hem - 40; for (const p of P) hi = Math.min(hi, p[1]);
  ctx.save(); ctx.lineJoin = 'round'; trace();
  const g = ctx.createLinearGradient(0, hi, 0, hem); g.addColorStop(0, c[3]); g.addColorStop(0.4, c[0]); g.addColorStop(1, c[2]); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  for (let i = 1; i < n; i += 2) { const e = edge(i), p = P[i]; ctx.strokeStyle = i % 4 === 1 ? 'rgba(20,16,50,.24)' : 'rgba(255,246,220,.2)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p[0], p[1] + 46); ctx.quadraticCurveTo((p[0] + e[0]) / 2 + Math.sin(i) * 5, (p[1] + e[1]) / 2, e[0], e[1]); ctx.stroke(); }
  ctx.fillStyle = c[1]; for (let r = 0; r < 4; r++) for (let i = 1 + (r % 2); i < n; i += 3) { const p = P[i], y = p[1] + 26 + r * 44; if (y > hem - 32) continue; ctx.beginPath(); ctx.moveTo(p[0], y - 8); ctx.lineTo(p[0] + 7, y); ctx.lineTo(p[0], y + 8); ctx.lineTo(p[0] - 7, y); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = c[1]; ctx.lineWidth = 10; ctx.beginPath(); for (let i = 0; i <= n; i++) { const e = edge(i); if (i) ctx.lineTo(e[0], e[1] - 14); else ctx.moveTo(e[0], e[1] - 14); } ctx.stroke(); ctx.restore();
  trace(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.stroke(); ctx.restore();
}
