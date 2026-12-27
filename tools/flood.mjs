// A busy minute: 120 people press Play while real rooms run, in simulated time. They steer
// by looking at the server's world, so that all of the work measured here is the server's.
import assert from 'node:assert/strict';
import {Hall,STAY,left} from '../rooms.mjs';
import {dice} from './crowd.mjs';
import {pilot} from '../public/pilot.mjs';
import {SEATS} from '../public/world.mjs';

export const PEOPLE=120;
const TICK=1000/60;
export function flood(seconds,options,look=()=>{}){
  const random=dice(3),hall=new Hall({random,...options}),start=Date.UTC(2026,11,27,12);
  let now=start,busy=0,ticks=0,worst=0;
  const all=Array.from({length:PEOPLE},(_,i)=>{
    const me={id:'p'+i,name:'P'+i,at:start+random()*60000,bytes:0,got:{},steer:pilot({pace:15,wobble:4,random}),seq:0,rounds:0,
      backlog:()=>0,send(m){
        me.bytes+=JSON.stringify(m).length;
        if(m.t in me.got||typeof m.t==='string')me.got[m.t]=(me.got[m.t]||0)+1;
        if(m.t==='wait')me.promise=now+m.left*1000;
        if(m.t==='watch')me.watched=true;
        if(m.t==='start'){me.seq=0;me.rounds++;me.entered??=now;me.size=me.blob.r;me.place=me.room;}
      }};
    return me;
  });
  while(now<start+seconds*1000){
    now+=TICK;
    for(const me of all)if(me.room){
      const list=[me.seq+1,me.steer(me.room.g,me.blob)];
      me.seq++;
      hall.input(me,list);
    }else if(now>=me.at&&!hall.has(me)){
      // Pressing Play, again and again.
      const owners=new Map([...hall.rooms].flatMap(r=>r.players.map(s=>[s.blob,s]))),room=hall.find(1);
      me.pressed??=now;
      hall.play(me,now);
      if(me.room){
        assert.ok(!owners.has(me.blob),'a player\'s blob was taken');
        if(room){assert.equal(me.room,room);assert.ok(left(room.g)>=STAY);}
      }
      me.at=now+500;
    }
    const t=performance.now();
    hall.tick(now);
    const ms=performance.now()-t;
    busy+=ms;ticks++;worst=Math.max(worst,ms);
    look(hall,all,now);
  }
  return {hall,all,start,busy:busy/ticks/TICK,worst};
}
export const sane=(hall)=>{
  for(const {players,g} of hall.rooms){
    assert.ok(players.length<=SEATS);
    assert.equal(new Set(players.map(s=>s.blob)).size,players.length);
    assert.ok(players.every(s=>s.blob.kind==='player')&&g.blobs.filter(p=>p.kind==='player').length===players.length);
  }
};
