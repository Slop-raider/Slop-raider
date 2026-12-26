// Who plays with whom. No sockets in here: a player is anything with send() and backlog().
import {create,drive,advance,KING,SEATS,DIRS,validInput} from './public/world.mjs';
import {pilot,computers,temper} from './public/pilot.mjs';
import {pack,EVERY} from './public/link.mjs';

export const GATHER=3600; // How long a round waits for others, in ms.
const TICK=1000/60, SAMPLE=12;

// Names come from people, and the game's letters are few.
export function plainName(name){
  const words=String(name??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 .:+!',_?-]/g,' ').replace(/\s+/g,' ').trim();
  return words.slice(0,12).trim().toUpperCase()||'GUEST';
}
export function seedOf(day){
  let h=Math.imul(day+1,0x9e3779b1);
  h=Math.imul(h^h>>>15,0x85ebca6b);
  h=Math.imul(h^h>>>13,0xc2b2ae35);
  return (h^h>>>16)>>>0;
}

// Drives a blob along a real run from earlier today, until somebody comes close.
export function follow(track,random=Math.random){
  const wits=pilot({pace:14,fear:1,sight:7,wobble:3,random});
  let at=1,alert=0;
  return (g,p)=>{
    const now=Math.min(track.length-1,Math.floor(g.time/SAMPLE));
    // Grow like the run did. A bite taken out of it is made up for slowly.
    const want=track[now][2]**2;
    if(p.m<want){p.m+=(want-p.m)*.004;p.r=Math.sqrt(p.m);p.top=Math.max(p.top,p.r);}
    for(const b of g.blobs)if(b!==p&&b.kind==='player'){
      const reach=5.5*Math.max(p.r,b.r);
      if(Math.abs(b.x-p.x)<reach&&Math.abs(b.y-p.y)<reach)alert=g.time+90;
    }
    if(alert>g.time||g.king&&!p.bit&&g.king.r<p.r)return wits(g,p);
    while(at<track.length-1&&(at<now-25||Math.hypot(track[at][0]-p.x,track[at][1]-p.y)<p.r*1.5))at++;
    const [x,y]=track[at];
    // Lost the trail by a lot, or it has ended: fend for yourself.
    if(at>=track.length-1||Math.hypot(x-p.x,y-p.y)>40*p.r)return wits(g,p);
    return 1+(Math.round(Math.atan2(y-p.y,x-p.x)*DIRS/(2*Math.PI))+DIRS)%DIRS;
  };
}

class Room{
  constructor(hall,players,now){
    const {random}=hall,seats=Array.from({length:SEATS},(_,i)=>i),crew=[];
    const claim=want=>seats.splice(Math.max(0,seats.indexOf(want)),1)[0];
    Object.assign(this,{hall,players,started:now,ticks:0,tracks:new Map()});
    for(const s of players)crew.push({name:s.name,kind:'player',seat:claim(seats[Math.floor(random()*seats.length)])});
    // Empty spots go to earlier runs of other people first, then to the computer.
    const here=new Set(players.map(s=>s.id)),runs=[...hall.replays.values()].filter(r=>!here.has(r.id)).sort(()=>random()-.5).slice(0,seats.length);
    for(const r of runs)crew.push({name:r.name,kind:'replay',seat:claim(r.seat)});
    for(const c of computers(SEATS-crew.length,random))crew.push({...c,seat:claim(seats[0])});
    this.g=create(hall.seed(now),crew);
    this.g.dice=Math.floor(random()*4294967296);
    this.g.blobs.forEach((p,i)=>{
      const s=players[i];
      if(s){
        Object.assign(s,{room:this,blob:p,queue:[],ack:0,known:new Set(),news:[],heard:0,quiet:0,steps:0,level:0});
        if(s.id)hall.report(s);
        s.send({t:'start',seed:this.g.seed,you:i,crew});
        this.tracks.set(s,[[p.x,p.y,p.r]]);
      }else p.brain=p.kind==='replay'?follow(runs[i-players.length].track,random):temper(random);
    });
  }
  tell(...e){for(const s of this.players)s.news.push(e);}
  emit=(type,x,p)=>{
    const {g}=this;
    switch(type){
      case 'eat':return this.tell('eat',x.key,p.i);
      case 'hurt':return this.tell('hurt',p.i,0,x.kind);
      case 'bite':return this.tell('bite',x.i,p.i);
      case 'king':return this.tell('king');
      case 'moon':return this.tell('moon');
      case 'feast':
        this.tell('feast',p.i,+g.blobs.every(b=>b.bit));
        // falls through: a bite of the King is a step on the ladder too
      case 'tier':{
        const s=this.players.find(s=>s.blob===p);
        if(s)this.climb(s);
      }
    }
  };
  // The biggest thing eaten or edible so far, with the King as the last step.
  climb(s){
    const level=s.blob.bit?KING:Math.min(s.blob.tier,KING-1);
    if(level<=s.level)return;
    s.level=level;
    this.hall.report(s);
  }
  // At most one step per tick on average, however fast the inputs come in.
  steer(s){
    const {g}=this,{queue}=s,late=queue.length;
    let n=late>24?4:late>8?2:late?1:0;
    if(!n){
      // Nothing heard for a while: stand still rather than slide on.
      if(++s.quiet>20)drive(g,s.blob,0,this.emit);
      return;
    }
    s.quiet=0;
    while(n--){
      const input=queue.shift();
      s.ack++;
      if(++s.steps>g.time+30){s.steps--;continue;}
      drive(g,s.blob,input,this.emit);
    }
  }
  tick(){
    const {g}=this;
    for(const p of g.blobs)if(p.brain)drive(g,p,p.brain(g,p),this.emit);
    for(const s of this.players)this.steer(s);
    let sizes;
    advance(g,(type,x,p)=>{
      if(type==='over')sizes=g.blobs.map(b=>Math.round(b.r*100)/100);
      else this.emit(type,x,p);
    });
    this.ticks++;
    if(g.time%SAMPLE===0)for(const [s,track] of this.tracks)track.push([Math.round(s.blob.x*10)/10,Math.round(s.blob.y*10)/10,Math.round(s.blob.r*100)/100]);
    if(g.over)return this.end(sizes);
    if(g.time%EVERY===0)for(const s of this.players){
      // A slow line gets fewer messages rather than old ones. The news waits.
      if(s.backlog?.()>12000&&s.news.length<3000)continue;
      s.send({a:s.ack,...pack(g,s.blob,s.known),e:s.news.length?s.news:undefined});
      s.news=[];
    }
  }
  end(sizes){
    const {g,hall}=this;
    for(const s of this.players){
      const {ate,top}=s.blob;
      s.send({...pack(g,s.blob,s.known),a:s.ack,e:[...s.news,['over',sizes,{champ:g.champ.i,ate,top:Math.round(top*100)/100}]]});
    }
    for(const s of [...this.players]){
      hall.remember(s,this.tracks.get(s),g.seed);
      s.room=null;s.blob=null;
    }
    this.players=[];
  }
  // The blob stays, but the computer steers it from now on.
  leave(s){
    const {blob}=s;
    this.players=this.players.filter(o=>o!==s);
    this.tracks.delete(s);
    s.room=null;s.blob=null;
    blob.kind='computer';
    blob.brain=temper(this.hall.random);
    this.tell('swap',blob.i,'computer');
  }
}

export class Hall{
  // report(s) is called whenever a player reaches a new step: s.level says which.
  constructor({report=()=>{},random=Math.random,most=12}={}){
    Object.assign(this,{report,random,most,rooms:new Set(),lobby:null,waiting:new Set(),hosts:new Map(),replays:new Map(),day:0});
  }
  // The same world for everyone, all day.
  seed(now){
    const day=Math.floor(now/864e5);
    if(day!==this.day){this.day=day;this.replays.clear();}
    return seedOf(day);
  }
  remember(s,track,seed){
    if(seed!==seedOf(this.day)||!s.id||track.at(-1)[2]<3)return;
    this.replays.delete(s.id);
    this.replays.set(s.id,{id:s.id,name:s.name,seat:s.blob.seat,track});
    if(this.replays.size>24)this.replays.delete(this.replays.keys().next().value);
  }
  // An invite link carries its owner's code, for as long as the owner is around.
  host(s,code){
    if(!this.hosts.has(code)||this.hosts.get(code).id===s.id&&s.id){this.hosts.set(code,s);s.code=code;}
  }
  play(s,now,join){
    if(s.room||this.lobby?.players.includes(s))return;
    this.waiting.delete(s);
    const host=this.hosts.get(join);
    // Friends who wait for each other start together.
    let last=host;
    for(let i=0;i<9&&this.waiting.has(last)&&last!==s;i++)last=this.hosts.get(last.join);
    if(host&&host!==s&&last!==s&&!this.lobby?.players.includes(host)){
      // The friend with the link is busy or not ready yet, so wait for their next round.
      s.join=join;
      this.waiting.add(s);
      const g=host.room?.g;
      s.send({t:'wait',name:host.name,left:g?Math.ceil((10800-g.time)/60):0});
      host.send({t:'knock',name:s.name});
      return;
    }
    if(this.rooms.size>=this.most)return s.send({t:'full'});
    if(!this.lobby)this.lobby={players:[],at:now+GATHER};
    this.enter(s);
    if(this.lobby.players.length>=SEATS)return this.open(now);
    this.gather(now);
  }
  // Whoever waits for this player comes along.
  enter(s){
    this.waiting.delete(s);
    this.lobby.players.push(s);
    for(const friend of [...this.waiting])if(s.code&&friend.join===s.code&&this.waiting.has(friend)&&this.lobby.players.length<SEATS)this.enter(friend);
  }
  gather(now){
    const {players,at}=this.lobby;
    for(const s of players)s.send({t:'lobby',ms:Math.max(0,at-now),names:players.map(s=>s.name)});
  }
  open(now){
    const {players}=this.lobby;
    this.lobby=null;
    if(players.length)this.rooms.add(new Room(this,players,now));
  }
  input(s,list){
    if(!s.room)return true;
    const [first,...inputs]=list;
    if(!Number.isInteger(first)||inputs.length>600||!inputs.every(validInput))return false;
    // The line keeps order, so anything else than the next one belongs to another round.
    if(first!==s.heard+1)return true;
    s.heard+=inputs.length;
    s.queue.push(...inputs);
    // Far too much is never played: the sender's clock is wrong.
    if(s.queue.length>900){const extra=s.queue.length-900;s.queue.splice(0,extra);s.ack+=extra;}
    return true;
  }
  leave(s,now){
    this.waiting.delete(s);
    s.room?.leave(s);
    if(this.lobby?.players.includes(s)){
      this.lobby.players=this.lobby.players.filter(o=>o!==s);
      if(this.lobby.players.length)this.gather(now);
      else this.lobby=null;
    }
  }
  drop(s,now){
    this.leave(s,now);
    if(this.hosts.get(s.code)!==s)return;
    this.hosts.delete(s.code);
    // Without the host there is nothing to wait for.
    for(const friend of [...this.waiting])if(friend.join===s.code)this.play(friend,now);
  }
  rename(id,name){
    const run=this.replays.get(id);
    if(run)run.name=name;
    const all=[...(this.lobby?.players||[]),...this.waiting,...[...this.rooms].flatMap(r=>r.players)];
    for(const s of all)if(s.id===id){
      s.name=name;
      if(s.blob){s.blob.name=name;s.room.tell('name',s.blob.i,name);}
    }
  }
  tick(now){
    if(this.lobby&&now>=this.lobby.at)this.open(now);
    for(const room of this.rooms){
      const due=Math.floor((now-room.started)/TICK)-room.ticks;
      // After a hiccup, catch up a bit and then let the rest go.
      if(due>30)room.started+=(due-30)*TICK;
      for(let i=Math.min(due,30);i>0&&!room.g.over;i--){
        try{room.tick();}catch(err){
          console.error('Round failed:',err);
          room.ticks++;
          if((room.errors=(room.errors||0)+1)>60){for(const s of [...room.players])s.close?.();room.g.over='error';}
        }
      }
      if(room.g.over||!room.players.length)this.rooms.delete(room);
    }
  }
}
