import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,order,lookAt,toughness,tiltOf,aimOf,kinds,kingAction,kingSize,shelter,COIN,CHEST,KNIGHT,TREE,HOUSE,MOUNTAIN,KING,RELIC,GLOB,LEVEL,HEALTH,SPARED,SPOILS,POWER,COOL,HOT,FLIGHT} from '../public/world.mjs';
import {Round,pack,snapshot} from '../public/link.mjs';
import {pilot} from '../public/pilot.mjs';
import {Crowd} from '../tools/crowd.mjs';

const place=(b,o)=>Object.assign(b,{vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,hp:HEALTH},o,{m:o.r**2,top:o.r,tier:kinds.findLastIndex(k=>k.r<o.r)});
// Some blobs on an empty stage. The first one looks east and shoots.
function range(blobs,...things){
  const g=create(5,blobs.map((_,i)=>({seat:i*4,name:'B'+i}))),heard=[];
  g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};
  blobs.forEach((b,i)=>place(g.blobs[i],{x:0,y:0,...b}));
  for(const t of things){
    const id=1000+g.things.length;
    g.things.push({id,key:-id,x:0,y:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,way:1,hunts:false,ends:0,lands:0,born:0,prey:null,dent:0,hidden:0,dead:false,...t});
  }
  g.go=(n,k)=>{for(let i=0;i<n;i++)tick(g,k,(type,x,p,s)=>heard.push([type,x,p,s]));return heard;};
  g.of=type=>heard.filter(e=>e[0]===type);
  // Straight at a point that is `far` away and `high` up.
  g.at=(far,high=1.15*g.p.r)=>order(0,0,tiltOf(Math.atan2(high-1.15*g.p.r,far)),true);
  return g;
}
test('What is shot down is eaten from afar, and only what a shot really meets',()=>{
  const g=range([{r:1}],{kind:COIN,x:9,r:.5},{kind:COIN,x:9,y:4,r:.5});
  g.go(1,g.at(9,.7));g.go(20,0);
  assert.equal(g.of('hit').length,1);
  assert.deepEqual(g.of('eat').map(e=>e[1].x),[9]);
  assert.equal(g.p.ate.coin,1);
  assert.ok(g.p.m>1&&g.p.x===0);
  // Above it, under it, and beyond the end of the barrel's reach.
  for(const [x,high] of [[9,4],[9,-3],[20,1.1]]){
    const h=range([{r:1}],{kind:COIN,x,r:.5});
    h.go(1,h.at(x,high));h.go(40,0);
    assert.equal(h.of('hit').length,0,x+' '+high);
    assert.equal(h.shots.length,0);
  }
  // The one in front catches it, and a relic never does.
  const wall=range([{r:1}],{kind:RELIC,relic:'boots',x:3,r:.8},{kind:HOUSE,x:9,r:3},{kind:COIN,x:14,r:.5});
  wall.go(1,wall.at(14));wall.go(20,0);
  assert.deepEqual(wall.of('hit').map(e=>e[1].kind),[HOUSE]);
});
test('Big things take many shots, and more the bigger they are',()=>{
  const shots=[.4,.8,1,1.5,2].map(k=>{
    const g=range([{r:2}],{kind:TREE,x:12,r:2*k});
    for(let i=0;i<900&&!g.p.ate.tree;i++)g.go(1,g.at(12));
    assert.equal(g.p.ate.tree,1);
    assert.equal(g.of('hit').length,Math.ceil(toughness({r:2},{r:2*k})-.01),'size '+k);
    return g.of('hit').length;
  });
  assert.deepEqual(shots,shots.toSorted((a,b)=>a-b));
  assert.equal(shots[0],1);assert.ok(shots[4]>25);
  // A sleeping hunter wakes up when it is shot.
  const g=range([{r:3}],{kind:KNIGHT,x:30,r:4,hunts:true});
  g.go(1,g.at(30));g.go(20,0);
  assert.equal(g.things[0].prey,g.p);
});
test('Twelve good hits splat a rival: it loses slop, wears a bubble, and is never out of the game',()=>{
  const g=range([{r:3},{r:3,x:20}]),[a,b]=g.blobs;
  let n=0;
  while(!g.of('splat').length&&n++<300)g.go(1,g.at(20,3));
  assert.equal(g.of('sting').length,12);
  assert.deepEqual(g.of('splat').map(e=>[e[1],e[2]]),[[a,b]]);
  // What the rival loses is what the shooter gets, and the pieces are for whoever comes first.
  assert.ok(b.m<9&&b.m>9*.8&&Math.abs(a.m-9-(9-b.m)*SPOILS)<1e-9);
  assert.deepEqual([a.splats,b.hits,b.hp],[1,1,HEALTH]);
  assert.ok(shelter(b)>SPARED-3&&g.things.some(t=>t.kind===GLOB));
  // Shots don't get through a bubble.
  const {m}=b;
  b.x=20;b.y=0;b.vx=b.vy=0;
  g.things=[];g.go(60,g.at(20,3));
  assert.ok(g.of('block').length>2);
  assert.deepEqual([b.m,b.hp],[m,HEALTH]);
  // Health comes back after a while in peace.
  const h=range([{r:3},{r:3,x:20}]),c=h.blobs[1];
  h.go(1,h.at(20,3));h.go(30,0);
  assert.ok(c.hp<HEALTH);
  h.go(240,0);
  assert.equal(c.hp,HEALTH);
});
test('The small hurt the big, only less, and whoever shoots leaves the bubble',()=>{
  const hits=(r,s)=>{
    const g=range([{r},{r:s,x:5*r+s}]);
    for(let n=0;n<900&&!g.of('splat').length;n++)g.go(1,g.at(5*r+s,s*.7));
    return g.of('sting').length;
  };
  const [up,even,down]=[hits(2,6),hits(4,4),hits(6,3)];
  assert.ok(up>even&&even>down&&up<=24&&down>=6,[up,even,down].join());
  const g=range([{r:3,spared:400,safe:100},{r:3,x:20}]);
  g.go(1,g.at(20,3));
  assert.ok(shelter(g.p)>300,'firing alone is fine');
  g.go(20,0);
  assert.equal(shelter(g.p),0);
});
test('Hot Sauce fires twice as fast, and Mirror Mail sends shots back',()=>{
  const count=powers=>{const g=range([{r:2}]);Object.assign(g.p.powers,powers);g.go(120,g.at(30,9));return g.of('shoot').length;};
  assert.equal(count({}),120/COOL);
  assert.equal(count({sauce:POWER}),120/HOT);
  assert.equal(count({boots:POWER,mirror:POWER}),120/COOL);
  const g=range([{r:3},{r:3,x:20}]),[a,b]=g.blobs;
  b.powers.mirror=POWER;
  g.go(1,g.at(20,3.4));g.go(FLIGHT*2,0);
  assert.equal(b.hp,HEALTH);
  assert.ok(a.hp<HEALTH,'it comes home');
  assert.deepEqual(g.of('sting').map(e=>e[1]),[b]);
});
test('Shots never shrink the King, and one is the bite once I am bigger',()=>{
  const g=range([{r:26}],{kind:KING,x:160,r:kinds[KING].r}),{r}=g.things[0];
  // As small as shots could ever make him, and as filling as he was.
  assert.ok(Math.abs(r-42*.74)<1e-9&&Math.abs(r*r*kinds[KING].gain-42*42*.5)<1e-9);
  assert.equal(kingAction(g),'');
  g.king=g.things[0];g.kingCame=true;
  for(let i=0;i<600;i++){
    Object.assign(g.king,{mode:'stun',wait:9,x:160,y:0});
    g.time=2000;g.go(1,g.at(160,40));
  }
  assert.ok(g.of('hit').length>40);
  assert.equal(g.king.r,r);
  assert.equal(kingAction(g),'grow');
  assert.ok(!g.p.bit&&g.p.hits===0);
  place(g.p,{x:0,y:0,r});
  assert.equal(kingAction(g),'grow','matching him is not enough');
  place(g.p,{x:0,y:0,r:33});
  assert.equal(kingAction(g),'bite');
  const {m}=g.p;
  g.go(1,g.at(160,40));g.go(FLIGHT,0);
  assert.ok(g.p.bit&&g.of('feast').length===1);
  assert.ok(Math.abs(g.p.m-m-882)<1e-6);
  assert.equal(kingAction(g),'done','even when the King disappears');
});
test('A rival bite makes the King smaller for everyone, including for a player joining mid-fight',()=>{
  const g=range([{r:28},{r:44,x:800}],{kind:KING,x:160,r:kinds[KING].r});
  g.king=g.things[0];g.kingCame=true;
  const client=()=>new Round({seed:g.seed,crew:[{seat:0},{seat:4}],you:0,now:snapshot(g,g.p)},()=>{});
  const sync=(c,known,e)=>c.apply(JSON.parse(JSON.stringify({...pack(g,g.p,known),a:0,e})));
  const c=client(),known=new Set();
  sync(c,known);
  assert.equal(kingAction(c.g),'grow');
  g.bites++;g.blobs[1].bit=true;g.king.r=kingSize(g);
  sync(c,known,[['feast',1,0]]);
  assert.equal(kingAction(c.g),'bite');
  const late=client();
  sync(late,new Set());
  assert.equal(kingAction(late.g),'bite');
  // Both comparisons look like a tie in metres. Only the real radii decide.
  for(const delta of [-1e-7,1e-7]){
    place(g.p,{r:g.king.r+delta});
    sync(c,known);
    assert.equal(kingAction(c.g),delta>0?'bite':'grow');
  }
  sync(c,known,[['moon',g.time+900]]);
  assert.equal(kingAction(c.g),'bite','the last call still leaves time for a bite');
  c.g.over='moon';
  assert.equal(kingAction(c.g),'');
});
test('Hopping dodges a jump at you, and boots turn it into a leap',()=>{
  const lunge=k=>{const g=range([{r:3}],{kind:KNIGHT,x:7.4,r:4,hunts:true,mode:'lunge',wait:24,vx:-.6});g.things[0].prey=g.p;g.go(24,k);return g.p.hits;};
  assert.equal(lunge(0),1);
  assert.equal(lunge(order(0,0,LEVEL,false,true)),0);
  const high=powers=>{const g=range([{r:3}]);Object.assign(g.p.powers,powers);let top=0;for(let i=0;i<40;i++){g.go(1,order(1,0,LEVEL,false,true));top=Math.max(top,g.p.z);}return [top,g.p.x];};
  const [low,near]=high({}),[top,far]=high({boots:POWER});
  assert.ok(low>2&&top>2*low&&far>near*1.3);
});
test('The crosshair says what a shot would hit',()=>{
  const g=range([{r:3},{r:3,x:20}],{kind:CHEST,x:10,r:1.5});
  const look=(far,high,aim=0)=>lookAt(g,g.p,aim,tiltOf(Math.atan2(high-1.15*3,far)));
  assert.equal(look(10,1).hit.kind,CHEST);
  assert.ok(look(20,3.6).blob);
  assert.equal(look(20,3.6).hit,g.blobs[1]);
  assert.equal(look(20,3.6,aimOf(Math.PI)),null);
  assert.equal(look(3,0),null,'just the ground');
});
test('Over the line: my shots count on the server, everyone sees who shoots, and all hear of a splat',()=>{
  const c=new Crowd(),all=['a','b','d'].map((id,i)=>c.person(id,{lag:40+20*i,jitter:15}));
  for(const me of all)me.play();
  c.run(400);
  const {g}=all[0].session.room,[p,q,far]=all.map(me=>me.session.blob);
  g.things=[];g.plans={size:0,get:()=>[]};
  g.blobs.forEach((b,i)=>{place(b,{x:3000+i*300,y:0,r:3});b.brain&&=()=>0;});
  for(const me of all)me.steer=()=>0;
  place(p,{x:0,y:0,r:3});place(q,{x:20,y:0,r:3});place(far,{x:10,y:14,r:3});
  c.run(500);
  for(const me of all)me.events.length=0;
  let seen=0,shown=1;
  all[0].steer=()=>order(0,0,tiltOf(Math.atan2(2-3.45,20)),true);
  c.run(3600,()=>{
    if(all[2].round.g.shots.some(s=>s.by.i===p.i))seen++;
    shown=Math.min(shown,all[2].round.g.blobs[q.i].hp/HEALTH);
  });
  assert.ok(seen>60,'a stranger sees the shots fly: '+seen);
  assert.ok(shown<.6,'and the health go');
  for(const me of all){
    assert.deepEqual(me.events.filter(e=>e[0]==='splat').map(e=>[e[1].i,e[2].i]),[[p.i,q.i]],me.id);
    assert.equal(me.round.g.blobs[p.i].splats,1);
  }
  const hurt=all[1].events.filter(e=>e[0]==='sting'&&!e[3]);
  assert.equal(hurt.length,12);
  assert.ok(hurt.every(e=>e[1].i===p.i&&e[2].i===q.i));
  assert.equal(all[2].events.filter(e=>e[0]==='sting'&&!e[3]).length,0,'none of their business');
  assert.ok(q.m<9&&Math.abs(all[1].round.g.p.m-q.m)<.2);
  // Food that I shoot is gone at once, and mine soon after.
  c.run(4000);
  all[0].steer=()=>0;
  c.run(400);
  const me=all[0],coin={key:77,id:7e6,kind:COIN,x:p.x+12,y:p.y,r:1.4,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,way:1,hunts:false,ends:0,lands:0,born:0,
    prey:null,dent:0,hidden:0,dead:false,rare:-1,still:true,stirred:true,relic:'',worth:0,royal:false,eye:null,asleep:0};
  q.x=900;
  c.run(300);
  for(const w of [g,me.round.g])w.things.push({...coin});
  const {m}=p;
  me.events.length=0;
  let fired=false;
  me.steer=()=>{const k=fired?0:order(0,0,tiltOf(Math.atan2(1.5-3.45,12)),true);fired=true;return k;};
  let popped=0,eaten=0,n=0;
  c.run(1200,()=>{n++;if(!popped&&me.events.some(e=>e[0]==='pop'))popped=n;if(!eaten&&me.events.some(e=>e[0]==='eat'))eaten=n;});
  assert.ok(popped&&eaten>popped,popped+' then '+eaten);
  assert.ok(p.m>m&&Math.abs(me.round.g.p.m-p.m)<.05);
});
test('Computer blobs shoot straight enough to be a match, and a pilot that may not shoot never does',()=>{
  const g=range([{r:3},{r:3,x:20,y:8}]);
  const steer=pilot({pace:20,aim:.5,nerve:1,random:()=>.5});
  g.go(500,0);
  for(let i=0;i<900;i++){g.blobs[1].x=20;g.blobs[1].y=8;g.p.x=g.p.y=0;g.things=[];g.go(1,steer(g));}
  assert.ok(g.of('splat').length>=1);
  const calm=range([{r:3},{r:3,x:20}]),quiet=pilot({pace:5,aim:0});
  for(let i=0;i<300;i++)calm.go(1,quiet(calm));
  assert.equal(calm.of('shoot').length,0);
});
