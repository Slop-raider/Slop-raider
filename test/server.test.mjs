// End-to-end test: real server, mock Ballot desk, and real game client in fakedom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loopback } from '../tools/loopback.mjs';
import { openPage } from '../tools/fakedom.mjs';
import { allMoves } from '../public/checkers.mjs';
import { squareCenter } from '../public/art.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 8000) {
  const end = Date.now() + ms;
  let v;
  while (!(v = await check())) {
    if (Date.now() > end) throw Error('waited in vain for ' + what);
    await sleep(10);
  }
  return v;
}

test('server, Ballot desk, and full 5-match childhood playthrough', async (t) => {
  const dir = await mkdtemp(join(root, '.test-kitchen-'));
  const calls = [];
  const desk = { up: true };
  const { base, start, stop } = loopback(async (url, opts) => {
    const body = JSON.parse(opts.body);
    const path = new URL(url).pathname.slice('/internal/'.length);
    calls.push({ path, body, token: opts.headers['X-Internal-Token'] });
    if (!desk.up) return new Response(null, { status: 500 });
    const id = body.player_id || 'new';
    if (path === 'auth/ensure') {
      return Response.json({ auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } });
    }
    if (path.startsWith('game/grant-')) {
      return Response.json({ granted: true, progress: { votes: 1 } });
    }
    return Response.json({ progress: { current: body.current } });
  });

  const file = join(dir, 'state', 'kitchen.json');
  Object.assign(process.env, {
    SLOP_KITCHEN_FILE: file,
    SLOP_INTERNAL_TOKEN_FILE: join(dir, 'token'),
    SLOP_PLATFORM_URL: 'http://ballot.local',
    SLOP_QUICKEST_MATCH_MS: '10',
  });
  await writeFile(join(dir, 'token'), ' secret \n');

  const socks = [];
  t.after(async () => {
    for (const s of socks) s.close();
    stop();
    await rm(dir, { recursive: true, force: true });
  });
  await start();

  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);

  async function connect(id) {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const c = {
      got: [],
      closed: 0,
      last: (k) => c.got.findLast((m) => m.t === k),
      send: (m) => ws.send(JSON.stringify(m)),
      close: () => ws.close(),
      raw: ws,
    };
    socks.push(c);
    ws.onmessage = (e) => c.got.push(JSON.parse(e.data));
    ws.onclose = (e) => { c.closed = e.code; };
    await until(() => ws.readyState === 1, 'socket open');
    c.send({ t: 'hello', auth: id ? { player_id: id, token: 'x', name: id } : {} });
    await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('table'), 'hello ' + id);
    await sleep(5);
    return c;
  }

  await t.test('health, goal, and relative asset paths', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'goal registered');
    const html = await (await fetch(base + '/')).text();
    assert.ok(html.includes('src="./app.mjs"') && !/(src|href)="\//.test(html));
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f);
      const body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f);
    }
    for (const p of ['/server.mjs', '/%2e%2e/server.mjs', '/ws', '/nope']) {
      assert.equal((await fetch(base + p)).status, 404, p);
    }
  });

  const page = openPage({
    url: base + '/game/',
    storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'nana', token: 'x', name: 'Nana' }) },
  });
  const { probe } = await import('../public/app.mjs');
  const { S } = probe;
  t.after(() => { probe.link.taken = true; probe.link.ws?.close(); });

  const pumpUntil = async (check, what, maxFrames = 600) => {
    for (let i = 0; i < maxFrames && !check(); i++) {
      await page.pump(1);
    }
    assert.equal(probe.error, undefined, 'no render/step error');
    assert.ok(check(), what);
  };

  async function dragMove(move) {
    const p0 = squareCenter(probe.L, move.from[0], move.from[1]);
    const p1 = squareCenter(probe.L, move.to[0], move.to[1]);
    page.finger('down', p0.x, p0.y);
    for (let i = 1; i <= 6; i++) {
      page.finger('move', p0.x + (p1.x - p0.x) * i / 6, p0.y + (p1.y - p0.y) * i / 6);
      await page.pump(1);
    }
    page.finger('up', p1.x, p1.y);
    await page.pump(2);
  }

  await t.test('play all five matches as Grandma, use tricks, call her out at 22, earn Vote & Idea', async () => {
    await page.until(() => page.auth?.player_id === 'nana');
    await page.pump(4);
    assert.equal(page.el('title').hidden, false);

    page.el('play-grandma').click();
    await pumpUntil(() => S.mode === 'match' && S.chapterIndex === 0 && S.runKey, 'match 1 started');
    assert.equal(S.gp, 'Grandma');

    // Use the Squirrel trick in Match 1!
    probe.useTrick('squirrel');
    assert.equal(S.usedTricks.squirrel, true);
    assert.ok(S.squirrelTimer > 4, 'squirrel distracts her on first use');

    // Play through Matches 1, 2, 3 (ages 6, 9, 13) by making safe non-jump moves & using tricks!
    for (let ch = 0; ch < 5; ch++) {
      assert.equal(S.chapterIndex, ch, 'on chapter ' + ch);
      if (ch === 1) {
        // Test that she remembers the squirrel in Match 2!
        probe.useTrick('squirrel');
        assert.equal(S.squirrelBackfired, true, 'she remembers the squirrel at age 9');
      }
      if (ch === 2) {
        // Use Biscuits in Match 3!
        probe.useTrick('biscuits');
        assert.equal(S.usedTricks.biscuits, true);
      }

      let safety = 0;
      while (S.mode === 'match' && safety++ < 500) {
        await page.pump(8);
        if (!page.el('prompt').hidden) {
          // Handle Tea cheat ("Take a very long time with the milk"), Invented rule, Caught, or Ending22 prompt
          page.el('prompt-a').click();
          await page.pump(6);
          continue;
        }
        if (S.phase !== 'play') continue;

        if (ch === 4 && S.hum22Seen) {
          // Call her out on the final match!
          probe.callHerOut22();
          await page.pump(6);
          assert.equal(S.phase, 'ending22');
          page.el('prompt-a').click();
          await page.pump(6);
          break;
        }

        if (S.chainPiece) {
          probe.skipChainJump();
          await page.pump(6);
          continue;
        }

        const moves = allMoves(S.board, 'p');
        if (!moves.all.length) break;

        let pick;
        if (ch < 3) {
          // Wait until she's not staring at our jump (or use hum/sigh) so we lose gracefully
          if (moves.jumps.length > 0 && moves.steps.length > 0) {
            if (!S.usedTricks.hum) probe.useTrick('hum');
            else S.gaze = { mode: 'board', r: 0, c: 5, isJump: false };
            pick = moves.steps[0];
          } else {
            // Prefer steps that advance toward her pieces so she jumps us quickly
            pick = moves.steps[0] || moves.jumps[0];
          }
        } else {
          // Age 17 & 22: play for real!
          pick = moves.jumps[0] || moves.steps[0];
        }
        await dragMove(pick);
        await sleep(15);
      }

      if (ch < 4) {
        await pumpUntil(() => S.mode === 'mark', 'door frame mark after chapter ' + ch);
        assert.ok(S.marks[ch], 'mark recorded for chapter ' + ch);
        await sleep(15);
        page.el('door-next').click();
        await page.pump(4);
      } else {
        await pumpUntil(() => S.mode === 'final', 'final door frame modal');
      }
    }

    assert.equal(S.marks.filter(Boolean).length, 5, 'all 5 pencil marks recorded');
    assert.equal(S.marks[4].outcome, 'call_out');
    assert.ok(page.audio.starts > 10, 'Web Audio played sounds');

    // Verify Ballot Vote & Proposal grants!
    await until(() => granted('three_pencil_marks').includes('nana'), 'vote granted at 3 marks');
    await until(() => granted('childhood_complete').includes('nana'), 'proposal granted at 5 marks');
    assert.ok(calls.some((c) => c.path === 'game/goal-progress' && c.body.current === 3));

    // Verify saved in gallery localStorage
    const saved = JSON.parse(page.store.get('dontyoudare_frames_nana'));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].marks.length, 5);

    // Sound toggle & Play Again
    page.el('sound').click();
    assert.equal(page.el('sound').textContent, 'Sound off');
    page.el('sound').click();
    page.el('door-again').click();
    assert.equal(page.el('title').hidden, false);
    assert.equal(page.el('open-gallery').hidden, false);

    probe.link.taken = true;
    probe.link.ws.close();
  });

  await t.test('renames, twin tabs, malformed payloads, and restart persistence', async () => {
    const rename = (key, b) => fetch(base + '/internal/rename', {
      method: 'POST',
      headers: { 'X-Internal-Token': key },
      body: b,
    }).then((r) => r.status);
    assert.deepEqual([
      await rename('wrong', '{"player_id":"nana","name":"A"}'),
      await rename('secret', '{"player_id":5}'),
      await rename('secret', '{'),
      await rename('secret', '{"player_id":"nana","name":"Granny"}'),
    ], [403, 400, 400, 200]);

    const one = await connect('twin');
    await connect('twin');
    await until(() => one.closed === 4001, 'old tab closed');

    const bad = await connect('bad');
    for (const m of [{ t: 'mark' }, { t: 'mark', key: 'nope', chapter: 0, outcome: 'graceful' }, { t: 'mark', key: 5, chapter: 9 }]) {
      bad.send(m);
    }
    await until(() => bad.last('rejected'), 'bad mark rejected safely');
    bad.raw.stream.emit('data', Buffer.from([1, 2, 3, 4]));
    assert.equal(bad.raw.readyState, 3);

    // Restart persistence & guest mode without Ballot desk
    stop();
    desk.up = false;
    const disk = JSON.parse(await readFile(file, 'utf8'));
    assert.ok(disk.completed >= 1);
    assert.ok(disk.callOut >= 1);

    await start();
    const guest = await connect('');
    assert.equal(guest.last('table').stats.completed, disk.completed);
    guest.send({ t: 'start' });
    const run = await until(() => guest.last('run'), 'guest run started');
    assert.ok(run.key);
  });
});
