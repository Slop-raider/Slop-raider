// HTTP and WebSocket front door of the Wiggle Walk. See PLATFORM.md for the contract.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { accept } from './socket.mjs';
import { keeper, load, storePath } from './storage.mjs';
import { daily, day, HZ, LIMIT, FINISH, runner, advance, valid } from './public/walk.mjs';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8092);
const platformUrl = process.env.SLOP_PLATFORM_URL || 'http://127.0.0.1:8091';
const tokenFile = process.env.SLOP_INTERNAL_TOKEN_FILE || '/etc/slop-game/internal.token';
const GOAL = `Reach 10 m → Vote · Finish the 20 m course → Idea`;
const MAX_CONNECTIONS = 400, MAX_PER_IP = 32, LONGEST_MESSAGE = 12288;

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
  return String(raw || '').replace(/[^\p{L}\p{N}_ -]/gu, '').trim().slice(0, 16).toUpperCase() || 'SPROUT';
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
const file = storePath();
let course=daily(), keep;
const entries = load(file, saved=>new Map(saved?.date===course.date ? saved.entries : []));
try {
  keep=keeper(file,()=>({date:course.date, entries:[...entries]}));
} catch(err){ console.warn('Race data in memory only:',err.message); }

function field(c) {
  const best = entries.get(c.id);
  const rows=[...entries.values()].sort((a,b)=>a.tick-b.tick);
  // Only release the actual motion data to finishers. No identity keys on the wire.
  c.send({t:'field',date:course.date,count:rows.length,best,rank:best ? rows.indexOf(best)+1:null,
    leaders:rows.slice(0,5).map(({name,tick})=>({name,tick})),
    ghosts:best ? rows.filter(e=>e!==best).slice(0,5):[]});
}
function rollover() {
  if(course.date===day()) return;
  course=daily();
  entries.clear();
  keep?.changed();
  for(const c of clients) if(c.greeted){c.run=null; field(c);}
}
function report(c,current) {
  const player_id=c.id;
  if(!player_id || current===c.last) return;
  c.last=current;
  errand(player_id,async()=>{
    const r=await platform('game/goal-progress',{player_id,label:'Distance (m)',current,target:FINISH});
    if(r.progress)c.send({t:'progress',progress:r.progress});
  });
}
function grant(c,kind,reason) {
  const player_id=c.id;
  if(!player_id)return;
  errand(player_id,async()=>{
    const r=await platform('game/grant-'+kind,{player_id,reason});
    c.send({t:'reward',kind,granted:r.granted===true,progress:r.progress});
  });
}
function race(c,m) {
  if(m.t==='field') return field(c);
  if(m.t==='run'){
    if(m.date!==course.date || ![1,-1].includes(m.face) || !valid(course,m.paths) || !m.paths.some(Boolean)) return;
    c.run={state:runner(course,m.paths,m.face),face:m.face,start:performance.now(),turns:[],voted:false};
    report(c,0);
    return;
  }
  const run=c.run;
  if(!run || !['turn','update'].includes(m.t))return;
  const r=run.state;
  if(!Number.isInteger(m.tick) || m.tick<r.tick || m.tick>LIMIT ||
     m.tick>(performance.now()-run.start)*HZ/1000+HZ) return;
  while(r.tick<m.tick && !r.done) advance(r);
  if(m.t==='turn'&&!r.done) {
    if(run.turns.length>=100){c.run=null;return;}
    if(run.turns.at(-1)===r.tick)run.turns.pop();
    else run.turns.push(r.tick);
    r.face*=-1;
  }
  report(c,Math.floor(r.far));
  if(!run.voted && r.far>=10 && c.id){
    run.voted=true;
    grant(c,'vote','halfway');
  }
  if(r.done) {
    c.run=null;
    if(!c.id) return;
    grant(c,'proposal','crossed_finish');
    const prev=entries.get(c.id);
    if(!prev || r.tick<prev.tick) {
      entries.set(c.id,{name:c.name,paths:r.paths,face:run.face,turns:run.turns,tick:r.tick});
      keep?.changed();
    }
    field(c);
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
    c.send({ t: 'auth', auth: c.claims, progress });
    c.id=auth.player_id;
    c.name=plainName(auth.name);
    field(c);
  } catch (err) {
    console.warn('Ballot desk closed, walking as a guest:', err.message);
    c.send({ t: 'guest' });
    if (!c.line.closed) setTimeout(() => { if (!c.line.closed && !c.id) authenticate(c); }, 20_000).unref();
  }
}

const COST = new Map([['run',800],['field',900]]);
function onMessage(c, m) {
  if (!m || typeof m !== 'object' || typeof m.t !== 'string' || Array.isArray(m)) return c.line.close(1008);
  rollover();
  const now = performance.now();
  c.bucket = Math.max(c.bucket ?? -Infinity, now - 6000) + (COST.get(m.t) || 250);
  if (c.bucket > now + 2000) return c.line.close(1008);
  if (m.t === 'hello') {
    if (c.greeted) return;
    c.greeted = true;
    c.claims = m.auth && typeof m.auth === 'object' ? m.auth : {};
    c.name = plainName(typeof c.claims.name === 'string' ? c.claims.name : '');
    field(c);
    authenticate(c);
  } else if (c.greeted) race(c,m);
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
    const entry=entries.get(body.player_id);
    if(entry){entry.name=name; keep?.changed();}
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
      name: 'SPROUT',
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
  } catch(err){console.error('Upgrade failed:',err); stream.destroy();}
});

setInterval(() => {
  try {
    rollover();
    const now = Date.now();
    for (const c of clients) if (now - c.line.heard > 45_000) c.line.end(); else c.line.ping();
  } catch(err){console.error("Tick failed:",err);}
}, 15_000).unref();

process.on('unhandledRejection', (err) => console.error('Unhandled:', err));

server.listen(port, host, () => {
  console.log('The Wiggle Walk is open on', host + ':' + server.address().port, '| kept in', file || 'memory only');
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => { keep?.flush(); process.exit(0); });
  const register = (tries = 0) => platform('game/goal', { goal: GOAL }).catch((err) => {
    console.warn('Goal not registered:', err.message);
    if (tries < 10) setTimeout(register, 30_000, tries + 1).unref();
  });
  register();
});
