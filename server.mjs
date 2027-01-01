// HTTP and WebSocket front door for Breakfast Without Blame. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { Bedroom } from './bedroom.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GOAL = 'Get breakfast without being blamed → Vote · Be lying down already when your own mischief crashes, and still get breakfast → Idea';
const MAX_CONNECTIONS = 400;
const MAX_PER_IP = 32;
const LONGEST_MESSAGE = 32768;

const TYPES = { html: 'text/html', mjs: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' };
const assets = new Map();
const publicDir = new URL('./public/', import.meta.url);
for (const file of await readdir(publicDir)) {
  const type = TYPES[/^[\w-]+\.(\w+)$/.exec(file)?.[1]];
  if (!type) continue;
  const body = await readFile(new URL(file, publicDir));
  assets.set('/' + file, {
    body,
    zip: gzipSync(body),
    type: type + '; charset=utf-8',
    tag: '"' + createHash('sha1').update(body).digest('base64url') + '"',
  });
}
assets.set('/', assets.get('/index.html'));

export function plainName(raw) {
  return String(raw || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 16).toUpperCase() || 'GUEST';
}

// ---------- Platform Ballot desk ----------
async function token() {
  const t = (await readFile(tokenFile, 'utf8')).trim();
  if (!t) throw Error('empty internal token');
  return t;
}

async function platform(path, body) {
  const res = await fetch(platformUrl + '/internal/' + path, {
    method: 'POST',
    headers: { 'X-Internal-Token': await token(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw Error(path + ' answered ' + res.status);
  return JSON.parse((await res.text()) || '{}');
}

const queues = new Map();
function errand(id, job) {
  const run = (queues.get(id) || Promise.resolve())
    .then(job)
    .catch((err) => console.warn('Ballot desk:', err.message))
    .finally(() => { if (queues.get(id) === run) queues.delete(id); });
  queues.set(id, run);
  return run;
}

function report(id, kind, body) {
  errand(id, async () => {
    const { progress, granted } = await platform('game/' + kind, { player_id: id, ...body });
    for (const c of clients) {
      if (c.id === id) c.send({ t: 'reward', progress, granted, kind });
    }
  });
}

const clients = new Set();
// Everyone's bedroom has a different visitor, so each client gets its own message, or none.
function broadcast(messageFor) {
  for (const c of clients) {
    const msg = c.greeted && messageFor(c);
    if (msg) c.send(msg);
  }
}

let keep = null;
const file = storePath();
const world = load(file, (saved) => new Bedroom(saved, () => keep?.changed(), report, broadcast));
try {
  keep = keeper(file, () => world.pack());
} catch (err) {
  console.warn('Bedroom in memory only:', err.message);
}

async function authenticate(c) {
  const { player_id = '', token: secret = '', name = '' } = c.claims;
  if ([player_id, secret, name].some((v) => typeof v !== 'string' || v.length > 512)) return c.line.close(1008);
  try {
    const { auth, progress } = await platform('auth/ensure', { player_id, token: secret, name });
    if (!auth?.player_id || !auth.token) throw Error('no identity in the answer');
    if (c.line.closed) return;
    // Newest tab takes over.
    for (const o of clients) if (o !== c && o.id === auth.player_id) o.line.close(4001);
    c.claims = { player_id: auth.player_id, token: auth.token, name: auth.name || '' };
    c.send({ t: 'auth', auth: c.claims, progress });
    c.id = auth.player_id;
    c.name = plainName(auth.name);
    world.welcome(c);
  } catch (err) {
    console.warn('Ballot desk unavailable, playing as guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
}

function onMessage(c, m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return c.line.close(1008);
  const now = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, now - 6000) + (m.t === 'progress' ? 200 : 400);
  if (c.bucket > now + 2000) return c.line.close(1008);
  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    c.send(world.snapshot(c));
    authenticate(c);
  } else if (c.greeted) {
    world.hear(c, m);
  }
}

// ---------- HTTP ----------
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function onRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const path = (req.url || '/').split('?')[0];
  if (req.method === 'GET' && path === '/health') {
    return json(res, 200, { status: 'ok', online_players: [...clients].filter((c) => c.greeted).length });
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && assets.has(path)) {
    const { body, zip, type, tag } = assets.get(path);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('ETag', tag);
    res.setHeader('Vary', 'Accept-Encoding');
    if (String(req.headers['if-none-match'] || '').split(/\s*,\s*/).some((t) => t.replace(/^W\//, '') === tag)) {
      res.writeHead(304);
      return res.end();
    }
    const small = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    res.writeHead(200, { 'Content-Type': type, ...(small ? { 'Content-Encoding': 'gzip' } : {}) });
    return res.end(req.method === 'HEAD' ? undefined : small ? zip : body);
  }
  if (req.method === 'POST' && path === '/internal/rename') {
    const want = Buffer.from(await token());
    const got = Buffer.from(String(req.headers['x-internal-token'] || ''));
    if (want.length !== got.length || !timingSafeEqual(want, got)) return json(res, 403, { error: 'forbidden' });
    let raw = '';
    let body;
    req.setEncoding('utf8');
    for await (const chunk of req) if ((raw += chunk).length > 4096) return json(res, 413, { error: 'too large' });
    try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad json' }); }
    if (typeof body?.player_id !== 'string' || typeof body.name !== 'string') {
      return json(res, 400, { error: 'player_id and name needed' });
    }
    const clean = plainName(body.name);
    for (const c of clients) if (c.id === body.player_id) { c.name = clean; }
    world.rename(body.player_id, clean);
    return json(res, 200, { ok: true });
  }
  return json(res, 404, { error: 'not found' });
}

const server = http.createServer((req, res) => {
  onRequest(req, res).catch((err) => {
    console.error('Request failed:', err.message);
    if (res.headersSent) res.end();
    else json(res, 503, { error: 'unavailable' });
  });
});

server.on('upgrade', (req, stream, head) => {
  try {
    stream.on('error', () => {});
    const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const same = ip ? [...clients].filter((c) => c.ip === ip).length : 0;
    const full = clients.size >= MAX_CONNECTIONS || same >= MAX_PER_IP;
    if ((req.url || '').split('?')[0] !== '/ws' || full) {
      return stream.end(`HTTP/1.1 ${full ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
    }
    const c = {
      ip,
      id: '',
      name: 'GUEST',
      claims: {},
      send(m) { if (c.line.backlog() < 4e6) c.line.send(m); else c.line.end(); },
    };
    const line = accept(req, stream, {
      most: LONGEST_MESSAGE,
      onmessage: (m) => onMessage(c, m),
      onclose: () => { clients.delete(c); },
    });
    if (!line) return;
    c.line = line;
    clients.add(c);
    if (head?.length) stream.unshift(head);
  } catch (err) {
    console.error('Upgrade failed:', err);
    stream.destroy();
  }
});

setInterval(() => {
  try {
    const now = Date.now();
    for (const c of clients) {
      if (now - c.line.heard > 45_000) c.line.end();
      else c.line.ping();
    }
  } catch (err) {
    console.error('Heartbeat failed:', err);
  }
}, 15_000).unref();

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

server.listen(port, host, () => {
  console.log('Breakfast Without Blame listening on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, () => { keep?.flush(); process.exit(0); });
  }
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
