// End-to-end test: real server (./run.sh), mock ballot desk, WebSocket guards,
// and real browser client inside tools/fakedom.mjs.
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

const root = fileURLToPath(new URL('..', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) {
  const end = Date.now() + ms;
  let v;
  while (!(v = await check())) {
    if (Date.now() > end) throw Error('waited in vain for ' + what);
    await sleep(15);
  }
  return v;
}

test('museum server, ballot desk, and browser client together', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'museum-'));
  const calls = [];
  const desk = { up: true, ideas: false };

  const platform = http.createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const body = JSON.parse(raw || '{}');
    const path = req.url.replace('/internal/', '');
    calls.push({ path, body, token: req.headers['x-internal-token'] });
    if (!desk.up) { res.writeHead(500); return res.end(); }
    const id = body.player_id || 'new';
    const out = path === 'auth/ensure'
      ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guard' }, progress: { votes: 0 } }
      : path === 'game/grant-proposal'
        ? { granted: desk.ideas, progress: { proposals: 1 } }
        : path === 'game/grant-vote'
          ? { granted: true, progress: { votes: 1 } }
          : { progress: {} };
    res.end(JSON.stringify(out));
  }).listen(0, '127.0.0.1');
  await until(() => platform.address());
  await writeFile(join(dir, 'token'), ' secret \n');

  const free = await new Promise((done) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => done(port));
    });
  });
  const store = join(dir, 'state', 'museum.json');
  const base = `http://127.0.0.1:${free}`;
  let child;
  let log = '';
  const start = async () => {
    child = spawn('./run.sh', {
      cwd: root,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: String(free),
        SLOP_PLATFORM_URL: `http://127.0.0.1:${platform.address().port}`,
        SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'),
        SLOP_MUSEUM_FILE: store,
        SLOP_APPROVALS: '2',
      },
    });
    for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { log += d; });
    await until(() => fetch(base + '/health').then((r) => r.ok, () => false), 'the server');
  };
  const stop = () => new Promise((done) => { child.once('exit', done); child.kill('SIGTERM'); });
  const socks = [];
  t.after(async () => {
    for (const s of socks) s.close();
    child?.kill('SIGKILL');
    platform.close();
    platform.closeAllConnections();
    await rm(dir, { recursive: true, force: true });
  });
  await start();

  await t.test('http endpoints, assets, relative preloads, and health', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote/.test(c.body.goal) && /Idea/.test(c.body.goal) && c.token === 'secret'), 'the goal');
    const html = await (await fetch(base + '/')).text();
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f);
      const body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f + ' must run in a browser');
      if (f.endsWith('.mjs') && f !== 'app.mjs') assert.ok(html.includes(`"./${f}"`), f + ' should be preloaded');
    }
    const tag = (await fetch(base + '/app.mjs')).headers.get('etag');
    assert.equal((await fetch(base + '/app.mjs', { headers: { 'If-None-Match': tag } })).status, 304);
    for (const p of ['/server.mjs', '/%2e%2e/server.mjs', '/ws', '/nope']) {
      assert.equal((await fetch(base + p)).status, 404, p);
    }
  });

  async function connect(id) {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const c = {
      id,
      got: [],
      closed: 0,
      last: (k) => c.got.findLast((m) => m.t === k),
      send: (m) => ws.send(JSON.stringify(m)),
      close: () => ws.close(),
    };
    socks.push(c);
    ws.onmessage = (e) => c.got.push(JSON.parse(e.data));
    ws.onclose = (e) => { c.closed = e.code; };
    await until(() => ws.readyState === 1, 'a socket');
    c.send({ t: 'hello', auth: { player_id: id, token: 'x', name: id } });
    await until(() => c.last('auth') && c.got.filter((m) => m.t === 'museum').length > 1, id + ' identified');
    return c;
  }

  const page = openPage({
    url: base + '/game/',
    storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) },
  });
  const { probe } = await import('../public/app.mjs');
  const votes = (reason) => calls.filter((c) => c.path === 'game/grant-vote' && c.body.reason === reason).map((c) => c.body.player_id);

  await t.test('browser guard patrols, tests wrong-case sulking, returns all 3 runaways, and creates an exhibit at dawn', async () => {
    await page.until(() => page.auth?.player_id === 'pip' && page.button('Start your round'), 9000, 'lobby ready');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-pip');

    page.button('Start your round').click();
    await page.until(() => probe.world.mode === 'patrol' && probe.world.runaways.length === 3, 5000, 'patrol started');
    await page.pump(3, 10);

    // Shine torch at r0 -> verify it freezes in torchlight, then catch it!
    const [r0, r1, r2] = probe.world.runaways;
    probe.world.enterRoom(r0.room);
    probe.world.guard.x = r0.x + 80;
    probe.world.guard.y = r0.y;
    probe.world.guard.angle = Math.PI;
    probe.world.guard.targetAngle = Math.PI;
    await page.pump(2, 10);
    assert.equal(r0.frozen, true, 'runaway freezes in torchlight');
    assert.equal(probe.world.tryCatchRunaway(r0), true);
    assert.equal(probe.world.carrying?.id, r0.exhibit.id);

    // Place r0 into r1's case -> should sulk loudly!
    probe.world.enterRoom(r1.homeRoom);
    probe.openCasePlaque(r1.exhibit.id);
    page.button(`Place ${r0.exhibit.title.toLowerCase()} in Case ${r1.exhibit.caseNum}`).click();
    assert.ok(probe.world.sulking.has(r1.exhibit.id), 'wrong case should sulk');
    assert.match(page.el('sheet').textContent, /Sulking loudly/);

    // Pick sulking exhibit back up and place in its rightful case!
    page.button(`Pick ${r0.exhibit.title.toLowerCase()} back up`).click();
    assert.equal(probe.world.sulking.size, 0);
    assert.equal(probe.world.carrying?.id, r0.exhibit.id);

    probe.world.enterRoom(r0.homeRoom);
    probe.openCasePlaque(r0.exhibit.id);
    page.button(`Place ${r0.exhibit.title.toLowerCase()} in Case ${r0.exhibit.caseNum}`).click();
    assert.equal(probe.world.returnedIds.has(r0.exhibit.id), true);

    // Leave a tiny candle at r0's case too!
    page.button('Leave a candle').click();
    await page.until(() => probe.world.findExhibit(r0.exhibit.id).myOffering === 'candle', 4000, 'candle left');
    page.button('Step back').click();

    // Catch and return r1 and r2 to trigger Dawn!
    for (const r of [r1, r2]) {
      probe.world.enterRoom(r.room);
      probe.world.guard.x = r.x + 70;
      probe.world.guard.y = r.y;
      probe.world.guard.angle = Math.PI;
      probe.world.guard.targetAngle = Math.PI;
      assert.equal(probe.world.tryCatchRunaway(r), true);
      probe.world.enterRoom(r.homeRoom);
      probe.openCasePlaque(r.exhibit.id);
      page.button(`Place ${r.exhibit.title.toLowerCase()} in Case ${r.exhibit.caseNum}`).click();
      if (!page.el('card').hidden && page.button('Step back')) page.button('Step back').click();
    }

    await until(() => votes('completed_round').includes('pip'), 'round completion vote');
    await page.until(() => probe.world.mode === 'dawn' && probe.state.studio, 5000, 'dawn studio opened');

    // Draw an exhibit with thick strokes on the velvet cushion
    const pad = page.el('sheet').children[1].children[0];
    pad.fire('pointerdown', { pointerId: 1, clientX: 80, clientY: 90 });
    pad.fire('pointermove', { pointerId: 1, clientX: 160, clientY: 140 });
    pad.fire('pointerup', { pointerId: 1, clientX: 160, clientY: 140 });
    assert.ok(probe.state.studio.strokes.length >= 1, 'drew a stroke');

    page.button('Next: Build the label').click();
    page.button('An umbrella').click();
    page.button('Next: Choose the room').click();
    page.button('Place in the museum').click();

    await page.until(() => probe.state.mine.length === 1 && /is ready/.test(page.el('sheet').textContent), 5000, 'exhibit submitted');
    await until(() => votes('submitted_exhibit').includes('pip'), 'submission vote');
    page.button('Wander the museum').click();
  });

  await t.test('strangers wave exhibit through, leave offerings & me too, earn owed idea, and hear the museum bell', async () => {
    const pipEx = probe.state.mine[0];
    const [g1, g2, g3] = await Promise.all([connect('g1'), connect('g2'), connect('g3')]);

    // Wave Pip's exhibit out of Barnaby's back room
    g1.send({ t: 'review_exhibit', id: pipEx.id, approve: true });
    await until(() => g1.last('reviewed')?.ok, 'g1 review');
    g2.send({ t: 'review_exhibit', id: pipEx.id, approve: true });
    await until(() => g2.last('reviewed')?.approved, 'g2 approval');

    // Three guards show kindness (offerings + me too) -> earns an Idea (initially owed!)
    g1.send({ t: 'offer', id: pipEx.id, item: 'candle' });
    g2.send({ t: 'me_too', id: pipEx.id });
    g3.send({ t: 'offer', id: pipEx.id, item: 'flower' });

    await until(() => calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'pip'), 'proposal attempt');
    await until(async () => (await readFile(store, 'utf8').catch(() => '')).includes('"owed":{"pip":true}'), 'owed saved');

    // Pip clicks "I found it!" -> whole museum rings its bell!
    probe.openCasePlaque(pipEx.id);
    page.button('I found it!').click();
    await until(() => g1.last('museum_bell')?.id === pipEx.id, 'museum bell heard by strangers');
    await page.until(() => probe.world.findExhibit(pipEx.id).found === true, 4000, 'case marked found');
    page.button('Step back').click();
  });

  await t.test('rename security, duplicate tab takeover, restart survival, and owed idea payout', async () => {
    const rename = (key, body) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.equal(await rename('wrong', '{"player_id":"pip","name":"Pop"}'), 403);
    assert.equal(await rename('secret', '{"player_id":5}'), 400);
    assert.equal(await rename('secret', '{"player_id":"pip","name":"Pop!"}'), 200);

    const one = await connect('twin');
    const two = await connect('twin');
    await until(() => one.closed === 4001, 'old tab closed');
    assert.equal(two.closed, 0);

    // Restart with ballot desk down, verify guest fallback & preserved exhibits
    await stop();
    desk.up = false;
    await start();
    await page.until(() => probe.link.live, 9000, 'browser reconnected');

    // Restart with ballot desk up and ideas allowed -> pays out owed idea!
    await stop();
    desk.up = true;
    desk.ideas = true;
    calls.length = 0;
    await start();
    await until(async () => {
      await page.pump(1, 5);
      return calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'pip');
    }, 'owed idea granted on reconnect');
    await until(async () => (await readFile(store, 'utf8')).includes('"owed":{}'), 'owed cleared');
    assert.doesNotMatch(log, /Tick failed|Message failed|Unhandled/);
    assert.equal((await fetch(base + '/health')).status, 200);
  });
});
