// What the border remembers: shifts being worked, things officers packed for strangers,
// and the one mountain of confiscated things everybody adds to.
import { randomBytes } from 'node:crypto';
import { audit, plan, SHELF } from './public/shift.mjs';
import { KINDS } from './public/kinds.mjs';
import { PEOPLE } from './public/people.mjs';
import { readLine } from './words.mjs';

const tag = () => randomBytes(9).toString('base64url');
const weekOf = (ms) => Math.floor((ms / 864e5 + 3) / 7); // weeks begin on Monday
const text = (v, n = 200) => (typeof v === 'string' ? v.slice(0, n) : '');
const count = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
const list = (v, n) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(-n) : []);
const NIGHTS = 600, LUGGAGE = 3000, PEAK = 48;

export class Border {
  constructor(saved, changed, report, { quickest = Number(process.env.SLOP_QUICKEST_SHIFT_MS ?? 30_000), now = Date.now } = {}) {
    Object.assign(this, { changed, report, quickest, now, players: new Map(), nights: new Map(), luggage: [], heap: { week: weekOf(now()), total: 0, ever: 0, top: [] } });
    if (!saved || typeof saved !== 'object') return;
    for (const p of Array.isArray(saved.players) ? saved.players : []) if (text(p?.id)) this.players.set(p.id, { id: p.id, met: list(p.met, 60).filter((m) => PEOPLE[m]), shifts: count(p.shifts), at: count(p.at) });
    for (const l of Array.isArray(saved.luggage) ? saved.luggage : []) if (text(l?.tag) && KINDS[l.kind] && text(l.line)) this.luggage.push({ tag: l.tag, by: text(l.by), kind: l.kind, line: text(l.line), at: count(l.at), seen: count(l.seen), passed: count(l.passed), told: count(l.told), eyes: list(l.eyes, 60), bad: list(l.bad, 5) });
    for (const n of Array.isArray(saved.nights) ? saved.nights : []) if (text(n?.key) && n.night?.who) this.nights.set(n.key, n);
    const h = saved.heap;
    if (h && typeof h === 'object') this.heap = { week: count(h.week), total: count(h.total), ever: count(h.ever), top: list(h.top, PEAK).filter((k) => KINDS[k]) };
  }
  pack() { return { players: [...this.players.values()], luggage: this.luggage, nights: [...this.nights.values()], heap: this.heap }; }

  player(id) { let p = this.players.get(id); if (!p) this.players.set(id, (p = { id, met: [], shifts: 0, at: this.now() })); return p; }
  // On Monday the barge comes, and the mountain starts again.
  mountain() { const week = weekOf(this.now()); if (week !== this.heap.week) { Object.assign(this.heap, { week, total: 0, top: [] }); this.changed(); } return this.heap; }
  desk(c) {
    const { total, top } = this.mountain(), mine = c.id ? this.luggage.filter((l) => l.by === c.id) : [], last = mine.at(-1);
    return { t: 'desk', heap: { total, top }, shifts: c.id ? this.players.get(c.id)?.shifts || 0 : 0, note: last ? { kind: last.kind, line: last.line, seen: last.seen, passed: last.passed, fresh: last.seen - last.told, others: mine.length - 1, all: mine.reduce((n, l) => n + l.passed, 0) } : null };
  }
  hear(c, m) {
    if (m.t === 'start') return this.start(c, m);
    if (m.t === 'finish') return this.finish(c, m);
    if (m.t === 'pack') return this.leave(c, m);
    if (m.t === 'report') return this.complain(c, m);
    if (m.t === 'read' && c.id) { for (const l of this.luggage) if (l.by === c.id) l.told = l.seen; this.changed(); }
  }
  start(c, m) {
    const met = c.id ? this.player(c.id).met : list(m.met, 40).filter((id) => PEOPLE[id]), who = c.id || c.mark;
    // The things fewest officers have looked at go first, never the same one to the same officer.
    const left = this.luggage.filter((l) => l.by !== c.id && l.bad.length < 2 && !l.eyes.includes(who) && !l.bad.includes(who)).sort((a, b) => a.seen - b.seen || b.at - a.at).slice(0, 12);
    const some = []; while (left.length && some.length < 2) some.push(left.splice(Math.floor(Math.random() * Math.min(4, left.length)), 1)[0]);
    const night = plan({ met, left: some.map(({ tag: t, kind, line }) => ({ tag: t, kind, line })), lost: this.mountain().top });
    const key = tag();
    this.nights.set(key, { key, night, by: c.id || '', at: this.now(), done: null, packed: false });
    while (this.nights.size > NIGHTS) this.nights.delete(this.nights.keys().next().value);
    this.changed();
    c.send({ t: 'night', key, night });
  }
  finish(c, m) {
    const n = this.nights.get(text(m.key)), no = (why) => c.send({ t: 'rejected', key: text(m.key), why });
    if (!n || (n.by && n.by !== c.id)) return no('unknown shift');
    if (n.done) return c.send({ t: 'dawn', key: n.key, hows: n.done, heap: this.desk(c).heap });
    if (this.now() - n.at < this.quickest) return no('too quick');
    let bags; try { bags = audit(n.night, m.bags); } catch (err) { return no(err.message); }
    n.done = bags.map((b) => b.how);
    if (!n.by && c.id) n.by = c.id;
    const heap = this.mountain(), who = c.id || c.mark;
    for (const b of bags) {
      heap.total += b.left.length; heap.ever += b.left.length; heap.top = [...heap.top, ...b.left].slice(-PEAK);
      if (b.fetched && heap.top.includes(b.fetched)) { heap.top.splice(heap.top.indexOf(b.fetched), 1); heap.total = Math.max(0, heap.total - 1); }
      for (const s of b.stranger) { const l = this.luggage.find((o) => o.tag === s.tag); if (l && l.by !== c.id && !l.eyes.includes(who)) { l.seen++; if (s.passed) l.passed++; l.eyes = [...l.eyes, who].slice(-60); } }
    }
    const good = n.done.filter((h) => h === 'good').length;
    if (c.id) {
      const p = this.player(c.id); p.met = [...p.met, ...n.night.who].slice(-60); p.shifts++; p.at = this.now();
      this.report(c.id, 'goal-progress', { label: 'Grateful postcards', current: Math.min(3, good), target: 3 });
      if (good >= 3) this.report(c.id, 'grant-vote', { reason: 'grateful_postcards' });
      if (good === 5) this.report(c.id, 'grant-proposal', { reason: 'perfect_dawn' });
    }
    this.changed();
    c.send({ t: 'dawn', key: n.key, hows: n.done, heap: { total: heap.total, top: heap.top } });
  }
  leave(c, m) {
    const n = this.nights.get(text(m.key)), no = (why) => c.send({ t: 'packed', ok: false, why });
    if (!n?.done || (n.by && n.by !== c.id)) return no('The case has already left. Next shift.');
    if (n.packed) return no('One thing each. That’s the rule.');
    if (!SHELF.includes(m.kind)) return no('That isn’t on the shelf.');
    const { line, why } = readLine(m.line); if (why) return no(why);
    if (this.luggage.some((l) => l.line.toLowerCase() === line.toLowerCase())) return no('Somebody has already packed exactly that. Say it your own way.');
    n.packed = true;
    this.luggage.push({ tag: tag(), by: c.id || '', kind: m.kind, line, at: this.now(), seen: 0, passed: 0, told: 0, eyes: c.id ? [] : [c.mark], bad: [] });
    if (this.luggage.length > LUGGAGE) this.luggage.splice(0, this.luggage.length - LUGGAGE);
    this.changed();
    c.send({ t: 'packed', ok: true, line, kind: m.kind });
  }
  // Two different officers are enough to take a line out of circulation.
  complain(c, m) {
    const l = this.luggage.find((o) => o.tag === text(m.tag)), who = c.id || c.mark;
    if (l && who && l.by !== c.id && !l.bad.includes(who)) { l.bad.push(who); this.changed(); }
  }
}
