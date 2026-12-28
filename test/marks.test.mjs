import test from 'node:test';
import assert from 'node:assert/strict';
import {create,tick,shelter,SPARED,POWER,GLOB} from '../public/world.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';
import {form} from '../public/models.mjs';

const place=(b,x,r,o)=>Object.assign(b,{x,y:0,r,m:r*r,top:r,vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,...o});
// Two blobs on an empty stage. The first one walks east, into the other.
function duel(r,s,o={},mine={}){
  const g=create(5,[{seat:0},{seat:4}]),heard=[];
  g.things=[];g.live.clear();g.plans={size:0,get:()=>[]};
  place(g.blobs[0],0,r,mine);place(g.blobs[1],(r+s)*1.2,s,o);
  g.go=(n,k=1)=>{for(let i=0;i<n;i++)tick(g,k,(type,a,b)=>heard.push([type,a?.i,b?.i]));return heard;};
  return g;
}
test('Rivals of any size bounce softly when they touch, and it costs nobody anything',()=>{
  for(const [r,s,o] of [[5,4.8],[5,3],[3,5],[5,1],[1,5],[20,2],[2,20],[5,3,{spared:SPARED}],[5,3,{safe:120}],[5,3,{powers:{mirror:POWER}}]]){
    const g=duel(r,s,o),[a,b]=g.blobs,from=b.x,name=r+' '+s+' '+JSON.stringify(o);
    let back=0;
    for(let i=0;i<90;i++){g.go(1);back=Math.min(back,a.vx/a.r);}
    const heard=g.go(0);
    assert.ok(heard.length>=1&&heard.length<=3&&heard.every(e=>e[0]==='bump'),name+' '+heard);
    if(r<=s*1.12)assert.ok(back<-.01,name+' back a bit');
    assert.ok(back>-.2,name+' but softly '+back);
    assert.ok(b.x>from,name+' and the other too');
    assert.deepEqual([a.m,b.m,a.hits,b.hits,a.hp,b.hp],[r*r,s*s,0,0,100,100],name);
    assert.ok(!g.things.some(t=>t.kind===GLOB));
    // Nobody ends up inside of the other, or gets flung away.
    const gap=(b.x-a.x)/(r+s);
    assert.ok(gap>.45&&gap<2,name+' gap '+gap);
  }
  const still=duel(5,4.8);
  still.blobs[1].x=8;
  assert.equal(still.go(60,0).length,0,'not without coming closer');
  // Right on top of each other after a leap: they slide apart.
  const pile=duel(6,2);
  pile.blobs[1].x=0;pile.go(90,0);
  assert.ok(Math.hypot(pile.blobs[1].x-pile.blobs[0].x,pile.blobs[1].y-pile.blobs[0].y)>.75*8);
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
  const told=me=>me.events.filter(e=>e[0]==='bump').map(e=>[e[1].i,e[2].i]);
  assert.deepEqual(told(all[0])[0],[p.i,q.i]);
  assert.deepEqual(told(all[1])[0],[p.i,q.i]);
  assert.equal(told(all[2]).length,0);
  c.run(7000);
  assert.equal(shelter(all[2].round.g.blobs[q.i]),0,'and it ends');
});
test('Rivals look the same whatever their size, a bubble shrinks and pops, and a bump needs no words',async t=>{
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
    view.scene.put=function(model,...n){if(model===form.shell())bubbles.push(n[3]);if(model.r===11.6)bodies.push([model,n[4].line||0]);return put.call(this,model,...n);};
    view.draw(ui);
    delete ctx.drawImage;delete view.scene.put;
    return {mine:seen.filter(([w,h])=>w===30&&h===30).map(s=>s[2]),bubbles,bodies};
  };
  // Smaller, about as big and bigger than me: nothing about them tells.
  for(const r of [2,4,5,9]){
    g.blobs[1].r=r;
    const calm=drawn();
    assert.deepEqual([calm.mine.length,calm.bubbles.length],[0,0]);
    assert.deepEqual(calm.bodies,[1,2,3,4].map(i=>[form.body(i),0]));
  }
  g.blobs[1].r=4;
  g.blobs.slice(1).forEach(b=>b.spared=SPARED);
  p.spared=SPARED;
  const full=drawn();
  assert.equal(full.bubbles.length,4);assert.equal(full.mine.length,1);
  p.spared=100;g.blobs[1].spared=100;
  const late=drawn();
  assert.ok(late.bubbles[0]<full.bubbles[0]*.8&&late.mine[0]<full.mine[0]);
  view.step(g);view.burps=[];
  p.spared=0;view.step(g);
  assert.equal(view.burps.length,1,'pop');
  // A bump is felt and heard, but nothing is written down. A shot at a bubble says why, now and then.
  view.pops=[];
  const {bounce}=view;
  view.effect('bump',g.blobs[1],g,g.blobs[2]);
  assert.equal(view.bounce,bounce,'none of my business');
  view.effect('bump',p,g,g.blobs[1]);view.effect('bump',g.blobs[1],g,p);
  assert.ok(view.bounce<bounce);
  assert.equal(view.pops.length,0);
  const s={by:p,x:30,y:0,z:3,r:1},b=g.blobs[1];
  view.effect('block',p,g,b,s);view.effect('block',p,g,b,s);
  assert.deepEqual(view.pops.map(o=>o.words),['STILL SAFE']);
});
