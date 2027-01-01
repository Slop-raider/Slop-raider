// The real server, a pretend ballot desk, and the real client in a pretend browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loopback } from '../tools/loopback.mjs';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';

import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { solarPoint } from '../public/town.mjs';
import { openPage } from '../tools/fakedom.mjs';


const root = fileURLToPath(new URL('..', import.meta.url)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(check, what = String(check), ms = 9000) { const end = Date.now() + ms; let v; while (!(v = await check())) { if (Date.now() > end) throw Error('waited in vain for ' + what); await sleep(15); } return v; }

test('server, ballot desk and browser together', async (t) => {
  const dir = await mkdtemp(join(root, '.test-town-')), calls = [], desk = { up: true, votes: true };
  const { base,start,stop } = loopback(async (url,opts)=>{
    const body=JSON.parse(opts.body),path=new URL(url).pathname.slice('/internal/'.length);
    calls.push({path,body,token:opts.headers['X-Internal-Token']});
    if(!desk.up)return new Response(null,{status:500});
    const id = body.player_id || 'new';
    const out = path === 'auth/ensure' ? { auth: { player_id: id, token: 'tok-' + id, name: body.name || 'Guest' }, progress: { votes: 0 } } : path.startsWith('game/grant-') ? { granted: desk.votes, progress: { votes: 1 } } : { progress: { going: body.current } };
    return Response.json(out);
  });
  const store = join(dir,'state','town.json');
  process.env.SLOP_TOWN_FILE=store;
  process.env.SLOP_INTERNAL_TOKEN_FILE=join(dir,'token');
  process.env.SLOP_PLATFORM_URL='http://ballot.local';
  await writeFile(join(dir,'token'),' secret \n');
  const socks=[];
  t.after(async()=>{for(const s of socks)s.close(); stop(); await rm(dir,{recursive:true,force:true});});
  await start();
  const granted = (reason) => calls.filter((c) => /grant/.test(c.path) && c.body.reason === reason).map((c) => c.body.player_id);

  await t.test('http', async () => {
    assert.deepEqual(await (await fetch(base + '/health')).json(), { status: 'ok', online_players: 0 });
    await until(() => calls.some((c) => c.path === 'game/goal' && /Vote.*Idea/.test(c.body.goal) && c.token === 'secret'), 'the goal');
    const html = await (await fetch(base + '/')).text();
    for (const f of await readdir(new URL('../public/', import.meta.url))) {
      const r = await fetch(base + '/' + f), body = await r.text();
      assert.equal(r.status, 200, f);
      assert.equal(body, await readFile(new URL('../public/' + f, import.meta.url), 'utf8'));
      assert.doesNotMatch(body, /from '(\.\.|node:)/, f + ' must run in a browser');
      assert.ok(html.includes('src="./app.mjs"'));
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
    await until(() => c.last(desk.up ? 'auth' : 'guest') && c.last('town'), (id || 'somebody') + ' to be known');
    return c;
  }

  const page = openPage({ url: base + '/game/', storage: { slopraider_auth_v1: JSON.stringify({ player_id: 'pip', token: 'x', name: 'Pip' }) } });
  const { probe } = await import('../public/app.mjs');
  const tap = (x,y) => page.tap(x * page.window.innerWidth/probe.view.w,y * page.window.innerHeight/probe.view.h);
  const rotate = (kind,minutes) => {
    const {x,y,w,h} = probe.view, a=minutes*Math.PI/30;
    page.finger(kind,(x+55*Math.sin(a))*page.window.innerWidth/w,(y-55*Math.cos(a))*page.window.innerHeight/h);
  };
  await t.test('a full day through the iframe with pointer, bell, two pranks and ballot', async () => {
    await page.until(() => page.auth?.player_id === 'pip');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token,'tok-pip');
    const { x, y, w, h } = probe.view;
    assert.equal((await (await fetch(base+'/health')).json()).online_players,1);
    assert.equal(probe.state.m,539);
    rotate('down',-1);
    for(let i=0;i<61;i++) rotate('move',i);
    rotate('up',60);
    assert.equal(probe.state.m,600);
    tap(x,y+90);
    assert.equal(probe.state.stage,1);
    await page.pump(50,0,100);
    assert.ok(probe.state.won && probe.state.splash);
    rotate('down',0);
    await page.pump(43,0,100);
    rotate('up',0);
    assert.ok(probe.state.bald);
    assert.ok(page.audio.starts>20);
    tap(x+100,h-46);
    assert.equal(probe.state.done,'midnight');
    await page.until(() => page.el('detail').textContent.includes('proposal'));
    assert.deepEqual(granted('town_wish'),['pip']);
    assert.deepEqual(granted('town_pranks'),['pip']);
    assert.equal(page.progress.votes,1);
    assert.ok(calls.some(c=>c.path==='game/goal-progress'&&c.body.current===3&&c.body.target===3));
    page.el('other').click();
    assert.match(page.el('story').textContent,/PIP.*\n.*tuba.*wig shop/);
    page.el('main').click();
    page.el('main').click();
    await page.pump(3);
    assert.equal(probe.state.day,2);
    assert.equal(probe.state.legacy.wigs,true);
    page.window.innerWidth=390;page.window.innerHeight=820;page.listeners.resize[0]();
    tap(probe.view.w-46,20);
    assert.match(page.el('heading').textContent,/chronicle/);
    page.el('main').click();
    const sun = solarPoint(probe.view,539);
    const moveSun = (kind,mins) => page.finger(kind,
      390*(sun.x/probe.view.w+.72*mins/840),820*sun.y/probe.view.h);
    moveSun('down',0);
    moveSun('move',195);
    moveSun('up',195);
    assert.equal(probe.state.m,734);
    tap(probe.view.x,probe.view.y+91);
    assert.equal(probe.state.stage,1);
    rotate('down',14);rotate('move',-3);rotate('up',-3);
    assert.equal(probe.state.won,true);
    page.listeners.keydown[0]({key:'ArrowRight',preventDefault(){}});
    await page.pump(10);
    page.listeners.keyup[0]({key:'ArrowRight'});
    assert.ok(probe.state.m>539);
    probe.link.taken=true;
    probe.link.ws.close();
  });
  const zed = await connect('zed');
  await t.test('another player receives the changed town and can solve the next wish', async () => {
    assert.ok(zed.last('town').legacy.couple);
    assert.equal(zed.last('town').day,2);
    zed.send({t:'play',day:2,offset:0,key:'clock-222',ops:[1560,'bell',[-152],'skip']});
    await until(()=>zed.last('saved'));
    await until(()=>granted('town_wish').includes('zed'));
    assert.equal(zed.last('town').day,3);
  });
  await t.test('rename needs the token; the newest tab wins; rubbish is refused', async () => {
    const rename = (key, body) => fetch(base + '/internal/rename', { method: 'POST', headers: { 'X-Internal-Token': key }, body }).then((r) => r.status);
    assert.equal(await rename('wrong', '{"player_id":"pip","name":"Pop"}'), 403);
    assert.equal(await rename('secret', '{"player_id":5}'), 400);
    assert.equal(await rename('secret', '{"player_id":"zed","name":"Zog!"}'), 200);
    const one = await connect('twin'), two = await connect('twin');
    await until(() => one.closed === 4001, 'the old tab to close');
    assert.equal(two.closed, 0);
    assert.ok(two.last('town').pages.some((d) => d.name === 'ZOG'));
    const bad = new WebSocket(base.replace('http','ws')+'/ws');
    await until(()=>bad.readyState===1);
    bad.stream.emit('data',Buffer.from([1,2,3,4]));
    assert.equal(bad.readyState,3);
  });


  await t.test('chronicle survives restart and guest play while ballot is unavailable', async () => {
    await stop(); desk.up = false; await start();
    const guest = await connect('');
    assert.equal(guest.last('town').day,3);
    assert.equal(guest.last('town').pages[0].name,'ZOG');
    guest.send({t:'play',day:3,offset:0,key:'clock-333',ops:[3600,3600,8]});
    await until(()=>guest.last('saved'));
    await stop();
    assert.equal(JSON.parse(await readFile(store,'utf8')).pages.length,3);

    desk.up = true; await start();
    assert.equal((await fetch(base + '/health')).status, 200);
  });
});
