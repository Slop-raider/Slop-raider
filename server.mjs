// HTTP and WebSocket front door of the shadow theatre. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { dayOf, titleOf, valid, judge, held, validSpans, SECONDS } from './public/stage.mjs';
import { randomUUID } from 'node:crypto';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GASPS = 3, GOAL = `Get a gasp with your shadow story → Vote · Get ${GASPS} gasps in one story → Idea`;
const MAX_CONNECTIONS = 400, MAX_PER_IP = 32, LONGEST_MESSAGE = 65536;

const TYPES = { html: 'text/html', mjs: 'text/javascript', css: 'text/css' };
const assets = new Map(), publicDir = new URL('./public/', import.meta.url);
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

const clients = new Set();
const NIGHTS = 3, PER_NIGHT = 120, PER_TELLER = 5, WATCHERS = 60;
const file = storePath();
let keep, today = dayOf();
// nights: { date: { opener, shows: [{ id, by, name, date, props, moves, twigs, marks, seen: [{ by, name, spans }], read }] } }
const nights = load(file, (saved) => (saved?.nights && typeof saved.nights === 'object' ? saved.nights : {}));
try { keep = keeper(file, () => ({ nights }), 4000); } catch (err) { console.warn('Shows in memory only:', err.message); }

// Five seconds of wide eyes is a full heart; the average leans towards shows many have seen.
export const love = (show) => show.seen.reduce((s, e) => s + Math.min(1, held(e.spans) / 75), 0);
const loved = (show) => love(show) / (show.seen.length + 1.5);

function night() {
  const date = dayOf();
  if (!nights[date] || date !== today) {
    today = date;
    const before = Object.keys(nights).filter((d) => d < date).sort().at(-1);
    const best = (nights[before]?.shows || []).filter((s) => love(s) > 0).sort((a, b) => loved(b) - loved(a))[0];
    nights[date] ||= { opener: best?.id || null, shows: [] };
    for (const d of Object.keys(nights).sort().slice(0, -NIGHTS)) delete nights[d];
    keep?.changed();
    for (const c of clients) if (c.greeted) programme(c);
  }
  return nights[date];
}
const everything = () => Object.values(nights).flatMap((n) => n.shows);
const find = (id) => everything().find((s) => s.id === id);
const seenBy = (c, show) => c.seen.has(show.id) || (c.id && show.seen.some((e) => e.by === c.id));

const line = (c, s) => ({ id: s.id, name: s.name, date: s.date, props: s.props, marks: s.marks, eyes: s.seen.length, love: Math.round(love(s) * 10) / 10, mine: !!c.id && s.by === c.id, watched: seenBy(c, s) });
function programme(c) {
  const n = nights[today] || night(), opener = n.opener && find(n.opener);
  const mine = c.id ? everything().filter((s) => s.by === c.id).reverse() : [];
  c.send({
    t: 'night', date: today, title: titleOf(today), count: n.shows.length,
    opener: opener ? line(c, opener) : null,
    shows: [...n.shows].sort((a, b) => loved(b) - loved(a)).filter((s) => s !== opener).slice(0, 40).map((s) => line(c, s)),
    mine: mine.map((s) => ({ ...line(c, s), fresh: s.seen.length - s.read })),
  });
}
function play(c, s) {
  const own = !!c.id && s.by === c.id;
  c.playing = { id: s.id, at: performance.now() };
  c.seen.add(s.id);
  c.send({ t: 'show', show: { ...line(c, s), moves: s.moves, twigs: s.twigs, title: titleOf(s.date), opener: s.id === nights[today]?.opener, watchers: s.seen.filter((e) => e.by !== c.id).slice(-40).map(({ name, spans }) => ({ name, spans })) } });
  if (own && s.read !== s.seen.length) { s.read = s.seen.length; keep?.changed(); }
}
function next(c) {
  const n = night(), opener = n.opener && find(n.opener), fits = (s) => s && !(c.id && s.by === c.id) && !seenBy(c, s);
  if (fits(opener)) return play(c, opener);
  // Everybody gets an audience: the least watched goes first.
  const [s] = n.shows.filter(fits).sort((a, b) => a.seen.length - b.seen.length || a.order - b.order);
  c.playing = null;
  if (s) play(c, s); else c.send({ t: 'show', show: null });
}
function react(c, m) {
  const show = find(m.id), p = c.playing;
  if (!show || !c.id || show.by === c.id || p?.id !== show.id || !validSpans(m.spans) || performance.now() - p.at < (SECONDS - 3) * 1000) return;
  c.playing = null;
  const old = show.seen.findIndex((e) => e.by === c.id), entry = { by: c.id, name: c.name, spans: m.spans };
  if (old >= 0) show.seen[old] = entry;
  else {
    if (show.seen.length >= WATCHERS) return;
    show.seen.push(entry);
    for (const o of clients) if (o.id === show.by) { o.send({ t: 'eyes', id: show.id, name: c.name, wide: held(m.spans) > 0 }); programme(o); }
  }
  keep?.changed();
  programme(c);
}
function goal(c, current) {
  const player_id = c.id;
  if (!player_id || current === c.goal) return;
  c.goal = current;
  errand(player_id, async () => {
    const r = await platform('game/goal-progress', { player_id, label: 'Gasps in one story', current, target: GASPS });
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
function tell(c, m) {
  const began = c.began;
  c.began = 0;
  const show = { props: m.props, moves: m.moves, twigs: m.twigs };
  if (!valid(show) || !began || performance.now() - began < (SECONDS - 3) * 1000) return c.send({ t: 'pinned', id: null });
  const tonight = night(), n = nights[m.date] || tonight, marks = judge(show);
  if (!c.id) return c.send({ t: 'pinned', id: null });
  goal(c, Math.min(GASPS, marks.gasp));
  if (marks.gasp) grant(c, 'vote', 'first_gasp');
  if (marks.gasp >= GASPS) grant(c, 'proposal', 'three_gasps');
  if (!show.moves.length) return c.send({ t: 'pinned', id: null });
  const own = n.shows.filter((s) => s.by === c.id);
  const drop = own.length >= PER_TELLER ? own : n.shows.length >= PER_NIGHT ? n.shows : null;
  if (drop) { const [worst] = [...drop].sort((a, b) => loved(a) - loved(b)); n.shows.splice(n.shows.indexOf(worst), 1); }
  const id = randomUUID().slice(0, 13);
  n.shows.push({ id, by: c.id, name: c.name, date: nights[m.date] ? m.date : today, ...show, marks, seen: [], read: 0, order: Date.now() });
  keep?.changed();
  c.send({ t: 'pinned', id });
  for (const o of clients) if (o.greeted) programme(o);
}
function act(c, m) {
  if (m.t === 'next') return next(c);
  if (m.t === 'get') { const s = find(m.id); if (s) play(c, s); else c.send({ t: 'show', show: null }); return; }
  if (m.t === 'react') return react(c, m);
  if (m.t === 'begin') { c.began = performance.now(); return; }
  if (m.t === 'tell') return tell(c, m);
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
    c.send({ t: 'auth', auth: c.claims, progress });
    c.id=auth.player_id;
    c.name=plainName(auth.name);
    programme(c);
  } catch (err) {
    console.warn('Ballot desk closed, carrying on as a guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
}

const COST = new Map([['tell', 1500], ['get', 400], ['next', 400]]);
function onMessage(c, m) {
  if (!m || typeof m !== 'object' || typeof m.t !== 'string' || Array.isArray(m)) return c.line.close(1008);
  night();
  const now = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, now - 6000) + (COST.get(m.t) || 250);
  if (c.bucket > now + 2000) return c.line.close(1008);
  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    programme(c);
    authenticate(c);
  } else if (c.greeted) act(c, m);
}

// ---------- http ----------
function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
async function onRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const path = (req.url || '/').split('?')[0];
  if (req.method === 'GET' && path === '/health') return json(res, 200, { status: 'ok', online_players: [...clients].filter(c=>c.greeted).length });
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
    const name=plainName(body.name);
    for(const c of clients) if(c.id===body.player_id) c.name=name;
    for (const s of everything()) {
      if (s.by === body.player_id) s.name = name;
      for (const e of s.seen) if (e.by === body.player_id) e.name = name;
    }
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
    const c = {
      ip,
      id: '',
      name: 'A stranger',
      claims: {},
      seen: new Set(),
      send(m) { if (c.line.backlog() < 4e6) c.line.send(m); else c.line.end(); },
    };
    const ws = accept(req, stream, {
      most: LONGEST_MESSAGE,
      onmessage: (m) => onMessage(c, m),
      onclose: () => { clients.delete(c); },
    });
    if (!ws) return;
    c.line = ws;
    clients.add(c);
    if (head?.length) stream.unshift(head);
  } catch(err){console.error('Upgrade failed:',err); stream.destroy();}
});

setInterval(() => {
  try {
    night();
    const now = Date.now();
    for (const c of clients) if (now - c.line.heard > 45_000) c.line.end(); else c.line.ping();
  } catch(err){console.error("Tick failed:",err);}
}, 15_000).unref();

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

night();
server.listen(port, host, () => {
  console.log('The shadow theatre is open on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => { keep?.flush(); process.exit(0); });
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
