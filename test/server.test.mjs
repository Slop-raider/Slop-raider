// The real server, a pretend ballot desk, and the real client in a pretend browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage } from '../tools/fakedom.mjs';
import { FILMS } from '../public/films.mjs';
import { houseTake } from '../public/house.mjs';
import { dayOf, filmOf, unpack } from '../public/take.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) { const end = Date.now() + ms; let v; while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(15); } return v; }

test('theatre, ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'foley-')), calls = [], desk = { up: true, ideas: false };
  const platform = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const body = JSON.parse(raw || '{}'), path = req.url.replace('/internal/', '');
    calls.push({ path, body, token: req.headers['x-internal-token'] });
    if (!desk.up) { res.writeHead(500); return res.end(); }
    const id = body.player_id || 'new';
    const out = path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } }
      : path === 'game/grant-proposal' ? { granted: desk.ideas, progress: { proposals: 1 } } : path === 'game/grant-vote' ? { granted: true, progress: { votes: 1 } } : { progress: {} };
    res.end(JSON.stringify(out));
  }).listen(0, '127.0.0.1');
  await until(() => platform.address());
  await writeFile(join(dir, 'token'), ' secret \n');
  const free = await new Promise((done) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
  const store = join(dir, 'state', 'theatre.json'), base = `http://127.0.0.1:${free}`;
  let child, log = '';
  const start = async () => {
    child = spawn('./run.sh', { cwd: root, env: { ...process.env, HOST: '127.0.0.1', PORT: String(free), SLOP_PLATFORM_URL: `http://127.0.0.1:${platform.address().port}`, SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_THEATRE_FILE: store, SLOP_PATIENCE: '0' } });
    for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { log += d; });
    await until(() => fetch(base + '/health').then((r) => r.ok, () => false), 'the server');
  };
  const stop = () => new Promise((done) => { child.once('exit', done); child.kill('SIGTERM'); });
  const socks = [];
  t.after(async () => { for (const s of socks) s.close(); child.kill('SIGKILL'); platform.close(); platform.closeAllConnections(); await rm(dir, { recursive: true, force: true }); });
  await start();

  await t.test('http', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote/.test(c.body.goal) && /Idea/.test(c.body.goal) && c.token === 'secret'), 'the goal');
    const html = await (await fetch(base + '/')).text();
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f), body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f + ' must run in a browser');
      if (f.endsWith('.mjs')) assert.ok(html.includes(`"./${f}"`), f + ' should be preloaded');
    }
    const tag = (await fetch(base + '/app.mjs')).headers.get('etag');
    assert.equal((await fetch(base + '/app.mjs', { headers: { 'If-None-Match': tag } })).status, 304);
    for (const p of ['/server.mjs', '/%2e%2e/server.mjs', '/ws', '/nope']) assert.equal((await fetch(base + p)).status, 404, p);
  });

  async function connect(id) {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws'), c = { id, got: [], closed: 0, last: (k) => c.got.findLast((m) => m.t === k), send: (m) => ws.send(JSON.stringify(m)), close: () => ws.close() };
    socks.push(c);
    ws.onmessage = (e) => c.got.push(JSON.parse(e.data));
    ws.onclose = (e) => { c.closed = e.code; };
    await until(() => ws.readyState === 1, 'a socket');
    c.send({ t: 'hello', auth: { player_id: id, token: 'x', name: id } });
    await until(() => c.last('auth') && c.got.filter((m) => m.t === 'night').length > 1, id + ' to be known');
    return c;
  }
  const today = dayOf(Date.now()), film = FILMS[filmOf(today)], data = houseTake(film, 1).data;
  const url = base + '/game/', page = openPage({ url, storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs');
  const mid = (i) => { const k = probe.place.cells[i]; return [k.x + k.w / 2, k.y + k.h / 2]; };
  const reach = (name) => page.until(() => probe.running?.name === name, 6000, name);
  const over = async (name) => { await reach(name); await page.pump(2, 10); probe.hurry(probe.running.len - probe.running.t); await page.pump(2, 5); };
  const votes = (reason) => calls.filter((c) => c.path === 'game/grant-vote' && c.body.reason === reason).map((c) => c.body.player_id);

  await t.test('a browser player gets one take', async () => {
    await page.until(() => page.auth?.player_id === 'pip' && page.button('Sit down, quick'), 9000, 'the stage door');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-pip');
    page.button('Sit down, quick').click();
    await reach('credits');
    assert.equal(page.el('card').hidden, true);
    page.tap(...mid(1)); // the desk is live from the start
    assert.ok(probe.desk.motion.p[1].lit > 0);
    await over('credits');
    page.finger('down', ...mid(5)); // still holding the whistle when the film starts
    await over('leader');
    await reach('take');
    page.finger('up', ...mid(5));
    await page.pump(10, 16);
    page.tap(...mid(0)); await page.pump(3, 20);
    const [x, y] = mid(2); page.drag([[x, y], [x + 60, y]]); await page.pump(2, 20);
    const sponge = mid(3); page.finger('down', ...sponge); await page.pump(12, 40); page.finger('up', ...sponge);
    page.listeners.keydown[0]({ key: '2' }); await page.pump(3, 30); page.listeners.keyup[0]({ key: '2' });
    page.finger('down', ...mid(5)); // and never lets go of it
    const before = page.audio.starts;
    probe.hurry(20); await page.pump(2, 10);
    await over('take');
    const events = unpack(probe.mine.data);
    assert.deepEqual(events.filter((e) => e.k === 0).map((e) => e.p), [0, 2, 3, 1, 5]);
    assert.deepEqual([events.at(-1).t, events.at(-1).p, events.at(-1).k], [30000, 5, 2]);
    assert.ok(events.find((e) => e.p === 3 && e.k === 2).t - events.find((e) => e.p === 3).t > 400, 'a slow squeeze stays slow');
    await until(() => votes('finished_take').includes('pip'), 'the vote');
    await page.until(() => page.progress?.votes === 1, 4000, 'progress reaching the outer page');
    await over('lights');
    await reach('screening');
    probe.hurry(5); await page.pump(4, 16);
    assert.ok(page.audio.starts > before + 5, 'you are played back');
    page.tap(...mid(0)); assert.equal(probe.running.name, 'screening', 'nothing on the desk works from upstairs');
    await over('screening'); await over('bow');
    await page.until(() => page.button('Go to the cinema'), 4000, 'the card');
    assert.match(page.el('sheet').textContent, /That was you/);
    await until(() => calls.some((c) => c.path === 'game/goal-progress' && c.body.player_id === 'pip' && c.body.target === 3), 'progress');
  });

  await t.test('and hears a stranger, and stands up', async () => {
    const zed = await connect('zed');
    zed.send({ t: 'take', day: today, data, look: 12 });
    await until(() => zed.last('kept')?.ok, 'zed to be kept');
    page.button('Go to the cinema').click();
    for (let i = 0; i < 3; i++) { await over('name'); await over('screening'); }
    await page.until(() => page.button('ZED'), 4000, 'the choice');
    assert.match(page.el('sheet').textContent, /standing ovation\?ZED.*House player.*House player/);
    page.button('ZED').click();
    await reach('ovation');
    await until(() => zed.last('ovation'), 'zed to hear it');
    assert.equal(zed.last('ovation').name, 'PIP');
    await until(() => votes('standing_ovation').includes('pip'), 'the second vote');
    await over('ovation');
    page.button('Go home').click();
    await page.pump(3, 10);
    assert.match(page.el('sheet').textContent, /playing upstairs/);
    page.button('Play another film').click(); await page.pump(2, 5);
    page.button('Tonight again').click(); await over('leader'); await over('take');
    await page.until(() => page.button('Try again'), 4000, 'a word about the silence');
    page.button('Leave').click();
    assert.equal(votes('finished_take').filter((n) => n === 'pip').length, 1);
  });

  await t.test('three ovations earn an idea, which stays owed until granted', async () => {
    for (const n of ['s1', 's2', 's3']) {
      const c = await connect(n);
      let k;
      while (!(k = c.last('seats')?.takes.find((x) => x.name === 'PIP'))) { const had = c.got.length; c.send({ t: 'seats' }); await until(() => c.got.length > had && c.last('seats'), 'seats'); assert.ok(c.got.length < 30); }
      c.send({ t: 'ovation', id: k.id });
    }
    await until(() => calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'pip'), 'the idea');
    await page.until(() => /Three people stood up/.test(page.el('sheet').textContent), 4000, 'the news at the stage door');
    await until(async () => (await readFile(store, 'utf8').catch(() => '')).includes('"owed":{"pip":true}'), 'the books to be saved');
  });

  await t.test('rename needs the token; the newest tab wins; rubbish is refused', async () => {
    const rename = (key, body) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.equal(await rename('wrong', '{"player_id":"pip","name":"Pop"}'), 403);
    assert.equal(await rename('secret', '{"player_id":5}'), 400);
    assert.equal(await rename('secret', '{"player_id":"pip","name":"Pop!"}'), 200);
    const one = await connect('twin'), two = await connect('twin');
    await until(() => one.closed === 4001, 'the old tab to close');
    assert.equal(two.closed, 0);
    const raw = net.connect(free, '127.0.0.1');
    raw.on('error', () => {});
    raw.write('GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n');
    await new Promise((r) => raw.once('data', r));
    raw.write(Buffer.from([1, 2, 3, 4]));
    await new Promise((r) => raw.once('close', r));
  });

  await t.test('the show survives a restart and a closed ballot desk', async () => {
    await stop(); desk.up = false; await start();
    await page.until(() => probe.link.live, 9000, 'the browser to come back');
    const g = await (async () => { const ws = new WebSocket(base.replace('http', 'ws') + '/ws'), got = []; ws.onmessage = (e) => got.push(JSON.parse(e.data)); await until(() => ws.readyState === 1); ws.send(JSON.stringify({ t: 'hello', auth: {} })); await until(() => got.some((m) => m.t === 'guest'), 'guest'); ws.send(JSON.stringify({ t: 'take', day: today, data, look: 1 })); await until(() => got.some((m) => m.t === 'kept')); ws.close(); return got; })();
    assert.equal(g.find((m) => m.t === 'night').takes, 2);
    assert.equal(g.find((m) => m.t === 'kept').ok, false);
    await stop(); desk.up = true; desk.ideas = true; calls.length = 0; await start();
    await until(async () => { await page.pump(1, 5); return calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'pip'); }, 'the idea that was owed');
    await until(async () => (await readFile(store, 'utf8')).includes('"owed":{}'), 'the debt to be settled');
    assert.doesNotMatch(log, /Tick failed|Message failed|Unhandled/);
    assert.equal((await fetch(base + '/health')).status, 200);
  });
});
