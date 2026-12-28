import test from 'node:test';
import assert from 'node:assert/strict';
import {create,add,tick,scan,leaky,order,tiltOf,aimOf,kinds,SLIME,HOUSE,HEALTH} from '../public/world.mjs';
import {Round,snapshot} from '../public/link.mjs';
import {Balloon,PUFF,FLY,LIE,MOST} from '../public/whizz.mjs';
import {form} from '../public/models.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const place=(b,o)=>Object.assign(b,{vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,hp:HEALTH},o,{m:o.r**2,top:o.r,tier:kinds.findLastIndex(k=>k.r<o.r)});
const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};};
const slime=(g,o={})=>add(g,{key:8e8+g.count,kind:SLIME,x:20,y:0,r:1.3,asleep:1e9,...o});
const at=(p,t)=>order(0,aimOf(Math.atan2(t.y-p.y,t.x-p.x)),tiltOf(Math.atan2(t.r-1.15*p.r,Math.hypot(t.x-p.x,t.y-p.y))),true);
// A slime that keeps its air, and one that doesn't.
const pick=(g,want,from=8e8)=>{for(let key=from;;key+=8)if(leaky(g,{kind:'computer'},{kind:SLIME,key})===want)return key;};

test('The first slime a player shoots always flies, then one in three, the same ones for everyone',()=>{
  const all=[];
  for(let seed=1;seed<6;seed++){
    const g=create(seed*7919);
    place(g.p,{x:0,y:0,r:3});g.p.cells.clear();scan(g,g.p);
    const list=g.things.filter(t=>t.kind===SLIME);
    all.push(...list.map(t=>leaky(g,{kind:'computer'},t)));
    assert.ok(list.every(t=>leaky(g,{kind:'player',whizzed:false},t)));
    assert.ok(list.every(t=>leaky(g,{kind:'player',whizzed:true},t)===leaky(g,{kind:'computer'},t)));
    assert.ok(!g.things.some(t=>t.kind!==SLIME&&leaky(g,{kind:'player'},t)),'only slimes');
  }
  const share=all.filter(Boolean).length/all.length;
  assert.ok(all.length>200&&Math.abs(share-1/3)<.08,share+' of '+all.length);
});
test('It feeds at once, and exactly as much as a slime that just gets eaten',()=>{
  const run=whizzed=>{
    const g=create(5),heard=[];
    empty(g);place(g.p,{x:0,y:0,r:3});g.p.whizzed=whizzed;
    const t=slime(g,{key:pick(g,false)});
    for(let i=0;i<30;i++)tick(g,i?0:at(g.p,t),(type,x)=>{if(x===t)heard.push(type);});
    assert.ok(t.dead&&g.p.whizzed);
    return {heard:heard.filter(type=>type!=='hit'),m:g.p.m,ate:g.p.ate.slime,dice:g.dice};
  };
  const flown=run(false),plain=run(true);
  assert.deepEqual(flown.heard,['whizz','eat']);
  assert.deepEqual(plain.heard,['eat']);
  assert.deepEqual([flown.m,flown.ate,flown.dice],[plain.m,plain.ate,plain.dice]);
});
test('Everyone nearby is told once, and whoever shot it doesn\'t wait for the server',()=>{
  const c=new Crowd(),all=['a','b'].map((id,i)=>c.person(id,{lag:60+20*i,jitter:15}));
  for(const me of all)me.play();
  c.run(300);
  const {room}=all[0].session,{g}=room,[p,q]=all.map(me=>me.session.blob),worlds=[g,...all.map(me=>me.round.g)];
  for(const w of worlds)empty(w);
  g.blobs.forEach((b,i)=>{place(b,{x:5000+i*300,y:0,r:3});b.brain&&=()=>0;});
  for(const me of all)me.steer=()=>0;
  for(const w of worlds){place(w.blobs[p.i],{x:0,y:0,r:3});place(w.blobs[q.i],{x:20,y:25,r:3});}
  // Until the last word about where they were before has arrived.
  c.run(500);
  const shoot=key=>{
    const t=slime(g,{key});
    c.run(600);
    for(const me of all)me.events.length=0;
    let early=false;
    all[0].steer=()=>at(p,t);
    c.run(1500,()=>{early||=!t.dead&&all[0].events.some(e=>e[0]==='whizz');return !t.dead;});
    all[0].steer=()=>0;
    c.run(700);
    assert.ok(t.dead);
    return [early,...all.map(me=>me.events.filter(e=>e[0]==='whizz').map(e=>[e[1].key,e[2].i]))];
  };
  // The first one always does it, and later only those that would for anybody.
  const first=pick(g,false),leaks=pick(g,true),dull=pick(g,false,first+8);
  assert.deepEqual(shoot(first),[true,[[first,p.i]],[[first,p.i]]]);
  assert.ok(p.whizzed&&!q.whizzed&&all.every(me=>me.round.g.blobs[p.i].whizzed));
  assert.deepEqual(shoot(dull),[false,[],[]]);
  assert.deepEqual(shoot(leaks),[true,[[leaks,p.i]],[[leaks,p.i]]]);
  assert.equal(p.ate.slime,3);
  // Whoever looks on later knows that the first one is over, and a newcomer gets one of their own.
  const late=new Round(JSON.parse(JSON.stringify({seed:g.seed,crew:g.blobs.map(({name,kind,seat})=>({name,kind,seat})),you:p.i,now:snapshot(g,p)})),()=>{});
  assert.ok(late.g.p.whizzed);
  for(const b of g.blobs)b.whizzed=true;
  const d=c.person('d');d.play();c.run(300);
  assert.equal(d.session.blob.whizzed,false);
});
test('It puffs up, loops and bounces for two seconds, shrinks, and ends as a pancake that fades away',()=>{
  let bounced=0,turns=0;
  for(let i=0;i<400;i++){
    const R=[1.3,2,4,7][i%4],x=R*(2+i%14),r=1.15+.4*(i%7)/6;
    const houses=[-1,1].map(s=>({kind:HOUSE,mode:'idle',x:x+s*3,y:s*(9+3*R),r:9}));
    const b=new Balloon({key:8e8+i*8,look:i,r,x,y:0},{x:0,y:0,r:R},true,i%2?houses:[]),sizes=[];
    let hits=0,high=0,n=0,around=0,was=b.front;
    for(;!b.gone&&n<600;n++){
      const news=b.step();
      if(news==='bounce')hits++;
      if(b.flying){
        sizes.push(b.size);high=Math.max(high,b.z);
        around+=Math.acos(Math.max(-1,Math.min(1,was[0]*b.front[0]+was[1]*b.front[1]+was[2]*b.front[2])));was=b.front;
        assert.ok(Math.hypot(b.x,b.y)<17*R,'still in sight');
      }
      assert.ok([b.x,b.y,b.z,...b.front,...b.top].every(Number.isFinite)&&b.z>=0);
      assert.equal(b.flying,n+1<PUFF+FLY);
    }
    if(hits)bounced++;
    assert.ok(sizes[PUFF]>1.5*r&&sizes.at(-1)<.6*r);
    turns+=around/(2*Math.PI)/400;
    assert.ok(around>3.4*Math.PI,'it loops');
    assert.ok(high>1.2*R,'up in the sky');
    assert.ok(n-LIE-PUFF>=FLY&&n-LIE-PUFF<FLY+60,'and then down soon');
  }
  assert.ok(bounced>380,bounced+' of 400 bounce');
  assert.ok(turns>3,turns+' loops on average');
  assert.ok(FLY===120&&MOST===3);
  const deep=(r,royal)=>new Balloon({key:1,look:0,r,royal},{x:0,y:0,r:3}).deep;
  assert.ok(deep(1.15)<.01&&deep(1.35)>.4&&deep(1.55)>.95&&deep(9,true)===1);
});
test('The client flies three at most, mine first, and they never get in the way of a shot',async t=>{
  // A browser that writes down what it is asked to play.
  const nodes=[],param=()=>Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues'].map(n=>[n,(...a)=>{
    assert.ok(a.every(Number.isFinite),n+' '+a);if(n.startsWith('exp'))assert.ok(a[0]>0);}]));
  const node=type=>{const n={kind:type,frequency:param(),gain:param(),Q:param(),connect(){},start(s){n.from=s;},stop(s){n.until=s;}};nodes.push(n);return n;};
  globalThis.AudioContext=class{
    state='running';currentTime=1;sampleRate=100;destination={};
    createOscillator=()=>node('tone');createGain=()=>node('gain');createBiquadFilter=()=>node('filter');createBufferSource=()=>node('noise');
    createDynamicsCompressor=()=>node('squeeze');createBuffer=()=>({getChannelData:()=>new Float32Array(100)});
    suspend=async()=>{};resume=async()=>{};
  };
  t.after(()=>{delete globalThis.AudioContext;});
  const page=await open({online:false});
  t.after(page.close);
  await page.join();
  const {ui,view,status}=page,{g}=ui,{p}=g;
  empty(g);
  for(const b of g.blobs)Object.assign(b,{brain:null,near:null,x:3000+b.i*500,y:0});
  place(p,{x:0,y:0,r:3});
  Object.assign(ui,{yaw:0,pitch:-.12});
  const long=()=>nodes.filter(n=>n.kind==='tone'&&n.until-n.from>1.9),rival=g.blobs[1];
  rival.r=3;
  // Mine, with the real gun.
  const mine=slime(g,{x:18});
  page.key('KeyF');
  for(let i=0;i<60&&!mine.dead;i++)page.skip(1);
  page.key('KeyF','keyup');
  assert.ok(mine.dead&&p.ate.slime===1);
  assert.equal(view.balloons.length,1);
  assert.ok(view.balloons[0].mine&&view.ghosts.length===0);
  assert.match(status.textContent,/like a balloon/);
  assert.ok(view.pops.some(o=>o.words==='PFFFFT!'));
  assert.equal(long().length,2,'a long note and the lips that chop it up');
  // Others join in, but three is enough.
  const theirs=n=>view.effect('whizz',slime(g,{x:20,y:n*4,dead:true}),g,rival);
  theirs(1);theirs(2);theirs(3);
  const [a,b,c]=view.balloons;
  assert.deepEqual(view.balloons.map(b=>b.mine),[true,false,false]);
  // Too far away to see.
  view.effect('whizz',slime(g,{x:900,dead:true}),g,rival);
  assert.equal(view.balloons.length,3);
  // Mine always finds room. The oldest of the others runs out of air, and goes quiet.
  view.effect('whizz',slime(g,{x:18,dead:true}),g,p);
  assert.deepEqual([a.flying,b.flying,c.flying,view.balloons.length],[true,false,true,4]);
  assert.equal(b.hush,null);
  // They are drawn, and the crosshair looks right through them.
  const drawn=new Set(),{put}=view.scene;
  view.scene.put=function(m,...n){drawn.add(m);if(!n[4]?.layer||n[4].alpha!==undefined)assert.ok(n.slice(0,4).every(Number.isFinite));return put.call(this,m,...n);};
  g.things=[];
  page.draw(30);
  assert.ok(view.balloons.some(b=>drawn.has(form.balloon(b.look))));
  ui.yaw=Math.atan2(a.y,a.x);
  page.draw();
  assert.ok(!g.things.some(t=>t.kind===SLIME)&&!(ui.sight?.hit.kind===SLIME));
  const {m,hp}=p;
  while(view.balloons.some(b=>b.flying||!b.down))page.skip(1);
  page.draw(LIE-20);
  assert.ok([0,1,2,3].some(i=>drawn.has(form.pancake(i))));
  page.skip(LIE);
  assert.equal(view.balloons.length,0);
  assert.deepEqual([p.m,p.hp],[m,hp]);
  // Leaving the round takes them along.
  view.effect('whizz',slime(g,{x:18,dead:true}),g,p);
  const [last]=view.balloons;
  assert.ok(last.hush);
  page.click('pause');page.draw();page.click('leave');
  assert.ok(!view.balloons.includes(last)&&last.hush===null);
});
