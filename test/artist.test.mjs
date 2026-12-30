import test from 'node:test';
import assert from 'node:assert/strict';
import {World,HZ,N,ARTIST,at,isle} from '../public/world.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function beach(w=new World({random:dice(31)})){
  for(const p of w.alive)w.splat(p,null,'left');
  w.items.clear();w.stock=()=>{};
  w.kingAt=w.volcanoAt=w.cannonAt=w.duckAt=w.crabAt=w.raccoonAt=Infinity;
  w.vent=()=>[49.5,70.5];w.artistAt=w.time+1;
  const add=(name,x=40.5,y=75.5)=>{
    w.home=()=>[x,y];
    const p=w.enter({name});p.dir=0;p.spared=0;
    return p;
  };
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  const go=(p,...way)=>{
    for(const [x,y] of way){
      for(let i=0;i<500&&Math.hypot(x-p.x,y-p.y)>.5;i++){
        w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();
      }
      assert.ok(Math.hypot(x-p.x,y-p.y)<=.5);
    }
  };
  const start=p=>{w.tick();w.claim(p,[at(49,70)],true);return w.artist.canvas;};
  return {w,add,wait,go,start};
}
function books(w){
  for(const p of w.alive)assert.equal(p.land,w.owner.filter(id=>p.id===id).length);
  assert.ok(w.owner.every((id,i)=>!id||isle[i]&&w.players.has(id)));
}
const block=(x,y,width,height)=>Array.from({length:width*height},(_,i)=>at(x+i%width,y+Math.floor(i/width)));

test('a real loop hires the mouse, another prints new land and a third closes on the copy',()=>{
  const {w,add,go}=beach(),p=add('Painter');
  go(p,[40,65],[56,65],[56,77],[40,76]);
  assert.equal(w.artist.p,p);
  const {canvas:{x,y},until}=w.artist;
  assert.ok(x>95&&!w.owner[at(x,y)]);
  const before=p.land;
  go(p,[31,76],[31,86],[41,86],[41,76]);
  assert.ok(w.time<until);assert.equal(w.artist,null);
  assert.equal(w.signature.by,p.id);assert.equal(w.owner[at(x,y)],p.id);
  const size=w.signature.cells.reduce((n,k,i)=>i%2?n+k:n,0);
  assert.ok(size>16&&size<p.land-before);
  go(p,[x,y]);
  assert.equal(p.out,false);
  const had=p.land,trip=p.trip;
  go(p,[x+10,y],[x+10,y-10],[x,y-10],[x,y]);
  assert.ok(!p.out&&p.trip>trip&&p.land>had+50);
  books(w);
});

test('half width and height preserve a bend, exclude old land and do not loop a distant rival or King',()=>{
  const {w,add,start}=beach(),p=add('Painter'),{x,y}=start(p);
  const q=add('Rival',80,35);
  Object.assign(q,{x,y});w.king={x,y};
  const source=[...block(20,50,8,2),...block(20,52,2,4)];
  w.claim(p,block(20,50,2,2),false);
  const before=p.land;
  w.claim(p,source,true);
  assert.equal(p.land-before,source.length-4+5);
  const copy=[];
  for(let i=0;i<w.owner.length;i++)if(w.owner[i]===p.id&&i%N>90)copy.push(i);
  const l=Math.min(...copy.map(i=>i%N)),top=Math.floor(copy[0]/N);
  assert.deepEqual(copy,[...block(l+1,top,3,1),...block(l,top+1,1,2)]);
  assert.ok(w.here(q)&&w.king);assert.equal(p.kings,0);books(w);
});

test('only a loop steals, first thief wins the painter’s next print in their own color',()=>{
  const {w,add,start,go}=beach(),p=add('Painter'),r=add('Late',80,110);
  const {x,y}=start(p),q=add('Thief',x-8,y);
  w.claim(q,[at(x,y)],false);
  assert.ok(!w.artist.thief);
  go(q,[x-8,y-6],[x+5,y-6],[x+5,y+5],[x-8,y+1]);
  assert.ok(w.time<w.artist.until);
  assert.equal(w.artist.thief,q);
  w.claim(r,[at(x,y)],true);
  assert.equal(w.artist.thief,q);
  const before=p.land,stolen=q.land;
  w.claim(p,block(26,60,8,8),true);
  assert.equal(p.land-before,64);assert.ok(q.land>stolen);
  assert.equal(w.signature.by,q.id);assert.equal(w.signature.painter,p.id);
  assert.equal(w.owner[at(w.signature.x,w.signature.y)],q.id);
  assert.ok(!w.artist);books(w);
});

test('no splash can hire the artist, no late painting, no overlapping island events or recycled seats',()=>{
  const {w,add,wait}=beach(),p=add('Artist');
  w.tick();w.claim(p,[at(49,70)],false);
  assert.ok(!w.artist.p);
  w.claim(p,[at(49,70)],true);
  assert.equal(w.artist.until-w.time,8*HZ);
  w.cannonAt=w.volcanoAt=w.crabAt=w.duckAt=w.raccoonAt=w.time;
  wait(8*HZ-1);
  assert.ok(w.artist&&!w.crab&&!w.cannon&&!w.duck&&!w.raccoon&&!w.volcano);
  wait(1);assert.equal(w.artist,null);
  w.claim(p,block(20,52,10,8),true);assert.equal(w.signature,null);
  wait(3*HZ-1);assert.ok(!w.cannon);wait(1);assert.ok(w.cannon);
  const other=beach(),a=other.add('A'),b=other.add('B',105,55),{x,y}=other.start(a);
  other.w.claim(b,[at(x,y)],true);other.w.splat(b,null,'left');
  assert.equal(other.w.artist.thief,null);
  assert.equal(other.add('C',100,55).id,b.id);
  other.w.splat(a,null,'left');assert.equal(other.w.artist,null);
  books(other.w);
});

test('printing respects newcomer protection, last twelve cells and the beach',()=>{
  const {w,add,start}=beach(),p=add('Artist'),{x,y}=start(p);
  const q=add('Spared',x-5,y),r=add('Last',x+5,y);
  const kept=q.land;q.spared=w.time+HZ;
  w.claim(p,block(12,48,42,40),true);
  assert.equal(q.land,kept);assert.equal(r.land,12);books(w);
});

test('spectators, late arrivals and resyncs see the same strokes, stolen painting and paw',()=>{
  const arena=new Arena({random:dice(7)}),{w,add,start,go,wait}=beach(arena.world);
  const p=add('P'),q=add('Q',100,50);
  const watch=()=>{
    const island=new Island(()=>{}),read=m=>{
      m=JSON.parse(JSON.stringify(m));
      if(m.t)island.load(m);else island.apply(m);
    };
    const s={send:read,all:read,backlog:()=>s.slow?95000:0};
    arena.watch(s);
    return {s,island};
  };
  const first=watch(),{x,y}=start(p);
  go(p,[48,75],[48,85]);
  const late=watch();
  assert.ok(first.island.artist.line.length>50);
  assert.deepEqual(first.island.artist,late.island.artist);
  first.s.slow=true;w.claim(q,[at(x,y)],true);arena.flush();
  assert.equal(late.island.artist.thief,q.id);
  first.s.slow=false;arena.flush();assert.deepEqual(first.island.artist,late.island.artist);
  go(p,[40,85],[40,75]);arena.flush();
  assert.ok(w.signature);
  for(const {island} of [first,late,watch()]){
    assert.deepEqual(island.owner,w.owner);assert.equal(island.artist,null);
    assert.deepEqual(island.signature,w.signature);
  }
  wait(ARTIST.signature);arena.flush();assert.equal(late.island.signature,null);
});

test('desktop and phone draw the lesson, live canvas, countdown and signed result',async()=>{
  for(const [width,height] of [[1280,720],[390,844]]){
    const page=await open({width,height,random:dice(12),warm:0,storage:{slopraider_loops_v1:true}});
    try{
      await page.run(60*8);
      assert.ok(page.words().includes('PAINT A SECOND HOME!'));
      const [arena]=page.hall.arenas,{w}=beach(arena.world);
      arena.bot=()=>{};w.home=()=>[40.5,75.5];w.artistAt=Infinity;
      await page.join();const p=arena.people[0].blob;
      w.artistAt=w.time;await page.run(8);
      assert.ok(page.words().includes('Loop me!'));
      w.claim(p,[at(49,70)],true);await page.run(18);
      assert.ok(page.words().includes('CLOSE A LOOP')&&page.words().includes('8s'));
      const {x,y}=w.artist.canvas;
      const q=w.enter({name:'Thief'});w.claim(q,[at(x,y)],true);await page.run(6);
      assert.ok(page.words().includes('STOLEN!'));
      const loops=page.ui.loops;
      w.claim(p,block(20,67,10,8),true);await page.run(6);
      assert.ok(page.words().includes('SECOND HOME'));
      assert.equal(page.ui.loops,loops+1);
      assert.equal(page.ui.island.signature.by,q.id);
    }finally{page.close();}
  }
});

test('a rival sees a moving brush on the remote easel and gets the paw on stolen land',async()=>{
  const page=await open({width:980,height:600,warm:0,random:dice(91),storage:{slopraider_loops_v1:true}});
  try{
    const [arena]=page.hall.arenas,{w,add}=beach(arena.world);
    arena.bot=()=>{};const painter=add('Painter');
    w.artistAt=Infinity;w.home=()=>[102,75];await page.join();
    const thief=arena.people[0].blob;
    w.artistAt=w.time;await page.run(6);w.claim(painter,[at(49,70)],true);
    for(let i=0;i<30;i++){w.walk(painter,i/10);await page.run(2);}
    assert.ok(page.words().includes('Loop to steal!'));
    assert.ok(page.ui.island.artist.line.length>50);
    const {x,y}=w.artist.canvas;
    w.claim(thief,w.disc(x,y,2),true);await page.run(6);
    assert.ok(page.words().includes('STOLEN BY YOU'));
    w.claim(painter,block(19,54,10,10),true);await page.run(15);
    assert.ok(page.words().includes('YOURS!'));
    const sig=page.ui.island.signature;
    assert.equal(sig.by,thief.id);assert.equal(w.owner[at(sig.x,sig.y)],thief.id);
    assert.deepEqual(page.ui.island.owner,w.owner);
  }finally{page.close();}
});
