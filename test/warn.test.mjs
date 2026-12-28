import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,add,order,hunting,SLIME,CHEST,KNIGHT,HOUSE,MOUNTAIN,KING,LEVEL} from '../public/world.mjs';
import {threat,where,HOP} from '../public/warn.mjs';
import {play} from '../public/sound.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const EAST=0,look=(yaw=0,pitch=0,lens=[1.24,.7])=>({yaw,pitch,lens});
// Me on an empty stage, with some hunters after me. Angles are clockwise from east, distances in my own size.
const hunter=(p,kind,angle,far,o={})=>({kind,r:1.3*p.r,x:p.x+Math.cos(angle)*far*p.r,y:p.y+Math.sin(angle)*far*p.r,hunts:true,mode:'chase',wait:200,prey:p,...o});
const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};g.kingCame=true;};
function stage(r=5){
  const g=create(5,[{seat:0},{seat:4}]);
  empty(g);
  g.blobs.forEach((b,i)=>Object.assign(b,{x:i*4000,y:0,r,m:r*r,top:r,relicAt:1e9,near:null}));
  g.hunt=(...args)=>add(g,hunter(g.p,...args));
  return g;
}
test('A hunter out of sight is on the left, on the right or behind, and one in sight gets no arrow',()=>{
  const g=stage(),t=g.hunt(KNIGHT,0,5),at=(angle,view=look())=>{t.x=Math.cos(angle)*25;t.y=Math.sin(angle)*25;return threat(g,view)?.side;};
  assert.deepEqual([0,.7,1.5,2.2,2.9,-2.9,-2.2,-1.5,-.7].map(a=>at(a)),[undefined,undefined,'right','right','behind','behind','left','left',undefined]);
  // It is about where I look, not about the compass, and a phone sees less.
  assert.equal(at(1.5,look(1.5)),undefined);
  assert.equal(at(1.5,look(-1.6)),'behind');
  assert.equal(at(.9,look(0,0,[.45,.98])),'right');
  // In front, but I look at the sky or at my feet.
  for(const pitch of [1.3,-1.3])assert.equal(at(0,look(0,pitch)),'ahead');
  // Going round and round it changes sides once per side, without flicker.
  let last=null,changes=0;
  for(let i=0;i<4000;i++){
    const angle=i*Math.PI/2000+.003*(i%2),now=(t.x=Math.cos(angle)*25,t.y=Math.sin(angle)*25,threat(g,look(),last));
    if(now?.side!==last?.side)changes++;
    last=now;
  }
  assert.equal(changes,4);
});
test('Only the most urgent danger counts, and only what is really after me',()=>{
  const g=stage(),{p}=g,far=g.hunt(KNIGHT,Math.PI,6);
  assert.equal(threat(g,look()).t,far);
  const first=threat(g,look()).near;
  Object.assign(far,{x:-3*p.r});
  assert.ok(threat(g,look()).near>first+.3,'it grows');
  far.x=-6*p.r;
  const jumping=g.hunt(MOUNTAIN,-Math.PI/2,3.6,{mode:'windup',wait:30});
  assert.equal(threat(g,look(),{t:far,side:'behind'}).t,jumping);
  // The one that I see doesn't hide the other.
  assert.equal(threat(g,look(-Math.PI/2)).t,far);
  g.things=[far];g.lively.from=null;
  for(const o of [{prey:g.blobs[1]},{mode:'tired'},{mode:'idle'},{r:.8*p.r},{dead:true}]){
    const old={...far};
    Object.assign(far,o);
    assert.equal(threat(g,look()),null,Object.keys(o)[0]);
    Object.assign(far,old);
  }
  // It can't hurt me before the shelter is over.
  p.safe=400;assert.equal(threat(g,look()),null);
  p.safe=0;p.powers.mirror=600;assert.equal(threat(g,look()),null);
  p.powers.mirror=20;assert.ok(threat(g,look()));
  p.powers={};
  const king=g.hunt(KING,Math.PI,4,{mode:'windup',wait:40});
  assert.equal(threat(g,look()).t,king);
  p.bit=true;assert.equal(threat(g,look()).t,far);
});
test('Whoever hops within half a second of the cue is not hit, by any hunter, on foot or standing',()=>{
  for(const [kind,ratio] of [[SLIME,1.1],[CHEST,1.3],[KNIGHT,2.4],[HOUSE,1.5],[MOUNTAIN,2],[KING,1.1],[KING,3]])for(const walk of [0,1,257])for(const late of [null,9,15,22,30]){
    const g=stage(),{p}=g,t=g.hunt(kind,Math.PI,4+ratio,{r:ratio*p.r,wait:175});
    if(kind===KING)g.king=t;
    let cue=-1;
    for(let i=0;i<300&&!p.hits&&(hunting(t)||t.mode==='tired'&&t.wait>70);i++){
      // I only start to walk when I hear it. The King sits on whoever stays.
      const go=cue>=0&&late!==null&&i>=cue+late;
      if(cue<0&&threat(g,look())?.hop)cue=i;
      tick(g,order(go?walk||(kind===KING?1:0):0,EAST,LEVEL,false,go&&i===cue+late));
    }
    assert.ok(cue>0,'there is a cue');
    assert.equal(p.hits,late===null?1:0,[kind,ratio,walk,late].join());
  }
  assert.equal(HOP,18);
});
// Me in the real client, on my own, with nothing around.
async function alone(t,o){
  const page=await open({online:false,...o});
  t.after(page.close);
  await page.join();
  const {ui}=page,{g}=ui,{p}=g;
  // On a busy machine the clock of the page starts late.
  for(let i=0;i<300&&!g.time;i++)page.draw();
  empty(g);
  for(const b of g.blobs)if(b!==p)Object.assign(b,{brain:null,near:null,x:9000+b.i*900,y:0});
  Object.assign(p,{x:0,y:0,vx:0,vy:0,r:5,m:25,top:5,tier:4,relicAt:1e9,near:null,cells:new Map()});
  g.time=1000;
  page.view.r=5;
  page.hunt=(...args)=>add(g,hunter(p,...args));
  return page;
}
test('The arrow grows, flashes, sounds once and goes, and a hit leaves slop on that side',async t=>{
  const page=await alone(t),{ui,view,status}=page,{g}=ui,yaw=ui.yaw,heard=[],{alarm}=play;
  play.alarm=()=>heard.push(g.time);
  t.after(()=>{play.alarm=alarm;});
  const k=page.hunt(KNIGHT,yaw+Math.PI,6.5);
  page.draw(2);
  assert.equal(view.alarm.t,k);
  assert.match(status.textContent,/^Knight behind you$/);
  page.draw(10);
  const small=view.warnBox[2];
  for(let i=0;i<200&&!heard.length;i++)page.skip(1);
  assert.equal(k.mode,'windup');
  assert.match(status.textContent,/^Hop! Knight behind you$/);
  page.draw();
  assert.ok(view.warnBox[2]>small*1.2,'bigger');
  // A look at it hides the arrow, and it is not a new attack afterwards.
  ui.yaw+=Math.PI;page.draw(2);
  assert.ok(!view.alarm&&!view.warnBox);
  ui.yaw=yaw;
  for(let i=0;i<120&&!g.p.hits;i++)page.skip(1);
  page.draw();
  assert.equal(g.p.hits,1);
  assert.equal(heard.length,1);
  assert.ok(!view.alarm);
  assert.deepEqual(view.splashes.map(s=>s.side),['behind']);
  page.draw(100);
  assert.equal(view.splashes.length,0);
  // A bite counts as well.
  for(const [angle,side] of [[1.5,'right'],[-1.5,'left'],[0,'ahead']]){
    const [,b]=g.blobs;
    view.effect('bite',{...b,x:g.p.x+Math.cos(ui.yaw+angle)*20,y:g.p.y+Math.sin(ui.yaw+angle)*20},g,g.p);
    assert.equal(view.splashes.at(-1).side,side);
    page.draw(3);
  }
});
test('On every screen the arrow is in view, and on phones clear of both thumbs, my face and the radar',async t=>{
  for(const [width,height,touch] of [[1280,720,false],[2560,1080,false],[390,844,true],[320,568,true],[844,390,true],[667,375,true],[820,1180,true]]){
    const page=await alone(t,{width,height,touch}),{ui,view,canvas}=page,{g}=ui,d=view.dot,name=width+'x'+height;
    const k=page.hunt(KNIGHT,0,2.6,{mode:'windup',wait:10});
    if(touch){page.pointer('pointerdown',width*.2,height*.62,'touch',1);page.pointer('pointerdown',width*.8,height*.62,'touch',2);page.draw();}
    for(const [angle,side] of [[-1.6,'left'],[1.6,'right'],[3.1,'behind']])for(const mode of ['windup','chase']){
      Object.assign(g.p,{x:0,y:0,hits:0,safe:0,powers:side==='behind'?{boots:300,sauce:300}:{}});
      Object.assign(k,{x:Math.cos(ui.yaw+angle)*13,y:Math.sin(ui.yaw+angle)*13,mode,wait:mode==='chase'?200:10});
      // Everything stands still while the arrow finds its place.
      for(let i=0;i<30;i++){view.guard(ui);view.draw(ui);}
      const [x,y,w,h]=view.warnBox,where=[name,side,mode].join(' ');
      assert.equal(view.alarm.side,side);
      assert.ok(x>=0&&y>=0&&x+w<=canvas.width&&y+h<=canvas.height,where+' is on the screen');
      if(side!=='behind')assert.ok(side==='left'?x<=5*d:x+w>=canvas.width-5*d,where+' is at the edge');
      if(!touch)continue;
      const {fire,jump}=view.spots(),circles=[['fire',...fire],['jump',...jump]],{stick:s,thumb}=ui;
      circles.push(['stick',s.x,s.y,10*d],['thumb',thumb.x,thumb.y,10*d],['stick at rest',30*d,canvas.height-36*d,20*d]);
      const flat=canvas.width>canvas.height*1.2,low=canvas.height-(flat?22:17)*d;
      circles.push(['face',canvas.width/2,low,15*d],['health',canvas.width/2,low-29*d,4*d],['radar',canvas.width-(flat?28:24)*d,flat?46*d:68*d,(flat?24:20)*d]);
      for(const [what,a,b,r] of circles)
        assert.ok(Math.hypot(Math.max(x-a,0,a-x-w),Math.max(y-b,0,b-y-h))>=r,where+' is off '+what);
    }
  }
});
test('Online the server says which side a hit came from, also on a slow line',()=>{
  const crowd=new Crowd(),me=crowd.person('ann',{lag:90,jitter:30});
  me.play();crowd.run(1500);
  const [room]=crowd.hall.rooms,{g}=room,p=me.session.blob;
  me.steer=()=>0;
  empty(g);
  for(const b of g.blobs)if(b!==p)Object.assign(b,{brain:()=>0,x:9000+b.i*900,y:0});
  Object.assign(p,{x:0,y:0,r:3,m:9,top:3,safe:0,spared:0,near:null,relicAt:1e9});
  add(g,hunter(p,KNIGHT,2,6));
  let hop=0,shown=0;
  crowd.run(6000,()=>{
    const now=threat(me.round.g,look(2+Math.PI));
    if(now)shown++;
    if(now?.hop)hop++;
    return !me.events.some(e=>e[0]==='hurt');
  });
  const [,x,q]=me.events.find(e=>e[0]==='hurt');
  assert.equal(q,me.round.g.p);
  assert.equal(x.kind,KNIGHT);
  const off=Math.atan2(x.y-q.y,x.x-q.x)-2;
  assert.ok(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))<.2,'from '+off);
  assert.equal(where(q,{x:x.x,y:x.y},look(2+Math.PI)).side,'behind');
  assert.ok(shown>30&&hop>HOP,shown+' '+hop);
  // An older server only says that it happened.
  assert.doesNotThrow(()=>me.round.happen(['hurt',q.i,0,KNIGHT]));
});
