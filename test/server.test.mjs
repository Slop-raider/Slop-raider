// The real server, a pretend Ballot desk, and the real page in a pretend browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loopback } from '../tools/loopback.mjs';
import { openPage } from '../tools/fakedom.mjs';
import { deal } from '../public/shift.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) { const end = Date.now() + ms; let v; while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(10); } return v; }

test('server, Ballot desk and page together', async (t) => {
  const dir = await mkdtemp(join(root, '.test-border-')), calls = [], desk = { up: true };
  const { base, start, stop } = loopback(async (url, opts) => {
    const body = JSON.parse(opts.body), path = new URL(url).pathname.slice('/internal/'.length); calls.push({ path, body, token: opts.headers['X-Internal-Token'] });
    if (!desk.up) return new Response(null, { status: 500 });
    const id = body.player_id || 'new';
    return Response.json(path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } } : path.startsWith('game/grant-') ? { granted: true, progress: { votes: 1 } } : { progress: { going: body.current } });
  });
  const file = join(dir, 'state', 'border.json');
  Object.assign(process.env, { SLOP_BORDER_FILE: file, SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'), SLOP_PLATFORM_URL: 'http://ballot.local', SLOP_QUICKEST_SHIFT_MS: '200' });
  await writeFile(join(dir, 'token'), ' secret \n');
  const socks = []; t.after(async () => { for (const s of socks) s.close(); stop(); await rm(dir, { recursive: true, force: true }); });
  await start();
  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);
  async function connect(id) {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws'), c = { got: [], closed: 0, last: (k) => c.got.findLast((m) => m.t === k), send: (m) => ws.send(JSON.stringify(m)), close: () => ws.close(), raw: ws };
    socks.push(c); ws.onmessage = (e) => c.got.push(JSON.parse(e.data)); ws.onclose = (e) => { c.closed = e.code; }; await until(() => ws.readyState === 1, 'socket');
    c.send({ t: 'hello', auth: id ? { player_id: id, token: 'x', name: id } : {} }); await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('desk'), 'hello ' + id); await sleep(5); return c;
  }

  await t.test('health, goal and relative assets', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'goal');
    const html = await (await fetch(base + '/')).text(); assert.ok(html.includes('src="./app.mjs"') && !/(src|href)="\//.test(html));
    for (const f of await readdir(new URL('../public/', import.meta.url))) { const r = await fetch(base + '/' + f), body = await r.text(); assert.equal(r.status, 200, f); assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8')); assert.doesNotMatch(body, /from '(\.\.|node:)/, f); }
    for (const p of ['/server.mjs', '/%2e%2e/server.mjs', '/ws', '/nope']) assert.equal((await fetch(base + p)).status, 404, p);
  });

  const page = openPage({ url: base + '/game/', storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs'), { S } = probe, px = (x, y) => [x * probe.L.scale + probe.L.ox, y * probe.L.scale + probe.L.oy];
  const wait = async (check, what, most = 2400) => { for (let i = 0; i < most && !check(); i++) await page.pump(1); assert.equal(probe.error, undefined); assert.ok(check(), what); };
  const tap = async (x, y) => { page.tap(...px(x, y)); await page.pump(2); };
  async function carry(b, to, hold = 4) { S.bench.world.bodies.sort((m) => (m === b ? 1 : -1)); const from = [b.x, b.y]; page.finger('down', ...px(...from)); assert.equal(S.bench.held, b, 'picked up the ' + b.thing.name); for (let i = 1; i <= 16; i++) { page.finger('move', ...px(from[0] + (to[0] - from[0]) * i / 16, from[1] + (to[1] - from[1]) * i / 16)); await page.pump(1); } await page.pump(hold); page.finger('up', ...px(...to)); await page.pump(28); }
  const body = (test) => S.bench.world.bodies.find((b) => test(b.thing));

  await t.test('a whole shift by hand: five grateful postcards, a Vote and an Idea', async () => {
    await page.until(() => page.auth?.player_id === 'pip'); await page.pump(5); assert.equal(page.el('title').hidden, false);
    page.el('go').click(); await wait(() => S.mode === 'arrive', 'somebody comes'); assert.equal(S.trip.id, 'finch'); assert.ok(S.key);
    for (let i = 0; i < 5; i++) {
      await wait(() => S.i === i && S.mode === 'arrive' && S.clock > 1, 'traveller ' + i);
      const { L } = probe, trip = S.trip, tray = [(L.tl + L.tr) / 2, L.rim - 20];
      if (i) await tap(L.cx, L.rim + 90); else { page.finger('down', ...px(L.cl + 20, L.rim + 38)); for (let n = 1; n < 24; n++) { page.finger('move', ...px(L.cl + 20 + n * 20, L.rim + 38)); await page.pump(1); } page.finger('up', ...px(L.cr, L.rim + 38)); }
      await wait(() => S.mode === 'work' && S.open === 1, 'the case opens');
      if (trip.person.last) {
        await carry(body((o) => o.heart), L.ear, 40); assert.match(S.story.text, /ring me back/); assert.equal(S.ears, 2); await page.pump(30);
        await tap(...L.stamp); await page.pump(5); assert.equal(S.stamp, 0, 'the gate says no'); assert.match(S.says[0].text, /I can leave it/); await wait(() => /lean on the needle/.test(S.tip), 'a hint');
        await tap(...L.dial); assert.equal(S.lean, 1);
      } else {
        if (i === 0) {
          await tap(...L.stamp); await page.pump(20); assert.equal(S.stamp, 0, 'too heavy'); assert.match(S.tip, /too much/);
          for (const k of ['clock', 'boots', 'trophy']) { await carry(body((o) => o.kind === k), L.ear, 30); assert.ok(S.heard.size); } assert.equal(S.ears, 0); await carry(body((o) => o.kind === 'cardigan'), L.ear, 30); assert.equal(S.heard.size, 3, 'three stories, no more');
          S.heat = 0.9999; await page.pump(8); await tap(...L.kettle); assert.equal(S.ears, 1, 'unless there is tea'); assert.equal(S.heat < 0.1, true);
        }
        for (let n = 0; n < 60 && S.bench.things.some((o) => o.ban && o.within !== 'belly' && S.bench.kept().has(o.id) || (!o.heart && o.wave >= S.bench.depth && S.bench.kept().has(o.id) && S.bench.weight > 7) || o.wave > S.bench.depth); n++) {
          const b = body((o) => !o.heart && S.bench.side([...S.bench.bodies.values()].find((q) => q.thing === o)) === 'case' && !S.bench.things.some((q) => q.within === o.id && q.heart)); if (b && !b.home) { const was = S.says.length; await carry(b, tray); void was; } else await page.pump(20);
        }
      }
      const calls0 = S.bench.weight; assert.ok(calls0 <= 7 || trip.person.last, trip.id + ' ' + calls0);
      await tap(...L.stamp); assert.ok(S.stamp > 0, 'thunk'); await wait(() => S.mode === 'gate', 'the gate'); assert.ok(S.gone.some((o) => trip.person.things.some((k) => k[5]?.heart && k[0] === o.kind)) || trip.id === 'finch'); await page.pump(60); await tap(300, 300);
    }
    await wait(() => S.mode === 'dawn', 'dawn'); assert.deepEqual(S.verdicts.map((v) => v.how), ['good', 'good', 'good', 'good', 'good']);
    await page.until(() => S.filed, 6000, 'the office agrees'); assert.equal(page.store.get('sevenkilos_pending'), 'null'); assert.ok(page.audio.starts > 50);
    await until(() => granted('grateful_postcards').includes('pip') && granted('perfect_dawn').includes('pip'), 'rewards'); assert.ok(calls.some((c) => c.path === 'game/goal-progress' && c.body.current === 3));
  });
  await t.test('postcards, the shelf, and a sentence', async () => {
    for (let i = 0; i < 5; i++) { await page.pump(30); assert.ok(page.el('status').textContent.includes(S.verdicts[i].text)); page.el('next').click(); } assert.equal(S.mode, 'wall'); await page.pump(60);
    page.el('photos').children[0].click(); await page.pump(30);
    assert.equal(S.preview.id, 'finch');
    assert.ok(page.el('status').textContent.includes(S.verdicts[0].ps));
    page.el('pin').click();
    const [post] = JSON.parse(page.store.get('sevenkilos_pins_officer_pip'));
    assert.equal(post.ps, S.verdicts[0].ps);
    assert.equal(post.how, 'good');
    assert.ok(!page.store.has('sevenkilos_pins_guest'));
    page.el('next').click(); await page.pump(5);
    assert.equal(page.el('pack').hidden, false); assert.equal(page.el('shelf').children.length, 12); page.el('shelf').children[0].click(); page.el('tuck').click(); assert.match(page.el('why').textContent, /sentence/);
    page.el('line').value = 'look at www.spam.com'; page.el('tuck').click(); await page.until(() => /addresses/.test(page.el('why').textContent), 3000, 'a polite no');
    page.el('line').value = 'It opened the shed, and the shed was ours.'; page.el('tuck').click(); await page.until(() => S.mode === 'over', 3000, 'packed'); assert.match(page.el('reward').textContent, /Vote.*Idea/); assert.match(page.el('end-title').textContent, /^Five/);
    page.el('sound').click(); assert.equal(page.el('sound').textContent, 'Sound off'); page.el('sound').click();
  });
  await t.test('somebody else finds it, and a note comes back', async () => {
    const zed = await connect('zed'); zed.send({ t: 'start' }); const { key, night } = await until(() => zed.last('night'), 'a night');
    const g = night.guests.find((o) => o.line.includes('the shed was ours')); assert.ok(g); assert.doesNotMatch(JSON.stringify(zed.got.filter((m) => m.t !== 'auth')), /pip/i, 'no names or ids');
    const bags = deal(night).map((trip) => trip.things.filter((o) => o.heart || (o.stranger && o.kind === 'key')).map((o) => o.id));
    zed.send({ t: 'finish', key, bags: [[], [], []] }); await until(() => zed.last('rejected'), 'refused'); zed.send({ t: 'finish', key: 'made-up', bags }); await until(() => zed.last('rejected').why === 'unknown shift', 'refused');
    await sleep(220); zed.send({ t: 'finish', key, bags }); await until(() => zed.last('dawn'), 'dawn'); zed.send({ t: 'finish', key, bags }); await until(() => zed.got.filter((m) => m.t === 'dawn').length === 2, 'same again'); assert.equal(granted('grateful_postcards').filter((id) => id === 'zed').length, 1, 'paid once');
    probe.link.ws.close(); await page.until(() => S.note?.seen === 1, 6000, 'the note'); S.mode = 'title'; probe.link.ws.close(); await page.until(() => page.el('note').hidden === false, 8000, 'the note is on the desk'); assert.match(page.el('note-text').textContent, /1 officer found your front door key\. They let it pass/); assert.equal(probe.error, undefined);
    probe.link.taken = true; probe.link.ws.close();
  });
  await t.test('renames, twin tabs and nonsense', async () => {
    const rename = (key, b) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body: b }).then((r) => r.status);
    assert.deepEqual([await rename('no', '{"player_id":"zed","name":"A"}'), await rename('secret', '{"player_id":5}'), await rename('secret', '{'), await rename('secret', '{"player_id":"zed","name":"Zog!"}')], [403, 400, 400, 200]);
    const one = await connect('twin'); await connect('twin'); await until(() => one.closed === 4001, 'old tab closed');
    const bad = await connect('bad'); for (const m of [{ t: 'finish' }, { t: 'pack', key: 4, line: {} }, { t: 'report', tag: [] }, { t: 'start', met: 'x' }]) bad.send(m); await until(() => bad.last('night'), 'still standing'); bad.raw.stream.emit('data', Buffer.from([1, 2, 3, 4])); assert.equal(bad.raw.readyState, 3);
  });
  await t.test('the mountain survives a restart, and guests can work without the desk', async () => {
    const before = (await connect('eve')).last('desk').heap; assert.ok(before.total > 10); stop(); desk.up = false; const kept = JSON.parse(await readFile(file, 'utf8')); assert.equal(kept.heap.total, before.total); assert.equal(kept.luggage.length, 1);
    await start(); const guest = await connect(''); assert.deepEqual(guest.last('desk').heap, before); guest.send({ t: 'start', met: [] }); const { key, night } = await until(() => guest.last('night'), 'night'); await sleep(220);
    guest.send({ t: 'finish', key, bags: deal(night).map((trip) => trip.things.filter((o) => o.heart).map((o) => o.id)) }); assert.equal((await until(() => guest.last('dawn'), 'dawn')).hows.filter((h) => h === 'good').length, 5); guest.send({ t: 'pack', key, kind: 'mug', line: 'Nobody else was allowed to touch it.' }); assert.equal((await until(() => guest.last('packed'), 'packed')).ok, true);
  });
});
