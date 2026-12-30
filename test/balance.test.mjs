import test from 'node:test';
import assert from 'node:assert/strict';
import {Room} from '../public/room.mjs';
import {dice} from '../public/track.mjs';
test('computer racers finish, are not all the same, and leave room to win',()=>{
  const winners=[],all=[];
  for(let seed=1;seed<=20;seed++){
    const room=new Room({random:dice(seed)});
    while(room.phase!=='rest'&&room.time<200)room.step();
    const t=room.racers.map(r=>r.done);
    assert.ok(t.every(v=>v>0),'everybody gets there');
    winners.push(Math.min(...t));all.push(Math.max(...t)-Math.min(...t));
  }
  winners.sort((a,b)=>a-b);all.sort((a,b)=>a-b);
  assert.ok(winners[10]>41&&winners[10]<56,'median winner '+winners[10]);
  assert.ok(all[10]>4,'spread '+all[10]);
});
