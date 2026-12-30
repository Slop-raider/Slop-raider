import test from 'node:test';
import assert from 'node:assert/strict';
import {Track,plan,dice,KINDS,NEED} from '../public/track.mjs';
import {Runner,STEP,HUB} from '../public/runner.mjs';
import {legs,cleanLine,LINES,REACH,LEAST,GRID,INK} from '../public/legs.mjs';
import {cleanHill,passable} from '../public/room.mjs';

const hill=i=>i>5&&i<18?50:0;
function ride(line,kind,seed=1,most=30){
  const t=new Track({seed,kinds:[kind],hills:[{h:cleanHill(Array.from({length:25},(_,i)=>hill(i)))}]}),r=new Runner(3,1);
  r.wear(legs(line));
  let time=0;
  while(r.x<t.finish&&time<most){
    r.step(t);time+=STEP;
    assert.ok(Number.isFinite(r.x+r.y+r.a+r.w));
    assert.ok(r.y>t.height(r.x)-.1,kind+' lets nobody sink');
  }
  return r.x<t.finish?Infinity:time;
}
test('for every kind of ground the advised legs get you over it',()=>{
  for(const kind of KINDS)for(const seed of [1,2,3])assert.ok(ride(LINES[NEED[kind]](),kind,seed)<16,kind+' '+seed);
});
test('what you draw matters',()=>{
  const {wheel,spikes,small}=LINES;
  assert.ok(ride(wheel(),'run')<ride(small(),'run')*.7,'big is fast');
  assert.ok(ride(wheel(),'run')<ride(spikes(),'run')*.8,'round is fast');
  assert.equal(ride(wheel(),'tunnel'),Infinity);assert.equal(ride(spikes(),'tunnel'),Infinity);
  for(const seed of [1,2,3])assert.ok(ride(wheel(),'cliff',seed)>ride(spikes(),'cliff',seed)*1.8,'a wheel slips on a wall');
  assert.ok(ride(spikes(),'pool')<ride(wheel(),'pool')*.75,'a wheel slices water');
  assert.ok(ride(wheel(),'slide')<ride(spikes(),'slide')*.6);
});
test('without legs nobody goes anywhere',()=>{
  const t=new Track({kinds:['run']}),r=new Runner(1,HUB+.01);
  for(let i=0;i<1200;i++)r.step(t);
  assert.ok(Math.abs(r.x-1)<.5);
});
test('the same numbers make the same track',()=>{
  const p=plan(dice(3),[{h:Array(25).fill(20),n:'A',c:1}]),a=new Track(p),b=new Track(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(a.X,b.X);assert.deepEqual(a.Y,b.Y);
  assert.equal(a.sections.filter(s=>s.kind==='hill').length,1);
  for(const kind of ['stairs','tunnel','pool'])assert.ok(p.kinds.includes(kind));
  a.X.reduce((x,y)=>{assert.ok(y>x);return y;});
});
test('lines from the wire are checked, kept in reach and out of endless ink',()=>{
  for(const bad of [null,{},[1],[1,2,3],[1.5,2],['a',1],[NaN,1],[5000,1],Array(500).fill(1)])assert.equal(cleanLine(bad),null);
  const far=cleanLine([0,0,1000,1000]);
  assert.ok(Math.hypot(far[2],far[3])<=REACH*GRID+1);
  const long=cleanLine(Array.from({length:120},(_,i)=>[i%2?90:-90,0]).flat());
  assert.ok(long.length/2<=INK/3.6+2);
  assert.ok(legs([1,1]).far>=LEAST-.01);assert.ok(legs([20,20]).far>=LEAST-.01,'a dot becomes a stump that touches the ground');
  assert.ok(legs(LINES.wheel()).spoke&&!legs(LINES.spikes()).spoke);
});
test('any drawn hill can be crossed, and a gentle one stays as it was',()=>{
  const r=dice(9),shapes=[i=>i>10&&i<16?100:0,i=>i%2?90:10,i=>i%4<2?100:0,i=>100,...Array.from({length:6},()=>()=>Math.floor(r()*101))];
  for(const f of shapes)assert.ok(passable(cleanHill(Array.from({length:25},(_,i)=>f(i)))));
  const soft=Array.from({length:25},(_,i)=>Math.round(Math.sin(i/24*Math.PI)*45));
  assert.deepEqual(cleanHill(soft),soft);
  for(const bad of [null,[],Array(25).fill(0),Array(24).fill(50),Array(25).fill(-1),Array(25).fill(50.5),Array(25).fill('9')])assert.equal(cleanHill(bad),null);
});
