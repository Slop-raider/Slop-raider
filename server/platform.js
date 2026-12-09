import fs from 'node:fs';
import crypto from 'node:crypto';
import { PLAYER_COLORS } from './config.js';

const PLATFORM_URL = (process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091').replace(/\/+$/, '');
const TOKEN_FILE = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';

let cachedToken = null;
let lastTokenLoad = 0;

export function getInternalToken() {
  const now = Date.now();
  if (cachedToken !== null && now - lastTokenLoad < 15000) {
    return cachedToken;
  }
  lastTokenLoad = now;
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      cachedToken = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
      return cachedToken;
    }
  } catch {
    // Fallback to empty token in local dev mode
  }
  cachedToken = '';
  return cachedToken;
}

export function verifyInternalHeader(req) {
  const expected = getInternalToken();
  if (!expected) return true; // Local dev without token file
  const got = String(req.headers['x-internal-token'] || '').trim();
  if (!got || got.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

async function platformRequest(method, path, body = null, timeoutMs = 4000) {
  const url = `${PLATFORM_URL}${path}`;
  const headers = {
    Accept: 'application/json',
  };
  const token = getInternalToken();
  if (token) {
    headers['X-Internal-Token'] = token;
  }
  const init = { method, headers, signal: AbortSignal.timeout(timeoutMs) };
  if (body !== null) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  try {
    const res = await fetch(url, init);
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = { raw: text };
    }
    if (!res.ok) {
      return { ok: false, status: res.status, data: json };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || 'unreachable' };
  }
}

// Local fallback store when slop-platform is not running (e.g. standalone testing)
const localPlayers = new Map();
let localBoss = { rank: 1, hp: 1200, max_hp: 1200, defeats: 0 };

function makeCallsign() {
  const adj = ['Neon', 'Cyber', 'Turbo', 'Acid', 'Pulse', 'Hyper', 'Glitch', 'Nova', 'Volt', 'Apex'];
  const noun = ['Raider', 'Viper', 'Ghost', 'Striker', 'Hunter', 'Runner', 'Spark', 'Knight', 'Drifter', 'Pilot'];
  const a = adj[Math.floor(Math.random() * adj.length)];
  const n = noun[Math.floor(Math.random() * noun.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${a}${n}${num}`;
}

function makeLocalProgress(p) {
  return {
    player_id: p.player_id,
    votes_available: p.votes_available,
    proposals_available: p.proposals_available,
    vote_cooldown_sec: Math.max(0, Math.ceil((p.next_vote_at - Date.now()) / 1000)),
    proposal_cooldown_sec: Math.max(0, Math.ceil((p.next_proposal_at - Date.now()) / 1000)),
    goal_label: p.goal_label || 'Raid Wave',
    goal_current: p.goal_current || 0,
    goal_target: p.goal_target || 3,
  };
}

export const platform = {
  async setGoal(goal) {
    const res = await platformRequest('POST', '/internal/game/goal', { goal });
    return res.ok;
  },

  async ensureAuth({ player_id = '', token = '', name = '' } = {}) {
    const res = await platformRequest('POST', '/internal/auth/ensure', {
      player_id: String(player_id || ''),
      token: String(token || ''),
      name: String(name || ''),
    });
    if (res.ok && res.data && res.data.auth) {
      return {
        fromPlatform: true,
        auth: res.data.auth,
        created: Boolean(res.data.created),
        progress: res.data.progress || null,
        boss: res.data.boss || null,
      };
    }

    // Standalone local fallback
    let rec = player_id && localPlayers.get(player_id);
    let created = false;
    if (!rec || (token && rec.token !== token)) {
      const id = player_id && !localPlayers.has(player_id) ? player_id : `local_${crypto.randomBytes(6).toString('hex')}`;
      rec = {
        player_id: id,
        token: token || crypto.randomBytes(12).toString('hex'),
        name: (name || '').trim().slice(0, 20) || makeCallsign(),
        color: PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)],
        votes_available: 0,
        proposals_available: 0,
        next_vote_at: 0,
        next_proposal_at: 0,
        goal_label: 'Raid Wave',
        goal_current: 0,
        goal_target: 3,
      };
      localPlayers.set(id, rec);
      created = true;
    } else if (name && name.trim()) {
      rec.name = name.trim().slice(0, 20);
    }

    return {
      fromPlatform: false,
      auth: {
        player_id: rec.player_id,
        token: rec.token,
        name: rec.name,
        color: rec.color,
      },
      created,
      progress: makeLocalProgress(rec),
      boss: { ...localBoss },
    };
  },

  async updateGoalProgress(player_id, label, current, target) {
    if (!player_id) return null;
    const res = await platformRequest('POST', '/internal/game/goal-progress', {
      player_id,
      label,
      current,
      target,
    });
    if (res.ok) {
      if (res.data?.progress) return res.data.progress;
      return this.getPlayerProgress(player_id);
    }
    const rec = localPlayers.get(player_id);
    if (rec) {
      rec.goal_label = label;
      rec.goal_current = current;
      rec.goal_target = target;
      return makeLocalProgress(rec);
    }
    return null;
  },

  async getPlayerProgress(player_id) {
    if (!player_id) return null;
    const res = await platformRequest('GET', `/internal/player/progress?player_id=${encodeURIComponent(player_id)}`);
    if (res.ok && res.data?.progress) {
      return res.data.progress;
    }
    const rec = localPlayers.get(player_id);
    return rec ? makeLocalProgress(rec) : null;
  },

  async grantVote(player_id, reason = 'wave_clear') {
    if (!player_id) return { granted: false, progress: null };
    const res = await platformRequest('POST', '/internal/game/grant-vote', {
      player_id,
      reason,
    });
    if (res.ok && res.data) {
      return {
        granted: Boolean(res.data.granted),
        progress: res.data.progress || null,
      };
    }
    const rec = localPlayers.get(player_id);
    if (!rec) return { granted: false, progress: null };
    const now = Date.now();
    if (now >= rec.next_vote_at) {
      rec.votes_available += 1;
      rec.next_vote_at = now + 120000;
      return { granted: true, progress: makeLocalProgress(rec) };
    }
    return { granted: false, progress: makeLocalProgress(rec) };
  },

  async grantProposal(player_id, reason = 'boss_kill') {
    if (!player_id) return { granted: false, progress: null };
    const res = await platformRequest('POST', '/internal/game/grant-proposal', {
      player_id,
      reason,
    });
    if (res.ok && res.data) {
      return {
        granted: Boolean(res.data.granted),
        progress: res.data.progress || null,
      };
    }
    const rec = localPlayers.get(player_id);
    if (!rec) return { granted: false, progress: null };
    const now = Date.now();
    if (now >= rec.next_proposal_at) {
      rec.proposals_available += 1;
      rec.next_proposal_at = now + 3600000;
      return { granted: true, progress: makeLocalProgress(rec) };
    }
    return { granted: false, progress: makeLocalProgress(rec) };
  },

  async renamePlayer({ player_id, token, name }) {
    const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!clean) return { ok: false, name: '' };
    const res = await platformRequest('POST', '/internal/game/rename', {
      player_id,
      token,
      name: clean,
    });
    if (res.ok) {
      return { ok: true, name: res.data?.name || res.data?.auth?.name || clean };
    }
    const rec = localPlayers.get(player_id);
    if (rec) {
      rec.name = clean;
      return { ok: true, name: clean };
    }
    return { ok: true, name: clean };
  },

  async getBoss() {
    const res = await platformRequest('GET', '/internal/game/boss');
    if (res.ok && res.data) {
      const b = res.data.boss || res.data;
      if (typeof b.rank === 'number') {
        localBoss = {
          rank: Math.max(1, Math.floor(b.rank)),
          hp: Number(b.hp ?? 1200),
          max_hp: Number(b.max_hp ?? 1200),
          defeats: Math.max(0, Math.floor(Number(b.defeats ?? 0))),
        };
        return { ...localBoss };
      }
    }
    return { ...localBoss };
  },

  async saveBoss(boss, flush = true) {
    localBoss = {
      rank: Math.max(1, Math.floor(boss.rank)),
      hp: Math.max(0, Math.round(boss.hp)),
      max_hp: Math.max(1, Math.round(boss.max_hp)),
      defeats: Math.max(0, Math.floor(boss.defeats)),
    };
    await platformRequest('POST', '/internal/game/boss', {
      boss: localBoss,
      flush,
    });
    return { ...localBoss };
  },
};
