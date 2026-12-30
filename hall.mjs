// Which race everybody is in and who won most today.
import {Room,SEATS} from './public/room.mjs';
import {Book} from './book.mjs';

// Names come from people.
export function plainName(name){
  const words=String(name??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 .:+!',_?-]/g,' ').replace(/\s+/g,' ').trim();
  return words.slice(0,12).trim().toUpperCase()||'GUEST';
}
export class Hall{
  constructor({report=()=>{},random=Math.random,most=24,busy=()=>false,book=new Book()}={}){
    Object.assign(this,{report,random,most,busy,book,rooms:new Set(),today:new Map(),day:0,list:[]});
  }
  // The fullest race with a free seat, so people meet.
  join(s,doodle){
    if(s.room)return;
    let best;
    for(const r of this.rooms){const n=r.people.length;if(n<SEATS&&(!best||n>best.people.length))best=r;}
    if(!best){
      if(this.rooms.size>=this.most||this.rooms.size&&this.busy())return s.send({t:'full'});
      best=new Room({random:this.random,book:this.book,report:this.report,win:g=>this.win(g),best:()=>this.list});
      this.rooms.add(best);
    }
    if(!best.join(s,doodle))s.send({t:'full'});
    if(!best.guests.size)this.rooms.delete(best);
  }
  leave(s){
    const {room}=s;
    if(!room)return;
    room.leave(s);
    if(!room.guests.size)this.rooms.delete(room);
  }
  win(s){
    if(!s.id)return;
    this.today.set(s.id,{name:s.name,n:(this.today.get(s.id)?.n||0)+1});
    this.rank();
  }
  rank(){this.list=[...this.today.values()].sort((a,b)=>b.n-a.n).slice(0,3).map(b=>[b.name,b.n]);}
  rename(id,name){
    const best=this.today.get(id);
    if(best){best.name=name;this.rank();}
    this.book.rename(id,name);
    for(const room of this.rooms)for(const s of room.guests)if(s.id===id){
      s.name=s.racer.name=name;
      room.all({t:'name',id:s.racer.id,name});
    }
  }
  get players(){let n=0;for(const r of this.rooms)n+=r.guests.size;return n;}
  tick(now){
    const day=Math.floor(Date.now()/864e5);
    if(day!==this.day){this.day=day;this.today.clear();this.list=[];}
    for(const r of this.rooms){
      try{r.run(now);}catch(err){
        console.error('Room closed:',err);
        for(const s of [...r.guests]){this.leave(s);s.send({t:'idle'});}
        this.rooms.delete(r);
      }
      if(!r.guests.size)this.rooms.delete(r);
    }
  }
}
