// Gerald's memory: his habits, his diary, who has walked him and what they sent along.
// The browser does the walking; this decides what he remembers and what earns a vote.
import { randomBytes } from 'node:crypto';
import { KEYS, LOOKS, PER_HABIT, PER_WALK, cleanTally, cleanWorn, freshScores, isItem, isTow, level, praise, tell } from './public/habits.mjs';
import { GOAL } from './public/street.mjs';

const DIARY = 80, PEOPLE = 4000, SHELF = 24, WALKS = 600;
const OPEN = 20 * 60e3; // how long an unfinished walk can still be reported
const FALLS_OFF = 3; // walks before a hat or tablecloth finally comes off
const DAY = 864e5;

export class Gerald {
  constructor({ saved = null, report = () => {}, onchange = () => {}, now = Date.now, soonest = 15e3 } = {}) { // nobody gets him home faster than that
    Object.assign(this, { report, onchange, now, soonest, crowd: new Set(), walks: new Map(), scores: freshScores(), week: [0, 0, 0, 0, 0, 0, 0], total: 0, diary: [], people: {}, owed: {}, learned: {}, next: 1, stirred: false });
    if (saved) {
      if (saved.version !== 1 || !saved.scores || !Array.isArray(saved.diary)) throw Error('not Gerald');
      for (const k of KEYS) if (Number.isFinite(saved.scores[k])) this.scores[k] = Math.max(0, saved.scores[k]);
      Object.assign(this, { week: saved.week || this.week, total: saved.total || 0, diary: saved.diary, people: saved.people || {}, owed: saved.owed || {}, learned: saved.learned || {}, next: saved.next || 1 });
    }
  }
  pack() { const { scores, week, total, diary, people, owed, learned, next } = this; return { version: 1, scores, week, total, diary, people, owed, learned, next }; }
  online(id) { if (id) for (const c of this.crowd) if (c.id === id) return c; }
  get walking() { let n = 0; const now = this.now(); for (const w of this.walks.values()) if (!w.done && now - w.at < 130e3) n++; return n; }

  join(c) { this.crowd.add(c); this.greet(c); this.stirred = true; }
  leave(c) { if (this.crowd.delete(c)) this.stirred = true; }
  identify(c, id, name) { c.id = id; c.name = name; c.known = true; this.greet(c); }
  rename(id, name) {
    const c = this.online(id);
    if (c) c.name = name;
    for (const e of this.diary) if (e.who === id) e.name = name;
    this.onchange();
  }

  // Who hands him over: the latest stranger whose present nobody has seen yet, otherwise
  // whoever walked him last, even if that was you.
  last(id) {
    const now = this.now();
    return this.diary.findLast((e) => !(id && e.who === id) && !e.seen && now - e.at < DAY) || this.diary.at(-1) || null;
  }
  greet(c) {
    const e = this.last(c.id), me = this.people[c.id], news = me?.news || [];
    if (news.length) { me.news = []; this.onchange(); }
    c.send({
      t: 'dog', scores: this.scores, week: this.week, total: this.total, here: this.crowd.size, walking: this.walking, now: this.now(), news, known: Boolean(c.known),
      from: e && { id: e.id, name: e.name, look: e.look, item: e.item, worn: e.worn, tow: e.tow, line: e.line, at: e.at, own: Boolean(c.id) && e.who === c.id, taken: Boolean(e.kept) },
      you: { walks: me?.walks || c.walks || 0, shelf: me?.shelf || [] },
      diary: this.diary.slice(-14).reverse().map((d) => ({ name: d.name, line: d.line, at: d.at, item: d.item, kept: d.kept || '' })),
    });
  }

  hear(c, m) {
    if (m.t === 'home') return this.greet(c);
    if (m.t === 'start') return this.start(c, m);
    const w = typeof m.id === 'string' ? this.walks.get(m.id) : null;
    if (!w) return;
    if (!w.who && c.id) { w.who = c.id; w.name = c.name; } // the paperwork came through halfway
    if (w.who && c.id && w.who !== c.id) return;
    if (m.t === 'praise') return this.praise(c, w, m.h);
    if (m.t === 'keep') return this.keep(c, w);
    if (m.t === 'arrived') return this.arrive(c, w, m);
    if (m.t === 'send') return this.present(w, m.item);
    if (m.t === 'way' && Number.isFinite(m.m) && !w.done && w.who) this.report('way', { id: w.who, current: Math.round(Math.min(GOAL, Math.max(0, m.m))), target: GOAL });
  }
  start(c, m) {
    const e = this.diary.find((d) => d.id === m.from) || null, id = randomBytes(9).toString('base64url');
    for (const [k, w] of this.walks) if (this.now() - w.at > OPEN || (c.id && w.who === c.id && !w.done)) this.walks.delete(k);
    if (this.walks.size >= WALKS) this.walks.delete(this.walks.keys().next().value);
    const look = Number.isInteger(m.look) && m.look >= 0 && m.look < LOOKS ? m.look : 1;
    this.walks.set(id, { who: c.id || '', name: c.id ? c.name : '', look, at: this.now(), from: e, counts: {}, praised: 0, done: false, entry: null });
    if (e && !(c.id && e.who === c.id) && !e.seen) { e.seen = true; this.onchange(); }
    this.stirred = true;
    c.send({ t: 'walk', id });
  }
  // One stranger's "good boy" is everybody's Gerald.
  praise(c, w, habit) {
    if (w.done || !Object.hasOwn(freshScores(), habit) || w.praised >= PER_WALK || (w.counts[habit] || 0) >= PER_HABIT) return;
    const before = level(this.scores[habit]);
    w.praised++;
    w.counts[habit] = (w.counts[habit] || 0) + 1;
    praise(this.scores, habit);
    const day = new Date(this.now()).getUTCDay(), after = level(this.scores[habit]);
    this.week[day]++;
    if (this.week.reduce((a, b) => a + b) > 700) this.week = this.week.map((n) => Math.round(n * 0.7));
    this.stirred = this.changedMind = true;
    this.onchange();
    if (after <= before) return;
    const fresh = this.now() - (this.learned[habit] || 0) > DAY;
    for (const o of this.crowd) o.send({ t: 'learned', habit, level: after, name: w.name || 'A stranger', yours: o === c });
    if (after >= 3 && fresh && w.who) { this.learned[habit] = this.now(); this.report('taught', { id: w.who }); }
  }
  keep(c, w) {
    const e = w.from;
    if (w.kept || !e || !e.item || (w.who && e.who === w.who)) return;
    w.kept = true;
    if (w.who) { const p = this.person(w.who); p.shelf.push({ item: e.item, from: e.name }); if (p.shelf.length > SHELF) p.shelf.shift(); }
    if (!e.kept) {
      e.kept = w.name || 'a stranger';
      if (e.who && w.who) { // presents only count between two people the ballot knows
        const sender = this.online(e.who), news = { name: e.kept, item: e.item };
        if (sender) sender.send({ t: 'kept', ...news }); else { const p = this.person(e.who); p.news = [...(p.news || []), news].slice(-5); }
        this.report('kept', { id: e.who });
      }
    }
    this.onchange();
  }
  arrive(c, w, m) {
    if (w.done) return;
    const took = this.now() - w.at;
    w.done = true;
    const delivered = m.delivered === true && took >= this.soonest, worn = cleanWorn(m.worn), ages = {};
    for (const [slot, kind] of Object.entries(worn)) {
      const age = w.from?.worn?.[slot] === kind ? (w.from.ages?.[slot] || 0) + 1 : 0;
      if (age >= FALLS_OFF) delete worn[slot]; else ages[slot] = age;
    }
    const left = Number.isFinite(m.left) ? Math.min(90, Math.max(0, m.left)) : 0, line = tell({ tally: cleanTally(m.tally), delivered, left, wet: m.wet === true }, this.next);
    w.entry = { id: 'g' + this.next++, who: w.who, name: w.name || 'a stranger', look: w.look, at: this.now(), line, item: isItem(m.item) ? m.item : 'stick', worn, ages, tow: isTow(m.tow) ? m.tow : null, delivered, seen: false, kept: '' };
    this.diary.push(w.entry);
    if (this.diary.length > DIARY) this.diary.shift();
    this.total++;
    if (w.who) this.person(w.who).walks++; else c.walks = (c.walks || 0) + 1;
    this.stirred = true;
    this.onchange();
    c.send({ t: 'written', line, delivered, total: this.total });
    if (delivered && w.who) this.report('delivered', { id: w.who });
  }
  present(w, item) { if (w.entry && isItem(item) && !w.entry.seen) { w.entry.item = item; this.onchange(); } }
  person(id) {
    const p = (this.people[id] ||= { walks: 0, shelf: [] });
    p.at = this.now();
    const ids = Object.keys(this.people);
    if (ids.length > PEOPLE) delete this.people[ids.reduce((a, b) => (this.people[a].at <= this.people[b].at ? a : b))];
    return p;
  }
  // Tells everyone what he has become, at most once a second.
  tick() {
    if (!this.stirred) return;
    const m = { t: 'mind', here: this.crowd.size, walking: this.walking, total: this.total };
    if (this.changedMind) Object.assign(m, { scores: this.scores, week: this.week });
    this.stirred = this.changedMind = false;
    for (const c of this.crowd) c.send(m);
  }
}
