// Server-side game session tracker, Ballot reward validator, aggregate kitchen stats,
// and the matches that go across the table to be watched from her chair.
import { createHash, randomBytes } from 'node:crypto';
import { cleanMatch, judge, replay } from './public/replay.mjs';

const VALID_OUTCOMES = new Set([
  'graceful',
  'suspicious_loss',
  'accidental_win',
  'real_win',
  'real_loss',
  'real_draw',
  'call_out',
  'take_win',
]);

const MAX_RUNS = 4000;
const MAX_SEATS = 4000;
const MAX_MATCHES = 400;
const MATCHES_EACH = 10;
const MAX_SITTERS = 99;
const ID = /^[\w-]{16,24}$/;

const hash = (kind, v, n = 12) => createHash('sha256').update(kind + ':' + v).digest('base64url').slice(0, n);
// Who someone is, without writing down who they are.
const person = (client) => (client.id ? hash('player', client.id) : client.mark ? hash('guest', client.mark) : '');
const tagOf = (id) => hash('seen', id, 10);
const listOf = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 200) : []);

export class Kitchen {
  constructor(saved, onChange, report) {
    this.onChange = onChange || (() => {});
    this.report = report || (() => {});
    this.runs = new Map();
    const s = saved && typeof saved === 'object' ? saved : {};
    this.stats = {
      completed: Number.isInteger(s.completed) && s.completed >= 0 ? s.completed : 0,
      callOut: Number.isInteger(s.callOut) && s.callOut >= 0 ? s.callOut : 0,
      takeWin: Number.isInteger(s.takeWin) && s.takeWin >= 0 ? s.takeWin : 0,
      squirrels: Number.isInteger(s.squirrels) && s.squirrels >= 0 ? s.squirrels : 0,
      liars: Number.isInteger(s.liars) && s.liars >= 0 ? s.liars : 0,
    };
    this.seats = new Map();
    this.matches = new Map(); // id -> { id, by, at, match, game, sat: [[who, caught, fooled, ending]] }
    for (const m of Array.isArray(s.matches) ? s.matches : []) {
      try {
        if (!ID.test(m.id)) continue;
        const match = cleanMatch(m.match), game = replay(match);
        const sat = (Array.isArray(m.sat) ? m.sat : []).filter((x) => Array.isArray(x) && x.length === 4 && typeof x[0] === 'string' && Number.isInteger(x[1]) && Number.isInteger(x[2]) && (x[3] === 'tell' || x[3] === 'keep'));
        this.matches.set(m.id, { id: m.id, by: String(m.by || ''), at: Number(m.at) || 0, match, game, sat });
      } catch (err) {
        console.warn('Left out a saved match:', err.message);
      }
    }
  }

  pack() {
    return { ...this.stats, matches: [...this.matches.values()].map(({ id, by, at, match, sat }) => ({ id, by, at, match, sat })) };
  }

  // ---------- Her chair ----------
  share(client, msg) {
    const id = typeof msg.id === 'string' && ID.test(msg.id) ? msg.id : '';
    if (!id) return client.send({ t: 'unshared', id: '', why: 'bad id' });
    if (!this.matches.has(id)) {
      let match, game;
      try {
        match = cleanMatch(msg.match);
        game = replay(match, { strict: true });
        if (!game.fibs.length) throw Error('nothing to catch');
      } catch (err) {
        return client.send({ t: 'unshared', id, why: err.message });
      }
      const by = person(client);
      const own = by ? [...this.matches.values()].filter((m) => m.by === by) : [];
      if (own.length >= MATCHES_EACH) this.matches.delete(own[0].id);
      if (this.matches.size >= MAX_MATCHES) {
        const all = [...this.matches.values()];
        this.matches.delete((all.find((m) => m.sat.length >= 5) || all[0]).id);
      }
      this.matches.set(id, { id, by, at: Date.now(), match, game, sat: [] });
      this.onChange();
    }
    client.send({ t: 'shared', id });
  }

  sit(client, msg) {
    const who = person(client), mine = new Set(listOf(msg.mine)), seen = new Set(listOf(msg.seen));
    const open = [...this.matches.values()].filter((m) => m.sat.length < MAX_SITTERS && !mine.has(m.id)
      && !(who && m.by === who) && !seen.has(tagOf(m.id)) && !(who && m.sat.some((s) => s[0] === who)));
    if (!open.length) return client.send({ t: 'seat', none: true });
    const fewest = Math.min(...open.map((m) => m.sat.length));
    const pool = open.filter((m) => m.sat.length === fewest);
    const m = pool[Math.floor(Math.random() * pool.length)];
    const ticket = randomBytes(12).toString('base64url');
    this.seats.set(ticket, { id: m.id, who, at: Date.now() });
    if (this.seats.size > MAX_SEATS) this.seats.delete(this.seats.keys().next().value);
    client.send({ t: 'seat', ticket, tag: tagOf(m.id), match: m.match });
  }

  verdict(client, msg) {
    const seat = this.seats.get(typeof msg.ticket === 'string' ? msg.ticket : '');
    const m = seat && this.matches.get(seat.id);
    if (!m || (msg.ending !== 'tell' && msg.ending !== 'keep') || Date.now() - seat.at < this.quickestMs()) {
      return client.send({ t: 'rejected', why: 'no such seat' });
    }
    this.seats.delete(msg.ticket);
    if (m.sat.length < MAX_SITTERS && !(seat.who && m.sat.some((s) => s[0] === seat.who))) {
      const { caught, fooled } = judge(m.game, Array.isArray(msg.looks) ? msg.looks.slice(0, 3) : []);
      m.sat.push([seat.who, caught, fooled, msg.ending]);
      this.onChange();
    }
    client.send({ t: 'seated', ticket: msg.ticket, sits: m.sat.length, caught: m.sat.filter((s) => s[1]).length });
  }

  // Everything that was made of your own matches. Share ids are secret, so guests can ask by id.
  notes(client, msg) {
    const who = person(client), ids = new Set(listOf(msg.ids));
    const notes = [...this.matches.values()]
      .filter((m) => m.sat.length && (ids.has(m.id) || (client.id && m.by === who)))
      .slice(-12).reverse()
      .map((m) => ({ id: m.id, match: m.match, sat: m.sat.map((s) => s.slice(1)) }));
    client.send({ t: 'notes', notes });
  }

  table() {
    return { t: 'table', stats: { ...this.stats } };
  }

  quickestMs() {
    const v = Number(process.env.SLOP_QUICKEST_MATCH_MS);
    return Number.isFinite(v) && v >= 0 ? v : 3000;
  }

  hear(client, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'start') {
      const key = randomBytes(12).toString('base64url');
      const seed = randomBytes(4).readUInt32BE(0);
      const now = Date.now();
      this.runs.set(key, {
        owner: client.id || client.mark || 'guest',
        startedAt: now,
        lastAt: now,
        marks: new Map(),
        voteSent: false,
        proposalSent: false,
        tallied: false,
      });
      if (this.runs.size > MAX_RUNS) {
        const oldest = this.runs.keys().next().value;
        this.runs.delete(oldest);
      }
      client.send({ t: 'run', key, seed, stats: { ...this.stats } });
      return;
    }

    if (msg.t === 'share') return this.share(client, msg);
    if (msg.t === 'sit') return this.sit(client, msg);
    if (msg.t === 'verdict') return this.verdict(client, msg);
    if (msg.t === 'notes') return this.notes(client, msg);

    if (msg.t === 'mark') {
      const key = typeof msg.key === 'string' ? msg.key : '';
      const run = this.runs.get(key);
      if (!run) {
        client.send({ t: 'rejected', why: 'unknown game' });
        return;
      }
      const ch = msg.chapter;
      if (!Number.isInteger(ch) || ch < 0 || ch > 4) {
        client.send({ t: 'rejected', why: 'bad chapter' });
        return;
      }
      const outcome = typeof msg.outcome === 'string' ? msg.outcome : '';
      if (!VALID_OUTCOMES.has(outcome)) {
        client.send({ t: 'rejected', why: 'bad outcome' });
        return;
      }
      const now = Date.now();
      const minMs = this.quickestMs();
      if (!run.marks.has(ch) && now - run.lastAt < minMs) {
        client.send({ t: 'rejected', why: 'too fast' });
        return;
      }
      const isNew = !run.marks.has(ch);
      if (isNew) {
        run.marks.set(ch, outcome);
        run.lastAt = now;
        if (msg.usedSquirrel === true) {
          this.stats.squirrels++;
          this.onChange();
        }
        if (msg.liar === true) {
          this.stats.liars++;
          this.onChange();
        }
      }

      const count = run.marks.size;
      if (count >= 5 && !run.tallied) {
        run.tallied = true;
        this.stats.completed++;
        const finalOutcome = run.marks.get(4);
        if (finalOutcome === 'call_out') this.stats.callOut++;
        else if (finalOutcome === 'take_win') this.stats.takeWin++;
        this.onChange();
      }

      if (client.id && isNew) {
        this.report(client.id, 'goal-progress', {
          label: count < 3 ? 'Pencil Marks (Vote)' : 'Childhood Complete (Idea)',
          current: count,
          target: count < 3 ? 3 : 5,
        });
        if (count >= 3 && !run.voteSent) {
          run.voteSent = true;
          this.report(client.id, 'grant-vote', { reason: 'three_pencil_marks' });
        }
        if (count >= 5 && !run.proposalSent) {
          run.proposalSent = true;
          this.report(client.id, 'grant-proposal', { reason: 'childhood_complete' });
        }
      }

      client.send({ t: 'marked', key, chapter: ch, count, stats: { ...this.stats } });
    }
  }
}
