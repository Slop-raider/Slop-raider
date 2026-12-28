import test from 'node:test';
import assert from 'node:assert/strict';
import {Feet,KICK,TUCK,WIGGLES} from '../public/feet.mjs';
import {form} from '../public/models.mjs';
import {create,tick,order,LEVEL,LEAP,PAUSE,POWER} from '../public/world.mjs';
import {open} from '../tools/browser.mjs';

// Project every occupied voxel of a held model through the exact `scene.hold` transform and return the highest NDC y.
function highestY(model,f,lens){
  const {at:[x,y,z],s,tilt,turn,roll}=f;
  const c=Math.cos(tilt),n=Math.sin(tilt),e=Math.cos(turn),t=Math.sin(turn),r=Math.cos(roll),o=Math.sin(roll);
  const x0=[e*s,t*s,0],Y=[-t*c*s,e*c*s,n*s],z0=[t*n*s,-e*n*s,c*s];
  const X=[0,1,2].map(i=>x0[i]*r+z0[i]*o),Z=[0,1,2].map(i=>z0[i]*r-x0[i]*o);
  const base=[0,1,2].map(i=>[x,y,z][i]-X[i]*model.w/2);
  let top=-Infinity;
  for(let vz=0;vz<model.h;vz++)for(let vy=0;vy<model.d;vy++)for(let vx=0;vx<model.w;vx++){
    if(!model.get(vx,vy,vz))continue;
    for(const dx of [0,1])for(const dy of [0,1])for(const dz of [0,1]){
      const py=base[1]+X[1]*(vx+dx)+Y[1]*(vy+dy)+Z[1]*(vz+dz),pz=base[2]+X[2]*(vx+dx)+Y[2]*(vy+dy)+Z[2]*(vz+dz);
      assert.ok(Number.isFinite(py)&&Number.isFinite(pz)&&py>.1,'in front of the eye');
      top=Math.max(top,pz/(py*lens[1]));
    }
  }
  return top;
}

test('Mismatched socks have distinct patterns, four wiggling toe frames, and smaller models than Frog Boots',()=>{
  const left=form.sock(0,0),right=form.sock(1,0),bootL=form.boot(0),bootR=form.boot(1);
  // Nothing on z = 0 so the soles render from below when kicked up.
  for(const m of [left,right,bootL,bootR]){
    for(let y=0;y<m.d;y++)for(let x=0;x<m.w;x++)assert.equal(m.get(x,y,0),null);
  }
  // Mismatched socks use different colour sets.
  const colors=m=>new Set(m.cells.filter(Boolean));
  const cL=colors(left),cR=colors(right);
  assert.ok(cL.has('f2465a')&&!cR.has('f2465a'),'left sock has red stripes');
  assert.ok(cR.has('22b8cf')&&!cL.has('22b8cf'),'right sock is teal');
  assert.ok(colors(bootL).has('3dd273')&&colors(bootL).has('ffdc36'),'Frog Boots are green with yellow soles');
  assert.ok(bootL.d>left.d&&bootL.w>left.w,'boots are bigger than tiny socks');
  // Every wiggle frame differs from still toes and from the other frames.
  const frames=[0,1,2,3,4].map(w=>form.sock(0,w).cells.join(','));
  assert.equal(new Set(frames).size,5);
});

test('First hop wiggles toes all the way down, Frog Boots swap in big boots, and landing tucks back cleanly',()=>{
  const feet=new Feet();
  const p={leap:0,powers:{}};
  assert.equal(feet.pose(p,16/9,.7,false),null,'hidden before hopping');

  // First hop: toes wiggle all the way down.
  feet.kick(false);
  p.leap=LEAP;
  const seenFrames=new Set();
  for(let i=0;i<LEAP;i++){
    const pose=feet.pose(p,16/9,.7,false);
    assert.ok(pose&&!pose.boots&&pose.wiggle);
    assert.ok(pose.list[0].frame>=1&&pose.list[0].frame<=WIGGLES);
    assert.ok(pose.list[1].frame>=1&&pose.list[1].frame<=WIGGLES);
    assert.notEqual(pose.list[0].frame,pose.list[1].frame,'left and right wiggle in counter-phase');
    seenFrames.add(pose.list[0].frame);
    p.leap--;
    if(p.leap>0)assert.equal(feet.step(p),'');
  }
  assert.equal(seenFrames.size,WIGGLES,'cycles through all toe-wiggle frames');

  // Landing triggers tuck once, then pulls smoothly back into the slop.
  assert.equal(feet.land(),true);
  assert.equal(feet.land(),false,'never double-triggers on the same landing');
  let prevShow=Infinity;
  for(let i=0;i<TUCK;i++){
    const pose=feet.pose(p,16/9,.7,false);
    assert.ok(pose&&!pose.wiggle&&pose.show<=prevShow);
    prevShow=pose.show;
    feet.step(p);
  }
  assert.equal(feet.state,'in');
  assert.equal(feet.pose(p,16/9,.7,false),null);

  // Second hop in socks: no continuous toe wiggle.
  feet.kick(false);
  p.leap=LEAP;
  for(let i=0;i<LEAP;i++){
    const pose=feet.pose(p,16/9,.7,false);
    assert.ok(pose&&!pose.boots&&!pose.wiggle);
    assert.deepEqual(pose.list.map(f=>f.frame),[0,0]);
    p.leap--;
    feet.step(p);
  }
  assert.equal(feet.state,'tuck','step() catches landing even without explicit land() call');
  for(let i=0;i<TUCK;i++)feet.step(p);
  assert.equal(feet.state,'in');

  // With Frog Boots on: two big green boots instead.
  p.powers.boots=POWER;
  feet.kick(true);
  p.leap=LEAP;
  const bootPose=feet.pose(p,16/9,.7,false);
  assert.ok(bootPose.boots&&!bootPose.wiggle);
  assert.ok(bootPose.list.every(f=>f.boots&&f.frame===0));
  // Compare scale against socks at the same point in the hop.
  const sockFeet=new Feet();
  sockFeet.kick(false);
  const sockPose=sockFeet.pose({leap:LEAP,powers:{}},16/9,.7,false);
  assert.ok(bootPose.list[0].s>sockPose.list[0].s,'Frog Boots are larger than tiny socks');
});

test('Feet and Frog Boots always stay low so you can still aim on desktop and phone',()=>{
  const layouts=[
    {name:'desktop',wide:1280/720,zoom:.7,touch:false},
    {name:'portrait phone',wide:320/568,zoom:.98,touch:true},
    {name:'landscape phone',wide:844/390,zoom:.7,touch:true}
  ];
  for(const {name,wide,zoom,touch} of layouts){
    const lens=[zoom*wide,zoom];
    for(const boots of [false,true]){
      const feet=new Feet(),p={leap:LEAP,powers:boots?{boots:POWER}:{}};
      feet.kick(boots);
      for(let i=0;i<LEAP+TUCK;i++){
        const pose=feet.pose(p,wide,zoom,touch);
        if(pose)for(const f of pose.list){
          const m=f.boots?form.boot(f.side):form.sock(f.side,f.frame);
          const top=highestY(m,f,lens);
          // Crosshair is at 0 and its label ends around -0.31; feet stay clearly below aim.
          assert.ok(top<-.32,`${name} ${boots?'boots':'socks'} tick ${i}: top ${top.toFixed(3)} too high`);
        }
        if(p.leap>0)p.leap--;
        feet.step(p);
      }
    }
  }
});

test('World emits land once when a hop finishes without altering physics',()=>{
  const g=create(11);
  g.things=[];g.plans={size:0,get:()=>[]};
  const events=[];
  const jump=order(0,0,LEVEL,false,true),still=order(0,0,LEVEL,false,false);
  for(let i=0;i<LEAP+PAUSE+5;i++)tick(g,i===0?jump:still,type=>{if(type==='leap'||type==='land')events.push([i,type]);});
  assert.deepEqual(events,[[0,'leap'],[LEAP,'land']]);
  assert.equal(g.p.z,0);
});

test('Client shows wiggling socks on first hop, Frog Boots when worn, and squeaks once on landing',async t=>{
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

  const page=await open({online:false});
  t.after(page.close);
  await page.join();
  const {ui,view}=page,{g}=ui,{p}=g;
  g.things=[];g.plans={size:0,get:()=>[]};
  for(const b of g.blobs)if(b!==p)Object.assign(b,{brain:null,x:3000+b.i*400,y:0});

  const held=[],{hold}=view.scene;
  view.scene.hold=function(m,...rest){held.push(m);return hold.call(this,m,...rest);};
  const squeaks=[],origSqueaked=view.squeaked;
  view.squeaked=boots=>{squeaks.push(boots);return origSqueaked(boots);};

  // Before hopping: only the gun is held, no feet.
  held.length=0;
  page.draw();
  assert.ok(!held.some(m=>m===form.sock(0,0)||m===form.boot(0)));

  // First hop: mismatched socks kick up with wiggling toes all the way down.
  const framesSeen=new Set();
  page.key('Space');
  for(let i=0;i<LEAP;i++){
    held.length=0;
    page.draw();
    if(i===1)page.key('Space','keyup');
    for(let w=1;w<=WIGGLES;w++)if(held.includes(form.sock(0,w)))framesSeen.add(w);
  }
  assert.equal(framesSeen.size,WIGGLES,'first hop wiggles toes through every frame');

  // Landing squeaks once and tucks the feet back into the slop.
  const tonesBefore=tones.length;
  page.draw(2);
  assert.deepEqual(squeaks,[false],'squeaked once on sock landing');
  assert.ok(tones.length>tonesBefore,'squeak synthesized audio tones');
  // Mid-tuck: still visible as they pull back in.
  held.length=0;
  page.draw();
  assert.ok(held.includes(form.sock(0,0))&&held.includes(form.sock(1,0)));
  // After TUCK + PAUSE ticks: completely tucked away.
  page.skip(TUCK+PAUSE);
  held.length=0;
  page.draw();
  assert.ok(!held.includes(form.sock(0,0))&&!held.includes(form.sock(1,0)));

  // Second hop: socks without toe wiggle, squeaks once on landing.
  page.key('Space');
  held.length=0;
  page.draw(12);
  page.key('Space','keyup');
  assert.ok(held.includes(form.sock(0,0))&&held.includes(form.sock(1,0)));
  assert.ok(!held.some(m=>[1,2,3,4].some(w=>m===form.sock(0,w))));
  page.skip(LEAP+TUCK+PAUSE);
  assert.deepEqual(squeaks,[false,false]);

  // With Frog Boots on: two big green boots instead, and a boot squeak on landing.
  p.powers.boots=POWER;
  page.key('Space');
  held.length=0;
  page.draw(12);
  page.key('Space','keyup');
  assert.ok(held.includes(form.boot(0))&&held.includes(form.boot(1)));
  assert.ok(!held.includes(form.sock(0,0)));
  page.skip(LEAP+TUCK);
  assert.deepEqual(squeaks,[false,false,true]);
});

test('Online round hops kick up feet and squeak once per landing under server reconciliation',async t=>{
  const page=await open({online:true});
  t.after(page.close);
  await page.join();
  const {view}=page;
  const squeaks=[];
  view.squeaked=boots=>squeaks.push(boots);

  page.key('Space');
  await page.pass(12);
  page.key('Space','keyup');
  assert.equal(view.feet.state,'air');
  assert.equal(view.feet.wiggle,true);
  await page.pass(LEAP+TUCK);
  assert.equal(view.feet.state,'in');
  assert.deepEqual(squeaks,[false]);
});
