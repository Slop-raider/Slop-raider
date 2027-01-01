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
import { drive } from '../tools/drive.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) { const end = Date.now() + ms; let v; while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(15); } return v; }

test('server, ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'gerald-')), calls = [], desk = { up: true, votes: true };
  const platform = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const body = JSON.parse(raw || '{}'), path = req.url.replace('/internal/', '');
    calls.push({ path, body, token: req.headers['x-internal-token'] });
    if (!desk.up) { res.writeHead(500); return res.end(); }
    const id = body.player_id || 'new';
    const out = path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } } : path.startsWith('game/grant-') ? { granted: desk.votes, progress: { votes: 1 } } : { progress: { going: body.current } };
    res.end(JSON.stringify(out));
  }).listen(0, '127.0.0.1');
  await until(() => platform.address());
  await writeFile(join(dir, 'token'), ' secret \n');
  const free = await new Promise((done) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
  const store = join(dir, 'state', 'gerald.json'), base = `http://127.0.0.1:${free}`;
  let child, log = '';
  const start = async () => {
    child = spawn('./run.sh', { cwd: root, env: { ...process.env, HOST: '127.0.0.1', PORT: String(free), SLOP_PLATFORM_URL: `http://127.0.0.1:${platform.address().port}`, SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_GERALD_FILE: store, SLOP_SOONEST_MS: '0', SLOP_CHASE_MS: '1500' } });
    for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { log += d; });
    await until(() => fetch(base + '/health').then((r) => r.ok, () => false), 'the server');
  };
  const stop = () => new Promise((done) => { child.once('exit', done); child.kill('SIGTERM'); });
  const socks = [];
  t.after(async () => { for (const s of socks) s.close(); child.kill('SIGKILL'); platform.close(); platform.closeAllConnections(); await rm(dir, { recursive: true, force: true }); });
  await start();
  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);

  await t.test('http', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'the goal');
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
    c.send({ t: 'hello', auth: id ? { player_id: id, token: 'x', name: id } : {} });
    await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('dog'), (id || 'somebody') + ' to be known');
    return c;
  }
  async function walked(c, { keep = false, praise = [], ...more } = {}) {
    c.got = [];
    c.send({ t: 'home' }); await until(() => c.last('dog'), 'the dog');
    c.send({ t: 'start', from: c.last('dog').from?.id || '', look: 5 });
    const { id } = await until(() => c.last('walk'), 'a walk');
    if (keep) c.send({ t: 'keep', id });
    for (const h of praise) { c.send({ t: 'praise', id, h }); await sleep(60); }
    c.send({ t: 'arrived', id, delivered: true, left: 9, tally: { ateHat: 1 }, worn: { head: 'lampshade' }, tow: 'chair', item: 'trumpet', ...more });
    return until(() => c.last('written'), 'the diary');
  }

  const zed = await connect('zed');
  await walked(zed);
  const page = openPage({ url: base + '/game/', storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs');
  const text = () => page.el('sheet').textContent;

  await t.test('a browser player gets him from the last stranger, walks him, and sends him on', async () => {
    await page.until(() => page.auth?.player_id === 'pip' && /ZED/.test(text()), 9000, 'the last walker');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-pip');
    assert.match(text(), /There is one dog.*Ate a hat.*Still wearing a lampshade and towing a chair.*Take the leash/);
    assert.equal(probe.world.dog.worn.head, 'lampshade'); assert.equal(probe.world.caught[0].kind, 'chair');
    page.button('Take the leash').click();
    assert.equal(page.el('card').hidden, true);
    await page.until(() => page.button('Keep the trumpet'), 9000, 'the present');
    assert.match(text(), /He brought you a trumpet.*from ZED/);
    page.button('Keep the trumpet').click();
    await until(() => zed.last('kept')?.name === 'PIP', 'zed to hear about it');
    assert.equal(page.el('hud').hidden, false);
    page.listeners.keydown[0]({ key: ' ', preventDefault() {} });
    await until(() => zed.last('mind')?.scores, 'everybody to hear the praise');
    page.listeners.keydown[0]({ key: 'x' }); assert.equal(probe.world.loose, true);
    await drive(page, probe);
    if (!probe.world.result.delivered) assert.match(text(), /Out of time/); else await until(() => granted('gerald_delivered').includes('pip'), 'the vote');
    await until(() => granted('present_kept').includes('zed'), 'the sender’s vote');
    assert.ok(calls.some((c) => c.path === 'game/goal-progress' && c.body.player_id === 'pip' && c.body.target === 98));
    assert.ok(probe.photo.getContext && page.audio.starts > 50);
    page.button('Choose his present').click();
    const gift = page.el('sheet').children[2].children[0]; gift.click();
    await page.until(() => probe.scene === 'after', 9000, 'him to go');
    assert.match(text(), /Off he goes.*Walk him again/);
    page.button('Walk him again').click();
    await page.until(() => /your turn with Gerald/.test(text()), 5000, 'the next turn');
    await page.until(() => /You walked him/.test(text()) && page.button('Your shelf'), 5000, 'the report');
    page.button('Your shelf').click(); assert.match(text(), /a trumpet, from ZED/);
    page.button('Close').click(); page.button('His diary').click(); assert.match(text(), /Pip|PIP/); page.button('Close').click();
    page.window.innerWidth = 390; page.listeners.resize[0](); await page.pump(30);
    assert.equal(page.el('c').width, 390);
  });

  await t.test('rename needs the token; the newest tab wins; rubbish is refused', async () => {
    const rename = (key, body) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.equal(await rename('wrong', '{"player_id":"pip","name":"Pop"}'), 403);
    assert.equal(await rename('secret', '{"player_id":5}'), 400);
    assert.equal(await rename('secret', '{"player_id":"zed","name":"Zog!"}'), 200);
    const one = await connect('twin'), two = await connect('twin');
    await until(() => one.closed === 4001, 'the old tab to close');
    assert.equal(two.closed, 0);
    assert.ok(two.last('dog').diary.some((d) => d.name === 'ZOG'));
    const raw = net.connect(free, '127.0.0.1');
    raw.on('error', () => {});
    raw.write('GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n');
    await new Promise((r) => raw.once('data', r));
    raw.write(Buffer.from([1, 2, 3, 4]));
    await new Promise((r) => raw.once('close', r));
  });

  await t.test('a vote on cooldown stays owed; memory survives a restart and a closed desk', async () => {
    desk.votes = false; calls.length = 0;
    const amy = await connect('amy');
    await walked(amy, { item: 'gnome', praise: ['hat', 'hat'] });
    await until(() => amy.last('reward')?.granted === false, 'a no');
    desk.votes = true;
    await until(() => amy.last('reward')?.granted === true, 'a yes, later');
    await stop(); desk.up = false; await start();
    const guest = await connect('');
    assert.equal(guest.last('dog').from.item, 'gnome');
    assert.ok(guest.last('dog').total >= 3);
    await walked(guest, { item: 'duck' });
    await page.until(() => probe.link.live, 9000, 'the browser to come back');
    await stop();
    assert.equal(JSON.parse(await readFile(store, 'utf8')).diary.at(-1).name, 'a stranger');
    assert.doesNotMatch(log, /Tick failed|Message failed|Unhandled/);
    desk.up = true; await start();
    assert.equal((await fetch(base + '/health')).status, 200);
  });
  assert.deepEqual(page.errors, []);
});
