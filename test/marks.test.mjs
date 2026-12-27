import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,face,canBite,shelter,SPARED,POWER,GLOB} from '../public/world.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';
import {form} from '../public/models.mjs';

const place=(b,x,r,o)=>Object.assign(b,{x,y:0,r,m:r*r,top:r,vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,...o});
// Two blobs on an empty stage. The first one walks east, into the other.
function duel(r,s,o={},mine={}){
  const g=create(5,[{seat:0},{seat:4}]),heard=[];
  g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};
  place(g.blobs[0],0,r,mine);place(g.blobs[1],(r+s)*1.2,s,o);
  g.go=(n,k=1)=>{for(let i=0;i<n;i++)tick(g,k,(type,a,b)=>{if(['bite','close','spared','clang'].includes(type))heard.push([type,a.i,b.i,g.time]);});return heard;};
  return g;
}
test('A face tells who can bite whom, and never promises a bite that will not work',()=>{
  const g=duel(5,3),[a,b]=g.blobs,both=()=>[face(a,b),face(b,a)];
  assert.deepEqual(both(),['scared','teeth']);
  b.r=4.6;assert.deepEqual(both(),['flat','flat']);
  b.r=3;b.spared=9;assert.deepEqual(both(),['','']);
  b.spared=0;b.safe=9;assert.deepEqual(both(),['','']);
  b.safe=0;b.powers.mirror=9;assert.deepEqual(both(),['','']);
  b.powers={};
  // Bites follow the faces, for every size around the limit.
  for(let s=4;s<6.4;s+=.05){
    const h=duel(5,s),[p,q]=h.blobs,looks=face(p,q),[first]=h.go(60);
    assert.deepEqual(first.slice(0,3),looks==='scared'?['bite',0,1]:looks==='teeth'?['bite',1,0]:['close',s>5?1:0,s>5?0:1],s+' '+looks);
  }
});
test('A bump without a bite bounces both softly, says why, and costs nothing',()=>{
  for(const [s,o,why] of [[4.8,{},'close'],[3,{spared:SPARED},'spared'],[3,{safe:120},'spared']]){
    const g=duel(5,s,o),[a,b]=g.blobs,from=b.x;
    let back=0;
    for(let i=0;i<60;i++){g.go(1);back=Math.min(back,a.vx);}
    const heard=g.go(0);
    assert.equal(heard[0][0],why);
    assert.ok(heard.every(e=>e[0]===why)&&heard.length<=2,'not all the time');
    assert.ok(back<0&&back>-.2*a.r,'back a bit '+back);
    assert.ok(b.x>from&&b.x<from+4*b.r,'and the other too');
    assert.deepEqual([a.m,b.m,a.hits,b.hits],[25,s*s,0,0]);
    assert.ok(!g.things.some(t=>t.kind===GLOB));
  }
  // Nobody bounces off whoever they have just bitten, or without coming closer.
  const g=duel(5,3),heard=g.go(45);
  assert.deepEqual(heard.map(e=>e[0]),['bite']);
  assert.ok(g.blobs[1].spared>SPARED-60&&!canBite(...g.blobs));
  const still=duel(5,4.8);
  still.blobs[1].x=7;
  assert.equal(still.go(60,0).length,0);
});
test('Over the line: the seconds left are right for everyone, and only the two hear about a bump',()=>{
  const c=new Crowd(),all=['a','b','d'].map(id=>c.person(id));
  for(const me of all)me.play();
  c.run(300);
  const {g}=all[0].session.room,[p,q,far]=all.map(me=>me.session.blob);
  g.things=[];g.plans={size:0,get:()=>[]};
  g.blobs.forEach((b,i)=>{place(b,3000+i*300,3);b.brain&&=()=>0;});
  for(const me of all)me.steer=()=>0;
  place(p,0,5);place(q,10,3,{spared:400});place(far,40,3);
  all[0].steer=()=>1;
  c.run(100);
  for(const me of all)assert.ok(Math.abs(shelter(me.round.g.blobs[q.i])-q.spared)<=8,me.id);
  c.run(1500);
  const told=me=>me.events.filter(e=>e[0]==='spared').map(e=>[e[1].i,e[2].i]);
  assert.deepEqual(told(all[0])[0],[p.i,q.i]);
  assert.deepEqual(told(all[1])[0],[p.i,q.i]);
  assert.equal(told(all[2]).length,0);
  c.run(7000);
  assert.equal(shelter(all[2].round.g.blobs[q.i]),0,'and it ends');
});
test('Three faces at most, a bubble that shrinks and pops, and a reason that does not nag',async t=>{
  const page=await open({online:false,width:320,height:568});
  t.after(page.close);
  await page.join();
  const {ui,view}=page,{g}=ui,p=g.p,{ctx}=view;
  // Everybody close by, in front of me, and not one of them moves.
  g.things=[];
  place(p,0,5);
  g.blobs.slice(1).forEach((b,i)=>{place(b,0,4);Object.assign(b,{x:30+i*4,y:[-12,-4,4,12][i]});});
  Object.assign(view,{r:5});Object.assign(ui,{yaw:0,pitch:0});
  const drawn=()=>{
    const seen=[],{drawImage}=ctx,{put}=view.scene,bubbles=[],bodies=[];
    ctx.drawImage=function(c,...n){seen.push([c.width,c.height,n[2]]);return drawImage.call(this,c,...n);};
    view.scene.put=function(model,...n){if(model===form.shell())bubbles.push(n[3]);if(model.r===11.6)bodies.push(model);return put.call(this,model,...n);};
    view.draw(ui);
    delete ctx.drawImage;delete view.scene.put;
    return {faces:seen.filter(([w,h])=>w===15&&h===14).length,mine:seen.filter(([w,h])=>w===30&&h===30).map(s=>s[2]),bubbles,bodies};
  };
  const calm=drawn();
  assert.deepEqual([calm.faces,calm.mine.length,calm.bubbles.length,calm.bodies.length],[3,0,0,4]);
  // The blobs themselves look scared or angry, too.
  assert.ok(calm.bodies.every((m,i)=>m===form.body(i+1,'scared')));
  g.blobs[1].r=9;
  assert.equal(drawn().bodies[0],form.body(1,'teeth'));
  g.blobs[1].r=4;
  g.blobs.slice(1).forEach(b=>b.spared=SPARED);
  p.spared=SPARED;
  const full=drawn();
  assert.equal(full.faces,0);assert.equal(full.bubbles.length,4);assert.equal(full.mine.length,1);
  p.spared=100;g.blobs[1].spared=100;
  const late=drawn();
  assert.ok(late.bubbles[0]<full.bubbles[0]*.8&&late.mine[0]<full.mine[0]);
  view.step(g);view.burps=[];
  p.spared=0;view.step(g);
  assert.equal(view.burps.length,1,'pop');
  assert.equal(view.effect('close',g.blobs[1],g,p),'TOO CLOSE IN SIZE');
  assert.equal(view.effect('spared',p,g,g.blobs[1]),undefined,'one at a time');
  view.t+=90;
  assert.equal(view.effect('spared',g.blobs[1],g,g.blobs[2]),undefined,'none of my business');
  assert.equal(view.effect('spared',p,g,g.blobs[1]),'STILL SAFE');
});
