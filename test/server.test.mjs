// End-to-end integration test: real server, mock ballot desk, real browser client in fakedom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loopback } from '../tools/loopback.mjs';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage } from '../tools/fakedom.mjs';
import { SEA_Y } from '../public/valley.mjs';
import { createRun, stepRun, quantizeLean } from '../public/sim.mjs';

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

function buildMasterTape(valley) {
  const sim = createRun(valley);
  const tape = [];
  const wps = [
    [530, 420],
    [690, 660],
    [645, 920],
    [470, 1050],
    [525, 1710],
    [345, 2380],
    [625, 2910],
    [705, 3040],
    [845, 3200],
    [690, 3920],
    [730, 4410],
    [830, 4680],
    [685, 5680],
    [650, SEA_Y],
  ];
  let idx = 0;
  while (!sim.finished && sim.tick < 30 * 210) {
    while (idx < wps.length && sim.y > wps[idx][1] + 25) idx++;
    let lean = 0;
    if (idx < wps.length) lean = Math.max(-0.72, Math.min(0.72, (wps[idx][0] - (sim.x + sim.vx * 0.45)) / 135));
    const q = quantizeLean(lean);
    const last = tape[tape.length - 1];
    if (last && last[1] === q) last[0] += 1;
    else tape.push([1, q]);
    stepRun(sim, q);
  }
  return tape;
}

test('Snowmelt server, ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(root, '.test-valley-'));
  const calls = [];
  const desk = { up: true, votes: true };

  const { base, start, stop } = loopback(async (url, opts) => {
    const body = JSON.parse(opts.body);
    const path = new URL(url).pathname.slice('/internal/'.length);
    calls.push({ path, body, token: opts.headers['X-Internal-Token'] });
    if (!desk.up) return new Response(null, { status: 500 });
    const id = body.player_id || 'new';
    const out = path === 'auth/ensure'
      ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } }
      : path.startsWith('game/grant-')
        ? { granted: desk.votes, progress: { votes: 1 } }
        : { progress: { going: body.current } };
    return Response.json(out);
  });

  const store = join(dir, 'state', 'valley.json');
  process.env.SLOP_VALLEY_FILE = store;
  process.env.SLOP_INTERNAL_TOKEN_FILE = join(dir, 'token');
  process.env.SLOP_PLATFORM_URL = 'http://ballot.local';
  await writeFile(join(dir, 'token'), ' secret \n');

  const socks = [];
  t.after(async () => {
    for (const s of socks) s.close();
    stop();
    await rm(dir, { recursive: true, force: true });
  });

  await start();
  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);

  await t.test('http endpoints, health, relative assets and goal registration', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'goal registration');

    const html = await (await fetch(base + '/')).text();
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f);
      const body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f + ' must run in a browser');
      assert.ok(html.includes('src="./app.mjs"'));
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
    await until(() => ws.readyState === 1, 'socket open');
    c.send({ t: 'hello', auth: id ? { player_id: id, token: 'x', name: id } : {} });
    await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('valley'), (id || 'guest') + ' hello');
    return c;
  }

  const page = openPage({
    url: base + '/game/',
    storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) },
  });
  const { probe } = await import('../public/app.mjs');

  await t.test('browser playthrough: melt snowflake with pointer drag, reach sea, name river and earn vote', async () => {
    await page.until(() => page.auth?.player_id === 'pip');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-pip');
    assert.equal((await (await fetch(base + '/health')).json()).online_players, 1);
    assert.equal(probe.sim.started, false);

    // Drag pointer slightly right to melt snowflake and lean right!
    page.finger('down', 550, 360);
    assert.equal(probe.sim.started, true);
    page.finger('move', 620, 360);
    await page.pump(15, 0, 100);
    assert.ok(probe.sim.y > 100, 'river should flow downhill');
    assert.ok(page.audio.starts > 2, 'Web Audio should start water layers and plinks');
    page.finger('up', 620, 360);

    // Open and close the Valley Ledger modal
    page.el('btn-valley').click();
    assert.equal(page.el('overlay').hidden, false);
    page.el('sheet-close').click();
    assert.equal(page.el('overlay').hidden, true);

    // Toggle sound
    page.el('btn-sound').click();
    assert.equal(page.el('btn-sound').textContent, 'Sound: Off');
    page.el('btn-sound').click();
    assert.equal(page.el('btn-sound').textContent, 'Sound: On');

    // Run downhill to the sea! (33ms * 3 ticks per 100ms frame)
    let guard = 0;
    while (!probe.sim.finished && guard < 1500) {
      await page.pump(10, 0, 100);
      guard++;
    }
    assert.equal(probe.sim.finished, true, 'river should reach the open sea');

    // Wait for the camera lift to show the river-naming card
    await page.pump(60, 0, 100);
    assert.equal(page.el('ending').hidden, false, 'river naming card should appear after camera lift');

    // Name the river and submit
    page.el('river-name').value = 'Pip Silver Run';
    page.el('save-river').click();
    await page.until(() => probe.state.savedResult !== null);
    assert.equal(probe.state.savedResult.riverName, 'PIP SILVER RUN');
    await until(() => granted('river_sea').includes('pip'), 'ballot vote grant');
    assert.equal(page.progress.votes, 1);
    assert.ok(calls.some((c) => c.path === 'game/goal-progress' && c.body.current === 3 && c.body.target === 3));

    // Click Flow Again -> starts fresh snowflake on the updated valley (rev >= 2)!
    assert.equal(page.el('play-again').hidden, false);
    page.el('play-again').click();
    assert.equal(probe.sim.started, false);
    assert.ok(probe.valley.runs >= 1);

    probe.link.taken = true;
    probe.link.ws.close();
  });

  const zed = await connect('zed');

  await t.test('another player sees carved valley, earns vote + proposal idea, and server rejects bogus finishes', async () => {
    const v = zed.last('valley');
    assert.equal(v.runs, 1);
    assert.equal(v.rivers[0].riverName, 'PIP SILVER RUN');

    // Bogus short tape that never reaches the sea must be rejected!
    zed.send({ t: 'finish', key: 'fake-1', rev: v.rev, riverName: 'CHEAT', tape: [[10, 0]] });
    await until(() => zed.last('rejected')?.key === 'fake-1', 'rejected bogus tape');

    // Valid master tape awakening landmarks + carrying treasures to sea earns Vote + Proposal Idea!
    const masterTape = buildMasterTape(v);
    zed.send({ t: 'finish', key: 'zed-master', rev: v.rev, riverName: 'Golden Goose', tape: masterTape });
    await until(() => zed.last('saved')?.key === 'zed-master', 'saved master run');
    await until(() => granted('river_sea').includes('zed'), 'zed vote');
    await until(() => granted('valley_master').includes('zed'), 'zed proposal');
    assert.equal(zed.last('saved').riverName, 'GOLDEN GOOSE');
    assert.equal(zed.last('saved').valley.runs, 2);

    // Duplicate key submission is deduplicated safely
    zed.send({ t: 'finish', key: 'zed-master', rev: v.rev, riverName: 'Golden Goose', tape: masterTape });
    await until(() => zed.last('saved')?.duplicate === true, 'deduplicated replay');
  });

  await t.test('rename requires internal token, newest tab wins, invalid ws frames closed', async () => {
    const rename = (key, body) =>
      fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.equal(await rename('wrong', '{"player_id":"pip","name":"Pop"}'), 403);
    assert.equal(await rename('secret', '{"player_id":5}'), 400);
    assert.equal(await rename('secret', '{"player_id":"zed","name":"Zog!"}'), 200);

    const one = await connect('twin');
    const two = await connect('twin');
    await until(() => one.closed === 4001, 'old tab closed');
    assert.equal(two.closed, 0);
    assert.ok(two.last('valley').rivers.some((r) => r.playerName === 'ZOG'));

    const bad = new WebSocket(base.replace('http', 'ws') + '/ws');
    await until(() => bad.readyState === 1);
    bad.stream.emit('data', Buffer.from([1, 2, 3, 4]));
    assert.equal(bad.readyState, 3);
  });

  await t.test('shared valley persists across server restart and guest play works without ballot desk', async () => {
    await stop();
    desk.up = false;
    await start();
    const guest = await connect('');
    const v = guest.last('valley');
    assert.equal(v.runs, 2);
    assert.equal(v.rivers[0].playerName, 'ZOG');

    const tape = buildMasterTape(v);
    guest.send({ t: 'finish', key: 'guest-run', rev: v.rev, riverName: 'Quiet Bay', tape });
    await until(() => guest.last('saved')?.key === 'guest-run', 'guest saved');
    await stop();
    const savedOnDisk = JSON.parse(await readFile(store, 'utf8'));
    assert.equal(savedOnDisk.runs, 3);
    assert.equal(savedOnDisk.rivers.length, 3);

    desk.up = true;
    await start();
    assert.equal((await fetch(base + '/health')).status, 200);
  });
});
