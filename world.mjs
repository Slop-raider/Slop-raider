// Server-side shared valley state, deterministic replay verification, and ballot hooks.
import {
  GRID_LEN, initialValley, encodeBeds, decodeBeds, evolveValley, defaultVillages,
} from './public/valley.mjs';
import { replayTape, summarizeRun } from './public/sim.mjs';

export function cleanRiverName(raw) {
  const s = String(raw || '')
    .replace(/[^\p{L}\p{N}' -]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return s ? s.toUpperCase() : 'SILVER TRICKLE';
}

function hydrateState(saved) {
  if (!saved || typeof saved !== 'object') return initialValley();
  const base = initialValley();
  const beds = saved.beds ? Array.from(decodeBeds(saved.beds)) : base.beds;
  if (beds.length !== GRID_LEN) return base;
  return {
    rev: Number.isInteger(saved.rev) && saved.rev > 0 ? saved.rev : 1,
    runs: Number.isInteger(saved.runs) && saved.runs >= 0 ? saved.runs : 0,
    beds,
    villages: Array.isArray(saved.villages) && saved.villages.length ? saved.villages : defaultVillages(),
    bridges: Array.isArray(saved.bridges) ? saved.bridges.slice(0, 12) : base.bridges,
    oxbows: Array.isArray(saved.oxbows) ? saved.oxbows.slice(0, 14) : base.oxbows,
    rivers: Array.isArray(saved.rivers) ? saved.rivers.slice(0, 300) : [],
  };
}

export class World {
  constructor(saved, onChange, report, broadcast) {
    this.data = hydrateState(saved);
    this.onChange = onChange;
    this.report = report;
    this.broadcast = broadcast;
    this.seenKeys = new Set();
    // Ring buffer of recent valley revisions so concurrent players replay cleanly
    // against the exact erosion grid they started on.
    this.revisions = new Map();
    this.rememberRevision();
  }

  rememberRevision() {
    this.revisions.set(this.data.rev, {
      rev: this.data.rev,
      beds: Uint8Array.from(this.data.beds),
      villages: this.data.villages.map((v) => ({ ...v })),
      bridges: this.data.bridges.map((b) => ({ ...b })),
      oxbows: this.data.oxbows.map((o) => ({ ...o })),
    });
    if (this.revisions.size > 32) {
      const oldest = this.revisions.keys().next().value;
      this.revisions.delete(oldest);
    }
  }

  pack() {
    return {
      rev: this.data.rev,
      runs: this.data.runs,
      beds: encodeBeds(this.data.beds),
      villages: this.data.villages,
      bridges: this.data.bridges,
      oxbows: this.data.oxbows,
      rivers: this.data.rivers,
    };
  }

  snapshot() {
    return {
      t: 'valley',
      rev: this.data.rev,
      runs: this.data.runs,
      beds: encodeBeds(this.data.beds),
      villages: this.data.villages,
      bridges: this.data.bridges,
      oxbows: this.data.oxbows,
      rivers: this.data.rivers.slice(0, 24),
    };
  }

  rename(playerId, newName) {
    if (!playerId || !newName) return;
    let changed = false;
    for (const r of this.data.rivers) {
      if (r.playerId === playerId && r.playerName !== newName) {
        r.playerName = newName;
        changed = true;
      }
    }
    if (changed) {
      this.onChange?.();
      this.broadcast?.(this.snapshot());
    }
  }

  hear(client, msg) {
    if (msg.t === 'progress') {
      if (!client.id) return;
      const stage = Math.max(0, Math.min(2, msg.stage | 0));
      if (stage > (client.lastStage || 0)) {
        client.lastStage = stage;
        this.report?.(client.id, 'goal-progress', {
          label: 'Journey to the Sea',
          current: stage,
          target: 3,
        });
      }
      return;
    }

    if (msg.t === 'finish') {
      const key = typeof msg.key === 'string' ? msg.key.slice(0, 64) : '';
      if (!key || this.seenKeys.has(key)) {
        client.send({ t: 'saved', key, duplicate: true, valley: this.snapshot() });
        return;
      }
      if (!Array.isArray(msg.tape) || msg.tape.length === 0 || msg.tape.length > 4000) {
        client.send({ t: 'rejected', key, reason: 'invalid_tape' });
        return;
      }

      const rev = Number.isInteger(msg.rev) ? msg.rev : this.data.rev;
      const startValley = this.revisions.get(rev) || this.revisions.get(this.data.rev);
      const sim = replayTape(startValley, msg.tape);
      const summary = summarizeRun(sim);

      if (!summary.finished) {
        client.send({ t: 'rejected', key, reason: 'not_at_sea' });
        return;
      }

      this.seenKeys.add(key);
      if (this.seenKeys.size > 2000) {
        const oldest = this.seenKeys.values().next().value;
        this.seenKeys.delete(oldest);
      }

      const riverName = cleanRiverName(msg.riverName);
      evolveValley(this.data, {
        spine: sim.trail,
        riverName,
        playerName: client.name || 'GUEST',
        playerId: client.id || '',
        summary,
      });
      this.rememberRevision();
      this.onChange?.();
      client.lastStage = 0;

      const snap = this.snapshot();
      client.send({
        t: 'saved',
        key,
        riverName,
        summary,
        valley: snap,
      });
      this.broadcast?.(snap, client);

      // Server-validated Ballot rewards
      if (client.id) {
        this.report?.(client.id, 'goal-progress', {
          label: 'Journey to the Sea',
          current: 3,
          target: 3,
        });
        if (summary.earnsVote) {
          this.report?.(client.id, 'grant-vote', { reason: 'river_sea' });
        }
        if (summary.earnsProposal) {
          this.report?.(client.id, 'grant-proposal', { reason: 'valley_master' });
        }
      }
    }
  }
}
