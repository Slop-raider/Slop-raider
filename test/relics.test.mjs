import test from 'node:test';
import assert from 'node:assert/strict';
import {relics,order,tiltOf,HEALTH,POWER,RELIC} from '../public/world.mjs';
import {coatColors,suits,form} from '../public/models.mjs';
import {Crowd} from '../tools/crowd.mjs';
import {open} from '../tools/browser.mjs';

const place=(b,x,r,o)=>Object.assign(b,{x,y:0,r,m:r*r,top:r,vx:0,vy:0,safe:0,spared:0,relicAt:1e9,near:null,...o});
test('A relic has one shape and one colour in the world, on the radar, by a name and in my hand',async t=>{
  for(const id in relics)assert.equal(coatColors[suits[id]][1],relics[id].color);
  for(const touch of [false,true]){
    const page=await open({touch,width:touch?390:1280,height:touch?844:720});
    t.after(page.close);
    page.click('start');await page.settle();
    for(let i=0;i<400&&page.ui.mode==='wait';i++)await page.pass(1);
    const {ui,view}=page,badge=view.badge,put=view.scene.put,hold=view.scene.hold;
    let badges=[],models=[];
    view.badge=function(id,...rest){badges.push(id);return badge.call(this,id,...rest);};
    view.scene.put=function(model,...rest){models.push(model);return put.call(this,model,...rest);};
    view.scene.hold=function(model,...rest){models.push(model);return hold.call(this,model,...rest);};
    page.net.silent=true;
    for(const id in relics){
      const {g}=ui,p=g.p,[b]=g.blobs.filter(b=>b!==p);
      g.things=g.things.filter(t=>t.kind!==RELIC);
      for(const o of g.blobs)o.powers={};
      Object.assign(b,{x:p.x+Math.cos(ui.yaw)*5*p.r,y:p.y+Math.sin(ui.yaw)*5*p.r,powers:{[id]:POWER}});
      badges=[];models=[];page.draw();
      // Only the rival has it: by its name, and nothing in my own hand.
      assert.deepEqual(badges,[id]);
      assert.ok(models.includes(form.gun(8))&&!models.includes(form.gun(suits[id])));
      p.powers={[id]:POWER};b.powers={};
      badges=[];models=[];page.draw();
      assert.deepEqual(badges,[id],'with my health');
      assert.ok(models.includes(form.gun(suits[id])));
      p.powers={};
      view.effect('relic',{kind:RELIC,relic:id},g,p);
      assert.deepEqual([view.banner.head,view.banner.line,view.banner.color],[relics[id].label,undefined,'#'+relics[id].color]);
      page.draw();
    }
  }
});
test('Over the line: every relic arrives as itself, and a shot that bounces off is heard',()=>{
  const c=new Crowd(),[a,b]=['a','b'].map(id=>c.person(id));
  a.play();b.play();c.run(300);
  const {g}=a.session.room,[p,q]=[a,b].map(me=>me.session.blob);
  g.things=[];g.plans={size:0,get:()=>[]};
  g.blobs.forEach((b,i)=>{place(b,3000+i*300,3);b.brain&&=()=>0;});
  for(const me of [a,b])me.steer=()=>0;
  place(p,0,5);place(q,40,3);
  for(const id in relics){
    q.powers={[id]:POWER};c.run(300);
    assert.deepEqual(Object.keys(b.round.g.p.powers),[id]);
    assert.deepEqual(Object.keys(a.round.g.blobs[q.i].powers),[id]);
  }
  const heard=[],{emit}=b.round;
  b.round.emit=(type,x,who,s)=>{heard.push(type+(who?.i??''));emit(type,x,who,s);};
  q.powers={mirror:POWER};place(q,20,3);a.steer=()=>order(0,0,tiltOf(Math.atan2(2-1.15*5,20)),true);
  c.run(2000);
  assert.ok(heard.includes('clang'+q.i)&&!heard.includes('sting'+q.i),heard.join());
  assert.ok(p.hp<HEALTH,'and it comes home');
  assert.equal(q.hp,HEALTH);
  assert.equal(q.hits,0);
});
