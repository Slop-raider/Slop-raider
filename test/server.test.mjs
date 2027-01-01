// Full in-memory integration test exercising HTTP, health, WebSocket auth,
// server-validated blinking & Ballot rewards, rename, persistence, and client play + Morning Flipbook.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { mkdtemp, readFile, writeFile, rm, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from '../tools/fakedom.mjs';
import { buildNightDeck, getMutation, NIGHT_LENGTH, VOTE_BLINKS } from '../public/room.mjs';

let server, time = 1000, today = Date.UTC(2027, 2, 1, 20);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(fn) {
  for (let i = 0; i < 200; i++) {
    if (fn()) return;
    await wait(5);
  }
  assert.fail('Timed out waiting for ' + fn);
}

function request(url, method = 'GET', body = '', headers = {}) {
  return new Promise((resolve) => {
    const req = Object.assign(Readable.from([body]), { url, method, headers });
    const res = {
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      writeHead(status) { this.status = status; },
      end(text) { resolve({ status: this.status, headers: this.headers, text: text?.toString() }); },
    };
    server.emit('request', req, res);
  });
}

class Client {
  readyState = 0;
  got = [];
  constructor(url) {
    assert.equal(url, 'ws://localhost/ws');
    const stream = this.stream = new EventEmitter();
    stream.writable = true;
    stream.destroy = () => { this.readyState = 3; };
    stream.write = (data) => {
      if (typeof data === 'string') { assert.match(data, /^HTTP\/1\.1 101/); return; }
      if (data[0] !== 129) return;
      const msg = data.subarray(data[1] < 126 ? 2 : data[1] === 126 ? 4 : 10).toString();
      this.got.push(JSON.parse(msg));
      this.onmessage?.({ data: msg });
    };
    server.emit('upgrade', {
      url: '/ws',
      method: 'GET',
      headers: {
        'sec-websocket-key': 'abcdefghijklmnopqrstuA==',
        'sec-websocket-version': '13',
        upgrade: 'websocket',
      },
    }, stream);
    queueMicrotask(() => { this.readyState = 1; this.onopen?.(); });
  }
  send(text) {
    const data = Buffer.from(text), n = data.length;
    const mask = [11, 39, 190, 88];
    const head = Buffer.from([129, ...(n < 126 ? [n | 128] : [254, n >> 8, n & 255]), ...mask]);
    for (let i = 0; i < n; i++) data[i] ^= mask[i % 4];
    this.stream.emit('data', Buffer.concat([head, data]));
  }
  tell(m) { this.send(JSON.stringify(m)); }
  last(t) { return this.got.findLast((m) => m.t === t); }
  close() { this.stream.emit('end'); }
}

test('Every Blink: server, Ballot contract, and client playthrough', async (t) => {
  const dir = await mkdtemp(join(process.cwd(), '.test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const calls = [];
  process.env.SLOP_INTERNAL_TOKEN_FILE = join(dir, 'token');
  process.env.SLOP_BLINK_FILE = join(dir, 'sleepers.json');
  process.env.SLOP_PLATFORM_URL = 'http://platform';
  process.env.HOST = '127.0.0.1';
  process.env.PORT = '8182';
  await writeFile(join(dir, 'token'), ' secret \n');

  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const path = url.split('/internal/')[1];
    const body = JSON.parse(opts.body);
    assert.equal(opts.headers['X-Internal-Token'], 'secret');
    calls.push({ path, body });
    const id = body.player_id || 'new';
    return Response.json(
      path === 'auth/ensure'
        ? { auth: { player_id: id, token: 'tok-' + id, name: body.name }, progress: { votes: 0 } }
        : { granted: true, progress: { last: path } },
    );
  });

  t.mock.method(http.Server.prototype, 'listen', function (port, host, ready) {
    assert.equal(port, 8182);
    assert.equal(host, '127.0.0.1');
    server = this;
    this.address = () => ({ port });
    ready();
  });
  t.mock.method(performance, 'now', () => time);
  t.mock.method(Date, 'now', () => today);
  globalThis.WebSocket = Client;
  await import('../server.mjs');

  await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal)));

  const joinPlayer = async (id, name) => {
    const c = new Client('ws://localhost/ws');
    c.tell({ t: 'hello', auth: { player_id: id, token: 'x', name } });
    await until(() => c.last('auth'));
    return c;
  };

  await t.test('files, health, relative assets', async () => {
    assert.ok((await stat('run.sh')).mode & 0o111);
    const h = await request('/health');
    assert.equal(h.status, 200);
    assert.deepEqual(JSON.parse(h.text), { status: 'ok', online_players: 0 });
    const index = await request('/');
    assert.equal(index.status, 200);
    assert.doesNotMatch(index.text, /(src|href)="\//);
    for (const f of (await readdir('public')).filter((f) => f.endsWith('.mjs'))) {
      const r = await request('/' + f);
      assert.equal(r.status, 200);
      for (const [, dep] of (await readFile('public/' + f, 'utf8')).matchAll(/from '\.\/([\w.]+)'/g)) {
        assert.equal((await request('/' + dep)).status, 200);
      }
    }
    assert.equal((await request('/server.mjs')).status, 404);
  });

  const margo = await joinPlayer('margo', 'Margo');
  const pim = await joinPlayer('pim', 'Pim<b>');

  await t.test('server validates hitboxes, timing, Vote at 5 blinks, Proposal at 12 blinks', async () => {
    assert.equal(JSON.parse((await request('/health')).text).online_players, 2);
    const deck = buildNightDeck(() => 0.35, 1);
    margo.tell({ t: 'begin', deck });

    // Too fast (< 250ms) and wrong coordinates are ignored
    time += 100;
    const [fx0, fy0] = getMutation(deck[0]).focus;
    margo.tell({ t: 'spot', step: 0, x: fx0, y: fy0 });
    time += 500;
    margo.tell({ t: 'spot', step: 0, x: 5, y: 5 }); // miss

    // Now play all 12 blinks cleanly
    for (let i = 0; i < NIGHT_LENGTH; i++) {
      time += 800;
      const [fx, fy] = getMutation(deck[i]).focus;
      margo.tell({ t: 'spot', step: i, x: fx, y: fy });
    }
    await until(() => margo.last('saved'));
    assert.deepEqual(margo.last('saved'), { t: 'saved', survived: true, spotted: NIGHT_LENGTH });
    await until(() => calls.some((c) => c.path === 'game/grant-proposal' && c.body.player_id === 'margo'));
    assert.equal(calls.filter((c) => c.path === 'game/grant-vote' && c.body.player_id === 'margo').length, 1);
    assert.ok(calls.some((c) => c.path === 'game/goal-progress' && c.body.current === VOTE_BLINKS && c.body.target === NIGHT_LENGTH));
  });

  await t.test('falling asleep after 3 wrong guesses records sleeper night without Proposal', async () => {
    const deck = buildNightDeck(() => 0.72, 2);
    const beforeGrants = calls.filter((c) => c.path.startsWith('game/grant')).length;
    pim.tell({ t: 'begin', deck });
    for (let i = 0; i < 3; i++) {
      time += 700;
      const [fx, fy] = getMutation(deck[i]).focus;
      pim.tell({ t: 'spot', step: i, x: fx, y: fy });
    }
    for (let w = 0; w < 3; w++) {
      time += 600;
      pim.tell({ t: 'wrong', step: 3 });
    }
    await until(() => pim.last('saved'));
    assert.deepEqual(pim.last('saved'), { t: 'saved', survived: false, spotted: 3 });
    await wait(25);
    assert.equal(calls.filter((c) => c.path.startsWith('game/grant')).length, beforeGrants);

    pim.tell({ t: 'sleepers' });
    const rows = pim.last('sleepers').rows;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].name, 'Pimb');
    assert.equal(rows[0].missed, deck[3]);
    assert.equal(rows[1].name, 'Margo');
    assert.equal(rows[1].survived, true);
  });

  await t.test('authenticated rename updates Tonight\'s Sleepers', async () => {
    const body = JSON.stringify({ player_id: 'margo', name: 'Mint' });
    assert.equal((await request('/internal/rename', 'POST', body)).status, 403);
    assert.equal((await request('/internal/rename', 'POST', body, { 'x-internal-token': 'secret' })).status, 200);
    time += 5000;
    pim.tell({ t: 'sleepers' });
    assert.equal(pim.last('sleepers').rows.find((r) => r.survived).name, 'Mint');
  });

  await t.test('phone touch playthrough: sit up, hold/water/blink, spot, fall asleep, scrub Morning Flipbook', async () => {
    time += 20000;
    const page = openPage({
      width: 390,
      height: 844,
      url: 'http://localhost/game/',
      storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'wren', token: 'w', name: 'Wren' }) },
    });
    const mod = await import('../public/app.mjs');
    const pump = async (ms = 25) => {
      time += ms;
      await page.pump();
      assert.equal(page.el('c').getContext().depth(), 0);
    };
    await pump();
    await until(() => page.auth);
    assert.equal(page.auth.player_id, 'wren');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-wren');

    // Click Sit Up in Bed
    page.button('Sit Up in Bed').click();
    await pump();
    assert.equal(mod._debug.state.mode, 'study');

    // Hold eyes open past 5.2s so they start watering, then release to blink!
    page.finger('down', 195, 720);
    for (let i = 0; i < 65; i++) await pump(95);
    assert.ok(mod._debug.state.water > 0.2, 'eyes should be watering after ~6s hold');
    page.finger('up', 195, 720);
    await pump(50);
    assert.equal(mod._debug.state.mode, 'blink');

    // Finish blink animation into spot mode
    for (let i = 0; i < 12; i++) await pump(45);
    assert.equal(mod._debug.state.mode, 'spot');
    assert.equal(mod._debug.state.applied, 1);

    // Spot the first change (two_doors) via focus coordinates!
    const firstMut = getMutation(mod._debug.state.deck[0]);
    mod._debug.handleSpotTap(firstMut.focus[0], firstMut.focus[1], time);
    await pump();
    assert.equal(mod._debug.state.spotted, 1);
    assert.equal(mod._debug.state.mode, 'study');

    // Hold until forced involuntary blink (> 8.2s)
    page.finger('down', 195, 720);
    for (let i = 0; i < 95; i++) await pump(95);
    assert.notEqual(mod._debug.state.mode, 'study');
    for (let i = 0; i < 12; i++) await pump(45);
    assert.equal(mod._debug.state.mode, 'spot');
    assert.equal(mod._debug.state.applied, 2);

    // Make 3 wrong guesses to fall asleep -> Morning Flipbook
    for (let w = 0; w < 3; w++) {
      mod._debug.handleSpotTap(600, 390, time + w * 200);
      await pump(50);
    }
    assert.equal(mod._debug.state.mode, 'asleep');
    for (let i = 0; i < 35; i++) await pump(80);
    assert.equal(mod._debug.state.mode, 'flipbook');
    assert.equal(mod._debug.state.flip.page, 0);
    assert.equal(mod._debug.state.flip.maxPage, 2);

    // Scrub forward with Next & Play Night
    page.button('Next').click();
    await pump();
    assert.equal(mod._debug.state.flip.page, 1);
    page.button('Next').click();
    await pump();
    assert.equal(mod._debug.state.flip.page, 2);
    assert.ok(page.audio.starts >= 5);

    // Open Other Sleepers gallery and toggle mute
    page.button('Other Sleepers').click();
    await pump();
    assert.equal(mod._debug.state.mode, 'gallery');
    page.button('Back').click();
    await pump();
    page.button('Sound').click();
    await pump();
    assert.equal(page.store.get('blink_mute'), 'yes');
  });

  await t.test('persistence and midnight UTC reset', async () => {
    await wait(4200);
    const saved = JSON.parse(await readFile(join(dir, 'sleepers.json'), 'utf8'));
    assert.ok(saved.nights.length >= 2);
    time += 10000;
    today += 864e5;
    margo.tell({ t: 'sleepers' });
    assert.deepEqual(margo.last('sleepers').rows, []);
    margo.close();
    pim.close();
  });
});
