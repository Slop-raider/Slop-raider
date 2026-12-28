import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,add,order,tiltOf,toughness,kinds,HEALTH,COIN,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,KING,LEVEL} from '../public/world.mjs';
import {gauge,Locks,LOCK,NEARBY} from '../public/gauge.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const grow=(p,r)=>Object.assign(p,{r,m:r*r,top:r,near:null,tier:kinds.findLastIndex(k=>k.r<r)});
const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};g.kingCame=true;for(const b of g.blobs)if(b!==g.p)Object.assign(b,{x:9000+b.i*900,y:0,brain:null,near:null});};
function stage(r){
  const g=create(5,[{seat:0},{seat:4}]),heard=[];
  empty(g);
  Object.assign(grow(g.p,r),{x:0,y:0,relicAt:1e9});
  g.go=(n,k=0)=>{for(let i=0;i<n;i++)tick(g,k,(type,x,p)=>heard.push([type,x,p]));};
  g.count_=type=>heard.filter(e=>e[0]===type).length;
  return g;
}
test('The mark never lies: so many dots are so many shots, and a ring loses a bead with every hit',()=>{
  const seen=new Set();
  for(let k=.2;k<=2;k+=.045){
    const g=stage(4),{p}=g,far=9*4*Math.max(1,k),t=add(g,{kind:TREE,key:77,x:far,r:4*k,still:true}),marks=[];
    while(!t.dead&&marks.length<60){
      marks.push(gauge(g,t));
      // One shot, all the way there. Nobody has moved or grown meanwhile.
      const hits=g.count_('hit');
      g.go(1,order(0,0,tiltOf(Math.atan2(4*k-4.6,far)),true));
      // It rains coins on an empty stage. Not now.
      for(let i=0;i<30;i++){g.go(1);g.things=g.things.filter(o=>o===t);}
      assert.equal(g.count_('hit'),hits+1);
      if(!t.dead)assert.equal(p.r,4);
    }
    const all=marks.length;
    assert.ok(t.dead&&all<=LOCK,k+': '+all);
    let beads=LOCK+1;
    marks.forEach((m,i)=>{
      const left=all-i;
      seen.add(m.mark);
      assert.deepEqual([m.mark,m.left],left<=2?['dots',left]:['ring',undefined],k+' with '+left+' to go');
      if(m.mark==='ring'){const now=Math.ceil(m.part*LOCK-1e-6);assert.ok(now<beads,k+' hit '+i);beads=now;}
    });
    if(all>2)assert.equal(marks[0].part,1,'a full ring to begin with');
  }
  assert.deepEqual([...seen].sort(),['dots','ring']);
});
test('More than twice as big is a lock, and chests that run and the King get what is true for them',()=>{
  const g=stage(5),{p}=g,t=add(g,{kind:MOUNTAIN,r:10,x:40});
  assert.equal(gauge(g,t).mark,'ring');
  t.r=10.1;assert.deepEqual(gauge(g,t),{mark:'lock'});
  assert.ok(toughness(p,t)>LOCK);
  // One dot would be a lie: the first shot only makes it run.
  const chest=add(g,{kind:CHEST,r:2,x:20,runs:true});
  assert.deepEqual(gauge(g,chest),{mark:'ring',part:1});
  chest.mode='run';assert.equal(gauge(g,chest),null);
  chest.mode='flop';assert.deepEqual(gauge(g,chest),{mark:'dots',left:1});
  Object.assign(chest,{mode:'idle',runs:false});p.spooked=true;assert.equal(gauge(g,chest).mark,'dots');
  // The King: a lock while I am too small, never a ring, and one dot for the bite.
  const king=g.king=add(g,{kind:KING,r:kinds[KING].r,x:90});
  for(const r of [5,20,31,king.r]){grow(p,r);assert.deepEqual(gauge(g,king),{mark:'lock'});}
  grow(p,king.r+.01);assert.deepEqual(gauge(g,king),{mark:'dots',left:1});
  p.bit=true;assert.equal(gauge(g,king),null);
  p.bit=false;g.moon={};assert.deepEqual(gauge(g,king),{mark:'dots',left:1},'also in the last call');
});
test('A lock that opens nearby glints once, one at a time, and only when I can see it',()=>{
  const g=stage(5),{p}=g,locks=new Locks();
  let now=0,eyes=true;
  const run=n=>{const out=[];for(let i=0;i<n;i++){const t=locks.step(g,now+=3,()=>eyes);if(t)out.push(t);}return out;};
  const house=add(g,{kind:HOUSE,r:11,x:30}),tree=add(g,{kind:TREE,r:11,x:-20}),far=add(g,{kind:HOUSE,r:11,x:5*NEARBY+80}),soon=add(g,{kind:KNIGHT,r:6,x:20}),
    hill=add(g,{kind:MOUNTAIN,r:20,x:30,y:30});
  assert.deepEqual(run(20),[]);
  grow(p,5.6);
  assert.equal(gauge(g,house).mark,'ring');
  const [first,...others]=run(3);
  assert.equal(first,tree,'the nearest first');assert.deepEqual(others,[]);
  assert.deepEqual(run(20),[house]);
  // Losing slop and growing again is not news.
  grow(p,5);run(5);grow(p,5.6);
  assert.deepEqual(run(30),[]);
  assert.equal(gauge(g,soon).mark,'ring');
  // What opens behind my back waits until I look, unless it is just food by then.
  eyes=false;grow(p,11);
  assert.deepEqual(run(30),[]);
  eyes=true;assert.deepEqual(run(30),[hill]);
  const late=add(g,{kind:TREE,r:23,x:30});
  run(2);eyes=false;grow(p,12);run(5);grow(p,24);eyes=true;
  assert.deepEqual(run(30),[]);
  assert.ok(!late.dead&&!far.dead);
});
test('Over a slow line the ring empties as I shoot, and it all adds up on the server',()=>{
  const c=new Crowd(),me=c.person('a',{lag:70,jitter:20});
  me.play();c.run(500);
  const {g}=me.session.room,p=me.session.blob;
  for(const w of [g,me.round.g]){w.things=[];w.live.clear();w.plans={size:0,get:()=>[]};}
  g.blobs.forEach((b,i)=>{Object.assign(b,{x:3000+i*300,relicAt:1e9});b.brain&&=()=>0;});
  me.steer=()=>0;
  Object.assign(grow(p,4),{x:0,y:0,vx:0,vy:0,safe:0,spared:0,hp:HEALTH});
  c.run(900);
  const w=me.round.g,trees=[g,w].map(w=>add(w,{kind:TREE,key:78,x:30,r:5.6,still:true,rare:-1})),marks=[];
  me.steer=()=>order(0,0,LEVEL,true);
  c.run(6000,()=>{if(!trees[1].dead&&!(trees[1].hidden>w.time)&&!trees[1].hidden){const m=gauge(w,trees[1]);marks.push(m.mark==='ring'?Math.ceil(m.part*LOCK-1e-6):m.left/10);}});
  assert.ok(trees[0].dead,'it is mine');
  const steps=marks.filter((m,i)=>m!==marks[i-1]);
  assert.equal(steps.length,Math.ceil(toughness({r:4},{r:5.6})-.01),steps.join());
  assert.ok(steps.every((m,i)=>!i||m<steps[i-1])&&steps.at(-1)===.1);
});
for(const [name,width,height,touch] of [['a phone',390,844,true],['a small phone',320,568,true],['a phone on its side',844,390,true],['a desktop',1280,720,false]])
test('The marks are three shapes in the middle, clear of the thumbs, on '+name,async t=>{
  const page=await open({online:false,touch,width,height});
  t.after(page.close);
  await page.join();
  const {ui,view}=page,{g}=ui,{p}=g,{canvas,ctx,dot:d}=view;
  page.skip(5);empty(g);Object.assign(grow(p,5),{x:0,y:0,vx:0,vy:0,spooked:true});
  const thing=add(g,{kind:TREE,x:40,r:4,look:0});
  const draw=t=>{
    ui.sight=t&&{hit:t,blob:false};
    ctx.clearRect();
    view.cross(ui);
    return bright();
  };
  // Which dots of the screen are lit, whatever their colour.
  const bright=()=>{const out=[],{data}=canvas;for(let i=0;i<data.length;i+=4)if(data[i+3]>100&&data[i]>100)out.push(i/4);return out;};
  const shapes={},plain=draw(null);
  for(const [mark,r,dent=0] of [['one',2],['two',4.6],['ring',7],['half',7,.5],['lock',12]]){
    Object.assign(thing,{r,dent});
    // Only the mark, without the words below it.
    ctx.clearRect();
    view.mark(gauge(g,thing),Math.round(canvas.width/2),Math.round(canvas.height/2),'#fff6cf');
    const lit=bright();
    const area=lit.map(i=>[i%canvas.width-canvas.width/2,Math.floor(i/canvas.width)-canvas.height/2]);
    shapes[mark]=lit;
    assert.ok(lit.length>8*d*d,mark+' can be seen');
    for(const [x,y] of area){
      assert.ok(Math.hypot(x,y)<19*d,mark+' is in the middle');
      const at=[x+canvas.width/2,y+canvas.height/2];
      for(const [u,v,s] of Object.values(view.spots()))assert.ok(Math.hypot(at[0]-u,at[1]-v)>s,'clear of the thumbs');
    }
  }
  assert.ok(shapes.two.length===2*shapes.one.length);
  assert.ok(shapes.half.length<.6*shapes.ring.length&&shapes.half.length>.4*shapes.ring.length);
  assert.equal(new Set(Object.values(shapes).map(s=>s.join())).size,5,'all different without any colour');
  // And with everything around it.
  assert.ok(plain.length<draw(thing).length);
  page.draw();
});
test('In the real client: a lock on the crosshair, then I grow, and it glints and chimes once',async t=>{
  const page=await open({online:false,width:1280,height:720});
  t.after(page.close);
  await page.join();
  const {ui,view}=page,{g}=ui,{p}=g,words=[],marks=[];
  page.skip(5);empty(g);Object.assign(grow(p,5),{x:0,y:0,vx:0,vy:0,relicAt:1e9});view.r=5;
  Object.assign(ui,{yaw:0,pitch:.1});
  const house=add(g,{kind:HOUSE,key:91,x:40,r:11,still:true,rare:-1}),{mark}=view;
  view.mark=function(m,...n){marks.push(m.mark);return mark.call(this,m,...n);};
  page.draw(10);
  assert.equal(ui.sight?.hit,house);
  assert.equal(marks.at(-1),'lock');
  assert.equal(view.glints.length,0);
  grow(p,5.6);
  let glints=0,was=0;
  for(let i=0;i<150;i++){
    // It rains coins on an empty stage, and one could land in front of the house.
    g.things=g.things.filter(t=>t===house);
    page.draw();
    if(view.glints.length>was)glints++;
    was=view.glints.length;
    assert.ok(view.shine(house)>=0&&view.shine(house)<=1);
  }
  assert.equal(marks.at(-1),'ring');
  assert.deepEqual([glints,view.glints.length],[1,0]);
  // The King is not after me on an empty stage, and rivals are marked with their health as before.
  const b=g.blobs[1],count=marks.length;
  g.things=[];ui.pitch=0;Object.assign(b,{x:30,y:0,r:5,m:25,hp:40});
  page.draw(3);
  assert.equal(ui.sight?.hit,b);assert.equal(marks.length,count);
});
