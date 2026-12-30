import test from 'node:test';
import assert from 'node:assert/strict';
import {World,N,HZ,KNOT,LAND,COIN,at,isle} from '../public/world.mjs';
import {newBot,steer} from '../public/bot.mjs';
import {Arena} from '../public/arena.mjs';
import {Island} from '../public/link.mjs';
import {Preview} from '../public/preview.mjs';
import {play} from '../public/sound.mjs';
import {open} from '../tools/page.mjs';

const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const quiet=w=>{w.kingAt=w.volcanoAt=w.duckAt=w.crabAt=w.cannonAt=w.raccoonAt=w.artistAt=w.ballAt=w.nightAt=Infinity;w.items.clear();w.stock=()=>{};};
function empty(seed=1){
  const news=[],w=new World({random:dice(seed),emit:(...e)=>news.push(e)});
  quiet(w);
  const add=(name,x,y,dir=0,more={})=>{
    w.home=()=>[x,y];
    const p=w.enter({name,...more});
    p.spared=0;p.dir=dir;
    return p;
  };
  // Everybody walks a step in their own direction, until something is true or there are no steps left.
  const step=(ways,n=400,until=()=>false)=>{
    for(let i=0;i<n;i++){
      for(const [p,to] of ways)if(w.here(p)){
        const dir=typeof to==='number'?to:Math.atan2(to[1]-p.y,to[0]-p.x);
        if(typeof to==='number'||Math.hypot(to[0]-p.x,to[1]-p.y)>.5)w.walk(p,dir);
      }
      w.tick();
      if(until())return i;
    }
    return n;
  };
  // A on the left and B on the right, nose to nose in the middle.
  const pair=(ax=45,bx=105,y=75)=>{
    const a=add('A',ax,y,0),b=add('B',bx,y,Math.PI);
    step([[a,0],[b,Math.PI]],400,()=>w.ties.size>0);
    assert.equal(w.ties.size,1);
    return [a,b];
  };
  return {w,news,add,step,pair,of:type=>news.filter(e=>e[0]===type)};
}
function books(w){
  const bits=new Uint32Array(N*N);
  for(const p of w.players.values()){
    assert.equal(p.land,w.owner.reduce((n,o)=>n+(o===p.id),0));
    for(const c of p.cells)bits[c]|=1<<p.id-1;
    if(p.knot)assert.ok(w.ties.has(p.knot)&&w.mate(p).knot===p.knot&&p.out);
  }
  assert.ok(w.owner.every((id,i)=>!id||isle[i]&&w.players.has(id)));
  assert.deepEqual(bits,w.trail);
  for(const k of w.ties)assert.ok(w.here(k.a)&&w.here(k.b));
}

test('nose to nose with two tails is a knot. From behind, near home or in passing it is not',()=>{
  const {w,of,pair}=empty(),[a,b]=pair();
  assert.equal(w.mate(a),b);assert.equal(w.mate(b),a);
  const [[,p,q,x,y]]=of('knot');
  assert.deepEqual([p,q],[a.id,b.id]);
  assert.ok(Math.abs(x-75)<1&&Math.abs(y-75)<.1,'in the middle');
  assert.ok(w.here(a)&&w.here(b)&&a.out&&b.out,'nobody got hurt');
  // One unbroken wall from one patch to the other.
  const wall=new Set([...a.cells,...b.cells]);
  for(let c=at(49,75);c<=at(101,75);c++)assert.ok(wall.has(c)||w.owner[c],'a gap at '+c%N);
  books(w);
  for(const how of ['behind','short','wide']){
    const {w,add,step}=empty(),a=add('A',45,75,0),b=how==='behind'?add('B',30,75,0):add('B',how==='short'?52.6:105,how==='wide'?80:75,Math.PI);
    if(how==='behind')b.sauce=1e9;
    step([[a,0],[b,how==='behind'?0:Math.PI]],110);
    assert.equal(w.ties.size,0,how);
  }
});
test('the first one home closes it for both: half each, 10 coins, and the loose end is pulled tight',()=>{
  const {w,of,pair,step}=empty(2),[a,b]=pair();
  w.put(COIN,60,68);w.put(COIN,90,82);
  const had=[a.land,b.land];
  // Both turn around at the same moment. A goes below, B above.
  step([[a,[88,92]],[b,[62,58]]],90);
  assert.equal(w.ties.size,1);
  step([[a,[105,76]],[b,[62,58]]],400,()=>!w.ties.size);
  const [[,p,q,...spots]]=of('unite');
  assert.deepEqual([p,q],[a.id,b.id]);
  assert.equal(of('untie').length,0);assert.equal(of('splat').length,0);
  const got=[a.land-had[0],b.land-had[1]];
  assert.ok(got[0]>300&&got[1]>300,'took '+got);
  assert.ok(Math.max(...got)/Math.min(...got)<1.35,'about half each: '+got);
  assert.ok((got[0]+got[1])/LAND>.035,'worth the walk: '+got);
  assert.deepEqual([a.coins,b.coins],[10+2,10+2]);
  // Everybody has what is next to their own tail: A the top left and the bottom right.
  assert.equal(w.owner[at(65,73)],a.id);assert.equal(w.owner[at(85,77)],b.id);
  assert.equal(w.owner[at(88,89)],a.id);assert.equal(w.owner[at(64,61)],b.id);
  assert.equal(w.owner[at(62,85)],0);assert.equal(w.owner[at(88,65)],0);
  // The ducklings meet where the two colors touch, close to each of the two.
  for(let i=0;i<4;i+=2){
    const near=new Set(w.disc(spots[i],spots[i+1],1.8).map(c=>w.owner[c]));
    assert.ok(near.has(a.id)&&near.has(b.id),'on the seam');
  }
  assert.ok(Math.hypot(spots[0]-a.x,spots[1]-a.y)<14&&Math.hypot(spots[2]-b.x,spots[3]-b.y)<16);
  // Nobody is stabbed in the back right after.
  assert.ok(w.safe(a)&&w.safe(b)&&w.friends(a,b));
  books(w);
  step([],KNOT.truce);
  assert.ok(!w.safe(a)&&!w.friends(a,b));
});
test('rivals inside go to whoever has that half, but a newcomer keeps the patch',()=>{
  const {w,pair,step,add}=empty(3),[a,b]=pair();
  const prey=add('PREY',88,85),fresh=add('NEW',64,66);
  fresh.spared=1e9;
  const patch=fresh.land;
  step([[a,[88,97]],[b,[62,53]]],110);
  step([[a,[105,76]],[b,[62,53]]],400,()=>!w.ties.size);
  assert.ok(!w.here(prey));assert.equal(prey.end.how,'loop');assert.ok([a,b].includes(prey.end.by));
  assert.ok(w.here(fresh));assert.equal(fresh.land,patch);
  books(w);
});
test('a third player who cuts either tail splats both, with credit for each',()=>{
  for(const which of [0,1]){
    const {w,of,pair,step,add}=empty(4),two=pair(),third=add('C',which?92:58,60);
    third.dir=Math.PI/2;
    step([[two[0],[75,90]],[two[1],[75,60]],[third,Math.PI/2]],90,()=>!w.ties.size);
    assert.ok(!w.here(two[0])&&!w.here(two[1])&&w.here(third));
    assert.equal(two[which].end.how,'cut');assert.equal(two[1-which].end.how,'knot');
    assert.ok(two.every(p=>p.end.by===third));
    assert.equal(third.kills,2);assert.equal(third.coins,20);
    assert.equal(of('unite').length,0);
    books(w);
  }
});
test('the King is no better, a bubble saves its owner, and a house takes the blow for both',()=>{
  for(const help of ['','bubble','house']){
    const {w,of,pair}=empty(5),[a,b]=pair();
    if(help==='bubble')b.bubble=1e9;
    if(help==='house'){a.house=1;a.houseUntil=1e9;}
    w.king={x:58,y:75,dir:0,goal:[60,75],until:1e9,dizzy:0};
    w.tick();
    assert.equal(w.ties.size,0);
    assert.equal(w.here(a),help==='house');assert.equal(w.here(b),help!=='');
    if(!help)assert.deepEqual([a.end.how,b.end.how,b.end.by],['king','knot',null]);
    if(help==='house')assert.ok(!a.house&&!a.out&&b.out,'the other one walks on');
    assert.equal(of('untie').length,1);
    books(w);
  }
});
test('back to your own patch unties it, and both walk away safely',()=>{
  const {w,of,pair,step}=empty(6),[a,b]=pair();
  const had=b.land;
  // A goes home in a big loop, right around the patch and the head of B. It takes nothing that belongs to a friend.
  step([[a,[88,90]]],60);
  w.claim(b,w.disc(70,82,3),false);
  Object.assign(b,{x:75,y:80});
  step([[a,[70,95]]],90);step([[a,[45,76]]],200,()=>!w.ties.size);
  assert.deepEqual(of('untie')[0],['untie',a.id,b.id,a.id]);
  assert.ok(w.here(a)&&w.here(b)&&!a.out&&b.out);
  assert.ok(b.land>had+10,'kept '+b.land);assert.ok(a.land>200,'and A still has a loop: '+a.land);
  assert.equal(a.coins,0);
  // For a moment A can't cut the tail that is left alone. After that it is a rival like any other.
  const cell=b.cells[4];
  Object.assign(a,{x:cell%N+.5,y:Math.floor(cell/N)+.5});
  w.tick();assert.ok(w.here(b));
  w.time+=KNOT.truce;w.tick();
  assert.ok(!w.here(b));assert.equal(b.end.how,'cut');
  books(w);
});
test('tied together you walk over each other\'s tails unharmed, and no other way to go hurts the one who is left',()=>{
  const {w,pair,step}=empty(7),[a,b]=pair();
  step([[a,[88,75]],[b,[62,75]]],60);
  assert.equal(w.ties.size,1);assert.ok(w.here(a)&&w.here(b));
  w.snip(b,a,'ball');assert.ok(w.here(b),'not by something of a friend');
  w.splat(a,null,'left');
  assert.ok(w.here(b)&&b.out&&!b.knot);assert.equal(w.ties.size,0);
  books(w);
  for(const go of ['loop','cannon']){
    const {w,pair}=empty(8),[a,b]=pair();
    if(go==='loop')w.splat(a,null,'loop');
    else{w.cannon={x:60,y:60,born:w.time,until:1e9,p:null};w.gulp(a);}
    assert.ok(w.here(b)&&b.out&&!b.knot,go);assert.equal(w.ties.size,0);
    books(w);
  }
});
test('bots tie knots with people who walk up to them, and mostly bring them home',()=>{
  let ties=0,tries=0,homes=0;
  for(let seed=0;seed<30;seed++){
    const {w,add}=empty(seed+20),me=add('ME',45,75,0),bot=add('BOT',105,75,Math.PI,{...newBot([],dice(seed))});
    for(let i=0;i<260&&w.here(me)&&w.here(bot);i++){
      if(bot.cells.length<12)w.walk(bot,Math.PI);else w.walk(bot,steer(w,bot));
      w.walk(me,Math.atan2(bot.y-me.y,bot.x-me.x));w.tick();
      if(w.ties.size)break;
    }
    tries++;
    if(!w.ties.size)continue;
    ties++;
    // It goes on alone to my land while I stand still.
    for(let i=0;i<600&&w.ties.size;i++){w.walk(bot,steer(w,bot));w.tick();}
    assert.equal(w.ties.size,0);assert.equal(me.coins,bot.coins);
    if(me.coins===10)homes++;
    books(w);
  }
  assert.ok(ties>tries*.35&&homes>ties*.7,[tries,ties,homes].join());
  const count={},w=new World({random:dice(31),emit:t=>{count[t]=(count[t]||0)+1;}}),spawn=()=>w.enter(newBot(w.alive.map(p=>p.name),w.random));
  for(let i=0;i<12;i++)spawn();
  for(let t=0;t<HZ*60*5;t++){
    for(const p of w.alive)if(w.here(p))w.walk(p,steer(w,p));
    w.tick();
    if(t%50===0&&w.players.size<12)spawn();
    if(t%200===0)books(w);
  }
  assert.ok(count.knot>=3&&count.knot<=40&&count.unite>=1,JSON.stringify(count));
});
test('early and late viewers see the same knots and the same land, and the preview is what you get',()=>{
  const real=globalThis.Path2D;
  globalThis.Path2D=class{moveTo(){}lineTo(){}quadraticCurveTo(){}closePath(){}};
  try{
    const arena=new Arena({random:dice(9)}),{world:w}=arena;
    for(const p of w.alive)w.splat(p,null,'left');
    w.ghosts=[];quiet(w);arena.bot=()=>{};
    const watcher=()=>{const island=new Island(()=>{}),hear=m=>{m=JSON.parse(JSON.stringify(m));if(m.t)island.load(m);else island.apply(m);};return {island,send:hear,all:hear};};
    const add=(name,x,y,dir)=>{w.home=()=>[x,y];const p=w.enter({name});p.spared=0;p.dir=dir;return p;};
    const a=add('A',45,75,0),b=add('B',105,75,Math.PI),one=watcher(),two=watcher();
    arena.watch(one);
    const go=(p,q,n)=>{for(let i=0;i<n;i++){w.walk(a,p);w.walk(b,q);arena.tick();if(!w.ties.size&&i>99)return;}};
    while(!w.ties.size)go(0,Math.PI,1);
    go(1.2,1.2-Math.PI,60);
    arena.watch(two);arena.flush();
    const [k]=w.ties;
    for(const {island} of [one,two]){
      assert.equal(island.mate(a.id).id,b.id);assert.equal(island.mate(b.id).id,a.id);
      assert.deepEqual([island.ties.get(a.id).ax,island.ties.get(a.id).by],[k.ax,k.by]);
    }
    // Everything that lights up when A goes straight to B's land from here.
    const {island}=one,t=island.ties.get(a.id),A=island.players.get(a.id),B=island.players.get(b.id),preview=new Preview();
    const box=id=>{let l=N,u=N,r=0,d=0;for(let c=0;c<N*N;c++)if(island.owner[c]===id){const x=c%N,y=Math.floor(c/N);l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(d,y);}return [l,u,r,d];};
    Object.assign(A,{sx:a.x,sy:a.y});Object.assign(B,{sx:b.x,sy:b.y});
    preview.update(island,A,[...A.points,[a.x,a.y]],box(a.id),{id:b.id,x:b.x,y:b.y,trail:[...B.points,[b.x,b.y]],box:box(b.id),ribbon:[t.ax,t.ay,t.bx,t.by]});
    assert.ok(preview.active&&preview.other);
    const land=a.land+b.land,[hx,hy]=preview.home;
    for(let i=0;i<300&&w.ties.size;i++){w.walk(a,Math.atan2(hy-a.y,hx+1-a.x));arena.tick();}
    assert.equal(w.ties.size,0);
    const got=a.land+b.land-land;
    assert.ok(Math.abs(got-preview.count)<got*.12,'promised '+preview.count+', got '+got);
    arena.flush();
    for(const {island} of [one,two]){assert.deepEqual(island.owner,w.owner);assert.equal(island.ties.size,0);}
  }finally{globalThis.Path2D=real;}
});
test('on the page: a bow says that you could, then a knot, arrows, high fives, and two for one',async t=>{
  const sounds=['knot','unite','five','loosen'].map(n=>t.mock.method(play,n));
  for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
    const page=await open({width,height,touch,random:dice(29),warm:0,storage:{slopraider_loops_v1:true}});
    t.after(()=>page.close());
    assert.ok(page.words().includes('TIE TAILS WITH A STRANGER!'));
    await page.run(60*7);assert.ok(page.words().includes('ONE LOOP, HALF EACH!'));
    await page.join();
    const [arena]=page.hall.arenas,w=arena.world,me=arena.people[0].blob;
    for(const p of w.alive)if(p!==me)w.splat(p,null,'left');
    arena.bot=()=>{};quiet(w);w.volcano=w.king=w.duck=w.artist=w.ball=w.cannon=w.crab=w.raccoon=null;w.ghosts=[];
    // On a clean stretch of sand, with a patch of our own.
    const settle=(p,x,y,dir)=>{w.unwind(p);for(let i=0;i<w.owner.length;i++)if(w.owner[i]===p.id)w.owner[i]=0;p.land=0;w.emit('land',0,6,0,N*N);Object.assign(p,{x,y,dir,spared:0});for(const q of w.alive)if(q!==p&&q.land)w.emit('land',q.id,3,...w.disc(q.x,q.y,3.4).flatMap(c=>[c,1]));w.claim(p,w.disc(x,y,3.4),false);};
    settle(me,55,75,0);
    let to=null,pal;
    const tick=w.tick.bind(w);w.tick=()=>{if(to!==null&&w.here(pal))w.walk(pal,to);tick();};
    w.home=()=>[92,75];pal=w.enter({name:'STRANGER',hat:3});pal.spared=0;pal.dir=Math.PI;
    const keys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'],words=new Set();
    let paints=0,frames=0,fives=0;
    const look=()=>{
      for(const s of page.words())words.add(s);
      frames++;fives=Math.max(fives,page.view.fives.list[0]?.n||0);
      for(const [name] of page.ctx.ops)if(/^(fill|stroke|clip|fillRect|drawImage)$/.test(name))paints++;
    };
    const go=async(key,dir,n,until=()=>false)=>{for(const k of keys)page.key(k,'keyup');page.key(key);to=dir;await page.run(n,()=>{look();return !until();});};
    await go('ArrowRight',null,20);pal.y=me.y;
    await go('ArrowRight',Math.PI,300,()=>w.ties.size>0);
    assert.equal(w.ties.size,1);await page.run(10,look);
    assert.match(page.ui.toast,/^TIED TO STRANGER/);assert.ok(words.has('KNOT!')&&words.has('TO THEIR LAND!'));
    await go('ArrowDown',-Math.PI/2,70);
    assert.ok(page.view.preview.other&&page.view.preview.count>60,'the loop of the two of us lights up');
    assert.ok(page.view.parade.birds.length>0);
    // The two of us are no danger to each other.
    assert.equal(page.ui.danger,0);
    await go('ArrowRight',Math.PI,95);
    await go('ArrowUp',Math.PI,300,()=>!w.ties.size);
    assert.equal(w.ties.size,0);
    await page.run(200,look);
    assert.match([...words].join(),/HIGH FIVE!/);assert.match([...words].join(),/CLOSED IT FOR BOTH! \+10 COINS EACH/);
    assert.ok(fives>=2,'pairs of ducklings: '+fives);assert.equal(page.view.fives.list.length,0);
    assert.equal(me.coins,10);assert.equal(page.ui.wallet,10);
    if(touch)assert.ok(paints/frames<150,'phone paints: '+paints/frames);
    // Two others in a knot next to me: worth 20 coins.
    to=null;page.ui.first=true;
    const [x,y]=[me.x,me.y],b=w.enter({name:'OTHER'});
    for(const [p,s] of [[pal,-1],[b,1]]){w.unwind(p);Object.assign(p,{x:x+s*1.4,y:y-9,dir:s<0?0:Math.PI,spared:0,bubble:0,out:true,trip:p.trip+1});}
    w.tie(pal,b);await page.run(8,look);
    assert.ok([...words].some(s=>/TIED A KNOT. CUT IT!/.test(s)));
    w.snip(b,me,'cut');await page.run(8,look);
    assert.ok(!w.here(pal)&&!w.here(b));assert.ok(words.has('TWO FOR ONE!'));
    // And the other way around: my partner's tail is cut.
    const c=w.enter({name:'PAL'}),d=w.enter({name:'CUTTER'});
    d.x+=25; // Not on top of the tail yet.
    me.out=c.out=true;me.bubble=c.spared=me.spared=0;w.tie(me,c);await page.run(8);
    w.untie(me.knot,c);await page.run(8);assert.match(page.ui.toast,/PAL WENT HOME/);
    me.out=c.out=true;w.tie(me,c);await page.run(8);
    w.snip(c,d,'cut');await page.run(10);
    assert.equal(page.ui.mode,'over');assert.equal(page.ui.cause,'CUTTER cut your partner\'s tail');
    page.close();
  }
  sounds.forEach((s,i)=>assert.ok(s.mock.callCount()>=2,i+': '+s.mock.callCount()));
});
