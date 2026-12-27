import test from 'node:test';
import assert from 'node:assert/strict';
import {Crowd} from '../tools/crowd.mjs';
import {tick,ranking,kinds,HOUSE,KING,DIRS} from '../public/world.mjs';

test('Eight players on good, slow and dropped lines play a whole round',()=>{
  const c=new Crowd(),lines=[{lag:15},{lag:40,jitter:20},{lag:60,jitter:30},{lag:100,jitter:80},{lag:200,jitter:150},{lag:350,jitter:300},{lag:80,jitter:30,fps:20},{lag:60}];
  const all=lines.map((l,i)=>c.person('p'+i,l)),slow=all[5],lost=all[7];
  for(const me of all)me.play();
  c.run(3600);
  assert.equal(c.hall.rooms.size,1);
  const [room]=c.hall.rooms;
  assert.ok(room.g.blobs.every(p=>p.kind==='player'));
  // Steering shows at once, whatever the line is like.
  const {p}=slow.round.g;
  slow.steer=()=>0;
  c.run(1000);
  const {x}=p;
  slow.steer=()=>1;
  c.run(120);
  assert.ok(p.x>x+.25*p.r);
  slow.steer=()=>1+DIRS/2;
  c.run(220);
  assert.ok(p.vx<0);
  slow.steer=c.people[1].steer;
  let looks=0,off=0,apart=0;
  const watch=()=>{
    if(room.g.time%60||room.g.over)return;
    for(const me of all)if(!me.lost&&me.round&&me.session.blob){
      const mine=me.round.g,theirs=me.session.blob;
      looks++;
      if(Math.abs(mine.p.r/theirs.r-1)>.12)off++;
      // Everyone sees everyone close to where they are.
      for(const b of mine.blobs)if(b!==mine.p&&Math.hypot(b.x-room.g.blobs[b.i].x,b.y-room.g.blobs[b.i].y)>8*b.r+2)apart++;
    }
  };
  c.run(50000,watch);
  // One line goes dead without a word. That player keeps the same world.
  const before={...lost.round.g.p};
  lost.cut();
  lost.alone=round=>tick(round.g,lost.steer(round.g));
  c.run(3000,watch);
  const {g}=lost.round;
  assert.ok(!g.guest&&g.blobs.length>=2&&g.blobs.slice(1).every(b=>b.kind==='computer'));
  assert.ok(g.p.m>before.m*.6&&Math.hypot(g.p.x-before.x,g.p.y-before.y)<before.r*60);
  assert.equal(all[0].round.g.blobs[g.blobs[0].i].kind,'computer');
  c.run(140000,()=>{watch();return !all.every(me=>me.round.g.over);});

  assert.ok(room.g.over);
  assert.ok(looks>300);
  assert.ok(off/looks<.06,off+' of '+looks+' sizes were off');
  assert.ok(apart/looks/7<.05,apart+' rivals were out of place');
  const order=ranking(room.g).map(p=>p.i);
  for(const me of all){
    const {g}=me.round;
    assert.equal(g.over,'moon');
    if(me===lost)continue;
    assert.equal(g.champ.i,room.g.champ.i,'one winner for all');
    assert.deepEqual(ranking(g).slice(0,3).map(p=>p.i),order.slice(0,3));
    assert.deepEqual(g.p.ate,room.g.blobs[g.p.i].ate);
    assert.ok(me.bytes/1024/180<30,Math.round(me.bytes/1024/180)+' KB/s');
  }
  // Rewards follow what the server saw, once for each step.
  for(const me of all){
    const mine=c.reports.filter(r=>r[0]===me.id).map(r=>r[1]),blob=room.g.blobs[me.round.g.p.i];
    assert.deepEqual(mine,[...new Set(mine)]);
    if(me===lost)continue;
    assert.equal(mine.includes(HOUSE)||mine.at(-1)>HOUSE,blob.bit||me.session.own>kinds[HOUSE].r**2);
    // They were all in from the start, so whoever got that big has earned it.
    if(blob.top>9.1)assert.ok(mine.at(-1)>=HOUSE);
    assert.equal(mine.includes(KING),blob.bit);
  }
  const bitten=room.g.blobs.filter(p=>p.bit);
  assert.ok(bitten.length>=2,'more than one bite of the King');
  assert.ok(c.hall.replays.size>=6,'runs to fill later rounds with');
});
