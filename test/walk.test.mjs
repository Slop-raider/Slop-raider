import test from 'node:test';
import assert from 'node:assert/strict';
import {daily,N,LIMIT,runner,gait,replay,advance,sample,record,bend,shift,spread,step,valid} from '../public/walk.mjs';
import {openPage} from '../tools/fakedom.mjs';

const c=daily('2026-12-31');
test('daily creatures, deterministic courses, solvable in both directions after a turn',()=>{
  const counts=new Set();
  for(let i=0;i<365;i++){
    const date=new Date(Date.UTC(2027,0,i+1)).toISOString().slice(0,10);
    const course=daily(date);
    assert.deepEqual(course,daily(date));
    counts.add(course.legs.length);
    const paths=course.legs.map((_,j)=>j===course.legs.length-1?step(1.05):null);
    assert.ok(valid(course,paths));
    const single=replay(course,{paths,face:1,turns:[]});
    assert.ok(single.done,date+' should be solvable with the sample step');
    const group=replay(course,{paths:spread(course,step(),0),face:-1,turns:[61]});
    assert.ok(group.done&&group.tick<single.tick);
  }
  assert.ok(counts.has(6)&&counts.size>2);
});
test('strokes, continuous seam, retiming, local edits, and input checks',()=>{
  const swipe=x=>record([[0,0,0],[x,0,710]],0);
  const p=swipe(-112), q=swipe(112);
  assert.equal(p.length,N);
  assert.deepEqual(sample(p,1),sample(p,0));
  assert.deepEqual(sample(shift(p,6),.5),sample(p,.375));
  const edited=bend(p,0,0,-30);
  assert.equal(edited[0][1],p[0][1]-30);
  assert.ok(edited.at(-1)[1]<p.at(-1)[1]);
  assert.deepEqual(edited[14],p[14]);
  assert.ok(gait(c,spread(c,p,0)).speed>0);
  assert.ok(gait(c,spread(c,q,0)).speed<0);
  const sent=spread(c,p,0);
  assert.ok(valid(c,sent));
  assert.ok(!valid(c,sent.slice(1)));
  for(const sample of [null,NaN,[0,66],[0,2.1],['0',1],[0,0,0],[0,-195]]){
    const paths=structuredClone(sent);
    paths[0][0]=sample;assert.ok(!valid(c,paths));
  }
});
test('short strides get stuck, cartwheels finish, replays match at every turn',()=>{
  const short=replay(c,{paths:spread(c,step(.19),0),face:1,turns:[]});
  assert.equal(short.tick,LIMIT);assert.ok(Math.abs(short.x-c.step)<.01);
  const paths=spread(c,step(1.38),0);
  const entry={paths,face:1,turns:[90,120]};
  const r=runner(c,paths);
  while(!r.done&&r.tick<LIMIT){
    if(entry.turns.includes(r.tick))r.face*=-1;
    advance(r);
  }
  assert.ok(r.done&&r.spin>6);
  assert.deepEqual(replay(c,entry),r);
});
test('phone pointer gestures, teaching while playing, scrub, phase, undo, reset and turn',async()=>{
  globalThis.WebSocket=class{};
  const page=openPage({width:390,height:844});
  const {probe}=await import('../public/app.mjs');
  const state=()=>probe.state;
  function point(id){
    const {hits,l}=state(),a=hits.find(v=>v.id===id);
    assert.ok(a,id);
    return [(a.x+a.w/2)*l.zoom,(a.y+a.h/2)*l.zoom];
  }
  let time=100;
  const pump=()=>{time+=50;for(const f of page.frames.splice(0))f(time);};
  function tap(id){page.tap(...point(id));pump();}
  function drag(id,dx,dy){
    const [x,y]=point(id);
    page.drag([[x,y],[x+dx,y+dy]]);
    pump();
  }
  for(const [w,h] of [[1440,820],[960,540],[320,568],[430,800],[390,844]]){
    Object.assign(window,{innerWidth:w,innerHeight:h});
    for(const f of page.listeners.resize)f();
    pump();
    for(const a of state().hits){
      assert.ok(a.x>=0&&a.x+a.w<=state().l.w,a.id);
      assert.ok(a.y>=0&&a.y+a.h<=state().l.h,a.id);
    }
  }
  tap('go');assert.equal(state().modal,'help');tap('close');
  drag('foot0',-50,-10);assert.ok(state().playing);
  const p=state().paths[0];
  const last=state().paths.length-1;
  drag('foot'+last,-65,0);assert.deepEqual(state().paths[0],p);
  const original=state().paths[last];
  tap('scrub');assert.ok(!state().playing);assert.ok(Math.abs(state().phase-.5)<.001);
  drag('foot'+last,0,-18);
  assert.notDeepEqual(state().paths[last],original);
  tap('undo');assert.deepEqual(state().paths[last],original);
  tap('right');assert.deepEqual(state().paths[last],shift(original,6));
  tap('copy');assert.ok(state().paths.every(Boolean));
  tap('turn');assert.equal(state().face,-1);
  tap('reset');assert.ok(!state().paths.some(Boolean));
  tap('undo');assert.ok(state().paths.every(Boolean));
  tap('go');assert.equal(state().view,'run');
  tap('turn');assert.equal(state().race[0].r.face,1);
  tap('teach');assert.equal(state().view,'teach');
  assert.equal(page.el('c').getContext().depth(),0);
  assert.ok(page.audio.starts>0);
});
