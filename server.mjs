// The Little Fibbing Gazette's front desk: pages, sockets, who bought what, and
// the ballot. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { BACK, edition, editionOn, play, sums } from './public/gazette.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GOAL = 'Buy a house and live there for a year → Vote · Be better off at the end of it → Idea';
const MAX_CONNECTIONS = 400, MAX_PER_IP = 32, LONGEST_MESSAGE = 8192;
const MAX_BUYERS = 1500, MAX_SHOWN = 150; // buyers remembered per paper, and shown to one player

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
  return String(raw || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 16).trim() || 'A stranger';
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
const queues = new Map();
function errand(id, job) {
  const run = (queues.get(id) || Promise.resolve())
    .then(job)
    .catch((err) => console.warn('Ballot desk:', err.message))
    .finally(() => { if (queues.get(id) === run) queues.delete(id); });
  queues.set(id, run);
  return run;
}
function goal(c, current) {
  const player_id = c.id;
  if (current === c.goal) return;
  c.goal = current;
  errand(player_id, async () => {
    const r = await platform('game/goal-progress', { player_id, label: 'First year in your house', current, target: 3 });
    if (r.progress) c.send({ t: 'progress', progress: r.progress });
  });
}
function grant(c, kind, reason) {
  const player_id = c.id;
  errand(player_id, async () => {
    const r = await platform('game/grant-' + kind, { player_id, reason });
    c.send({ t: 'reward', kind, granted: r.granted === true, progress: r.progress });
  });
}

// ---------- the land registry ----------
// papers: edition number -> Map of player id -> { name, log, home: [i, price] | null }
const clients = new Set(), file = storePath(), now = () => editionOn(Date.now());
let today = now(), keep;
const papers = load(file, (saved) => {
  const out = new Map();
  for (const [n, buyers] of Object.entries(saved?.papers || {})) {
    const ed = onSale(Number(n)) && edition(Number(n)), m = new Map();
    if (!ed || !Array.isArray(buyers)) continue;
    for (const b of buyers) {
      const st = Array.isArray(b) && typeof b[0] === 'string' && play(ed, b[2]);
      if (st) m.set(b[0], { name: plainName(b[1]), log: b[2], home: st.home });
    }
    out.set(Number(n), m);
  }
  return out;
});
try {
  keep = keeper(file, () => ({ papers: Object.fromEntries([...papers].map(([n, m]) => [n, [...m].map(([id, b]) => [id, b.name, b.log])])) }), 4000);
} catch (err) { console.warn('Houses kept in memory only:', err.message); }

function onSale(n) { return Number.isInteger(n) && n <= now() && n >= now() - BACK; }
function midnight() {
  if (today === now()) return;
  today = now();
  for (const n of papers.keys()) if (!onSale(n)) papers.delete(n);
  keep?.changed();
  for (const c of clients) if (c.greeted) c.send({ t: 'day', today });
}
// A public handle for a purchase that gives away nothing about the player.
const handle = (n, id) => createHash('sha1').update(n + ':' + id).digest('base64url').slice(0, 10);
function street(c, n, news) {
  const all = [...(papers.get(n) || [])].filter(([, b]) => b.home), mine = all.find(([id]) => id === c.id)?.[1].home;
  // Keep the newest, but never lose the people who bought the same house.
  const near = mine ? all.filter(([, b]) => b.home.i === mine.i).slice(-MAX_SHOWN / 2) : [], shown = new Set([...all.slice(-MAX_SHOWN / 2), ...near]);
  c.send({ t: 'street', n, ...(news ? { news } : {}), rows: [...shown].map(([id, b]) => ({ id: handle(n, id), i: b.home.i, price: b.home.price, name: b.name, ...(id === c.id ? { mine: true } : {}) })) });
}
const starts = (long, short) => short.every((m, i) => JSON.stringify(m) === JSON.stringify(long[i]));
// The player sends their whole Saturday so far. It counts only if it carries on
// from what the registry already has; otherwise they get the registry's version.
function saturday(c, { n, log }) {
  if (!onSale(n)) return;
  const ed = edition(n), st = play(ed, log);
  if (!st) return c.send({ t: 'log', n, log: papers.get(n)?.get(c.id)?.log || [] });
  c.paper = n;
  if (!c.id) { if (st.home) { c.bought = true; street(c, n); } return; }
  let m = papers.get(n);
  const old = m?.get(c.id), before = old ? play(ed, old.log) : play(ed, []);
  if (old && (log.length <= old.log.length || !starts(log, old.log))) {
    if (JSON.stringify(log) !== JSON.stringify(old.log)) c.send({ t: 'log', n, log: old.log });
    c.bought = !!old.home;
    if (old.home) street(c, n);
    return;
  }
  if (!log.length) { c.bought = false; return; }
  if (!m) papers.set(n, m = new Map());
  if (!old && m.size >= MAX_BUYERS) m.delete(m.keys().next().value);
  m.set(c.id, { name: c.name, log: log.map((x) => [...x]), home: st.home });
  keep?.changed();
  c.bought = !!st.home;
  goal(c, st.done ? 3 : st.home ? 2 : 1);
  if (st.home) street(c, n);
  if (st.home && !before.home) for (const o of clients) if (o !== c && o.paper === n && o.bought) street(o, n, handle(n, c.id));
  if (st.done && !before.done) {
    grant(c, 'vote', 'first_year');
    if (sums(ed, st.home).line > 0) grant(c, 'proposal', 'better_off');
  }
}

async function authenticate(c) {
  const { player_id = '', token: secret = '', name = '' } = c.claims;
  if ([player_id, secret, name].some((v) => typeof v !== 'string' || v.length > 512)) return c.line.close(1008);
  try {
    const { auth, progress } = await platform('auth/ensure', { player_id, token: secret, name });
    if (!auth?.player_id || !auth.token) throw Error('no identity in the answer');
    if (c.line.closed) return;
    for (const o of clients) if (o !== c && o.id === auth.player_id) o.line.close(4001);
    c.claims = { player_id: auth.player_id, token: auth.token, name: auth.name || '' };
    c.id = auth.player_id;
    c.name = plainName(auth.name);
    c.send({ t: 'auth', auth: c.claims, progress });
  } catch (err) {
    console.warn('Ballot desk closed, carrying on as a guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
  // Either way the page now knows which paper is today's, and sends its Saturday.
  c.send({ t: 'day', today });
}

function onMessage(c, m) {
  if (!m || typeof m !== 'object' || typeof m.t !== 'string' || Array.isArray(m)) return c.line.close(1008);
  midnight();
  const at = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, at - 6000) + 250;
  if (c.bucket > at + 2000) return c.line.close(1008);
  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    authenticate(c);
  } else if (c.greeted && m.t === 'log') saturday(c, m);
}

// ---------- http ----------
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
async function onRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const path = (req.url || '/').split('?')[0];
  if (req.method === 'GET' && path === '/health') return json(res, 200, { status: 'ok', online_players: [...clients].filter((c) => c.greeted).length });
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
    const want = Buffer.from(await token()), got = Buffer.from(String(req.headers['x-internal-token'] || ''));
    if (want.length !== got.length || !timingSafeEqual(want, got)) return json(res, 403, { error: 'forbidden' });
    let raw = '', body;
    req.setEncoding('utf8');
    for await (const chunk of req) if ((raw += chunk).length > 4096) return json(res, 413, { error: 'too large' });
    try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad json' }); }
    if (typeof body?.player_id !== 'string' || typeof body.name !== 'string') return json(res, 400, { error: 'player_id and name needed' });
    const name = plainName(body.name);
    for (const c of clients) if (c.id === body.player_id) c.name = name;
    for (const m of papers.values()) { const b = m.get(body.player_id); if (b) b.name = name; }
    keep?.changed();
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
  try {
    const ip = String(req.headers['x-real-ip'] || ''), same = ip ? [...clients].filter((c) => c.ip === ip).length : 0;
    const full = clients.size >= MAX_CONNECTIONS || same >= MAX_PER_IP;
    if ((req.url || '').split('?')[0] !== '/ws' || full) {
      return stream.end(`HTTP/1.1 ${full ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
    }
    const c = { ip, id: '', name: 'A stranger', claims: {}, paper: null, bought: false, send(m) { if (c.line.backlog() < 4e6) c.line.send(m); else c.line.end(); } };
    const ws = accept(req, stream, { most: LONGEST_MESSAGE, onmessage: (m) => onMessage(c, m), onclose: () => { clients.delete(c); } });
    if (!ws) return;
    c.line = ws;
    clients.add(c);
    if (head?.length) stream.unshift(head);
  } catch (err) { console.error('Upgrade failed:', err); stream.destroy(); }
});

setInterval(() => {
  try {
    midnight();
    const at = Date.now();
    for (const c of clients) if (at - c.line.heard > 45_000) c.line.end(); else c.line.ping();
  } catch (err) { console.error('Tick failed:', err); }
}, 15_000).unref();

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

server.listen(port, host, () => {
  console.log('The gazette is out on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => { keep?.flush(); process.exit(0); });
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
