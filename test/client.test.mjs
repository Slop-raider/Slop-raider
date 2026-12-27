import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/browser.mjs';

test('Mouse, arrows and thumb steer, and breaks, invites, sound and a lost line work',async t=>{
  const identity={player_id:'123',name:'Player',token:'old'};
  const page=await open({storage:{slopraider_auth_v1:JSON.stringify(identity)},hash:'#join=friend22'});
  t.after(page.close);
  const {ui,buttons,sent,synced,store,copied,net}=page;
  assert.deepEqual([...buttons.keys()].sort(),['invite','sound','start']);
  assert.ok(ui.invited);
  assert.equal(page.sockets.length,0,'no line before it is needed');
  await page.join();
  assert.equal(ui.mode,'play');
  assert.equal(page.sockets[0].url,'wss://slopraider.com/ws');
  assert.deepEqual(sent[0].auth,identity);
  assert.deepEqual(sent[1],{t:'play',join:'friend22'});
  assert.equal(JSON.parse(store.get('slopraider_auth_v1')).token,'new');
  assert.deepEqual(synced.find(s=>s.token),{player_id:'1',token:'new',name:'P'});
  assert.ok(synced.some(s=>s.count===0));
  assert.ok(ui.hint&&ui.round&&ui.g.blobs.length===8);
  // Nothing in the way, so that only the steering counts.
  const clear=()=>{for(const g of [ui.g,...[...page.hall.rooms].map(r=>r.g)]){
    g.things=[];for(const p of g.blobs){p.near=null;if(p.kind!=='player')Object.assign(p,{x:900+p.i*90,y:900,brain:()=>0});}
    g.plans={size:0,get:()=>[]};
  }};
  clear();
  const speed=()=>[ui.g.p.vx,ui.g.p.vy].map(v=>Math.sign(Math.round(v*50))||0);

  page.key('ArrowRight');await page.pass(20);
  assert.deepEqual(speed(),[1,0]);
  page.key('ArrowUp');page.key('ArrowRight','keyup');await page.pass(30);
  assert.deepEqual(speed(),[0,-1]);
  page.key('ArrowUp','keyup');await page.pass(40);
  assert.deepEqual(speed(),[0,0]);
  page.pointer('pointermove',100,390,'mouse');await page.pass(30);
  assert.equal(speed()[0],-1);
  page.pointer('pointermove',640,389,'mouse');await page.pass(40);
  assert.deepEqual(speed(),[0,0],'rest under the mouse');

  // A break doesn't stop the others.
  page.key('Escape');page.draw();
  const {time}=ui.g;
  assert.equal(ui.mode,'paused');
  assert.deepEqual([...buttons.keys()].sort(),['leave','pause','resume','sound']);
  await page.pass(20);
  assert.ok(ui.g.time>=time+20);
  page.click('sound');
  assert.equal(store.get('slopraider_muted'),'true');
  page.key('Enter');page.draw(5);
  assert.equal(ui.mode,'play');

  // One thumb, anywhere. A second one changes nothing.
  page.pointer('pointerdown',300,500);page.pointer('pointermove',300,560);await page.pass(30);
  assert.deepEqual(speed(),[0,1]);
  page.pointer('pointerdown',900,100,'touch',2);page.pointer('pointermove',800,100,'touch',2);await page.pass(5);
  assert.deepEqual(speed(),[0,1]);
  page.pointer('pointerup',300,560);await page.pass(40);
  assert.deepEqual(speed(),[0,0]);
  const inputs=sent.filter(Array.isArray);
  assert.ok(ui.round.seq-inputs.reduce((n,m)=>n+m.length-1,0)<3,'every step reaches the server');

  // The line drops: the same world goes on, alone, and a break is a real one.
  const {g}=ui,{x}=g.p;
  net.online=false;
  page.sockets[0].close();await page.settle();page.draw();
  assert.equal(ui.g,g);
  assert.ok(!ui.round&&ui.mode==='play');
  assert.match(ui.toast,/ALONE/);
  assert.ok(Math.abs(g.p.x-x)<g.p.r);
  page.key('ArrowRight');page.draw(30);
  assert.ok(g.p.x>x&&g.blobs.length===5&&g.blobs.slice(1).every(b=>b.kind==='computer'));
  page.win.dispatchEvent(new Event('blur'));page.draw();
  assert.equal(ui.mode,'paused');
  const still=g.time;
  page.draw(20);
  assert.equal(g.time,still);
  page.click('leave');page.draw(3);
  assert.equal(ui.mode,'title');

  // The invite button copies a link to my own next round, and stays reachable.
  net.online=true;
  page.click('invite');await page.settle();page.draw();
  assert.match(copied[0],/^https:\/\/slopraider\.com\/#join=[a-z0-9]{8}$/);
  assert.match(ui.toast,/LINK COPIED/);
  const code=copied[0].slice(-8);
  assert.equal(page.hall.hosts.get(code),page.sockets.at(-1).session);
  const friend={name:'FAY',got:[],send(m){this.got.push(m);}};
  page.hall.play(friend,0,code);await page.settle();page.draw();
  assert.equal(friend.got[0].t,'wait');
  assert.equal(ui.knock,'FAY');
  await page.join();
  assert.ok(friend.room&&friend.got.some(m=>m.t==='start'));
  await page.pass(8);page.draw();
  assert.ok(ui.g.blobs.some(b=>b.name==='FAY'&&b.kind==='player'));
  assert.deepEqual(ui.joined.map(j=>j.blob.name),['FAY'],'shows who joined');
  await page.pass(240);
  assert.ok(ui.joined.every(j=>j.until<ui.t),'but not for long');
  page.click('pause');page.draw();page.click('leave');page.draw();

  // No line at all: play alone within five seconds.
  net.online=false;
  page.sockets.at(-1).close();await page.settle();
  await page.join();
  assert.equal(ui.mode,'play');
  assert.ok(!ui.round&&ui.g.blobs.length===5);
  assert.match(ui.toast,/OFFLINE/);
});
test('Waiting for a friend shows how long, with a way out, and a silent server is not waited for',async t=>{
  const page=await open({hash:'#join=friend22'});
  t.after(page.close);
  const {ui,buttons,hall,net}=page,host={id:'h',name:'HAL',send(){}};
  hall.host(host,'friend22');
  page.click('start');await page.settle();page.draw(5);
  assert.equal(ui.queue.name,'HAL');
  assert.deepEqual([...buttons.keys()].sort(),['back','now']);
  page.skip(700);
  assert.equal(ui.mode,'wait');
  page.draw();page.click('back');page.draw();
  assert.equal(ui.mode,'title');
  page.click('start');await page.settle();page.draw(5);
  await page.join('now');
  assert.ok(ui.round);
  assert.equal(ui.g.blobs.filter(b=>b.kind==='player').length,1);
  page.click('pause');page.draw();page.click('leave');page.draw();
  net.silent=true;
  page.click('start');await page.settle();
  page.skip(299);
  assert.equal(ui.mode,'play');
  assert.ok(!ui.round);
});
test('A full server shows a round and a countdown, and then lets me in, never offline',async t=>{
  const page=await open({most:1,storage:{slopraider_size_v1:'5'}});
  t.after(page.close);
  const {ui,buttons,hall}=page,others=Array.from({length:8},(_,i)=>({id:'o'+i,name:'O'+i,send(){}}));
  for(const o of others)hall.play(o,performance.now());
  await page.pass(60);
  page.click('start');await page.settle();
  await page.pass(400);page.draw();
  assert.equal(ui.mode,'wait');
  assert.ok(ui.round.viewer&&ui.g.p.name.startsWith('O'));
  assert.ok(ui.queue.left>150);
  assert.match(page.status.textContent,/full.*seconds/);
  assert.deepEqual([...buttons.keys()],['back']);
  assert.ok(ui.g.time>300,'it moves');
  // Changed my mind, twice.
  page.click('back');page.draw(3);
  assert.equal(ui.mode,'title');
  assert.ok(!ui.round&&!hall.line.size&&buttons.has('start'));
  page.click('start');await page.settle();await page.pass(30);
  // Somebody leaves, and the blob is mine, however big it is.
  const {blob}=others[2];
  Object.assign(blob,{r:9.5,m:9.5**2,top:9.5});
  hall.leave(others[2]);
  await page.pass(40);page.draw();
  assert.equal(ui.mode,'play');
  assert.equal(page.view.banner.head,'YOU ARE IN!');
  assert.ok(ui.g.p.r>7&&ui.g.p.name==='GUEST'&&ui.round.share<30);
  assert.ok(!ui.toast.includes('OFFLINE'));
  // The end comes right away. What was handed out is not a record.
  const [room]=hall.rooms;
  room.g.time=10800-60;
  await page.pass(400,()=>ui.mode==='play');page.draw();
  assert.equal(ui.mode,'over');
  assert.ok(!ui.record&&ui.best===5);
});
