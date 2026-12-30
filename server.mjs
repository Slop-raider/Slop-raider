// HTTP & WebSocket server for Wobbly Tower, adhering to PLATFORM.md.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { accept, frame } from './socket.mjs';
import { WorldStore, attachPersistence, resolveStorePath } from './storage.mjs';
import { WorldHall, plainName } from './world.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GOAL_TEXT = 'Place a thing that stays → Vote · Beat tower record → Idea';

const MAX_CONNECTIONS = 400;
const MAX_PER_IP = 32;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const assets = new Map();
const publicDir = new URL('./public/', import.meta.url);
for (const file of (await readdir(publicDir)).filter((f) => /^[\w-]+\.(mjs|js|html|css)$/.test(f))) {
  const body = await readFile(new URL('./public/' + file, import.meta.url));
  const ext = file.slice(file.lastIndexOf('.'));
  assets.set('/' + file, {
    body,
    type: MIME[ext] || 'application/octet-stream',
    tag: '"' + createHash('sha1').update(body).digest('base64url') + '"',
  });
}
if (assets.has('/index.html')) {
  assets.set('/', assets.get('/index.html'));
}

async function readInternalToken() {
  const token = (await readFile(tokenFile, 'utf8')).trim();
  if (!token) throw Error('Missing internal token');
  return token;
}

async function platformFetch(path, body) {
  const res = await fetch(platformUrl + '/internal/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      'X-Internal-Token': await readInternalToken(),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(3500),
  });
  if (!res.ok) throw Error(path + ' returned ' + res.status);
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

// --- Rewards: Only server-verified placements & tower records grant Ballot rewards. ---
async function grantPlacementRewards(socket, playerId, { height, isRecord, recordHeight }) {
  let progress;
  try {
    const target = Math.max(1, Math.round(recordHeight * 10));
    const current = Math.min(target, Math.round(height * 10));
    ({ progress } = await platformFetch('game/goal-progress', {
      player_id: playerId,
      label: isRecord ? 'New Tower Record!' : 'Height vs Record (dm)',
      current: isRecord ? target : current,
      target,
    }));
  } catch (err) {
    console.warn('Ballot progress unavailable:', err.message);
  }

  const rewards = [];
  const grants = [['Vote', 'vote', 'item_placed']];
  if (isRecord) grants.push(['Idea', 'proposal', 'tower_record']);

  for (const [label, kind, reason] of grants) {
    try {
      const res = await platformFetch('game/grant-' + kind, { player_id: playerId, reason });
      if (res.progress) progress = res.progress;
      if (res.granted) rewards.push(label);
    } catch (err) {
      console.warn('Ballot grant failed:', err.message);
    }
  }

  if (progress || rewards.length) {
    socket.send({ t: 'reward', rewards, progress, isRecord });
  }
}

function reportReward(socket, kind, payload) {
  if (kind !== 'placed') return;
  socket.chain = (socket.chain || Promise.resolve())
    .then(() => socket.asking)
    .then(() => socket.id && grantPlacementRewards(socket, socket.id, payload))
    .catch((err) => console.warn('Reward chain failed:', err.message));
}

// --- World & Connections ---
const store = new WorldStore();
const storeFile = resolveStorePath();
let flushStore = () => {};
try {
  flushStore = attachPersistence(store, storeFile);
} catch (err) {
  console.warn('World persistence unavailable:', err.message);
}

export const hall = new WorldHall({ store, report: reportReward });
const clients = new Set();
const packedCache = new WeakMap();

async function authenticate(socket) {
  const { player_id = '', token = '', name = '' } = socket.claims || {};
  if ([player_id, token, name].some((v) => typeof v !== 'string' || v.length > 512)) {
    return socket.line.close(1008);
  }
  try {
    const { auth, progress } = await platformFetch('auth/ensure', { player_id, token, name });
    if (!auth?.player_id || !auth.token) throw Error('Invalid platform auth');
    if (socket.line.closed) return;

    // One live crane seat per player: newest tab takes over cleanly.
    for (const other of clients) {
      if (other !== socket && other.id === auth.player_id) {
        other.line.close(4001);
      }
    }
    socket.id = auth.player_id;
    socket.name = plainName(auth.name);
    hall.identify(socket, socket.id, socket.name);
    socket.send({
      t: 'auth',
      auth: { player_id: auth.player_id, token: auth.token, name: auth.name },
      progress,
    });
  } catch (err) {
    console.warn('Platform auth unavailable (guest mode):', err.message);
    socket.send({ t: 'guest' });
  }
}

function handleMessage(socket, msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return socket.line.close(1008);
  }
  // Gentle leaky-bucket rate limiter (allows smooth 30Hz aiming while blocking floods)
  const now = performance.now();
  const cost = msg.t === 'aim' ? 28 : 160;
  socket.bucket = Math.max(socket.bucket ?? -Infinity, now - 5000) + cost;
  if (socket.bucket > now + 1200) {
    return socket.line.close(1008);
  }

  if (msg.t === 'hello' && !socket.greeted) {
    socket.greeted = true;
    if (typeof msg.auth?.name === 'string') {
      socket.name = plainName(msg.auth.name);
    }
    socket.claims = msg.auth && typeof msg.auth === 'object' ? msg.auth : {};
    // Join the tower immediately so players don't wait on auth roundtrip!
    hall.join(socket, typeof msg.towerId === 'string' ? msg.towerId : null);
    socket.asking = authenticate(socket).finally(() => {
      socket.asking = null;
    });
  } else if (!socket.greeted) {
    return;
  } else if (msg.t === 'switch' && typeof msg.towerId === 'string') {
    hall.join(socket, msg.towerId);
  } else if (msg.t === 'leave') {
    hall.leave(socket);
  } else {
    socket.room?.hear(socket, msg);
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function handleRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const path = (req.url || '/').split('?')[0];

  if (req.method === 'GET') {
    if (path === '/health') {
      return sendJson(res, 200, { status: 'ok', online_players: hall.onlinePlayers });
    }
    if (assets.has(path)) {
      const { body, type, tag } = assets.get(path);
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('ETag', tag);
      const inm = String(req.headers['if-none-match'] || '');
      if (inm.split(/\s*,\s*/).some((t) => t.replace(/^W\//, '') === tag)) {
        res.writeHead(304);
        return res.end();
      }
      res.writeHead(200, { 'Content-Type': type });
      return res.end(body);
    }
  }

  if (req.method === 'POST' && path === '/internal/rename') {
    const want = Buffer.from(await readInternalToken());
    const got = Buffer.from(String(req.headers['x-internal-token'] || ''));
    if (want.length !== got.length || !timingSafeEqual(want, got)) {
      return sendJson(res, 403, { error: 'forbidden' });
    }
    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 4096) return sendJson(res, 413, { error: 'too large' });
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return sendJson(res, 400, { error: 'bad json' });
    }
    if (typeof body?.player_id !== 'string' || typeof body.name !== 'string') {
      return sendJson(res, 400, { error: 'invalid payload' });
    }
    hall.rename(body.player_id, plainName(body.name));
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'not found' });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    console.error('HTTP error:', err.message);
    if (!res.headersSent) sendJson(res, 503, { error: 'unavailable' });
    else res.end();
  });
});

server.on('upgrade', (req, stream, head) => {
  stream.on('error', () => {});
  const ip = String(req.headers['x-real-ip'] || '');
  let sameIp = 0;
  if (ip) {
    for (const c of clients) if (c.ip === ip) sameIp++;
  }
  const path = (req.url || '').split('?')[0];
  if (path !== '/ws' || clients.size >= MAX_CONNECTIONS || sameIp >= MAX_PER_IP) {
    return stream.end(
      'HTTP/1.1 ' + (clients.size >= MAX_CONNECTIONS ? '503 Service Unavailable' : '404 Not Found') +
      '\r\nConnection: close\r\n\r\n'
    );
  }

  const socket = {
    name: 'GUEST',
    id: '',
    ip,
    room: null,
    send: (m) => socket.line.send(m),
    all: (m) => {
      if (m?.t === 'f' && socket.line.backlog() > 60000) return;
      let bytes = packedCache.get(m);
      if (!bytes) {
        bytes = frame(1, Buffer.from(JSON.stringify(m)));
        packedCache.set(m, bytes);
      }
      socket.line.push(bytes);
    },
  };

  const line = accept(req, stream, {
    onmessage: (m) => handleMessage(socket, m),
    onclose: () => {
      clients.delete(socket);
      hall.leave(socket);
    },
  });
  if (!line) return;
  socket.line = line;
  if (head?.length) stream.unshift(head);
  clients.add(socket);
});

setInterval(() => {
  const now = Date.now();
  for (const c of clients) {
    if (now - c.line.heard > 18000) c.line.end();
    else c.line.ping();
  }
}, 5000).unref();

setInterval(() => {
  try {
    hall.tick(Date.now());
  } catch (err) {
    console.error('World tick error:', err);
  }
}, 16).unref();

server.listen(port, host, () => {
  console.log('Wobbly Tower listening on', host + ':' + server.address().port, '| store:', storeFile || 'memory');
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, () => {
      try {
        flushStore();
      } catch {}
      process.exit(0);
    });
  }
  platformFetch('game/goal', { goal: GOAL_TEXT }).catch((err) => {
    console.warn('Ballot goal registration offline:', err.message);
  });
});
