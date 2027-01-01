import { game, act, entry } from './public/sim.mjs';

export function valid(op) {
  return op === 'bell' || op === 'skip' ||
    (Number.isInteger(op) && Math.abs(op) <= 3600 && op !== 0) ||
    (Array.isArray(op) && op.length === 1 && Number.isInteger(op[0]) && Math.abs(op[0]) <= 480);
}

export class Chronicle {
  constructor(saved, changed, report) {
    this.data = saved || { count: 0, legacy: {}, pages: [] };
    this.changed = changed;
    this.report = report;
  }
  snapshot(archive = false) {
    const { count, legacy, pages } = this.data;
    return { t: 'town', day: count + 1, legacy, pages: pages.slice(0, archive ? 1000 : 20).map(({ day, name, text }) => ({ day, name, text })) };
  }
  rename(id, name) {
    for (const p of this.data.pages) if (p.player === id) p.name = name;
    this.changed();
  }
  // The client keeps its input tape until the server acknowledges the result.
  // A reconnect starts at offset zero, even when the previous socket disappeared mid-day.
  hear(c, m) {
    if (m.t === 'town') return c.send(this.snapshot(m.archive === true));
    if (m.t !== 'play' || !Array.isArray(m.ops) || m.ops.length > 200 ||
        typeof m.key !== 'string' || !/^[a-z0-9-]{8,64}$/.test(m.key) ||
        !Number.isSafeInteger(m.day) || m.day < 1 || m.day > this.data.count + 1) return;
    if (m.offset === 0) {
      if (this.data.pages.some(p => p.key === m.key)) {
        c.send({ t: 'saved', key: m.key });
        return c.send(this.snapshot());
      }
      c.run = { key: m.key, sim: game(m.day), offset: 0, progress: -1 };
    }
    const run = c.run;
    if (!run || run.key !== m.key || run.offset !== m.offset || run.sim.done) return;
    if (!m.ops.every(valid)) return;
    const s = run.sim;
    for (const op of m.ops) {
      act(s, op);
      run.offset++;
      if (s.done) break;
    }
    const progress = s.done === 'midnight' && s.won ? 3 : s.won ? 2 : s.stage ? 1 : 0;
    if (c.id && progress !== run.progress) {
      run.progress = progress;
      this.report(c.id, 'goal-progress', { label: 'Make a wish come true by midnight', current: progress, target: 3 });
    }
    if (!s.done) return;
    if (s.done === 'midnight' && !this.data.pages.some(p => p.key === m.key)) {
      const { legacy, pages } = this.data;
      if (s.bald) legacy.wigs = true;
      if (s.won) legacy[['couple','thief','ice'][s.quest]] = true;
      pages.unshift({ key: m.key, day: ++this.data.count, player: c.id, name: c.name, text: entry(s) });
      if (pages.length > 1000) pages.length = 1000;
      this.changed();
      if (c.id && s.won) {
        this.report(c.id, 'grant-vote', { reason: 'town_wish' });
        if (s.bald && s.splash) this.report(c.id, 'grant-proposal', { reason: 'town_pranks' });
      }
    }
    c.send({ t: 'saved', key: m.key });
    c.send(this.snapshot());
  }
}
