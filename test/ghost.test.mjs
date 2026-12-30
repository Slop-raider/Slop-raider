import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,HZ,GHOST,DUCK,at} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {play} from '../public/sound.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  w.items.clear();w.kingAt=w.volcanoAt=w.duckAt=w.cannonAt=Infinity;w.stock=()=>{};
  const add=(name,x,y,r=0,more={})=>{
    w.home=()=>[x,y];
    const p=w.enter({name,...more});
    p.spared=0;p.dir=0;
    if(r)w.claim(p,w.disc(x,y,r),false);
    return p;
  };
  const go=(p,...way)=>{for(const [x,y] of way)for(let i=0;i<400&&w.players.get(p.id)===p&&Math.hypot(x-p.x,y-p.y)>.5;i++){w.walk(p,Math.atan2(y-p.y,x-p.x));w.tick();}};
  // Round and round on one's own land.
  const pace=(p,n,r=5,x=p.x,y=p.y)=>{for(let i=0;i<n&&w.players.get(p.id)===p;i++){const a=w.time*.055;w.walk(p,Math.atan2(y+Math.sin(a)*r-p.y,x+Math.cos(a)*r-p.x));w.tick();}};
  const wait=n=>{for(let i=0;i<n;i++)w.tick();};
  return {w,news,add,go,pace,wait,of:type=>news.filter(e=>e[0]===type)};
}
const books=w=>{
  const land=new Map();
  for(const o of w.owner)if(o)land.set(o,(land.get(o)||0)+1);
  for(const p of w.players.values()){assert.equal(p.land,land.get(p.id)||0);land.delete(p.id);}
  assert.equal(land.size,0,'land of nobody');
  assert.ok(w.ghosts.length<=GHOST.most);
};
// B is splatted by K far away at 50,50. K has a big patch.
function story(seed){
  const s=empty(seed),{w,add}=s;
  s.k=add('K',100,85,12);s.b=add('B',50,50,0,{hat:3,guest:'b'});
  w.splat(s.b,s.k,'cut');
  w.items.clear();
  s.g=w.ghosts[0];
  return s;
}

test('whoever is splatted leaves a ghost with their hat on for 20 seconds, whoever walks off does not',()=>{
  const {w,of,add,wait,g,b}=story();
  assert.deepEqual([g.x,g.y,g.hat,g.name,g.seat],[50,50,3,'B',b.id]);
  assert.deepEqual(of('ghost')[0],['ghost',g.id,50,50,b.id,3,'B',GHOST.stay]);
  assert.equal(b.end.ghost,g.id);
  wait(GHOST.stay-1);assert.equal(w.ghosts.length,1);
  wait(1);assert.equal(w.ghosts.length,0);assert.deepEqual(of('pop'),[['pop',g.id]]);
  const c=add('C',60,60);
  w.splat(c,null,'left');
  assert.equal(w.ghosts.length,0);assert.equal(c.end.ghost,0);
});

test('at most three: a fourth pops the oldest, but a bot never takes the place of another',()=>{
  const {w,of,add}=empty();
  const fall=(name,x,bot)=>{const p=add(name,x,75,0,{bot});w.splat(p,null,'king');return w.ghosts.at(-1).id;};
  const ids=[40,55,70].map(x=>fall('G'+x,x,true));
  fall('BOT',85,true);
  assert.deepEqual(w.ghosts.map(g=>g.id),ids);
  const mine=fall('ME',100,false);
  assert.deepEqual(w.ghosts.map(g=>g.id),[...ids.slice(1),mine]);
  assert.deepEqual(of('pop'),[['pop',ids[0]]]);
});

test('a looped ghost flies to the killer and takes the ground they tread at home for 8 seconds',()=>{
  const {w,of,add,go,pace,k,g}=story(),p=add('P',40,50),had=k.land;
  go(p,[56,46],[56,56],[40,54],[40,51]);
  assert.equal(w.ghosts.length,0);assert.equal(w.haunts.length,1);
  const [[,id,by,to,from,start,until,own]]=of('haunt');
  assert.deepEqual([id,by,to,own],[g.id,p.id,k.id,0]);
  assert.equal(until-start,8*HZ);assert.ok(start>from&&start-from<=50);
  const mine=p.land;
  while(w.time<start-1)pace(k,1,5,100,85);
  assert.equal(k.land,had,'nothing on the way');
  pace(k,2*HZ,5,100,85);
  assert.ok(k.land<had-15,'lost '+(had-k.land));
  assert.equal(p.land-mine,had-k.land);
  // Over their own lost trail, they are still at home, and don't win it back.
  const lost=[...k.curse.keys()],before=k.trip;
  pace(k,3*HZ,5,100,85);
  assert.ok(lost.every(c=>w.owner[c]===p.id));
  assert.equal(k.out,false);assert.equal(k.trip,before);
  // Away from home nothing happens.
  go(k,[100,104]);
  assert.equal(k.out,true);w.tick();
  while((w.time-start)%GHOST.step)w.tick();
  const now=k.land;
  for(let i=0;i<20;i++){w.walk(k,0);w.tick();}
  assert.equal(k.out,true);assert.equal(k.land,now,'safe outside');
  while(w.haunts.length)w.tick();
  assert.equal(w.time,until);assert.equal(k.curse.size,0);
  assert.deepEqual(of('unhaunt'),[['unhaunt',g.id,p.land-mine]]);
  assert.equal(w.players.get(k.id),k);assert.equal(of('splat').length,1);
  // Afterwards a trail is land like any other, and can be won back.
  const after=k.land;
  go(k,[100,85]);pace(k,8*HZ,5,100,85);
  assert.ok(k.land>after);
  books(w);
});

test('my own ghost haunts for 12 seconds, and never takes the last bit or a newcomer\'s patch',()=>{
  for(const fresh of [false,true]){
    const {w,add,pace,of,g}=story(3),k=g.by,me=add('B',42,50,0,{guest:'b'});
    // K is small by now, or has only just arrived.
    for(let i=0;i<N*N;i++)if(w.owner[i]===k.id)w.owner[i]=0;
    k.land=0;w.claim(k,w.disc(100,85,fresh?8:3.2),false);
    if(fresh)k.spared=Infinity;
    const had=k.land;
    w.claim(me,w.disc(g.x,g.y,3),true);
    const [[,,,,,start,until,own]]=of('haunt');
    assert.equal(own,1);assert.equal(until-start,12*HZ);
    while(w.haunts.length)pace(k,1,2,100,85);
    assert.equal(w.players.get(k.id),k);
    if(fresh)assert.equal(k.land,had);else assert.ok(k.land>=12&&k.land<had,'kept '+k.land);
    books(w);
  }
});

test('nobody left to haunt: the ghost bursts into land for whoever loops it',()=>{
  const takes=(why,set)=>{
    const {w,of,add}=empty(5),k=add('K',100,85,9),tiny=add('TINY',58,50),b=add('B',50,50);
    set(w,b,k);
    const [g]=w.ghosts;
    if(why==='gone')w.splat(k,null,'king');
    const p=why==='killer'?k:add('P',42,50),had=p.land;
    w.claim(p,[at(g.x,g.y)],true);
    assert.equal(w.haunts.length,0,why);assert.equal(of('haunt').length,0,why);
    assert.deepEqual(of('burst')[0],['burst',g.id,p.id,50,50],why);
    assert.ok(p.land>had+55,why+' won '+(p.land-had));
    assert.ok(tiny.land>=12&&w.players.has(tiny.id),why);
    books(w);
  };
  takes('king',(w,b)=>w.splat(b,null,'king'));
  takes('mum',(w,b,k)=>w.splat(b,k,'mum'));
  takes('gone',(w,b,k)=>w.splat(b,k,'cut'));
  // The killer may tidy up, too.
  takes('killer',(w,b,k)=>w.splat(b,k,'cut'));
  // Swallowed together with the ghost of their victim.
  const {w,of,add,k,g}=story(6),p=add('P',42,50);
  k.x=g.x+1;k.y=g.y;
  w.claim(p,w.disc(g.x,g.y,3),true);
  assert.equal(k.end.how,'loop');assert.equal(of('burst').length,1);assert.equal(w.haunts.length,0);
  books(w);
});

test('a haunting ends with either of the two, and never works for whoever takes a seat',()=>{
  // The haunted one goes while the ghost is on its way, and later.
  for(const late of [false,true]){
    const {w,of,add,wait,k,g}=story(7),p=add('P',42,50);
    w.claim(p,w.disc(g.x,g.y,3),true);
    wait(late?80:4);
    w.splat(k,null,'king');
    const heir=add('HEIR',110,60);heir.spared=0;
    const had=heir.land;
    assert.equal(heir.id,k.id);
    wait(1);
    assert.equal(w.haunts.length,0);assert.equal(of('burst').length,late?0:1);assert.equal(of('unhaunt').length,late?1:0);
    wait(300);assert.equal(heir.land,had);books(w);
  }
  const {w,of,add,wait,k,g}=story(8),p=add('P',42,50);
  w.claim(p,w.disc(g.x,g.y,3),true);wait(60);
  w.splat(p,null,'king');
  const heir=add('HEIR',42,90),had=heir.land,left=k.land;
  assert.equal(heir.id,p.id);
  wait(300);
  assert.equal(heir.land,had);assert.equal(k.land,left);assert.equal(of('unhaunt').length,1);books(w);
});

test('whoever comes back starts within reach of their own ghost',()=>{
  const far=[];
  for(let seed=1;seed<=12;seed++){
    const w=new World({random:dice(seed)}),s={};
    for(let i=0;i<11;i++)w.enter(newBot([],w.random));
    const me=w.enter({name:'ME',guest:s});
    w.splat(me,w.alive[0],'cut');
    const [g]=w.ghosts,again=w.enter({name:'ME',guest:s});
    far.push(Math.hypot(again.x-g.x,again.y-g.y));
  }
  far.sort((a,b)=>a-b);
  assert.ok(far[0]>8&&far[6]<34,far.map(Math.round).join());
});

test('late viewers and slow lines see the same ghosts and hauntings, and which one is theirs',()=>{
  const arena=new Arena({random:dice(9)}),{world:w}=arena,island=new Island(()=>{}),ends=[];
  w.volcanoAt=w.duckAt=w.cannonAt=w.kingAt=Infinity;
  const hear=m=>{m=JSON.parse(JSON.stringify(m));if(m.t==='end')ends.push(m);else if(m.t)island.load(m);else if(m.a===undefined)island.apply(m);};
  const s={name:'ME',send:hear,all:hear};
  arena.join(s);
  const [k,p]=w.alive;
  k.spared=p.spared=0;
  w.splat(s.blob,k,'cut');
  arena.flush();
  const [g]=w.ghosts;
  assert.equal(ends[0].ghost,g.id);
  assert.deepEqual([...island.ghosts.keys()],[g.id]);
  arena.watch(s);
  assert.equal(island.mine,g.id);assert.equal(island.ghosts.get(g.id).until,g.until);
  arena.join(s);
  assert.equal(island.mine,g.id,'also in the next life');
  w.claim(p,[at(g.x,g.y)],true);
  arena.flush();
  const same=()=>assert.deepEqual([...island.haunts.values()].map(h=>[h.id,h.by,h.to,h.start,h.until,h.own]),w.haunts.map(h=>[h.id,h.p.id,h.v.id,h.start,h.until,h.own]));
  assert.equal(w.haunts.length,1);assert.equal(island.ghosts.size,0);same();
  arena.watch(s);same();
  for(let i=0;i<400;i++)arena.tick();
  arena.flush();same();
  assert.deepEqual([...island.ghosts.keys()],w.ghosts.map(g=>g.id));
  assert.deepEqual(island.owner,w.owner);
});

test('an island of bots always has ghosts to chase, and its books stay in order',()=>{
  let left=0,haunts=0,bursts=0,busy=0;
  const w=new World({random:dice(14),emit:t=>{if(t==='ghost')left++;if(t==='haunt')haunts++;if(t==='burst')bursts++;}});
  for(let i=0;i<12;i++)w.enter(newBot(w.alive.map(p=>p.name),w.random));
  const long=HZ*60*5;
  for(let t=0;t<long;t++){
    for(const p of w.alive)if(w.players.get(p.id)===p)w.walk(p,steer(w,p));
    w.tick();
    if(t%50===0&&w.players.size<12)w.enter(newBot(w.alive.map(p=>p.name),w.random));
    if(t%300===0)books(w);
    if(w.ghosts.length)busy++;
  }
  assert.ok(left>10&&haunts+bursts>2,[left,haunts,bursts].join());
  assert.ok(busy>long*.6,'ghosts around for '+busy/long);
});

test('the page shows the hmpf, the boo, the countdown and the sheets, on a desk and on a phone',async t=>{
  const sounds=['hmpf','boo','cheerUp','poof'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(31),warm:0,storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,{ui}=page;
    let me=arena.people[0].blob;
    const foe=w.alive.find(p=>p!==me);
    for(const p of w.alive)if(p!==me&&p!==foe)w.splat(p,null,'left');
    w.enter=()=>null;w.stock=()=>{};w.volcanoAt=w.duckAt=w.cannonAt=w.kingAt=Infinity;w.king=null;
    foe.bot=false;w.items.clear();
    const said=async(n,each)=>{const words=new Set();await page.run(n,i=>{for(const s of page.words())words.add(s);return each?.(i);});return words;};
    // Someone else's ghost, right beside me.
    const lone=(by,own)=>{
      const g={id:++w.ids,x:me.x+5,y:me.y,seat:foe.id,hat:1,name:'BOB',guest:own?me.guest:undefined,by,until:w.time+GHOST.stay};
      w.ghosts.push(g);w.emit('ghost',g.id,g.x,g.y,g.seat,g.hat,g.name,g.until);
      return g;
    };
    let g=lone(foe,true);
    assert.ok((await said(150)).has('hmpf'));
    me.spared=foe.spared=0;
    w.claim(me,w.disc(g.x,g.y,3),true);
    await page.run(8);
    assert.match(ui.toast,/SWEET REVENGE/);
    // Out for a walk: the ducklings wear sheets for as long as it lasts.
    page.key('ArrowDown');
    await page.run(60);
    assert.ok(page.view.parade.sheet&&page.view.parade.birds.length);
    page.key('ArrowDown','keyup');
    w.splat(foe,null,'left');
    await page.run(8);
    assert.equal(page.view.parade.sheet,false);
    // Now one is behind me.
    delete w.enter;w.home=()=>[me.x,me.y<75?me.y+30:me.y-30];
    const rival=w.enter({name:'RIVAL',hat:7});
    me.x=75;me.y=75;me.spared=0;w.unwind(me);w.claim(me,w.disc(75,75,14),false);
    w.ghosts=[];
    g={id:++w.ids,x:75,y:62,seat:3,hat:2,name:'ANN',by:me,until:w.time+500};
    w.ghosts.push(g);w.emit('ghost',g.id,g.x,g.y,g.seat,g.hat,g.name,g.until);
    w.ghosts=[];w.cheer(rival,g);
    let paints=0,pieces=0,frames=0;
    const had=me.land,keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
    const words=await said(240,i=>{
      if(i%36===0){page.key(keys[(i/36+3)%4],'keyup');page.key(keys[i/36%4]);}
      frames++;
      for(const [name,path] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|fillText|strokeText|drawImage)$/.test(name)){paints++;if(Array.isArray(path))pieces+=path.length;}
    });
    for(const k of keys)page.key(k,'keyup');
    for(const want of ['boo!','LEAVE HOME!','8s','5s'])assert.ok(words.has(want),want+' in '+[...words]);
    assert.ok(me.land<had,'the trail is gone');
    if(touch){assert.ok(paints/frames<165,'paints '+paints/frames);assert.ok(pieces/frames<260,'pieces '+pieces/frames);}
    // Splatted: a good reason to come back.
    w.splat(me,rival,'cut');
    assert.ok([...await said(60)].some(s=>/^LOOP YOUR GHOST FOR REVENGE! \d+s$/.test(s)));
    assert.ok(ui.island.ghosts.has(ui.island.mine));
    delete w.home;
    await page.run(20);await page.join('again');
    assert.equal(ui.mode,'play');assert.match(ui.toast,/YOUR GHOST IS STILL HERE/);
    // Calm mode, and nobody left to haunt.
    page.view.calm=true;me=arena.people[0].blob;me.spared=1e9;
    w.splat(rival,null,'left');
    [g]=w.ghosts;
    w.claim(me,[at(g.x,g.y)],true);
    await page.run(30);
    assert.match(ui.toast,/BURST INTO LAND/);
    page.close();
  }
  for(const s of sounds)assert.ok(s.mock.callCount()>=2);
});
