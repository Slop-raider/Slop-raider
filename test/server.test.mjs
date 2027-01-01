// An in-memory transport exercises HTTP, WebSocket and the ballot contract
// without opening a port or calling a real platform.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { mkdtemp, readFile, writeFile, rm, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { openPage } from '../tools/fakedom.mjs';
import { edition, net } from '../public/gazette.mjs';

let server, time = 1000, today = Date.UTC(2027, 0, 1, 20);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn) { for (let i = 0; i < 200; i++) { if (fn()) return; await wait(5); } assert.fail('Timed out waiting for ' + fn); }
function request(url, method = 'GET', body = '', headers = {}) {
  return new Promise((resolve) => {
    const req = Object.assign(Readable.from([body]), { url, method, headers });
    server.emit('request', req, { headers: {}, setHeader(k, v) { this.headers[k] = v; }, writeHead(s, h) { this.status = s; Object.assign(this.headers, h); }, end(text) { resolve({ status: this.status, headers: this.headers, text: text?.toString() }); } });
  });
}
class Client {
  readyState = 0; got = [];
  constructor(url) {
    assert.equal(url, 'ws://localhost/ws');
    const stream = this.stream = new EventEmitter();
    stream.writable = true;
    stream.destroy = () => { this.readyState = 3; };
    stream.write = (data) => {
      if (typeof data === 'string') return assert.match(data, /^HTTP\/1.1 101/);
      if (data[0] === 136) this.code = data.readUInt16BE(2);
      if (data[0] !== 129) return;
      const msg = data.subarray(data[1] < 126 ? 2 : data[1] === 126 ? 4 : 10).toString();
      this.got.push(JSON.parse(msg)); this.onmessage?.({ data: msg });
    };
    server.emit('upgrade', { url: '/ws', method: 'GET', headers: { 'sec-websocket-key': 'abcdefghijklmnopqrstuA==', 'sec-websocket-version': '13', upgrade: 'websocket' } }, stream);
    queueMicrotask(() => { this.readyState = 1; this.onopen?.(); });
  }
  send(text) {
    const data = Buffer.from(text), n = data.length, mask = [11, 39, 190, 88];
    for (let i = 0; i < n; i++) data[i] ^= mask[i % 4];
    this.stream.emit('data', Buffer.concat([Buffer.from([129, ...(n < 126 ? [n | 128] : [254, n >> 8, n & 255]), ...mask]), data]));
  }
  tell(m) { time += 300; this.send(JSON.stringify(m)); }
  last(t) { return this.got.findLast((m) => m.t === t); }
}

test('Deceptively Spacious, server and page', async (t) => {
  const dir = await mkdtemp(join(process.cwd(), '.test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const calls = [], count = (path, id) => calls.filter((c) => c.path === path && c.body.player_id === id).length;
  let open = true;
  Object.assign(process.env, { SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_HOUSES_FILE: join(dir, 'houses'), SLOP_PLATFORM_URL: 'http://platform', HOST: '127.0.0.1', PORT: '8181' });
  await writeFile(join(dir, 'token'), ' secret \n');
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (!open) throw Error('closed');
    const path = url.split('/internal/')[1], body = JSON.parse(opts.body);
    assert.equal(opts.headers['X-Internal-Token'], 'secret');
    calls.push({ path, body });
    const id = body.player_id || 'new';
    return Response.json(path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name }, progress: { votes: 0 } } : { granted: true, progress: { last: path } });
  });
  t.mock.method(http.Server.prototype, 'listen', function (port, host, ready) { assert.equal(port, 8181); assert.equal(host, '127.0.0.1'); server = this; this.address = () => ({ port }); ready(); });
  t.mock.method(performance, 'now', () => time);
  t.mock.method(Date, 'now', () => today);
  globalThis.WebSocket = Client; globalThis.TESTING = true;
  await import('../server.mjs');
  await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal)));
  const arrive = async (id, name) => { const c = new Client('ws://localhost/ws'); c.tell({ t: 'hello', auth: { player_id: id, token: 'x', name } }); await until(() => c.last('day')); return c; };
  const ed = edition(1), L = ed.listings, real = (l) => l.worth + net(l.k) / 1000;
  const win = L.findIndex((l) => l.reserve < real(l) && l.asking > real(l)), lose = L.findIndex((l) => l.reserve > real(l) && l.reserve <= 120);

  await t.test('files and health', async () => {
    assert.ok((await stat('run.sh')).mode & 0o111);
    const h = await request('/health');
    assert.equal(h.status, 200); assert.deepEqual(JSON.parse(h.text), { status: 'ok', online_players: 0 });
    const index = await request('/');
    assert.equal(index.status, 200); assert.doesNotMatch(index.text, /(src|href)="\//);
    for (const f of (await readdir('public')).filter((f) => f.endsWith('.mjs'))) {
      const r = await request('/' + f);
      assert.equal(r.status, 200); assert.match(r.headers['Content-Type'], /javascript/);
      for (const [, dep] of (await readFile('public/' + f, 'utf8')).matchAll(/from '\.\/([\w.]+)'/g)) assert.equal((await request('/' + dep)).status, 200);
    }
    assert.equal((await request('/server.mjs')).status, 404);
  });

  const margo = await arrive('margo', 'Margo'), pim = await arrive('pim', 'Pim<b>');
  await t.test('a Saturday is checked, kept and paid for once', async () => {
    assert.equal(margo.last('day').today, 1);
    const log = [['look', 0], ['offer', win, L[win].reserve]];
    margo.tell({ t: 'log', n: 1, log: [['offer', win, 999]] });
    assert.deepEqual(margo.last('log').log, [], 'nonsense is refused');
    margo.tell({ t: 'log', n: 1, log: log.slice(0, 1) });
    margo.tell({ t: 'log', n: 1, log });
    assert.deepEqual(margo.last('street').rows.map((r) => [r.i, r.price, r.name, r.mine]), [[win, L[win].reserve, 'Margo', true]]);
    margo.tell({ t: 'log', n: 1, log: [['look', 1], ['look', 2], ['look', 3]] });
    assert.deepEqual(margo.last('log').log, log, 'no second Saturday');
    await wait(20); assert.equal(count('game/grant-vote', 'margo'), 0, 'nothing is paid before the year is up');
    margo.tell({ t: 'log', n: 1, log: [...log, ['year']] });
    margo.tell({ t: 'log', n: 1, log: [...log, ['year']] });
    await until(() => margo.got.filter((m) => m.t === 'reward').length === 2);
    assert.equal(count('game/grant-vote', 'margo'), 1); assert.equal(count('game/grant-proposal', 'margo'), 1);
    assert.deepEqual(calls.findLast((c) => c.path === 'game/goal-progress').body, { player_id: 'margo', label: 'First year in your house', current: 3, target: 3 });
  });
  await t.test('a bad year earns a vote but no idea', async () => {
    pim.tell({ t: 'log', n: 1, log: [['offer', lose, L[lose].reserve], ['year']] });
    await until(() => count('game/grant-vote', 'pim') === 1);
    await wait(20); assert.equal(count('game/grant-proposal', 'pim'), 0);
  });
  await t.test('neighbours hear of each other, and learn nothing private', async () => {
    assert.ok(!(await arrive('nosy', 'Nosy')).last('street'), 'prices stay shut until you buy');
    const news = margo.last('street');
    assert.equal(news.rows.find((r) => r.id === news.news).name, 'Pimb');
    assert.ok(![...margo.got, ...pim.got].some((m) => m.t !== 'auth' && /"(pim|margo)"/.test(JSON.stringify(m))));
    for (const n of [2, -60, 1.5, null]) { const had = pim.got.length; pim.tell({ t: 'log', n, log: [['look', 0]] }); assert.equal(pim.got.length, had); }
  });
  await t.test('a rename reaches the street', async () => {
    const body = JSON.stringify({ player_id: 'margo', name: 'Mint' });
    assert.equal((await request('/internal/rename', 'POST', body)).status, 403);
    assert.equal((await request('/internal/rename', 'POST', body, { 'x-internal-token': 'secret' })).status, 200);
    pim.tell({ t: 'log', n: 1, log: [['offer', lose, L[lose].reserve], ['year']] });
    assert.ok(pim.last('street').rows.some((r) => r.name === 'Mint'));
  });
  await t.test('the page plays a whole Saturday through the real server', async () => {
    time += 20000;
    const page = openPage({ width: 390, height: 844, url: 'http://localhost/game/', storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'wren', token: 'w', name: 'Wren' }) } });
    await import('../public/app.mjs');
    const pump = async (ms = 25) => { time += ms; await page.pump(); assert.equal(page.el('c').getContext().depth(), 0); };
    const click = async (s, ms) => { const b = page.button(s); assert.ok(b, 'missing ' + s); b.click(); await pump(ms); };
    await until(() => page.auth); await pump();
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token, 'tok-wren');
    await click(L[win].title); await click('Pull back'); await pump(5000); await click('Back to the listing');
    for (let i = 0; i < 120 && page.button('thousand less'); i++) page.button('thousand less').click();
    await pump(); await click('Offer $'); await pump(3000); assert.match(page.el('status').textContent, /2 offers left/);
    await click('Back to the listing');
    for (let i = 0; i < 120; i++) page.button('thousand more').click();
    await pump(); await click('Offer $'); await pump(3000); await click('Move in');
    for (let i = 0; i < 6; i++) await pump(4500);
    assert.match(page.el('page').textContent, /You paid \$/); assert.match(page.el('page').textContent, /Mint paid/);
    await until(() => page.progress?.last === 'game/grant-vote');
    assert.ok(margo.last('street').rows.some((r) => r.name === 'Wren' && r.price === L[win].asking));
    assert.ok(page.audio.starts > 20);
    await click('See what the'); await click('Your house');
    await click('yesterday'); assert.match(page.el('page').textContent, /Yesterday/);
  });
  await t.test('guests can look at the street without joining it', async () => {
    open = false;
    const c = new Client('ws://localhost/ws'); c.tell({ t: 'hello' }); await until(() => c.last('guest') && c.last('day'));
    const before = margo.got.length;
    c.tell({ t: 'log', n: 1, log: [['offer', win, L[win].reserve]] });
    assert.ok(c.last('street').rows.length >= 3 && !c.last('street').rows.some((r) => r.mine)); assert.equal(margo.got.length, before);
    open = true;
  });
  await t.test('floods are closed', async () => {
    const c = await arrive('flood', 'Flood');
    for (let i = 0; i < 60 && !c.code; i++) c.send(JSON.stringify({ t: 'log', n: 1, log: [] }));
    assert.equal(c.code, 1008);
  });
  await t.test('houses outlive a restart and midnight brings a new paper', async () => {
    await wait(4200);
    const saved = JSON.parse(await readFile(join(dir, 'houses'), 'utf8'));
    assert.deepEqual(saved.papers[1].map((b) => b[1]).sort(), ['Mint', 'Pimb', 'Wren']);
    time += 60000; today += 864e5; margo.tell({ t: 'log', n: 1, log: [] });
    assert.equal(margo.last('day').today, 2);
    assert.ok(margo.last('street').rows.length === 3, 'yesterday stays open');
  });
});
