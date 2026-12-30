import test from 'node:test';
import assert from 'node:assert/strict';
import {World,MID,RADIUS,HZ,RACCOON,at} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {stamps} from '../public/stamp.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=Infinity;w.stock=()=>{};
  const add=(name,x,y,r=0,more={})=>{
    w.home=()=>[x,y];
    const p=w.enter({name,...more});
    p.spared=0;p.dir=0;
    if(r)w.claim(p,w.disc(x,y,r),false);
    return p;
  };
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  return {w,news,add,go,wait,of:type=>news.filter(e=>e[0]===type)};
}
const books=w=>{
  for(const p of w.players.values())assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));
  assert.ok([w.volcano,w.duck||w.mum,w.crab,w.cannon,w.raccoon].filter(Boolean).length<2,'events never overlap');
};

test('raccoon takes turns with volcano, duckling, crab and cannon, tiptoes and glances around nervously',()=>{
  const {w,of,wait}=empty(2);
  w.volcanoAt=10;w.raccoonAt=15;
  wait(10);
  assert.ok(w.volcano);assert.equal(w.raccoon,null);
  wait(40);
  assert.equal(w.raccoon,null,'raccoon waits for volcano');
  wait(5*HZ+40*HZ);
  assert.equal(w.volcano,null);
  wait(5*HZ);
  assert.ok(w.raccoon);assert.equal(w.raccoon.state,'sneak');
  assert.equal(of('raccoon').length,1);
  // Blocks volcano, duckling, crab and cannon while sneaking.
  w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.time;
  wait(15);
  assert.ok(!w.volcano&&!w.duck&&!w.crab&&!w.cannon,'nothing else spawns while raccoon is active');
  w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=Infinity;
  // Tiptoes around, pauses to glance nervously, then resumes tiptoeing.
  const startX=w.raccoon.x,startY=w.raccoon.y;
  let moved=false,glancedTicks=0,movedWhileGlancing=false,resumed=false;
  for(let i=0;i<10*HZ;i++){
    const px=w.raccoon.x,py=w.raccoon.y;
    w.tick();
    const glancing=w.time<w.raccoon.glanceUntil;
    assert.ok(Math.hypot(w.raccoon.x-MID,w.raccoon.y-MID)<=RADIUS-3.9,'stays on island');
    const step=Math.hypot(w.raccoon.x-px,w.raccoon.y-py);
    if(glancing){glancedTicks++;if(step>1e-6)movedWhileGlancing=true;}
    else if(step>1e-4){moved=true;if(glancedTicks>0)resumed=true;}
  }
  assert.ok(moved,'raccoon tiptoes');
  assert.ok(Math.hypot(w.raccoon.x-startX,w.raccoon.y-startY)>1.5,'raccoon moves across sand');
  assert.ok(glancedTicks>=RACCOON.glanceFor-2,'pauses to glance nervously');
  assert.equal(movedWhileGlancing,false,'holds still while glancing');
  assert.ok(resumed,'resumes tiptoeing after glancing');
  // Unlooped raccoon sneaks away after stay and schedules next one.
  const born=w.raccoon.born;
  wait(RACCOON.stay);
  assert.equal(w.raccoon,null);assert.equal(of('raccoonbye').length,1);
  assert.ok(w.raccoonAt>=born+RACCOON.every-8*HZ&&w.raccoonAt<=born+RACCOON.every+8*HZ);
});

test('looping the raccoon sends it to rob the leader, swell its sack, bolt home, splatter fresh land and pay +15 coins',()=>{
  const {w,of,add,go,wait}=empty(3);
  const hero=add('HERO',48,75,4);
  const leader=add('BOSS',98,75,11);
  const mid=add('MID',75,112,6);
  assert.ok(leader.land>mid.land&&mid.land>hero.land);
  w.raccoon={x:59,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:w.time+500,nextGlance:w.time+900};
  // Close a loop around the sneaking raccoon.
  for(const [x,y] of [[48,68],[65,68],[65,82],[48,82],[48,75]]){
    for(let i=0;i<400&&w.raccoon.state==='sneak'&&Math.hypot(x-hero.x,y-hero.y)>.5;i++){w.walk(hero,Math.atan2(y-hero.y,x-hero.x));if(w.raccoon.state!=='sneak')break;w.tick();}
    if(w.raccoon.state!=='sneak')break;
  }
  assert.equal(w.raccoon.state,'salute');
  assert.equal(w.raccoon.by,hero.id);
  assert.equal(w.raccoon.to,leader.id,'targets the leader');
  assert.equal(w.raccoon.bandit,false,'not leader, so normal salute');
  const [[,by,to,bandit]]=of('raccoongo');
  assert.deepEqual([by,to,bandit],[hero.id,leader.id,0]);
  const leaderBefore=leader.land,heroBefore=hero.land,coinsBefore=hero.coins;
  // Salute finishes -> sprints to leader's border!
  wait(RACCOON.salute);
  assert.equal(w.raccoon.state,'sprint');
  // Run until raccoon bites leader's land.
  for(let i=0;i<15*HZ&&w.raccoon?.state==='sprint';i++)w.tick();
  assert.equal(w.raccoon.state,'bolt','bolting home with swollen sack');
  const [[,bBy,bTo,stolen]]=of('raccoonbite');
  assert.deepEqual([bBy,bTo],[hero.id,leader.id]);
  assert.ok(stolen>=40&&stolen<=RACCOON.maxBite,'took a big bite: '+stolen);
  assert.equal(leader.land,leaderBefore-stolen,'leader lost exact bitten cells');
  assert.ok(of('land').some(e=>e[1]===0&&e[2]===6),'bitten cells returned to sand');
  // Run until raccoon reaches hero's border and dumps the sack!
  for(let i=0;i<20*HZ&&w.raccoon;i++)w.tick();
  assert.equal(w.raccoon,null);
  assert.equal(of('raccoondump').length,1);
  assert.equal(hero.coins,coinsBefore+RACCOON.loot,'+15 bonus coins');
  assert.ok(hero.land>heroBefore+30,'fresh land splattered onto hero border: +'+(hero.land-heroBefore));
  assert.ok(of('land').some(e=>e[1]===hero.id&&e[2]===7));
  books(w);
});

test('never robs a newcomer patch or anybody\'s last bit of land',()=>{
  const {w,of,add,wait}=empty(4);
  const hero=add('HERO',45,75,4);
  const newbie=add('NEW',95,75,11);
  const tiny=add('TINY',75,55,0);
  newbie.spared=w.time+900; // Leader is a newcomer!
  // Shrink tiny to 18 cells (just above CRUMB=12).
  for(let i=0;i<w.owner.length;i++)if(w.owner[i]===tiny.id)w.owner[i]=0;
  tiny.land=0;w.claim(tiny,w.disc(75,55,2.4),false);
  const newbieLand=newbie.land,tinyLand=tiny.land;
  assert.ok(tinyLand>12&&tinyLand<26);
  w.raccoon={x:55,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance:999};
  w.claim(hero,w.disc(55,75,3),true);
  assert.equal(w.raccoon.to,tiny.id,'skipped spared newcomer leader and targeted tiny instead');
  for(let i=0;i<15*HZ&&w.raccoon;i++)w.tick();
  assert.equal(newbie.land,newbieLand,'newcomer patch untouched');
  assert.equal(w.players.has(tiny.id),true,'tiny survived');
  assert.ok(tiny.land>=12,'tiny kept at least 12 cells: '+tiny.land);
  assert.equal(of('raccoondump').length,1);
  // Even if ONLY a newcomer exists as rival, the raccoon still refuses to take their land.
  const {w:w2,add:add2,wait:wait2}=empty(5);
  const a=add2('A',50,75,4),b=add2('B',85,75,10);
  b.spared=w2.time+900;
  const bLand=b.land;
  w2.raccoon={x:60,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w2.time,until:w2.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance:999};
  w2.claim(a,w2.disc(60,75,3),true);
  wait2(12*HZ);
  assert.equal(b.land,bLand,'newcomer never robbed even as sole rival');
  assert.equal(w2.raccoon,null);
  books(w);books(w2);
});

test('leader or any rival can touch the bolting raccoon to get a small splash of land and send it into the sea',()=>{
  for(const catcherRole of ['leader','rival']){
    const {w,of,add,wait}=empty(6);
    const hero=add('HERO',45,75,4);
    const leader=add('BOSS',100,75,11);
    const rival=add('RIVAL',72,58,5);
    w.raccoon={x:55,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance:999};
    w.claim(hero,w.disc(55,75,3),true);
    wait(RACCOON.salute);
    // Touching during sprint (empty-handed on the way to the leader) does NOT stop it.
    rival.x=w.raccoon.x;rival.y=w.raccoon.y;
    w.tick();
    assert.equal(w.raccoon.state,'sprint','not caught on the way there');
    assert.equal(of('raccooncatch').length,0);
    // Move rival aside until raccoon bites and starts bolting back.
    rival.x=72;rival.y=58;
    for(let i=0;i<15*HZ&&w.raccoon?.state==='sprint';i++)w.tick();
    assert.equal(w.raccoon.state,'bolt');
    // Employer touching their own bolting raccoon does not trigger a rival catch.
    const catcher=catcherRole==='leader'?leader:rival;
    const catcherLand=catcher.land,heroCoins=hero.coins;
    catcher.x=w.raccoon.x;catcher.y=w.raccoon.y;
    w.tick();
    assert.equal(w.raccoon,null,'raccoon stopped and fled');
    const [[,cid,by,cx,cy,ex,ey]]=of('raccooncatch');
    assert.deepEqual([cid,by],[catcher.id,hero.id]);
    assert.ok(Math.hypot(ex-MID,ey-MID)>RADIUS,'scurries off into the sea');
    assert.ok(catcher.land>catcherLand+15,'catcher got a small splash of land: +'+(catcher.land-catcherLand));
    assert.equal(hero.coins,heroCoins,'employer did not get delivery coins');
    assert.equal(of('raccoondump').length,0);
    books(w);
  }
});

test('if you are already the leader, the raccoon shrugs and robs second place instead',()=>{
  const {w,of,add,wait}=empty(7);
  const boss=add('BOSS',50,75,12);
  const second=add('TWO',96,75,8);
  const third=add('THREE',75,112,4);
  assert.ok(boss.land>second.land&&second.land>third.land);
  w.raccoon={x:66,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance:999};
  w.claim(boss,w.disc(66,75,3),true);
  assert.equal(w.raccoon.bandit,true,'shrug + bandit masks mode');
  assert.equal(w.raccoon.to,second.id,'robs second place instead');
  assert.equal(of('raccoongo')[0][3],1);
  const secondBefore=second.land,bossCoins=boss.coins;
  for(let i=0;i<25*HZ&&w.raccoon;i++)w.tick();
  assert.ok(second.land<secondBefore-30,'second place was robbed');
  assert.equal(boss.coins,bossCoins+RACCOON.loot,'leader got +15 coins on delivery');
  books(w);
});

test('employer death or target death mid-heist stays clean and never pays a reused seat',()=>{
  const {w,of,add,wait}=empty(8);
  const hero=add('HERO',45,75,4);
  const leader=add('BOSS',100,75,11);
  const second=add('TWO',75,110,7);
  w.raccoon={x:55,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance:999};
  w.claim(hero,w.disc(55,75,3),true);
  wait(RACCOON.salute+5);
  // Target dies mid-sprint -> retargets second place!
  w.splat(leader,null,'king');
  w.tick();
  assert.equal(w.raccoon.to,second.id,'retargeted second place');
  // Now employer dies mid-sprint and a new player reuses the seat ID -> raccoon flees without paying heir!
  w.splat(hero,null,'cut');
  const heir=add('HEIR',45,75,4),heirLand=heir.land,heirCoins=heir.coins;
  assert.equal(heir.id,hero.id);
  w.tick();
  assert.equal(w.raccoon,null);
  assert.equal(of('raccoonflee').length,1);
  assert.equal(heir.land,heirLand);assert.equal(heir.coins,heirCoins);
  books(w);
});

test('bots wait 3 seconds before going for the raccoon, and bot islands stay balanced and overlap-free',()=>{
  const {w,add}=empty(9);
  const bot=add('BOT',60,75,0,{bot:true,mind:{wary:.5,greed:14,nasty:0,shake:0,plan:null,next:0,chase:null}});
  w.raccoon={x:70,y:75,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:[70,75],goalAt:999,glanceUntil:999,nextGlance:999};
  for(let i=0;i<3*HZ;i++){
    bot.mind.plan=null;bot.mind.next=0;
    steer(w,bot);
    assert.notEqual(bot.mind.rush,w.raccoon,'bot waited during first 3s');
    w.tick();
  }
  let rushed=false;
  for(let i=0;i<40&&!rushed;i++){
    bot.mind.plan=null;bot.mind.next=0;
    steer(w,bot);
    if(bot.mind.rush===w.raccoon)rushed=true;
    w.tick();
  }
  assert.ok(rushed,'bot goes for raccoon after 3s');
  // 12-minute bot island simulation across all 5 island events.
  let raccoons=0,heists=0,bites=0,dumps=0,catches=0;
  const sim=new World({random:dice(17),emit:t=>{
    if(t==='raccoon')raccoons++;
    if(t==='raccoongo')heists++;
    if(t==='raccoonbite')bites++;
    if(t==='raccoondump')dumps++;
    if(t==='raccooncatch')catches++;
  }}),spawn=()=>sim.enter(newBot(sim.alive.map(p=>p.name),sim.random));
  for(let i=0;i<12;i++)spawn();
  for(let t=0;t<HZ*60*12;t++){
    for(const p of sim.alive)if(sim.players.get(p.id)===p)sim.walk(p,steer(sim,p));
    sim.tick();
    assert.ok([sim.volcano,sim.duck||sim.mum,sim.crab,sim.cannon,sim.raccoon].filter(Boolean).length<2,'one event at a time');
    if(t%50===0&&sim.players.size<12)spawn();
    if(t%300===0)books(sim);
  }
  assert.ok(raccoons>=2,raccoons+' raccoons');
  assert.ok(heists>=2,heists+' heists');
  assert.ok(bites>=2,bites+' bites');
  assert.ok(dumps+catches>=2,'heists resolved: '+[dumps,catches]);
  books(sim);
});

test('late viewers and slow lines sync sneak, salute, sprint, bite (sand erase), bolt and dump/catch cleanly',()=>{
  const arena=new Arena({random:dice(12)}),{world:w}=arena,island=new Island(()=>{});
  const hear=text=>{const m=JSON.parse(text);if(m.t)island.load(m);else island.apply(m);};
  const s={send:m=>hear(JSON.stringify(m)),all:m=>hear(JSON.stringify(m))};
  w.volcano=null;w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.kingAt=Infinity;w.raccoonAt=0;
  for(const p of w.alive)p.spared=0;
  arena.tick();
  assert.ok(w.raccoon);
  arena.watch(s);
  assert.ok(island.raccoon);assert.equal(island.raccoon.state,0);
  // Loop the raccoon with a non-leader so it robs the biggest patch.
  const ranked=w.alive.sort((a,b)=>b.land-a.land||a.id-b.id);
  const leader=ranked[0],thief=ranked.at(-1);
  w.claim(leader,w.disc(leader.x,leader.y,8),false);
  w.claim(thief,w.disc(w.raccoon.x,w.raccoon.y,4),true);
  arena.flush();
  assert.equal(island.raccoon.state,1);assert.equal(island.raccoon.by,thief.id);
  // Rejoin mid-bolt after the bite: sand cells and swollen sack state match server!
  while(w.raccoon&&w.raccoon.state!=='bolt')arena.tick();
  assert.ok(w.raccoon);
  arena.flush();
  assert.equal(island.raccoon.state,3);
  assert.deepEqual(island.owner,w.owner,'sand bite synced cleanly to existing viewer');
  arena.leave(s);arena.watch(s);
  assert.equal(island.raccoon.state,3);assert.equal(island.raccoon.by,thief.id);
  while(w.raccoon)arena.tick();
  arena.flush();
  assert.equal(island.raccoon,null);
  assert.deepEqual(island.owner,w.owner,'final land matches after delivery/catch');
});

test('the page renders psst!, salute, yoink, swollen sack, chitter, caught squeak, leader shrug and bandit-masked ducklings on desk and phone',async t=>{
  const sounds=['psst','salute','yoink','chitter','raccoonSqueak'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(29),warm:0,storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    const foe=w.alive.find(p=>p!==me);
    for(const p of w.alive)if(p!==me&&p!==foe)w.splat(p,null,'left');
    w.enter=()=>null;w.stock=()=>{};w.volcano=null;w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=w.kingAt=Infinity;w.king=null;
    foe.bot=false;me.spared=0;foe.spared=0;
    // Place foe nearby and bigger than me for a normal leader heist + delivery!
    foe.x=Math.min(MID+RADIUS-18,me.x+24);foe.y=me.y;
    w.claim(foe,w.disc(foe.x,foe.y,9),false);
    const stampsBefore=stamps();
    w.raccoon={x:me.x+6,y:me.y,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:[me.x+10,me.y],goalAt:w.time+200,glanceUntil:w.time+60,nextGlance:w.time+200};
    w.emit('raccoon',w.raccoon.x,w.raccoon.y,0,w.raccoon.until);
    await page.run(10);
    assert.ok(page.words().includes('psst!'),'psst! bubble shown');
    // Loop the raccoon -> salute, sprint, bite, bolt home, dump!
    w.claim(me,w.disc(w.raccoon.x,w.raccoon.y,3),true);
    const words=new Set();
    let paints=0,pieces=0,frames=0;
    await page.run(150,()=>{
      for(const s of page.words())words.add(s);
      frames++;
      if(touch)for(const [name,path] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){paints++;if(Array.isArray(path))pieces+=path.length;}
    });
    assert.ok(words.has('aye aye!'),'salute bubble shown');
    assert.ok(words.has('YOINK!'),'bite word shown');
    assert.ok(words.has('COMING HOME!'),'HUD badge while bolting home');
    assert.ok(words.has('chitter!'),'happy chitter bubble on delivery');
    assert.ok(words.has('+15 COINS!'),'bonus coins word shown');
    assert.match(page.ui.toast,/HEIST COMPLETE/);
    if(touch){
      assert.ok(paints/frames<165,'phone paints with raccoon: '+paints/frames);
      assert.ok(pieces/frames<260,'phone pieces with raccoon: '+pieces/frames);
    }
    // Now make ME the leader -> raccoon shrugs, robs 2nd place, and my ducklings wear tiny bandit masks!
    w.claim(me,w.disc(me.x,me.y,13),false);
    assert.ok(me.land>foe.land);
    w.raccoon={x:me.x+16,y:me.y,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:[me.x+18,me.y],goalAt:w.time+200,glanceUntil:0,nextGlance:w.time+200};
    w.emit('raccoon',w.raccoon.x,w.raccoon.y,0,w.raccoon.until);
    await page.run(4);
    w.claim(me,w.disc(w.raccoon.x,w.raccoon.y,3),true);
    page.key('ArrowDown');
    let sawMasks=false,sawShrug=false,sawSqueak=false;
    await page.run(130,()=>{
      const cur=page.words();
      if(cur.includes('2nd place!'))sawShrug=true;
      if(page.view.parade.bandit&&page.view.parade.birds.length>0)sawMasks=true;
      // Once bolting back, have foe catch it to test squeak + sea scurry!
      if(w.raccoon?.state==='bolt'){foe.x=w.raccoon.x;foe.y=w.raccoon.y;}
      if(cur.includes('squeak!'))sawSqueak=true;
    });
    page.key('ArrowDown','keyup');
    assert.ok(sawShrug,'leader shrug bubble shown');
    assert.ok(sawMasks,'ducklings wore tiny bandit masks during leader heist');
    assert.ok(sawSqueak,'caught raccoon squeaked while scurrying to the sea');
    assert.equal(page.view.parade.bandit,false,'bandit masks came off once heist ended');
    // Calm mode renders cleanly too.
    page.view.calm=true;
    w.raccoon={x:me.x+6,y:me.y,dir:0,state:'sneak',by:0,to:0,bandit:false,born:w.time,until:w.time+RACCOON.stay,goal:null,goalAt:0,glanceUntil:w.time+50,nextGlance:w.time+200};
    w.emit('raccoon',w.raccoon.x,w.raccoon.y,0,w.raccoon.until);
    await page.run(10);
    page.view.calm=false;
    assert.ok(stamps().area-stampsBefore.area<2.5e6,'raccoon stamp area stayed small: '+(stamps().area-stampsBefore.area));
    page.close();
  }
  for(const s of sounds)assert.ok(s.mock.callCount()>=2,'sound played: '+s.mock.callCount());
});
