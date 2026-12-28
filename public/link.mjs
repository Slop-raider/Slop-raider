// One round over the wire: what the server tells a player, and how the player's own
// copy of the world runs ahead of it without waiting.
import {create,scan,biggest,drive,trigger,move,slide,advance,add,finish,fall,grow,meal,minds,hunting,canEat,shelter,lively,stir,spook,grown,kinds,relics,
  POWER,WIDE,TALL,KING,RELIC,SEATS} from './world.mjs';

const modes=['idle','flee','alert','chase','windup','lunge','tired','stun','run','flop'];
const powers=Object.keys(relics);
const round=(n,q)=>Math.round(n*q)/q;
const COINS=1e10; // The first key of the coins around the start.
export const EVERY=4; // Ticks between two messages of the server.

// --- The server's side ---

// What one player should know now. `known` holds the keys of the moving things it was told of.
// A viewer steers nobody, so for them `me` is just the blob in the middle.
export function pack(g,me,known,viewer=false){
  const {r}=me,q=r<6?100:r<20?20:5,w=(WIDE+2)*r,h=(TALL+2)*r,fresh=[],moves=[],seen=new Set();
  for(const t of lively(g)){
    if(t.still&&!t.stirred||t.dead)continue;
    if(t.kind!==KING&&(Math.abs(t.x-me.x)>w+t.r||Math.abs(t.y-me.y)>h+t.r||!minds(me,t)))continue;
    seen.add(t.key);
    // Rounding can put the King on the wrong side of a bite.
    const prey=t.prey?t.prey.i:-1,mode=modes.indexOf(t.mode),radius=t.kind===KING?t.r:round(t.r,100);
    if(!known.has(t.key)){
      known.add(t.key);
      fresh.push([t.key,t.kind,round(t.x,q),round(t.y,q),radius,mode,t.wait,prey,t.look,round(t.rare,1000),+t.hunts,
        +!!t.royal,round(t.vx,100),round(t.vy,100),t.ends,t.lands||0,round(t.worth||0,1e4),t.relic||0]);
    }else if(t.kind===KING||hunting(t)||t.mode==='stun'||t.mode==='run'||(t.id+g.time/EVERY)%5<1)
      moves.push([t.key,round(t.x,q),round(t.y,q),radius,mode,t.wait,prey]);
  }
  const lost=[];
  for(const key of known)if(!seen.has(key)){known.delete(key);lost.push(key);}
  const p=me;
  return {t:g.time,
    p:viewer?undefined:[round(p.x,1000),round(p.y,1000),round(p.vx,1e4),round(p.vy,1e4),g.king?p.m:round(p.m,1e4),p.way,p.safe,p.spared,p.leap,p.rest,p.hits,+p.bit,Math.ceil(p.hp),...powers.map(id=>p.powers[id]||0)],
    b:g.blobs.map(b=>b===me&&!viewer?0:[round(b.x,q),round(b.y,q),round(b.r,100),b.input,b.leap,
      powers.reduce((n,id,i)=>n|(b.powers[id]?1<<i:0),0)|(b.bit?32:0)|(b.safe?64:0)|(b.spared?128:0),Math.ceil(b.hp),
      ...shelter(b)?[shelter(b)]:[]]),
    f:fresh.length?fresh:undefined,m:moves.length?moves:undefined,l:lost.length?lost:undefined};
}

// Everything about a round that is on already and that `pack` doesn't tell.
export function snapshot(g,me){
  const gone=[];
  // Keys start with the kind. What is too small to matter to this blob can be left out.
  for(const key of g.gone)if(key<COINS&&kinds[Math.floor(key/8/8192/8192)].r>.1*me.r)gone.push(key);
  // The coins around the start are only there once.
  for(let i=0;i<SEATS*8;i++)if(!g.live.has(COINS+i))gone.push(COINS+i);
  return {t:g.time,gone,ran:[...g.ran],bites:g.bites,king:+g.kingCame,moon:g.moon?.wait,
    blobs:g.blobs.map(b=>[round(b.x,1000),round(b.y,1000),round(b.vx,1e4),round(b.vy,1e4),round(b.m,1e4),b.way,b.tier,+b.bit,b.aim,b.splats,+b.whizzed])};
}

// --- The player's side ---

export class Round{
  // `send` takes a message for the server and `emit` hears everything that happens.
  // A viewer only looks on.
  constructor({seed,you,crew,now},send,emit=()=>{},viewer=false){
    this.g=create(seed,crew,you,true);
    Object.assign(this,{send,emit,viewer,seq:0,sent:0,ack:0,pending:[],guesses:new Map(),off:[0,0],gap:0,share:0});
    this.enter(now);
  }
  // The round has been going for a while. Pick it up where it is.
  enter({t,gone,ran=[],bites,king,moon,blobs}){
    const {g}=this;
    Object.assign(g,{time:t,bites,kingCame:!!king,gone:new Set(gone),ran:new Set(ran)});
    blobs.forEach(([x,y,vx,vy,m,way,tier,bit,aim,splats,whizzed],i)=>{
      const r=Math.sqrt(m);
      Object.assign(g.blobs[i],{x,y,vx,vy,m,r,way,tier,top:r,bit:!!bit,aim,splats,whizzed:!!whizzed});
    });
    // A chest that ran away is not where it grew. The server says where it is.
    g.things=g.things.filter(t=>!g.gone.has(t.key)&&!g.ran.has(t.key));
    g.live=new Set(g.things.map(t=>t.key));
    g.p.cells.clear();
    scan(g,g.p);
    if(moon!==undefined){
      fall(g);
      g.moon.wait=moon;
      g.champ=biggest(g.blobs);
    }
  }
  // The player's own events. A meal counts at once and is checked later.
  hear=(type,x,p,s)=>{
    if(type==='eat'&&p===this.g.p)this.guesses.set(x.key,{t:x,seq:this.seq,m:meal(x)});
    this.emit(type,x,p,s);
  };
  step(input){
    const {g}=this;
    if(g.over)return;
    if(this.viewer){
      for(const b of g.blobs)this.follow(b);
      advance(g,this.emit);
      if(g.moon)g.moon.wait=Math.max(1,g.moon.wait);
      return;
    }
    this.seq++;
    this.pending.push(input);
    drive(g,g.p,input,this.hear);
    for(const b of g.blobs)if(b!==g.p)this.follow(b);
    this.off=this.off.map((d,i)=>{g.p[i?'y':'x']+=d*.1;return d*.9;});
    advance(g,this.hear);
    if(g.moon)g.moon.wait=Math.max(1,g.moon.wait);
    if(this.seq-this.sent>=3)this.flush();
  }
  // The others go on with what they were last seen doing, shooting included.
  follow(b){
    move(b,b.input);
    trigger(this.g,b,b.input,this.emit);
  }
  flush(){
    const fresh=this.seq-this.sent;
    if(fresh)this.send([this.sent+1,...this.pending.slice(-fresh)]);
    this.sent=this.seq;
  }
  apply(msg){
    const {g}=this;
    if(g.over)return;
    if(!this.viewer){
      this.pending.splice(0,msg.a-this.ack);
      this.ack=msg.a;
    }
    // How much of a vote has been eaten, in percent.
    if(msg.v!==undefined)this.share=msg.v;
    if(Math.abs(g.time-msg.t)>6){
      if(g.moon)g.moon.wait+=g.time-msg.t;
      g.time=msg.t;
    }
    for(const e of msg.e||[])this.happen(e);
    if(g.over)return;
    const byKey=new Map();
    for(const t of g.things)byKey.set(t.key,t);
    for(const key of msg.l||[]){
      const t=byKey.get(key);
      this.guesses.delete(key);
      if(t){t.dead=true;if(key>0)g.live.delete(key);}
    }
    for(const [key,kind,x,y,r,mode,wait,prey,look,rare,hunts,royal,vx,vy,ends,lands,worth,relic] of msg.f||[]){
      if(this.guesses.has(key)||g.gone.has(key))continue;
      const now={key,kind,x,y,r,mode:modes[mode],wait,prey:g.blobs[prey]||null,look,rare,hunts:!!hunts,royal:!!royal,vx,vy,ends,
        lands,worth,relic:relic||'',still:key>0&&!hunts&&kind!==1&&kind!==3,stirred:true,asleep:0};
      let t=byKey.get(key);
      if(t&&!t.dead){stir(g,t);Object.assign(t,now);}else t=add(g,now);
      if(kind===KING)g.king=t;
    }
    for(const [key,x,y,r,mode,wait,prey] of msg.m||[]){
      const t=byKey.get(key);
      if(!t||t.dead)continue;
      const gap=Math.abs(x-t.x)+Math.abs(y-t.y),k=gap>4*g.p.r?1:.35,next=modes[mode];
      t.x+=(x-t.x)*k;t.y+=(y-t.y)*k;
      t.r=r;t.wait=wait;t.asleep=0;
      t.prey=g.blobs[prey]||null;
      // It tripped here a moment earlier than there.
      if(t.mode!==next&&!(t.mode==='flop'&&next==='run')){
        if(next==='flop')this.emit('trip',t,t.prey||g.p);
        t.mode=next;
        if(t.prey===g.p&&(next==='alert'||next==='windup'))this.emit(next==='alert'?'spot':'windup',t,g.p);
      }
    }
    msg.b.forEach((s,i)=>{
      const b=g.blobs[i];
      if(!s)return;
      const [x,y,r,input,leap,flags,hp,left=0]=s,far=Math.abs(x-b.x)+Math.abs(y-b.y),k=far>6*r?1:.35;
      b.x+=(x-b.x)*k;b.y+=(y-b.y)*k;
      b.r=r;b.m=r*r;b.input=input;b.hp=hp;b.leap=leap;b.bit=!!(flags&32);
      b.safe=flags&64?Math.max(b.safe,8):0;b.spared=left;
      powers.forEach((id,n)=>{if(flags&1<<n)b.powers[id]||=POWER;else delete b.powers[id];});
    });
    if(msg.p)this.correct(msg.p);
  }
  // Take the server's word for where the blob was, and walk the steps since then again.
  correct([x,y,vx,vy,m,way,safe,spared,leap,rest,hits,bit,hp,...left]){
    const {g}=this,p=g.p,now={...p,x,y,vx,vy,m,way,safe,spared,leap,rest,hits,hp,bit:!!bit,powers:{}};
    powers.forEach((id,i)=>{if(left[i])now.powers[id]=left[i];});
    for(const [key,guess] of this.guesses){
      if(this.ack>=guess.seq+20){
        // The server never saw this meal, so somebody else may still have it.
        this.guesses.delete(key);
        this.emit('lost',guess.t,p);
        g.gone.delete(key);
        if(!(guess.t.ends&&g.time>=guess.t.ends)){
          guess.t.dead=false;
          if(!g.things.includes(guess.t))g.things.push(guess.t);
          if(key>0)g.live.add(key);
        }
        continue;
      }
      now.m+=guess.m;
      if(guess.t.kind===RELIC)now.powers[guess.t.relic]=POWER;
    }
    now.r=Math.sqrt(now.m);
    const reach=(3+this.pending.length*.35)*now.r,walls=g.things.filter(t=>!t.dead&&!canEat(now,t)&&minds(now,t)&&
      Math.abs(t.x-now.x)<reach+t.r&&Math.abs(t.y-now.y)<reach+t.r);
    for(const input of this.pending){
      move(now,input);
      if(!now.leap)for(const t of walls)slide(now,t);
    }
    // Mistakes melt away over the next few ticks. Only a huge one is fixed at once.
    this.off=[now.x-p.x,now.y-p.y];
    this.gap=Math.hypot(...this.off)/now.r;
    if(this.gap>15)this.off=[0,0];else{now.x=p.x;now.y=p.y;}
    Object.assign(p,now);
    grow(p,0,this.hear);
  }
  happen([type,a,b,c,dx,dy]){
    const {g}=this;
    if(type==='eat'){
      const p=g.blobs[b],guess=this.guesses.get(a);
      this.guesses.delete(a);
      if(a>0){g.gone.add(a);g.live.delete(a);}
      const t=g.things.find(t=>t.key===a);
      if(guess&&p!==g.p){
        // Somebody was quicker.
        if(guess.t.kind===RELIC)delete g.p.powers[guess.t.relic];
        this.emit('lost',guess.t,g.p);
        this.emit('gulp',guess.t,p);
        return;
      }
      // Too far away to see, but it still shows in whoever ate it.
      const far=!t&&p!==g.p&&grown(g,a);
      if(far)this.emit('gulp',far,p);
      if(guess||!t||t.dead)return;
      t.dead=true;
      this.emit('eat',t,p);
      if(t.kind===RELIC&&p===g.p)this.emit('relic',t,p);
    }else if(type==='ran'){
      const p=g.blobs[b],guess=this.guesses.get(a)?.t,t=guess||g.things.find(t=>t.key===a);
      g.ran.add(a);
      p.spooked=true;
      if(t)spook(g,p,t,guess?undefined:this.emit);
    }else if(type==='whizz'){
      // I may have seen it coming, and then it is in the air already.
      const p=g.blobs[b],t=this.guesses.get(a)?.t||g.things.find(t=>t.key===a);
      p.whizzed=true;
      if(!t||Math.abs(g.time-t.flew)<150)return;
      t.flew=g.time;
      this.emit('whizz',t,p);
    }else if(type==='king'){g.kingCame=true;this.emit(type,g.king||{kind:KING});}
    else if(type==='feast'){
      const p=g.blobs[a];
      g.bites++;
      p.bit=true;
      if(g.king){this.emit(type,g.king,p);if(b){g.king.dead=true;g.king=null;}}
    }else if(type==='hurt'){
      const p=g.blobs[a];
      this.emit(type,dx===undefined?{kind:c}:{kind:c,x:p.x+dx/100*p.r,y:p.y+dy/100*p.r},p);
    }
    else if(type==='bump'||type==='sting'||type==='splat'){
      if(type==='splat')g.blobs[a].splats++;
      this.emit(type,g.blobs[a],g.blobs[b]);
    }
    else if(type==='swap'){
      const p=g.blobs[a];
      p.kind=b;
      if(c)p.name=c;
      if(b==='player')this.emit('join',p,p);
    }
    else if(type==='name')g.blobs[a].name=b;
    else if(type==='moon'){
      // The news may be late, but the moon isn't.
      fall(g);
      g.moon.wait=a-g.time;
      this.emit(type,g.moon);
    }
    else if(type==='over'){
      this.finished(a,b);
    }
  }
  // sizes: every blob's final radius before the moon. mine: what the server saw me eat.
  finished(sizes,{champ,ate,top}){
    const {g}=this;
    g.blobs.forEach((b,i)=>{b.r=sizes[i];b.m=b.r*b.r;});
    if(!g.moon)fall(g);
    g.champ=g.blobs[champ];
    Object.assign(g.moon,{r:Math.min(g.moon.r,g.champ.r*.95),x:g.champ.x,y:g.champ.y,wait:0});
    Object.assign(g.p,{ate,top});
    finish(g,this.emit);
  }
  // The connection is gone. The same world goes on without the others.
  alone(brain){
    const {g}=this;
    g.guest=false;
    g.count+=1e6;
    // A few of the others stay around. More would be a lot of work for a phone.
    const far=b=>Math.hypot(b.x-g.p.x,b.y-g.p.y);
    g.blobs=[g.p,...g.blobs.filter(b=>b!==g.p).sort((a,b)=>far(a)-far(b)).slice(0,4)];
    for(const t of g.things)t.prey=t.eye=null;
    this.guesses.clear();
    for(const p of g.blobs){
      p.cells.clear();p.near=null;p.cool=0;
      p.relicAt=Math.max(p.relicAt,g.time+300);
      if(p===g.p)continue;
      p.kind='computer';
      p.brain=brain();
    }
    for(const t of g.things)if(t.key<0&&t.kind!==KING&&!t.ends)t.ends=g.time+900;
    if(g.moon)g.moon.wait=Math.max(g.moon.wait,60);
  }
}
