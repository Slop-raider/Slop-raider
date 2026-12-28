import test from 'node:test';
import assert from 'node:assert/strict';
import {create,add,tick,scan,grown,meal,skittish,order,tiltOf,aimOf,kinds,RUN,SEATS,COIN,CHEST,HEALTH,SPEED} from '../public/world.mjs';
import {snapshot,Round} from '../public/link.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const place=(b,o)=>Object.assign(b,{vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,hp:HEALTH},o,{m:o.r**2,top:o.r,tier:kinds.findLastIndex(k=>k.r<o.r)});
const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};};
const chest=(g,o={})=>add(g,{key:4e8+g.count,kind:CHEST,x:20,y:0,r:2.3,...o});
// One blob, one chest, and nothing else. The blob shoots straight at it.
function stage(o={},r=3){
  const g=create(5),heard=[];
  empty(g);place(g.p,{x:0,y:0,r});
  const t=chest(g,o);
  g.go=(n,k=0)=>{for(let i=0;i<n;i++){tick(g,typeof k==='function'?k():k,(type,x,p)=>heard.push([type,x,p]));if(g.time%100===99)g.time++;}};
  g.of=type=>heard.filter(e=>e[0]===type);
  g.aim=(fire=true,walk=false)=>{const a=aimOf(Math.atan2(t.y-g.p.y,t.x-g.p.x)),far=Math.hypot(t.x-g.p.x,t.y-g.p.y);return order(walk?1+a:0,a,tiltOf(Math.atan2(t.r-1.15*g.p.r,far)),fire);};
  g.shoot=()=>{g.go(1,g.aim());g.go(18);};
  return [g,t];
}
test('About one chest in three is a runner, none of those hunt, and as many hunt as before',()=>{
  const all=[];
  for(let seed=1;seed<9;seed++){
    const g=create(seed*7919);
    place(g.p,{x:0,y:0,r:7});g.p.cells.clear();
    scan(g,g.p);
    all.push(...g.things.filter(t=>t.kind===CHEST));
  }
  const share=f=>all.filter(f).length/all.length;
  assert.ok(all.length>400,all.length+' chests');
  assert.ok(Math.abs(share(t=>t.runs)-1/3)<.07,share(t=>t.runs)+' run');
  assert.ok(Math.abs(share(t=>t.hunts)-1/4)<.07,share(t=>t.hunts)+' hunt');
  assert.ok(!all.some(t=>t.runs&&t.hunts));
});
test('The first chest a player shoots always runs, and after that only the runners',()=>{
  const [g,t]=stage({runs:false});
  g.shoot();
  assert.deepEqual([t.mode,t.dead,g.p.spooked],['run',false,true]);
  const next=chest(g,{x:0,y:20}),runner=chest(g,{x:0,y:-20,runs:true});
  assert.ok(!skittish(g.p,next)&&skittish(g.p,runner));
  // Computer blobs get no such treat, and one that is already hunting has other plans.
  assert.ok(!skittish({kind:'computer'},next)&&skittish({kind:'computer'},runner));
  assert.ok(!skittish({kind:'player'},{...next,mode:'chase'}));
  // Even a sleeping hunter forgets about hunting.
  const [h,m]=stage({hunts:true});
  h.shoot();
  assert.deepEqual([m.mode,m.hunts],['run',false]);
});
test('It zigzags away slower than its hunter, loses coins, and trips after five seconds',()=>{
  const [g,t]=stage({runs:true}),turns=new Set();
  g.shoot();
  const from=g.time-(RUN-t.wait);
  let fast=0,last=0,flips=0;
  while(t.mode==='run'){
    g.go(1);
    fast=Math.max(fast,Math.hypot(t.vx,t.vy));
    const side=Math.sign(t.vy);
    if(Math.abs(t.vy)>.03){if(last&&side!==last)flips++;last=side;}
  }
  assert.ok(Math.abs(g.time-from-RUN)<8&&RUN===300);
  assert.ok(fast<.8*SPEED*g.p.r,'slower than me');
  assert.ok(flips>=5,flips+' turns');
  assert.ok(t.x>25&&t.x<20+17*g.p.r);
  assert.equal(g.things.filter(c=>c.kind===COIN&&c.worth).length,10);
  assert.equal(g.of('trip').length,1);
  // There it lies, however long it takes, until one shot does it.
  g.go(400);
  assert.equal(t.mode,'flop');
  // From the far side, where no coins are in the way.
  place(g.p,{x:t.x+12,y:t.y,r:3});
  g.shoot();
  assert.equal(g.p.ate.chest,1);
});
test('With all its coins it feeds as much as any chest, whenever it is caught, and never hurts',()=>{
  const plain=kinds[CHEST].gain*2.3**2;
  for(const wait of [0,70,200,500]){
    const [g,t]=stage({runs:true}),{m}=g.p;
    assert.ok(Math.abs(meal(t)-plain)<1e-9);
    g.shoot();g.go(wait);
    // Hot on its heels, and then every coin.
    const to=o=>()=>1+aimOf(Math.atan2(o.y-g.p.y,o.x-g.p.x));
    for(let i=0;i<900&&!t.dead;i++)g.go(1,to(t));
    assert.ok(t.dead,'caught after '+wait);
    for(let c;c=g.things.find(c=>c.worth&&!c.dead);)g.go(1,to(c));
    assert.ok(Math.abs(g.p.m-m-plain)<1e-6,wait+': '+(g.p.m-m)+' of '+plain);
    assert.equal(g.p.hits,0);
  }
  // Shooting at a running one doesn't bring it down.
  const [g,t]=stage({runs:true});
  g.shoot();
  g.go(150,()=>g.aim());
  assert.ok(g.of('hit').length>4&&t.mode==='run'&&!t.dead);
  // A big one runs from a small blob too. It takes as many shots as ever once it is down.
  const [h,big]=stage({runs:true,x:9},1);
  h.shoot();h.go(320);
  assert.equal(big.mode,'flop');
  h.p.x=big.x+9;h.p.y=big.y;h.p.near=null;
  h.shoot();
  assert.ok(!big.dead&&big.dent>0&&big.dent<.1);
});
test('Everyone in the round sees the same chest run, a rival can steal it, and it never grows back',()=>{
  const c=new Crowd(),all=['a','b'].map((id,i)=>c.person(id,{lag:40+20*i,jitter:15}));
  for(const me of all)me.play();
  c.run(300);
  const {room}=all[0].session,{g}=room,[p,q]=all.map(me=>me.session.blob);
  // A real one, that everybody knows from the map.
  let key;
  for(const t of g.things)if(t.kind===CHEST&&t.runs&&!t.dead)key??=t.key;
  if(!key){scan(g,Object.assign(p,{r:6,m:36}));key=g.things.find(t=>t.kind===CHEST&&t.runs).key;}
  const home=grown(g,key);
  for(const w of [g,...all.map(me=>me.round.g)]){
    w.things=w.things.filter(t=>t.key===key);w.live=new Set(w.things.map(t=>t.key));
    const {plans}=w;
    for(const b of w.blobs)b.cells.clear();
    w.plans={size:0,get:k=>Math.floor(key/8)===k?plans.get(k):[]};
  }
  g.blobs.forEach((b,i)=>{place(b,{x:5000+i*300,y:0,r:3});b.brain&&=()=>0;});
  for(const me of all)me.steer=()=>0;
  for(const w of [g,...all.map(me=>me.round.g)]){
    place(w.blobs[p.i],{x:home.x-20,y:home.y,r:3});place(w.blobs[q.i],{x:home.x+22,y:home.y+16,r:3});
  }
  c.run(500);
  // Everyone has just been put somewhere else, so look around again.
  for(const me of all)me.round.g.p.cells.clear();
  c.run(400);
  const real=g.things.find(t=>t.key===key),copies=()=>all.map(me=>me.round.g.things.find(t=>t.key===key&&!t.dead));
  assert.ok(real,'on the server');
  assert.deepEqual(copies().map(t=>t?.kind),[CHEST,CHEST]);
  for(const me of all)me.events.length=0;
  all[0].steer=()=>order(0,0,tiltOf(Math.atan2(real.r-3.45,20)),true);
  c.run(1200,()=>real.mode!=='run');
  assert.equal(real.mode,'run');
  all[0].steer=()=>0;
  let worst=0,n=0;
  c.run(5400,()=>{if(++n>30)for(const t of copies())worst=Math.max(worst,Math.hypot(t.x-real.x,t.y-real.y)/p.r);});
  assert.ok(worst<.8,'never far off: '+worst);
  for(const me of all){
    assert.deepEqual(me.events.filter(e=>e[0]==='scream').map(e=>[e[1].key,e[2].i]),[[key,p.i]],me.id);
    assert.equal(me.events.filter(e=>e[0]==='trip').length,1,me.id);
    assert.ok(me.round.g.things.filter(t=>t.worth).length>5,'coins for '+me.id);
  }
  assert.ok(copies().every(t=>t.mode==='flop'));
  // Whoever comes later doesn't find it at home either.
  const late=new Round(JSON.parse(JSON.stringify({seed:g.seed,crew:g.blobs.map(({name,kind,seat})=>({name,kind,seat})),you:p.i,now:snapshot(g,p)})),()=>{});
  assert.ok(!late.g.things.some(t=>t.key===key));
  // The other one takes it.
  const {m}=q;
  place(q,{x:real.x-9,y:real.y,r:3});
  c.run(400);
  all[1].steer=()=>1;
  c.run(1800);
  assert.ok(real.dead&&q.ate.chest===1&&q.m>m,'stolen');
  assert.ok(copies().every(t=>!t));
  place(p,{x:home.x+9,y:home.y+9,r:3});p.cells.clear();
  c.run(800);
  assert.ok(!g.things.some(t=>t.key===key)&&copies().every(t=>!t));
});
test('The real client draws it running and lying down, and thumbs hold their fire meanwhile',async t=>{
  const page=await open({online:false,touch:true,width:360,height:640});
  t.after(page.close);
  await page.join();
  const {ui,view,status}=page,{g}=ui;
  for(let i=0;i<300&&!g.time;i++)page.skip(1);
  empty(g);
  for(const b of g.blobs)Object.assign(b,{brain:null,near:null,x:3000+b.i*500,y:0});
  place(g.p,{x:0,y:0,r:3});
  Object.assign(ui,{yaw:0,pitch:0});
  const box=chest(g,{x:24});
  for(let i=0;i<60&&box.mode!=='run';i++)page.draw();
  assert.equal(box.mode,'run');
  assert.match(status.textContent,/runs away/);
  assert.ok(view.pops.some(p=>p.words==='AAAAAH!'));
  let yelps=0;
  view.yelped=()=>yelps++;
  for(let i=0;i<20;i++){page.draw(4);assert.ok(ui.sight?.hit!==box||!ui.fire);ui.yaw=Math.atan2(box.y,box.x);}
  while(box.mode==='run')page.skip(1);
  // It gets out of earshot after two or three, depending on when it started.
  assert.ok(yelps>=2,yelps+' yelps');
  page.draw(3);
  // It got out of reach, so go after it.
  Object.assign(g.p,{x:box.x+12,y:box.y,near:null});
  for(let i=0;i<300&&!box.dead;i++){ui.yaw=Math.atan2(box.y-g.p.y,box.x-g.p.x);page.skip(1);}
  assert.ok(box.dead&&g.p.ate.chest===1,'and then the gun finishes it');
});
