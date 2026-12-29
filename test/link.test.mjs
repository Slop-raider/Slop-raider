import test from 'node:test';
import assert from 'node:assert/strict';
import {Hall,plainName} from '../hall.mjs';
import {FILL,CROWD} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {steer} from '../public/bot.mjs';

// A real hall, a real client, and a line with a delay in both directions.
function online({delay=60,warm=300,random}={}){
  const hall=new Hall({warm,random}),post=[],me={now:1000,hall,ends:[],off:0};
  const later=f=>post.push([me.now+delay,f]);
  const s=me.s={name:'ME',id:'me',send(m){const text=JSON.stringify(m);later(()=>hear(JSON.parse(text)));}};
  s.all=s.send;
  const island=me.island=new Island(m=>later(()=>assert.ok(!s.arena||s.arena.input(s,m))));
  function hear(m){
    if(m.t==='start'||m.t==='watch'||m.t==='sync')island.load(m);
    else if(m.t==='end'){me.ends.push(m);island.me=null;island.you=0;}
    else if(!m.t)island.apply(m);
  }
  me.run=(frames,want)=>{
    for(let f=0;f<frames;f++){
      me.now+=1000/60;
      while(post.length&&post[0][0]<=me.now)post.shift()[1]();
      hall.tick(me.now);
      if(f%2===0&&island.me&&want)island.step(want());
      if(island.owner){island.frame(1/60);me.off=Math.max(me.off,Math.hypot(...island.off));}
    }
  };
  return me;
}
test('the browser walks ahead without ever being put right, and sees the same island',()=>{
  // Repeat a run with crown transfers and constant walking speed. Random Hot
  // Sauce requires a correction when the first speed change reaches the client.
  let seed=30; // In this one a ghost haunts the walker for a while, too.
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const me=online({random}),mind={wary:.9,greed:10,nasty:.2,shake:.05,plan:null,next:0,chase:null};
  me.hall.play(me.s);
  for(let i=0;i<20;i++){
    me.run(180,()=>me.s.blob?steer(me.s.arena.world,me.s.blob,mind):0);
    if(!me.s.blob)me.hall.play(me.s);
  }
  assert.ok(me.off<.05,'corrected by '+me.off);
  const {world}=me.s.arena;
  // Hold the world still until all news has arrived.
  me.s.arena.flush();
  const tick=me.hall.tick;me.hall.tick=()=>{};me.run(20);me.hall.tick=tick;
  assert.deepEqual(me.island.owner,world.owner);
  assert.equal(me.island.crown,world.crown?.id||0);
  assert.equal(me.island.kingAt,world.kingAt);
  assert.deepEqual([...me.island.players.keys()].sort(),[...world.players.keys()].sort());
  assert.deepEqual([...me.island.items.keys()].sort(),[...world.items.keys()].sort());
  for(const p of world.players.values())assert.equal(me.island.land[p.id],p.land);
});
test('nobody walks faster than time, and nonsense is refused',()=>{
  const {hall,s,run}=online();
  hall.play(s);
  const {arena}=s;
  s.blob.spared=1e9;arena.world.kingAt=1e9;
  for(const bad of [[1.5,1],[1,316],[1,'x'],[1,1.5],[1,...Array(121).fill(0)]])assert.equal(arena.input(s,bad),false);
  let sent=0;const from=arena.world.time;
  for(let i=0;i<40;i++){arena.input(s,[sent+1,...Array(30).fill(0)]);sent+=30;run(20);}
  assert.ok(s.steps<=arena.world.time-from+9,s.steps+' steps');
});
test('somebody who falls silent walks home, and leaves after a while',()=>{
  const me=online();
  me.hall.play(me.s);
  me.s.blob.spared=1e9;
  me.run(60*8,()=>me.s.blob.dir);
  me.run(60*30);
  assert.equal(me.s.blob,null);
  assert.equal(me.ends.at(-1).how,'away');
  assert.ok(me.s.arena,'still watching');
});
test('a slow line skips the news and gets the whole picture afterwards',()=>{
  const me=online({delay:0});
  me.hall.watch(me.s);me.run(30);
  me.s.backlog=()=>100000;me.run(200);
  me.s.backlog=()=>0;me.run(30);
  me.s.arena.flush();me.now+=1;
  const tick=me.hall.tick;me.hall.tick=()=>{};me.run(5);me.hall.tick=tick;
  assert.deepEqual(me.island.owner,me.s.arena.world.owner);
});
test('people meet: one island until it is full, friends together, bots make room',()=>{
  const hall=new Hall({warm:0}),guest=i=>{const s={name:'G'+i,id:'g'+i,send(m){s.last=m;},all(){}};return s;};
  const all=Array.from({length:CROWD+4},(_,i)=>guest(i));
  all.forEach((s,i)=>{hall.host(s,'code'+String(i).padStart(3,'0'));hall.play(s);});
  assert.equal(hall.arenas.size,2);assert.equal(hall.players,CROWD+4);
  assert.equal(all[0].arena.people.length,CROWD);
  hall.rest(all[0]);
  const friend=guest(99);hall.play(friend,'code'+String(CROWD+1).padStart(3,'0'));
  assert.equal(friend.arena,all[CROWD+1].arena);
  assert.ok(all[CROWD].arena.world.players.size>=FILL);
  for(const s of [...all,friend])hall.drop(s);
  assert.equal(hall.players,0);
  hall.tick(5000);hall.tick(5100);
  assert.equal(hall.arenas.size,1);
});
test("today's best is kept by player, and starts again tomorrow",t=>{
  const hall=new Hall({warm:0});
  hall.tick(1000);
  hall.remember({id:'a',name:'ANN'},12.3);hall.remember({id:'b',name:'BOB'},20);hall.remember({id:'a',name:'ANN'},4);hall.remember({name:'NOBODY'},90);
  assert.deepEqual(hall.list,[['BOB',20],['ANN',12.3]]);
  hall.rename('a','EVE');
  assert.deepEqual(hall.list[1],['EVE',12.3]);
  const tomorrow=Date.now()+864e5;
  t.mock.method(Date,'now',()=>tomorrow);
  hall.tick(1010);
  assert.deepEqual(hall.list,[]);
  assert.equal(plainName('  Zoë <b>★ '),'ZOE B');assert.equal(plainName('★'),'GUEST');
});
