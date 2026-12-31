import test from 'node:test';
import assert from 'node:assert/strict';
import { templates,names,judge,valid,route,ride,SECONDS } from '../public/stage.mjs';

for (const [id,name] of names.entries()){
  test(name+' can be traced and is graded on coverage and precision',()=>{
    const lines=templates[id].map(l=>l.map(Math.round));
    assert.ok(valid(lines));
    assert.equal(judge(id,lines).score,100);
    assert.ok(judge(id,lines.slice(0,1)).score<90);
    const messy=judge(id,[...lines,[-179,113,-183,-129]]);
    assert.equal(messy.coverage,100);
    assert.ok(messy.clean<100&&messy.score<100&&messy.score>50);
    const point=lines[0].slice(0,2);
    assert.equal(judge(id,[point]).coverage,judge(id,Array(100).fill(point)).coverage);
    assert.equal(judge(id,[]).score,0);
  });
}
test('stroke bounds, counts, length and coordinate validation',()=>{
  for(const lines of [1, [1],[[]],[[0]],[[1,NaN]],[[1,1.1]],[[1,141]],[[223,1]],[[0,'1']],Array(401).fill([1,1]),[Array(9000).fill(1)],[Array(90).fill([210,0,-210,0]).flat()]])assert.equal(valid(lines),false);
  assert.ok(valid([[-222,-140,222,140]]));
});
test('all events have at least half a second of warning, no overlaps, two three-second tunnels',()=>{
  for(let i=0;i<100;i++){
    const events=route(i*1324829);
    assert.deepEqual(events,route(i*1324829));
    let end=0;
    for(const e of events){
      assert.ok(e.at-.75>end);
      const before=ride(events,e.at-.5);
      assert.equal(before.event,e);assert.ok(before.warn&&!before.dark&&!before.dx&&!before.dy);
      const during=ride(events,e.at+e.duration*.2);
      assert.equal(during.event,e);assert.ok(!during.warn);
      assert.equal(during.dark,e.type==='tunnel');
      if(e.type==='curve')assert.ok(during.tilt*during.dx>0);
      if(e.type==='joint')assert.ok(Math.abs(during.dx)>25);
      if(e.type==='brake')assert.ok(during.dy<-40);
      end=e.at+e.duration;
      assert.ok(!ride(events,end).event);
    }
    assert.ok(end<SECONDS);
    assert.deepEqual(events.filter(e=>e.type==='tunnel').map(e=>e.duration),[3,3]);
  }
})
