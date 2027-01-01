import test from 'node:test';
import assert from 'node:assert/strict';
import { game, act, time, hint } from '../public/sim.mjs';
import { Chronicle, valid } from '../chronicle.mjs';

function run(day,...inputs) {
  const town=game(day);
  for (const op of inputs) act(town,op);
  return town;
}
test('normal day, stops, rewinds and midnight',()=>{
  const s=run(1,8,-239);
  assert.equal(time(s.m),'9:00 AM');
  assert.equal(s.bald,false);
  act(s,-1);assert.equal(s.bald,true);
  act(s,[-80]);assert.equal(time(s.m),'8:50 AM');
  act(s,7200);assert.equal(s.done,'');
  act(s,80);assert.equal(time(s.m),'12:00 AM');
  assert.equal(s.done,'midnight');
  act(s,[-8]);assert.equal(s.m,1440);
  assert.ok(!run(1,-150,8,-100).bald);
});
test('postman can miss, rewind, chime, meet and finish',()=>{
  const s=run(1,800,'bell');
  assert.match(hint(s),/Rewind/);
  act(s,[-312]);act(s,-75);act(s,'bell');
  assert.equal(s.stage,1);
  act(s,279);assert.ok(!s.won);
  act(s,1);assert.ok(s.won);
  act(s,'skip');assert.equal(s.done,'midnight');
  assert.equal(run(1,'skip').m,539);
});
test('thief needs a chime and a rewind before one',()=>{
  assert.equal(run(2,1560,[-150]).won,false);
  assert.equal(run(2,1560,'bell',400,[-600]).won,false);
  assert.ok(run(2,1560,'bell',[-150]).won);
});
test('ice cream must be chilled then rushed to Grandma',()=>{
  assert.ok(!run(3,2528,-119,[480]).won);
  assert.ok(!run(3,2528,-120,241,[480]).won);
  assert.ok(run(3,2528,-120,100,[400]).won);
});
test('repairman climbs, takes lunch and eventually replaces you',()=>{
  const s=game(1);
  for(let i=0;i<12;i++){act(s,[480]);act(s,[-480]);}
  assert.equal(s.trust,0);
  act(s,-600);assert.equal(s.climb,600);
  act(s,[1448]);act(s,-600);assert.equal(s.climb,300);
  act(s,[480]);act(s,-780);assert.equal(s.done,'repaired');
});
test('server validates commands, ignores claimed results, deduplicates replay and concurrent finishes',()=>{
  const rewards=[];
  const book=new Chronicle(null,()=>{},(...m)=>rewards.push(m));
  const c={id:'a',name:'A',send(){}},d={...c,id:'b'};
  for(const op of [0,{},null,[481],-3601,1.3,'win'])assert.equal(valid(op),false);
  const m={t:'play',day:1,key:'time-1234',ops:[488,'bell',280,-240],offset:0};
  book.hear(c,{...m,ops:['win'],won:true});assert.equal(c.run.offset,0);
  book.hear(c,m);book.hear(d,m);
  const finish={...m,offset:4,ops:['skip']};
  book.hear(c,finish);book.hear(d,finish);book.hear(c,m);
  assert.equal(book.data.count,1);
  assert.equal(rewards.filter(a=>a[1]==='grant-vote').length,1);
  assert.equal(rewards.filter(a=>a[1]==='grant-proposal').length,1);
});
