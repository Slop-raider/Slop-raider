// node tools/bots.mjs [walks] [bot]   Walks Gerald with different sorts of people and says how it went.
import { World } from '../public/sim.mjs';
import { tell } from '../public/habits.mjs';

const to = (me, x, y, s) => { const dx = x - me.x, dy = y - me.y, L = Math.hypot(dx, dy) || 1; return { x: (dx / L) * s, y: (dy / L) * s }; };
export const BOTS = {
  asleep: () => ({ x: 0, y: 0 }), // never touches the leash
  hauler: () => ({ x: 1, y: 0 }), // pulls towards the gate as hard as possible, always
  // tugs him off things, lets go when he sulks, walks round what they're caught on, runs after him
  sensible(w) {
    const d = w.dog, me = w.me;
    if (w.loose) { const e = w.rope.at(-1); return to(me, e.x, e.y, 1); }
    if (d.state === 'sit' || d.strain > 0.6) return to(me, d.x, d.y, Math.hypot(d.x - me.x, d.y - me.y) > 2 ? 0.6 : 0);
    if (w.wound > 1) return to(me, w.rope[20].x, w.rope[20].y, 1);
    return to(me, d.x + 2.4, 5.2, 0.75);
  },
};
export function walk(bot, options = {}, praise = 0) {
  const w = new World(options), log = [];
  w.go();
  while (w.phase === 'arrive') w.step();
  w.start();
  for (let n = 0; w.phase === 'walk'; n++) {
    if (n % 12 === 0) w.input = BOTS[bot](w);
    if (praise && n % Math.round(120 * praise) === 60) w.praise();
    w.step();
    for (const e of w.events.splice(0)) log.push(e);
  }
  return Object.assign(w, { log });
}
if (process.argv[1]?.endsWith('bots.mjs')) {
  const N = Number(process.argv[2] || 20);
  for (const bot of process.argv[3] ? [process.argv[3]] : Object.keys(BOTS)) {
    const total = {}, t0 = performance.now();
    let ok = 0, left = 0, far = 0;
    for (let i = 1; i <= N; i++) {
      const w = walk(bot, { seed: i * 131 });
      if (w.result.delivered) { ok++; left += w.result.left; }
      far += w.dog.x;
      for (const [k, v] of Object.entries(w.result.tally)) total[k] = (total[k] || 0) + v;
      if (i < 6) console.log('   ', w.best.toFixed(1), tell(w.result, i));
    }
    console.log(bot, `${ok}/${N} home, ${(left / (ok || 1)).toFixed(0)} s left, got to ${(far / N).toFixed(0)} m, ${((performance.now() - t0) / N).toFixed(0)} ms a walk`);
    console.log('  ', Object.entries(total).map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(', '));
  }
}
