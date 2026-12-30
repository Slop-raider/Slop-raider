// A live island: who walks on it, who watches, and what everybody gets to hear. No sockets in
// here: a guest is anything with send() and all(). The browser runs one itself when it is offline.
import {World,HZ,SEATS,VOTE,CRAB} from './world.mjs';
import {newBot,steer,homeward} from './bot.mjs';

export const FILL=12,CROWD=18; // Blobs there always are, and the most people on one island.
const EVERY=2,AWAY=25*HZ;
const cent=n=>Math.round(n*100);

export class Arena{
  constructor({random=Math.random,report=()=>{},onend=()=>{},best=()=>[],warm=0,sea=null}={}){
    Object.assign(this,{random,report,onend,best,sea,guests:new Set(),news:[],errors:0,clock:0});
    this.world=new World({random,sea,emit:(...e)=>this.news.push(e)});
    this.world.onsplat=p=>p.guest&&this.over(p.guest);
    this.world.onletter=(p,note)=>p.guest?.send(sea.open(p.guest,note));
    for(let i=0;i<FILL;i++)this.bot();
    // It has been going on for a while already.
    for(let i=0;i<warm;i++)this.step();
    this.news=[];
  }
  get people(){return [...this.guests].filter(s=>s.blob);}
  bot(){const {world}=this;world.enter(newBot(world.alive.map(p=>p.name),this.random));}
  // Everything there is to know, for somebody who has just come to look.
  scene(t,s){
    const {world:w}=this,lands=new Map();
    for(let i=0;i<w.owner.length;i++){
      const o=w.owner[i];
      if(!o)continue;
      let list=lands.get(o);
      if(!list)lands.set(o,list=[-9,0]);
      if(list.at(-2)+list.at(-1)===i)list[list.length-1]++;else list.push(i,1);
    }
    return {t,you:s.blob?.id||0,n:w.time,land:[...lands].map(([id,list])=>[id,...list.slice(2)]),
      p:w.alive.map(p=>[p.id,p.name,p.bot?1:0,p.hat||0,cent(p.x),cent(p.y),cent(p.dir),p.trip,this.flags(p),p.points.flat().map(cent)]),
      items:[...w.items.values()].map(i=>[i.id,i.kind,i.x,i.y]),k:this.king(),c:this.crab(),r:this.raccoon(),v:this.volcano(),
      artist:this.artist(),ball:this.ball(),signature:w.signature,d:this.duck(),m:this.mum(),b:this.cannon(),houses:w.alive.filter(p=>p.house).map(p=>[p.id,p.house,p.houseUntil]),g:w.ghosts.map(g=>[g.id,g.x,g.y,g.seat,g.hat,g.name,g.until,g.guest===s?1:0]),
      h:w.haunts.map(h=>[h.id,h.p.id,h.v.id,h.from,h.start,h.until,h.own?1:0,h.x,h.y,h.hat]),night:this.night(),flies:[...w.flies.values()].map(f=>[f.id,f.x,f.y,f.a]),crown:w.crown?.id||0,kingAt:w.kingAt,ties:[...w.ties].map(k=>w.ribbon(k)),shapes:w.shapes.map(s=>[s.id,s.idx,s.cx,s.cy,s.r,s.ang,s.mirror,s.score,s.runner,s.first,s.firstName,s.born,s.until]),firsts:[...w.firsts].map(([idx,f])=>[idx,f.name]),best:this.best(),o:[...w.bottles.values()].map(b=>[b.id,b.x,b.y,b.at,b.until])};
  }
  flags(p){
    const {world:w}=this;
    return (p.out?1:0)|(p.sauce>w.time?2:0)|(p.bubble>w.time?4:0)|(p.spared>w.time?8:0)|((p.house&3)<<4)|(p.house&&p.houseUntil-w.time<=CRAB.wobble?64:0)|(Math.min(31,p.flies||0)<<7)|(p.bottle?4096:0);
  }
  night(){const {night:nt}=this.world;return nt?[nt.dusk,nt.dark,nt.dawn,nt.end]:0;}
  king(){const {king:k}=this.world;return k?[cent(k.x),cent(k.y),cent(k.dir),k.dizzy>this.world.time?k.dizzy:0]:0;}
  crab(){const {crab:c}=this.world;return c?[cent(c.x),cent(c.y),cent(c.dir),c.kind,c.peekUntil>this.world.time?1:0,c.until]:0;}
  raccoon(){
    const {raccoon:r}=this.world;
    if(!r)return 0;
    const s=r.state==='sneak'?0:r.state==='salute'?1:r.state==='sprint'?2:3;
    return [cent(r.x),cent(r.y),cent(r.dir),s,r.by||0,r.to||0,r.bandit?1:0,r.state==='sneak'?(r.glanceUntil>this.world.time?1:0):0,r.until];
  }
  artist(){
    const a=this.world.artist;
    if(!a)return null;
    return {x:a.x,y:a.y,until:a.until,by:a.p?.id||0,thief:a.thief?.id||0,canvas:a.canvas,line:a.line?.slice()};
  }
  // In the sand, or with the hop it is making.
  ball(){
    const b=this.world.ball;
    if(!b)return null;
    const {x,y,until}=b;
    return b.to?{x,y,until,by:b.p?.id||0,rally:b.rally,x0:b.x0,y0:b.y0,x1:b.x1,y1:b.y1,from:b.from,to:b.to,z:b.z}:{x,y,until,by:0,rally:0,to:0};
  }
  volcano(){const {volcano:v}=this.world;return v?[v.x,v.y,v.up,v.until]:0;}
  duck(){const {duck:d}=this.world;return d?[d.x,d.y,d.until]:0;}
  cannon(){
    const {cannon:c}=this.world;
    return c?[c.x,c.y,c.until,...(c.p?[c.p.id,c.x0,c.y0,c.from,c.aimAt,c.fireAt,c.tx,c.ty,c.landAt]:[])]:0;
  }
  // Where the cannon is pointing, while it is.
  target(){const {cannon:c,time}=this.world;return c?.p&&time<=c.fireAt?[c.tx,c.ty]:undefined;}
  mum(){
    const {mum:m}=this.world;
    return m?[m.id,Math.round(m.x0*10)/10,Math.round(m.y0*10)/10,Math.round(m.ex*10)/10,Math.round(m.ey*10)/10,
      cent(m.dir),m.go,m.atBeach,m.until,Math.round(m.dx*10)/10,Math.round(m.dy*10)/10]:0;
  }
  watch(s,t='watch'){
    // News from before this moment is in the scene already.
    this.flush();
    this.guests.add(s);
    Object.assign(s,{arena:this,behind:false});
    s.send(this.scene(t,s));
  }
  join(s,hat=0){
    const {world:w}=this;
    if(w.players.size>=SEATS){
      const least=w.alive.filter(p=>p.bot).sort((a,b)=>a.land-b.land)[0];
      if(!least)return false;
      w.splat(least,null,'left');
    }
    const p=w.enter({name:s.name,hat,guest:s});
    if(!p)return false;
    s.pen=null;
    Object.assign(s,{blob:p,queue:[],ack:0,heard:0,quiet:0,steps:0,since:w.time,told:0});
    this.watch(s,'start');
    this.report(s,0,0);
    return true;
  }
  // Tells about every step on the way to a reward, once.
  score(s,p){
    const now=Math.min(VOTE,Math.floor(p.top))*100+p.kings;
    if(now!==s.told){s.told=now;this.report(s,p.top,p.kings);}
  }
  over(s){
    const p=s.blob,{world:w}=this;
    s.blob=null;
    this.score(s,p);
    const end={t:'end',how:p.end.how,by:p.end.by?.name,id:p.end.by?.id,bot:!!p.end.by?.bot,crowned:p.end.crowned,ghost:p.end.ghost||0,
      top:Math.round(p.top*10)/10,coins:p.coins,kills:p.kills,kings:p.kings,loot:p.loot,secs:Math.round((w.time-p.born)/HZ)};
    this.onend(s,end);
    // An empty bottle, with a drawing on it. Good for one message.
    s.pen=this.sea&&p.end.how!=='left'?{c:p.id,d:p.best?.d||null}:null;
    s.send({...end,best:this.best(),...(s.pen&&{pen:s.pen})});
  }
  leave(s,how='left'){
    const p=s.blob;
    if(p){p.end={how};this.over(s);p.guest=null;this.world.splat(p,null,'left');}
    this.guests.delete(s);
    s.arena=null;
  }
  // first: the number of the first step in the list. Every step is one direction, in hundredths, or null for hands off.
  input(s,list){
    if(!s.blob)return true;
    const [first,...wants]=list;
    if(!Number.isInteger(first)||wants.length>120||!wants.every(n=>n===null||Number.isInteger(n)&&Math.abs(n)<=315))return false;
    // Steps for an earlier life.
    if(first!==s.heard+1)return true;
    s.heard+=wants.length;
    for(const n of wants)s.queue.push(n===null?null:n/100);
    // Far too much is never walked: the sender's clock is wrong.
    if(s.queue.length>240)s.ack+=s.queue.splice(0,s.queue.length-240).length;
    return true;
  }
  drive(s){
    const {world:w}=this,p=s.blob,{queue}=s,late=queue.length;
    if(!late){
      if(++s.quiet>AWAY){this.leave(s,'away');this.watch(s);return;}
      if(p.shot)return;
      // Nobody at the wheel: carry on, then go home.
      if(s.quiet>10&&(p.out||s.quiet<20)){s.steps++;w.walk(p,s.quiet>20?homeward(w,p):p.dir);}
      return;
    }
    s.quiet=0;
    for(let n=late>20?3:late>6?2:1;n>0&&queue.length&&s.blob;n--){
      const want=queue.shift();
      s.ack++;
      // Nobody walks faster than time.
      if(s.steps>w.time-s.since+8)continue;
      s.steps++;
      w.walk(p,want);
    }
  }
  step(){
    const {world:w}=this;
    for(const p of w.alive)if(p.bot&&w.players.get(p.id)===p)w.walk(p,steer(w,p));
    for(const s of this.guests)if(s.blob)this.drive(s);
    w.tick();
    if(w.players.size<FILL&&w.time%50===0)this.bot();
    for(const s of this.guests)if(s.blob){
      this.score(s,s.blob);
    }
  }
  flush(){
    if(!this.guests.size){this.news=[];return;}
    const {world:w}=this,p=[];
    for(const b of w.players.values())p.push(b.id,cent(b.x),cent(b.y),cent(b.dir),b.trip,this.flags(b));
    const all={n:w.time,p,k:this.king(),c:this.crab(),r:this.raccoon(),b:this.target(),e:this.news};
    this.news=[];
    for(const s of this.guests){
      // A slow line skips a while and then sees everything afresh.
      const backlog=s.backlog?.()||0;
      if(backlog>90000)s.behind=true;
      if(s.behind){
        if(backlog<8000){s.behind=false;s.send(this.scene('sync',s));}
        continue;
      }
      if(s.blob){const b=s.blob;s.send({a:s.ack,x:b.x,y:b.y,d:b.dir,f:b.sauce>w.time?1:0,c:b.coins,k:b.kills,o:b.out?1:0,s:b.shot?1:0});}
      s.all(all);
    }
  }
  tick(){
    this.step();
    if(this.world.time%EVERY===0)this.flush();
  }
  // Catches up with the clock, but not with a long nap.
  run(now){
    if(!this.clock||now-this.clock>1000)this.clock=now-1000/HZ;
    for(;now-this.clock>=1000/HZ;this.clock+=1000/HZ){
      try{this.tick();}catch(err){
        console.error('Island failed:',err);
        if(++this.errors>60)this.broken=true;
      }
    }
  }
}
