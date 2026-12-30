import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,MID,RADIUS,HZ,DUCK,KING,at} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {stamps} from '../public/stamp.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.cannonAt=Infinity;w.stock=()=>{};
  const add=(name,x,y)=>{w.home=()=>[x,y];const p=w.enter({name});p.spared=0;return p;};
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  return {w,news,add,go,wait,of:type=>news.filter(e=>e[0]===type)};
}
const books=w=>{for(const p of w.players.values())assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));};

test('lost duckling comes about every 90 seconds, never at the same time as a volcano',()=>{
  const {w,of,wait}=empty(2);
  w.volcanoAt=10;w.duckAt=15;
  wait(10);
  assert.ok(w.volcano);assert.equal(w.duck,null);
  wait(40);
  assert.equal(w.duck,null,'never spawns while a volcano is active');
  // Volcano burps and clears; after breather, duckling spawns.
  wait(5*HZ+40*HZ);
  assert.equal(w.volcano,null);
  wait(5*HZ);
  assert.ok(w.duck);assert.equal(of('duck').length,1);
  // Volcano must not spawn while the lost duckling is sitting there.
  w.volcanoAt=w.time;
  wait(10);
  assert.equal(w.volcano,null,'volcano waits for lost duckling');
  // Unrescued duckling leaves after stay, scheduling next one ~90s after birth.
  const born=w.duck.born;
  wait(DUCK.stay);
  assert.equal(w.duck,null);assert.equal(of('duckbye').length,1);
  assert.ok(w.duckAt>=born+DUCK.every-8*HZ&&w.duckAt<=born+DUCK.every+8*HZ);
});

test('looping the duckling summons giant mum: 1s warning, ~6s straight stomp of webbed footprints to the beach',()=>{
  const {w,of,add,go,wait}=empty(3),p=add('A',55,75);
  w.duck={x:65,y:75,born:w.time,until:w.time+DUCK.stay};
  // Loop clockwise around the duckling and stop as soon as the loop closes.
  for(const [x,y] of [[55,67],[71,67],[71,83],[52,83],[52,75],[55,75]]){
    for(let i=0;i<400&&!w.mum&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));if(w.mum)break;w.tick();}
    if(w.mum)break;
  }
  assert.equal(w.duck,null);assert.ok(w.mum);
  const [[,id,x0,y0,ex,ey,dir,goTick,atBeach,until]]=of('mum');
  assert.equal(id,p.id);
  assert.equal(goTick,w.time+DUCK.warn);
  assert.ok(Math.hypot(ex-MID,ey-MID)>RADIUS-2,'reaches the beach');
  const walkSecs=(atBeach-goTick)/HZ;
  assert.ok(walkSecs>=4.5&&walkSecs<=7.5,'walk duration '+walkSecs+'s');
  // During the 1-second dotted-line warning, mum has not stamped any footprints yet.
  const landAtWarn=p.land;
  wait(DUCK.warn-1);
  assert.equal(of('foot').length,0);assert.equal(p.land,landAtWarn);
  // She walks straight across the island, leaving big webbed footprints in p's color.
  wait(atBeach-w.time+1);
  const feet=of('foot');
  assert.ok(feet.length>=10,feet.length+' footprints');
  assert.ok(p.land>landAtWarn+180,'won '+(p.land-landAtWarn)+' cells');
  assert.ok(of('land').some(e=>e[2]===3));
  assert.equal(of('mumdive').length,1);
  // Check footprints march in a straight line in p's walking direction.
  const ux=Math.cos(dir/100),uy=Math.sin(dir/100);
  for(const [,fid,fx,fy] of feet){
    assert.equal(fid,p.id);
    const perp=Math.abs((fx-x0)*-uy+(fy-y0)*ux);
    assert.ok(perp<2.2,'footprint stayed on path, perp='+perp);
  }
  // Finishes beach dive and clears cleanly.
  wait(until-w.time+2);
  assert.equal(w.mum,null);
  books(w);
});

test('mum splats rival tails with credit, gently bumps safe players, spares newcomer patches and last land',()=>{
  const {w,of,add,wait}=empty(4);
  const hero=add('HERO',40,75);
  const victim=add('VIC',70,75);
  const newbie=add('NEW',85,75);
  const bubbled=add('BUB',100,75);
  const tiny=add('TINY',115,75);
  // Victim has a tail directly in mum's eastward path.
  victim.out=true;victim.x=70;victim.y=68;victim.cells=[at(70,75),at(70,74)];
  for(const c of victim.cells)w.trail[c]|=1<<(victim.id-1);
  // Newcomer is spared (just arrived) right in her path.
  newbie.spared=w.time+300;
  const newbieLand=newbie.land;
  // Bubbled player has a bubble and a tail right in her path.
  bubbled.bubble=w.time+300;bubbled.out=true;bubbled.x=100;bubbled.y=75;bubbled.cells=[at(100,75),at(100,74)];
  for(const c of bubbled.cells)w.trail[c]|=1<<(bubbled.id-1);
  // Tiny has a small unprotected patch; footprints must never take their last bit of land.
  w.owner.forEach((o,i)=>{if(o===tiny.id)w.owner[i]=0;});
  tiny.land=0;
  w.claim(tiny,w.disc(115,75,2.4),false); // ~16 cells
  // Hero rescues duckling facing east (dir=0), and also has a tail behind mum (must not be cut).
  hero.dir=0;hero.out=true;hero.cells=[at(46,75)];w.trail[at(46,75)]|=1<<(hero.id-1);
  w.duck={x:40,y:75,born:w.time,until:w.time+DUCK.stay};
  w.rescue(hero);
  wait(w.mum.until-w.time+2);
  // Victim was splatted by mum with credit to hero.
  assert.equal(w.players.has(victim.id),false);
  assert.equal(victim.end.how,'mum');assert.equal(victim.end.by,hero);
  assert.equal(hero.kills,1);assert.equal(hero.coins,10);
  // Hero's own tail was never cut.
  assert.equal(w.players.has(hero.id),true);
  // Safe players survived and got gentle bumps; newcomer patch untouched!
  assert.equal(w.players.has(newbie.id),true);
  assert.equal(newbie.land,newbieLand,'newcomer patch untouched');
  assert.equal(w.players.has(bubbled.id),true);
  assert.ok(of('bump').some(e=>e[1]===newbie.id));
  assert.ok(of('bump').some(e=>e[1]===bubbled.id));
  // Tiny kept at least CRUMB (12) cells and was never splatted.
  assert.equal(w.players.has(tiny.id),true);
  assert.ok(tiny.land>=12,'tiny kept '+tiny.land+' cells');
  books(w);
});

test('if the rescuer dies mid-stomp, mum never paints land for a dead player or reused seat',()=>{
  const {w,add,wait}=empty(5);
  const hero=add('HERO',40,75);
  hero.dir=0;
  w.duck={x:40,y:75,born:w.time,until:w.time+DUCK.stay};
  w.rescue(hero);
  wait(DUCK.warn+10);
  w.splat(hero,null,'cut');
  const heir=add('HEIR',40,115),heirLand=heir.land;
  assert.equal(heir.id,hero.id);
  wait(w.mum.until-w.time+2);
  assert.equal(heir.land,heirLand);
  assert.equal(w.mum,null);
  books(w);
});

test('bumping the Slop King sits him dizzy for 5 seconds so he can be safely looped',()=>{
  const {w,of,add,wait}=empty(6);
  const hero=add('HERO',45,75);
  const walker=add('WALK',75,55);
  w.king={x:62,y:75,dir:Math.PI,goal:[45,75],until:500,dizzy:0};
  hero.dir=0;
  w.duck={x:45,y:75,born:w.time,until:w.time+DUCK.stay};
  w.rescue(hero);
  wait(DUCK.warn+3*HZ);
  assert.equal(of('kingdizzy').length,1);
  assert.ok(w.king.dizzy>w.time);
  const kx=w.king.x,ky=w.king.y;
  // While dizzy he sits still and does not trample tails right next to him.
  walker.out=true;walker.x=kx+3;walker.y=ky;walker.cells=[at(kx,ky)];w.trail[at(kx,ky)]|=1<<(walker.id-1);
  wait(20);
  assert.equal(w.king.x,kx);assert.equal(w.king.y,ky);
  assert.equal(w.players.has(walker.id),true,'dizzy king does not trample tails');
  // Loop the dizzy King!
  w.claim(walker,[at(kx,ky)],true);
  assert.equal(w.king,null);assert.equal(w.crown,walker);assert.equal(walker.kings,1);
  // Check a second dizzy King wakes back up after 5 seconds.
  w.king={x:80,y:80,dir:0,goal:[100,80],until:w.time+500,dizzy:w.time+DUCK.dizzy};
  wait(DUCK.dizzy-1);assert.equal(w.king.x,80);
  wait(5);assert.notEqual(w.king.x,80,'king walks again after 5s');
  books(w);
});

test('late viewers and slow lines sync lost duckling, giant mum, dizzy king, and footprint land',()=>{
  const arena=new Arena({random:dice(9)}),{world:w}=arena,island=new Island(()=>{});
  const hear=text=>{const m=JSON.parse(text);if(m.t)island.load(m);else island.apply(m);};
  const s={send:m=>hear(JSON.stringify(m)),all:m=>hear(JSON.stringify(m))};
  w.volcano=null;w.volcanoAt=w.cannonAt=Infinity;w.duckAt=0;
  arena.tick();
  assert.ok(w.duck);
  arena.watch(s);
  assert.deepEqual([island.duck.x,island.duck.y],[w.duck.x,w.duck.y]);
  const p=w.alive[0];
  w.king={x:p.x+Math.cos(p.dir)*10,y:p.y+Math.sin(p.dir)*10,dir:0,goal:null,until:0,dizzy:w.time+DUCK.dizzy};
  w.claim(p,w.disc(w.duck.x,w.duck.y,4),true);
  arena.flush();
  assert.equal(island.duck,null);assert.ok(island.mum);assert.equal(island.mum.id,p.id);
  // Rejoin mid-walk: sees mum and dizzy king right away.
  for(let i=0;i<DUCK.warn+20;i++)arena.tick();
  arena.leave(s);arena.watch(s);
  assert.ok(island.mum);assert.equal(island.mum.id,p.id);
  assert.ok(island.king.dizzy>w.time);
  while(w.mum)arena.tick();
  arena.flush();
  assert.deepEqual(island.owner,w.owner);
});

test('bot island spawns ducklings and volcanoes without ever overlapping, and keeps books clean',()=>{
  let ducks=0,mums=0,volcs=0;
  const w=new World({random:dice(11),emit:t=>{
    if(t==='duck'){ducks++;assert.equal(w.volcano,null,'no volcano during duck');}
    if(t==='mum')mums++;
    if(t==='smoke'){volcs++;assert.equal(w.duck,null,'no duck during volcano');assert.equal(w.mum,null,'no mum during volcano');}
  }}),bot=()=>w.enter(newBot(w.alive.map(p=>p.name),w.random));
  for(let i=0;i<12;i++)bot();
  for(let t=0;t<HZ*60*9;t++){
    for(const p of w.alive)if(w.players.get(p.id)===p)w.walk(p,steer(w,p));
    w.tick();
    assert.ok(!(w.volcano&&(w.duck||w.mum)),'never volcano + duck/mum at once');
    if(t%50===0&&w.players.size<12)bot();
  }
  assert.ok(ducks>=2,ducks+' ducklings');assert.ok(volcs>=3,volcs+' volcanoes');
  assert.ok(mums>=1,mums+' rescues');
  books(w);
});

test('the page shows peep bubble, stamped mum & footprints, saluting tail ducks, dizzy king, wink & beach splash on desk and phone',async t=>{
  const quack=t.mock.method(play,'bigQuack'),bonk=t.mock.method(play,'bonk'),
    wink=t.mock.method(play,'wink'),splash=t.mock.method(play,'bigSplash');
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(21),warm:0,storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    for(const p of w.alive)if(p!==me)w.splat(p,null,'left');
    w.enter=()=>null;w.stock=()=>{};w.volcano=null;w.volcanoAt=w.cannonAt=Infinity;w.duckAt=Infinity;
    w.king=null;w.kingAt=Infinity;
    me.spared=1e9;
    // Place lost duckling right beside me so "peep!" bubble is visible on screen.
    w.duck={x:Math.floor(me.x)+7.5,y:Math.floor(me.y)+.5,born:w.time,until:w.time+DUCK.stay};
    w.emit('duck',w.duck.x,w.duck.y,w.duck.until);
    await page.run(12);
    assert.ok(page.words().includes('peep!'),'peep bubble shown');
    // Put a Slop King walking right into mum's eastward path so she bumps him dizzy!
    me.dir=0;
    w.king={x:Math.min(MID+RADIUS-18,me.x+16),y:me.y,dir:Math.PI,goal:[me.x,me.y],until:w.time+500,dizzy:0};
    // Claim the lost duckling to summon giant mum!
    const stampsBefore=stamps();
    w.claim(me,w.disc(w.duck.x,w.duck.y,4),true);
    await page.run(12);
    assert.ok(page.ui.island.mum);
    assert.match(page.ui.toast,/MUM IS HERE/);
    // Walk out alongside mum so our own tail ducklings pop out and salute as she walks past!
    page.key('ArrowDown');
    let saluted=false,paints=0,pieces=0,frames=0;
    await page.run(140,()=>{
      frames++;
      if(touch){
        for(const [name,path] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){paints++;if(Array.isArray(path))pieces+=path.length;}
      }
      if(page.view.parade.birds.some(b=>b.salute))saluted=true;
    });
    page.key('ArrowDown','keyup');
    assert.ok(saluted,'tail ducklings saluted as mum walked past');
    assert.ok(page.view.footprints.length>=3,'webbed footprints drawn');
    if(touch){
      assert.ok(paints/frames<165,'phone paints with mum: '+paints/frames);
      assert.ok(pieces/frames<240,'phone pieces with mum: '+pieces/frames);
    }
    // Jump camera to the beach to watch mum scoop, wink, and dive with an enormous splash!
    const m=w.mum;
    if(m){
      w.walk=()=>{};
      me.x=m.ex;me.y=m.ey;
      page.ui.look=[m.ex,m.ey];page.view.x=m.ex;page.view.y=m.ey;
      while(w.time<m.atBeach-2){arena.tick();}
      await page.run(140);
    }
    assert.equal(w.mum,null);
    assert.ok(stamps().area-stampsBefore.area<2.5e6,'mum and footprints stamp area stayed small: '+(stamps().area-stampsBefore.area));
    // Calm (reduced motion) mode renders cleanly too.
    page.view.calm=true;
    w.duck={x:Math.floor(me.x)+6.5,y:Math.floor(me.y)+.5,born:w.time,until:w.time+DUCK.stay};
    w.emit('duck',w.duck.x,w.duck.y,w.duck.until);
    await page.run(10);
    w.claim(me,w.disc(w.duck.x,w.duck.y,4),true);
    await page.run(60);
    page.close();
  }
  assert.ok(quack.mock.callCount()>=2,'bigQuack played');
  assert.ok(bonk.mock.callCount()>=2,'king bonk played');
  assert.ok(wink.mock.callCount()>=2,'beach wink played');
  assert.ok(splash.mock.callCount()>=2,'enormous beach splash played');
});
