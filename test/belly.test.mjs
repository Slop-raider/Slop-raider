import test from 'node:test';
import assert from 'node:assert/strict';
import {Belly,depth,height} from '../public/belly.mjs';
import {create,grown,tick,SPEED,COIN,KNIGHT,HOUSE,MOUNTAIN,MOON,RELIC,GLOB} from '../public/world.mjs';
import {Round,snapshot} from '../public/link.mjs';
import {open} from '../tools/browser.mjs';

const blob={r:10,vx:0};
const meal=(kind,key,r=5)=>({kind,key,r});

test('At most three meals stick out, and small change does not push out a house',()=>{
  const b=new Belly();
  b.eat(meal(HOUSE,1),blob);
  for(let i=0;i<300;i++){
    if(i<190)b.eat(meal(COIN,10+i),blob);
    assert.ok(b.list.length<=3);
    assert.equal(new Set(b.list.map(m=>m.slot)).size,b.list.length,'each has its own spot');
    if(i<190)assert.ok(b.list.some(m=>m.kind===HOUSE));
    b.step(blob);
  }
  const full=new Belly();
  for(let i=0;i<3;i++)full.eat(meal(HOUSE,i),blob);
  full.eat(meal(MOUNTAIN,9),blob);
  assert.deepEqual(full.list.map(m=>m.kind).sort(),[HOUSE,HOUSE,MOUNTAIN]);
  full.eat({kind:RELIC,key:-1,r:8},blob);full.eat({kind:GLOB,key:-2,r:1},blob);
  assert.equal(full.list.length,3);
  full.lose(9);
  assert.deepEqual(full.list.map(m=>m.kind),[HOUSE,HOUSE]);
});
test('Every meal is digested within seconds, one burp at a time, and leans while moving',()=>{
  const b=new Belly(),burps=[];
  for(let i=0;i<3;i++)b.eat(meal(KNIGHT,i),blob);
  assert.equal(height(b.list[0]),0);
  for(let i=0;i<500;i++){
    if(b.step({r:10,vx:10*SPEED}))burps.push(i);
    for(const m of b.list)assert.ok(height(m)>=0&&height(m)<=1.25);
    if(i===60)assert.ok(b.lean>.5);
  }
  assert.equal(burps.length,3);
  assert.ok(burps[0]>120&&burps[2]<420&&burps[1]-burps[0]>=30&&burps[2]-burps[1]>=30);
  const deep=[.5,2,9,20,62].map(depth);
  assert.deepEqual(deep,deep.toSorted((a,b)=>a-b));
  assert.equal(deep[0],0);assert.ok(deep[4]>.99);
});
test('A key is enough to know what somebody far away has eaten',()=>{
  const g=create(77,[{seat:0},{seat:4}]);
  for(const t of g.things)if(t.key<1e10){
    const o=grown(g,t.key);
    assert.deepEqual([o.key,o.kind,o.x,o.r],[t.key,t.kind,t.x,t.r]);
  }
  assert.equal(grown(g,-5),undefined);
  assert.equal(grown(g,1e10+3),undefined);
});
test('Everyone hears what the others ate, and a meal that was not mine goes away again',()=>{
  const crew=[{name:'A',seat:0},{name:'B',seat:4}],server=create(5,crew),heard=[];
  const round=new Round({seed:5,you:0,crew,now:snapshot(server,server.blobs[0])},()=>{},(type,x,p)=>heard.push([type,x.key,p?.i]));
  const {g}=round;
  // Something that grew where I have never been.
  const far=[...g.plans.values()].flat().find(o=>o.kind===HOUSE&&!g.live.has(o.key));
  round.happen(['eat',far.key,1]);
  assert.deepEqual(heard,[['gulp',far.key,1]]);
  // We both went for the same coin.
  const coin=g.things.find(t=>t.kind===COIN);
  coin.dead=true;
  round.hear('eat',coin,g.p);
  heard.length=0;
  round.happen(['eat',coin.key,1]);
  assert.deepEqual(heard,[['lost',coin.key,0],['gulp',coin.key,1]]);
});
test('Meals show on me and on my rivals, burps are heard, and nothing else changes',async t=>{
  const page=await open({online:false});
  t.after(page.close);
  await page.join();
  const {ui,view}=page,{g}=ui,heard=[],{burped}=view;
  view.burped=(p,deep)=>{heard.push([p.i,deep]);burped(p,deep);};
  const rival=g.blobs[1],before=[g.p.m,rival.m];
  Object.assign(rival,{x:g.p.x+4*g.p.r,y:g.p.y});
  g.things=[];
  for(const b of [g.p,rival])for(let kind=COIN;kind<=MOON;kind++)if(kind!==7)view.effect('gulp',{kind,key:kind,r:2,look:kind},g,b);
  assert.deepEqual([g.p.m,rival.m],before);
  for(const b of [g.p,rival])assert.equal(view.bellies[b.i].list.length,3);
  for(let i=0;i<20;i++)view.step(g);
  const {gl}=page.world,draw=()=>{view.draw(ui);return gl.triangles;};
  Object.assign(ui,{yaw:0,pitch:0});
  const most=draw();
  for(const b of view.bellies)b.list=[];
  const few=draw();
  assert.ok(most>few,'they stick out of the rival in front of me');
  assert.ok(most-few<30000,'cheap enough for a phone');
  view.effect('gulp',{kind:HOUSE,key:1,r:9,look:0},g,g.p);
  heard.length=0;
  for(let i=0;i<420;i++){view.step(g);if(view.burps.length&&i%9===0)view.draw(ui);}
  assert.deepEqual(heard.filter(([i])=>i===g.p.i),[[g.p.i,depth(9)]]);
  assert.ok(!view.burps.length&&!view.bellies[g.p.i].list.length);
  // The same world runs the same way, whoever looks.
  const a=create(9,[{},{seat:3}]),b=create(9,[{},{seat:3}]);
  view.watch(b);
  for(let i=0;i<900;i++){const k=1+(i>>4)%64;tick(a,k);tick(b,k,(type,x,p)=>view.effect(type,x,b,p));view.step(b);}
  assert.deepEqual(a.blobs.map(p=>[p.x,p.y,p.m]),b.blobs.map(p=>[p.x,p.y,p.m]));
});
