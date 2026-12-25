import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,validInput,heading,canEat,kinds,relics,DIRS,LEAP,POWER,MOONFALL,WIDE,TALL,
  COIN,SLIME,CHEST,KNIGHT,HOUSE,KING,MOON,RELIC,GLOB} from '../public/world.mjs';
import {pilot} from '../public/pilot.mjs';

const EAST=1;
// An empty stage for one actor at a time.
function stage(r,...things){
  const g=create(5);
  g.things=[];g.live.clear();g.relicAt=1e9;
  g.plans={size:0,get:()=>[]};
  Object.assign(g.p,{r,m:r*r});g.top=r;g.tier=kinds.findLastIndex(k=>k.r<r);
  for(const t of things)g.things.push({id:1000+g.things.length,x:0,y:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,way:1,hunts:false,ends:0,born:0,...t});
  return g;
}
function go(g,n,input=0){
  const events=[];
  for(let i=0;i<n;i++)tick(g,typeof input==='function'?input(g):input,(type,x)=>events.push([type,x]));
  events.of=type=>events.filter(e=>e[0]===type);
  return events;
}
const chaser=t=>g=>{
  const dx=t.x-g.p.x,dy=t.y-g.p.y;
  let best=1;
  for(let k=1;k<=DIRS;k++)if(heading[k][0]*dx+heading[k][1]*dy>heading[best][0]*dx+heading[best][1]*dy)best=k;
  return best;
};

test('Inputs are 64 directions or a rest',()=>{
  for(const k of [0,1,64])assert.ok(validInput(k));
  for(const k of [-1,65,1.5,'1',null,NaN])assert.ok(!validInput(k));
  assert.deepEqual(heading[1],[1,0]);
  assert.deepEqual(heading[17],[0,1]);
});
test('The same seed and inputs give the same run, and other seeds give other worlds',()=>{
  const inputs=[],a=create(77),steer=pilot({pace:10});
  for(let i=0;i<4000;i++){const k=steer(a);inputs.push(k);tick(a,k);}
  const b=create(77);
  for(const k of inputs)tick(b,k);
  assert.deepEqual(b.p,a.p);
  assert.deepEqual(b.ate,a.ate);
  assert.deepEqual(b.things,a.things);
  const map=seed=>create(seed).things.map(t=>Math.round(t.x)+','+Math.round(t.y)).slice(8).join();
  assert.equal(new Set([1,2,3,4,5,6].map(map)).size,6);
});
test('A run starts safely, with coins in reach and nothing on top of the slop',()=>{
  for(let seed=0;seed<60;seed++){
    const g=create(seed*7919),near=g.things.filter(t=>Math.hypot(t.x,t.y)<5);
    assert.ok(near.filter(t=>t.kind===COIN).length>=8);
    for(const t of g.things)if(t.kind!==COIN)assert.ok(Math.hypot(t.x,t.y)>t.r+6,'too close: '+kinds[t.kind].id);
    assert.ok(g.things.some(t=>t.kind===SLIME));
  }
});
test('Smaller things are food, bigger ones block the way',()=>{
  const g=stage(3,{kind:CHEST,x:6,r:2.5},{kind:HOUSE,x:30,r:10,solid:true}),events=go(g,180,EAST);
  assert.equal(g.ate.chest,1);
  assert.equal(events.of('eat').length,1);
  assert.ok(g.p.r>3);
  assert.equal(g.ate.house,undefined);
  assert.ok(g.p.x<30&&g.p.x>12,'stopped at the wall');
});
test('Hunters warn, chase and knock pieces off, which can be eaten again',()=>{
  const g=stage(3,{kind:KNIGHT,x:16,r:4,hunts:true}),types=[];
  const events=go(g,300);
  for(const [type] of events)if(!types.includes(type))types.push(type);
  assert.deepEqual(types.slice(0,3),['spot','windup','hurt']);
  assert.equal(g.hits,1);
  const low=g.p.m;
  assert.ok(low<9&&low>9*.8);
  const globs=g.things.filter(t=>t.kind===GLOB);
  assert.equal(globs.length,7);
  assert.ok(globs.reduce((n,t)=>n+t.worth,0)<9-low);
  // However many hits, a slop never dies or shrinks to nothing.
  const tiny=stage(1,{kind:SLIME,x:3,r:1.5,hunts:true});
  go(tiny,4000);
  assert.ok(tiny.hits>1&&tiny.p.r>=.9&&!tiny.over);
});
test('A hunter can be outrun',()=>{
  const g=stage(3,{kind:KNIGHT,x:-14,r:4,hunts:true});
  go(g,900,EAST);
  assert.equal(g.hits,0);
});
test('Nothing far beyond the slop\'s own size hunts it',()=>{
  const g=stage(1,{kind:KNIGHT,x:6,r:4,hunts:true});
  assert.equal(go(g,400).of('spot').length,0);
});
test('Relics: blades cut things down, boots leap, mail protects, mana pulls and sauce speeds up',()=>{
  const fang=stage(3,{kind:KNIGHT,x:8,r:4.1});
  fang.powers.fang=POWER;
  assert.ok(go(fang,400).of('cut').length>=2);
  assert.equal(fang.ate.knight,1);

  const boots=stage(3,{kind:HOUSE,x:9,r:3.5});
  boots.powers.boots=POWER;
  const leaps=go(boots,LEAP*3,EAST);
  assert.ok(leaps.of('leap').length>=1&&leaps.of('land').length===0||leaps.of('leap').length>=2);
  assert.ok(boots.p.x>14,'over the house');

  const mirror=stage(3,{kind:KNIGHT,x:12,r:5,hunts:true});
  mirror.powers.mirror=POWER;
  assert.ok(go(mirror,400).of('clang').length);
  assert.equal(mirror.hits,0);

  const tap=stage(3,{kind:CHEST,x:15,r:2});
  tap.powers.tap=POWER;
  go(tap,200);
  assert.equal(tap.ate.chest,1);

  const walk=stage(3),run=stage(3);
  run.powers.sauce=POWER;
  go(walk,100,EAST);go(run,100,EAST);
  assert.ok(run.p.x>walk.p.x*1.35);
  go(run,POWER);
  assert.deepEqual(run.powers,{});
});
test('The first two relics are the fangs and the boots',()=>{
  for(let seed=1;seed<9;seed++){
    const g=create(seed),seen=[];
    while(seen.length<2){
      g.things=g.things.filter(t=>t.kind===RELIC);
      tick(g,0);
      const t=g.things.find(t=>t.kind===RELIC&&!seen.includes(t.relic));
      if(t)seen.push(t.relic);
    }
    assert.deepEqual(seen.toSorted(),['boots','fang']);
    assert.ok(relics[seen[0]]);
  }
});
test('The King arrives, can be outgrown but not whittled away, and brings down the moon',()=>{
  const g=stage(24),events=go(g,5);
  assert.equal(events.of('king').length,1);
  const king=g.king;
  assert.ok(!canEat(g,king));
  g.powers.fang=1e6;g.powers.mirror=1e6;
  king.x=g.p.x+50;king.y=g.p.y;
  go(g,900,chaser(king));
  assert.ok(king.r>=36&&!g.kingEaten);
  assert.equal(g.hits,0);
  Object.assign(g.p,{r:44,m:44*44});
  assert.equal(go(g,900,chaser(king)).of('feast').length,1);
  assert.equal(g.ate.king,1);
  Object.assign(g.p,{r:37,m:37*37});
  assert.ok(37*37+42*42*kinds[KING].gain>62*62,'the smallest eater of the King can eat the moon');
  Object.assign(g.p,{r:63,m:63*63});
  go(g,900);
  assert.equal(g.over,'moon');
  assert.equal(g.ate.moon,1);
  assert.ok(g.time<MOONFALL);
});
test('The moon ends every run at three minutes',()=>{
  const g=stage(5);
  g.time=MOONFALL-600;
  const events=go(g,700);
  assert.equal(g.over,'flat');
  assert.ok(Math.abs(g.time-MOONFALL)<2);
  assert.deepEqual(events.of('over'),[['over','flat']]);
  const {time}=g;
  tick(g,1);
  assert.equal(g.time,time);
  assert.equal(kinds[MOON].id,'moon');
  assert.equal(kinds[KING].id,'king');
});
test('The whole screen is filled in, and there is always something to eat',()=>{
  const g=create(12),steer=pilot({pace:10});
  let hungry=0;
  while(!g.over){
    tick(g,steer(g));
    if(g.time%60===0){
      const seen=g.things.filter(t=>Math.abs(t.x-g.p.x)<WIDE*g.p.r&&Math.abs(t.y-g.p.y)<TALL*g.p.r);
      if(!seen.some(t=>canEat(g,t)))hungry++;
      assert.ok(g.things.length<900,g.things.length+' things');
    }
  }
  assert.ok(hungry<3,hungry+' hungry seconds');
});
