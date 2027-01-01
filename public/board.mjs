import { INK, dice } from './ink.mjs';
import { picture, signature, sceneHeight } from './cards.mjs';
import { SERIF, SANS } from './booth.mjs';

const CREAM = '#fff3d6';
function wood(p, w, h, fine = false) {
  const rim = fine ? 10 : 18, roll = dice(51);
  p.box(5, 9, w, h, 9, 'rgba(32,13,35,.45)', 0);
  p.box(0, 0, w, h, 9, '#925436', 5);
  p.line(`M6 6 L${w - 6} 6`, '#c38850', 4);
  p.box(rim, rim, w - rim * 2, h - rim * 2, 4, '#c88a55', 3);
  for (let i = 0; i < (fine ? 86 : 440); i++) {
    const x = rim + 5 + roll() * (w - rim * 2 - 10), y = rim + 4 + roll() * (h - rim * 2 - 8);
    p.oval(x, y, (fine ? 1 : 2) + roll() * 2, fine ? 1 : 2, i % 2 ? '#b37648' : '#dc9f68', 0, roll() * 2);
  }
  for (const x of [rim / 2, w - rim / 2]) for (const y of [rim / 2, h - rim / 2]) p.oval(x, y, fine ? 2 : 4, fine ? 2 : 4, '#eca65c', 1.5);
}
function pin(p, x, y, k = 1) {
  p.at(x, y, 0, () => {
    p.oval(5, 10, 12, 6, 'rgba(45,24,46,.38)', 0);
    p.oval(0, 0, 10, 10, '#b33936', 2.7); p.oval(-3, -3, 3.8, 3.8, '#ffb190', 0);
  }, k);
}

function photo(p, v, w, angle, pinned, mini = false) {
  p.at(0, 0, angle, () => {
    p.box(-151, -103, 310, 226, 4, 'rgba(42,19,32,.35)', 0);
    p.box(-155, -113, 310, 226, 4, CREAM, 3);
    const ph = sceneHeight(v);
    p.c.save(); p.c.translate(-144, -100); p.c.scale(288 / 620, 161 / ph);
    picture(p, v, 1.8); p.c.restore();
    if (!mini) {
      const name = signature(v.person);
      p.text(name, 0, 85, name.length > 15 ? 21 : 24, '#63313a', { face: SERIF, italic: true });
    } else {
      p.line('M-122 79 L40 79 M-122 94 L-58 94', '#886d62', 6);
      p.oval(112, 84, 16, 16, '#6d9993', 0);
    }
    if (pinned) pin(p, 0, -104, mini ? 2.6 : 1.5);
  }, w / 310);
}

// This little version is painted once into the window frame.
export function boardBox(L) {
  const w = L.tall ? 208 : 240;
  return { x: L.win[0] - 8, y: 58, w, h: w * 0.66 };
}
export function besideWindow(p, L, pins) {
  const { x, y, w } = boardBox(L);
  p.at(x, y, -0.035, () => {
    const hook = L.tall ? -15 : -42;
    p.line(`M36 8 L108 ${hook} L198 8`, '#e3b976', 4, 2);
    p.oval(108, hook, 5, 5, '#d5a460', 2);
    wood(p, 240, 158, true);
    if (!pins.length) {
      p.at(118, 70, -0.12, () => {
        p.box(-56, -34, 112, 68, 3, CREAM, 3);
        p.line('M-54 32 L-8 -4 M54 32 L8 -4', '#b18772', 3);
        p.d('M-55 -33 L0 10 L55 -33 Z', '#f4ddb6', 3);
        p.oval(0, 4, 11, 11, '#b63e32', 2);
        pin(p, 0, -30, 0.8);
      });
      pin(p, 33, 54, 0.68); pin(p, 207, 87, 0.62);
    }
    pins.slice(0, 3).reverse().forEach((v, i, arr) => {
      const n = arr.length - 1 - i;
      p.at([108, 169, 65][n], [80, 60, 53][n], 0, () => photo(p, v, n ? 104 : 125, [-0.08, 0.15, -0.18][n], true, true));
    });
    p.box(35, 122, 170, 35, 4, '#305d5b', 3);
    p.text('POSTCARDS', 120, 140, 21, CREAM, { face: SANS });
  }, w / 240);
}

// Five pictures per page. The same coordinates place real keyboard buttons
// over the pictures and the painted frame on the desk.
export function arrangement(L, count) {
  const tall = L.h > L.w * 1.05, w = tall ? 754 : 1150, h = tall ? 1050 : 714;
  const scale = Math.min((L.w - 16) / w, (L.h - (L.h < 460 ? 72 : 98)) / h, 1.15);
  const x = (L.w - w * scale) / 2, y = (L.h - (L.h < 460 ? 51 : 71) - h * scale) / 2;
  const slots = [];
  for (let i = 0; i < count; i++) {
    const cols = tall ? 2 : 3, row = Math.floor(i / cols), n = Math.min(cols, count - row * cols);
    const cx = w / 2 + (i % cols - (n - 1) / 2) * 350;
    const cy = (tall ? 292 : 268) + row * (tall ? 284 : 274);
    slots.push({ cx, cy, x: x + (cx - 160) * scale, y: y + (cy - 120) * scale, w: 320 * scale, h: 240 * scale });
  }
  return { x, y, w, h, scale, slots };
}
export function board(p, L, cards, title, pinned, focus) {
  const { x, y, w, h, scale, slots } = arrangement(L, cards.length);
  p.at((x - L.ox) / L.scale, (y - L.oy) / L.scale, 0, () => {
    wood(p, w, h);
    const bw = Math.min(780, w - 80);
    p.box((w - bw) / 2, 40, bw, 76, 8, '#2f5d62', 4);
    for (const dx of [-1, 1]) p.oval(w / 2 + dx * (bw / 2 - 18), 78, 5, 5, '#efbc67', 2);
    p.text(title, w / 2, 79, Math.min(42, (bw - 64) / (title.length * 0.63)), CREAM, { face: SERIF });
    if (!cards.length) {
      p.text('No post yet.', w / 2, h * 0.47, 54, INK, { face: SERIF });
      p.text('Pin one card after each shift.', w / 2, h * 0.56, 35, INK, { face: SERIF });
    }
    cards.forEach((v, i) => {
      const { cx, cy } = slots[i], on = pinned === i || pinned === 'all';
      p.at(cx, cy, 0, () => photo(p, v, i === focus || i === pinned ? 336 : 308, [-0.05, 0.045, -0.04, 0.06, -0.035][i], on));
    });
  }, scale / L.scale);
}
