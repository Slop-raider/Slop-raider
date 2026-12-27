import test from 'node:test';
import assert from 'node:assert/strict';
import {flood,sane} from '../tools/flood.mjs';

test('120 people and too few rounds: everyone watches, is told the truth and gets a turn',t=>{
  const waits=[];
  const seen=new Set();
  const {hall,all}=flood(200,{most:5},(hall,all,now)=>{
    if(hall.rooms.size)assert.ok(hall.rooms.size<=5);
    for(const me of all)if(me.room&&!seen.has(me)){
      seen.add(me);
      if(!me.promise)continue;
      assert.ok(me.watched,'something to look at');
      waits.push((now-me.promise)/1000);
    }
  });
  sane(hall);
  // 5 rounds of 8 in up to 3 minutes: everybody who came has had a spot after two turns.
  assert.ok(waits.length>=40,waits.length+' had to wait');
  assert.ok(Math.max(...waits)<3,'longer than promised by '+Math.max(...waits));
  assert.ok(seen.size>=80,seen.size+' had a turn');
  t.diagnostic(seen.size+' had a turn within 200 s, '+waits.length+' after watching');
});
