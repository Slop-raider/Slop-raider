import test from 'node:test';
import assert from 'node:assert/strict';
import {World,HZ,KING,N,at} from '../public/world.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {play} from '../public/sound.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function setup(){
  const news=[],w=new World({random:dice(12),emit:(...e)=>news.push(e)});
  w.stock=()=>{};w.items.clear();w.volcanoAt=Infinity;
  function add(name,x){
    w.home=()=>[x,75];
    const p=w.enter({name,hat:5});
    p.spared=0;
    return p;
  }
  const a=add('ANN',40),b=add('BOB',75),c=add('CY',110);
  w.king={x:48,y:75,dir:0};
  w.claim(a,[at(48,75)],true);
  return {a,b,c,w,news,add};
}

test('one bounty per crowned splat, across a chain of steals, on the original clock',()=>{
  const {w,a,b,c,news}=setup();
  assert.equal(w.crown,a);
  assert.deepEqual([a.kings,a.coins,a.hat],[1,60,5]);
  assert.equal(w.kingAt,35*HZ);
  // A cut far away from the head.
  a.out=true;a.cells=[at(b.x,b.y)];w.trail[a.cells[0]]=1<<(a.id-1);
  w.tick();
  assert.equal(w.crown,b);
  assert.deepEqual([b.kings,b.kills,b.coins],[0,1,35]);
  assert.equal(a.end.crowned,true);
  w.splat(a,c,'cut'); // A second cut in the same tick.
  assert.equal(c.coins,0);
  // Count the splat separately from coins that may fall on the new land.
  w.put=()=>{};
  w.claim(c,[at(b.x,b.y)],true);
  assert.equal(w.crown,c);
  assert.deepEqual([c.kings,c.kills,c.coins,c.hat],[0,1,35,5]);
  while(w.time<35*HZ-1)w.tick();
  assert.equal(w.king,null);assert.equal(w.crown,c);
  w.tick();
  assert.ok(w.king);assert.equal(w.crown,null);
  assert.equal(c.hat,5);
  assert.deepEqual(news.filter(e=>e[0]==='crown').map(e=>e.slice(1,3)),[[a.id,0],[b.id,a.id],[c.id,b.id],[0,c.id]]);
  w.splat(c,null,'left');
  assert.equal(news.filter(e=>e[0]==='crown').length,4);
});

test('loss of the last patch transfers the crown, but a vacant seat or dead killer never inherits',()=>{
  for(const how of ['left','cut']){
    const {w,a,b,c,add}=setup();
    w.put=()=>{};
    w.claim(b,[...w.owner.keys()].filter(i=>w.owner[i]===a.id),false);
    assert.equal(a.end.how,'land');assert.equal(w.crown,b);assert.equal(b.coins,35);
    w.splat(c,null,'left');
    const replacement=add('DEE',110);
    w.splat(b,how==='left'?null:c,how);
    assert.equal(w.crown,null);
    assert.equal(add('EVE',75).id,b.id);
    assert.equal(replacement.coins,0);
    assert.equal(c.coins,0);
    w.time=KING.away-1;w.tick();
    assert.ok(w.king);assert.equal(w.crown,null);
  }
});

test('late viewers and slow lines see the right wearer, deadline and return',()=>{
  const arena=new Arena({random:dice(5)}),w=arena.world,[a,b,c]=w.alive;
  const client=new Island(()=>{}),messages=[];
  const hear=m=>{
    m=JSON.parse(JSON.stringify(m));
    if(m.t)client.load(m);else client.apply(m);
    messages.push(m);
  };
  const s={send:hear,all:hear,backlog:()=>s.slow?100000:0};
  const cell=w.owner.findIndex((o,i)=>!o&&i>at(50,75));
  w.king={x:cell%N,y:Math.floor(cell/N),dir:0};
  w.claim(a,[cell],true);
  arena.watch(s);
  assert.equal(client.crown,a.id);assert.equal(client.kingAt,w.kingAt);
  w.splat(a,b,'cut');arena.flush();
  assert.equal(client.crown,b.id);
  s.slow=true;w.splat(b,c,'cut');arena.flush();
  s.slow=false;arena.flush();
  assert.equal(messages.at(-1).t,'sync');
  assert.equal(client.crown,c.id);assert.equal(client.kingAt,w.kingAt);
  w.time=w.kingAt;w.reign();arena.flush();
  assert.equal(client.crown,0);assert.ok(client.king);
});

test('bots favor the crown but respect shields and the beginner grace period',()=>{
  const {w,a}=setup();
  w.random=()=>.1;
  w.home=()=>[50,73];
  const bot=w.enter(newBot([],w.random));
  bot.mind.nasty=.2;
  a.out=true;a.points=[[48,75]];
  steer(w,bot);assert.equal(bot.mind.chase,null);
  w.time=26*HZ;a.bubble=w.time+10;
  steer(w,bot);assert.equal(bot.mind.chase,null);
  w.time+=11;
  steer(w,bot);assert.equal(bot.mind.chase.v,a);
});

async function pageWithHat(t,width,height){
  const page=await open({width,height,random:dice(30),warm:0,storage:{
    slopraider_loops_v1:true,slopraider_hats_v1:{coins:0,owned:[5],hat:5},
    slopraider_dare_v1:{day:Math.floor(Date.now()/864e5),count:99}}});
  t.after(()=>page.close());
  const [arena]=page.hall.arenas,w=arena.world;
  for(const p of w.alive)w.splat(p,null,'left');
  arena.bot=()=>{};w.home=()=>[75,75];w.stock=()=>{};w.volcanoAt=Infinity;
  for(const item of w.items.values())w.emit('loot',item.id,0,item.kind,'');
  w.items.clear();
  await page.join();
  const me=arena.people[0].blob;
  me.dir=0;me.spared=1e9;
  return {page,arena,w,me};
}

test('a real loop draws a bow on the winning trip, then the whistle springs the equipped hat back',async t=>{
  const toot=t.mock.method(play,'toot'),whistle=t.mock.method(play,'whistle');
  const {page,arena,w,me}=await pageWithHat(t,390,844);
  w.king={x:81,y:81,dir:0};w.reign=()=>{};
  const {island}=page.ui;
  for(const key of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){
    page.key(key);
    await page.run(80,()=>w.crown?false:undefined);
    page.key(key,'keyup');
  }
  assert.equal(w.crown,me);
  w.walk=()=>{};arena.flush();await page.run(10);
  assert.equal(island.crown,me.id);
  assert.ok(page.view.flight);
  assert.ok(page.view.parade.divers.length>=4&&page.view.parade.divers.every(d=>d.salute));
  assert.equal(page.ui.wallet,60);
  assert.equal(page.ui.loopedKing,true);
  assert.equal(toot.mock.callCount(),0);
  await page.run(65);
  assert.equal(page.view.flight,null);
  assert.equal(toot.mock.callCount(),1);
  assert.ok(page.ctx.ops.some(o=>o[0]==='fillText'&&o[1]==='GUARD IT!'));
  assert.ok(page.ctx.ops.some(o=>o[0]==='scale'&&o[1]>1.3&&o[2]<.21));
  delete w.reign;w.kingAt=w.time+1;w.home=()=>[120,80];
  await page.run(12);
  assert.equal(island.crown,0);assert.equal(page.view.flight.to,0);
  assert.equal(whistle.mock.callCount(),1);
  assert.ok(page.ctx.ops.some(o=>o[0]==='scale'&&o[1]<1&&o[2]>1.05));
  await page.run(100);
  assert.equal(page.view.flight,null);
  assert.equal(island.players.get(me.id).hat,5);
  assert.equal(JSON.parse(page.store.get('slopraider_hats_v1')).hat,5);
  assert.equal(page.ui.loopedKing,true);
});

test('a steal redirects the crown midair, awards once, and never claims a King loop',async t=>{
  const {page,arena,w,me}=await pageWithHat(t,1280,720);
  const toot=t.mock.method(play,'toot');
  w.walk=()=>{};w.home=()=>[120,75];
  const rival=w.enter({name:'RIVAL'});
  w.king={x:125,y:75,dir:0};w.claim(rival,[at(125,75)],true);
  arena.flush();await page.run(15);
  assert.equal(page.view.flight.to,rival.id);
  const {pos}=page.view.flight;
  w.splat(rival,me,'cut');arena.flush();await page.run(5);
  assert.equal(page.view.flight.start,pos);assert.equal(page.view.flight.to,me.id);
  assert.match(page.ui.toast,/CROWN STOLEN.*25 BONUS/);
  assert.equal(page.ui.loopedKing,false);
  assert.equal(page.ui.earned,'');
  await page.run(90);
  assert.equal(page.ui.wallet,35);assert.equal(toot.mock.callCount(),1);
  // On the next trip no cells change hands, but the parade still bows.
  me.out=true;me.trip++;me.points=[[75,75],[80,75]];me.x=81;
  arena.flush();await page.run(6);
  assert.ok(page.view.parade.birds.length);
  w.unwind(me);me.x=75;
  arena.flush();await page.run(25);
  assert.ok(page.view.parade.divers.some(d=>d.salute));
  assert.equal(page.ui.loops,0);
  page.view.calm=true;
  const next=w.enter({name:'NEXT'});
  w.splat(me,next,'cut');arena.flush();await page.run(20);
  assert.equal(page.ui.mode,'over');
  assert.match(page.ui.cause,/stole your crown/);
  assert.equal(page.ui.wallet,35);
  assert.equal(page.ui.island.crown,next.id);
  assert.equal(page.view.flight,null);
  // Revenge and the bounty are separate, and the 25 for revenge stays local.
  w.home=()=>[45,75];
  await page.run(30);await page.join('again');
  const fresh=arena.people[0].blob;
  w.splat(next,fresh,'cut');arena.flush();await page.run(15);
  assert.equal(fresh.coins,35);
  assert.equal(page.ui.wallet,35+35+25);
  assert.match(page.ui.toast,/REVENGE.*CROWN STOLEN/);
});
