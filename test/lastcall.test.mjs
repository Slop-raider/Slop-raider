import test from 'node:test';
import assert from 'node:assert/strict';
import {create,add,tick,fall,kingSize,kinds,MOONFALL,FALL,KING} from '../public/world.mjs';
import {snapshot,Round} from '../public/link.mjs';
import {lastCall,lacks,LAST} from '../public/lastcall.mjs';
import {play} from '../public/sound.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};g.kingCame=true;};
const resize=(p,r)=>Object.assign(p,{r,m:r*r,top:r,near:null});
// Blobs far apart, on an empty stage with the King in the middle of nowhere.
function stage(kinds,...sizes){
  const g=create(5,kinds.map((kind,seat)=>({kind,seat})));
  empty(g);
  g.blobs.forEach((b,i)=>Object.assign(resize(b,sizes[i]),{x:i*4000,y:0,relicAt:1e9}));
  g.king=add(g,{kind:KING,r:kingSize(g),x:-9000,y:0,mode:'stun',wait:1e6});
  g.time=100*60;
  return g;
}
const bite=(g,p,emit)=>{
  Object.assign(g.king,{x:p.x,y:p.y});p.near=null;
  tick(g,0,emit);
  assert.ok(p.bit);
  if(g.king)g.king.x=-9000;
};

test('Whoever bites first, everyone gets fifteen seconds, and more bites do not change that',()=>{
  for(const kinds of [['player','computer','player'],['computer','player','replay'],['player','player','player']]){
    const g=stage(kinds,40,41,42),moons=[],emit=type=>{if(type==='moon')moons.push(g.time);};
    bite(g,g.blobs[1],emit);
    const {time}=g;
    assert.deepEqual(moons,[time],'at once, whoever it was');
    for(const [wait,i] of [[200,0],[300,2]]){
      while(g.time<time+wait)tick(g,0,emit);
      const {wait:before}=g.moon;
      bite(g,g.blobs[i],emit);
      assert.equal(g.moon.wait,before-1);
    }
    assert.equal(g.king,null,'everybody had one');
    while(!g.over)tick(g,0,emit);
    assert.equal(g.over,'moon');
    assert.ok(Math.abs(g.time-time-15*60)<2,g.time-time+' ticks');
    assert.equal(moons.length,1);
  }
});
test('Without a bite the last call starts at 2:45, and no bite makes a round longer than 3:00',()=>{
  const g=stage(['player','player'],5,5);
  g.time=MOONFALL-FALL-5;
  for(let i=0;i<4;i++)tick(g,0);
  assert.equal(g.moon,null);
  tick(g,0);
  assert.equal(lastCall(g).seconds,15);
  resize(g.p,40);
  while(g.time<MOONFALL-200)tick(g,0);
  bite(g,g.p);
  while(!g.over)tick(g,0);
  assert.ok(g.time<=MOONFALL&&g.time>MOONFALL-2);
  const late=stage(['player'],40);
  late.time=MOONFALL-300;
  fall(late);
  assert.equal(late.moon.wait,300);
});
test('It says how long, which place, and how much to grow',()=>{
  const g=stage(['player','computer','computer','computer'],25,32.5,20,10);
  assert.equal(lastCall(g),null);
  g.bites=1;fall(g);
  assert.deepEqual(lastCall(g),{seconds:15,rank:2,grow:4,line:'King bitten! Moon falls in 15',advice:'2nd: grow 4 m to take the lead'});
  resize(g.p,33);g.moon.wait=241;
  assert.deepEqual(lastCall(g),{seconds:5,rank:1,grow:0,line:'King bitten! Moon falls in 5',advice:'1st: stay biggest!'});
  g.moon.wait=0;assert.equal(lastCall(g).seconds,1);
  g.bites=0;assert.equal(lastCall(g).line,'Moon falls in 1');
  // What it asks for is always enough, and hardly ever much more.
  for(let gap=0;gap<12;gap+=.013){
    const n=lacks(gap);
    assert.ok(n>gap&&n-gap<=(gap<.9?.1001:1.0001)&&String(n).length<4,gap+' '+n);
  }
  g.over='moon';assert.equal(lastCall(g),null);
});
test('Over any line the countdown matches the server, also for whoever comes back to a round that is on',()=>{
  const c=new Crowd(),all=[{lag:20},{lag:150,jitter:100},{lag:350,jitter:200}].map((l,i)=>c.person('p'+i,l));
  for(const me of all)me.play();
  c.run(1500);
  const {g}=all[0].session.room;
  empty(g);
  for(const b of g.blobs){b.brain&&=()=>0;Object.assign(b,{x:b.i*4000,y:0});}
  for(const me of all)me.steer=()=>0;
  const p=g.blobs.find(b=>b.kind!=='player');
  resize(p,40);
  g.king=add(g,{kind:KING,r:kingSize(g),x:p.x,y:p.y,mode:'stun',wait:1e6});
  c.run(900);
  assert.ok(g.bites===1&&g.moon,'a computer blob bit him');
  let looks=0;
  c.run(20000,()=>{
    if(g.over)return;
    for(const me of all){
      const w=me.round.g;
      assert.ok(w.moon&&w.bites===1);
      // The end is at the same tick for all.
      assert.ok(Math.abs(w.time+w.moon.wait-g.time-g.moon.wait)<=8||w.moon.wait===1,(w.time+w.moon.wait-g.time-g.moon.wait)+' ticks apart');
      looks++;
    }
    if(g.time%240===0){
      const late=new Round({seed:g.seed,crew:g.blobs.map(({name,kind,seat})=>({name,kind,seat})),you:0,now:snapshot(g,g.p)},()=>{});
      assert.equal(lastCall(late.g).seconds,lastCall(g).seconds);
    }
  });
  assert.ok(looks>1000&&g.over==='moon');
  for(const me of all)assert.equal(me.round.g.over,'moon');
});

async function alone(t,o){
  const page=await open({online:false,...o});
  t.after(page.close);
  await page.join();
  const {ui}=page,{g}=ui,{p}=g;
  for(let i=0;i<300&&!g.time;i++)page.draw();
  empty(g);
  for(const b of g.blobs)if(b!==p)Object.assign(resize(b,10),{brain:null,x:9000+b.i*900,y:0});
  Object.assign(resize(p,33),{x:0,y:0,vx:0,vy:0,tier:7,relicAt:1e9,cells:new Map()});
  g.time=6000;
  page.view.r=33;
  return page;
}
test('On the screen: the countdown stands at the top, the moon sinks, and the last five seconds tick once each',async t=>{
  const page=await alone(t),{ui,view}=page,{g}=ui,heard=[],old={...play};
  for(const id of ['call','tick','moon'])play[id]=n=>heard.push(id==='tick'?n:id);
  t.after(()=>Object.assign(play,old));
  page.draw(2);
  assert.equal(view.callBox,null);
  resize(g.blobs[2],40);g.king=add(g,{kind:KING,r:kingSize(g),x:g.blobs[2].x,y:g.blobs[2].y,mode:'stun',wait:1e6});
  page.draw(3);
  assert.ok(g.moon&&view.callBox);
  assert.match(page.status.textContent,/^King bitten! Moon falls in 15 seconds\. 2nd: grow \d+ m/);
  assert.match(view.banner.head,/BIT THE KING/,'who it was');
  const {scene}=view,put=scene.put.bind(scene),heights=[];
  scene.put=(m,x,y,z,k,o)=>{if(m===moon)heights.push(z);return put(m,x,y,z,k,o);};
  const {form}=await import('../public/models.mjs'),moon=form.moon();
  // The clock is mended a little in the middle of a tick. Nothing is heard twice.
  for(let i=0;!g.over&&i<1000;i++){if(i===700)g.moon.wait+=5;page.draw(1,i%60===0);}
  assert.deepEqual(heard,['call',5,4,'moon',3,2,1]);
  assert.ok(heights.length>=14);
  heights.reduce((a,b)=>{assert.ok(b<a,'the moon sinks every second: '+heights.map(Math.round));return b;});
  page.draw(2);
  assert.equal(ui.mode,'over');
});
test('When the lead changes the moon swings over instead of jumping',async t=>{
  const page=await alone(t),{ui,view}=page,{g}=ui,rival=g.blobs[1];
  Object.assign(rival,{x:400,y:300});
  g.bites=1;page.draw(500);
  const at=()=>[g.moon.x+view.swing.x,g.moon.y+view.swing.y];
  let last=at();
  resize(rival,36);
  for(let i=0;i<120;i++){
    page.draw(1,false);
    const now=at();
    assert.ok(Math.hypot(now[0]-last[0],now[1]-last[1])<60,'step '+i);
    last=now;
  }
  assert.ok(Math.hypot(last[0]-rival.x,last[1]-rival.y)<2);
});
test('The countdown fits every screen, clear of the crosshair, the radar, the place and the crown',async t=>{
  for(const [width,height,touch] of [[1280,720,false],[1920,1080,false],[2560,1080,false],[900,720,false],[390,844,true],[320,568,true],[844,390,true],[667,375,true],[820,1180,true]]){
    const page=await alone(t,{width,height,touch}),{ui,view,canvas}=page,{g}=ui,d=view.dot,name=width+'x'+height,flat=canvas.width>canvas.height*1.2;
    g.king=add(g,{kind:KING,r:kingSize(g),x:300,y:0,mode:'stun',wait:1e6});
    g.bites=1;page.draw(2);
    for(const [r,wait] of [[34,890],[41,290],[60,30]]){
      resize(g.blobs[1],r);g.moon.wait=wait;
      for(const [yaw,pitch] of [[0,0],[1.6,0],[-1.6,0],[3,0],[0,1.3],[0,-1.3]]){
        Object.assign(ui,{yaw,pitch});
        view.kingMark=null;view.trackKing(ui);
        let radar;
        const {radar:real}=View(view);
        view.radar=(u,x,y,r)=>{radar=[x-r,y-r,2*r,2*r];return real.call(view,u,x,y,r);};
        view.draw(ui);
        delete view.radar;
        const [x,y,w,h]=view.callBox,where=`${name} ${yaw} ${pitch} ${wait}`,apart=([a,b,c,e])=>a>=x+w||a+c<=x||b>=y+h||b+e<=y;
        assert.ok(x>=0&&x+w<=canvas.width&&y>=15*d,where);
        assert.ok(y+h<canvas.height/2-9*d,where+' is above the crosshair');
        assert.ok(apart(radar),where+' is clear of the radar');
        assert.ok(view.crownBox&&apart(view.crownBox),where+' is clear of the crown');
        // My place is on the left: next to it on a wide screen, or below.
        if(flat&&canvas.width>=320*d)assert.ok(x>=5*d+50*d,where+' leaves room for my place');
      }
    }
  }
});
const View=view=>Object.getPrototypeOf(view);
