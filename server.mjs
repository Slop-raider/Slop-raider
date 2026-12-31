// HTTP and WebSocket front door of the midnight express. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { names, valid, judge, SECONDS } from './public/stage.mjs';
import { randomUUID } from 'node:crypto';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const VOTE = 50, IDEA = 85;
const GOAL = 'Match 50% of a tattoo → Vote · Match 85% → Idea';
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
const LIMIT = 80, PER_ARTIST = 6, MAX_GUESSES = 100;
const file = storePath();
const date = () => new Date(Date.now()).toISOString().slice(0,10);
let tonight = date(), keep;
let frames = load(file, saved => saved?.date === tonight && Array.isArray(saved.frames)
  ? saved.frames.filter(f => f && names[f.design] && valid(f.lines) && Array.isArray(f.votes)) : []);
try { keep = keeper(file, () => ({ date:tonight, frames }), 4000); }
catch (err) { console.warn('Frames in memory only:', err.message); }
function night(){
  if(tonight === date()) return;
  tonight = date();
  frames = [];
  keep?.changed();
}
function row(c, frame) {
  const {id, by, name, lines, score, votes, design} = frame;
  const mine = by === c.id;
  const seen = mine || votes.some(v => v.by === c.id);
  return {id, name, lines, score, mine, guesses:votes.length,
    correct:votes.filter(v => v.choice === design).length,
    ...(seen ? {design} : {})};
}
function wall(c) {
  c.send({t:'wall', rows:frames.map(f=>row(c,f)).reverse()});
}
function next(c) {
  const [f] = frames.filter(f => f.by !== c.id && f.votes.length < MAX_GUESSES &&
    !f.votes.some(v => v.by === c.id)).sort((a,b) => a.votes.length - b.votes.length);
  c.send({t:'puzzle', row:f ? row(c,f) : null});
}
function guess(c,m) {
  const f = frames.find(f=>f.id===m.id);
  if(!f || f.by===c.id || !Number.isInteger(m.choice) || !names[m.choice]) return c.send({t:'gone'});
  let vote = f.votes.find(v=>v.by===c.id);
  if(!vote) {
    if(f.votes.length >= MAX_GUESSES) return c.send({t:'gone'});
    vote = {by:c.id, choice:m.choice};
    f.votes.push(vote);
    keep?.changed();
    for(const o of clients) if(o.id===f.by) o.send({t:'reaction', id:f.id, name:c.name,
      choice:m.choice, correct:m.choice===f.design});
  }
  const {id, design, guesses, correct} = row(c,f);
  c.send({t:'answer',id, design, choice:vote.choice, guesses, correct});
}
function goal(c, current) {
  const player_id = c.id;
  if (!player_id || current === c.goal) return;
  c.goal = current;
  errand(player_id, async () => {
    const r = await platform('game/goal-progress', { player_id, label: 'Tattoo match (%)', current, target: IDEA });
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
function finish(c, m) {
  const r = c.round;
  c.round = null;
  const elapsed = r && performance.now()-r.at;
  if(!c.id || !r || elapsed < 3500 || elapsed > (SECONDS+10)*1000 || !valid(m.lines))
    return c.send({t:'saved',id:null});
  const {score,length} = judge(r.design,m.lines);
  if(length < 35) return c.send({t:'saved',id:null});
  goal(c,Math.min(IDEA,score));
  if(score>=VOTE) grant(c,'vote','tattoo_match');
  if(score>=IDEA) grant(c,'proposal','steady_hand');
  const id=randomUUID();
  const own=frames.filter(f=>f.by===c.id);
  if(own.length >= PER_ARTIST) frames.splice(frames.indexOf(own[0]),1);
  if(frames.length>=LIMIT) frames.shift();
  frames.push({id,by:c.id,name:c.name,design:r.design,lines:m.lines,score,votes:[]});
  keep?.changed();
  c.send({t:'saved',id,score});
}
function act(c,m){
  if(m.t==='begin' && Number.isInteger(m.design) && names[m.design]){
    c.round={at:performance.now(),design:m.design};
    return;
  }
  if(m.t==='finish')return finish(c,m);
  if(m.t==='preview' && c.id && c.round){
    const now=performance.now();
    const r=c.round;
    if(now-r.at<=SECONDS*1000 && now-(r.preview||r.at)>3500 && valid(m.lines)){
      r.preview=now;
      goal(c,Math.min(IDEA,judge(r.design,m.lines).score));
    }
    return;
  }
  if(!c.id)return;
  if(m.t==='wall')return wall(c);
  if(m.t==='next')return next(c);
  if(m.t==='guess')return guess(c,m);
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
  } catch (err) {
    console.warn('Ballot desk closed, carrying on as a guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
}

const COST = new Map([['finish', 1500], ['wall', 1000], ['next', 400]]);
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
    for (const f of frames) if (f.by === body.player_id) f.name = name;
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
  console.log('The midnight express is open on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => { keep?.flush(); process.exit(0); });
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
