import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,MID,RADIUS,HZ,CANNON,CRAB,LAND,at,turnTo} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Hall} from '../hall.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {stamps} from '../public/stamp.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=Infinity;w.stock=()=>{};
  const add=(name,x,y,r=0)=>{w.home=()=>[x,y];const p=w.enter({name});p.spared=0;p.dir=0;if(r)w.claim(p,w.disc(x,y,r),false);return p;};
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&!p.shot&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  const wait=(n,p,want=null)=>{for(let i=0;i<n;i++){if(p)w.walk(p,want);w.tick();}};
  const nap=(x,y)=>w.cannon={x,y,born:w.time,until:w.time+CANNON.stay,p:null};
  // Swallowed there and then.
  const load=(p,x,y)=>{nap(x,y);w.claim(p,w.disc(x,y,2),true);assert.ok(p.shot);return w.cannon;};
  const tail=(p,...cells)=>{p.out=true;p.cells=cells;for(const c of cells)w.trail[c]|=1<<p.id-1;};
  return {w,news,add,go,wait,nap,load,tail,of:type=>news.filter(e=>e[0]===type)};
}
const books=w=>{for(const p of w.players.values())assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));};

test('it comes about every 108 seconds, alone, and sinks again when nobody wants it',()=>{
  const {w,of,wait}=empty(2);
  w.volcanoAt=5;w.cannonAt=10;
  wait(20);
  assert.ok(w.volcano);assert.equal(w.cannon,null,'waits for the volcano');
  wait(50*HZ);
  assert.ok(w.cannon);assert.equal(of('cannon').length,1);
  assert.equal(w.owner[at(w.cannon.x,w.cannon.y)],0);
  const {born}=w.cannon;
  w.volcanoAt=w.duckAt=w.crabAt=w.time;
  wait(30);
  assert.ok(!w.volcano&&!w.duck&&!w.crab,'nothing else comes while it sleeps');
  w.volcanoAt=w.duckAt=w.crabAt=Infinity;
  wait(CANNON.stay);
  assert.equal(w.cannon,null);assert.equal(of('cannonbye').length,1);
  assert.ok(Math.abs(w.cannonAt-born-CANNON.every)<=7*HZ+1);
});
test('a loop around it keeps its land, swallows the looper, and hands off lands them far away in a puddle of 1%',()=>{
  const {w,of,add,go,wait,nap}=empty(3),p=add('A',40,75),{x,y}=nap(50,70);
  go(p,[40,62],[58,62],[58,78],[40,76]);
  assert.ok(p.shot);assert.equal(p.out,false);assert.equal(p.cells.length,0);
  assert.deepEqual([p.x,p.y],[x,y]);
  const had=p.land,start=w.time;
  assert.ok(had>200,'the loop itself counts as usual');
  const [[,id,,,from,aimAt,fireAt,tx,ty]]=of('gulp');
  assert.deepEqual([id,from,fireAt-aimAt],[p.id,start-1,2*HZ]);
  wait(fireAt-w.time,p);
  assert.deepEqual(of('boom').map(e=>e.slice(1,4)),[[p.id,tx,ty]],'nobody steered, so it goes where it wanted to');
  const {landAt}=w.cannon,secs=(landAt-w.time)/HZ;
  assert.ok(secs>.9&&secs<1.8,secs+' s in the air');
  wait(landAt-w.time-1,p);assert.ok(p.shot);
  wait(1,p);
  assert.equal(p.shot,false);assert.deepEqual([p.x,p.y],[tx,ty]);
  const share=(p.land-had)/LAND*100;
  assert.ok(share>.9&&share<1.1,'a puddle of '+share+'%');
  assert.ok(Math.hypot(tx-x,ty-y)>=CANNON.near);assert.equal(w.owner[at(p.x,p.y)],p.id);
  // It is home: out and back again wins land there.
  const now=p.land,s=tx<MID?1:-1;
  go(p,[tx+s*12,ty],[tx+s*12,ty+(ty<MID?8:-8)],[tx,ty]);
  assert.equal(p.out,false);assert.ok(p.land>now+30);
  wait(CANNON.after);
  assert.equal(w.cannon,null);books(w);
});
test('one direction aims it, it never shoots into the sea, and steps from before the gulp are forgotten',()=>{
  for(const [x,y] of [[75,75],[14,75],[75,135],[120,110]])for(let a=-3;a<=3.1;a+=.5){
    const {w,add,wait,load}=empty(4),p=add('A',MID,MID+5),c=load(p,x,y),auto=[c.tx,c.ty];
    wait(CANNON.gulp-1,p,turnTo(0,c.dir+2));
    assert.deepEqual([c.tx,c.ty],auto,'still on its way down');
    wait(CANNON.aim,p,a);
    assert.ok(Math.hypot(c.tx-MID,c.ty-MID)<RADIUS-8.5,'on the island');
    const d=Math.hypot(c.tx-x,c.ty-y);
    assert.ok(d>CANNON.near-.2&&d<CANNON.far+.2,'far enough: '+d);
    if(w.reach(x,y,a))assert.ok(Math.abs(turnTo(Math.atan2(c.ty-y,c.tx-x),a))<.02,'where I point');
  }
});
test('nobody can touch whoever is in the cannon or in the air, and they touch nobody',()=>{
  const {w,of,add,wait,load,tail}=empty(5),p=add('A',30,75,4),v=add('V',100,30),c=load(p,45,75);
  // A loop around the cannon and all land that p has.
  w.claim(v,w.disc(40,75,20),true);
  assert.equal(w.players.get(p.id),p);assert.equal(p.land,0);
  assert.equal(v.house,0);assert.equal(w.cannon,c,'the shot goes on');
  wait(CANNON.gulp+CANNON.aim-1,p,0);
  wait(1,p,0);
  const mid=c.fireAt+Math.floor((c.landAt-c.fireAt)/2);
  while(w.time<mid)wait(1,p,0);
  // Right over a tail.
  v.x=p.x+15;v.y=p.y+15;tail(v,at(p.x,p.y),at(p.x+1,p.y));
  w.king={x:p.x,y:p.y+3,dir:0,goal:[p.x,p.y+3],until:1e9,dizzy:1e9};
  w.tick();
  assert.equal(w.players.get(v.id),v);
  w.claim(v,w.disc(p.x,p.y,5),true);
  assert.equal(w.players.get(p.id),p,'not swallowed from the sky');
  while(p.shot)wait(1,p,0);
  assert.ok(p.land>100);assert.equal(of('splat').length,0);books(w);
});
test('under the splash: a boing, cut tails, and never a newcomer or anybody\'s last bit',()=>{
  const {w,of,add,wait,load,tail}=empty(6),p=add('A',30,75,4);
  const c=load(p,40,75);
  const [x,y]=w.reach(40,75,0);
  // One stands there with a tail, one has only a tail there, one more has a bubble, one a house.
  const under=add('U',x+2,y,0),cut=add('C',x,y+25),bubble=add('B',x,y-25),house=add('H',x+20,y-20);
  // One has just arrived next to it, one has hardly anything.
  const fresh=add('F',x-6,y),small=add('S',x,y+5);
  for(const o of [under,cut,bubble,house,fresh,small])assert.ok(o);
  under.x=x+1;tail(under,at(x+4,y),at(x+5,y));
  tail(cut,at(x,y+2),at(x,y+3));tail(bubble,at(x,y-2));tail(house,at(x+3,y-3));
  bubble.bubble=1e9;house.house=1;house.houseUntil=1e9;fresh.spared=1e9;
  fresh.x=x-20;fresh.y=y-20;small.x=x-15;small.y=y+20;
  const freshLand=fresh.land,smallLand=small.land;
  while(!of('splot').length)wait(1,p,0);
  assert.deepEqual([p.x,p.y],[x,y]);
  assert.equal(w.players.get(under.id),under,'bounced, not splatted');
  assert.ok(Math.hypot(under.x-x,under.y-y)>CANNON.r+1);assert.equal(under.cells.length,0);
  assert.ok(of('boing').some(e=>e[1]===under.id));
  assert.equal(w.players.has(cut.id),false);assert.equal(cut.end.by,p);assert.equal(cut.end.how,'cut');assert.equal(p.kills,1);
  assert.equal(w.players.get(bubble.id),bubble);
  assert.equal(w.players.get(house.id),house);assert.equal(house.house,0);assert.equal(p.coins,10+CRAB.bounty);
  assert.equal(fresh.land,freshLand);
  assert.ok(smallLand>12&&small.land>=12&&w.players.get(small.id)===small,'kept '+small.land);
  books(w);
});
test('the Slop King sits down dizzy next to the puddle, where whoever landed can loop him',()=>{
  const {w,of,add,go,wait,load}=empty(7),p=add('A',30,75,4);
  load(p,40,75);
  const [x,y]=w.reach(40,75,0);
  w.king={x:x+1,y,dir:0,goal:[x+1,y],until:1e9,dizzy:0};
  // He strolls on in the meantime.
  while(!of('splot').length){w.king.x=x+1;w.king.y=y;wait(1,p,0);}
  const {king}=w;
  assert.equal(king.dizzy,w.time+5*HZ);assert.equal(of('kingdizzy').length,1);
  assert.equal(w.owner[at(king.x,king.y)],0,'not on the puddle');
  go(p,[king.x,king.y-5],[king.x+5,king.y-5],[king.x+5,king.y+5],[king.x-1,king.y+5],[x,y]);
  assert.equal(p.kings,1);assert.equal(w.king,null);books(w);
});
test('whoever leaves in the cannon or in the air leaves no puddle, and their seat is free',()=>{
  for(const early of [true,false]){
    const {w,of,add,wait,load}=empty(8),p=add('A',30,75),c=load(p,40,75);
    wait(early?20:CANNON.gulp+CANNON.aim+10,p);
    w.splat(p,null,'left');
    const heir=add('B',110,75),{land}=heir;
    assert.equal(heir.id,p.id);
    wait(CANNON.after+3*HZ,heir,0);
    assert.equal(w.cannon,null);assert.equal(of('splot').length,0);assert.ok(!heir.shot);assert.ok(heir.land>=land);
    assert.ok(w.cannonAt>c.born);books(w);
  }
});
test('bots wait 3 seconds, then race for it, and the four of them never meet',()=>{
  const {w,add,nap}=empty(9),bot=add('BOT',60,75);
  bot.mind={wary:.5,greed:14,nasty:0,shake:0,plan:null,next:0,chase:null};
  nap(70,75);
  const goes=n=>{for(let i=0;i<n;i++){bot.mind.plan=null;bot.mind.next=0;steer(w,bot);if(bot.mind.rush===w.cannon)return true;w.tick();}return false;};
  assert.equal(goes(3*HZ),false);assert.equal(goes(60),true);
  const count={},sim=new World({random:dice(3),emit:t=>count[t]=(count[t]||0)+1}),spawn=()=>sim.enter(newBot(sim.alive.map(p=>p.name),sim.random));
  for(let i=0;i<12;i++)spawn();
  for(let t=0;t<HZ*60*8;t++){
    for(const p of sim.alive)if(sim.players.get(p.id)===p)sim.walk(p,steer(sim,p));
    sim.tick();
    assert.ok([sim.volcano,sim.duck||sim.mum,sim.crab,sim.cannon].filter(Boolean).length<2,'one at a time');
    if(t%50===0&&sim.players.size<12)spawn();
    if(t%300===0)books(sim);
  }
  assert.ok(count.cannon>=4,count.cannon+' cannons');assert.ok(count.splot>=3,count.splot+' landings');
  assert.ok(count.smoke>=2&&count.duck>=2&&count.crab>=2,'the others still come: '+[count.smoke,count.duck,count.crab]);
});
test('the browser follows its own shot over a slow line, and so does everybody who comes later',()=>{
  const hall=new Hall({warm:0,random:dice(10)}),post=[],delay=90;
  let now=1000;
  const later=f=>post.push([now+delay,f]),s={name:'ME',id:'me',send(m){const text=JSON.stringify(m);later(()=>{const m=JSON.parse(text);if(m.t==='end')assert.fail(m.how);if(m.t==='start')island.load(m);else if(!m.t)island.apply(m);});}};
  s.all=s.send;
  const island=new Island(m=>later(()=>assert.ok(s.arena.input(s,m))));
  hall.play(s);
  const {arena}=s,{world:w}=arena,me=s.blob;
  for(const p of w.alive)if(p!==me)w.splat(p,null,'left');
  arena.bot=()=>{};w.volcanoAt=w.duckAt=w.crabAt=w.kingAt=w.cannonAt=Infinity;w.king=null;me.spared=1e9;
  let want=0,off=0,jump=0,was=null;
  const run=(n,each)=>{for(let i=0;i<n;i++){
    now+=1000/60;
    while(post.length&&post[0][0]<=now)post.shift()[1]();
    hall.tick(now);
    if(i%2===0&&island.me)island.step(want);
    if(!island.owner)continue;
    island.frame(1/60);
    const p=island.players.get(island.you);
    if(was)jump=Math.max(jump,Math.hypot(p.sx-was[0],p.sy-was[1]));
    was=[p.sx,p.sy];off=Math.max(off,Math.hypot(...island.off));
    each?.(p);
  }};
  run(60);
  w.cannon={x:Math.floor(me.x)+.5,y:Math.floor(me.y)+3.5,born:w.time,until:w.time+CANNON.stay,p:null};
  w.emit('cannon',w.cannon.x,w.cannon.y,w.cannon.until);
  w.owner[at(w.cannon.x,w.cannon.y)]=0;me.land=w.owner.reduce((n,o)=>n+(o===me.id),0);
  run(12);
  w.claim(me,w.disc(w.cannon.x,w.cannon.y,3),true);
  assert.ok(me.shot);
  jump=0;const phases=new Set();
  want=null;run(60,p=>phases.add(p.aloft?.phase));
  assert.equal(w.cannon.want,null);assert.ok(island.held);
  // Somebody comes to look in the middle of it.
  const other=new Island(()=>{}),guest={send:m=>{const t=JSON.parse(JSON.stringify(m));if(t.t)other.load(t);else other.apply(t);}};guest.all=guest.send;
  arena.watch(guest);
  assert.equal(other.cannon.shot.id,me.id);assert.ok(other.shooting(me.id));
  want=1;run(75,p=>phases.add(p.aloft?.phase));
  assert.equal(w.cannon.want,1);
  arena.leave(guest);
  while(!w.cannon.landAt)run(1);
  run(20,p=>phases.add(p.aloft?.phase));
  arena.watch(guest);other.frame(1/60);
  const seen=other.players.get(me.id);
  assert.equal(seen.aloft.phase,'air');assert.ok(Math.hypot(seen.sx-me.x,seen.sy-me.y)<3);
  want=2;run(150,p=>phases.add(p.aloft?.phase));
  assert.deepEqual([...phases].filter(Boolean),['gulp','in','air']);
  assert.ok(jump<2.2,'no jumps on the way: '+jump);
  assert.equal(island.held,false);
  assert.ok(Math.hypot(...island.off)<.05);
  want=null;run(40);
  const mine=island.players.get(island.you);
  assert.ok(Math.hypot(mine.sx-me.x,mine.sy-me.y)<4,'and walks on from there');
  arena.flush();
  const {tick}=hall;hall.tick=()=>{};run(20);hall.tick=tick;
  assert.deepEqual(island.owner,w.owner);assert.equal(island.cannon?.shot?.landAt>0||island.cannon===null,true);
});
test('the page: zzz, gulp, arc, boom, ducklings on the head and splat, with mouse, keys, a thumb and hands off',async t=>{
  const sounds=['snore','gulp','boom','popDuck'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch,way,calm] of [[1280,720,false,'mouse'],[1280,720,false,'keys',true],[390,844,true,'thumb'],[390,844,true,'none']]){
    const page=await open({width,height,touch,random:dice(21),warm:0,storage:{slopraider_loops_v1:true,slopraider_hats_v1:{coins:0,owned:[5],hat:5}}});
    t.after(()=>page.close());
    await page.join();
    page.view.calm=!!calm;
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    for(const p of w.alive)if(p!==me)w.splat(p,null,'left');
    w.ghosts=[];w.enter=()=>null;w.stock=()=>{};w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.kingAt=Infinity;w.king=null;me.spared=1e9;
    // Out of the patch, so that there is a parade.
    page.key('ArrowRight');await page.run(80);
    assert.ok(me.out&&page.view.parade.birds.length>1);
    const {area}=stamps();
    page.key('ArrowRight','keyup');
    if(way==='mouse')page.pointer('pointermove',width/2+200,height/2);
    if(way==='thumb'){page.pointer('pointerdown',100,600,'touch',4);page.pointer('pointermove',140,600,'touch',4);}
    w.cannon={x:Math.floor(me.x)+.5,y:Math.floor(me.y)+4.5,born:w.time,until:w.time+CANNON.stay,p:null};
    w.emit('cannon',w.cannon.x,w.cannon.y,w.cannon.until);
    await page.run(12);
    assert.ok(page.words().includes('zzz'));
    const {k}=page.view,words=new Set();let paints=0,frames=0,least=1,piled=0;
    const look=()=>{
      frames++;for(const s of page.words())words.add(s);
      for(const [name] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|drawImage)$/.test(name))paints++;
      least=Math.min(least,page.view.zoom);
      const {volley}=page.view;if(volley.birds.every(b=>b.home))piled=Math.max(piled,volley.birds.length);
    };
    w.claim(me,w.disc(w.cannon.x,w.cannon.y,4),true);
    const ground=page.view.ground.paints,ducks=page.view.parade.birds.length;
    await page.run(40,look);
    assert.ok(me.shot);assert.equal(page.view.volley.birds.length,ducks);assert.equal(page.view.parade.birds.length,0);
    assert.equal(w.cannon.want,null,way+': nobody has touched anything yet');
    const {auto}=w.cannon;
    if(way==='mouse')page.pointer('pointermove',width/2,height/2+200);
    if(way==='keys')page.key('ArrowDown');
    if(way==='thumb')page.pointer('pointermove',100,650,'touch',4);
    await page.run(50,look);
    const goal=way==='none'?auto:w.bearing(w.cannon,Math.PI/2);
    assert.ok(Math.abs(turnTo(w.cannon.dir,goal))<.03,way+' aims at '+w.cannon.dir+', not '+goal);
    assert.ok(least<(touch?.6:.75),'it sees far enough: '+least);
    const [tx,ty]=page.view.put(w.cannon.tx,w.cannon.ty),[cx,cy]=page.view.put(w.cannon.x,w.cannon.y);
    for(const [x,y] of [[tx,ty],[cx,cy]])assert.ok(x>0&&x<width&&y>0&&y<height,'cannon and target on the screen at '+[x,y]);
    while(me.shot)await page.run(1,look);
    if(way==='keys')page.key('ArrowDown','keyup');
    await page.run(330,look);
    assert.equal(page.ui.mode,'play');assert.equal(page.ui.aim,null);
    for(const word of ['GULP!','BOOM!','SPLAT!'])assert.ok(words.has(word),word);
    assert.ok([...words].some(s=>/AIM! 2/.test(s)));
    assert.equal(piled,ducks,'all of them on my head in the end');assert.equal(page.view.volley.busy,false);
    assert.equal(page.view.zoom,1);assert.ok(Math.abs(page.view.k-k)<k*.1);
    assert.ok(page.view.ground.paints-ground<frames/8,'the ground was painted '+(page.view.ground.paints-ground)+' times in '+frames);
    if(touch)assert.ok(paints/frames<165,'phone paints: '+paints/frames);
    assert.ok(stamps().area-area<2.5e6,'pictures: '+(stamps().area-area));
    page.close();
  }
  for(const s of sounds)assert.ok(s.mock.callCount()>=4);
});
