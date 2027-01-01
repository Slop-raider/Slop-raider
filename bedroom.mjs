// The one bedroom everybody shares: what the human remembers, and whether a night really happened.
import { freshMemory, layoutOf, readMemory, remember, SLOTS } from './public/room.mjs';
import { readTape, relive } from './public/night.mjs';

const MANY = 300;      // rooms a player may still be finishing a night in
const WAITING = 3;     // nights one player may have waiting to be looked at
const QUEUE = 400;
const pause = () => new Promise((r) => setImmediate(r));

export class Bedroom {
  constructor(saved, changed, report, broadcast) {
    Object.assign(this, { changed, report, broadcast, memory: readMemory(saved), line: Promise.resolve(), waiting: 0, seen: new Set() });
    this.layouts = new Set((Array.isArray(saved?.layouts) ? saved.layouts : []).filter((t) => typeof t === 'string' && t.length < 400).slice(-MANY));
    this.layouts.add(layoutOf(freshMemory()));
    this.now();
  }
  // Tonight's layout, and a note that it was really handed out.
  now() {
    const l = layoutOf(this.memory);
    this.layouts.delete(l); this.layouts.add(l);
    while (this.layouts.size > MANY) this.layouts.delete(this.layouts.values().next().value);
    return l;
  }
  pack() { return { ...this.memory, layouts: [...this.layouts] }; }
  snapshot() {
    const m = this.memory;
    return {
      t: 'room', layout: this.now(), nights: m.nights, breakfasts: m.breakfasts, framed: m.framed,
      crimes: m.crimes.slice(0, 20).map(({ cat, did, blamed, at }) => ({ cat, did, blamed, at })),
      fresh: Object.keys(SLOTS).filter((k) => m.nights > 8 && !m.slots[k].bare && m.slots[k].age < 6),
    };
  }
  rename(id, name) {
    let any = false;
    for (const c of this.memory.crimes) if (c.id === id && c.cat !== name) { c.cat = name; any = true; }
    if (any) { this.changed?.(); this.broadcast?.(this.snapshot()); }
  }
  hear(client, m) {
    if (m.t === 'progress') {
      const woken = Math.max(0, Math.min(3, Number(m.woken) | 0));
      if (client.id && woken !== client.woken) { client.woken = woken; this.report?.(client.id, 'goal-progress', { label: 'Times woken, not blamed', current: woken, target: 3 }); }
    } else if (m.t === 'finish') this.queue(client, m);
  }
  queue(client, m) {
    const key = typeof m.key === 'string' ? m.key.slice(0, 64) : '';
    const no = (reason) => client.send({ t: 'rejected', key, reason });
    if (!key || typeof m.tape !== 'string' || typeof m.layout !== 'string') return no('unreadable');
    if (this.seen.has(key)) return client.send({ t: 'saved', key, room: this.snapshot() });
    if (!this.layouts.has(m.layout)) return no('unknown room');
    if ((client.inLine || 0) >= WAITING || this.waiting >= QUEUE) return no('busy');
    let tape;
    try { tape = readTape(m.tape); } catch { return no('torn tape'); }
    this.seen.add(key);
    if (this.seen.size > 4000) this.seen.delete(this.seen.values().next().value);
    client.inLine = (client.inLine || 0) + 1; this.waiting++;
    // One night at a time, in small bites, so everyone else's messages keep flowing.
    this.line = this.line.then(async () => {
      const it = relive(m.layout, tape);
      let r = it.next();
      while (!r.done) { await pause(); r = it.next(); }
      if (!r.value.over) { this.seen.delete(key); return no('unfinished night'); }
      this.record(client, key, r.value.result());
    }).catch((err) => { console.error('Night not relived:', err); no('unreadable'); }).finally(() => { client.inLine--; this.waiting--; });
  }
  record(client, key, result) {
    remember(this.memory, result, client.name || 'GUEST', client.id || '');
    this.changed?.();
    const room = this.snapshot();
    client.send({ t: 'saved', key, over: result.over, alibis: result.alibis, room });
    this.broadcast?.(room, client);
    if (!client.id) return;
    this.report?.(client.id, 'goal-progress', { label: 'Times woken, not blamed', current: 3 - result.sleep, target: 3 });
    client.woken = 0;
    if (result.vote) this.report?.(client.id, 'grant-vote', { reason: 'breakfast' });
    if (result.idea) this.report?.(client.id, 'grant-proposal', { reason: 'perfect_alibi' });
  }
}
