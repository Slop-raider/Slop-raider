// Server-side game session tracker, Ballot reward validator, and aggregate kitchen stats.
import { randomBytes } from 'node:crypto';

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
  }

  pack() {
    return { ...this.stats };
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
