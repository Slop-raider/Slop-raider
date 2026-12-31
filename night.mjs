// The theatre's books: whose soundtrack belongs to which night, who has heard whom,
// and who stood up. The browser does the performing; this decides what counts.
import { DAY, LENGTH, dayOf, unpack } from './public/take.mjs';

export const LOVED = 3; // standing ovations in one night's take that earn an idea
const KEEP = 6, MOST_TAKES = 400, LATE = 15 * 60e3; // days kept; takes a day; how long after midnight a take still counts

export class Theatre {
  constructor({ saved = null, report = () => {}, onchange = () => {}, now = Date.now, patience = LENGTH * 1000 } = {}) {
    Object.assign(this, { report, onchange, now, patience, people: new Set(), days: {}, seen: {}, owed: {}, next: 1, dirty: false });
    if (saved) {
      if (saved.version !== 1 || typeof saved.days !== 'object') throw Error('not a theatre');
      Object.assign(this, { days: saved.days, seen: saved.seen || {}, owed: saved.owed || {}, next: saved.next || 1 });
    }
    this.today = dayOf(this.now());
    this.tidy();
  }
  pack() { return { version: 1, days: this.days, seen: this.seen, owed: this.owed, next: this.next }; }
  takes(day = this.today) { return this.days[day] || []; }
  find(id) { for (const l of Object.values(this.days)) { const k = l.find((x) => x.id === id); if (k) return k; } return null; }
  of(player, day = this.today) { return player ? this.takes(day).find((k) => k.who === player) : undefined; }
  online(id) { if (id) for (const c of this.people) if (c.id === id) return c; }

  join(c) { this.people.add(c); c.heard = new Set(); this.greet(c); this.dirty = true; }
  leave(c) { if (this.people.delete(c)) this.dirty = true; }
  identify(c, id, name) {
    c.id = id; c.name = name;
    this.greet(c);
    const mine = this.of(id);
    this.report('progress', { id, current: Math.min(LOVED, mine?.ov.length || 0), target: LOVED });
  }
  rename(id, name) { const c = this.online(id); if (c) c.name = name; for (const l of Object.values(this.days)) for (const k of l) { if (k.who === id) k.name = name; for (const o of k.ov) if (o.by === id) o.name = name; } this.onchange(); }

  // The best loved soundtrack of the last night anybody played.
  credits() {
    for (let day = this.today - 1; day >= this.today - KEEP; day--) {
      const best = [...this.takes(day)].sort((a, b) => b.score - a.score || a.shows - b.shows || a.at - b.at)[0];
      if (best) return { day, name: best.name, look: best.look, data: best.data, score: best.score, who: best.who };
    }
    return null;
  }
  greet(c) {
    const w = this.credits(), mine = this.of(c.id), news = [];
    if (c.id) for (const l of Object.values(this.days)) for (const k of l) if (k.who === c.id && k.told < k.ov.length) { news.push(...k.ov.slice(k.told).map((o) => o.name)); k.told = k.ov.length; this.onchange(); }
    c.send({ t: 'night', day: this.today, now: this.now(), here: this.people.size, takes: this.takes().length, news,
      credits: w && { day: w.day, name: w.name, look: w.look, data: w.data, score: w.score, yours: Boolean(c.id) && w.who === c.id },
      mine: mine ? { data: mine.data, look: mine.look, ovations: mine.ov.map((o) => o.name) } : null });
  }

  hear(c, m) {
    if (m.t === 'take') return this.keepTake(c, m);
    if (m.t === 'seats') return this.seat(c);
    if (m.t === 'ovation') return this.stand(c, m);
    if (m.t === 'look' && Number.isInteger(m.look) && m.look >= 0 && m.look < 5000) { const k = this.of(c.id); if (k) { k.look = m.look; this.onchange(); } }
  }
  keepTake(c, m) {
    const answer = (ok) => c.send({ t: 'kept', day: m.day, ok });
    if (!c.id) return answer(false); // they'll send it again once we know who they are
    const late = m.day === this.today - 1 && this.now() - this.today * DAY < LATE;
    if (m.day !== this.today && !late) return answer(true); // too old to matter
    if (this.of(c.id, m.day)) return answer(true); // one take means one take
    const events = unpack(m.data);
    if (!events?.some((e) => e.k === 0) || !Number.isInteger(m.look) || m.look < 0 || m.look >= 5000) return answer(true);
    const list = (this.days[m.day] ||= []);
    if (list.length >= MOST_TAKES) list.splice(list.reduce((w, k, i) => (k.ov.length < list[w].ov.length || (k.ov.length === list[w].ov.length && k.shows > list[w].shows) ? i : w), 0), 1);
    list.push({ id: 'k' + this.next++, who: c.id, name: c.name, look: m.look, data: m.data, at: this.now(), shows: 0, score: 0, ov: [], told: 0 });
    this.dirty = true;
    this.onchange();
    answer(true);
    this.report('played', { id: c.id });
  }
  heardBy(c) { return c.id ? new Set(this.seen[c.id] || []) : c.heard; }
  // Up to three strangers you haven't heard: tonight's if there are any, otherwise an older night's.
  seat(c) {
    const heard = this.heardBy(c), fresh = (day) => this.takes(day).filter((k) => k.who !== c.id && !heard.has(k.id));
    let day = this.today, pool = fresh(day);
    for (let d = day - 1; !pool.length && d > this.today - KEEP; d--) if (fresh(d).length) { day = d; pool = fresh(d); }
    const picked = pool.map((k) => [k.shows + Math.random() * 0.9, k]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, k]) => k);
    for (const k of picked) { k.shows++; heard.add(k.id); }
    if (c.id && picked.length) this.seen[c.id] = [...heard];
    c.seats = { at: this.now(), ids: picked.map((k) => k.id) };
    if (picked.length) this.onchange();
    c.send({ t: 'seats', day, takes: picked.map((k) => ({ id: k.id, name: k.name, look: k.look, data: k.data })) });
  }
  // One per visit, for somebody you have just listened to.
  stand(c, m) {
    const s = c.seats;
    if (!s || !s.ids.includes(m.id) || this.now() - s.at < this.patience) return;
    c.seats = null;
    const k = this.find(m.id);
    if (!k || !c.id || k.who === c.id || k.ov.some((o) => o.by === c.id)) return;
    k.ov.push({ by: c.id, name: c.name });
    if (this.takes().includes(k)) k.score++;
    const owner = this.online(k.who);
    if (owner) { k.told = k.ov.length; owner.send({ t: 'ovation', name: c.name, total: k.ov.length }); }
    this.onchange();
    this.report('stood', { id: c.id });
    if (this.takes().includes(k)) this.report('progress', { id: k.who, current: Math.min(LOVED, k.ov.length), target: LOVED });
    if (k.ov.length === LOVED) this.report('loved', { id: k.who });
  }
  tidy() {
    for (const d of Object.keys(this.days)) if (Number(d) < this.today - KEEP) delete this.days[d];
    const alive = new Set(Object.values(this.days).flat().map((k) => k.id));
    for (const [id, l] of Object.entries(this.seen)) { const left = l.filter((x) => alive.has(x)); if (left.length) this.seen[id] = left; else delete this.seen[id]; }
  }
  tick() {
    const day = dayOf(this.now());
    if (day !== this.today) { this.today = day; this.tidy(); this.onchange(); for (const c of this.people) this.greet(c); } else if (this.dirty) for (const c of this.people) c.send({ t: 'crowd', here: this.people.size, takes: this.takes().length });
    this.dirty = false;
  }
}
