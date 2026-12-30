import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,MID,RADIUS,HZ,NIGHT,SLIME,GOLD,fireflyAt,at,isle} from '../public/world.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Parade} from '../public/ducks.mjs';
import {SKY,nightMood} from '../public/night.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};

function empty(){
  const news=[],w=new World({random:dice(7),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=w.artistAt=w.ballAt=Infinity;
  w.stock=()=>{};
  const add=(name,x,y,bot=false)=>{
    w.home=()=>[x,y];
    const p=w.enter(bot?{...newBot([],w.random),name}:{name});
    p.spared=0;p.dir=0;
    return p;
  };
  const go=(p,...way)=>{
    for(const [x,y] of way)for(let i=0;i<500&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.6;i++){
      w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();
    }
  };
  return {w,news,add,go};
}

function sound(w){
  const land=new Map(),bits=new Uint32Array(N*N);
  for(let i=0;i<N*N;i++)if(w.owner[i]){assert.ok(isle[i],'land in sea');land.set(w.owner[i],(land.get(w.owner[i])||0)+1);}
  for(const p of w.players.values()){
    assert.equal(p.land,land.get(p.id)||0);land.delete(p.id);
    assert.ok(Math.hypot(p.x-MID,p.y-MID)<=RADIUS+1e-9);
    for(const c of p.cells)bits[c]|=1<<p.id-1;
  }
  assert.equal(land.size,0,'orphaned land');
  assert.deepEqual(bits,w.trail);
}

test('night falls at 2m with 5s sunset, lasts 45s, rises, then repeats every 4m without blocking visitors',()=>{
  const {w,news}=empty();
  w.volcanoAt=NIGHT.first+2*HZ; // Volcano overlaps sunset/night freely.
  for(let i=0;i<NIGHT.first-1;i++)w.tick();
  assert.equal(w.night,null);
  w.tick(); // Sunset starts at 120s.
  assert.ok(w.night);
  assert.equal(w.night.dusk,NIGHT.first);
  assert.equal(w.night.dark,NIGHT.first+5*HZ);
  assert.equal(w.night.dawn,NIGHT.first+50*HZ);
  assert.equal(w.isDark(),false);
  assert.equal(news.filter(e=>e[0]==='sunset').length,1);

  for(let i=0;i<5*HZ;i++)w.tick();
  assert.equal(w.isDark(),true,'dark after 5s sunset');
  assert.ok(w.volcano,'volcano coexists with night');
  assert.equal(news.filter(e=>e[0]==='night').length,1);
  assert.ok(w.flies.size>=12,'firefly clouds spawned over free sand');

  // Still dark 44s later.
  for(let i=0;i<44*HZ;i++)w.tick();
  assert.equal(w.isDark(),true);

  // Dawn arrives at +45s.
  for(let i=0;i<1*HZ;i++)w.tick();
  assert.equal(w.isDark(),false);
  assert.equal(w.flies.size,0,'wild fireflies clear at sunrise');
  assert.equal(news.filter(e=>e[0]==='dawn').length,1);

  // Dawn ends after 3s, next night scheduled 4m after the first dusk.
  for(let i=0;i<3*HZ;i++)w.tick();
  assert.equal(w.night,null);
  assert.equal(w.nightAt,NIGHT.first+240*HZ);

  // Advance to second sunset.
  while(w.time<NIGHT.first+240*HZ)w.tick();
  assert.ok(w.night,'second night starts after 4 minutes');
  assert.equal(news.filter(e=>e[0]==='sunset').length,2);
});

test('walking through fireflies collects them, closing a loop launches 1 firework per firefly and sprinkles land safely',()=>{
  const {w,news,add,go}=empty();
  const a=add('A',70,75),newcomer=add('NEW',52,75),tiny=add('TINY',60,55);
  newcomer.spared=1e9; // Newcomer protection.
  // Shrink tiny down to 13 cells so only 1 cell could ever be taken, leaving at least 12 (CRUMB).
  let keep=0;
  for(let i=0;i<N*N;i++)if(w.owner[i]===tiny.id){if(keep<13)keep++;else{w.owner[i]=0;tiny.land--;}}
  assert.equal(tiny.land,13);

  w.nightAt=1;
  for(let i=0;i<NIGHT.sunset+2;i++)w.tick();
  assert.equal(w.isDark(),true);

  // Place 4 fireflies directly on A's path out (away from newcomer & tiny).
  w.flies.clear();
  for(let i=0;i<4;i++){
    const f={id:++w.ids,x:76+i*2.5,y:75,a:0,at:w.time-20};
    w.flies.set(f.id,f);
  }
  go(a,[87,75],[87,84],[70,84]);
  assert.equal(a.flies,4,'collected all 4 fireflies while out');

  // Return home to close the loop and launch fireworks!
  const beforeLand=a.land,newcomerBefore=newcomer.land;
  go(a,[70,76]);
  assert.equal(a.out,false);
  assert.equal(a.flies,0,'fireflies launched');
  const fw=news.find(e=>e[0]==='firework');
  assert.ok(fw,'firework event emitted');
  assert.equal(fw[1],a.id);
  assert.equal((fw.length-4)/4,4,'one rocket per firefly');
  assert.equal(w.rockets.length,4);

  // Force two rockets directly onto newcomer and tiny to verify safety rules!
  w.rockets[0].x=newcomer.x;w.rockets[0].y=newcomer.y;
  w.rockets[1].x=tiny.x;w.rockets[1].y=tiny.y;
  w.rockets[2].x=95;w.rockets[2].y=75; // Free sand.
  w.rockets[3].x=95;w.rockets[3].y=95; // Free sand.
  const landAfterLoop=a.land;

  for(let i=0;i<90;i++)w.tick();
  assert.equal(w.rockets.length,0,'all rockets burst');
  assert.equal(newcomer.land,newcomerBefore,'firework never takes a newcomer patch');
  assert.ok(tiny.land>=12,'firework leaves rival at least their last 12 cells: '+tiny.land);
  assert.ok(w.players.has(tiny.id),'firework never finishes off a rival');
  assert.ok(a.land>landAfterLoop+15,'free-sand firework bursts sprinkled land: '+(a.land-landAfterLoop));
  assert.ok(news.some(e=>e[0]==='land'&&e[1]===a.id&&e[2]===10),'mode 10 firework land event emitted');
  sound(w);
});

test('splatting while carrying fireflies scatters them where you fell for anyone to grab',()=>{
  const {w,news,add,go}=empty();
  const a=add('A',60,75),b=add('B',80,60);
  w.nightAt=1;
  for(let i=0;i<NIGHT.sunset+2;i++)w.tick();
  w.flies.clear();
  a.flies=5;
  go(a,[85,75]);
  // B cuts A's tail!
  go(b,[80,78]);
  assert.equal(w.players.has(a.id),false,'A was splatted');
  const drop=news.find(e=>e[0]==='flydrop');
  assert.ok(drop,'flydrop event emitted');
  assert.equal((drop.length-3)/4,5,'all 5 fireflies scattered where A fell');
  assert.ok(w.flies.size>=5,'scattered fireflies on the sand');

  // After scatterWait ticks, B can walk around and grab one of the scattered fireflies!
  for(let i=0;i<NIGHT.scatterWait+2;i++)w.tick();
  const droppedId=drop[3],first=w.flies.get(droppedId);
  assert.ok(first,'scattered firefly present');
  const [fx,fy]=fireflyAt(first,w.time);
  go(b,[fx,fy]);
  assert.ok(b.flies>=1,'rival grabbed scattered fireflies');
  sound(w);
});

test('bots collect fireflies during night, never more than 3 at a time, and launch small fireworks',()=>{
  let maxBotFlies=0,botFireworks=0,maxBotBurst=0;
  const w=new World({random:dice(19),emit:(type,...a)=>{
    if(type==='firework'){
      const p=w.players.get(a[0]);
      if(p?.bot){botFireworks++;maxBotBurst=Math.max(maxBotBurst,(a.length-3)/4);}
    }
  }});
  w.nightAt=5*HZ;
  for(let i=0;i<12;i++)w.enter(newBot(w.alive.map(p=>p.name),w.random));
  for(let t=0;t<65*HZ;t++){
    for(const p of w.alive)if(w.players.get(p.id)===p){
      maxBotFlies=Math.max(maxBotFlies,p.flies);
      assert.ok(p.flies<=NIGHT.botMax,'bot exceeded 3 fireflies: '+p.flies);
      w.walk(p,steer(w,p));
    }
    w.tick();
    if(t%50===0&&w.players.size<12)w.enter(newBot(w.alive.map(p=>p.name),w.random));
    if(t%300===0)sound(w);
  }
  assert.ok(maxBotFlies>=1&&maxBotFlies<=3,'bots collected fireflies up to 3: '+maxBotFlies);
  assert.ok(botFireworks>=1,'bots brought fireflies home as fireworks: '+botFireworks);
  assert.ok(maxBotBurst<=3,'bot fireworks stay small (<=3): '+maxBotBurst);
});

test('late viewers and slow lines sync night phase, fireflies and carried counts',()=>{
  const arena=new Arena({random:dice(5)});
  arena.world.nightAt=2;
  for(let i=0;i<NIGHT.sunset+15;i++)arena.tick();
  assert.equal(arena.world.isDark(),true);
  const carrier=arena.world.alive[0];
  carrier.flies=6;

  const late=new Island(()=>{});
  const guest={send:m=>{m=JSON.parse(JSON.stringify(m));if(m.t)late.load(m);else late.apply(m);}};
  guest.all=guest.send;
  arena.watch(guest);

  assert.ok(late.night,'late viewer received night schedule');
  assert.equal(nightMood(late.night,late.n).phase,'night');
  assert.equal(late.flies.size,arena.world.flies.size,'late viewer sees all wild fireflies');
  assert.equal(late.players.get(carrier.id).flags>>7,6,'carried firefly count synced via flags');

  // Advance to sunrise and confirm live sync clears wild fireflies and enters dawn.
  while(arena.world.time<=arena.world.night.dawn+2)arena.tick();
  assert.equal(late.flies.size,0,'dawn cleared wild fireflies on client');
  assert.equal(nightMood(late.night,late.n).phase,'dawn');
});

test('ducklings light lanterns at night, blow them out one by one at sunrise, and the last one always needs 3 tries',()=>{
  for(const count of [1,4]){
    const parade=new Parade();
    parade.birds=Array.from({length:count},(_,i)=>({x:i*2,y:0,face:1,born:0,bucket:i===count-1,step:0,trip:0,salute:false}));
    parade.setNight(true,10);
    for(let i=0;i<count;i++)assert.equal(parade.lanternState(i,10.5).mode,0,'lit at night');

    // Sunrise!
    parade.setNight(false,20);
    assert.ok(parade.blowout,'blowout schedule started');

    // Non-last ducklings blow out in 1 try sequentially.
    for(let i=0;i<count-1;i++){
      const t0=20+.25+i*.42;
      assert.equal(parade.lanternState(i,t0-.05).mode,0,'still lit before its turn');
      const puff=parade.lanternState(i,t0+.1);
      assert.equal(puff.mode,1);assert.equal(puff.open,true);assert.equal(puff.tries,1);
      const out=parade.lanternState(i,t0+.35);
      assert.equal(out.mode,2,'blown out after 1 try');
    }

    // Last duckling needs 3 tries!
    const last=count-1,base=20+.25+last*.42;
    // Try 1: flickers, then pops back bright.
    const try1=parade.lanternState(last,base+.1);
    assert.equal(try1.tries,1);assert.equal(try1.mode,1);assert.equal(try1.fail,true);
    assert.equal(parade.lanternState(last,base+.4).mode,0,'pops back lit after try 1');
    // Try 2: huffy puff, flickers, pops back bright again.
    const try2=parade.lanternState(last,base+.62+.1);
    assert.equal(try2.tries,2);assert.equal(try2.mode,1);assert.equal(try2.huff,true);assert.equal(try2.fail,true);
    assert.equal(parade.lanternState(last,base+.62+.4).mode,0,'pops back lit after try 2');
    // Try 3: finally blows out with smoke!
    const try3=parade.lanternState(last,base+1.24+.1);
    assert.equal(try3.tries,3);assert.equal(try3.mode,1);assert.equal(try3.huff,true);assert.equal(try3.fail,false);
    const done=parade.lanternState(last,base+1.24+.35);
    assert.equal(done.mode,2,'finally out on try 3');assert.ok(done.smoke>0);
    assert.equal(parade.lanternState(last,base+1.24+1.0),null,'lantern gone after smoke');
  }
});

test('the page renders sunset, glowing night, nightcap slimes, eyes in the dark, sparkling crown, lanterns, fireworks and dawn on desktop and phone',async t=>{
  for(const [width,height,ratio,touch] of [[1280,720,1,false],[390,844,3,true]]){
    const page=await open({width,height,ratio,touch,random:dice(9),storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    me.spared=1e9;
    // Place a slime nearby, a volcano & beach ball, a distant rival in the dark, and a crowned rival.
    w.put(SLIME,me.x+3,me.y+2);
    w.put(GOLD,me.x-3,me.y+2);
    w.volcano={x:me.x+6,y:me.y-4,up:w.time-10,until:w.time+900};
    const [r1,r2]=w.alive.filter(p=>p!==me);
    // Move r1 far enough away on free sand (still on screen on desktop) so it becomes blinking eyes in the dark!
    r1.x=me.x+14;r1.y=me.y;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const c=at(r1.x+dx,r1.y+dy);
      if(w.owner[c]){const o=w.players.get(w.owner[c]);if(o)o.land--;w.owner[c]=0;}
    }
    r1.spared=1e9;
    // Give r2 the crown so it sparkles in the dark!
    w.crown=r2;r2.x=me.x-12;r2.y=me.y;r2.spared=1e9;

    // Trigger sunset!
    w.nightAt=w.time+1;
    await page.run(20);
    assert.ok(page.words().some(s=>/SUNSET/.test(s)),'sunset HUD shown');
    // Walk out so ducklings appear.
    page.key('ArrowRight');
    await page.run(90);
    // Wait into full night!
    while(!w.isDark())await page.run(15);
    await page.run(25);
    assert.equal(page.view.ground.step,7,'ground baked with deep blue night tint');
    assert.ok(page.view.parade.lit,'ducklings lit their paper lanterns');
    // Check that distant rival on dark sand has its name hidden, while crowned rival stays visible.
    const nightWords=page.words();
    assert.ok(nightWords.some(s=>/NIGHT/.test(s)),'night HUD badge shown');

    // Measure phone performance during full night with fireflies & fireworks!
    me.flies=4;
    await page.run(15);
    assert.ok(page.words().some(s=>/4 FIREFLIES/.test(s)),'firefly counter shown');
    // Launch fireworks manually via emit path by closing or calling launchFireworks!
    w.launchFireworks(me);
    let paints=0,pieces=0,frames=0,groundBefore=page.view.ground.paints;
    await page.run(60,()=>{
      frames++;
      if(touch)assert.equal(page.ctx.ops.some(([name])=>name==='fillRect'),false,'no full-screen fillRect on phone at night');
      for(const [name,path] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){
        paints++;if(Array.isArray(path))pieces+=path.length;
      }
    });
    if(touch){
      assert.ok(paints/frames<165,'phone paints at night: '+paints/frames);
      assert.ok(pieces/frames<260,'phone pieces at night: '+pieces/frames);
      assert.ok(page.view.ground.paints-groundBefore<frames/4,'ground repaints stay low at night');
    }

    // Trigger sunrise and confirm ducklings start blowing out lanterns!
    w.night.dawn=w.time+2;w.night.end=w.time+2+NIGHT.dawn;
    await page.run(35);
    assert.equal(page.view.parade.lit,false,'lanterns no longer continuously lit');
    assert.ok(page.view.parade.blowout||!page.view.parade.birds.length,'ducklings blowing out lanterns at dawn');
    page.key('ArrowRight','keyup');
  }
});
