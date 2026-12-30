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

const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) { const end = Date.now() + ms; let v; while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(15); } return v; }

test('museum, ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'hidden-')), calls = [], desk = { up: true, ideas: false };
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
  const store = join(dir, 'state', 'gallery.json'), base = `http://127.0.0.1:${free}`;
  let child, log = '';
  const start = async () => {
    child = spawn('./run.sh', { cwd: root, env: { ...process.env, HOST: '127.0.0.1', PORT: String(free), SLOP_PLATFORM_URL: `http://127.0.0.1:${platform.address().port}`, SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_GALLERY_FILE: store } });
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
    await until(() => c.last('auth') && c.got.filter((m) => m.t === 'you').length > 1, id + ' to be known');
    return c;
  }
  const url = base + '/game/', page = openPage({ url, storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs');

  await t.test('a browser player hides', async () => {
    await page.until(() => page.auth?.player_id === 'pip' && probe.world.hiders.size === 5 && page.button('Hide me in it'), 9000, 'the opening card');
    assert.match(page.el('sheet').textContent, /5 museum bots/);
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-pip');
    page.button('Hide me in it').click();
    await page.pump(5);
    assert.equal(probe.mode, 'place');
    probe.draft.x = 2500; probe.draft.y = 2900;
    page.el('poses').children[1].click();
    const was = page.el('as').textContent;
    page.el('as').click();
    assert.notEqual(page.el('as').textContent, was);
    page.button('Paint me').click();
    await page.pump(50, 16);
    page.color = [239, 232, 216];
    page.tap(550, 70); // off the body: picks up a colour
    page.el('kit').children[1].click(); // dunk
    page.drag([[540, 330], [560, 340], [590, 345], [600, 350]]); // on the body: paints
    page.el('kit').children[4].click(); // wool
    page.tap(550, 340);
    assert.deepEqual(probe.draft.paint.map((o) => o.k), ['fill', 'line', 'wool']);
    assert.equal(probe.draft.paint[0].c, '#efe8d8');
    page.button('Undo').click();
    assert.equal(probe.draft.paint.length, 2);
    page.button('Freeze').click();
    await page.until(() => probe.me.mine.length === 1 && page.button('Now find the others'), 5000, 'being hidden');
    page.button('Now find the others').click();
    await page.pump(5);
    assert.equal(probe.mode, 'seek');
    await until(() => calls.some((c) => c.path === 'game/goal-progress' && c.body.player_id === 'pip' && c.body.target === 10), 'progress');
  });

  await t.test('a browser player pokes a sheep and then a person', async () => {
    const zed = await connect('zed');
    zed.send({ t: 'hide', x: 2300, y: 2700, pose: 'stand', flip: false, paint: [{ k: 'fill', c: '#334455' }], as: 'a cow' });
    await page.until(() => [...probe.world.hiders.values()].some((h) => h.x === 2300), 5000, 'zed to appear');
    await page.pump(60, 16);
    Object.assign(probe.cam, { x: 2300, y: 2650, z: 1 });
    await page.pump(2);
    page.tap(550 + 330, 360 - 200);
    await page.until(() => probe.me.taps.left === 4, 4000, 'a tap to be spent');
    page.tap(550, 360 + 50);
    await page.until(() => ![...probe.world.hiders.values()].some((h) => h.x === 2300), 4000, 'zed to be found');
    await page.until(() => page.button('Keep looking'), 7000, 'the card');
    assert.match(page.el('sheet').textContent, /ZED hid as a cow for \d+ second/);
    await until(() => calls.some((c) => c.path === 'game/grant-vote' && c.body.player_id === 'pip' && c.token === 'secret'), 'the vote');
    await page.until(() => page.progress?.votes === 1, 4000, 'progress reaching the outer page');
    assert.equal(zed.last('caught').letter.by, 'PIP');
    page.button('Museum').click();
    await page.until(() => !page.el('museum').hidden && page.el('frames').textContent.includes('ZED'), 4000, 'the museum');
    await page.pump(8, 5);
    page.button('Back').click();
  });

  await t.test('ten searchers earn an idea, which stays owed until granted', async () => {
    for (let i = 0; i < 10; i++) (await connect('s' + i)).send({ t: 'tap', x: 40, y: 40 });
    await until(() => calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'pip'), 'the idea');
    assert.equal(calls.filter((c) => c.path === 'game/grant-vote').length, 1);
    await until(async () => (await readFile(store, 'utf8').catch(() => '')).includes('"pip"'), 'the gallery to be saved');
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

  await t.test('still hidden after a restart; found while away; the replay tells', async () => {
    probe.link.taken = true; probe.link.ws.close(); // pip closes the game
    await until(async () => (await (await fetch(base + '/health')).json()).online_players === socks.filter((s) => !s.closed).length, 'pip to go');
    await stop();
    desk.ideas = true;
    await start();
    const eve = await connect('eve'), pip = eve.last('world').hiders.find((h) => !h.bot && h.x === 2500);
    assert.ok(pip, 'pip is still in the picture');
    eve.send({ t: 'look', x: 2600, y: 2900, w: 1000, h: 700 });
    await sleep(1100);
    eve.send({ t: 'look', x: 500, y: 500, w: 1000, h: 700 });
    eve.send({ t: 'tap', x: 2400, y: 2900 });
    eve.send({ t: 'tap', x: 2500, y: 2900 });
    await until(() => eve.last('found'), 'pip to be found');
    assert.equal(eve.last('found').name, 'POP');
    const ideas = calls.filter((c) => c.path === 'game/grant-proposal').length;
    probe.me.heard = false; probe.link.takeBack();
    await page.until(() => probe.me.letter, 6000, 'the news');
    assert.ok(!page.button('Watch it happen'), 'one card at a time');
    page.button('Keep looking').click();
    await page.until(() => page.button('Watch it happen'), 4000, 'the letter');
    await until(() => calls.filter((c) => c.path === 'game/grant-proposal').length > ideas, 'the owed idea to be asked for again');
    assert.deepEqual(probe.me.letter.news.filter((e) => e.n === 'EVE').map((e) => e.k), ['pass', 'near', 'found']);
    page.button('Watch it happen').click();
    await page.pump(30, 10);
    assert.equal(probe.mode, 'replay');
    page.button('Skip').click();
    assert.match(page.el('sheet').textContent, /EVE found you/);
    await page.pump(3);
  });

  await t.test('with the desk closed you can still play as a guest', async () => {
    desk.up = false;
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws'), got = [];
    socks.push(ws);
    ws.onmessage = (e) => got.push(JSON.parse(e.data));
    await until(() => ws.readyState === 1);
    ws.send(JSON.stringify({ t: 'hello', auth: 'nonsense' }));
    await until(() => got.some((m) => m.t === 'guest') && got.some((m) => m.t === 'world'), 'guest play');
  });
  probe.link.taken = true;
  assert.doesNotMatch(log, /failed:|Unhandled|TypeError|ReferenceError/i, log);
});
