// The real server, a pretend Ballot desk, and the real browser client in a pretend browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loopback } from '../tools/loopback.mjs';
import { openPage } from '../tools/fakedom.mjs';
import { playNight } from '../tools/bot.mjs';
import { packTape, readTape, replay } from '../public/night.mjs';
import { HOUSE, splitGuest, withGuest } from '../public/visitor.mjs';
import { freshMemory, layoutOf } from '../public/room.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) {
  const end = Date.now() + ms;
  let v;
  while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(10); }
  return v;
}

test('server, Ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(root, '.test-bedroom-')), calls = [], desk = { up: true };
  const { base, start, stop } = loopback(async (url, opts) => {
    const body = JSON.parse(opts.body), path = new URL(url).pathname.slice('/internal/'.length);
    calls.push({ path, body, token: opts.headers['X-Internal-Token'] });
    if (!desk.up) return new Response(null, { status: 500 });
    const id = body.player_id || 'new';
    return Response.json(path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } } : path.startsWith('game/grant-') ? { granted: true, progress: { votes: 1 } } : { progress: { going: body.current } });
  });
  const file = join(dir, 'state', 'bedroom.json');
  process.env.SLOP_BEDROOM_FILE = file;
  process.env.SLOP_INTERNAL_TOKEN_FILE = join(dir, 'token');
  process.env.SLOP_PLATFORM_URL = 'http://ballot.local';
  await writeFile(join(dir, 'token'), ' secret \n');
  const socks = [];
  t.after(async () => { for (const s of socks) s.close(); stop(); await rm(dir, { recursive: true, force: true }); });
  await start();
  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);

  async function connect(id) {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const c = { got: [], closed: 0, last: (k) => c.got.findLast((m) => m.t === k), send: (m) => ws.send(JSON.stringify(m)), close: () => ws.close(), raw: ws };
    socks.push(c);
    ws.onmessage = (e) => c.got.push(JSON.parse(e.data));
    ws.onclose = (e) => { c.closed = e.code; };
    await until(() => ws.readyState === 1, 'socket');
    c.send({ t: 'hello', auth: id ? { player_id: id, token: 'x', name: id } : {} });
    await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('room'), 'hello ' + id);
    return c;
  }

  await t.test('health, goal and relative assets', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'goal');
    const html = await (await fetch(base + '/')).text();
    assert.ok(html.includes('src="./app.mjs"') && !/(src|href)="\//.test(html));
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f), body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f);
    }
    for (const p of ['/server.mjs', '/%2e%2e/server.mjs', '/ws', '/nope']) assert.equal((await fetch(base + p)).status, 404, p);
  });

  const page = openPage({ url: base + '/game/', storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs');
  const press = async (x, y, X = x, Y = y) => {
    const a = probe.view.toScreen(x, y), b = probe.view.toScreen(X, Y);
    page.finger('down', ...a);
    if (x !== X || y !== Y) { for (let i = 1; i <= 40; i++) { page.finger('move', a[0] + (b[0] - a[0]) * i / 40, a[1] + (b[1] - a[1]) * i / 40); await page.pump(1); } }
    page.finger('up', ...b);
    await page.pump(2);
  };
  const wait = async (test, what, most = 3000) => { for (let i = 0; i < most && !test(); i++) await page.pump(1); assert.ok(test(), what); };

  await t.test('a whole night by finger: three crimes, no blame, breakfast, a vote', async () => {
    await page.until(() => page.auth?.player_id === 'pip');
    await page.pump(5);
    assert.equal(probe.night.started, false, 'nothing starts before the first touch');
    const crime = async (from, to, hide) => {
      const before = probe.night.looks.length;
      if (!probe.night.under(...from)) { await press(from[0], from[1]); await wait(() => !probe.night.cat.jump, 'landed'); }
      await press(...from, ...to);
      await press(...hide);
      await wait(() => probe.night.looks.length > before || probe.night.over, 'a look round');
      await wait(() => probe.night.human.state === 'asleep' || probe.night.over, 'back to sleep');
    };
    await crime([1003, 290], [1062, 290], [780, 905]);
    assert.ok(page.audio.starts > 5, 'there is sound');
    const places = [[225, 800], [700, 780], [70, 880], [780, 905]];
    for (const [from, to] of [[[1294, 430], [1200, 430]], [[1428, 450], [1530, 450]], [[1292, 222], [1180, 222]], [[1170, 620], [1240, 620]]]) { if (probe.night.over) break; await crime(from, to, places.shift()); }
    assert.equal(probe.error, undefined);
    assert.equal(probe.night.over, 'breakfast', JSON.stringify(probe.night.looks));
    await page.until(() => probe.pending === null, 6000, 'the server to live through it too');
    assert.equal(probe.room.nights, 1);
    assert.equal(probe.room.crimes[0].cat, 'PIP');
    await until(() => granted('breakfast').includes('pip'), 'vote');
    assert.equal(page.progress.votes, 1);
  });

  await t.test('the kitchen, the ceiling, the card, the fridge, and another night', async () => {
    await page.pump(30); assert.equal(probe.ending.part, 'scene');
    await wait(() => probe.ending.part === 'rewind', 'the ceiling'); await page.pump(60);
    page.el('skip').click(); await page.pump(2);
    assert.equal(page.el('card').hidden, false);
    assert.match(page.el('card-title').textContent, /^Breakfast at [45]:/);
    assert.match(page.el('reward').textContent, /Vote/);
    page.el('card-fridge').click();
    assert.match(page.el('crimes').textContent, /PIP.*Blamed/);
    page.el('sheet-close').click();
    page.el('again').click(); await page.pump(5);
    assert.equal(probe.night.started, false); assert.equal(page.el('card').hidden, true);
    page.el('btn-sound').click(); assert.equal(page.el('btn-sound').textContent, 'Sound off'); page.el('btn-sound').click();
    for (const key of ['ArrowDown', 'ArrowRight', ' ', 'ArrowLeft']) { page.listeners.keydown.forEach((f) => f({ key, preventDefault() {} })); await page.pump(70); }
    assert.ok(probe.night.started, 'keys play too');
    assert.equal(probe.error, undefined);
    probe.link.taken = true; probe.link.ws.close();
  });

  const zed = await connect('zed');
  await t.test('only nights that happened count', async () => {
    const plain = layoutOf(freshMemory()), nights = zed.last('room').nights;
    const refuse = async (m, why) => { zed.send({ t: 'finish', ...m }); assert.equal((await until(() => { const r = zed.last('rejected'); return r?.key === m.key && r; }, why)).reason, why); };
    await refuse({ key: 'a', layout: plain, tape: 'AAAA' }, 'torn tape');
    await refuse({ key: 'b', layout: plain, tape: '***' }, 'torn tape');
    await refuse({ key: 'c', layout: 'edge=glass.0', tape: 'A' }, 'unknown room');
    await refuse({ key: 'd', layout: plain, tape: 7 }, 'unreadable');
    assert.equal(granted('breakfast').includes('zed'), false);
    assert.equal(zed.last('room').nights, nights);
    let won;
    for (let seed = 1; !won; seed++) { const p = playNight(plain, { react: 15, seed }); if (p.night.over === 'breakfast') won = p; }
    zed.send({ t: 'progress', woken: 2 });
    zed.send({ t: 'finish', key: 'good', layout: plain, tape: packTape(won.tape) });
    const saved = await until(() => zed.last('saved'), 'saved');
    assert.equal(saved.over, 'breakfast');
    assert.equal(saved.room.nights, nights + 1);
    await until(() => granted('breakfast').includes('zed'), 'vote');
    zed.send({ t: 'finish', key: 'good', layout: plain, tape: packTape(won.tape) });
    await until(() => zed.got.filter((m) => m.t === 'saved').length === 2, 'same night again');
    assert.equal(zed.last('saved').room.nights, nights + 1, 'counted once');
    // The marble, then two ordinary crimes: a perfect alibi and an Idea.
    let idea;
    for (let seed = 1; !idea; seed++) { const p = playNight(plain, { react: 15, seed, schemer: true }); if (p.night.result().idea) idea = p; assert.ok(seed < 60); }
    zed.send({ t: 'finish', key: 'idea', layout: plain, tape: packTape(idea.tape) });
    await until(() => granted('perfect_alibi').includes('zed'), 'idea');
  });

  await t.test('cats go visiting, and come home with news', async () => {
    // Zed hasn't met Pip's cat yet, and never gets to host his own.
    const room = zed.last('room'), { guest } = room, back = () => page.auth && probe.note;
    assert.equal(guest.name, 'PIP', JSON.stringify(guest));
    assert.doesNotMatch(JSON.stringify(zed.got.filter((m) => m.t === 'room')), /"id"|onId|"pip"/, 'no player ids leave the server');
    const finish = async (c, key, layout, seed) => { const p = playNight(layout, { react: 15, seed }); c.send({ t: 'finish', key, layout, tape: packTape(p.tape) }); return [p.night, await until(() => c.got.find((m) => m.t === 'saved' && m.key === key), 'saved ' + key)]; };
    for (const [key, layout] of [['v1', withGuest(room.layout, { vid: 'zz', routine: guest.routine })], ['v2', withGuest(room.layout, { vid: guest.vid, routine: HOUSE[0].routine })], ['v3', withGuest(room.layout, guest) + '.x']]) {
      zed.send({ t: 'finish', key, layout, tape: 'A' });
      assert.equal((await until(() => zed.got.find((m) => m.t === 'rejected' && m.key === key), key)).reason, 'unknown visitor');
    }
    const [night, saved] = await finish(zed, 'visit', withGuest(room.layout, guest), 2);
    assert.ok(Number.isInteger(saved.visiting), 'zed’s cat is out too');
    assert.notEqual(saved.room.guest.vid, guest.vid, 'somebody new next time');
    assert.ok(!['PIP', 'ZED'].includes(saved.room.guest.name), 'nobody else has played, so the house cat comes');

    // Pip comes back to a note on the fridge.
    const pip = await connect('pip'), { note } = await until(() => pip.last('note'), 'note');
    assert.equal(note.beds, 1);
    assert.equal(note.blamed, night.looks.filter((l) => l.who === 'guest').length);
    assert.equal(note.film, true);
    assert.equal(pip.last('room').guest.name, 'ZED', 'and the last stranger who played is in the room');
    pip.send({ t: 'film' });
    const film = await until(() => pip.last('film'), 'film');
    assert.equal(film.host, 'ZED');
    assert.equal(splitGuest(film.layout)[1].vid, guest.vid);
    assert.ok(replay(film.layout, readTape(film.tape)).looks.some((l) => l.on === film.on), 'the moment is really in there');
    pip.send({ t: 'read' });
    await sleep(20);
    const eve = await connect('eve');
    await finish(eve, 'visit2', withGuest(eve.last('room').layout, eve.last('room').guest), 5);
    const again = await connect('pip');
    assert.ok(again.last('room').guest.name !== 'PIP');
    void back;
  });

  await t.test('the browser shows the note and plays the film', async () => {
    probe.link.takeBack();
    await page.until(() => probe.note, 6000, 'a note');
    await page.pump(3);
    assert.equal(probe.night.started, true);
    assert.equal(page.el('note').hidden, true, 'not in the middle of a night');
    page.el('btn-fridge').click();
    assert.match(page.el('visits-text').textContent, /^Your cat visited 1 bedroom\. /);
    const tick = probe.night.tick;
    page.el('visits-watch').click();
    await page.until(() => probe.film, 6000, 'the film');
    await page.pump(400);
    assert.equal(probe.film.part, 'rewind');
    await wait(() => !probe.film, 'the film ends');
    assert.equal(page.el('overlay').hidden, false, 'back at the fridge');
    assert.equal(probe.night.tick, tick, 'the night waited');
    page.el('sheet-close').click();
    await page.pump(5);
    assert.ok(probe.night.tick > tick);
    assert.equal(probe.error, undefined);
    probe.link.taken = true; probe.link.ws.close();
  });

  await t.test('renames, twin tabs and nonsense', async () => {
    const rename = (key, body) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.deepEqual([await rename('no', '{"player_id":"zed","name":"A"}'), await rename('secret', '{"player_id":5}'), await rename('secret', '{'), await rename('secret', '{"player_id":"zed","name":"Zog!"}')], [403, 400, 400, 200]);
    const one = await connect('twin'), two = await connect('twin');
    await until(() => one.closed === 4001, 'old tab closed');
    assert.ok(two.last('room').crimes.some((c) => c.cat === 'ZOG'));
    const bad = await connect('bad'); bad.raw.stream.emit('data', Buffer.from([1, 2, 3, 4]));
    assert.equal(bad.raw.readyState, 3);
  });

  await t.test('the room survives a restart, and guests can play without the desk', async () => {
    const before = (await connect('eve')).last('room');
    stop(); desk.up = false;
    assert.equal(JSON.parse(await readFile(file, 'utf8')).nights, before.nights);
    await start();
    const kept = JSON.parse(await readFile(file, 'utf8'));
    assert.ok(kept.visitors.some((v) => v.cat === 'ZOG') && kept.homes.some((h) => h.id === 'pip' && h.trip.beds), 'visitors and news are kept too');
    const guest = await connect('');
    assert.deepEqual(guest.last('room').crimes, before.crimes);
    const { tape } = playNight(before.layout, { react: 15, seed: 3 });
    guest.send({ t: 'finish', key: 'g', layout: before.layout, tape: packTape(tape) });
    assert.equal((await until(() => guest.last('saved'), 'guest saved')).room.nights, before.nights + 1);
  });
});
