import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,validInput,order,aimOf,tiltOf,angleOf,slopeOf,lookAt,toughness,LIMIT,TILTS,LEVEL,HEALTH,SPARED,heading,canEat,canBite,ranking,kinds,relics,DIRS,LEAP,POWER,MOONFALL,SEATS,WIDE,TALL,
  COIN,SLIME,CHEST,KNIGHT,HOUSE,KING,MOON,RELIC,GLOB} from '../public/world.mjs';
import {pilot,computers,temper} from '../public/pilot.mjs';

const EAST=1;
// An empty stage for one actor at a time.
function stage(r,...things){
  const g=create(5);
  g.things=[];g.live.clear();
  g.plans={size:0,get:()=>[]};
  Object.assign(g.p,{x:0,y:0,r,m:r*r,relicAt:1e9,top:r,tier:kinds.findLastIndex(k=>k.r<r)});
  for(const t of things){
    const id=1000+g.things.length;
    g.things.push({id,key:-id,x:0,y:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,way:1,hunts:false,ends:0,born:0,prey:null,...t});
  }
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

test('One number holds everything that two hands do in a tick',()=>{
  const all=order(DIRS,DIRS-1,TILTS-1,true,true);
  assert.equal(all,LIMIT-1);
  for(const k of [0,1,DIRS,all])assert.ok(validInput(k));
  for(const k of [-1,LIMIT,1.5,'1',null,NaN])assert.ok(!validInput(k));
  assert.deepEqual(heading[1],[1,0]);
  assert.deepEqual(heading[1+DIRS/4],[0,1]);
  const g=stage(1);
  tick(g,order(1+DIRS/4,300,200,true,false));
  assert.deepEqual([g.p.way,g.p.aim,g.p.tilt,g.shots.length],[1+DIRS/4,300,200,1]);
  tick(g,1);
  assert.deepEqual([g.p.way,g.p.aim,g.p.tilt],[1,300,200],'only walking leaves the eyes alone');
  for(let a=-7;a<7;a+=.1)assert.ok(Math.abs(Math.sin((angleOf(aimOf(a))-a)/2))<.0016);
  for(let a=-1.3;a<1.3;a+=.1)assert.ok(Math.abs(slopeOf(tiltOf(a))-a)<.006);
});
test('The same seed and inputs give the same run, and other seeds give other worlds',()=>{
  const inputs=[],a=create(77),steer=pilot({pace:10});
  for(let i=0;i<4000;i++){const k=steer(a);inputs.push(k);tick(a,k);}
  const b=create(77);
  for(const k of inputs)tick(b,k);
  for(const key of ['x','y','m','top','hits','ate'])assert.deepEqual(b.p[key],a.p[key]);
  assert.deepEqual(b.things.map(t=>[t.key,t.x,t.y,t.r]),a.things.map(t=>[t.key,t.x,t.y,t.r]));
  const map=seed=>create(seed).things.map(t=>Math.round(t.x)+','+Math.round(t.y)).slice(8).join();
  assert.equal(new Set([1,2,3,4,5,6].map(map)).size,6);
});
test('Everyone starts safely, with coins in reach and rivals in sight',()=>{
  for(let seed=0;seed<30;seed++){
    const g=create(seed*7919,Array.from({length:SEATS},(_,seat)=>({seat})));
    for(const p of g.blobs){
      const far=t=>Math.hypot(t.x-p.x,t.y-p.y);
      assert.ok(g.things.filter(t=>t.kind===COIN&&far(t)<5).length>=8);
      for(const t of g.things)if(t.kind!==COIN)assert.ok(far(t)>t.r+6,'too close: '+kinds[t.kind].id);
      assert.ok(g.blobs.filter(b=>b!==p&&far(b)<TALL).length>=2);
    }
    assert.ok(g.things.some(t=>t.kind===SLIME));
  }
});
test('Smaller things are food, bigger ones block the way',()=>{
  const g=stage(3,{kind:CHEST,x:6,r:2.5},{kind:HOUSE,x:30,r:10,solid:true}),events=go(g,180,EAST);
  assert.equal(g.p.ate.chest,1);
  assert.equal(events.of('eat').length,1);
  assert.ok(g.p.r>3);
  assert.equal(g.p.ate.house,undefined);
  assert.ok(g.p.x<30&&g.p.x>12,'stopped at the wall');
});
test('Hunters warn, chase and knock pieces off, which can be eaten again',()=>{
  const g=stage(3,{kind:KNIGHT,x:16,r:4,hunts:true}),types=[];
  const events=go(g,300);
  for(const [type] of events)if(!types.includes(type))types.push(type);
  assert.deepEqual(types.slice(0,3),['spot','windup','hurt']);
  assert.equal(g.p.hits,1);
  const low=g.p.m;
  assert.ok(low<9&&low>9*.8);
  const globs=g.things.filter(t=>t.kind===GLOB);
  assert.equal(globs.length,7);
  assert.ok(globs.reduce((n,t)=>n+t.worth,0)<9-low);
  // However many hits, a slop never dies or shrinks to nothing.
  const tiny=stage(1,{kind:SLIME,x:3,r:1.5,hunts:true});
  go(tiny,4000);
  assert.ok(tiny.p.hits>1&&tiny.p.r>=.9&&!tiny.over);
});
test('A hunter can be outrun',()=>{
  const g=stage(3,{kind:KNIGHT,x:-14,r:4,hunts:true});
  go(g,900,EAST);
  assert.equal(g.p.hits,0);
});
test('Nothing far beyond the slop\'s own size hunts it',()=>{
  const g=stage(1,{kind:KNIGHT,x:6,r:4,hunts:true});
  assert.equal(go(g,400).of('spot').length,0);
});
test('At most one hunter chases a blob at a time',()=>{
  const g=stage(10,{kind:HOUSE,x:35,r:13,hunts:true},{kind:HOUSE,x:-35,r:13,hunts:true},{kind:HOUSE,y:35,r:13,hunts:true});
  const events=go(g,120);
  assert.equal(events.of('spot').length,1);
  assert.equal(g.p.chased,1);
});
test('Three relics with one job each: sauce only shoots faster, boots only leap, mail only bounces',()=>{
  const walk=stage(3),run=stage(3);
  run.p.powers.sauce=POWER;
  go(walk,100,EAST);go(run,100,EAST);
  assert.equal(run.p.x,walk.p.x,'no faster on foot');
  go(run,POWER);
  assert.deepEqual(run.p.powers,{});

  const boots=stage(3,{kind:HOUSE,x:9,r:3.5},{kind:KNIGHT,x:16,r:4.1},{kind:CHEST,x:28,y:4.9,r:1.5});
  boots.p.powers.boots=POWER;
  assert.ok(go(boots,LEAP*3,order(EAST,0,LEVEL,false,true)).of('leap').length>=2);
  assert.ok(boots.p.x>14,'over the house');
  assert.deepEqual(boots.things.slice(0,3).map(t=>[t.kind,t.mode]),[[HOUSE,'idle'],[KNIGHT,'idle'],[CHEST,'idle']],'landing does nothing to anyone');

  const mirror=stage(3,{kind:KNIGHT,x:12,r:5,hunts:true}),[knight]=mirror.things;
  mirror.p.powers.mirror=POWER;
  const heard=go(mirror,400);
  assert.ok(heard.of('clang').length);
  assert.deepEqual([mirror.p.hits,knight.r],[0,5],'it bounces off in one piece');
});
test('There are three relics, with names and labels of three words at most and colours of their own',()=>{
  assert.deepEqual(Object.keys(relics).toSorted(),['boots','mirror','sauce']);
  for(const {name,label} of Object.values(relics))for(const words of [name,label])assert.ok(words.split(' ').length<=3,words);
  assert.equal(new Set(Object.values(relics).map(r=>r.color)).size,3);
  // Every three on offer are one of each, from the first one on.
  const firsts=new Set();
  for(let seed=1;seed<13;seed++){
    const g=create(seed),seen=[];
    g.p.relicAt=60;
    while(seen.length<6)tick(g,0,(type,t,p)=>{if(type==='offer'&&p===g.p){seen.push(t.relic);p.relicAt=g.time+9;}});
    for(const three of [seen.slice(0,3),seen.slice(3)])assert.deepEqual(three.toSorted(),['boots','mirror','sauce']);
    firsts.add(seen[0]);
  }
  assert.equal(firsts.size,3);
});
test('The King arrives, can be outgrown but not whittled away, and brings down the moon',()=>{
  const g=stage(24);
  g.time=95*60;
  assert.equal(go(g,5).of('king').length,1);
  const king=g.king;
  assert.ok(!canEat(g.p,king));
  g.p.powers.mirror=1e6;
  king.x=g.p.x+50;king.y=g.p.y;
  go(g,900,chaser(king));
  assert.ok(king.r===42&&!g.p.bit);
  assert.equal(g.p.hits,0);
  Object.assign(g.p,{r:44,m:44*44});
  assert.equal(go(g,900,chaser(king)).of('feast').length,1);
  assert.equal(g.p.ate.king,1);
  go(g,900);
  assert.equal(g.over,'moon');
  assert.equal(g.p.ate.moon,1);
  assert.ok(g.time<MOONFALL);
});
// Two or more blobs on an empty stage.
function duel(...sizes){
  const g=stage(sizes[0]);
  sizes.slice(1).forEach((r,i)=>{
    const p=create(5,[{},{kind:'player'}]).blobs[1];
    g.blobs.push(Object.assign(p,{i:i+1,x:0,y:0,r,m:r*r,top:r,relicAt:1e9,near:null}));
  });
  return g;
}
test('Bigger blobs bite pieces off smaller ones, but never knock them out',()=>{
  const g=duel(5,3),[a,b]=g.blobs;
  b.x=9;
  const events=go(g,60,chaser(b));
  assert.equal(events.of('bite').length,1);
  assert.ok(b.m<9&&b.m>9*.8&&a.m>25);
  assert.equal(g.things.filter(t=>t.kind===GLOB).length+events.of('eat').length,7);
  assert.ok(!canBite(a,b),'left alone for a while');
  // Even a whole round of it leaves something to grow from.
  g.time=0;
  for(let i=0;i<9000;i++)tick(g,chaser(b)(g));
  assert.ok(b.hits>8&&b.r>=.9);
  const even=duel(5,4.8);
  even.blobs[1].x=7;
  assert.equal(go(even,120,EAST).of('bite').length,0,'nearly the same size');
  // Mirror mail protects, and nothing lets a small one bite a big one.
  const mail=duel(5,3);
  mail.blobs[1].x=9;mail.blobs[1].powers.mirror=POWER;
  assert.equal(go(mail,60,EAST).of('bite').length,0);
  for(const id in relics){
    const small=duel(5,3);
    small.blobs[1].x=9;small.blobs[1].powers[id]=POWER;
    go(small,60,EAST);
    assert.ok(small.blobs[0].hits===0&&small.blobs[0].m>=25,id);
  }
});
test('Everyone gets one bite of the same King, and the biggest blob eats the moon',()=>{
  const g=duel(46,38,33);
  g.blobs.forEach((p,i)=>p.x=i*900);
  g.time=95*60;
  go(g,2);
  const {king}=g,fed=[];
  assert.equal(g.things.filter(t=>t.kind===KING).length,1);
  for(const p of g.blobs){
    assert.ok(canEat(p,king),'the King is small enough by now');
    Object.assign(p,{x:king.x,y:king.y,near:null});
    const before=p.m;
    tick(g,0,(type,x,who)=>{if(type==='feast')fed.push(who);});
    assert.ok(p.bit&&p.m>before*1.2&&!canEat(p,king));
    for(const b of g.blobs)if(b.bit)b.x+=900;
  }
  assert.deepEqual(fed,g.blobs);
  assert.equal(g.king,null);
  const top=ranking(g)[0];
  go(g,800);
  assert.equal(g.over,'moon');
  assert.equal(g.champ,top);
  assert.deepEqual(g.blobs.map(p=>p.ate.moon||0),g.blobs.map(p=>+(p===top)));
});
test('Small blobs find more relics',()=>{
  const g=duel(12,3),found=[0,0];
  g.blobs.forEach(p=>p.relicAt=600);
  for(let i=0;i<9000;i++)tick(g,0,(type,x,p)=>{if(type==='offer')found[p.i]++;});
  assert.ok(found[1]>found[0]*1.5,found.join(' and '));
});
test('The moon ends every round at three minutes, however small everyone is',()=>{
  const g=stage(5);
  g.time=MOONFALL-600;
  g.kingCame=true;
  const events=go(g,700);
  assert.equal(g.over,'moon');
  assert.ok(Math.abs(g.time-MOONFALL)<2);
  assert.deepEqual(events.of('over'),[['over',g.p]]);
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
      if(!seen.some(t=>canEat(g.p,t)))hungry++;
    }
  }
  assert.ok(hungry<3,hungry+' hungry seconds');
});
test('A full world of eight stays cheap enough to run',()=>{
  const g=create(12,[{},...computers(7)].map((c,seat)=>({...c,seat})));
  for(const p of g.blobs)p.brain=temper();
  let most=0;
  while(!g.over){tick(g,g.p.brain(g,g.p));most=Math.max(most,g.things.length);}
  assert.ok(most<5000,most+' things');
  assert.ok(g.blobs.every(p=>Number.isFinite(p.x+p.y+p.m)&&p.r>=.9));
});
