import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/browser.mjs';
import {add,aimOf,kingFloor,KING,SPEED} from '../public/world.mjs';

// How far somebody has turned to the right, the short way around.
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

test('On a phone the King prompt follows growth off target, and auto-fire follows the prompt',async t=>{
  const page=await open({online:false,touch:true,width:320,height:568});
  t.after(page.close);
  await page.join();
  const {ui,view,status}=page,{g}=ui,{p}=g;
  for(let i=0;i<300&&!g.time;i++)page.skip(1);
  g.things=[];g.plans={size:0,get:()=>[]};g.kingCame=true;
  for(const b of g.blobs)Object.assign(b,{brain:null,near:null,x:3000+b.i*500,y:0});
  Object.assign(p,{x:0,r:26,m:26**2,tier:6,top:26});
  Object.assign(ui,{yaw:0,pitch:0});
  g.king=add(g,{kind:KING,r:kingFloor(g)+.01,x:160,mode:'stun',wait:500});
  page.draw();
  assert.ok(ui.fire);
  assert.match(status.textContent,/Shoot to shrink!/);
  page.draw(20);
  assert.equal(ui.sight.hit,g.king);
  assert.ok(!ui.fire);
  assert.match(status.textContent,/Too small\. Eat more to grow\./);
  const [x,y]=view.spots().fire;
  page.pointer('pointerdown',x,y);page.draw();
  assert.ok(ui.fire,'manual fire is still available');
  page.pointer('pointerup',x,y);page.draw(20);
  ui.yaw=Math.PI;
  Object.assign(p,{r:32,m:32**2});
  page.draw();
  assert.ok(!ui.sight&&!ui.fire);
  assert.match(status.textContent,/Shoot once to bite!/);
  ui.yaw=0;
  page.draw();
  assert.ok(ui.fire);
  page.draw(25);
  assert.ok(p.bit&&!ui.fire);
  assert.match(status.textContent,/King bitten!/);
});

test('Mouse, keys and thumbs walk, aim and shoot, and breaks, invites, sound and a lost line work',async t=>{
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
  // Speed as seen by whoever walks: ahead and to the right.
  const speed=()=>{
    const {vx,vy,r}=ui.g.p,c=Math.cos(ui.yaw),s=Math.sin(ui.yaw);
    return [vx*c+vy*s,vy*c-vx*s].map(v=>Math.round(v/r/SPEED*2)/2+0);
  };

  page.key('KeyW');await page.pass(30);
  assert.deepEqual(speed(),[1,0]);
  page.key('KeyD');page.key('KeyW','keyup');await page.pass(40);
  assert.deepEqual(speed(),[0,1]);
  // The mouse turns the eyes, and the feet follow them.
  const {yaw}=ui;
  page.mouse(300,-100);await page.pass(1);
  assert.ok(turned(ui.yaw,yaw)>.5&&ui.pitch>.2);
  await page.pass(40);
  assert.deepEqual(speed(),[0,1]);
  page.key('KeyD','keyup');await page.pass(50);
  assert.deepEqual(speed(),[0,0]);
  page.mouse(0,9000);page.mouse(0,9000);page.mouse(0,9000);page.mouse(0,9000);page.mouse(0,9000);
  assert.ok(ui.pitch>-1.5,'nobody looks through their own feet');
  for(let i=0;i<3;i++)page.mouse(0,-250);
  // The button shoots for as long as it is down, here and on the server.
  const [room]=page.hall.rooms;
  page.pointer('pointerdown',640,360,'mouse');await page.pass(30);
  assert.ok(ui.fire&&ui.g.shots.some(s=>s.by===ui.g.p));
  assert.ok(room.g.shots.some(s=>s.by===room.players[0].blob),'the server fires, too');
  assert.equal(ui.g.blobs[ui.g.p.i].aim,aimOf(ui.yaw));
  page.pointer('pointerup',640,360,'mouse');await page.pass(30);
  assert.ok(!ui.g.shots.some(s=>s.by===ui.g.p));
  page.key('Space');await page.pass(12);
  assert.ok(ui.g.p.z>.3*ui.g.p.r);
  page.key('Space','keyup');await page.pass(50);
  assert.equal(ui.g.p.z,0);
  // Arrows alone are enough: they turn, and the gun finds its own height.
  const before=ui.yaw;
  page.key('ArrowRight');await page.pass(20);page.key('ArrowRight','keyup');
  assert.ok(turned(ui.yaw,before)>.4&&ui.steer==='keys');
  page.key('ArrowUp');page.key('KeyF');await page.pass(30);
  assert.deepEqual(speed(),[1,0]);
  assert.ok(ui.fire&&Math.abs(ui.pitch)<.3);
  page.key('ArrowUp','keyup');page.key('KeyF','keyup');await page.pass(50);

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

  // The left thumb walks and the right one looks, at the same time.
  page.pointer('pointerdown',300,500,'touch',1);page.pointer('pointermove',300,440,'touch',1);
  assert.ok(ui.touch);
  page.pointer('pointerdown',900,300,'touch',2);
  const from=ui.yaw;
  page.pointer('pointermove',960,300,'touch',2);
  assert.ok(turned(ui.yaw,from)>.1);
  await page.pass(40);
  assert.deepEqual(speed(),[1,0]);
  page.pointer('pointerup',960,300,'touch',2);page.pointer('pointerup',300,440,'touch',1);await page.pass(50);
  assert.deepEqual(speed(),[0,0]);
  // The two buttons under the right thumb.
  page.draw();
  const at=([x,y])=>[x*innerWidth/page.canvas.width,y*innerHeight/page.canvas.height],{fire,jump}=page.view.spots();
  page.pointer('pointerdown',...at(fire),'touch',3);await page.pass(4);
  assert.ok(ui.fire);
  page.pointer('pointerup',...at(fire),'touch',3);await page.pass(2);
  assert.ok(!ui.fire);
  page.pointer('pointerdown',...at(jump),'touch',4);await page.pass(10);
  assert.ok(ui.g.p.z>0);
  page.pointer('pointerup',...at(jump),'touch',4);await page.pass(50);
  // Something to eat in front of a thumb player is shot without a button.
  ui.g.things.push({...ui.g.p,key:-5e6,id:5e6,kind:0,r:.5*ui.g.p.r,x:ui.g.p.x+Math.cos(ui.yaw)*5*ui.g.p.r,y:ui.g.p.y+Math.sin(ui.yaw)*5*ui.g.p.r,
    mode:'idle',ends:0,lands:0,hidden:0,dent:0,dead:false,still:false,stirred:true,vx:0,vy:0,prey:null,born:0});
  const [dish]=ui.g.things.slice(-1);
  await page.pass(3);
  assert.ok(ui.fire);
  await page.pass(8);
  assert.ok(dish.hidden>ui.g.time&&!ui.fire);
  ui.g.things=[];await page.pass(4);
  const inputs=sent.filter(Array.isArray);
  assert.ok(ui.round.seq-inputs.reduce((n,m)=>n+m.length-1,0)<3,'every step reaches the server');

  // The line drops: the same world goes on, alone, and a break is a real one.
  const {g}=ui,{x,y}=g.p;
  net.online=false;
  page.sockets[0].close();await page.settle();page.draw();
  assert.equal(ui.g,g);
  assert.ok(!ui.round&&ui.mode==='play');
  assert.match(ui.toast,/ALONE/);
  assert.ok(Math.abs(g.p.x-x)<g.p.r);
  page.key('KeyW');page.draw(30);
  assert.ok(Math.hypot(g.p.x-x,g.p.y-y)>g.p.r&&g.blobs.length===5&&g.blobs.slice(1).every(b=>b.kind==='computer'));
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
  Object.assign(blob,{r:9.5,m:9.5**2,top:9.5,tier:5});
  hall.leave(others[2]);
  await page.pass(40,()=>ui.mode!=='play');page.draw();
  assert.equal(ui.mode,'play');
  assert.equal(page.view.banner?.head,'YOU ARE IN!');
  assert.ok(ui.g.p.r>7&&!ui.g.p.name.startsWith('O')&&ui.round.share<30,[ui.g.p.r,ui.g.p.name,ui.round.share].join());
  assert.ok(!ui.toast.includes('OFFLINE'));
  // The end comes right away. What was handed out is not a record.
  const [room]=hall.rooms;
  room.g.time=10800-60;
  await page.pass(400,()=>ui.mode==='play');page.draw();
  assert.equal(ui.mode,'over');
  assert.ok(!ui.record&&ui.best===5);
});
test('The browser lends its mouse for a round, and Escape gives it back with a break',async t=>{
  const page=await open({lock:true});
  t.after(page.close);
  const {ui,doc}=page,mine=()=>!!doc.pointerLockElement;
  assert.ok(!mine());
  await page.join();await page.pass(2);
  assert.ok(mine()&&!ui.free);
  doc.exitPointerLock();page.draw();
  assert.equal(ui.mode,'paused');
  page.click('resume');await page.settle();page.draw();
  assert.ok(mine()&&ui.mode==='play');
  page.key('KeyP');page.draw();
  assert.ok(!mine()&&ui.mode==='paused');
  page.click('leave');page.draw();
  assert.ok(!mine());
  // Without it there is still a way to aim: the edges of the screen turn.
  const other=await open({});
  t.after(other.close);
  await other.join();
  other.pointer('pointermove',1270,360,'mouse');
  const {yaw}=other.ui;
  await other.pass(20);
  assert.ok(other.ui.free&&turned(other.ui.yaw,yaw)>.2);
});
test('A browser without WebGL 2 says so, and nothing breaks',async t=>{
  const page=await open({online:false,webgl:false});
  t.after(page.close);
  await page.join();
  page.draw(20);
  assert.equal(page.ui.mode,'play');
  assert.ok(!page.view.scene.ready);
});
