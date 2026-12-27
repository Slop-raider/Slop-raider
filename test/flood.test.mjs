import test from 'node:test';
import assert from 'node:assert/strict';
import {flood,sane,PEOPLE} from '../tools/flood.mjs';
import {SEATS} from '../public/world.mjs';

test('120 people within a minute are all in a real round at once, and the server keeps up',t=>{
  let most=0;
  const {hall,all,busy}=flood(75,{},hall=>{most=Math.max(most,hall.rooms.size);sane(hall);});
  for(const me of all){
    assert.equal(me.entered,me.pressed,'in at once');
    assert.ok(!me.got.wait&&!me.got.watch&&!me.got.full,'nobody had to wait');
  }
  assert.ok(most<=PEOPLE/SEATS+1,most+' rounds: spots are filled before a new one starts');
  const sizes=all.map(me=>me.size).sort((a,b)=>a-b);
  t.diagnostic(most+' rounds, busy '+Math.round(busy*100)+'% of a core, median size on joining '+sizes[60].toFixed(1)+', '+
    Math.round(Math.max(...all.map(me=>me.bytes))/1024/75)+' KB/s at most');
  assert.ok(busy<.85,'a tick takes '+busy);
  assert.ok(hall.line.size===0);
});
