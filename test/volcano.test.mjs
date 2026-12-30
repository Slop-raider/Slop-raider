import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,MID,RADIUS,HZ,VOLCANO,CHEST,at} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.cannonAt=w.artistAt=Infinity;w.stock=()=>{};
  const add=(name,x,y)=>{w.home=()=>[x,y];const p=w.enter({name});p.spared=0;return p;};
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  const hill=(x,y,up=w.time)=>w.volcano={x,y,up,until:up+VOLCANO.stay};
  return {w,news,add,go,wait,hill,of:type=>news.filter(e=>e[0]===type)};
}
const around=[[60,62],[78,62],[78,78],[60,76]];
const books=w=>{for(const p of w.players.values())assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));};

test('it smokes first, stands for 40 seconds, burps and sinks, and the next one comes about a minute after it',()=>{
  const {w,of,wait}=empty();
  w.volcanoAt=10;
  wait(10);
  const [[,x,y,up,until]]=of('smoke');
  assert.equal(up,w.time+5*HZ);assert.equal(until,up+40*HZ);
  assert.ok(Math.hypot(x-MID,y-MID)<RADIUS-8);assert.equal(w.owner[at(x,y)],0);
  wait(5*HZ-1);assert.equal(of('rise').length,0);wait(1);assert.equal(of('rise').length,1);
  wait(40*HZ-1);assert.ok(w.volcano);wait(1);
  assert.equal(w.volcano,null);assert.deepEqual(of('burp'),[['burp',x,y]]);
  wait(14*HZ);assert.equal(of('smoke').length,1);
  wait(11*HZ);assert.equal(of('smoke').length,2);
});
test('a loop around it sets it off: ten splats of new land, some far from home, and one may walk home to them',()=>{
  for(const early of [false,true]){
    const {w,of,add,go,wait,hill}=empty(),p=add('A',60,75);
    hill(70,70,early?1e6:0);
    go(p,...around);
    assert.equal(w.volcano,null);
    const [[,id,x,y,...blobs]]=of('erupt');
    assert.deepEqual([id,x,y,blobs.length],[p.id,70,70,40]);
    const before=p.land;
    wait(3*HZ);
    assert.equal(w.rain.length,0);assert.ok(p.land>before+100,'won '+(p.land-before));
    assert.ok(of('land').some(e=>e[2]===2));
    let far=0;
    for(let i=0;i<40;i+=4){
      assert.equal(w.owner[at(blobs[i],blobs[i+1])],p.id);
      if(Math.hypot(blobs[i]-x,blobs[i+1]-y)>17)far++;
    }
    assert.ok(far>=4,far+' far ones');books(w);
    // Out of the big patch, onto a splat: that is home, and new loops start there.
    const [fx,fy]=[0,4,8,12,16,20,24,28,32,36].map(i=>[blobs[i],blobs[i+1]]).sort((a,b)=>Math.hypot(b[0]-x,b[1]-y)-Math.hypot(a[0]-x,a[1]-y))[0];
    go(p,[fx,fy]);
    assert.equal(p.out,false);
    const {trip}=p,had=p.land;
    go(p,[fx+(fx<MID?9:-9),fy],[fx+(fx<MID?9:-9),fy+(fy<MID?9:-9)],[fx,fy]);
    assert.ok(p.trip>trip);assert.equal(p.out,false);assert.ok(p.land>had+30);books(w);
  }
});
test('slop from the sky bites off land, but finishes nobody and spares the newcomers',()=>{
  const {w,add}=empty(),a=add('A',40,40),b=add('B',80,80),c=add('C',100,60);
  w.claim(b,w.disc(80,80,8),false);
  c.spared=w.time+100;
  const [big,small]=[b.land,c.land];
  w.drip({p:a,x:86,y:80,r:3.5});
  assert.ok(b.land<big&&b.land>big-45);assert.ok(w.players.has(b.id));
  w.drip({p:a,x:100,y:60,r:3.5});
  assert.equal(c.land,small);
  // Later that patch is fair game, but the last bit always stays.
  c.spared=0;
  for(let i=0;i<40;i++)w.drip({p:a,x:97+i%7,y:57+i*3%7,r:3.5});
  assert.ok(c.land>=12&&w.players.has(c.id),'left '+c.land);
  assert.equal(a.kills,0);books(w);
});
test('blobs of somebody who is gone come down as nothing',()=>{
  const {w,of,add,go,wait,hill}=empty(),p=add('A',60,75);
  hill(70,70);go(p,...around);
  assert.ok(w.rain.length);
  w.splat(p,null,'king');
  const heir=add('B',100,100),{land}=heir;
  assert.equal(heir.id,p.id);
  wait(4*HZ);
  assert.equal(heir.land,land);assert.equal(w.rain.length,0);assert.equal(of('erupt').length,1);books(w);
});
test('a big splash over it counts, too: nobody ever owns the ground under a volcano',()=>{
  const {w,of,add,wait,hill}=empty(),p=add('A',60,75);
  hill(65,75);
  w.random=()=>.99; // The chest holds a splash.
  w.put(CHEST,60,75);wait(2);
  assert.equal(of('erupt').length,1);assert.equal(w.volcano,null);
});
test('it stays where it lands on a small beach, a full island has none, and newcomers start elsewhere',()=>{
  const {w,add,hill}=empty(7),p=add('A',75,140);
  for(let i=0;i<20;i++){
    hill(75.5,137.5);w.erupt(p);
    for(const b of w.rain)assert.ok(Math.hypot(b.x-MID,b.y-MID)<RADIUS-2&&Math.hypot(b.x-75.5,b.y-137.5)>5);
    w.rain=[];
  }
  delete w.home;
  for(let i=0;i<50;i++){hill(...w.vent());const [x,y]=w.home();assert.ok(Math.hypot(x-w.volcano.x,y-w.volcano.y)>6);}
  w.volcano=null;w.claim(p,w.disc(MID,MID,90),false);
  w.volcanoAt=0;w.tick();
  assert.equal(w.volcano,null);assert.ok(w.volcanoAt>w.time);
});
test('bots want it, too',()=>{
  let blown=0,smoke=0,last=-Infinity;
  const w=new World({random:dice(5),emit:t=>{
    if(t==='erupt')blown++;
    if(t==='smoke'){smoke++;assert.ok(w.time-last>45*HZ);last=w.time;}
  }}),bot=()=>w.enter(newBot(w.alive.map(p=>p.name),w.random));
  for(let i=0;i<12;i++)bot();
  for(let t=0;t<HZ*60*10;t++){
    for(const p of w.alive)if(w.players.get(p.id)===p)w.walk(p,steer(w,p));
    w.tick();
    if(t%50===0&&w.players.size<12)bot();
  }
  assert.ok(smoke>=3,smoke+' volcanoes');assert.ok(blown>=2,blown+' eruptions');books(w);
});
test('whoever comes later sees the volcano that is there, and everybody the same land afterwards',()=>{
  const arena=new Arena({random:dice(9)}),{world:w}=arena,island=new Island(()=>{});
  const got=[],hear=text=>{const m=JSON.parse(text);if(m.t==='watch')island.load(m);else island.apply(m);};
  const s={send:m=>hear(JSON.stringify(m)),all:m=>hear(JSON.stringify(m))};
  island.onevent=type=>got.push(type);
  arena.watch(s);assert.equal(island.volcano,null);
  w.volcanoAt=0;for(let i=0;i<20;i++)arena.tick();
  assert.deepEqual({...island.volcano},{...w.volcano});
  arena.leave(s);arena.watch(s);
  assert.deepEqual({...island.volcano},{...w.volcano});
  const p=w.alive[0];
  w.claim(p,w.disc(w.volcano.x,w.volcano.y,5),true);
  arena.flush();assert.equal(island.volcano,null);
  for(let i=0;i<100;i++)arena.tick();
  assert.ok(got.includes('smoke')&&got.includes('erupt'));
  assert.deepEqual(island.owner,w.owner);
});
test('the page shows all of it, on a desk and on a phone',async()=>{
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(3),warm:60,storage:{slopraider_loops_v1:true}});
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,s=arena.people[0],me=s.blob,shot=async name=>process.env.SHOTS&&page.shot(process.env.SHOTS+'/'+name+width+'.json');
    for(const p of w.alive)if(p!==me)w.splat(p,null,'left');
    w.walk=()=>{}; // Stand still, or every splat on the way is one more loop.
    for(const i of w.items.values())if(i.kind===CHEST)i.kind=0;
    w.stock=()=>{}; // No chest with a splash of its own.
    w.enter=()=>null;w.reign=()=>{};w.king=null;w.vent=()=>[Math.floor(me.x)+7.5,Math.floor(me.y)+.5];
    me.spared=1e9;w.volcanoAt=0;
    await page.run(150);
    assert.match(page.ui.toast,/RACE TO THE SMOKE/);await shot('smoke');
    await page.run(180);
    assert.match(page.ui.toast,/LOOP IT/);await shot('up');
    // Off the screen there is an arrow, and it still draws.
    const {volcano}=page.ui.island;
    assert.ok(!page.ctx.ops.some(o=>o[0]==='fillStyle'&&o[1]==='#ff9626'));
    page.ui.island.volcano={...volcano,x:MID,y:me.y>MID?me.y-60:me.y+60};await page.run(3);
    assert.ok(page.ctx.ops.some(o=>o[0]==='fillStyle'&&o[1]==='#ff9626'),'arrow');await shot('arrow');
    page.ui.island.volcano=volcano;
    const loops=page.ui.loops,before=page.ui.island.land[me.id];
    w.claim(me,w.disc(w.volcano.x,w.volcano.y,5),true);
    await page.run(12);
    assert.equal(page.view.lava.length,10);assert.match(page.ui.toast,/IT RAINS LAND/);
    await page.run(30);await shot('erupt');await page.run(30);await shot('rain');
    await page.run(150);
    assert.equal(page.view.lava.length,0);assert.equal(page.view.craters.length,0);
    assert.ok(page.ui.island.land[me.id]>before+200);assert.equal(page.ui.loops,loops+1,'splats are not loops');
    await shot('after');
    // Nobody wants the next one.
    w.volcanoAt=0;await page.run(30);w.volcano.up=w.time+1;w.volcano.until=w.time+30;
    await page.run(76);
    assert.match(page.ui.toast,/BURP/);await shot('burp');
    page.view.calm=true;w.volcanoAt=0;await page.run(60);
    page.close();
  }
});
