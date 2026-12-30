import test from 'node:test';
import assert from 'node:assert/strict';
import {World,MID,RADIUS,HZ,CRAB,DUCK,at} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {stamps} from '../public/stamp.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.artistAt=Infinity;w.stock=()=>{};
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
  assert.ok(!(w.crab&&(w.volcano||w.duck||w.mum)),'crab never overlaps volcano or duck');
};

test('hermit crab spawns about every 75s, one at a time, never with a volcano or lost duckling',()=>{
  const {w,of,wait}=empty(2);
  w.volcanoAt=10;w.crabAt=15;
  wait(10);
  assert.ok(w.volcano);assert.equal(w.crab,null);
  wait(40);
  assert.equal(w.crab,null,'crab waits for volcano');
  // Volcano burps and clears; after breather, crab spawns.
  wait(5*HZ+40*HZ);
  assert.equal(w.volcano,null);
  wait(5*HZ);
  assert.ok(w.crab);assert.equal(of('crab').length,1);
  assert.ok([1,2,3].includes(w.crab.kind),'teapot, boot or tiny castle');
  // Neither volcano nor duckling spawns while the crab is wandering.
  w.volcanoAt=w.time;w.duckAt=w.time;
  wait(15);
  assert.equal(w.volcano,null,'volcano waits for crab');
  assert.equal(w.duck,null,'duckling waits for crab');
  // Unlooped crab leaves after CRAB.stay and schedules next ~75s after birth.
  const born=w.crab.born;
  wait(CRAB.stay);
  assert.equal(w.crab,null);assert.equal(of('crabbye').length,1);
  assert.ok(w.crabAt>=born+CRAB.every-8*HZ&&w.crabAt<=born+CRAB.every+8*HZ);
  // Duckling blocks crab too.
  w.volcano=null;w.volcanoAt=Infinity;w.duckAt=w.time;w.crabAt=w.time+2;
  wait(5);
  assert.ok(w.duck);assert.equal(w.crab,null,'crab waits for duckling');
});

test('hermit crab shuffles across the island and stops now and then to peek out of its window',()=>{
  const {w,wait}=empty(3);
  w.crabAt=1;
  wait(1);
  assert.ok(w.crab);
  const startX=w.crab.x,startY=w.crab.y;
  let moved=false,peekedTicks=0,movedDuringPeek=false,resumedAfterPeek=false;
  for(let i=0;i<12*HZ;i++){
    const px=w.crab.x,py=w.crab.y;
    w.tick();
    const peeking=w.time<w.crab.peekUntil;
    assert.ok(Math.hypot(w.crab.x-MID,w.crab.y-MID)<=RADIUS-3.9,'stays on island');
    const step=Math.hypot(w.crab.x-px,w.crab.y-py);
    if(peeking){
      peekedTicks++;
      if(step>1e-6)movedDuringPeek=true;
    }else if(step>1e-4){
      if(peekedTicks>0)resumedAfterPeek=true;
      else moved=true;
    }
  }
  assert.ok(moved,'crab shuffles');
  assert.ok(Math.hypot(w.crab.x-startX,w.crab.y-startY)>2,'crab travels across the island');
  assert.ok(peekedTicks>=CRAB.peekFor-2,'crab stops to peek for ~2.4s: '+peekedTicks);
  assert.equal(movedDuringPeek,false,'crab holds still while peeking');
  assert.ok(resumedAfterPeek,'crab resumes shuffling after peeking');
});

test('looping the crab pops its house onto the player, saves them once from a cut, and gives the breaker 5 coins',()=>{
  const {w,of,add,go,wait}=empty(4);
  const hero=add('HERO',50,75,5);
  const rival=add('RIVAL',82,75,5);
  w.crab={x:62,y:75,dir:0,kind:2,born:w.time,until:w.time+CRAB.stay,goal:null,goalAt:0,peekUntil:w.time+500,nextPeek:w.time+1000};
  // Loop around the peeking crab.
  let caughtAt=0;
  for(const [x,y] of [[50,67],[68,67],[68,83],[50,83],[50,75]]){
    for(let i=0;i<400&&w.crab&&Math.hypot(x-hero.x,y-hero.y)>.5;i++){w.walk(hero,Math.atan2(y-hero.y,x-hero.x));if(!w.crab){caughtAt=w.time;break;}w.tick();}
    if(!w.crab)break;
  }
  assert.equal(w.crab,null);
  assert.equal(hero.house,2,'wearing the boot');
  assert.equal(hero.houseUntil,caughtAt+CRAB.wear);
  const [[,by,kind,cx,cy,ex,ey,until]]=of('crabpop');
  assert.deepEqual([by,kind],[hero.id,2]);
  assert.ok(Math.hypot(ex-MID,ey-MID)>RADIUS,'naked crab runs for the sea');
  assert.equal(until,hero.houseUntil);
  // Another crab won't spawn while someone still wears a house.
  w.crabAt=w.time;
  wait(5);
  assert.equal(w.crab,null,'only one crab/house at a time');
  // Hero walks out on a risky loop, rival cuts their tail!
  const landBefore=hero.land,rivalCoins=rival.coins;
  go(hero,[76,75]);
  assert.equal(hero.out,true);
  assert.ok(hero.cells.length>3);
  // Put rival right on hero's tail.
  rival.x=70;rival.y=75;
  w.tick();
  // House shattered instead of splatting hero!
  assert.equal(w.players.get(hero.id),hero,'hero kept their life');
  assert.equal(hero.land,landBefore,'hero kept their land');
  assert.equal(hero.out,false,'tail snapped back');
  assert.equal(hero.cells.length,0,'lost the loop');
  assert.equal(w.owner[at(hero.x,hero.y)],hero.id,'landed safely at home');
  assert.equal(hero.house,0,'house is gone');
  assert.equal(rival.coins,rivalCoins+CRAB.bounty,'breaker got 5 coins');
  assert.equal(of('shatter').length,1);
  assert.equal(of('splat').length,0);
  // Now without a house, a second cut splats hero normally!
  rival.x=82;rival.y=75;
  go(hero,[76,75]);
  assert.equal(hero.out,true);
  rival.x=70;rival.y=75;
  w.tick();
  assert.equal(w.players.has(hero.id),false,'second hit splats');
  assert.equal(hero.end.how,'cut');
  books(w);
});

test('bubble spares the house, King and Mum break it safely, and losing all land still splats',()=>{
  const {w,of,add,wait}=empty(5);
  const hero=add('HERO',55,75,5);
  const rival=add('RIVAL',85,75,5);
  hero.house=1;hero.houseUntil=w.time+CRAB.wear;
  hero.bubble=w.time+100;
  // With a bubble, a cut clangs and does NOT waste the house.
  hero.out=true;hero.x=72;hero.y=75;hero.cells=[at(66,75)];w.trail[at(66,75)]|=1<<(hero.id-1);
  rival.x=66;rival.y=75;
  w.tick();
  assert.equal(hero.house,1,'bubble protected house');
  assert.equal(of('clang').length,1);
  assert.equal(of('shatter').length,0);
  // Bubble expires, rival steps away, Slop King steps on tail -> house breaks, hero snaps home, no bounty.
  hero.bubble=0;rival.x=85;rival.y=75;
  w.king={x:66,y:75,dir:0,goal:[66,75],until:w.time+500,dizzy:0};
  w.tick();
  assert.equal(hero.house,0,'king broke house');
  assert.equal(w.players.get(hero.id),hero,'saved from king');
  assert.equal(w.owner[at(hero.x,hero.y)],hero.id);
  assert.equal(of('shatter').at(-1)[2],0,'no player breaker for king');
  // Giant mum breaks house and awards 5 coins to rescuer!
  hero.house=3;hero.houseUntil=w.time+CRAB.wear;
  hero.out=true;hero.x=72;hero.y=75;hero.cells=[at(66,75)];w.trail[at(66,75)]|=1<<(hero.id-1);
  const rc=rival.coins;
  rival.dir=Math.PI;
  w.duck={x:85,y:75,born:w.time,until:w.time+DUCK.stay};
  w.rescue(rival);
  w.king=null;
  wait(DUCK.warn+3*HZ);
  assert.equal(hero.house,0,'mum broke house');
  assert.equal(w.players.get(hero.id),hero,'saved from mum');
  assert.equal(rival.coins,rc+CRAB.bounty,'mum owner got 5 coins');
  // If rival swallows all of hero's land at once, there is no home left so hero splats.
  hero.house=2;hero.houseUntil=w.time+CRAB.wear;
  w.claim(rival,w.disc(55,75,12),true);
  assert.equal(w.players.has(hero.id),false,'no land left -> splatted');
  books(w);
});

test('house lasts 40 seconds, wobbles in the last 5 seconds, then the crab reclaims it',()=>{
  const arena=new Arena({random:dice(6)}),{world:w}=arena;
  w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.kingAt=Infinity;
  const p=w.alive[0];
  p.house=3;p.houseUntil=w.time+CRAB.wear;
  assert.equal((arena.flags(p)>>4)&3,3,'house kind in flags');
  assert.equal(arena.flags(p)&64,0,'steady before last 5s');
  for(let i=0;i<CRAB.wear-CRAB.wobble-1;i++)w.tick();
  assert.equal(arena.flags(p)&64,0,'still steady just before 35s');
  w.tick();
  assert.equal(arena.flags(p)&64,64,'wobbling in the last 5s');
  for(let i=0;i<CRAB.wobble-1;i++)w.tick();
  assert.equal(p.house,3,'still wearing at 39.97s');
  w.tick();
  assert.equal(p.house,0,'crab reclaimed house at 40s');
  assert.equal(arena.flags(p)&112,0,'house and wobble flags cleared');
  assert.ok(arena.news.some(e=>e[0]==='reclaim'&&e[1]===p.id&&e[2]===3));
});

test('bots wait 3 seconds before going for the crab, and bot islands stay balanced and overlap-free',()=>{
  // Verify the 3-second bot head-start rule directly.
  const {w,add}=empty(7);
  const bot=add('BOT',60,75,0,{bot:true,mind:{wary:.5,greed:14,nasty:0,shake:0,plan:null,next:0,chase:null}});
  w.crab={x:70,y:75,dir:0,kind:1,born:w.time,until:w.time+CRAB.stay,goal:[70,75],goalAt:999,peekUntil:999,nextPeek:999};
  for(let i=0;i<3*HZ;i++){
    bot.mind.plan=null;bot.mind.next=0;
    steer(w,bot);
    assert.notEqual(bot.mind.rush,w.crab,'bot waited during first 3s');
    w.tick();
  }
  let rushed=false;
  for(let i=0;i<40&&!rushed;i++){
    bot.mind.plan=null;bot.mind.next=0;
    steer(w,bot);
    if(bot.mind.rush===w.crab)rushed=true;
    w.tick();
  }
  assert.ok(rushed,'bot goes for crab after 3s');
  // Full 6-minute bot island simulation.
  let crabs=0,pops=0,shatters=0,reclaims=0,volcs=0,ducks=0;
  const sim=new World({random:dice(19),emit:t=>{
    if(t==='crab'){crabs++;assert.equal(sim.volcano,null);assert.equal(sim.duck,null);assert.equal(sim.mum,null);}
    if(t==='crabpop')pops++;
    if(t==='shatter')shatters++;
    if(t==='reclaim')reclaims++;
    if(t==='smoke'){volcs++;assert.equal(sim.crab,null);}
    if(t==='duck'){ducks++;assert.equal(sim.crab,null);}
  }}),spawn=()=>sim.enter(newBot(sim.alive.map(p=>p.name),sim.random));
  for(let i=0;i<12;i++)spawn();
  for(let t=0;t<HZ*60*6;t++){
    for(const p of sim.alive)if(sim.players.get(p.id)===p)sim.walk(p,steer(sim,p));
    sim.tick();
    assert.ok(!(sim.crab&&(sim.volcano||sim.duck||sim.mum)));
    if(t%50===0&&sim.players.size<12)spawn();
    if(t%300===0)books(sim);
  }
  assert.ok(crabs>=2,crabs+' crabs');
  assert.ok(pops>=1,pops+' crab houses looped');
  assert.ok(shatters+reclaims>=1,'houses broke or were reclaimed: '+[shatters,reclaims]);
  assert.ok(volcs>=2&&ducks>=1,'volcs/ducks still happen: '+[volcs,ducks]);
  books(sim);
});

test('late viewers and slow lines sync wandering crab, peeking, wearing house, wobble, shatter and reclaim',()=>{
  const arena=new Arena({random:dice(12)}),{world:w}=arena,island=new Island(()=>{});
  const hear=text=>{const m=JSON.parse(text);if(m.t)island.load(m);else island.apply(m);};
  const s={send:m=>hear(JSON.stringify(m)),all:m=>hear(JSON.stringify(m))};
  w.volcano=null;w.volcanoAt=w.duckAt=w.cannonAt=w.kingAt=Infinity;w.crabAt=0;
  arena.tick();
  assert.ok(w.crab);
  arena.watch(s);
  assert.ok(island.crab);
  assert.equal(island.crab.kind,w.crab.kind);
  // Loop the crab; viewer sees house immediately.
  const p=w.alive[0];
  w.claim(p,w.disc(w.crab.x,w.crab.y,4),true);
  arena.flush();
  assert.equal(island.crab,null);
  assert.equal((island.players.get(p.id).flags>>4)&3,p.house);
  assert.equal(island.houses.get(p.id).until,p.houseUntil);
  // Rejoin mid-wear during wobble window: sees house + wobble flag + exact deadline!
  w.time=p.houseUntil-3*HZ;
  arena.leave(s);arena.watch(s);
  assert.equal((island.players.get(p.id).flags>>4)&3,p.house);
  assert.equal(island.players.get(p.id).flags&64,64);
  assert.equal(island.houses.get(p.id).until,p.houseUntil);
  // Let crab reclaim house -> cleared on client.
  for(let i=0;i<3*HZ+2;i++)arena.tick();
  arena.flush();
  assert.equal(island.houses.has(p.id),false);
  assert.equal(island.players.get(p.id).flags&112,0);
});

test('the page renders knock knock, all 3 houses with hat on roof, naked pink crab, wobble, shatter and reclaim on desk and phone',async t=>{
  const sounds=['knock','crabPlop','squeak','shatter','reclaim'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(27),warm:0,storage:{slopraider_loops_v1:true,slopraider_hats_v1:{coins:500,owned:[5],hat:5}}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    const foe=w.alive.find(p=>p!==me);
    for(const p of w.alive)if(p!==me&&p!==foe)w.splat(p,null,'left');
    w.enter=()=>null;w.stock=()=>{};w.volcano=null;w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.kingAt=Infinity;w.king=null;
    foe.bot=false;me.spared=0;foe.spared=0;
    const stampsBefore=stamps();
    // Test all three houses (teapot, boot, tiny castle): knock knock bubble, peeking, and wearing with hat on roof.
    for(const kind of [1,2,3]){
      w.crab={x:me.x+6,y:me.y,dir:0,kind,born:w.time,until:w.time+CRAB.stay,goal:[me.x+12,me.y],goalAt:w.time+200,peekUntil:kind===2?w.time+200:0,nextPeek:w.time+200};
      w.emit('crab',w.crab.x,w.crab.y,0,kind,w.crab.until);
      await page.run(8);
      assert.ok(page.words().includes('knock knock'),'knock knock bubble shown for house '+kind);
      // Loop the crab!
      w.claim(me,w.disc(w.crab.x,w.crab.y,4),true);
      const words=new Set();
      let paints=0,pieces=0,frames=0;
      await page.run(35,()=>{
        for(const s of page.words())words.add(s);
        frames++;
        if(touch)for(const [name,path] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){paints++;if(Array.isArray(path))pieces+=path.length;}
      });
      assert.ok(words.has("don't look!"),"naked pink crab squeaks don't look! ("+kind+")");
      assert.ok(words.has('HOUSE ARMOR'),'HUD shows house armor badge');
      if(touch){
        assert.ok(paints/frames<165,'phone paints with crab/house: '+paints/frames);
        assert.ok(pieces/frames<260,'phone pieces with crab/house: '+pieces/frames);
      }
      if(kind===1){
        // Rival cuts my tail -> house shatters, tail snaps back, I survive safely at home!
        me.out=true;me.x=me.x+10;me.cells=[at(me.x-4,me.y)];w.trail[at(me.x-4,me.y)]|=1<<(me.id-1);
        foe.x=me.x-4;foe.y=me.y;
        w.tick(); // Resolve the staged contact before queued input can close the tail.
        const shatterWords=new Set();
        await page.run(15,()=>{for(const s of page.words())shatterWords.add(s);});
        assert.equal(w.players.get(me.id),me,'survived cut via house armor');
        assert.equal(me.house,0);
        assert.match(page.ui.toast,/BACK HOME SAFE/);
      }else if(kind===2){
        // Jump into the last 5 seconds -> wobbling badge, then crab scurries up and reclaims it!
        me.houseUntil=w.time+4*HZ;
        const endWords=new Set();
        await page.run(16,()=>{for(const s of page.words())endWords.add(s);});
        assert.ok(endWords.has('WOBBLING!'),'HUD shows wobbling in last 5s');
        me.houseUntil=w.time+1;
        const reclaimWords=new Set();
        await page.run(45,()=>{for(const s of page.words())reclaimWords.add(s);});
        assert.equal(me.house,0);
        assert.match(page.ui.toast,/TOOK ITS HOUSE BACK/);
        assert.ok(reclaimWords.has('MINE!'),'reclaiming crab says MINE!');
      }else{
        // Calm mode renders house + crown + hat cleanly too.
        page.view.calm=true;
        w.crown=me;w.kingAt=w.time+500;
        await page.run(12);
        page.view.calm=false;
        me.house=0;me.houseUntil=0;
      }
    }
    assert.ok(stamps().area-stampsBefore.area<2.5e6,'crab/house stamp area stayed small: '+(stamps().area-stampsBefore.area));
    page.close();
  }
  for(const s of sounds)assert.ok(s.mock.callCount()>=2,'sound played: '+s.mock.callCount());
});
