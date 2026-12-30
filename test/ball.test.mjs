import test from 'node:test';
import assert from 'node:assert/strict';
import {World,MID,HZ,BALL,LAND,at,isle} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const quiet=w=>{w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=w.artistAt=w.ballAt=Infinity;w.items.clear();w.stock=()=>{};};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  quiet(w);
  const add=(name,x,y,r=0,more={})=>{
    w.home=()=>[x,y];
    const p=w.enter({name,...more});
    p.spared=0;p.dir=0;
    if(r)w.claim(p,w.disc(x,y,r),false);
    return p;
  };
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  const lay=(x,y)=>{w.vent=()=>[x,y];w.ballAt=w.time+1;w.tick();w.ballAt=Infinity;return w.ball;};
  // Out of the way of everything, but still there.
  const park=(p,x,y)=>Object.assign(p,{x,y});
  // p's loop has just closed around a ball at x,y while it was walking in direction dir.
  const launch=(p,x,y,dir)=>{const b=lay(x,y);p.dir=dir;w.claim(p,w.disc(x,y,1.5),true);return b;};
  const tail=(p,...cells)=>{p.out=true;p.trip++;for(const c of cells){w.trail[c]|=1<<p.id-1;p.cells.push(c);}};
  return {w,news,add,wait,go,lay,park,launch,tail,of:type=>news.filter(e=>e[0]===type)};
}
const books=w=>{
  for(const p of w.players.values())assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));
  assert.ok(w.owner.every((id,i)=>!id||isle[i]&&w.players.has(id)));
  assert.ok([w.volcano,w.duck||w.mum,w.crab,w.cannon,w.raccoon,w.artist,w.ball].filter(Boolean).length<2,'one at a time');
};

test('the ball takes turns with the others, waits 45 seconds and blows away',()=>{
  const {w,of,wait}=empty(2);
  w.volcanoAt=5;w.ballAt=8;
  wait(20);
  assert.ok(w.volcano);assert.equal(w.ball,null);
  wait(50*HZ);
  assert.ok(w.ball);assert.equal(of('ball').length,1);
  w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=w.artistAt=w.time;
  wait(20);
  assert.ok(!w.volcano&&!w.duck&&!w.crab&&!w.cannon&&!w.raccoon&&!w.artist);
  const {born}=w.ball;
  while(w.ball)wait(1);
  assert.equal(w.time,born+BALL.stay);assert.equal(of('ballbye').length,1);
  assert.ok(Math.abs(w.ballAt-born-BALL.every)<=7*HZ+1);
  books(w);
});
test('a real loop sends it off the way you walk, and every bounce for 8 seconds is land, up to the bang',()=>{
  const {w,of,add,go,wait,lay,park}=empty(3),p=add('A',50,75,4);
  lay(60.5,75.5);
  for(const [x,y] of [[50,68],[67,68],[67,83],[50,83],[50,76]])if(!w.ball.to)go(p,[x,y]);
  const b=w.ball,[[,id,from,,,until,rally]]=of('ballhit');
  assert.deepEqual([id,from,rally],[p.id,0,1]);assert.equal(b.p,p);
  const start=of('ballhop')[0];
  assert.ok(until-start[6]===BALL.fly);
  const [,,x0,y0,x1,y1]=start;
  assert.ok(Math.cos(Math.atan2(y1-y0,x1-x0)-p.dir)>.98,'goes where the walker goes');
  park(p,50,75);
  const before=p.land,hops=[];
  let last=null;
  while(w.ball){
    wait(1);
    if(w.ball){
      assert.ok(Math.hypot(b.x-MID,b.y-MID)<=BALL.edge+.01,'never in the sea');
      if(last)assert.ok(Math.hypot(b.x-last[0],b.y-last[1])<BALL.speed/HZ*1.4,'no jumps');
      last=[b.x,b.y];
    }
  }
  hops.push(...of('ballhop').filter(e=>e[1]));
  assert.equal(w.time,until);
  assert.ok(hops.length>=8&&hops.length<=16,hops.length+' bounces');
  for(const [,,x,y] of hops)assert.equal(w.owner[at(x,y)],p.id);
  const beach=hops.filter(e=>e[1]===2);
  assert.ok(beach.length>=1,'off the shoreline');
  for(const [,,x,y,X,Y] of beach){
    assert.ok(Math.abs(Math.hypot(x-MID,y-MID)-BALL.edge)<.1,'right on the edge');
    assert.ok(Math.hypot(X-MID,Y-MID)<BALL.edge-5,'and back inland');
  }
  const [[,by,x,y]]=of('ballpop');
  assert.equal(by,p.id);
  assert.ok(w.disc(x,y,BALL.pop).every(c=>w.owner[c]===p.id));
  assert.ok((p.land-before)/LAND>.012&&(p.land-before)/LAND<.035);
  books(w);
});
test('splashes spare newcomers and everybody\'s last bit',()=>{
  const {w,add,wait,launch,park}=empty(4),p=add('A',30,75,4),fresh=add('F',75,60,6),small=add('S',75,90,0);
  launch(p,40.5,75.5,0);
  const b=w.ball,had=fresh.land;
  fresh.spared=1e9;
  park(fresh,75,20);park(small,75,130);park(p,20,75);
  for(const v of [fresh,small])for(let i=0;i<3;i++){Object.assign(b,{x:v===fresh?75:75,y:v===fresh?60:90});w.bounce(b);}
  assert.equal(fresh.land,had);
  assert.ok(small.land>=12&&w.players.get(small.id)===small,'kept '+small.land);
  wait(1);books(w);
});
test('it cuts the tails it rolls over for whoever owns it, but a bubble or a house helps',()=>{
  const {w,of,add,wait,launch,park,tail}=empty(5),p=add('A',30,75,4);
  const cut=add('C',60,30),bubble=add('B',75,30),house=add('H',90,30),mine=p;
  launch(p,40.5,75.5,0);
  park(p,30,100);
  tail(cut,at(52,75));tail(bubble,at(56,75));tail(house,at(60,75));tail(mine,at(48,75));
  bubble.bubble=1e9;house.house=1;house.houseUntil=1e9;
  wait(2*HZ);
  assert.equal(w.players.has(cut.id),false);
  assert.deepEqual([cut.end.how,cut.end.by],['ball',p]);
  assert.equal(p.kills,1);
  assert.ok(w.players.get(bubble.id)===bubble&&w.players.get(house.id)===house&&w.players.get(p.id)===p);
  assert.equal(house.house,0);assert.ok(of('clang').some(e=>e[1]===bubble.id));
  books(w);
});
test('walking into it head-on steals it, with new time. From behind or the side it just rolls by',()=>{
  const {w,of,add,wait,launch,park}=empty(6),p=add('A',30,75,4);
  const away=add('X',58,75),q=add('Q',75,75);
  launch(p,40.5,75.5,0);park(p,20,75);
  away.dir=0;q.dir=Math.PI-.3;
  while(w.ball.p===p&&w.time<200)wait(1);
  const {ball:b}=w,hits=of('ballhit');
  assert.equal(b.p,q);assert.deepEqual(hits.map(e=>e[1]),[p.id,q.id],'not the one who looked away');
  assert.equal(hits[1][2],p.id);
  assert.equal(b.until,w.time+BALL.fly);
  assert.ok(Math.abs(b.dir-q.dir)<1e-9);
  const had=p.land;
  park(q,75,30);
  while(w.ball&&w.ball.p===q&&of('ballhop').at(-1)[6]===w.ball.from&&of('ballhop').filter(e=>e[1]).length<4)wait(1);
  assert.ok(p.land<=had);
  // Heading your own turns it, but the clock runs on.
  const {until}=b;
  b.again=0;q.dir=1;b.dir=-2;park(q,b.x-1,b.y-1);wait(1);
  assert.equal(b.p,q);assert.equal(b.until,until);assert.ok(Math.abs(b.dir-1)<1e-9);assert.equal(b.rally,2);
  books(w);
});
test('a rally ends after half a minute, and a new blob in the same seat does not inherit the ball',()=>{
  const {w,of,add,wait,launch,park}=empty(7),p=add('A',30,75,4),q=add('Q',75,30);
  const b=launch(p,40.5,75.5,0),start=w.time;
  for(let i=0;w.ball&&i<60*HZ;i++){
    const next=b.p===p?q:p,other=next===p?q:p;
    if(i%60===0){b.again=0;next.dir=Math.atan2(MID-b.y,MID-b.x);park(next,b.x-Math.cos(next.dir)*2,b.y-Math.sin(next.dir)*2);park(other,next===p?75:30,next===p?30:75);}
    wait(1);
  }
  assert.equal(w.ball,null);assert.ok(w.time-start<=BALL.rally+1&&w.time-start>20*HZ);
  const c=launch(p,40.5,75.5,0);
  w.splat(p,null,'king');
  const heir=add('N',20,75);
  assert.equal(heir.id,p.id);
  park(heir,20,60);w.splat(q,null,'left');
  const land=heir.land;
  while(w.ball)wait(1);
  assert.equal(c.p,null);assert.equal(heir.land,land);
  assert.equal(of('ballpop').at(-1)[1],0);
  books(w);
});
test('bots give people a head start, then play along',()=>{
  const {w,add,wait,lay}=empty(9),bot=add('BOT',60,75,0,{bot:true,mind:{wary:.5,greed:14,nasty:.2,shake:0,plan:null,next:0,chase:null}});
  const b=lay(70.5,75.5);
  const rushes=()=>{bot.mind.plan=null;bot.mind.next=0;steer(w,bot);return bot.mind.rush===b;};
  for(let i=0;i<3*HZ;i++){assert.ok(!rushes());wait(1);}
  assert.ok(Array.from({length:60},()=>{wait(1);return rushes();}).some(Boolean));
  let balls=0,launches=0,steals=0,pops=0;
  const sim=new World({random:dice(23),emit:(t,...a)=>{
    if(t==='ball')balls++;if(t==='ballpop')pops++;
    if(t==='ballhit'){if(a[5]===1&&!a[1])launches++;else if(a[0]!==a[1])steals++;}
  }}),spawn=()=>sim.enter(newBot(sim.alive.map(p=>p.name),sim.random));
  for(let i=0;i<12;i++)spawn();
  for(let t=0;t<HZ*60*10;t++){
    for(const p of sim.alive)if(sim.players.get(p.id)===p)sim.walk(p,steer(sim,p));
    sim.tick();
    if(t%50===0&&sim.players.size<12)spawn();
    if(t%300===0)books(sim);
  }
  assert.ok(balls>=2&&launches>=2&&pops>=1&&steals>=1,[balls,launches,steals,pops].join());
});
test('early and late viewers see the same ball in the same place, and the same land',()=>{
  const arena=new Arena({random:dice(12)}),{world:w}=arena;
  const watcher=()=>{const island=new Island(()=>{}),hear=m=>{m=JSON.parse(JSON.stringify(m));if(m.t)island.load(m);else island.apply(m);};return {island,send:hear,all:hear};};
  quiet(w);w.volcano=null;w.ballAt=0;
  const one=watcher(),two=watcher();
  arena.tick();arena.watch(one);
  assert.ok(one.island.ball&&!one.island.bouncing(w.time).flying);
  const p=w.alive[0];
  w.claim(p,w.disc(w.ball.x,w.ball.y,2),true);
  for(let i=0;i<41;i++)arena.tick();
  arena.watch(two);
  assert.equal(two.island.ball.by,w.ball.p?.id||0);
  for(let i=0;w.ball&&i<40*HZ;i++){
    arena.tick();arena.flush();
    if(w.ball)for(const {island} of [one,two]){
      const {x,y,z}=island.bouncing(w.time);
      assert.ok(Math.hypot(x-w.ball.x,y-w.ball.y)<.02);assert.ok(z>=0&&z<=1.6);
      assert.equal(island.ball.by,w.ball.p?.id||0);
    }
  }
  assert.ok(!w.ball&&!one.island.ball&&!two.island.ball);
  assert.deepEqual(one.island.owner,w.owner);assert.deepEqual(two.island.owner,w.owner);
});
test('on the page: boing?, a headbutt, hopping ducklings, a steal, and a bang with confetti',async t=>{
  const sounds=['ballHello','header','bop','ballPop'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(29),warm:0,storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob,foe=w.alive.find(p=>p!==me);
    for(const p of w.alive)if(p!==me&&p!==foe)w.splat(p,null,'left');
    w.enter=()=>null;quiet(w);w.volcano=w.king=null;
    foe.bot=false;me.spared=0;foe.spared=0;w.ghosts=[];
    // Walk out, so that there are ducklings.
    const inward=Math.abs(me.x-MID)>4?(me.x<MID?'ArrowRight':'ArrowLeft'):'ArrowRight';
    page.key(inward);await page.run(70);
    assert.ok(page.view.parade.birds.length>0);
    w.vent=()=>[me.x,Math.max(30,me.y-7)];w.ballAt=w.time;
    await page.run(12);w.ballAt=Infinity;
    assert.ok(page.words().includes('boing?'));assert.match(page.ui.toast,/BEACH BALL/);
    foe.x=MID;foe.y=MID+60;
    w.unwind(me);w.claim(me,[...w.disc(me.x,me.y,3),...w.disc(w.ball.x,w.ball.y,3)],true);
    page.key(inward,'keyup');
    const {parade}=page.view,words=new Set();
    let hops=0,fans=0,paints=0,frames=0,confetti=0;
    const look=()=>{
      for(const s of page.words())words.add(s);
      frames++;hops=Math.max(hops,parade.hop);fans=Math.max(fans,parade.fans.length);
      confetti=Math.max(confetti,page.view.bits.filter(b=>b.slip!==undefined).length);
      for(const [name] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|drawImage)$/.test(name))paints++;
    };
    await page.run(60,look);
    assert.ok(words.has('BONK!')&&words.has('YOUR BALL!'),[...words].join());
    assert.ok(hops>.8,'they hop: '+hops);assert.ok(fans>0,'they stay to watch');
    assert.ok(w.ball?.p===me);
    // Stolen! (With no other message in the way.)
    page.ui.first=true;
    w.ball.again=0;foe.x=w.ball.x+Math.cos(w.ball.dir)*2;foe.y=w.ball.y+Math.sin(w.ball.dir)*2;foe.dir=w.ball.dir+Math.PI;
    await page.run(12,look);
    assert.equal(w.ball.p?.id,foe.id);
    assert.ok(words.has('HEAD THE BALL!')||page.words().includes('HEAD THE BALL!'));
    assert.equal(parade.hop,0);assert.equal(parade.fans.length,0);
    assert.match(page.ui.toast,/STOLE YOUR BALL/);
    foe.x=MID;foe.y=MID+60;
    // Back to me, and it goes bang close by.
    w.ball.again=0;w.header(me);w.ball.until=w.time+20;w.leap(w.ball,0,0);
    Object.assign(w.ball,{x1:me.x+3,y1:me.y});
    await page.run(70,look);
    assert.ok(!w.ball);assert.ok(words.has('BANG!'));assert.ok(confetti>0);
    if(touch)assert.ok(paints/frames<175,'phone paints: '+paints/frames);
    // Calm, and blown away.
    page.view.calm=true;
    w.vent=()=>[me.x+6,me.y];w.ballAt=w.time;await page.run(20);
    w.ball.until=w.time+1;w.ballAt=Infinity;await page.run(20);
    assert.ok(!w.ball);assert.equal(page.view.strays.length,1);
    await page.run(230);assert.equal(page.view.strays.length,0);
    page.close();
  }
  sounds.forEach((s,i)=>assert.ok(s.mock.callCount()>=2,i+': '+s.mock.callCount()));
});
