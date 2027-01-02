// Plays a night without a screen: dresses or hides her, tidies up after her, and answers at random or well.
import { Game } from '../public/game.mjs';
import { CLAIMS } from '../public/words.mjs';
export function seeded(n) { return () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; }; }
export const DT = 1 / 60;
export function run(g, secs, each) { for (let i = 0; i < secs * 60; i++) { each?.(i); g.update(DT); } }
export function drag(g, a, b, secs = 0.8, hold = 0) {
  const mode = g.down(a[0], a[1]); run(g, secs, (i) => { const u = Math.min(1, (i + 1) / (secs * 60)); g.move(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); }); if (hold) run(g, hold, () => g.move(b[0], b[1])); g.up(); return mode;
}
// Lead her by the trunk until she is at x.
export function lead(g, x, most = 14) {
  const t = g.m.tip; const mode = g.down(t.x, t.y); let n = 0; if (mode !== 'trunk') { g.up(); return mode; }
  while (n++ < most * 60 && Math.abs(g.m.c.x - x) > 24) { const s = Math.sign(x - g.m.c.x), hx = g.m.head.x + s * 230, h = g.hand, dx = Math.max(-16, Math.min(16, hx - h.x)); g.move(h.x + dx, h.y + (600 - h.y) * 0.05); g.update(DT); }
  g.up(); run(g, 0.7); return mode;
}
// One careful guest: mends whatever slips, coughs over rumbles, shouts when asked. skill 0..1.
export function tend(g, skill, rnd) {
  if (g.phase === 'knock') g.open();
  if (g.q && g.q.t < 9.5) { const fit = g.q.options.findIndex((o) => CLAIMS[o.id] && CLAIMS[o.id].fits(g) && o.id !== 'what'); g.choose(rnd() < 0.3 + skill * 0.7 && fit >= 0 ? fit : Math.floor(rnd() * g.q.options.length)); }
  if (g.test?.stage === 'prompt' && g.test.t > 0.9 && rnd() < skill * 0.1) g.press();
  const r = g.slips.find((s) => s.kind === 'rumble'); if (r && r.age > 1.1 && rnd() < skill * 0.15) g.coughNow();
  if (!g.hand.mode) { const s = g.slips.find((q) => q.kind !== 'rumble' && q.at && q.age > 1.5 - skill); if (s && rnd() < skill * 0.2) { const p = s.kind === 'trunk' && s.tip ? s.tip : s.at; if (g.down(p.x, p.y) !== 'fix') g.up(); } }
}
export function visit(g, { skill = 1, rnd = Math.random, most = 200, each } = {}) { let n = 0; while (!['card', 'street'].includes(g.phase) && n++ < most * 60) { tend(g, skill, rnd); each?.(g); g.update(DT); } return n / 60; }
export { Game };
