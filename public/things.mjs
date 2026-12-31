// Everything that can be carried, worn, tripped over or dragged home.
import { INK, LEASH, TAU, at, box, finish, hash, limb, oval, poly, soft, star, stroke, words } from './pen.mjs';

const BRASS = '#f2b632', WHITE = '#fffaf0', STEEL = '#b9c2dc';
const SAUSAGE = '#c9543f';
function sausage(g, x, y, turn = 0, k = 1) { at(g, x, y, () => { soft(g, [-0.13, -0.045, 0.13, -0.045, 0.15, 0, 0.13, 0.05, -0.13, 0.05, -0.15, 0], SAUSAGE, 0.024); stroke(g, [-0.07, -0.022, 0.05, -0.022], 0.018, '#f0967c'); }, turn, k); }
export function bloom(g, x, y, r, col) { for (let i = 0; i < 5; i++) oval(g, x + Math.cos((i / 5) * TAU) * r * 0.62, y + Math.sin((i / 5) * TAU) * r * 0.62, r * 0.5, r * 0.5, col, 0.012); oval(g, x, y, r * 0.38, r * 0.38, BRASS, 0); }

// Held at the middle, roughly half a metre long.
const ITEM = {
  slipper(g) { soft(g, [-0.24, 0.02, -0.2, -0.1, 0, -0.13, 0.17, -0.09, 0.26, 0.02, 0.24, 0.1, -0.2, 0.1], '#e0567e', 0.03); soft(g, [-0.2, -0.03, -0.16, -0.09, -0.02, -0.1, 0.01, -0.03, -0.1, 0.01], '#8f2850', 0.02); oval(g, 0.12, -0.1, 0.05, 0.05, WHITE, 0.02); },
  trumpet(g) { limb(g, -0.3, 0, 0.16, 0, 0.045, BRASS); g.beginPath(); g.ellipse(-0.03, 0.045, 0.12, 0.065, 0, 0, TAU); finish(g, null, 0.05); g.strokeStyle = BRASS; g.lineWidth = 0.026; g.stroke(); poly(g, [0.12, -0.03, 0.34, -0.13, 0.34, 0.13, 0.12, 0.03], BRASS, 0.026); oval(g, 0.34, 0, 0.04, 0.13, '#c98a1e', 0.026); for (const x of [-0.1, -0.03, 0.04]) limb(g, x, -0.09, x, -0.02, 0.022, WHITE, null, 0.016); },
  baguette(g) { soft(g, [-0.27, -0.03, -0.2, -0.08, 0.22, -0.07, 0.3, -0.02, 0.29, 0.06, 0.2, 0.08, -0.22, 0.08, -0.28, 0.05], '#dd9b49', 0.03); for (const x of [-0.14, -0.02, 0.1]) stroke(g, [x - 0.03, 0.03, x + 0.04, -0.04], 0.026, '#fbe0aa'); oval(g, -0.27, 0.01, 0.03, 0.055, '#fff0cc', 0.02); },
  cone(g) { at(g, 0, 0.1, () => { poly(g, [-0.2, 0, 0.2, 0, 0.2, 0.05, -0.2, 0.05], '#e2521d', 0.026); poly(g, [-0.14, 0, -0.04, -0.36, 0.04, -0.36, 0.14, 0], '#ff7a2e', 0.028); poly(g, [-0.103, -0.13, -0.068, -0.25, 0.068, -0.25, 0.103, -0.13], WHITE, 0.018); }, 0); },
  sausages(g, t) { for (let i = 0; i < 5; i++) { const a = -0.36 + i * 0.18; sausage(g, a, 0.03 + (2 - Math.abs(i - 2)) * -0.03 + Math.sin(t * 6 + i) * 0.015 + (Math.abs(i - 2) ** 2) * 0.05, (i - 2) * 0.42, 0.72); } },
  bouquet(g) { poly(g, [-0.02, 0.2, -0.13, -0.02, 0.13, -0.02], '#7fbf7a', 0.026); [[-0.1, -0.07, '#ff9ab6'], [0.09, -0.08, '#ffffff'], [0, -0.15, '#ff6f91'], [0.01, -0.03, '#ffd1dc'], [-0.17, -0.01, '#ffffff'], [0.17, 0, '#ff9ab6']].forEach(([x, y, c]) => bloom(g, x, y, 0.085, c)); stroke(g, [-0.02, 0.14, -0.1, 0.24, -0.02, 0.17, 0.07, 0.25], 0.024, WHITE); },
  hat(g) { oval(g, 0, 0.07, 0.25, 0.055, '#3a3566', 0.026); soft(g, [-0.16, 0.08, -0.17, -0.13, 0, -0.19, 0.17, -0.13, 0.16, 0.08], '#4a4480', 0.026); stroke(g, [-0.145, 0.035, 0, 0.06, 0.145, 0.035], 0.045, LEASH); },
  teapot(g) { g.beginPath(); g.ellipse(-0.2, 0, 0.09, 0.09, 0, 0, TAU); finish(g, null, 0.07); g.strokeStyle = '#4fa3a8'; g.lineWidth = 0.034; g.stroke(); poly(g, [0.12, 0.05, 0.3, -0.11, 0.34, -0.08, 0.17, 0.12], '#4fa3a8', 0.026); soft(g, [-0.2, 0.02, -0.15, -0.15, 0.15, -0.15, 0.2, 0.02, 0.13, 0.17, -0.13, 0.17], '#66bfc0', 0.028); oval(g, 0, -0.13, 0.11, 0.032, '#4fa3a8', 0.022); oval(g, 0, -0.18, 0.03, 0.03, WHITE, 0.02); bloom(g, 0, 0.03, 0.06, WHITE); },
  gnome(g) { soft(g, [-0.13, 0.25, -0.12, 0.05, 0.12, 0.05, 0.13, 0.25], '#4177c4', 0.026); oval(g, 0, 0, 0.1, 0.1, '#ffc9a3', 0.024); soft(g, [-0.11, 0, 0, 0.03, 0.11, 0, 0.07, 0.16, 0, 0.21, -0.07, 0.16], WHITE, 0.02); poly(g, [-0.13, -0.03, 0.03, -0.35, 0.13, -0.03], LEASH, 0.026); oval(g, 0, 0.01, 0.03, 0.025, '#ff9c84', 0.012); oval(g, -0.045, -0.015, 0.012, 0.014, INK, 0); oval(g, 0.045, -0.015, 0.012, 0.014, INK, 0); },
  clock(g, t) { const j = Math.sin(t * 40) * 0.008; oval(g, -0.11 + j, -0.14, 0.07, 0.055, BRASS, 0.024, -0.5); oval(g, 0.11 + j, -0.14, 0.07, 0.055, BRASS, 0.024, 0.5); limb(g, -0.1, 0.14, -0.14, 0.2, 0.03, INK, null, 0); limb(g, 0.1, 0.14, 0.14, 0.2, 0.03, INK, null, 0); oval(g, j, 0.02, 0.17, 0.17, LEASH, 0.028); oval(g, j, 0.02, 0.125, 0.125, WHITE, 0.018); stroke(g, [j, -0.06, j, 0.02, 0.06 + j, 0.05], 0.022); },
  bone(g) { for (const [x, y] of [[-0.24, -0.05], [-0.24, 0.06], [0.24, -0.05], [0.24, 0.06]]) oval(g, x, y, 0.075, 0.07, WHITE, 0.028); limb(g, -0.2, 0, 0.2, 0, 0.1, WHITE); for (const x of [-0.22, 0.22]) oval(g, x, 0, 0.06, 0.05, WHITE, 0); },
  cake(g) { poly(g, [-0.2, -0.06, 0.2, -0.06, 0.2, 0.14, -0.2, 0.14], '#ffe9c4', 0.028); box(g, -0.2, 0.02, 0.4, 0.04, '#ff8fa8', 0.01); soft(g, [-0.23, -0.03, -0.2, -0.13, 0.2, -0.13, 0.23, -0.03, 0.12, 0, 0.05, -0.04, -0.06, 0.01, -0.14, -0.04], WHITE, 0.026); oval(g, 0, -0.16, 0.045, 0.045, LEASH, 0.02); },
  menu(g) { poly(g, [-0.17, -0.2, 0.17, -0.22, 0.19, 0.2, -0.15, 0.22], '#7a2f4b', 0.028); words(g, 'MENU', 0.01, -0.1, 0.1, '#ffe6bd'); for (const y of [0, 0.06, 0.12]) stroke(g, [-0.09, y, 0.11, y - 0.01], 0.014, '#ffe6bd'); },
  wig(g) { for (const [x, y, r] of [[-0.18, 0.08, 0.09], [0.18, 0.08, 0.09], [-0.15, -0.05, 0.11], [0.15, -0.05, 0.11], [0, -0.1, 0.14], [0, 0.03, 0.13]]) { oval(g, x, y, r, r, '#f7e08a', 0.026); g.beginPath(); g.ellipse(x, y, r * 0.5, r * 0.5, 0, 0.4, 4.6); finish(g, null, 0.02, '#c99a2c'); } },
  duck(g) { soft(g, [-0.26, -0.04, -0.12, 0.02, 0.06, 0.01, 0.22, 0.05, 0.16, 0.18, -0.12, 0.19, -0.23, 0.1], '#ffd23f', 0.028); oval(g, 0.09, -0.09, 0.115, 0.11, '#ffd23f', 0.028); soft(g, [0.18, -0.1, 0.32, -0.1, 0.3, -0.04, 0.18, -0.04], '#ff7a2e', 0.022); oval(g, 0.115, -0.12, 0.018, 0.02, INK, 0); soft(g, [-0.13, 0.06, 0.05, 0.05, 0.02, 0.13, -0.08, 0.14], '#ffe27a', 0.02); },
  stick(g) { limb(g, -0.42, 0.03, 0.42, -0.02, 0.05, '#8a5a3a', [0, -0.05]); limb(g, 0.12, -0.02, 0.24, -0.16, 0.032, '#8a5a3a'); soft(g, [0.22, -0.16, 0.26, -0.25, 0.35, -0.24, 0.3, -0.15], '#7fbf7a', 0.02); },
};
export const DRAWN = Object.keys(ITEM);
export function drawItem(g, kind, t = 0) { ITEM[kind]?.(g, t); }

function checks(g, x, y, w, h, n = 5) { g.beginPath(); for (let i = 0; i < n; i++) g.rect(x + (w * (i + 0.25)) / n, y, w / n / 2, h); g.fillStyle = 'rgba(238,42,69,.62)'; g.fill(); g.beginPath(); const m = Math.max(2, Math.round((n * h) / w)); for (let i = 0; i < m; i++) g.rect(x, y + (h * (i + 0.25)) / m, w, h / m / 2); g.fill(); }
export const drawWorn = {
  head(g, kind, t = 0) {
    if (kind === 'hat') at(g, 0, -0.05, () => ITEM.hat(g), -0.12, 1.25);
    if (kind === 'cone') at(g, 0, -0.06, () => ITEM.cone(g), 0.12, 1.2);
    if (kind === 'lampshade') { poly(g, [-0.14, -0.3, 0.14, -0.3, 0.29, 0.08, -0.29, 0.08], '#ffd98a', 0.034); stroke(g, [-0.16, -0.24, 0.16, -0.24], 0.022, '#e08a3a'); g.beginPath(); for (let i = 0; i < 8; i++) { const x = -0.27 + i * 0.077; g.moveTo(x, 0.09); g.lineTo(x, 0.16); } finish(g, null, 0.026, '#e08a3a'); }
    if (kind === 'veil') { soft(g, [-0.3, 0.42, -0.24, 0.0, 0, -0.14, 0.24, 0.0, 0.3, 0.42, 0.15, 0.34, 0, 0.46, -0.15, 0.34], 'rgba(255,255,255,.62)', 0.024); for (let i = -2; i <= 2; i++) bloom(g, i * 0.085, -0.05 + Math.abs(i) * 0.03, 0.06, i % 2 ? '#ff9ab6' : WHITE); }
    if (kind === 'pigeon') at(g, 0, 0.03, () => drawPigeon(g, { face: 1, t, grey: 0 }), 0, 1.15);
  },
  back(g, d, side, { rump, chest }) {
    const kind = d.worn.back;
    if (!kind || d.pose === 'roll') return;
    const a = side(-0.52, 0, rump + 0.3), b = side(0.24, 0, chest + 0.32), L = b.x - a.x, low = 0.6, w = Math.max(0.42, Math.abs(L) * 0.5 + 0.26), mx = (a.x + b.x) / 2, sway = Math.sin(d.stride * 5.8) * 0.03;
    const x0 = mx - w, x1 = mx + w, yl = (L >= 0 ? a.y : b.y) + 0.02, yr = (L >= 0 ? b.y : a.y) + 0.02, my = Math.min(yl, yr) - 0.1, pts = [x0, yl, mx, my, x1, yr, x1 + 0.05 + sway, yr + low, mx + w * 0.5 + sway, (yl + yr) / 2 + low - 0.1, mx + sway, (yl + yr) / 2 + low + 0.08, mx - w * 0.5 + sway, (yl + yr) / 2 + low - 0.1, x0 - 0.05 + sway, yl + low];
    soft(g, pts, kind === 'cloth' ? WHITE : '#5f9e7c', 0);
    g.save(); g.clip();
    if (kind === 'cloth') checks(g, x0 - 0.1, my, w * 2 + 0.2, low + 0.4, 6); else { for (let i = 0; i < 6; i++) stroke(g, [x0 + 0.1 + i * 0.16, my, x0 + 0.1 + i * 0.16, my + 1], 0.03, '#4a8265'); for (let i = 0; i < 3; i++) oval(g, mx, my + 0.24 + i * 0.16, 0.035, 0.035, BRASS, 0.016); }
    g.restore();
    soft(g, pts, null, 0.034);
  },
  neck(g, d, side, { f, z }) {
    const kind = d.worn.neck, n = 7;
    if (!kind) { const pts = []; for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, p = side(f + (Math.sin(d.h) < 0 ? -0.1 : 0.12) * Math.sin(a), Math.cos(a) * 0.37, z + 0.06 - Math.sin(a) * 0.24); pts.push(p.x, p.y); } stroke(g, pts, 0.15); stroke(g, pts, 0.09, '#3f6fd0'); }
    for (let i = 0; i < n; i++) { // the half of the ring that faces you
      const a = (i / (n - 1)) * Math.PI, s = Math.sin(d.h), w = Math.cos(a) * 0.36, p = side(f + (s < 0 ? -0.1 : 0.1) * Math.sin(a), w, z - Math.sin(a) * 0.24);
      if (kind === 'sausages') sausage(g, p.x, p.y, (a - Math.PI / 2) * -0.7 * (Math.cos(d.h) < 0 ? -1 : 1), 0.62);
      else if (kind === 'flowers') bloom(g, p.x, p.y, 0.085, ['#ff9ab6', WHITE, '#b48ae0'][i % 3]);
      else if (kind === 'bunting') poly(g, [p.x - 0.06, p.y - 0.04, p.x + 0.06, p.y - 0.04, p.x, p.y + 0.09], ['#4fa3a8', '#ffd23f', LEASH][i % 3], 0.02);
    }
    if (!kind) { const p = side(f + 0.1, 0, z - 0.27); if (Math.sin(d.h) > -0.4) oval(g, p.x, p.y + 0.02, 0.065, 0.065, BRASS, 0.022); }
  },
};

export function drawPigeon(g, b) {
  const f = b.face, up = b.fly && b.fly.t > 0, peck = !up && Math.sin(b.t * 2.2) > 0.45 ? 0.09 : 0, tone = ['#8b93bd', '#a7aecb', '#6f78a6'][b.grey || 0];
  at(g, 0, 0, () => {
    if (!up) { stroke(g, [-0.03, -0.06, -0.03, 0], 0.02, '#e2667a'); stroke(g, [0.04, -0.06, 0.04, 0], 0.02, '#e2667a'); }
    soft(g, [-0.24, -0.1, -0.08, -0.2, 0.08, -0.19, 0.14, -0.12, 0.06, -0.045, -0.08, -0.045], tone, 0.022);
    oval(g, 0.13, -0.24 + peck, 0.058, 0.055, tone, 0.02); stroke(g, [0.1, -0.18 + peck * 0.6, 0.14, -0.17 + peck * 0.6], 0.04, '#58b09c');
    poly(g, [0.18, -0.25 + peck, 0.235, -0.225 + peck, 0.18, -0.21 + peck], '#f2b632', 0.012); oval(g, 0.145, -0.25 + peck, 0.014, 0.014, '#ff7a2e', 0.008);
    if (up) { const w = Math.sin(b.t * 34) * 0.22; soft(g, [-0.1, -0.15, 0.06, -0.15, 0.02, -0.17 - w, -0.12, -0.2 - w * 1.3], '#dfe4f5', 0.02); } else soft(g, [-0.17, -0.12, -0.02, -0.17, 0.05, -0.11, -0.06, -0.075], '#dfe4f5', 0.014);
  }, 0, f, 1);
}

// ---------- street furniture. Drawn standing at 0, 0 ----------
const THING = {
  post(g) { box(g, -0.13, -0.12, 0.26, 0.14, '#33557a', 0.03); limb(g, 0, -0.1, 0, -2.7, 0.09, '#3f6a92'); oval(g, 0, -0.5, 0.085, 0.05, '#33557a', 0.024); limb(g, -0.2, -2.42, 0.2, -2.42, 0.04, '#3f6a92'); poly(g, [-0.1, -2.72, 0.1, -2.72, 0.17, -3.1, -0.17, -3.1], '#ffe79a', 0.03); poly(g, [-0.21, -3.1, 0, -3.28, 0.21, -3.1], '#33557a', 0.03); oval(g, 0, -3.3, 0.035, 0.04, BRASS, 0.02); },
  postbox(g) { box(g, -0.24, -0.1, 0.48, 0.12, INK, 0.02); poly(g, [-0.22, -1.1, 0.22, -1.1, 0.22, -0.08, -0.22, -0.08], '#d8344b', 0.034); soft(g, [-0.27, -1.08, -0.2, -1.28, 0.2, -1.28, 0.27, -1.08], '#ee4a5f', 0.034); box(g, -0.13, -0.96, 0.26, 0.05, INK, 0); box(g, -0.1, -0.78, 0.2, 0.22, WHITE, 0.02); },
  table(g, o) {
    if (o.down) { at(g, 0.1, -0.2, () => { limb(g, 0, 0, 0.62, 0.1, 0.06, '#5d6a9c'); oval(g, 0, 0, 0.12, 0.42, '#c7cfe8', 0.034); limb(g, 0.62, -0.12, 0.62, 0.2, 0.05, '#5d6a9c'); }, 0.1); return; }
    limb(g, 0, -0.62, 0, -0.04, 0.07, '#5d6a9c'); limb(g, -0.2, 0, 0.2, 0, 0.05, '#5d6a9c');
    if (o.cloth) { const p = [-0.46, -0.68, 0.46, -0.68, 0.5, -0.28, 0.3, -0.36, 0.14, -0.24, -0.08, -0.36, -0.26, -0.24, -0.5, -0.34]; poly(g, p, WHITE, 0); g.save(); g.clip(); checks(g, -0.5, -0.7, 1, 0.5, 6); g.restore(); poly(g, p, null, 0.03); }
    oval(g, 0, -0.68, 0.46, 0.2, o.cloth ? WHITE : '#c7cfe8', 0.034);
    if (o.cloth) { g.save(); g.beginPath(); g.ellipse(0, -0.68, 0.44, 0.18, 0, 0, TAU); g.clip(); checks(g, -0.46, -0.88, 0.92, 0.4, 5); g.restore(); }
    if (o.cake > 0) { for (let i = 0; i < o.cake; i++) { const w = 0.32 - i * 0.085, y = -0.72 - i * 0.24; box(g, -w, y - 0.22, w * 2, 0.24, WHITE, 0.028); for (let k = 0; k < 4; k++) oval(g, -w + (w * 2 * (k + 0.5)) / 4, y - 0.19, w / 4.4, 0.05, '#ff9ab6', 0.014); } if (o.cake === 3) { limb(g, -0.05, -1.55, -0.05, -1.45, 0.05, INK, null, 0); limb(g, 0.05, -1.55, 0.05, -1.45, 0.06, WHITE, null, 0.014); } } else if (!o.bare) {
      oval(g, -0.16, -0.7, 0.12, 0.055, WHITE, 0.02); if (o.food) limb(g, -0.25, -0.74, -0.06, -0.77, 0.07, '#dd9b49', null, 0.02);
      box(g, 0.1, -0.86, 0.09, 0.14, '#ffb14a', 0.02); limb(g, 0.29, -0.7, 0.29, -0.98, 0.07, '#4d8a63', null, 0.02); limb(g, 0.29, -0.98, 0.29, -1.08, 0.03, '#4d8a63', null, 0.02);
    }
  },
  chair(g, o) { at(g, 0, 0, () => { for (const x of [-0.16, 0.16]) limb(g, x, -0.4, x * 1.15, 0, 0.035, '#d9843b', null, 0.024); soft(g, [-0.22, -0.46, 0.22, -0.46, 0.22, -0.34, -0.22, -0.34], '#f2a65a', 0.028); limb(g, -0.18, -0.42, -0.2, -0.92, 0.04, '#d9843b', null, 0.024); limb(g, 0.02, -0.42, 0, -0.92, 0.04, '#d9843b', null, 0.024); limb(g, -0.22, -0.9, 0.02, -0.9, 0.09, '#f2a65a', null, 0.024); limb(g, -0.18, -0.68, 0, -0.68, 0.04, '#f2a65a', null, 0.02); }, o.hook !== undefined ? Math.sin(o.turn) * 0.9 : 0, o.turn < 0 && o.hook === undefined ? -1 : 1, 1); },
  cone(g, o) { at(g, 0, -0.06, () => ITEM.cone(g), o.hook !== undefined ? Math.sin(o.turn) * 1.3 : 0, 1.35); },
  bin(g, o) { at(g, 0, 0, () => { poly(g, [-0.24, -0.7, 0.24, -0.7, 0.19, 0, -0.19, 0], '#7f8db8', 0.034); for (const x of [-0.12, 0, 0.12]) stroke(g, [x, -0.62, x * 0.85, -0.07], 0.022, '#5d6a9c'); oval(g, 0, -0.7, 0.27, 0.08, '#9ba8cf', 0.032); oval(g, 0, -0.76, 0.06, 0.035, STEEL, 0.022); }, o.hook !== undefined ? Math.sin(o.turn) * 1.2 : 0); },
  board(g, o) { at(g, 0, 0, () => { limb(g, 0.16, -0.7, 0.26, -0.02, 0.05, '#a8653a'); poly(g, [-0.25, -0.86, 0.22, -0.86, 0.26, -0.06, -0.29, -0.06], '#a8653a', 0.034); poly(g, [-0.2, -0.8, 0.17, -0.8, 0.2, -0.16, -0.23, -0.16], '#2f3f4f', 0.02); words(g, 'SOUP', -0.02, -0.66, 0.13, '#ffe6bd'); words(g, 'again', -0.02, -0.48, 0.11, '#ffb3c1'); stroke(g, [-0.13, -0.34, 0.1, -0.34], 0.018, '#fff'); stroke(g, [-0.13, -0.26, 0.05, -0.26], 0.018, '#fff'); }, o.hook !== undefined ? Math.sin(o.turn) * 1.2 : 0); },
  pot(g) { for (let i = 0; i < 6; i++) oval(g, Math.cos(i) * 0.17, -0.62 + Math.sin(i * 2) * 0.13, 0.17, 0.16, i % 2 ? '#4f9a72' : '#6ab587', 0.026); for (let i = 0; i < 4; i++) bloom(g, -0.18 + i * 0.12, -0.66 + (i % 2) * 0.14, 0.06, '#ff6f91'); poly(g, [-0.24, -0.42, 0.24, -0.42, 0.18, 0, -0.18, 0], '#cf6e4c', 0.032); },
  bench(g, o) { if (o.ghost) return; at(g, 0.3, 0, () => { for (const x of [-0.62, 0.62]) limb(g, x, -0.36, x, 0, 0.06, '#33557a'); for (const y of [-0.86, -0.7, -0.54]) limb(g, -0.72, y, 0.72, y, 0.08, '#5fae9a'); limb(g, -0.76, -0.38, 0.76, -0.38, 0.12, '#74c4ae'); }); },
  stall(g, o) {
    box(g, -1.15, -0.85, 2.3, 0.86, '#b9535c', 0.036); for (let i = 0; i < 6; i++) box(g, -1.08 + i * 0.37, -0.75, 0.3, 0.68, '#cb6a70', 0.016); box(g, -1.22, -0.95, 2.44, 0.13, '#f3dcb8', 0.034);
    for (const x of [-1.1, 1.1]) limb(g, x, -0.95, x, -2.12, 0.06, WHITE);
    for (let i = 0; i < 9; i++) poly(g, [-1.35 + i * 0.3, -2.12, -1.05 + i * 0.3, -2.12, -1.02 + i * 0.3 - (i - 4) * 0.02, -1.72, -1.2 + i * 0.3, -1.64, -1.38 + i * 0.3, -1.72], i % 2 ? WHITE : LEASH, 0.028);
    poly(g, [-1.35, -2.12, 1.35, -2.12, 1.1, -2.42, -1.1, -2.42], '#d8344b', 0.034); words(g, 'SAUSAGES', 0, -2.26, 0.2, WHITE);
    for (let i = 0; i < (o.sausages || 0); i++) { const x = -0.87 + i * 0.25; sausage(g, x, -1.42 + Math.abs(Math.sin(i * 1.57)) * 0.1, i % 2 ? 0.7 : -0.7, 0.95); }
    if (o.sausages > 1) stroke(g, [-1, -1.55, -0.87 + (o.sausages - 1) * 0.25, -1.55], 0.02, '#8a5a3a'); if (!o.sausages) words(g, 'sold out', 0, -1.35, 0.17, INK);
  },
  block() {},
};
export function drawThing(g, o) { THING[o.kind]?.(g, o); }
export { ITEM as items, sausage, star, hash };
