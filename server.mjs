// HTTP and WebSocket server for Every Blink. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import {
  NIGHT_LENGTH, MAX_MISTAKES, VOTE_BLINKS, IDEA_BLINKS,
  validDeck, hitMutation,
} from './public/room.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';

const GOAL = 'Spot 5 changes → Vote · Reach 6:00 AM (12 blinks) → Idea';
const MAX_CONNECTIONS = 400;
const MAX_PER_IP = 32;
const LONGEST_MESSAGE = 16384;
const LIMIT = 60;
const PER_SLEEPER = 4;

const TYPES = { html: 'text/html', mjs: 'text/javascript', css: 'text/css' };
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
  return String(raw || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 16).trim() || 'A sleeper';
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

// ---------- Tonight's Sleepers (Morning Flipbook ledger) ----------
const clients = new Set();
const file = storePath();
const dateStr = () => new Date(Date.now()).toISOString().slice(0, 10);
let tonight = dateStr();
let keep;

function validSleeper(r) {
  return Boolean(
    r && typeof r.id === 'string' && typeof r.name === 'string'
    && validDeck(r.deck)
    && Number.isInteger(r.spotted) && r.spotted >= 0 && r.spotted <= NIGHT_LENGTH
    && Number.isInteger(r.mistakes) && r.mistakes >= 0 && r.mistakes <= MAX_MISTAKES,
  );
}

let nights = load(file, (saved) => (
  saved?.date === tonight && Array.isArray(saved.nights)
    ? saved.nights.filter(validSleeper)
    : []
));

try {
  keep = keeper(file, () => ({ date: tonight, nights }), 4000);
} catch (err) {
  console.warn('Sleep log in memory only:', err.message);
}

function rollMidnight() {
  if (tonight === dateStr()) return;
  tonight = dateStr();
  nights = [];
  keep?.changed();
}

function publicRow(r) {
  return {
    id: r.id,
    name: r.name,
    survived: r.survived,
    spotted: r.spotted,
    mistakes: r.mistakes,
    missed: r.missed || null,
    deck: r.deck,
  };
}

function saveNight(c, { survived, missed }) {
  if (!c.id || !c.night) return;
  const r = c.night;
  if (!survived && r.step < 1) return;
  const own = nights.filter((n) => n.by === c.id);
  if (own.length >= PER_SLEEPER) nights.splice(nights.indexOf(own[0]), 1);
  if (nights.length >= LIMIT) nights.shift();
  nights.push({
    id: randomUUID(),
    by: c.id,
    name: c.name,
    survived: Boolean(survived),
    spotted: r.step,
    mistakes: r.mistakes,
    missed: missed || null,
    deck: r.deck,
  });
  keep?.changed();
}

function reportGoal(c, current) {
  const player_id = c.id;
  if (!player_id || current === c.goal) return;
  c.goal = current;
  errand(player_id, async () => {
    const r = await platform('game/goal-progress', {
      player_id,
      label: 'Blinks spotted',
      current,
      target: IDEA_BLINKS,
    });
    if (r.progress) c.send({ t: 'progress', progress: r.progress });
  });
}

function grant(c, kind, reason) {
  const player_id = c.id;
  if (!player_id) return;
  errand(player_id, async () => {
    const r = await platform('game/grant-' + kind, { player_id, reason });
    c.send({ t: 'reward', kind, granted: r.granted === true, progress: r.progress });
  });
}

function act(c, m) {
  const now = performance.now();

  if (m.t === 'begin') {
    if (!validDeck(m.deck)) return;
    c.night = {
      deck: m.deck.slice(),
      at: now,
      lastAt: now,
      step: 0,
      mistakes: 0,
      done: false,
      voteGiven: false,
      ideaGiven: false,
    };
    return;
  }

  if (m.t === 'spot') {
    const r = c.night;
    if (!r || r.done) return;
    if (m.step !== r.step || r.step >= NIGHT_LENGTH) return;
    if (now - r.lastAt < 250) return; // guard against scripted instant replay
    const id = r.deck[r.step];
    if (!hitMutation(id, m.x, m.y)) return;

    r.step++;
    r.lastAt = now;
    reportGoal(c, r.step);

    if (r.step >= VOTE_BLINKS && !r.voteGiven) {
      r.voteGiven = true;
      grant(c, 'vote', 'five_blinks');
    }
    if (r.step >= IDEA_BLINKS && !r.ideaGiven) {
      r.ideaGiven = true;
      r.done = true;
      grant(c, 'proposal', 'reached_dawn');
      saveNight(c, { survived: true, missed: null });
      c.send({ t: 'saved', survived: true, spotted: r.step });
    }
    return;
  }

  if (m.t === 'wrong') {
    const r = c.night;
    if (!r || r.done) return;
    r.mistakes = Math.min(MAX_MISTAKES, r.mistakes + 1);
    if (r.mistakes >= MAX_MISTAKES) {
      r.done = true;
      const missed = r.deck[r.step] || null;
      saveNight(c, { survived: false, missed });
      c.send({ t: 'saved', survived: false, spotted: r.step });
    }
    return;
  }

  if (m.t === 'sleepers') {
    c.send({ t: 'sleepers', rows: nights.map(publicRow).reverse() });
  }
}

async function authenticate(c) {
  const { player_id = '', token: secret = '', name = '' } = c.claims;
  if ([player_id, secret, name].some((v) => typeof v !== 'string' || v.length > 512)) {
    return c.line.close(1008);
  }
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
    if (!c.line.closed) {
      setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
    }
  }
}

const COST = new Map([['begin', 600], ['sleepers', 800], ['spot', 180], ['wrong', 180]]);
function onMessage(c, m) {
  if (!m || typeof m !== 'object' || typeof m.t !== 'string' || Array.isArray(m)) {
    return c.line.close(1008);
  }
  rollMidnight();
  const now = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, now - 6000) + (COST.get(m.t) || 250);
  if (c.bucket > now + 2400) return c.line.close(1008);

  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    authenticate(c);
  } else if (c.greeted) {
    act(c, m);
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
    return json(res, 200, {
      status: 'ok',
      online_players: [...clients].filter((c) => c.greeted).length,
    });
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
    if (want.length !== got.length || !timingSafeEqual(want, got)) {
      return json(res, 403, { error: 'forbidden' });
    }
    let raw = '', body;
    req.setEncoding('utf8');
    for await (const chunk of req) {
      if ((raw += chunk).length > 4096) return json(res, 413, { error: 'too large' });
    }
    try { body = JSON.parse(raw); } catch { return json(res, 400, { error: 'bad json' }); }
    if (typeof body?.player_id !== 'string' || typeof body.name !== 'string') {
      return json(res, 400, { error: 'player_id and name needed' });
    }
    const name = plainName(body.name);
    for (const c of clients) if (c.id === body.player_id) c.name = name;
    for (const n of nights) if (n.by === body.player_id) n.name = name;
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
    const ip = String(req.headers['x-real-ip'] || '');
    const same = ip ? [...clients].filter((c) => c.ip === ip).length : 0;
    const full = clients.size >= MAX_CONNECTIONS || same >= MAX_PER_IP;
    if ((req.url || '').split('?')[0] !== '/ws' || full) {
      return stream.end(`HTTP/1.1 ${full ? '503 Service Unavailable' : '404 Not Found'}\r\nConnection: close\r\n\r\n`);
    }
    const c = {
      ip,
      id: '',
      name: 'A sleeper',
      claims: {},
      goal: -1,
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
  } catch (err) {
    console.error('Upgrade failed:', err);
    stream.destroy();
  }
});

setInterval(() => {
  try {
    rollMidnight();
    const now = Date.now();
    for (const c of clients) {
      if (now - c.line.heard > 45_000) c.line.end();
      else c.line.ping();
    }
  } catch (err) {
    console.error('Tick failed:', err);
  }
}, 15_000).unref();

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

rollMidnight();
server.listen(port, host, () => {
  console.log('Every Blink is open on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, () => { keep?.flush(); process.exit(0); });
  }
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
