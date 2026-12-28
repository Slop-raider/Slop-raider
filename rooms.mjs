// Who plays with whom. No sockets in here: a player is anything with send() and backlog().
import {create,drive,advance,meal,kinds,KING,MOUNTAIN,HOUSE,GLOB,RELIC,MOONFALL,FALL,SEATS,DIRS,validInput,walkOf} from './public/world.mjs';
import {pilot,computers,temper} from './public/pilot.mjs';
import {pack,snapshot,EVERY} from './public/link.mjs';

export const STAY=60; // Nobody joins a round that ends sooner than this, in seconds.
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
  const wits=pilot({pace:16,fear:1,sight:7,wobble:4,nerve:.65,aim:.45,random});
  let at=1,alert=0;
  return (g,p)=>{
    // It walks the trail, but it looks and shoots for itself.
    const mind=wits(g,p),along=way=>mind-walkOf(mind)+way;
    const now=Math.min(track.length-1,Math.floor(g.time/SAMPLE));
    // Grow like the run did. A bite taken out of it is made up for slowly.
    const want=track[now][2]**2;
    if(p.m<want){p.m+=(want-p.m)*.004;p.r=Math.sqrt(p.m);p.top=Math.max(p.top,p.r);}
    for(const b of g.blobs)if(b!==p&&b.kind==='player'){
      const reach=4.2*Math.max(p.r,b.r);
      if(Math.abs(b.x-p.x)<reach&&Math.abs(b.y-p.y)<reach)alert=g.time+60;
    }
    if(alert>g.time||g.king&&!p.bit&&g.king.r<p.r)return mind;
    while(at<track.length-1&&(at<now-25||Math.hypot(track[at][0]-p.x,track[at][1]-p.y)<p.r*1.5))at++;
    const [x,y]=track[at];
    // Lost the trail by a lot, or it has ended: fend for yourself.
    if(at>=track.length-1||Math.hypot(x-p.x,y-p.y)>40*p.r)return mind;
    return along(1+(Math.round(Math.atan2(y-p.y,x-p.x)*DIRS/(2*Math.PI))+DIRS)%DIRS);
  };
}

// Seconds until the moon has fallen, at the latest.
export const left=g=>g.over?0:((g.moon?g.time+g.moon.wait:Math.min(MOONFALL-FALL,g.dropAt||Infinity)+FALL)-g.time)/60;

// A round is always full. Whoever joins takes over a computer blob or a replay.
class Room{
  constructor(hall,now,group){
    const {random}=hall,seats=Array.from({length:SEATS},(_,i)=>i),crew=[];
    const claim=want=>seats.splice(Math.max(0,seats.indexOf(want)),1)[0];
    Object.assign(this,{hall,players:[],feeds:new Map(),started:now,ticks:0});
    // Earlier runs of other people first, then the computer.
    const here=new Set(group.map(s=>s.id)),runs=[...hall.replays.values()].filter(r=>!here.has(r.id)).sort(()=>random()-.5).slice(0,SEATS-group.length);
    for(const r of runs)crew.push({name:r.name,kind:'replay',seat:claim(r.seat)});
    for(const c of computers(SEATS-crew.length,random))crew.push({...c,seat:claim(seats[Math.floor(random()*seats.length)])});
    this.g=create(hall.seed(now),crew);
    this.g.dice=Math.floor(random()*4294967296);
    this.g.blobs.forEach((p,i)=>{
      p.of=runs[i]?.id;
      p.brain=runs[i]?follow(runs[i].track,random):temper(random);
    });
    // Nobody gets shot while still looking around.
    for(const p of this.g.blobs)p.spared=420;
    this.tracks=this.g.blobs.map(p=>[[p.x,p.y,p.r]]);
  }
  tell(...e){
    for(const s of this.players)s.news.push(e);
    for(const {viewers} of this.feeds.values())for(const s of viewers)s.news.push(e);
  }
  // Only for those who play or watch one of these blobs.
  whisper(blobs,...e){
    for(const s of this.players)if(blobs.includes(s.blob))s.news.push(e);
    for(const {blob,viewers} of this.feeds.values())if(blobs.includes(blob))for(const s of viewers)s.news.push(e);
  }
  // Never a player's blob. One that has had its bite of the King is no good either: there is only one each.
  get spots(){return this.g.blobs.filter(p=>p.kind!=='player'&&!p.bit);}
  pick(s){
    const {spots}=this,own=s.id&&spots.find(p=>p.kind==='replay'&&p.of===s.id);
    if(own)return own;
    // The biggest there is, but nobody gets a head start on the players who are already in.
    const most=Math.max(0,...this.players.map(o=>o.blob.r)),fair=spots.filter(p=>p.r<=most);
    if(!fair.length&&most)return spots.reduce((a,b)=>b.r<a.r?b:a);
    return (fair.length?fair:spots).reduce((a,b)=>b.r>a.r||b.r===a.r&&a.kind==='replay'?b:a);
  }
  // What somebody needs to know to see this round through the eyes of one blob.
  scene(p){
    const {g}=this;
    return {seed:g.seed,you:p.i,crew:g.blobs.map(({name,kind,seat})=>({name,kind,seat})),now:snapshot(g,p)};
  }
  join(s){
    const {g}=this,p=this.pick(s),was=p.name;
    Object.assign(p,{kind:'player',name:s.name,brain:null,of:undefined,ate:{},top:p.r,spooked:false});
    // What it had already fired is nobody's merit.
    g.shots=g.shots.filter(o=>o.by!==p);
    // A moment to find out where you are.
    if(g.time){p.safe=Math.max(p.safe,180);p.spared=Math.max(p.spared,360);}
    this.tell('swap',p.i,'player',s.name);
    // since, from: when it joined, and the mass it was given. own: the mass it has earned itself.
    Object.assign(s,{room:this,blob:p,queue:[],ack:0,known:new Set(),news:[],heard:0,quiet:0,steps:0,level:0,
      since:g.time,from:p.m,meals:0,own:1,share:-1});
    this.players.push(s);
    s.send({t:'start',...this.scene(p),was:g.time>30?was:undefined});
    if(s.id)this.hall.report(s);
  }
  // Viewers of the same blob share one message, so a long queue costs next to nothing.
  watch(s,blob){
    if(!this.feeds.has(blob))this.feeds.set(blob,{blob,known:new Set(),viewers:new Set()});
    const feed=this.feeds.get(blob);
    feed.viewers.add(s);
    feed.known.clear();
    Object.assign(s,{view:this,news:[],behind:false});
    s.send({t:'watch',...this.scene(blob)});
  }
  unwatch(s){
    for(const [blob,{viewers}] of this.feeds)if(viewers.delete(s)&&!viewers.size)this.feeds.delete(blob);
    s.view=null;
  }
  emit=(type,x,p,shot)=>{
    const {g}=this;
    switch(type){
      case 'eat':{
        const s=p.kind==='player'&&this.players.find(s=>s.blob===p);
        // Pieces that were knocked off somebody are not a new meal.
        if(s&&x.kind!==GLOB&&x.kind!==RELIC)s.meals+=meal(x);
        return this.tell('eat',x.key,p.i);
      }
      // And from which side, in hundredths of the victim's size.
      case 'hurt':return this.tell('hurt',p.i,0,x.kind,...[x.x-p.x,x.y-p.y].map(n=>Math.round(n/p.r*100)));
      case 'bite':return this.tell('bite',x.i,p.i);
      case 'close':case 'spared':case 'sting':return this.whisper([x,p],type,x.i,p.i);
      // Everyone works out for themselves where shots and hunters bounce off, but not biters.
      case 'clang':return !shot&&x.i!==undefined&&this.whisper([p],type,x.i,p.i);
      case 'splat':return this.tell('splat',x.i,p.i);
      case 'scream':return this.tell('ran',x.key,p.i);
      case 'king':return this.tell('king');
      case 'moon':return this.tell('moon');
      case 'feast':this.tell('feast',p.i,+g.blobs.every(b=>b.bit));
    }
  };
  // The ladder as if everyone had started small: only what a player ate or grew since joining
  // counts. The King is the last step.
  climb(s){
    s.own=Math.max(s.own,1+s.meals,1+s.blob.m-s.from);
    let level=s.blob.bit?KING:s.level;
    while(level<MOUNTAIN&&s.own>kinds[level+1].r**2)level++;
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
      if(++s.steps>g.time-s.since+30){s.steps--;continue;}
      drive(g,s.blob,input,this.emit);
    }
  }
  tick(){
    const {g}=this;
    for(const p of g.blobs)if(p.brain)drive(g,p,p.brain(g,p),this.emit);
    for(const s of this.players){this.steer(s);this.climb(s);}
    let sizes;
    advance(g,(type,x,p)=>{
      if(type==='over')sizes=g.blobs.map(b=>Math.round(b.r*100)/100);
      else this.emit(type,x,p);
    });
    this.ticks++;
    if(g.time%SAMPLE===0)g.blobs.forEach((p,i)=>this.tracks[i].push([Math.round(p.x*10)/10,Math.round(p.y*10)/10,Math.round(p.r*100)/100]));
    if(g.over)return this.end(sizes);
    if(g.time%EVERY===0)this.broadcast();
  }
  broadcast(){
    const {g}=this;
    // A slow line gets fewer messages rather than old ones. The news waits.
    const slow=s=>s.backlog?.()>12000&&s.news.length<3000;
    for(const s of this.players){
      if(slow(s))continue;
      const share=Math.min(100,Math.floor(100*(s.own-1)/(kinds[HOUSE].r**2-1)));
      s.send({a:s.ack,...pack(g,s.blob,s.known),v:share!==s.share?share:undefined,e:s.news.length?s.news:undefined});
      s.news=[];s.share=share;
    }
    for(const {blob,known,viewers} of [...this.feeds.values()]){
      const ready=[];
      for(const s of [...viewers]){
        if(slow(s)){s.behind=true;continue;}
        // It missed some, so show it everything again.
        if(s.behind)this.watch(s,blob);
        ready.push(s);
      }
      if(!ready.length)continue;
      const view=pack(g,blob,known,true);
      for(const s of ready){s.send({...view,e:s.news.length?s.news:undefined});s.news=[];}
    }
  }
  end(sizes){
    const {g,hall}=this,champ=g.champ.i;
    for(const s of this.players){
      const {ate,top}=s.blob;
      s.send({...pack(g,s.blob,s.known),a:s.ack,e:[...s.news,['over',sizes,{champ,ate,top:Math.round(top*100)/100}]]});
    }
    for(const {blob,known,viewers} of this.feeds.values()){
      const view=pack(g,blob,known,true);
      for(const s of viewers){s.send({...view,e:[...s.news,['over',sizes,{champ,ate:{},top:0}]]});s.view=null;}
    }
    this.feeds.clear();
    for(const s of [...this.players]){
      // Mostly its own run, so it can come back as a replay.
      if(s.since<=g.time/2)hall.remember(s,this.tracks[s.blob.i],g.seed);
      s.room=null;s.blob=null;
    }
    this.players=[];
  }
  // The blob stays, but the computer steers it from now on.
  leave(s){
    const {blob}=s;
    this.players=this.players.filter(o=>o!==s);
    s.room=null;s.blob=null;
    blob.kind='computer';
    blob.brain=temper(this.hall.random);
    this.tell('swap',blob.i,'computer');
  }
  // Everybody left before the end.
  close(){
    for(const {viewers} of this.feeds.values())for(const s of viewers){s.view=null;s.send({t:'dark'});}
    this.feeds.clear();
  }
}

export class Hall{
  // report(s) is called whenever a player reaches a new step: s.level says which.
  // most: rounds at once. busy() says whether the machine can't take any more of them.
  constructor({report=()=>{},random=Math.random,most=16,busy=()=>false}={}){
    // line: who wants to play while everything is full, first come, first served.
    // waiting: friends with a link, until there is a spot next to whoever sent it.
    Object.assign(this,{report,random,most,busy,rooms:new Set(),line:new Set(),waiting:new Set(),hosts:new Map(),replays:new Map(),day:0,sortAt:0});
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
  has(s){return !!s.room||this.line.has(s)||this.waiting.has(s);}
  fits(room,count=1){return left(room.g)>=STAY&&room.spots.length>=count;}
  // The liveliest round with enough spots.
  find(count){
    let best;
    for(const room of this.rooms){
      if(!this.fits(room,count))continue;
      const more=best?room.players.length-best.players.length:1;
      if(more>0||!more&&left(room.g)>left(best.g))best=room;
    }
    return best;
  }
  friends(s){return s.code?[...this.waiting].filter(f=>f.join===s.code):[];}
  // This player and everyone who comes along, also friends of friends.
  group(s,all=new Set()){
    if(all.has(s)||all.size>=SEATS)return all;
    all.add(s);
    for(const f of this.friends(s))this.group(f,all);
    return all;
  }
  play(s,now,join){
    if(s.room)return;
    this.quit(s);
    const host=this.hosts.get(join);
    // Friends who wait for each other start together.
    let last=host;
    for(let i=0;i<9&&this.waiting.has(last)&&last!==s;i++)last=this.hosts.get(last.join);
    if(host&&host!==s&&last!==s){
      s.join=join;
      this.waiting.add(s);
      this.sort(now);
      if(!s.room)host.send({t:'knock',name:s.name});
      return;
    }
    this.line.add(s);
    this.sort(now);
  }
  // Whoever waits for this player comes along.
  enter(room,s){
    this.quit(s);
    room.join(s);
    for(const f of this.friends(s))if(this.waiting.has(f)&&this.fits(room))this.enter(room,f);
  }
  // Give everyone who wants to play a spot. Whoever doesn't get one watches, and hears how long it takes.
  sort(now){
    this.sortAt=now+200;
    for(const s of [...this.waiting]){
      const host=this.hosts.get(s.join);
      if(host?.room&&this.waiting.has(s)&&this.fits(host.room))this.enter(host.room,s);
    }
    for(const s of [...this.line]){
      if(!this.line.has(s))continue;
      const group=this.group(s);
      let room=this.find(group.size);
      if(!room&&(!this.rooms.size||this.rooms.size<this.most&&!this.busy()))this.rooms.add(room=new Room(this,now,[...group]));
      if(room)this.enter(room,s);
    }
    if(!this.line.size&&!this.waiting.size)return;
    // Every round that ends makes room for eight.
    const ends=[...this.rooms].filter(r=>!r.g.over).sort((a,b)=>left(a.g)-left(b.g)),line=[...this.line];
    const wait=i=>{
      const n=Math.floor(i/SEATS),many=ends.length;
      return many?left(ends[n%many].g)+180*Math.floor(n/many):0;
    };
    const show=(s,room,blob,seconds,ahead,name)=>{
      const at=now+seconds*1000,key=ahead+'/'+name+'/'+(seconds>0);
      if(s.told!==key||Math.abs(at-s.toldAt)>1500){
        s.told=key;s.toldAt=at;
        s.send({t:'wait',left:Math.ceil(seconds),ahead,name});
      }
      if(!room||s.view===room||s.view&&!name)return;
      s.view?.unwatch(s);
      room.watch(s,blob||room.feeds.keys().next().value||room.players.reduce((a,b)=>b.blob.r>a.blob.r?b:a).blob);
    };
    const next=ends.find(r=>r.players.length);
    line.forEach((s,i)=>show(s,next,null,wait(i),i));
    for(const s of this.waiting){
      const host=this.hosts.get(s.join),i=line.indexOf(host);
      if(host?.room)show(s,host.room,host.blob,left(host.room.g),0,host.name);
      else show(s,i<0?null:next,null,i<0?0:wait(i),0,host?.name);
    }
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
  // Out of the line, without leaving a round.
  quit(s){
    this.line.delete(s);
    this.waiting.delete(s);
    s.view?.unwatch(s);
    s.told=null;
  }
  leave(s){
    this.quit(s);
    s.room?.leave(s);
  }
  drop(s,now){
    this.leave(s);
    if(this.hosts.get(s.code)!==s)return;
    this.hosts.delete(s.code);
    // Without the host there is nothing to wait for.
    for(const friend of [...this.waiting])if(friend.join===s.code)this.play(friend,now);
  }
  rename(id,name){
    const run=this.replays.get(id);
    if(run)run.name=name;
    const all=[...this.line,...this.waiting,...[...this.rooms].flatMap(r=>r.players)];
    for(const s of all)if(s.id===id){
      s.name=name;
      if(s.blob){s.blob.name=name;s.room.tell('name',s.blob.i,name);}
    }
  }
  tick(now){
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
      if(room.g.over||!room.players.length){this.rooms.delete(room);room.close();}
    }
    if((this.line.size||this.waiting.size)&&now>=this.sortAt)this.sort(now);
  }
}
