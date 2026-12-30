import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,MID,RADIUS,HZ,CHEST,COIN,at,isle,stride,percent,runs} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
// An empty island, with blobs exactly where the test wants them.
function empty(){
  const news=[],w=new World({random:dice(1),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.cannonAt=Infinity;w.stock=()=>{};
  const add=(name,x,y)=>{
    w.home=()=>[x,y];
    const p=w.enter({name});
    p.spared=0;p.dir=0;
    return p;
  };
  // Walks to all these places, one after the other.
  const go=(p,...way)=>{
    for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}
  };
  return {w,news,add,go};
}
function sound(w){
  const land=new Map(),bits=new Uint32Array(N*N);
  for(let i=0;i<N*N;i++)if(w.owner[i]){assert.ok(isle[i],'land in the sea');land.set(w.owner[i],(land.get(w.owner[i])||0)+1);}
  for(const p of w.players.values()){
    assert.equal(p.land,land.get(p.id)||0);land.delete(p.id);
    assert.ok(Math.hypot(p.x-MID,p.y-MID)<=RADIUS+1e-9);
    for(const c of p.cells)bits[c]|=1<<p.id-1;
  }
  assert.equal(land.size,0,'land of somebody who is gone');
  assert.deepEqual(bits,w.trail);
}
test('a loop takes everything inside it, and nothing else',()=>{
  const {w,news,add,go}=empty(),p=add('A',75,75);
  w.put(CHEST,85,82);w.put(COIN,83,80);const out=w.put(COIN,100,80);
  w.random=()=>.4; // The chest holds a bubble.
  const before=p.land;
  go(p,[92,75],[92,90],[75,90],[75,76]);
  assert.equal(p.out,false);
  assert.ok(p.land>before+200&&p.land<before+330,'took '+p.land);
  assert.equal(p.coins,12);
  assert.ok(p.bubble>w.time);
  assert.deepEqual([...w.items.values()],[out]);
  assert.equal(w.owner[at(85,85)],p.id);assert.equal(w.owner[at(96,85)],0);
  assert.equal(news.filter(e=>e[0]==='land').length,2);
  sound(w);
});
test('your own tail never hurts you',()=>{
  const {w,add,go}=empty(),p=add('A',75,75);
  go(p,[90,75],[90,85],[84,85],[84,66],[70,66],[75,75]);
  assert.equal(w.players.get(p.id),p);
  assert.ok(p.land>150);
  sound(w);
});
test('whoever touches a tail splats its owner, unless there is a bubble around it',()=>{
  for(const safe of [false,true]){
    const {w,news,add,go}=empty(),a=add('A',60,75),b=add('B',85,60);
    go(a,[95,75]);
    if(safe)a.bubble=w.time+1e6;
    go(b,[85,82]);
    assert.equal(w.players.has(a.id),safe);
    assert.equal(b.kills,safe?0:1);
    assert.equal(news.some(e=>e[0]==='clang'),safe);
    if(!safe){
      assert.deepEqual(news.find(e=>e[0]==='splat'),['splat',a.id,b.id,'cut']);
      assert.ok(w.items.size>=3,'coins to loop');
      assert.equal(a.end.by,b);
    }
    sound(w);
  }
});
test('a rival inside the loop is swallowed, but the patch of a newcomer stays',()=>{
  for(const fresh of [false,true]){
    const {w,add,go}=empty(),a=add('A',60,75),b=add('B',80,85);
    b.spared=fresh?Infinity:0;
    const land=b.land;
    go(a,[92,72],[92,98],[62,98],[60,76]);
    assert.equal(w.players.has(b.id),fresh);
    if(fresh)assert.equal(b.land,land);else assert.equal(b.end.how,'loop');
    assert.equal(a.kills,fresh?0:1);
    sound(w);
  }
});
test('a hole that was there before is not filled by a loop somewhere else',()=>{
  const {w,add,go}=empty(),a=add('A',60,75);
  go(a,[85,72],[85,95],[62,95],[60,76]);
  const b=add('B',74,84);
  assert.ok(b.land>30);
  go(a,[60,60],[75,60],[75,74]);
  assert.equal(w.players.has(b.id),true);
  assert.ok(b.land>30);
  sound(w);
});
test('the King tramples tails, and is caught by a loop around him',()=>{
  const {w,news,add,go}=empty(),a=add('A',60,75);
  w.reign=()=>{};
  w.king={x:75,y:85,dir:0};
  go(a,[90,74],[90,97],[61,97],[60,76]);
  assert.equal(w.king,null);assert.equal(a.kings,1);assert.equal(a.coins,60);
  assert.ok(news.some(e=>e[0]==='king'&&e[1]===a.id));
  delete w.reign;
  go(a,[60,45]);
  w.king={x:60,y:55,dir:0,goal:[70,55],until:1e9};
  w.tick();
  assert.equal(a.end.how,'king');assert.equal(a.end.by,null);
  sound(w);
});
test('walking is the same everywhere, and stays on the island',()=>{
  const p={x:MID,y:MID,dir:0};
  for(let i=0;i<900;i++)stride(p,.3,i%2);
  assert.ok(Math.hypot(p.x-MID,p.y-MID)<=RADIUS+1e-9);
  assert.deepEqual(runs([7,3,4,5,9]),[3,3,7,1,9,1]);
});
test('islands full of bots keep their books in order, and stay lively',()=>{
  for(const seed of [3,4]){
    let splats=0,most=0;
    const w=new World({random:dice(seed),emit:t=>{if(t==='splat')splats++;}});
    const bot=()=>w.enter(newBot(w.alive.map(p=>p.name),w.random));
    for(let i=0;i<20;i++)bot();
    for(let t=0;t<HZ*90;t++){
      for(const p of w.alive)if(w.players.get(p.id)===p)w.walk(p,steer(w,p));
      w.tick();
      if(t%50===0&&w.players.size<20)bot();
      if(t%200===0)sound(w);
      for(const p of w.alive)most=Math.max(most,percent(p.land));
    }
    assert.ok(splats>5&&splats<200,splats+' splats');
    assert.ok(most>4,'biggest '+most);
    assert.ok(w.items.size>20);
  }
});
