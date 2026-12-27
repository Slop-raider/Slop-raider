// Simulated players on simulated lines, in simulated time: real rooms on one end, the
// real player's side on the other, and messages that take a while in between.
import {Hall} from '../rooms.mjs';
import {Round} from '../public/link.mjs';
import {pilot} from '../public/pilot.mjs';

export const dice=seed=>()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
export class Crowd{
  constructor({random=dice(7),...options}={}){
    this.now=Date.UTC(2026,11,26,12);this.random=random;this.reports=[];this.people=[];
    this.hall=new Hall({random,report:s=>this.reports.push([s.id,s.level]),...options});
  }
  // lag and jitter are one way, in ms. fps: how often a slow phone gets around to it.
  person(id,{lag=0,jitter=0,fps=60,skill={}}={}){
    const {hall,random}=this,crowd=this,me={id,lag,jitter,fps,skill,inbox:[],outbox:[],got:[],events:[],bytes:0,gaps:[],round:null,lost:false,ticks:0,
      session:{id,name:id.toUpperCase(),send:m=>post(me.inbox,m,true),backlog:()=>0},
      play(join){hall.play(me.session,crowd.now,join);},
      cut(){me.lost=true;me.inbox=[];hall.drop(me.session,crowd.now);me.round?.alone(()=>pilot({pace:20}));}};
    // Lines keep order: nothing arrives before what was sent earlier.
    const post=(box,m,down)=>{
      const text=JSON.stringify(m);
      if(down)me.bytes+=text.length;
      box.push({at:Math.max(box.at(-1)?.at||0,crowd.now+me.lag+random()*me.jitter),text});
    };
    me.post=m=>post(me.outbox,m);
    this.people.push(me);
    return me;
  }
  read(me){
    const {hall,now}=this;
    while(me.inbox[0]?.at<=now){
      const m=JSON.parse(me.inbox.shift().text);
      if(m.t==='start'){
        me.round=new Round(m,k=>{if(!me.lost)me.post(k);},(...e)=>me.events.push(e));
        me.view=null;
        me.ticks=0;me.began=now;
        me.steer=pilot({pace:9,random:this.random,...me.skill});
      }else if(m.t==='watch')me.view=new Round(m,()=>{},()=>{},true);
      else if(m.b&&!m.p){me.view?.apply(m);me.seen=(me.seen||0)+1;}
      else if(m.p){
        me.round?.apply(m);
        me.gaps.push(me.round?.gap||0);
      }else me.got.push(m);
    }
    while(me.outbox[0]?.at<=now){
      const m=JSON.parse(me.outbox.shift().text);
      if(!me.lost)hall.input(me.session,m);
    }
  }
  // Let `ms` go by. `watch` looks on after every sixtieth of a second.
  run(ms,watch){
    const end=this.now+ms;
    while(this.now<end){
      this.now+=1000/60;
      this.hall.tick(this.now);
      for(const me of this.people){
        this.read(me);
        const {round}=me;
        if(me.view&&!me.view.g.over)me.view.step();
        if(!round||round.g.over)continue;
        const due=Math.floor((this.now-me.began)*.06)-me.ticks;
        if(due<60/me.fps)continue;
        for(let i=0;i<due;i++){me.ticks++;if(me.lost)me.alone?.(round);else round.step(me.steer(round.g));}
      }
      if(watch?.()===false)return;
    }
  }
}
