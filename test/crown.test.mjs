import test from 'node:test';
import assert from 'node:assert/strict';
import {create,add,kingSize,size,KING} from '../public/world.mjs';
import {kingBeacon,PROMPT,CHIME_WAIT} from '../public/crown.mjs';
import {play} from '../public/sound.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const look=(yaw=0,pitch=0,lens=[1.24,.7])=>({yaw,pitch,lens});
const empty=g=>{g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};g.kingCame=true;};
function stage(r=32){
  const g=create(5,[{seat:0},{seat:4}]);
  empty(g);
  g.blobs.forEach((b,i)=>Object.assign(b,{x:i*4000,y:0,r,m:r*r,top:r,relicAt:1e9,near:null}));
  g.king=add(g,{kind:KING,r:kingSize(g),x:300,y:0,mode:'stun',wait:500});
  return g;
}

test('The crown beacon only activates once you outgrow the King, and stays for the last call, and vanishes after you bite him',()=>{
  const g=stage(26),{p,king}=g;
  assert.equal(kingBeacon(g,look()),null,'too small');
  Object.assign(p,{r:king.r,m:king.r**2});
  assert.equal(kingBeacon(g,look()),null,'equal size is still too small');
  Object.assign(p,{r:king.r+.5,m:(king.r+.5)**2});
  const m=kingBeacon(g,look());
  assert.ok(m&&m.seen&&m.t===king,'active once bigger');
  assert.equal(m.meters,Math.round(size(300-p.r-king.r)));

  // There is still time for a bite in the last call. After biting him or once the round ends: gone.
  p.bit=true;assert.equal(kingBeacon(g,look()),null);
  p.bit=false;g.moon={wait:200};assert.equal(kingBeacon(g,look()).t,king);
  g.moon=null;g.over='done';assert.equal(kingBeacon(g,look()),null);
  g.over='';king.dead=true;assert.equal(kingBeacon(g,look()),null);
});

test('Direction, visibility, distance, and hysteresis work smoothly around 360 degrees and steep pitches',()=>{
  const g=stage(33),{king}=g;
  const at=(angle,view=look(),was=null)=>{
    king.x=Math.cos(angle)*350;king.y=Math.sin(angle)*350;
    return kingBeacon(g,view,was);
  };
  assert.equal(at(0).seen,true);
  assert.deepEqual([at(1.4).seen,at(1.4).dir],[false,'right']);
  assert.deepEqual([at(-1.4).seen,at(-1.4).dir],[false,'left']);
  assert.deepEqual([at(2.9).seen,at(2.9).dir],[false,'right']);
  assert.deepEqual([at(-2.9).seen,at(-2.9).dir],[false,'left']);
  // Looking straight up or straight down while King is ahead keeps the marker ahead with vertical pointer.
  const lookingUp=at(0,look(0,1.3));
  assert.deepEqual([lookingUp.seen,lookingUp.side,lookingUp.dir],[false,'ahead','down']);
  const lookingDown=at(0,look(0,-1.3));
  assert.deepEqual([lookingDown.seen,lookingDown.side,lookingDown.dir],[false,'ahead','up']);
  // Distance tracks real metres as you approach.
  king.x=500;king.y=0;const far=kingBeacon(g,look()).meters;
  king.x=150;king.y=0;const near=kingBeacon(g,look()).meters;
  assert.ok(far>near+100,`far ${far} > near ${near}`);
  // Spinning 360 degrees with slight jitter has clean transitions and zero flicker.
  let last=null,changes=0;
  for(let i=0;i<4000;i++){
    const angle=i*2*Math.PI/4000+.003*(i%2),now=at(angle,look(),last);
    const state=now.seen?'seen':now.dir;
    const prev=last?(last.seen?'seen':last.dir):null;
    if(prev&&state!==prev)changes++;
    last=now;
  }
  assert.equal(changes,3,'seen -> right -> left -> seen with no flicker');
});

async function alone(t,o){
  const page=await open({online:false,...o});
  t.after(page.close);
  await page.join();
  const {ui}=page,{g}=ui,{p}=g;
  for(let i=0;i<300&&!g.time;i++)page.draw();
  empty(g);
  for(const b of g.blobs)if(b!==p)Object.assign(b,{brain:null,near:null,x:9000+b.i*900,y:0});
  Object.assign(p,{x:0,y:0,vx:0,vy:0,r:26,m:26**2,top:26,tier:6,relicAt:1e9,near:null,cells:new Map()});
  g.time=1000;
  page.view.r=26;
  return page;
}

test('Client plays a short chime once on reaching King size, shows edge crown, moves overhead to say Shoot to bite, and hides after biting',async t=>{
  // Verify synthesized audio chime produces finite, valid Web Audio ramps.
  const tones=[];
  const param=()=>Object.fromEntries(['setValueAtTime','linearRampToValueAtTime','exponentialRampToValueAtTime','setTargetAtTime','cancelScheduledValues'].map(n=>[n,(...a)=>{
    assert.ok(a.every(Number.isFinite),n+' '+a);if(n.startsWith('exp'))assert.ok(a[0]>0);}]));
  const node=type=>{const n={kind:type,type:'',frequency:param(),gain:param(),Q:param(),connect(){},start(){},stop(){}};if(type==='tone')tones.push(n);return n;};
  globalThis.AudioContext=class{
    state='running';currentTime=1;sampleRate=100;destination={};
    createOscillator=()=>node('tone');createGain=()=>node('gain');createBiquadFilter=()=>node('filter');createBufferSource=()=>node('noise');
    createDynamicsCompressor=()=>node('squeeze');createBuffer=()=>({getChannelData:()=>new Float32Array(100)});
    suspend=async()=>{};resume=async()=>{};
  };
  t.after(()=>{delete globalThis.AudioContext;});

  const page=await alone(t),{ui,view}=page,{g}=ui,{p}=g;
  const chimes=[],origCrown=play.crown;
  play.crown=()=>{chimes.push(g.time);return origCrown();};
  t.after(()=>{play.crown=origCrown;});

  // Unlock audio so play.crown actually synthesizes notes.
  page.key('KeyW');page.key('KeyW','keyup');
  Object.assign(ui,{yaw:Math.PI,pitch:0});
  g.king=add(g,{kind:KING,r:kingSize(g),x:360,y:120,mode:'stun',wait:600});
  page.draw(5);
  assert.equal(view.kingMark,null,'no marker while smaller than King');
  assert.equal(view.crownBox,null);
  assert.equal(chimes.length,0);

  // Grow bigger than the King while facing away: short chime plays once, edge crown appears.
  const tonesBefore=tones.length;
  Object.assign(p,{r:33,m:33**2,top:33,tier:7});
  page.draw(5);
  assert.equal(chimes.length,1,'chime played once on reaching King size');
  assert.ok(tones.length>tonesBefore,'crown chime synthesized audio');
  assert.ok(view.kingMark&&!view.kingMark.seen,'edge marker active');
  assert.ok(view.crownBox,'edge marker drawn');

  // Staying at King size and turning to look at him never replays the chime, and moves marker overhead.
  const angleToKing=Math.atan2(g.king.y-p.y,g.king.x-p.x);
  Object.assign(ui,{yaw:angleToKing,pitch:0});
  page.draw(5);
  assert.equal(chimes.length,1,'turning toward King does not replay chime');
  assert.ok(view.kingMark&&view.kingMark.seen,'marker moved overhead');
  assert.ok(view.crownBox,'overhead marker drawn');
  // Overhead box sits horizontally near the King's projected center and above his body.
  const proj=view.scene.project(g.king.x,g.king.y,g.king.r*2.55);
  assert.ok(proj,'King head projected');
  const [bx,by,bw,bh]=view.crownBox;
  assert.ok(Math.abs(bx+bw/2-proj[0])<20*view.dot,'horizontally aligned above King');
  assert.ok(by+bh<=page.canvas.height*.6,'stays in upper portion of screen');

  // Briefly dipping below King size (e.g. network jitter) within CHIME_WAIT does not double-chime.
  Object.assign(p,{r:30,m:30**2});
  page.draw(2);
  assert.equal(view.kingMark,null);
  Object.assign(p,{r:33,m:33**2});
  page.draw(2);
  assert.equal(chimes.length,1,'no double chime within cooldown');

  // After cooldown, losing mass and regrowing chimes once again.
  Object.assign(p,{r:30,m:30**2});
  page.skip(CHIME_WAIT+5);
  Object.assign(p,{r:33,m:33**2});
  page.draw(2);
  assert.equal(chimes.length,2,'re-arms after cooldown');

  // Shoot once to bite the King: marker disappears immediately.
  g.king.x=p.x+Math.cos(ui.yaw)*150;g.king.y=p.y+Math.sin(ui.yaw)*150;
  g.king.wait=600;
  page.key('KeyF');
  for(let i=0;i<30&&!p.bit;i++)page.draw();
  page.key('KeyF','keyup');
  page.draw(2);
  assert.equal(p.bit,true,'King bitten');
  assert.equal(view.kingMark,null,'marker gone after bite');
  assert.equal(view.crownBox,null,'nothing drawn after bite');
  assert.equal(PROMPT,'SHOOT TO BITE!');
});

test('On every desktop and phone layout the crown marker stays on screen, near the top, and clear of thumbs, radar and face',async t=>{
  for(const [width,height,touch] of [[1280,720,false],[2560,1080,false],[390,844,true],[320,568,true],[844,390,true],[667,375,true],[820,1180,true]]){
    const page=await alone(t,{width,height,touch}),{ui,view,canvas}=page,{g}=ui,{p}=g,d=view.dot,name=width+'x'+height;
    Object.assign(p,{x:0,y:0,r:33,m:33**2,top:33,tier:7});
    view.r=33;
    g.king=add(g,{kind:KING,r:kingSize(g),x:300,y:0,mode:'stun',wait:600});
    if(touch){page.pointer('pointerdown',width*.2,height*.62,'touch',1);page.pointer('pointerdown',width*.8,height*.62,'touch',2);page.draw();}
    const cases=[
      ['left',-1.6,0],['right',1.6,0],['behind-left',-2.9,0],['behind-right',2.9,0],
      ['ahead-up',0,-1.3],['ahead-down',0,1.3],['seen',0,0]
    ];
    for(const [label,angle,pitch] of cases){
      Object.assign(ui,{yaw:0,pitch});
      Object.assign(g.king,{x:Math.cos(angle)*320,y:Math.sin(angle)*320,wait:600});
      view.kingMark=null;
      view.trackKing(ui);
      view.draw(ui);
      assert.ok(view.crownBox,`${name} ${label} should draw crownBox`);
      const [x,y,w,h]=view.crownBox,where=`${name} ${label}`;
      assert.ok(x>=0&&y>=0&&x+w<=canvas.width&&y+h<=canvas.height,`${where} stays inside canvas [${[x,y,w,h].map(Math.round)}] vs ${canvas.width}x${canvas.height}`);
      // Near the top: entire box stays above 60% of the screen height (never down in the thumb zone).
      assert.ok(y+h<=canvas.height*.6,`${where} stays near the top (${Math.round(y+h)} <= ${Math.round(canvas.height*.6)})`);
      if(label==='left'||label==='behind-left')assert.ok(x<=6*d,`${where} is at left edge`);
      if(label==='right'||label==='behind-right')assert.ok(x+w>=canvas.width-6*d,`${where} is at right edge`);
      if(!touch)continue;
      const {fire,jump}=view.spots(),circles=[['fire',...fire],['jump',...jump]],{stick:s,thumb}=ui;
      circles.push(['stick',s.x,s.y,10*d],['thumb',thumb.x,thumb.y,10*d],['stick at rest',30*d,canvas.height-36*d,20*d]);
      const flat=canvas.width>canvas.height*1.2,low=canvas.height-(flat?22:17)*d;
      circles.push(['face',canvas.width/2,low,15*d],['health',canvas.width/2,low-29*d,4*d]);
      if(label!=='seen')circles.push(['radar',canvas.width-(flat?28:24)*d,flat?46*d:68*d,(flat?24:20)*d]);
      for(const [what,a,b,r] of circles)
        assert.ok(Math.hypot(Math.max(x-a,0,a-x-w),Math.max(y-b,0,b-y-h))>=r,`${where} is clear of ${what}`);
    }
  }
});

test('Online: server always streams the King position even far away, so the crown guides you straight to him and disappears after biting',()=>{
  const c=new Crowd(),me=c.person('ann',{lag:60,jitter:15});
  me.play();c.run(600);
  const {g}=me.session.room,p=me.session.blob;
  me.steer=()=>0;
  empty(g);
  for(const b of g.blobs)if(b!==p)Object.assign(b,{brain:()=>0,x:9000+b.i*900,y:0});
  Object.assign(p,{x:0,y:0,vx:0,vy:0,r:33,m:33**2,top:33,tier:7,relicAt:1e9,near:null});
  // Spawn the King very far away (40 radii away, well beyond normal visibility range).
  g.king=add(g,{kind:KING,r:kingSize(g),x:0,y:1300,mode:'stun',wait:600});
  c.run(400);
  const w=me.round.g;
  assert.ok(w.king,'client received distant King from server');
  const mark=kingBeacon(w,look(0,0));
  assert.ok(mark&&!mark.seen&&mark.dir==='right','points right toward distant King');
  assert.ok(mark.meters>400,`shows real distance (${mark.meters} M)`);
  // Turn south toward the King: seen becomes true.
  const facing=kingBeacon(w,look(Math.PI/2,0));
  assert.ok(facing&&facing.seen,'switches overhead when facing him');
  // Once bitten on server, marker disappears on client.
  p.bit=true;
  c.run(300);
  assert.equal(kingBeacon(w,look(Math.PI/2,0)),null,'marker gone once server confirms bite');
});
