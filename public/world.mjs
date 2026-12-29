// The rules of the island. One idea: what your loop goes around is yours.
export const N=150,MID=N/2,RADIUS=72,HZ=30,SPEED=9,TURN=8.5,SEATS=24;
export const VOTE=5; // Percent of the island that earns a vote.
export const COIN=0,SLIME=1,CHEST=2,GOLD=3;
export const WORTH=[2,4,10,25];
export const POWERS=['sauce','bubble','splash'];
export const KING={r:2.5,pace:3.1,worth:60,away:35*HZ,bounty:25};
// It smokes, stands there and sinks again. Whoever loops it gets so many splats of land.
export const VOLCANO={smoke:5*HZ,stay:40*HZ,every:60*HZ,blobs:10};
const CRUMB=12; // Cells that slop from the sky always leave to a rival.
const STOCK=[46,16,8,1],SPARED=5*HZ;

export const at=(x,y)=>Math.floor(y)*N+Math.floor(x);
export const isle=new Uint8Array(N*N);
export let LAND=0;
for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(Math.hypot(x+.5-MID,y+.5-MID)<RADIUS+.8){isle[y*N+x]=1;LAND++;}
export const percent=land=>land/LAND*100;
export const turnTo=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// One step of walking. The browser runs this ahead of the server, so it depends on nothing else.
export function stride(p,want,fast){
  const most=TURN/HZ,by=turnTo(p.dir,want);
  p.dir=turnTo(0,p.dir+Math.max(-most,Math.min(most,by)));
  const len=SPEED/HZ*(fast?1.4:1);
  p.x+=Math.cos(p.dir)*len;p.y+=Math.sin(p.dir)*len;
  // Slide along the beach.
  const dx=p.x-MID,dy=p.y-MID,d=Math.hypot(dx,dy);
  if(d>RADIUS){p.x=MID+dx/d*RADIUS;p.y=MID+dy/d*RADIUS;}
}
// Cells as [start,length,start,length...]
export function runs(cells){
  const sorted=Int32Array.from(cells).sort(),out=[];
  let from=-2,n=0;
  for(const c of sorted){
    if(c===from+n){n++;continue;}
    if(n)out.push(from,n);
    from=c;n=1;
  }
  if(n)out.push(from,n);
  return out;
}

export class World{
  time=0;ids=0;items=new Map();players=new Map();king=null;crown=null;kingAt=6*HZ;volcano=null;volcanoAt=20*HZ;rain=[];
  owner=new Uint8Array(N*N);
  trail=new Uint32Array(N*N); // One bit for each seat.
  #seen=new Uint8Array(N*N);
  constructor({random=Math.random,emit=()=>{}}={}){
    this.random=random;this.emit=emit;
    for(let kind=0;kind<3;kind++)for(let i=0;i<STOCK[kind];i++)this.stock(kind);
  }
  get alive(){return [...this.players.values()];}
  spot(margin=3){
    const a=this.random()*2*Math.PI,d=Math.sqrt(this.random())*(RADIUS-margin);
    return [MID+Math.cos(a)*d,MID+Math.sin(a)*d];
  }
  // --- Things to loop ---
  stock(kind){
    for(let i=0;i<20;i++){
      const [x,y]=this.spot();
      if(!this.owner[at(x,y)])return this.put(kind,x,y);
    }
  }
  put(kind,x,y){
    const d=Math.hypot(x-MID,y-MID)/(RADIUS-1);
    if(d>1){x=MID+(x-MID)/d;y=MID+(y-MID)/d;}
    const item={id:++this.ids,kind,x:Math.round(x*10)/10,y:Math.round(y*10)/10,hop:this.time+20+Math.floor(this.random()*50)};
    this.items.set(item.id,item);
    this.emit('item',item.id,kind,item.x,item.y);
    this.settle(item);
    return item;
  }
  // Whatever lies on somebody's land belongs to them.
  settle(item){
    const p=this.players.get(this.owner[at(item.x,item.y)]);
    if(!p||!this.items.delete(item.id))return;
    const power=item.kind===CHEST?POWERS[Math.floor(this.random()*3)]:'';
    p.coins+=WORTH[item.kind];
    p.loot[item.kind]++;
    this.emit('loot',item.id,p.id,item.kind,power);
    if(power==='splash')p.splash=true;
    else if(power)p[power]=this.time+(power==='sauce'?9:12)*HZ;
  }
  // --- Coming and going ---
  // The emptiest of a few places, far from the others.
  home(){
    let best,most=-Infinity;
    for(let i=0;i<40;i++){
      const [x,y]=this.spot(9);
      let far=30;
      for(const p of this.players.values())far=Math.min(far,Math.hypot(p.x-x,p.y-y));
      if(this.king)far=Math.min(far,Math.hypot(this.king.x-x,this.king.y-y));
      if(this.volcano)far=Math.min(far,Math.hypot(this.volcano.x-x,this.volcano.y-y)*2-20);
      let taken=0;
      for(let dy=-6;dy<=6;dy+=2)for(let dx=-6;dx<=6;dx+=2)if(this.owner[at(x+dx,y+dy)])taken++;
      const score=far-taken*1.2;
      if(score>most){most=score;best=[x,y];}
    }
    return best;
  }
  enter(p){
    let id=1;
    while(this.players.has(id))id++;
    if(id>SEATS)return null;
    const [x,y]=this.home();
    Object.assign(p,{id,x,y,dir:Math.atan2(MID-y,MID-x),out:false,trip:p.trip||0,cells:[],points:[],land:0,top:0,coins:0,kills:0,kings:0,loot:[0,0,0,0],
      sauce:0,bubble:0,splash:false,spared:this.time+SPARED,born:this.time,box:[N,N,0,0]});
    p.want=p.dir;
    this.players.set(id,p);
    this.emit('in',id,p.name,p.bot?1:0,p.hat||0);
    this.claim(p,this.disc(x,y,3.4),false);
    return p;
  }
  disc(x,y,r){
    const cells=[];
    for(let cy=Math.max(0,Math.floor(y-r));cy<=Math.min(N-1,y+r);cy++)for(let cx=Math.max(0,Math.floor(x-r));cx<=Math.min(N-1,x+r);cx++)
      if(Math.hypot(cx+.5-x,cy+.5-y)<r&&isle[cy*N+cx])cells.push(cy*N+cx);
    return cells;
  }
  // Gone, with everything it had. how: cut, loop, land, king or left.
  splat(p,by,how){
    if(this.players.get(p.id)!==p)return;
    this.unwind(p);
    this.players.delete(p.id);
    for(let i=0;i<N*N;i++)if(this.owner[i]===p.id)this.owner[i]=0;
    const share=percent(p.land),killer=by&&this.players.get(by.id)===by?by:null;
    if(killer){killer.kills++;killer.coins+=10;}
    this.emit('splat',p.id,killer?.id||0,how);
    const crowned=this.crown===p;
    if(crowned){
      if(killer)killer.coins+=KING.bounty;
      this.passCrown(p,killer);
    }
    p.end={how,by:killer,crowned};
    if(how!=='left')for(let i=0,n=Math.min(12,3+Math.floor(share/2));i<n;i++){
      const a=this.random()*2*Math.PI,d=1+this.random()*4;
      this.put(COIN,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);
    }
    this.onsplat?.(p);
  }
  unwind(p){
    const keep=~(1<<p.id-1);
    for(const c of p.cells)this.trail[c]&=keep;
    p.cells=[];p.points=[];p.out=false;
  }
  safe(p){return p.spared>this.time||p.bubble>this.time;}
  // --- Land ---
  // Takes cells for p. With a loop, whoever is inside goes too. rain: it fell from the sky.
  claim(p,cells,loop,rain=false){
    const took=[],robbed=new Set(),{owner}=this;
    for(const c of cells){
      const o=owner[c];
      if(o===p.id)continue;
      if(o){
        const v=this.players.get(o);
        // The patch of somebody who has just arrived stays theirs.
        if(v.spared>this.time)continue;
        v.land--;robbed.add(v);
      }
      owner[c]=p.id;took.push(c);
      const x=c%N,y=(c-x)/N,b=p.box;
      if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
    }
    p.land+=took.length;
    p.top=Math.max(p.top,percent(p.land));
    if(!took.length)return;
    this.emit('land',p.id,rain?2:loop?1:0,...runs(took));
    if(loop){
      const inside=new Set(took);
      for(const v of this.alive)if(v!==p&&inside.has(at(v.x,v.y))&&v.spared<=this.time)this.splat(v,p,'loop');
      const {king}=this;
      if(king&&inside.has(at(king.x,king.y))){
        this.king=null;this.kingAt=this.time+KING.away;
        p.kings++;p.coins+=KING.worth;
        this.emit('king',p.id);
        this.passCrown(king,p);
      }
    }
    for(const v of robbed)if(v.land<=0)this.splat(v,p,'land');
    for(const item of [...this.items.values()])if(owner[at(item.x,item.y)])this.settle(item);
    // Nobody owns the ground under a volcano, until somebody does.
    if(this.volcano&&owner[at(this.volcano.x,this.volcano.y)]===p.id)this.erupt(p);
  }
  // Back home: the tail turns into land, and so does everything it closed in.
  close(p){
    const {cells}=p,{owner}=this,seen=this.#seen,b=p.box;
    let [l,t,r,d]=b;
    for(const c of cells){const x=c%N,y=(c-x)/N;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y);}
    l--;t--;r++;d++;
    l=Math.max(0,l);t=Math.max(0,t);r=Math.min(N-1,r);d=Math.min(N-1,d);
    // 1: a wall, 2: reached from outside or already counted.
    seen.fill(0);
    for(const c of cells)seen[c]=1;
    const pour=(start,list)=>{
      seen[start]=2;
      const todo=[start];
      while(todo.length){
        const c=todo.pop(),x=c%N,y=(c-x)/N;
        list?.push(c);
        if(x>l)step(c-1);if(x<r)step(c+1);if(y>t)step(c-N);if(y<d)step(c+N);
      }
      function step(c){if(!seen[c]&&owner[c]!==p.id){seen[c]=2;todo.push(c);}}
    };
    const edge=c=>{if(!seen[c]&&owner[c]!==p.id)pour(c);};
    for(let x=l;x<=r;x++){edge(t*N+x);edge(d*N+x);}
    for(let y=t;y<=d;y++){edge(y*N+l);edge(y*N+r);}
    // Only what this very tail closed in. An old hole elsewhere is left alone.
    const take=[...cells];
    for(const c of cells)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const x=c%N+dx,y=Math.floor(c/N)+dy;
      if(x<l||x>r||y<t||y>d)continue;
      const o=y*N+x;
      if(!seen[o]&&owner[o]!==p.id)pour(o,take);
    }
    this.unwind(p);
    this.claim(p,take.filter(c=>isle[c]),true);
  }
  // --- One tick ---
  walk(p,want){
    const x0=p.x,y0=p.y;
    p.want=want;
    stride(p,want,p.sauce>this.time);
    // Every cell on the way, corner cells too, so that a tail never leaks.
    let cx=Math.floor(x0),cy=Math.floor(y0);
    const ex=Math.floor(p.x),ey=Math.floor(p.y);
    const visit=()=>{
      const c=cy*N+cx;
      if(this.owner[c]===p.id){if(p.out)this.close(p);return;}
      if(!p.out){p.out=true;p.trip++;}
      const bit=1<<p.id-1;
      if(!(this.trail[c]&bit)){this.trail[c]|=bit;p.cells.push(c);}
    };
    while(cx!==ex||cy!==ey){
      if(cx!==ex)cx+=Math.sign(ex-cx);else cy+=Math.sign(ey-cy);
      visit();
    }
    if(!p.out)visit();
    const end=p.points.at(-1);
    if(p.out&&!(end&&Math.hypot(end[0]-p.x,end[1]-p.y)<.55))p.points.push([p.x,p.y]);
  }
  // Whose tails are touched from here, further than a body behind their heads.
  touched(x,y,r,not){
    const hit=new Set();
    for(const c of this.disc(x,y,r)){
      let bits=this.trail[c];
      if(not)bits&=~(1<<not.id-1);
      while(bits){
        const id=32-Math.clz32(bits&-bits);
        bits&=bits-1;
        const v=this.players.get(id);
        if(v&&Math.hypot(c%N+.5-v.x,Math.floor(c/N)+.5-v.y)>1.7)hit.add(v);
      }
    }
    return hit;
  }
  tick(){
    this.time++;
    const cuts=[];
    for(const p of this.alive){
      for(const v of this.touched(p.x,p.y,.95,p)){
        if(!this.safe(v))cuts.push([v,p,v.trip]);
        else if(!(v.clang>this.time)){v.clang=this.time+15;this.emit('clang',v.id,p.id);}
      }
      if(p.splash){p.splash=false;this.claim(p,this.disc(p.x,p.y,7),false);}
    }
    // Two who cross at the same moment both go.
    for(const [v,p,trip] of cuts)if(v.out&&v.trip===trip)this.splat(v,p,'cut');
    this.reign();
    this.rumble();
    for(const item of [...this.items.values()]){
      if(item.kind!==SLIME&&item.kind!==GOLD||item.hop>this.time)continue;
      item.hop=this.time+(item.kind===GOLD?16:32)+Math.floor(this.random()*30);
      const a=this.random()*2*Math.PI,len=item.kind===GOLD?3:2,x=item.x+Math.cos(a)*len,y=item.y+Math.sin(a)*len;
      if(Math.hypot(x-MID,y-MID)>RADIUS-1)continue;
      item.x=Math.round(x*10)/10;item.y=Math.round(y*10)/10;
      this.emit('hop',item.id,item.x,item.y);
      this.settle(item);
    }
    if(this.time%12===0){
      const have=[0,0,0,0];
      for(const i of this.items.values())have[i.kind]++;
      const kind=this.time/12%4;
      if(have[kind]<STOCK[kind]&&(kind!==GOLD||this.random()<.08))this.stock(kind);
    }
  }
  // --- The volcano ---
  // Free ground, away from everybody, so that it takes a race to get there.
  vent(){
    let best=null,most=-Infinity;
    for(let i=0;i<60;i++){
      const [x,y]=this.spot(9).map(n=>Math.floor(n)+.5);
      if(this.owner[at(x,y)])continue;
      let score=16;
      for(const p of this.players.values())score=Math.min(score,Math.hypot(p.x-x,p.y-y));
      for(let dy=-8;dy<=8;dy+=2)for(let dx=-8;dx<=8;dx+=2)if(this.owner[at(x+dx,y+dy)])score-=.5;
      if(score>most){most=score;best=[x,y];}
    }
    return best;
  }
  rumble(){
    if(this.rain.length){
      const due=this.rain.filter(b=>b.at<=this.time);
      this.rain=this.rain.filter(b=>b.at>this.time);
      for(const b of due)if(this.players.get(b.p.id)===b.p)this.drip(b);
    }
    const v=this.volcano;
    if(!v){
      if(this.time<this.volcanoAt)return;
      const place=this.vent();
      if(!place){this.volcanoAt=this.time+2*HZ;return;}
      const [x,y]=place,up=this.time+VOLCANO.smoke;
      this.volcano={x,y,up,until:up+VOLCANO.stay};
      return this.emit('smoke',x,y,up,up+VOLCANO.stay);
    }
    if(this.time===v.up)this.emit('rise',v.x,v.y);
    if(this.time>=v.until){this.calm();this.emit('burp',v.x,v.y);}
  }
  // Gone. The next one comes about a minute after this one did, but never right away.
  calm(){
    const born=this.volcano.up-VOLCANO.smoke;
    this.volcano=null;
    this.volcanoAt=Math.max(this.time+15*HZ,born+VOLCANO.every+Math.floor((this.random()-.5)*16*HZ));
  }
  // Slop flies everywhere, in turns near and far, and becomes land where it comes down.
  erupt(p){
    const {x,y}=this.volcano,blobs=[];
    this.calm();
    for(let i=0;i<VOLCANO.blobs;i++){
      let to,far;
      for(let n=0;n<30;n++){
        const a=(i+this.random()+(n>3?this.random()*VOLCANO.blobs:0))/VOLCANO.blobs*2*Math.PI;
        far=i%2?18+this.random()*20:7+this.random()*7;
        to=[x+Math.cos(a)*far,y+Math.sin(a)*far];
        if(Math.hypot(to[0]-MID,to[1]-MID)<RADIUS-4)break;
      }
      const wait=Math.round(22+far*.8+i*1.5),[bx,by,r]=[...to,2.6+this.random()].map(n=>Math.round(n*10)/10);
      this.rain.push({p,x:bx,y:by,r,at:this.time+wait});
      blobs.push(bx,by,r,wait);
    }
    this.emit('erupt',p.id,x,y,...blobs);
  }
  // A bite out of a rival's land at most: slop from the sky never finishes anybody off.
  drip({p,x,y,r}){
    const cells=this.disc(x,y,r),bite=new Map();
    for(const c of cells)bite.set(this.owner[c],(bite.get(this.owner[c])||0)+1);
    this.claim(p,cells.filter(c=>{
      const v=this.players.get(this.owner[c]);
      return !v||v===p||v.land-bite.get(v.id)>=CRUMB;
    }),false,true);
  }
  // Only a loop starts the clock. The King has no seat, and a departure
  // without a living killer leaves the crown off the board until he returns.
  passCrown(from,to){
    this.crown=to?.id?to:null;
    this.emit('crown',to?.id||0,from.id||0,from.x,from.y,to?this.kingAt:0);
  }
  // The King strolls past people's borders and tramples the tails in his way.
  reign(){
    let {king}=this;
    if(!king){
      if(this.time<this.kingAt)return;
      const [x,y]=this.home();
      this.king={x,y,dir:0,goal:null,until:0};
      if(this.crown)this.passCrown(this.crown,this.king);
      return this.emit('kingin');
    }
    if(!king.goal||king.until<this.time||Math.hypot(king.goal[0]-king.x,king.goal[1]-king.y)<2){
      let goal=this.spot(8);
      for(let i=0;i<12&&this.owner[at(...goal)];i++){
        const p=this.alive[Math.floor(this.random()*this.players.size)];
        goal=this.spot(8);
        if(p&&i<6)goal=[p.x+(goal[0]-MID)*.35,p.y+(goal[1]-MID)*.35];
        if(Math.hypot(goal[0]-MID,goal[1]-MID)>RADIUS-6)goal=this.spot(8);
      }
      king.goal=goal;king.until=this.time+12*HZ;
    }
    const by=turnTo(king.dir,Math.atan2(king.goal[1]-king.y,king.goal[0]-king.x));
    king.dir=turnTo(0,king.dir+Math.max(-.07,Math.min(.07,by)));
    king.x+=Math.cos(king.dir)*KING.pace/HZ;king.y+=Math.sin(king.dir)*KING.pace/HZ;
    for(const v of this.touched(king.x,king.y,KING.r*.72)){
      if(!this.safe(v))this.splat(v,null,'king');
    }
  }
}
