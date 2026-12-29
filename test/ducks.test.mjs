import test from 'node:test';
import assert from 'node:assert/strict';
import {Parade} from '../public/ducks.mjs';
import {play} from '../public/sound.mjs';
import {at} from '../public/world.mjs';
import {TILT} from '../public/view.mjs';
import {open} from '../tools/page.mjs';

test('one quack per trip, a single straggler, and at most eight ducks on the actual bends',t=>{
  const quack=t.mock.method(play,'quack');
  const line=new Parade(),p={sd:0,trip:1};
  const follow=(path,time,calm=false)=>line.follow(path,p,time,.1,TILT,calm,24);
  follow(null,0);
  assert.equal(line.birds.length,0);
  follow([[1,1],[1,1]],1);
  assert.equal(line.birds.length,1);
  assert.ok(line.birds[0].bucket);
  const path=[[0,0],[30,0],[30,10]],copy=structuredClone(path);
  follow(path,2);
  assert.equal(line.birds.length,8);
  assert.deepEqual(line.birds.filter(b=>b.bucket),[line.birds.at(-1)]);
  assert.ok(line.birds[0].x>30&&line.birds[0].y>0);
  assert.ok(line.birds.at(-1).y<0);
  const gaps=line.birds.slice(1).map((b,i)=>line.birds[i].x-b.x);
  assert.ok(gaps.at(-1)>gaps.at(-2));
  follow(path,3.7);
  assert.deepEqual(line.birds.filter(b=>b.trip>0),[line.birds.at(-1)]);
  follow(path,3.7,true);
  assert.ok(line.birds.every(b=>!b.trip&&!b.step));
  assert.deepEqual(path,copy);
  assert.equal(quack.mock.callCount(),1);
  p.trip++;
  follow([[2,3],[2.1,3]],4);
  assert.equal(line.birds.length,1);
  assert.equal(quack.mock.callCount(),2);
});

test('looping dives into new land in order, and a cut on the next trip brings everyone back unharmed',async t=>{
  const cheer=t.mock.method(play,'cheer'),plop=t.mock.method(play,'plop');
  let seed=199;
  const page=await open({width:390,height:844,random:()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296});
  t.after(()=>page.close());
  await page.run(95);
  assert.equal(page.view.parade.birds.length,0);
  await page.join();
  const [arena]=page.hall.arenas,me=arena.people[0].blob;
  me.spared=1e9;
  const line=page.view.parade,original=page.ui.island.owner.slice();
  for(const key of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){
    page.key(key);
    await page.run(80);
    page.key(key,'keyup');
    if(key==='ArrowLeft')assert.equal(line.birds.length,8);
  }
  assert.equal(cheer.mock.callCount(),1);
  assert.equal(line.birds.length,0);
  assert.equal(line.divers.length,8);
  line.divers.forEach(({tx,ty,at:time},i)=>{
    const cell=at(tx,ty);
    assert.notEqual(original[cell],me.id);
    assert.equal(page.ui.island.owner[cell],me.id);
    if(i)assert.ok(time>line.divers[i-1].at);
  });
  await page.run(110);
  assert.equal(plop.mock.callCount(),8);
  assert.equal(line.divers.length,0);
  const count=line.birds.length;
  assert.ok(count>0);
  arena.world.splat(me,null,'cut');
  await page.run(100);
  assert.equal(page.ui.mode,'over');
  assert.equal(page.ui.survivors,count);
  assert.equal(line.birds.length,0);
  assert.equal(cheer.mock.callCount(),1);
  assert.equal(plop.mock.callCount(),8);
  await page.join('again');
  assert.equal(page.view.parade.birds.length,0);
  assert.equal(page.view.parade.divers.length,0);
});
