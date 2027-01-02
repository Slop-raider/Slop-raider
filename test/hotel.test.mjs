// The server: pages, health, the Ballot desk, bookings and photographs.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loopback } from '../tools/loopback.mjs';
import { Hotel, cleanWorn } from '../hotel.mjs';

const dir = mkdtempSync(join(tmpdir(), 'hotel-test-')), book = join(dir, 'hotel.json');
Object.assign(process.env, { SLOP_HOTEL_FILE: book, SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_PLATFORM_URL: 'http://ballot.test', SLOP_QUICKEST_NIGHT_MS: '0' });
writeFileSync(join(dir, 'token'), 'secret\n');
const desk = []; let down = false;
const net = loopback(async (url, opts) => {
  const path = url.replace('http://ballot.test/internal/', ''), body = JSON.parse(opts.body); desk.push({ path, body, token: opts.headers['X-Internal-Token'] }); if (down) throw Error('away');
  return Response.json(path === 'auth/ensure' ? { auth: { player_id: body.player_id || 'p1', token: 't', name: 'Ann' }, progress: { votes: 0 } } : { progress: { votes: 1 }, granted: true });
});
const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));
async function guest(auth = {}) {
  const ws = new WebSocket('ws://127.0.0.1:8092/ws'), got = []; ws.onmessage = (e) => got.push(JSON.parse(e.data)); await new Promise((r) => { ws.onopen = r; }); const say = (m) => ws.send(JSON.stringify(m)); say({ t: 'hello', auth }); await settle(); return { ws, got, say, of: (t) => got.filter((m) => m.t === t) };
}
before(() => net.start());
after(() => { net.stop(); rmSync(dir, { recursive: true, force: true }); });

test('the goal is registered and the page is served with relative paths', async () => {
  await settle(); const goal = desk.find((d) => d.path === 'game/goal'); assert.match(goal.body.goal, /Vote.*Idea/); assert.equal(goal.token, 'secret');
  const res = await fetch(net.base + '/'), html = await res.text(); assert.equal(res.status, 200); assert.match(html, /What Elephant\?/); for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(m[1].startsWith('./'), m[1]);
  const seen = new Set(), walk = async (f) => { if (seen.has(f)) return; seen.add(f); const r = await fetch(net.base + '/' + f); assert.equal(r.status, 200, f); for (const m of (await r.text()).matchAll(/from '\.\/([\w-]+\.mjs)'/g)) await walk(m[1]); }; await walk('app.mjs'); assert.ok(seen.size > 10);
  assert.equal((await fetch(net.base + '/hotel.mjs')).status, 404); assert.equal((await fetch(net.base + '/../server.mjs')).status, 404);
});

test('health counts the guests', async () => {
  const one = await guest(); const h = await (await fetch(net.base + '/health')).json(); assert.equal(h.status, 'ok'); assert.equal(h.online_players, 1); one.ws.close(); await settle(); assert.equal((await (await fetch(net.base + '/health')).json()).online_players, 0);
});

test('a stay earns a vote after two nights and an idea at checkout', async () => {
  desk.length = 0; const a = await guest({ player_id: 'ann', token: 't' }); a.say({ t: 'start' }); await settle(); const key = a.of('run')[0].key; assert.ok(key.length > 10);
  for (let n = 0; n < 5; n++) { a.say({ t: 'night', key, night: n, caught: 0 }); await settle(15); const votes = desk.filter((d) => d.path === 'game/grant-vote').length, ideas = desk.filter((d) => d.path === 'game/grant-proposal').length; assert.equal(votes, n >= 1 ? 1 : 0); assert.equal(ideas, n >= 4 ? 1 : 0); }
  a.say({ t: 'night', key, night: 1 }); await settle(); assert.equal(desk.filter((d) => d.path === 'game/grant-vote').length, 1, 'once only');
  assert.equal(desk.filter((d) => d.path === 'game/goal-progress').at(-1).body.current, 5); assert.equal(a.of('reward').filter((r) => r.granted).length >= 2, true);
  a.say({ t: 'photo', key, worn: [['hat', 50, '', 0], ['whale', 1], ['coat', 9999, 'url(x)', 7]], caught: 2, lies: 5, buns: 3 }); a.say({ t: 'photo', key, worn: [], caught: 0 }); await settle();
  const b = await guest({ player_id: 'bob', token: 't' }), seen = b.of('book').at(-1); assert.equal(seen.stats.checkouts, 1); assert.equal(seen.photos.length, 1); assert.deepEqual(seen.photos[0].worn, [['hat', 50, '', 0], ['coat', 0, '', 0].map((v, i) => (i === 1 ? 100 : v))]); assert.ok(!JSON.stringify(seen).includes('ann')); assert.equal(a.of('book').at(-1).photos.length, 0, 'not your own');
  a.ws.close(); b.ws.close(); await settle();
});

test('nights cannot be skipped, invented or hurried', async () => {
  const a = await guest({ player_id: 'cy', token: 't' }); a.say({ t: 'start' }); await settle(); const key = a.of('run')[0].key;
  a.say({ t: 'night', key, night: 4 }); a.say({ t: 'night', key, night: -1 }); a.say({ t: 'night', key, night: 'x' }); a.say({ t: 'night', key: 'made-up', night: 0 }); await settle(); assert.equal(a.of('rejected').length, 3); assert.equal(a.of('unknown').length, 1);
  process.env.SLOP_QUICKEST_NIGHT_MS = '60000'; a.say({ t: 'night', key, night: 0 }); await settle(); process.env.SLOP_QUICKEST_NIGHT_MS = '0'; assert.equal(a.of('rejected').at(-1).why, 'too early'); a.ws.close(); await settle();
});

test('a night missed while the line was down still leads to the vote', () => {
  const told = [], h = new Hotel(null, () => {}, (id, kind) => told.push(kind)), c = { id: 'd', got: [], send(m) { this.got.push(m); } }; h.hear(c, { t: 'start' }); const key = c.got[0].key; h.hear(c, { t: 'night', key, night: 2 }); assert.equal(told.filter((k) => k === 'grant-vote').length, 1); h.hear(c, { t: 'night', key, night: 3 }); assert.equal(told.filter((k) => k === 'grant-vote').length, 1);
});

test('with the Ballot away the hotel stays open', async () => {
  down = true; const a = await guest(); assert.equal(a.of('guest').length, 1); a.say({ t: 'start' }); await settle(); assert.equal(a.of('run').length, 1); down = false; a.ws.close(); await settle();
});

test('renaming needs the token', async () => {
  const ask = (token, body) => fetch(net.base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': token }, body }); assert.equal((await ask('wrong!', '{}')).status, 403); assert.equal((await ask('secret', 'nope')).status, 400); assert.equal((await ask('secret', JSON.stringify({ player_id: 'ann', name: 'Zed' }))).status, 200);
});

test('rude messages close the line and nothing else', async () => {
  const a = await guest(); a.ws.send('[]'); await settle(); assert.equal(a.ws.readyState, 3); assert.equal((await fetch(net.base + '/health')).status, 200);
});

test('the books survive a restart, and a spoiled book starts a fresh one', async () => {
  net.stop(); const saved = JSON.parse(readFileSync(book, 'utf8')); assert.equal(saved.stats.checkouts, 1); assert.ok(!readFileSync(book, 'utf8').includes('"ann"')); await net.start(); let a = await guest(); assert.equal(a.of('book')[0].stats.checkouts, 1); a.ws.close(); net.stop();
  writeFileSync(book, '{oh no'); await net.start(); a = await guest(); assert.equal(a.of('book')[0].stats.checkouts, 0); a.ws.close();
  for (const odd of [3, [], { stats: 'x', bookings: 4, photos: [null, 7, { worn: 'x' }] }]) assert.ok(new Hotel(odd).pack());
});

test('clothes are checked at the door', () => { assert.deepEqual(cleanWorn('x'), []); assert.deepEqual(cleanWorn([['constructor', 1], ['hat', -4, 5, 1]]), [['hat', 0, '', 1]]); assert.equal(cleanWorn(Array(99).fill(['hat', 1])).length, 24); });
