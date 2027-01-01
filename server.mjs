// HTTP and WebSocket front door. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { Gerald } from './gerald.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GOAL = 'Walk Gerald to the next gate → Vote · The next walker keeps your present → Vote · Say the “good boy” that makes him love something → Idea';
const PATIENCE = Number(process.env.SLOP_CHASE_MS) || 125_000; // between two tries for the same vote
const MAX_CONNECTIONS = 400, MAX_PER_IP = 32, LONGEST_MESSAGE = 4096;

const TYPES = { html: 'text/html', mjs: 'text/javascript', css: 'text/css' };
const assets = new Map(), publicDir = new URL('./public/', import.meta.url);
for (const file of await readdir(publicDir)) {
  const type = TYPES[/^[\w-]+\.(\w+)$/.exec(file)?.[1]];
  if (!type) continue;
  const body = await readFile(new URL(file, publicDir));
  assets.set('/' + file, { body, zip: gzipSync(body), type: type + '; charset=utf-8', tag: '"' + createHash('sha1').update(body).digest('base64url') + '"' });
}
assets.set('/', assets.get('/index.html'));

export function plainName(raw) {
  return String(raw || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 16).toUpperCase() || 'GUEST';
}

// ---------- the ballot desk ----------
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

const queues = new Map(); // one errand at a time per player
function errand(id, job) {
  const run = (queues.get(id) || Promise.resolve()).then(job).catch((err) => console.warn('Ballot desk:', err.message)).finally(() => { if (queues.get(id) === run) queues.delete(id); });
  queues.set(id, run);
  return run;
}
const VOTES = { delivered: 'gerald_delivered', kept: 'present_kept' };
const tell = (id, m) => gerald.online(id)?.send({ t: 'reward', ...m });
function report(kind, { id, current, target }) {
  if (kind === 'way') { errand(id, async () => { const r = await platform('game/goal-progress', { player_id: id, label: 'Metres to the next gate', current, target }); if (r.progress) tell(id, { kind, progress: r.progress }); }); return; }
  // Votes and ideas have cooldowns and walkers go home, so what somebody has earned stays
  // owed until the desk really hands it over.
  const due = (gerald.owed[id] ||= { votes: [], idea: false });
  if (VOTES[kind]) { if (due.votes.length < 3) due.votes.push(VOTES[kind]); } else due.idea = true;
  changed();
  errand(id, () => pay(id));
}
async function pay(id) {
  const due = gerald.owed[id];
  if (!due) return;
  due.tried = Date.now();
  if (due.votes.length) {
    const reason = due.votes[0], r = await platform('game/grant-vote', { player_id: id, reason });
    if (r.granted === true) due.votes.shift();
    tell(id, { kind: reason, granted: r.granted === true, progress: r.progress });
  }
  if (due.idea) {
    const r = await platform('game/grant-proposal', { player_id: id, reason: 'taught_gerald' });
    if (r.granted === true) due.idea = false;
    tell(id, { kind: 'taught', granted: r.granted === true, progress: r.progress });
  }
  if (!due.votes.length && !due.idea) delete gerald.owed[id];
  changed();
}
// Asks again for whatever is still owed, a few people at a time.
function chase() {
  const now = Date.now();
  let n = 0;
  for (const [id, due] of Object.entries(gerald.owed)) { if (now - (due.tried || 0) < PATIENCE) continue; if (++n > 8) break; due.tried = now; errand(id, () => pay(id)); }
}

// ---------- the dog ----------
let keep = null;
const changed = () => keep?.changed();
let file = storePath();
export const gerald = load(file, (saved) => new Gerald({ saved, report, onchange: changed, soonest: process.env.SLOP_SOONEST_MS ? Number(process.env.SLOP_SOONEST_MS) : undefined }));
try { keep = keeper(file, () => gerald.pack()); } catch (err) { console.warn('He will forget all this:', err.message); file = null; }

const clients = new Set();
async function authenticate(c) {
  const { player_id = '', token: secret = '', name = '' } = c.claims;
  if ([player_id, secret, name].some((v) => typeof v !== 'string' || v.length > 512)) return c.line.close(1008);
  try {
    const { auth, progress } = await platform('auth/ensure', { player_id, token: secret, name });
    if (!auth?.player_id || !auth.token) throw Error('no identity in the answer');
    if (c.line.closed) return;
    // The newest tab takes over.
    for (const o of clients) if (o !== c && o.id === auth.player_id) o.line.close(4001);
    c.claims = { player_id: auth.player_id, token: auth.token, name: auth.name || '' };
    c.send({ t: 'auth', auth: c.claims, progress });
    gerald.identify(c, auth.player_id, plainName(auth.name));
    if (gerald.owed[c.id]) errand(c.id, () => pay(c.id));
  } catch (err) {
    console.warn('Ballot desk closed, playing as a guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
}

const COST = { praise: 250, way: 250, start: 900, arrived: 900 };
function onMessage(c, m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return c.line.close(1008);
  const now = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, now - 6000) + (COST[m.t] || 400);
  if (c.bucket > now + 1500) return c.line.close(1008);
  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    gerald.join(c); // a dog can't wait for paperwork
    authenticate(c);
  } else if (c.greeted) gerald.hear(c, m);
}

// ---------- http ----------
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
async function onRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const path = (req.url || '/').split('?')[0];
  if (req.method === 'GET' && path === '/health') return json(res, 200, { status: 'ok', online_players: gerald.crowd.size });
  if ((req.method === 'GET' || req.method === 'HEAD') && assets.has(path)) {
    const { body, zip, type, tag } = assets.get(path);
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('ETag', tag);
    res.setHeader('Vary', 'Accept-Encoding');
    if (String(req.headers['if-none-match'] || '').split(/\s*,\s*/).some((t) => t.replace(/^W\//, '') === tag)) { res.writeHead(304); return res.end(); }
    const small = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    res.writeHead(200, { 'Content-Type': type, ...(small ? { 'Content-Encoding': 'gzip' } : {}) });
    return res.end(req.method === 'HEAD' ? undefined : small ? zip : body);
  }
  if (req.method === 'POST' && path === '/internal/rename') {
    const want = Buffer.from(await token()), got = Buffer.from(String(req.headers['x-internal-token'] || ''));
    if (want.length !== got.length || !timingSafeEqual(want, got)) return json(res, 403, { error: 'forbidden' });
    let raw = '', body;
    req.setEncoding('utf8');
    for await (const chunk of req) if ((raw += chunk).length > 4096) return json(res, 413, { error: 'too large' });
    try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad json' }); }
    if (typeof body?.player_id !== 'string' || typeof body.name !== 'string') return json(res, 400, { error: 'player_id and name needed' });
    gerald.rename(body.player_id, plainName(body.name));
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
  stream.on('error', () => {});
  const ip = String(req.headers['x-real-ip'] || ''), same = ip ? [...clients].filter((c) => c.ip === ip).length : 0;
  const full = clients.size >= MAX_CONNECTIONS || same >= MAX_PER_IP;
  if ((req.url || '').split('?')[0] !== '/ws' || full) return stream.end(`HTTP/1.1 ${full ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
  const c = { ip, id: '', name: 'GUEST', claims: {}, send(m) { if (c.line.backlog() < 4e6) c.line.send(m); else c.line.end(); } };
  const line = accept(req, stream, { most: LONGEST_MESSAGE, onmessage: (m) => onMessage(c, m), onclose: () => { clients.delete(c); gerald.leave(c); } });
  if (!line) return;
  c.line = line;
  clients.add(c);
  if (head?.length) stream.unshift(head);
});

setInterval(() => {
  const now = Date.now();
  for (const c of clients) if (now - c.line.heard > 45_000) c.line.end(); else c.line.ping();
}, 15_000).unref();
setInterval(() => { try { gerald.tick(); chase(); } catch (err) { console.error('Tick failed:', err); } }, 1000).unref();
process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

server.listen(port, host, () => {
  console.log('Gerald is waiting on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => { keep?.flush(); process.exit(0); });
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
