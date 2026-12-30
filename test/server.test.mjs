import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { Server } from 'node:http';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
async function until(check, ms = 9000) {
  const end = performance.now() + ms;
  while (!check()) {
    assert.ok(performance.now() < end, 'timed out waiting for condition: ' + check);
    await sleep(10);
  }
}

test('full HTTP, WebSocket, Ballot contract, skyline, persistence, and welcome-back integration', async (t) => {
  const calls = [];
  let platformDown = false;
  let server;
  let goalReady;
  const startup = new Promise((done) => { goalReady = done; });

  const folder = await mkdtemp(join(tmpdir(), 'wobbly-test-'));
  const tokenFile = join(folder, 'internal.token');
  const storeFile = join(folder, 'state', 'wobbly-tower.json');
  const token = 'secret-test-token';
  t.after(() => rm(folder, { recursive: true, force: true }));
  await writeFile(tokenFile, token + '\n');

  Object.assign(process.env, {
    SLOP_INTERNAL_TOKEN_FILE: tokenFile,
    SLOP_TOWER_FILE: storeFile,
    SLOP_PLATFORM_URL: 'http://mock-platform',
    HOST: '127.0.0.1',
    PORT: '0',
  });

  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'warn', () => {});
  const errSpy = t.mock.method(console, 'error', () => {});
  const origListen = Server.prototype.listen;
  const realFetch = globalThis.fetch;

  t.mock.method(Server.prototype, 'listen', function (...args) {
    server = this;
    return origListen.apply(this, args);
  });

  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    const path = String(url).slice('http://mock-platform/internal/'.length);
    const body = options.body ? JSON.parse(options.body) : null;
    calls.push({ path, body, headers: options.headers });
    if (path === 'game/goal') goalReady();
    if (platformDown) throw Error('platform offline');
    if (path === 'auth/ensure') {
      return Response.json({
        auth: {
          player_id: body.player_id || 'p-new',
          name: body.name || 'Guest',
          token: 'tok-' + (body.player_id || 'new'),
        },
        progress: { votes: 0, proposals: 0 },
      });
    }
    if (path.startsWith('game/grant-')) {
      return Response.json({ granted: true, progress: { votes: 1, proposals: path.includes('proposal') ? 1 : 0 } });
    }
    return Response.json({ progress: { votes: 0 } });
  });

  const { hall } = await import('../server.mjs');
  await startup;

  const { port } = server.address();
  const baseUrl = 'http://127.0.0.1:' + port;
  const openSockets = [];
  t.after(() => {
    for (const c of openSockets) c.ws.close();
    server.close();
    server.closeAllConnections();
  });

  // 1. Goal registered on startup
  assert.equal(calls[0].path, 'game/goal');
  assert.match(calls[0].body.goal, /Vote/);
  assert.match(calls[0].body.goal, /Idea/);

  // 2. /health and static public assets (with ETag & no traversal)
  const get = async (path, opts) => {
    const res = await realFetch(baseUrl + path, opts);
    return { status: res.status, type: res.headers.get('content-type') || '', etag: res.headers.get('etag'), text: await res.text() };
  };
  assert.deepEqual(JSON.parse((await get('/health')).text), { status: 'ok', online_players: 0 });

  const index = (await get('/')).text;
  assert.match(index, /src="\.\/app\.mjs"/);
  for (const file of await readdir(new URL('../public/', import.meta.url))) {
    const r = await get('/' + file);
    assert.equal(r.status, 200, file);
    if (file.endsWith('.mjs') && file !== 'app.mjs') {
      assert.ok(index.includes('"./' + file + '"'), file + ' should be modulepreloaded');
    }
    assert.doesNotMatch(r.text, /from '\.\.|from 'node:/, file + ' must be browser-safe');
  }
  const appAsset = await get('/app.mjs');
  assert.equal((await get('/app.mjs', { headers: { 'If-None-Match': appAsset.etag } })).status, 304);
  for (const bad of ['/server.mjs', '/storage.mjs', '/%2e%2e/server.mjs', '/nope', '/ws']) {
    assert.equal((await get(bad)).status, 404, bad);
  }

  // Helper to connect a WebSocket player
  async function connectPlayer(id, name) {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws');
    const client = { ws, id, name, msgs: [], closed: null };
    openSockets.push(client);
    client.send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
    client.of = (type) => client.msgs.filter((m) => m.t === type);
    ws.onmessage = (e) => client.msgs.push(JSON.parse(e.data));
    ws.onclose = (e) => { client.closed = e.code; };
    await once(ws, 'open');
    client.send({ t: 'hello', auth: { player_id: id, token: 'old', name } });
    return client;
  }

  const ann = await connectPlayer('ann', 'Ann');
  const bob = await connectPlayer('bob', 'Bob');
  await until(() => ann.of('state').length && ann.of('auth').length && bob.of('auth').length);
  assert.equal(JSON.parse((await get('/health')).text).online_players, 2);

  // 3. /internal/rename checks token and updates live players
  const rename = (body, key = token) =>
    get('/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body: JSON.stringify(body) });
  assert.equal((await rename({ player_id: 'bob', name: 'Bobby' }, 'wrong')).status, 403);
  assert.equal((await rename({ player_id: 123 })).status, 400);
  assert.equal((await rename({ player_id: 'bob', name: 'Bobby' })).status, 200);
  await until(() => ann.of('rename').some((m) => m.name === 'BOBBY'));

  // 4. Tab takeover closes older tab with 4001
  const annTab2 = await connectPlayer('ann', 'Ann');
  await until(() => ann.closed !== null && annTab2.of('auth').length);
  assert.equal(ann.closed, 4001);

  // 5. Server-verified placement grants Vote, and beating record grants Idea!
  const tower1 = hall.towers.get('tower-1');
  // Lower tower1's record temporarily so placing on the 4-item starter tower beats the record!
  tower1.recordHeight = 2.0;
  // Make sure it's Ann's turn and place cleanly
  await until(() => tower1.phase === 'aim');
  const activeKey = tower1.turn.builder.key;
  const activeClient = activeKey.includes('ann') ? annTab2 : bob;
  activeClient.send({ t: 'aim', x: tower1.topX });
  await sleep(120);
  activeClient.send({ t: 'drop', x: tower1.topX });
  // Fast-forward physics inside server room slightly? No, real 16ms ticks take ~3.6s!
  await until(() => activeClient.of('reward').length > 0, 8000);
  const rewardMsg = activeClient.of('reward')[0];
  assert.ok(rewardMsg.rewards.includes('Vote'), 'expected Vote grant');
  assert.ok(rewardMsg.rewards.includes('Idea'), 'expected Idea grant on new record');
  assert.ok(calls.some((c) => c.path === 'game/grant-vote' && c.body.reason === 'item_placed'));
  assert.ok(calls.some((c) => c.path === 'game/grant-proposal' && c.body.reason === 'tower_record'));
  assert.ok(calls.every((c) => c.headers['X-Internal-Token'] === token));

  // 6. Returning player receives welcome_back for their standing item!
  const whoPlacedId = activeClient.id;
  activeClient.ws.close();
  await until(() => tower1.humanCount === 1);
  const returning = await connectPlayer(whoPlacedId, activeClient.name);
  await until(() => returning.of('welcome_back').length > 0);
  assert.equal(returning.of('welcome_back')[0].status, 'standing');

  // 7. 7th human spawns Tower #2 in the crooked skyline!
  const extras = [];
  for (let i = 1; i <= 5; i++) {
    extras.push(await connectPlayer('p' + i, 'P' + i));
  }
  await until(() => hall.towers.size === 2);
  assert.equal(hall.towers.get('tower-1').humanCount, 6);
  assert.equal(hall.towers.get('tower-2').humanCount, 1);

  // 8. Persistence file written cleanly
  let savedText = '';
  for (let i = 0; i < 150 && !savedText.includes('tower-1'); i++) {
    await sleep(30);
    savedText = await readFile(storeFile, 'utf8').catch(() => '');
  }
  assert.ok(savedText.includes('tower-1'), 'expected tower state to be saved to disk');

  // 9. Malformed WebSocket frames are closed cleanly without errors
  const upgrade = 'GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n';
  const raw = net.connect(port, '127.0.0.1');
  let handshake = '';
  raw.on('data', (d) => { handshake += d.toString('latin1'); });
  raw.on('error', () => {});
  raw.write(upgrade);
  await until(() => handshake.includes('101 Switching Protocols'));
  raw.write(Buffer.from([1, 2, 3, 4]));
  await once(raw, 'close');

  // 10. Platform offline -> still playable as guest
  platformDown = true;
  const zed = await connectPlayer('zed', 'Zed');
  await until(() => zed.of('state').length && zed.of('guest').length);
  assert.equal(errSpy.mock.callCount(), 0);
});
