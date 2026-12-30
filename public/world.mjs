// The rules of the island. One idea: what your loop goes around is yours.
import {extractContour,normalizeContour,matchNormalized,classifyPotato,POTATO_RANK,SHAPE_MIN_CELLS,SHAPE_STAY} from './shapes.mjs';
export const N=150,MID=N/2,RADIUS=72,HZ=30,SPEED=9,TURN=8.5,SEATS=24;
export const VOTE=5; // Percent of the island that earns a vote.
export const COIN=0,SLIME=1,CHEST=2,GOLD=3;
export const WORTH=[2,4,10,25];
export const POWERS=['sauce','bubble','splash'];
export const KING={r:2.5,pace:3.1,worth:60,away:35*HZ,bounty:25};
// It smokes, stands there and sinks again. Whoever loops it gets so many splats of land.
export const VOLCANO={smoke:5*HZ,stay:40*HZ,every:60*HZ,blobs:10};
// A lost duckling sits peeping until looped; its giant mum stomps straight across the island.
export const DUCK={every:90*HZ,stay:45*HZ,warn:1*HZ,walk:6*HZ,minSpeed:9,maxSpeed:18,stride:5,bodyR:3.6,dizzy:5*HZ,dive:54};
// A nervous hermit crab shuffles around with a house on its back. Loop it to wear the house as armor.
export const CRAB={every:75*HZ,stay:45*HZ,wear:40*HZ,wobble:5*HZ,bounty:5,pace:2.3,flee:7.5,peekFor:Math.round(2.4*HZ),houses:['','TEAPOT','BOOT','CASTLE']};
// A cannon asleep in the sand. Loop it and it fires you across the island, where you land in a puddle of new land.
// far: how far it shoots, near: the least on a small beach. r: the puddle, about 1% of the island.
// every: with the wait for its turn that makes about 108 seconds.
export const CANNON={every:95*HZ,stay:45*HZ,gulp:15,aim:2*HZ,far:46,near:24,turn:.14,r:7.3,after:3*HZ,dizzy:5*HZ};
// A sneaky masked raccoon tiptoes onto the sand. Loop it to send it robbing the leader (or second place if you lead).
export const RACCOON={every:80*HZ,stay:45*HZ,tiptoe:1.9,glanceFor:Math.round(1.8*HZ),salute:Math.round(.75*HZ),sprint:12,carry:7.4,flee:10.5,bite:7.2,maxBite:95,splash:3.8,loot:15,catchR:2.0,maxHeist:28*HZ};
// A mouse paints the sea until looped, then copies the next loop onto a distant canvas.
export const ARTIST={every:75*HZ,stay:45*HZ,paint:8*HZ,signature:15*HZ};
// A giant beach ball. Loop it and it bounces across the island in your color, until somebody heads it away from you.
// fly: from every header, rally: at most in all. hop: about how far it is from one bounce to the next.
// touch: how close a head has to be, cut: how wide it rolls over tails. stamp, pop: the splashes of land.
export const BALL={every:80*HZ,stay:45*HZ,fly:8*HZ,rally:30*HZ,speed:20,hop:14,r:2.3,touch:3.3,cut:1.6,stamp:2.9,pop:6,edge:RADIUS-1.5,again:12};
// Whoever is splatted leaves a grumpy ghost. It works for whoever loops it, and haunts the killer.
export const GHOST={stay:20*HZ,most:3,haunt:8*HZ,revenge:12*HZ,burst:6,step:8};
// Night falls on the whole island at once: 5s sunset, 45s dark, 3s sunrise. First after ~2m, then every 4m.
export const NIGHT={first:120*HZ,every:240*HZ,sunset:5*HZ,dark:45*HZ,dawn:3*HZ,clouds:7,perCloud:3,maxWild:22,botMax:3,maxCarry:24,pickup:2.3,scatterWait:10,sprinkle:2.0};
// Two who meet nose to nose while both are out tie their tails together. reach: how close, tail: cells each has to have behind them,
// face, across: how straight at each other they have to be walking. truce: they leave each other alone for a while afterwards.
export const KNOT={reach:3.2,tail:10,face:1.2,across:-.3,worth:10,truce:3*HZ};
// A message in a bottle rolls onto the beach for people, never for bots. roll: how long it takes to roll in, reach: how close to pick it up,
// near, far: how far from the feet of somebody it comes to rest, peril: a rival this close to a tail means not now, home: how long at home until the cork pops.
export const BOTTLE={first:14*HZ,every:50*HZ,stay:45*HZ,most:2,roll:Math.round(1.4*HZ),reach:1.9,near:7,far:16,peril:9,settle:7*HZ,home:4};
const CRUMB=12; // Cells that slop from the sky and ghosts always leave to a rival.
const STOCK=[46,16,8,1],SPARED=5*HZ;

export const at=(x,y)=>Math.floor(y)*N+Math.floor(x);
export const isle=new Uint8Array(N*N);
export let LAND=0;
for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(Math.hypot(x+.5-MID,y+.5-MID)<RADIUS+.8){isle[y*N+x]=1;LAND++;}
export const percent=land=>land/LAND*100;
export const turnTo=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
// Where a wild firefly is at tick `now`. Deterministic so server and browsers agree without per-tick news.
export function fireflyAt(f,now){
  let x=f.x,y=f.y;
  if(f.fx!==undefined&&now<f.at+NIGHT.scatterWait){
    const u=Math.max(0,Math.min(1,(now-f.at)/NIGHT.scatterWait)),e=1-(1-u)*(1-u);
    x=f.fx+(f.x-f.fx)*e;y=f.fy+(f.y-f.fy)*e;
  }else{
    const t=now/HZ;
    x+=Math.sin(t*1.15+f.a)*1.5+Math.cos(t*.67+f.a*1.7)*.7;
    y+=Math.cos(t*1.03+f.a*1.3)*1.3+Math.sin(t*.59+f.a*.7)*.6;
  }
  const dx=x-MID,dy=y-MID,d=Math.hypot(dx,dy);
  if(d>RADIUS-1.5){x=MID+dx/d*(RADIUS-1.5);y=MID+dy/d*(RADIUS-1.5);}
  return [x,y];
}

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
// 4-connected grid traversal from (x0,y0) to (x1,y1), so that a wall made of these cells never leaks.
export function lineCells(x0,y0,x1,y1,visit){
  let cx=Math.max(0,Math.min(N-1,Math.floor(x0))),cy=Math.max(0,Math.min(N-1,Math.floor(y0)));
  const ex=Math.max(0,Math.min(N-1,Math.floor(x1))),ey=Math.max(0,Math.min(N-1,Math.floor(y1)));
  visit(cy*N+cx);
  const dx=x1-x0,dy=y1-y0,sx=Math.sign(ex-cx),sy=Math.sign(ey-cy);
  const stepX=sx?Math.abs(1/(dx||1e-9)):Infinity,stepY=sy?Math.abs(1/(dy||1e-9)):Infinity;
  let tx=sx>0?(cx+1-x0)*stepX:sx<0?(x0-cx)*stepX:Infinity;
  let ty=sy>0?(cy+1-y0)*stepY:sy<0?(y0-cy)*stepY:Infinity;
  while(cx!==ex||cy!==ey){
    if(cx!==ex&&(cy===ey||tx<=ty)){cx+=sx;tx+=stepX;}
    else{cy+=sy;ty+=stepY;}
    visit(cy*N+cx);
  }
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
  time=0;ids=0;items=new Map();players=new Map();king=null;crown=null;kingAt=6*HZ;volcano=null;volcanoAt=20*HZ;rain=[];duck=null;duckAt=80*HZ;mum=null;crab=null;crabAt=75*HZ;cannon=null;cannonAt=48*HZ;raccoon=null;raccoonAt=85*HZ;ghosts=[];haunts=[];
  artist=null;artistAt=46*HZ;signature=null;ball=null;ballAt=70*HZ;
  night=null;nightAt=NIGHT.first;flies=new Map();rockets=[];
  shapes=[];firsts=new Map();shapeDay=Math.floor(Date.now()/864e5);
  owner=new Uint8Array(N*N);
  bottles=new Map();bottleAt=BOTTLE.first;sea=null; // sea: where the messages come from. Without one no bottle ever washes up.
  trail=new Uint32Array(N*N); // One bit for each seat.
  ties=new Set(); // Every knot between two tails.
  #seen=new Uint8Array(N*N);
  constructor({random=Math.random,emit=()=>{},sea=null}={}){
    this.random=random;this.emit=emit;this.sea=sea;
    for(let kind=0;kind<3;kind++)for(let i=0;i<STOCK[kind];i++)this.stock(kind);
  }
  get alive(){return [...this.players.values()];}
  // Whoever has the stage. There is only ever one.
  get visitor(){return this.volcano||this.rain.length||this.duck||this.mum||this.crab||this.cannon||this.raccoon||this.artist||this.ball;}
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
  // The emptiest of a few places, far from the others. Whoever left a ghost starts a short walk away from it.
  home(p){
    let best,most=-Infinity;
    const mine=p?.guest&&this.ghosts.findLast(g=>g.guest===p.guest);
    for(let i=0;i<40;i++){
      const [x,y]=this.spot(9);
      let far=30;
      for(const p of this.players.values())far=Math.min(far,Math.hypot(p.x-x,p.y-y));
      if(this.king)far=Math.min(far,Math.hypot(this.king.x-x,this.king.y-y));
      if(this.volcano)far=Math.min(far,Math.hypot(this.volcano.x-x,this.volcano.y-y)*2-20);
      if(this.duck)far=Math.min(far,Math.hypot(this.duck.x-x,this.duck.y-y)*2-20);
      if(this.mum)far=Math.min(far,Math.hypot(this.mum.x-x,this.mum.y-y)-10);
      if(this.crab)far=Math.min(far,Math.hypot(this.crab.x-x,this.crab.y-y)*2-20);
      if(this.cannon)far=Math.min(far,Math.hypot(this.cannon.x-x,this.cannon.y-y)*2-20);
      if(this.raccoon)far=Math.min(far,Math.hypot(this.raccoon.x-x,this.raccoon.y-y)*2-20);
      if(this.ball)far=Math.min(far,Math.hypot(this.ball.x-x,this.ball.y-y)*2-20);
      const target=this.artist?.canvas||this.artist;
      if(target)far=Math.min(far,Math.hypot(target.x-x,target.y-y)*2-20);
      for(const g of this.ghosts)far=Math.min(far,Math.hypot(g.x-x,g.y-y)*2);
      let taken=0;
      for(let dy=-6;dy<=6;dy+=2)for(let dx=-6;dx<=6;dx+=2)if(this.owner[at(x+dx,y+dy)])taken++;
      const score=far-taken*1.2-(mine?Math.abs(Math.hypot(mine.x-x,mine.y-y)-20)*.6:0);
      if(score>most){most=score;best=[x,y];}
    }
    return best;
  }
  enter(p){
    let id=1;
    while(this.players.has(id))id++;
    if(id>SEATS)return null;
    const [x,y]=this.home(p);
    Object.assign(p,{id,x,y,dir:Math.atan2(MID-y,MID-x),out:false,trip:p.trip||0,cells:[],points:[],land:0,top:0,coins:0,kills:0,kings:0,loot:[0,0,0,0],
      bottle:null,home:0,best:null,sauce:0,bubble:0,splash:false,house:0,houseUntil:0,shot:false,flies:0,knot:null,friend:null,truce:0,spared:this.time+SPARED,born:this.time,box:[N,N,0,0],curse:new Map()});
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
    if(this.artist?.p===p)this.packUp();
    if(this.artist?.thief===p){this.artist.thief=null;this.emit('stealart',0);}
    if(this.signature?.by===p.id)this.signature=null;
    if(this.shapes.length)this.shapes=this.shapes.filter(s=>s.id!==p.id);
    for(let i=0;i<N*N;i++)if(this.owner[i]===p.id)this.owner[i]=0;
    const share=percent(p.land),killer=by&&this.players.get(by.id)===by?by:null;
    if(killer){killer.kills++;killer.coins+=10;}
    this.emit('splat',p.id,killer?.id||0,how);
    const crowned=this.crown===p;
    if(crowned){
      if(killer)killer.coins+=KING.bounty;
      this.passCrown(p,killer);
    }
    p.end={how,by:killer,crowned,ghost:how==='left'?0:this.linger(p,how==='mum'?null:killer)};
    if(p.flies>0)this.scatterFlies(p,how);
    if(p.bottle)this.dropBottle(p);
    if(how!=='left')for(let i=0,n=Math.min(12,3+Math.floor(share/2));i<n;i++){
      const a=this.random()*2*Math.PI,d=1+this.random()*4;
      this.put(COIN,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);
    }
    this.onsplat?.(p);
  }
  unwind(p){
    // Without a tail there is nothing left to tie.
    if(p.knot)this.untie(p.knot);
    const keep=~(1<<p.id-1);
    for(const c of p.cells)this.trail[c]&=keep;
    p.cells=[];p.points=[];p.out=false;
  }
  safe(p){return p.spared>this.time||p.bubble>this.time;}
  // Something went through v's tail. In a knot that is the end of both, but a house takes the blow for the two of them.
  snip(v,by,how){
    if(!v.out||!this.here(v)||by&&this.friends(v,by))return;
    const q=this.mate(v);
    if(v.house&&v.land>0)return this.shatter(v,by);
    this.splat(v,by,how);
    if(!q||!this.here(q)||this.safe(q))return;
    if(q.house&&q.land>0)this.shatter(q,by);
    else this.splat(q,by,'knot');
  }
  // --- Land ---
  // Takes cells for p. With a loop, whoever is inside goes too. rain: it fell from the sky.
  // Nobody can get at somebody in the cannon or in the air (shot), wherever their land goes.
  claim(p,cells,loop,rain=false){
    const took=[],robbed=new Set(),{owner}=this,free=this.ghosts.filter(g=>owner[at(g.x,g.y)]!==p.id);
    // Keep the mouse and the blank canvas on sand until an actual loop wins them.
    const target=!loop&&(this.artist?.canvas||this.artist);
    const reserved=target?at(target.x,target.y):-1;
    for(const c of cells){
      if(c===reserved)continue;
      const o=owner[c];
      if(o===p.id)continue;
      if(o){
        const v=this.players.get(o);
        // The patch of somebody who has just arrived stays theirs.
        if(v.spared>this.time||this.friends(p,v))continue;
        // What a ghost has just taken can't be walked over and won back while it is still at it.
        if(this.cursed(p,c))continue;
        v.land--;robbed.add(v);
      }
      owner[c]=p.id;took.push(c);
      const x=c%N,y=(c-x)/N,b=p.box;
      if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
    }
    p.land+=took.length;
    p.top=Math.max(p.top,percent(p.land));
    if(!took.length)return;
    const mode=rain===true?2:rain||(loop?1:0);
    this.emit('land',p.id,mode,...runs(took));
    const caught=free.filter(g=>owner[at(g.x,g.y)]===p.id);
    if(caught.length)this.ghosts=this.ghosts.filter(g=>!caught.includes(g));
    if(loop){
      const inside=new Set(took);
      for(const v of this.alive)if(v!==p&&!v.shot&&inside.has(at(v.x,v.y))&&v.spared<=this.time&&!this.friends(p,v)){
        if(v.house&&v.land>0)this.shatter(v,p);
        else this.splat(v,p,'loop');
      }
      const {king}=this;
      if(king&&inside.has(at(king.x,king.y))){
        this.king=null;this.kingAt=this.time+KING.away;
        p.kings++;p.coins+=KING.worth;
        this.emit('king',p.id);
        this.passCrown(king,p);
      }
      const {crab}=this;
      if(crab&&inside.has(at(crab.x,crab.y)))this.catchCrab(p);
    }
    for(const v of robbed)if(v.land<=0&&!v.shot)this.splat(v,p,'land');
    for(const item of [...this.items.values()])if(owner[at(item.x,item.y)])this.settle(item);
    // Nobody owns the ground under a volcano or lost duckling, until somebody does.
    if(this.volcano&&owner[at(this.volcano.x,this.volcano.y)]===p.id)this.erupt(p);
    if(this.duck&&owner[at(this.duck.x,this.duck.y)]===p.id)this.rescue(p);
    for(const g of caught)this.cheer(p,g);
    const {cannon:n}=this;
    if(n&&!n.p&&owner[at(n.x,n.y)]===p.id&&this.here(p))this.gulp(p);
    if(loop&&this.artist&&this.here(p))this.paintLoop(p,took);
    const {raccoon:rc}=this;
    if(rc&&rc.state==='sneak'&&(loop||this.time>p.born)&&owner[at(rc.x,rc.y)]===p.id&&this.here(p))this.hireRaccoon(p);
    const {ball}=this;
    if(ball&&!ball.to&&owner[at(ball.x,ball.y)]===p.id&&this.here(p))this.header(p);
    if(loop&&!rain&&took.length>=SHAPE_MIN_CELLS&&this.here(p))this.judgeShape(p,took);
  }
  // Compare a decent-sized closed loop with the 40 silhouettes. Purely cosmetic: no coins, no extra land.
  judgeShape(p,took){
    if(p.shapedAt&&this.time-p.shapedAt<15)return;
    const ext=extractContour(took,N);
    if(!ext)return;
    const norm=normalizeContour(ext.poly,2),m=matchNormalized(norm);
    // The best drawing of this life goes along in a bottle. A shape beats any potato.
    if(p.guest&&this.sea){
      const rank=m?100+Math.round(m.score*100)+(this.firsts.has(m.idx)?0:40):POTATO_RANK[classifyPotato(norm,ext.cells).kind];
      if(!(p.best?.rank>=rank))p.best={rank,d:Array.from(norm.rx).flatMap((x,i)=>[Math.round(x*20),Math.round(norm.ry[i]*20)])};
    }
    if(!m)return;
    const day=Math.floor(Date.now()/864e5);
    if(day!==this.shapeDay){this.shapeDay=day;this.firsts.clear();}
    let first=0,firstName=this.firsts.get(m.idx)?.name||'';
    if(!p.bot&&!this.firsts.has(m.idx)){
      this.firsts.set(m.idx,{name:p.name,guestId:p.guest?.id||null});
      first=1;firstName=p.name;
    }
    const s={
      id:p.id,idx:m.idx,
      cx:Math.round(m.cx*10)/10,cy:Math.round(m.cy*10)/10,r:Math.round(m.r*10)/10,
      ang:Math.round(m.angle*100)/100,mirror:m.mirror?1:0,
      score:Math.round(m.score*100),runner:m.runner,
      first,firstName,born:this.time,until:this.time+SHAPE_STAY
    };
    p.shapedAt=this.time;
    this.shapes.push(s);
    if(this.shapes.length>12)this.shapes.shift();
    this.emit('shape',s.id,s.idx,s.cx,s.cy,s.r,s.ang,s.mirror,s.score,s.runner,s.first,s.firstName,s.born,s.until);
  }
  // Back home: the tail turns into land, and so does everything it closed in.
  close(p){
    if(p.knot)this.untie(p.knot,p);
    const take=this.enclose(p.cells,p.box,p.id,p.id);
    this.unwind(p);
    this.claim(p,take.filter(c=>isle[c]),true);
    if(p.flies>0&&this.here(p))this.launchFireworks(p);
  }
  // These cells and everything they close in together with the land of `one` and `two`. box: around that land.
  enclose(cells,[l,t,r,d],one,two){
    const {owner}=this,seen=this.#seen,wall=c=>owner[c]===one||owner[c]===two;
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
      function step(c){if(!seen[c]&&!wall(c)){seen[c]=2;todo.push(c);}}
    };
    const edge=c=>{if(!seen[c]&&!wall(c))pour(c);};
    for(let x=l;x<=r;x++){edge(t*N+x);edge(d*N+x);}
    for(let y=t;y<=d;y++){edge(y*N+l);edge(y*N+r);}
    // Only what this very tail closed in. An old hole elsewhere is left alone.
    const take=[...cells];
    for(const c of cells)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const x=c%N+dx,y=Math.floor(c/N)+dy;
      if(x<l||x>r||y<t||y>d)continue;
      const o=y*N+x;
      if(!seen[o]&&!wall(o))pour(o,take);
    }
    return take;
  }
  // --- Two tails, one loop ---
  mate(p){const k=p.knot;return k?k.a===p?k.b:k.a:null;}
  // Tied together, or a moment ago. They can't cut, loop or rob each other.
  friends(p,q){return !!p.knot&&p.knot===q.knot||p.friend===q&&p.truce>this.time;}
  ready(p){return p.out&&!p.knot&&!p.shot&&p.cells.length>=KNOT.tail;}
  // Nose to nose, both miles from home.
  meet(){
    const out=this.alive.filter(p=>this.ready(p)),faces=(p,q)=>Math.abs(turnTo(p.dir,Math.atan2(q.y-p.y,q.x-p.x)))<KNOT.face;
    for(let i=1;i<out.length;i++)for(let j=0;j<i;j++){
      const p=out[j],q=out[i];
      if(Math.hypot(p.x-q.x,p.y-q.y)>KNOT.reach||p.knot||q.knot||this.friends(p,q))continue;
      if(Math.cos(p.dir-q.dir)>KNOT.across||!faces(p,q)||!faces(q,p))continue;
      // On each other's land there would be nothing left to walk.
      if(this.owner[at(p.x,p.y)]===q.id||this.owner[at(q.x,q.y)]===p.id)continue;
      this.tie(p,q);
    }
  }
  tie(a,b){
    const [ax,ay,bx,by]=[a.x,a.y,b.x,b.y].map(n=>Math.round(n*100)/100),k={a,b,x:(ax+bx)/2,y:(ay+by)/2,ax,ay,bx,by};
    a.knot=b.knot=k;
    this.ties.add(k);
    // The ribbon between them: each has half of it, or the loop would leak right at the bow.
    const ribbon=[];
    lineCells(a.x,a.y,b.x,b.y,c=>ribbon.push(c));
    ribbon.forEach((c,i)=>{
      const p=i*2<ribbon.length?a:b,bit=1<<p.id-1;
      if(this.owner[c]===a.id||this.owner[c]===b.id||this.trail[c]&bit)return;
      this.trail[c]|=bit;p.cells.push(c);
    });
    this.emit('knot',...this.ribbon(k));
  }
  ribbon({a,b,x,y,ax,ay,bx,by}){return [a.id,b.id,Math.round(x*100)/100,Math.round(y*100)/100,ax,ay,bx,by];}
  part({a,b}){
    this.ties.delete(a.knot);
    a.knot=b.knot=null;
    a.friend=b;b.friend=a;
    a.truce=b.truce=this.time+KNOT.truce;
  }
  // The knot is undone. home: who went back to their own patch, if that is why.
  untie(k,home=null){
    this.part(k);
    this.emit('untie',k.a.id,k.b.id,home?.id||0);
  }
  // p has reached the land of the other one, and that closes the loop for both. The loose end of the other is pulled
  // straight to p's land. Everybody gets what is nearer to their own stretch of tail.
  unite(p){
    const k=p.knot,q=this.mate(p),end=this.nearestLand(p,q.x,q.y),mine=[...p.cells],its=[...q.cells];
    if(end)lineCells(q.x,q.y,...end,c=>its.push(c));
    const b=p.box,d=q.box,box=[Math.min(b[0],d[0]),Math.min(b[1],d[1]),Math.max(b[2],d[2]),Math.max(b[3],d[3])];
    const all=this.enclose([...mine,...its],box,p.id,q.id),half=new Uint8Array(N*N),halves=[[],[]];
    for(const c of all)half[c]=3;
    for(const c of mine)half[c]=1;
    for(const c of its)half[c]=2;
    const near=(cells,x,y)=>{let most=Infinity;for(const c of cells){const u=c%N,dx=u-x,dy=(c-u)/N-y,e=dx*dx+dy*dy;if(e<most)most=e;}return most;};
    for(const c of all){
      if(half[c]===3){const x=c%N,y=(c-x)/N;half[c]=near(mine,x,y)<near(its,x,y)?1:2;}
      if(isle[c])halves[half[c]-1].push(c);
    }
    // Where the ducklings meet: on the seam, a few steps from each of the two.
    const seam=v=>{
      let best=[k.x,k.y],most=Infinity;
      for(const c of halves[0])for(const o of [c-1,c+1,c-N,c+N])if(half[o]===2){
        const x=c%N+.5,y=Math.floor(c/N)+.5,e=Math.abs(Math.hypot(x-v.x,y-v.y)-4);
        if(e<most){most=e;best=[x,y];}
      }
      return best.map(n=>Math.round(n*10)/10);
    },spots=[...seam(p),...seam(q)];
    this.part(k);
    this.unwind(p);this.unwind(q);
    for(const v of [p,q]){
      v.coins+=KNOT.worth;
      // Nobody is stabbed in the back during the high fives.
      v.bubble=Math.max(v.bubble,this.time+KNOT.truce);
    }
    this.emit('unite',p.id,q.id,...spots);
    [p,q].forEach((v,i)=>{
      if(!this.here(v))return;
      this.claim(v,halves[i],true);
      if(v.flies>0&&this.here(v))this.launchFireworks(v);
    });
  }
  // --- One tick ---
  // want: a direction, or null for hands off the wheel.
  walk(p,want){
    if(p.shot){if(this.cannon?.p===p)this.cannon.want=want;return;}
    want??=p.dir;
    const x0=p.x,y0=p.y;
    p.want=want;
    stride(p,want,p.sauce>this.time);
    if(this.artist?.p===p){
      const x=Math.round(p.x*100),y=Math.round(p.y*100);
      this.artist.line.push(x,y);
      this.emit('stroke',x,y);
    }
    // Every cell on the way, corner cells too, so that a tail never leaks.
    let cx=Math.floor(x0),cy=Math.floor(y0);
    const ex=Math.floor(p.x),ey=Math.floor(p.y);
    const visit=()=>{
      const c=cy*N+cx;
      if(this.owner[c]===p.id){if(p.out)this.close(p);return;}
      if(p.knot&&this.owner[c]===this.mate(p).id)return this.unite(p);
      // Across the trail of one's own ghost is still at home.
      if(!p.out&&this.cursed(p,c))return;
      if(!p.out){p.out=true;p.trip++;}
      const bit=1<<p.id-1;
      if(!(this.trail[c]&bit)){this.trail[c]|=bit;p.cells.push(c);}
    };
    while(cx!==ex||cy!==ey){
      if(cx!==ex)cx+=Math.sign(ex-cx);else cy+=Math.sign(ey-cy);
      visit();
      // That loop went around the cannon.
      if(p.shot)return;
    }
    if(!p.out)visit();
    if(p.shot)return;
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
    this.meet();
    const cuts=[];
    for(const p of this.alive){
      if(!p.shot)for(const v of this.touched(p.x,p.y,.95,p)){
        if(this.friends(p,v))continue;
        if(!this.safe(v))cuts.push([v,p,v.trip]);
        else if(!(v.clang>this.time)){v.clang=this.time+15;this.emit('clang',v.id,p.id);}
      }
      if(p.splash){p.splash=false;this.claim(p,this.disc(p.x,p.y,7),false);}
    }
    // Two who cross at the same moment both go, unless a crab house saves them.
    for(const [v,p,trip] of cuts)if(v.trip===trip)this.snip(v,p,'cut');
    this.reign();
    this.rumble();
    this.waddleMum();
    this.shuffleCrab();
    this.snore();
    this.prowl();
    this.sketch();
    this.volley();
    this.spook();
    this.daylight();
    this.tide();
    if(this.shapes.length)this.shapes=this.shapes.filter(s=>s.until>this.time);
    if(this.time%300===0){const day=Math.floor(Date.now()/864e5);if(day!==this.shapeDay){this.shapeDay=day;this.firsts.clear();}}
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
  // --- Messages in bottles ---
  // Is a rival or the King close to this blob or its tail?
  stalked(p){
    if(!p.out)return false;
    const foes=this.alive.filter(q=>q!==p&&!q.shot&&!this.friends(p,q));
    if(this.king)foes.push(this.king);
    const close=(x,y)=>foes.some(q=>Math.hypot(q.x-x,q.y-y)<BOTTLE.peril);
    if(close(p.x,p.y))return true;
    for(let i=0;i<p.points.length;i+=3)if(close(...p.points[i]))return true;
    return false;
  }
  // The beach near somebody, a few steps away from their feet, and far from anybody who has to run.
  strand(p,busy){
    const {random}=this.sea,out=Math.hypot(p.x-MID,p.y-MID);
    let best=null,most=-Infinity;
    for(let i=0;i<24;i++){
      const a=(out>12?Math.atan2(p.y-MID,p.x-MID):random()*2*Math.PI)+(random()-.5)*(.3+i*.06),d=RADIUS-2.5-random()*3;
      const x=Math.round((MID+Math.cos(a)*d)*10)/10,y=Math.round((MID+Math.sin(a)*d)*10)/10,far=Math.hypot(x-p.x,y-p.y);
      if(far<BOTTLE.near||busy.some(q=>Math.hypot(q.x-x,q.y-y)<30))continue;
      const o=this.owner[at(x,y)],score=-Math.max(0,far-BOTTLE.far)-(o&&o!==p.id?10:0);
      if(score>most){most=score;best=[x,y];}
    }
    return best;
  }
  tide(){
    const {sea,time}=this;
    if(!sea)return;
    const folk=this.alive.filter(p=>p.guest&&!p.shot);
    for(const b of [...this.bottles.values()]){
      if(time>=b.until){this.bottles.delete(b.id);this.emit('bottlebye',b.id);continue;}
      if(time<b.at+BOTTLE.roll)continue;
      for(const p of folk){
        if(p.bottle||Math.hypot(p.x-b.x,p.y-b.y)>BOTTLE.reach)continue;
        // Which message is in it depends on who picks it up: nobody finds their own, or one they know.
        const note=sea.draw(p.guest);
        if(!note)continue;
        p.bottle=note;p.home=0;
        this.bottles.delete(b.id);
        this.emit('bottlegot',b.id,p.id);
        break;
      }
    }
    // Safely home, and only then does the cork pop.
    for(const p of folk)if(p.bottle){
      if(p.out)p.home=0;
      else if(++p.home>=BOTTLE.home){
        const note=p.bottle;
        p.bottle=null;
        this.emit('cork',p.id);
        this.onletter?.(p,note);
      }
    }
    if(time<this.bottleAt)return;
    this.bottleAt=time+2*HZ;
    if(this.bottles.size>=BOTTLE.most)return;
    const calm=folk.filter(p=>!this.stalked(p)),busy=folk.filter(p=>!calm.includes(p));
    const able=calm.filter(p=>!p.bottle&&time-p.born>=BOTTLE.settle&&sea.any(p.guest));
    if(!able.length)return;
    const place=this.strand(able[Math.floor(sea.random()*able.length)],busy);
    if(!place)return;
    const b={id:++this.ids,x:place[0],y:place[1],at:time,until:time+BOTTLE.stay};
    this.bottles.set(b.id,b);
    this.bottleAt=time+Math.round(BOTTLE.every*(.7+sea.random()*.6));
    this.emit('bottle',b.id,b.x,b.y,b.until);
  }
  // Back into the surf, for somebody else.
  dropBottle(p){
    this.sea.release(p.bottle);
    p.bottle=null;
    this.emit('bottlelost',Math.round(p.x*10)/10,Math.round(p.y*10)/10);
  }
  // --- The volcano ---
  // Free ground, away from everybody, so that it takes a race to get there.
  vent(nearPlayers=false){
    let best=null,most=-Infinity;
    for(let i=0;i<60;i++){
      const [x,y]=this.spot(9).map(n=>Math.floor(n)+.5);
      if(this.owner[at(x,y)])continue;
      let score=16;
      for(const p of this.players.values())score=Math.min(score,Math.hypot(p.x-x,p.y-y));
      if(nearPlayers){
        let distance=60;
        for(const p of this.players.values())if(!p.bot)distance=Math.min(distance,Math.hypot(p.x-x,p.y-y));
        score-=Math.abs(distance-18)*.5;
      }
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
      if(this.time<this.volcanoAt||this.visitor)return;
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
    this.rest();
  }
  // Volcano, duckling, crab, cannon, raccoon, artist and beach ball take turns. A moment of peace in between, then the cannon if it
  // is due (it loses its turn most easily), or else whoever has waited longest.
  rest(){
    const free=this.time+3*HZ;
    this.cannonAt=Math.max(this.cannonAt,free);
    ['volcanoAt','duckAt','crabAt','raccoonAt','artistAt','ballAt'].sort((a,b)=>this[a]-this[b]).forEach((due,i)=>{this[due]=Math.max(this[due],free+1+i);});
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
  // --- The lost duckling and its giant mum ---
  nextDuck(born){
    this.duckAt=Math.max(this.time+20*HZ,born+DUCK.every+Math.floor((this.random()-.5)*16*HZ));
  }
  // A big webbed footprint pointing along dir: heel, middle web and three splayed toes.
  footprint(x,y,dir){
    const fx=Math.cos(dir),fy=Math.sin(dir),rx=-fy,ry=fx;
    const pads=[
      [x-fx*1.1,y-fy*1.1,1.65],
      [x+fx*1.0,y+fy*1.0,1.7],
      [x+fx*2.25,y+fy*2.25,1.0],
      [x+fx*1.15-rx*1.45,y+fy*1.15-ry*1.45,1.15],
      [x+fx*1.15+rx*1.45,y+fy*1.15+ry*1.45,1.15]
    ];
    const cells=[];
    for(let cy=Math.max(0,Math.floor(y-4));cy<=Math.min(N-1,Math.ceil(y+4));cy++)
      for(let cx=Math.max(0,Math.floor(x-4));cx<=Math.min(N-1,Math.ceil(x+4));cx++){
        const c=cy*N+cx;
        if(!isle[c])continue;
        for(const [px,py,r] of pads)if((cx+.5-px)**2+(cy+.5-py)**2<r*r){cells.push(c);break;}
      }
    return cells;
  }
  // Footprints never take a newcomer's patch or anybody's last bit of land.
  stomp(p,x,y,dir){
    const cells=this.footprint(x,y,dir),left=new Map(),take=[];
    for(const c of cells){
      const o=this.owner[c];
      if(!o||o===p.id){take.push(c);continue;}
      const v=this.players.get(o);
      if(!v||v.spared>this.time)continue;
      const rem=left.get(o)??v.land;
      if(rem<=CRUMB)continue;
      left.set(o,rem-1);
      take.push(c);
    }
    this.claim(p,take,false,3);
  }
  // Gentle sideways bump for a safe player (newcomer grace or bubble).
  nudge(v,mx,my,dir){
    if(v.bumped>this.time)return;
    v.bumped=this.time+15;
    const rx=-Math.sin(dir),ry=Math.cos(dir),side=(v.x-mx)*rx+(v.y-my)*ry>=0?1:-1;
    const len=v.out?1.8:1.4,x0=v.x,y0=v.y;
    let nx=x0+rx*side*len,ny=y0+ry*side*len;
    const d=Math.hypot(nx-MID,ny-MID);
    if(d>RADIUS-.5){nx=MID+(nx-MID)/d*(RADIUS-.5);ny=MID+(ny-MID)/d*(RADIUS-.5);}
    v.x=nx;v.y=ny;
    if(v.out){
      let cx=Math.floor(x0),cy=Math.floor(y0);
      const ex=Math.floor(nx),ey=Math.floor(ny);
      const visit=()=>{
        const c=cy*N+cx;
        if(this.owner[c]===v.id){if(v.out)this.close(v);return;}
        const bit=1<<v.id-1;
        if(!(this.trail[c]&bit)){this.trail[c]|=bit;v.cells.push(c);}
      };
      while(cx!==ex||cy!==ey){
        if(cx!==ex)cx+=Math.sign(ex-cx);else cy+=Math.sign(ey-cy);
        visit();
      }
      if(v.out)v.points.push([v.x,v.y]);
    }
    this.emit('bump',v.id,Math.round(v.x*10)/10,Math.round(v.y*10)/10);
  }
  rescue(p){
    const {x:dx,y:dy,born}=this.duck;
    this.duck=null;
    let x0=p.x,y0=p.y;
    const d0=Math.hypot(x0-MID,y0-MID);
    if(d0>RADIUS-2){x0=MID+(x0-MID)/d0*(RADIUS-2);y0=MID+(y0-MID)/d0*(RADIUS-2);}
    const dir=p.dir,ux=Math.cos(dir),uy=Math.sin(dir),ox=x0-MID,oy=y0-MID;
    const b=ox*ux+oy*uy,c=ox*ox+oy*oy-(RADIUS-.8)**2;
    const dist=Math.max(1,-b+Math.sqrt(Math.max(0,b*b-c)));
    const ex=x0+ux*dist,ey=y0+uy*dist;
    const speed=Math.max(DUCK.minSpeed,Math.min(DUCK.maxSpeed,dist/(DUCK.walk/HZ)));
    const walkTicks=Math.max(1,Math.round(dist/speed*HZ));
    const go=this.time+DUCK.warn,atBeach=go+walkTicks,until=atBeach+DUCK.dive;
    this.mum={p,id:p.id,x0,y0,ex,ey,x:x0,y:y0,dir,speed,go,atBeach,until,dist,nextStep:0,side:1,dx,dy,born};
    this.emit('mum',p.id,Math.round(x0*10)/10,Math.round(y0*10)/10,Math.round(ex*10)/10,Math.round(ey*10)/10,
      Math.round(dir*100),go,atBeach,until,Math.round(dx*10)/10,Math.round(dy*10)/10);
  }
  waddleMum(){
    if(!this.duck&&!this.mum){
      if(this.time<this.duckAt||this.visitor)return;
      const place=this.vent();
      if(!place){this.duckAt=this.time+2*HZ;return;}
      const [x,y]=place;
      this.duck={x,y,born:this.time,until:this.time+DUCK.stay};
      return this.emit('duck',x,y,this.duck.until);
    }
    if(this.duck){
      if(this.time>=this.duck.until){
        const {x,y,born}=this.duck;
        this.duck=null;
        this.nextDuck(born);
        this.rest();
        this.emit('duckbye',x,y);
      }
      return;
    }
    const m=this.mum;
    if(this.time>=m.until){
      this.mum=null;
      this.nextDuck(m.born);
      this.rest();
      return;
    }
    if(this.time<m.go)return;
    if(this.time>=m.atBeach){
      if(this.time===m.atBeach){
        m.x=m.ex;m.y=m.ey;
        this.emit('mumdive',m.id,Math.round(m.ex*10)/10,Math.round(m.ey*10)/10,Math.round(m.dir*100));
      }
      return;
    }
    const u=Math.min(1,(this.time-m.go)/Math.max(1,m.atBeach-m.go));
    const travel=u*m.dist,ux=Math.cos(m.dir),uy=Math.sin(m.dir);
    m.x=m.x0+ux*travel;m.y=m.y0+uy*travel;
    const ownerAlive=this.players.get(m.p.id)===m.p;
    while(travel>=m.nextStep&&m.nextStep<=m.dist){
      const lat=m.side*1.25;
      const fx=m.x0+ux*m.nextStep-uy*lat,fy=m.y0+uy*m.nextStep+ux*lat;
      if(ownerAlive)this.stomp(m.p,fx,fy,m.dir);
      this.emit('foot',ownerAlive?m.id:0,Math.round(fx*10)/10,Math.round(fy*10)/10,Math.round(m.dir*100),m.side);
      m.side=-m.side;m.nextStep+=DUCK.stride;
    }
    // Tails in her way are splatted (credit to rescuer); safe players get a gentle bump.
    for(const v of this.touched(m.x,m.y,DUCK.bodyR,ownerAlive?m.p:null)){
      if(!this.safe(v))this.snip(v,ownerAlive?m.p:null,'mum');
      else this.nudge(v,m.x,m.y,m.dir);
    }
    for(const v of this.alive){
      if(v!==m.p&&this.safe(v)&&Math.hypot(v.x-m.x,v.y-m.y)<DUCK.bodyR+1.1)this.nudge(v,m.x,m.y,m.dir);
    }
    // Bumping into the Slop King knocks him onto his bottom dizzy for 5 seconds.
    const {king}=this;
    if(king&&!(king.dizzy>this.time)&&Math.hypot(king.x-m.x,king.y-m.y)<DUCK.bodyR+KING.r){
      const rx=-uy,ry=ux,side=(king.x-m.x)*rx+(king.y-m.y)*ry>=0?1:-1;
      king.x+=rx*side*2.8;king.y+=ry*side*2.8;
      const kd=Math.hypot(king.x-MID,king.y-MID);
      if(kd>RADIUS-4){king.x=MID+(king.x-MID)/kd*(RADIUS-4);king.y=MID+(king.y-MID)/kd*(RADIUS-4);}
      king.dizzy=this.time+DUCK.dizzy;
      this.emit('kingdizzy',Math.round(king.x*10)/10,Math.round(king.y*10)/10,king.dizzy);
    }
  }
  // --- The hermit crab and its house armor ---
  hasHouse(){return this.alive.some(p=>p.house);}
  nextCrab(born){
    this.crabAt=Math.max(this.time+20*HZ,born+CRAB.every+Math.floor((this.random()-.5)*14*HZ));
  }
  // An interior owned cell to snap back onto safely when a house shatters.
  safeHome(p){
    if(p.land<=0)return null;
    const [l,t,r,b]=p.box,{owner}=this;
    let best=null,bestScore=-1,bestDist=Infinity;
    for(let y=Math.max(0,t);y<=Math.min(N-1,b);y++){
      for(let x=Math.max(0,l);x<=Math.min(N-1,r);x++){
        const c=y*N+x;
        if(owner[c]!==p.id)continue;
        let n=0;
        if(x>0&&owner[c-1]===p.id)n++;
        if(x<N-1&&owner[c+1]===p.id)n++;
        if(y>0&&owner[c-N]===p.id)n++;
        if(y<N-1&&owner[c+N]===p.id)n++;
        const d=(x+.5-p.x)**2+(y+.5-p.y)**2;
        if(n>bestScore||n===bestScore&&d<bestDist){bestScore=n;bestDist=d;best=[x+.5,y+.5];}
      }
    }
    return best;
  }
  // The house saves you once: it shatters, your tail snaps back and you land safely at home.
  shatter(v,by){
    if(this.players.get(v.id)!==v||!v.house)return;
    const kind=v.house,oldX=v.x,oldY=v.y;
    v.house=0;v.houseUntil=0;
    const breaker=by&&this.here(by)&&by!==v?by:null;
    if(breaker)breaker.coins+=CRAB.bounty;
    this.unwind(v);
    v.trip++;
    const spot=this.safeHome(v);
    if(spot){v.x=spot[0];v.y=spot[1];}
    if(v.mind){v.mind.plan=null;v.mind.rush=null;}
    this.emit('shatter',v.id,breaker?.id||0,kind,Math.round(oldX*10)/10,Math.round(oldY*10)/10,Math.round(v.x*10)/10,Math.round(v.y*10)/10);
  }
  catchCrab(p){
    const {x,y,kind,born}=this.crab;
    this.crab=null;
    p.house=kind;p.houseUntil=this.time+CRAB.wear;
    this.nextCrab(born);
    this.rest();
    const a=Math.hypot(x-MID,y-MID)>1?Math.atan2(y-MID,x-MID):this.random()*2*Math.PI;
    const ex=MID+Math.cos(a)*(RADIUS+2),ey=MID+Math.sin(a)*(RADIUS+2);
    this.emit('crabpop',p.id,kind,Math.round(x*10)/10,Math.round(y*10)/10,Math.round(ex*10)/10,Math.round(ey*10)/10,p.houseUntil);
  }
  shuffleCrab(){
    for(const p of this.alive){
      if(p.house&&this.time>=p.houseUntil){
        const kind=p.house;
        p.house=0;p.houseUntil=0;
        this.emit('reclaim',p.id,kind,Math.round(p.x*10)/10,Math.round(p.y*10)/10);
      }
    }
    const c=this.crab;
    if(!c){
      if(this.time<this.crabAt||this.visitor||this.hasHouse())return;
      const place=this.vent();
      if(!place){this.crabAt=this.time+2*HZ;return;}
      const [x,y]=place,kind=1+Math.floor(this.random()*3),dir=this.random()*2*Math.PI-Math.PI;
      const nextPeek=this.time+Math.round((2.5+this.random()*2)*HZ);
      this.crab={x,y,dir,kind,born:this.time,until:this.time+CRAB.stay,goal:null,goalAt:0,peekUntil:0,nextPeek};
      return this.emit('crab',x,y,Math.round(dir*100),kind,this.crab.until);
    }
    if(this.time>=c.until){
      const {x,y,born}=c;
      this.crab=null;
      this.nextCrab(born);
      this.rest();
      return this.emit('crabbye',Math.round(x*10)/10,Math.round(y*10)/10);
    }
    if(this.time<c.peekUntil)return;
    if(this.time>=c.nextPeek){
      c.peekUntil=this.time+CRAB.peekFor;
      c.nextPeek=c.peekUntil+Math.round((3.5+this.random()*2.5)*HZ);
      return;
    }
    if(!c.goal||c.goalAt<this.time||Math.hypot(c.goal[0]-c.x,c.goal[1]-c.y)<2){
      let goal=this.spot(10);
      for(let i=0;i<12&&this.owner[at(...goal)];i++)goal=this.spot(10);
      c.goal=goal;c.goalAt=this.time+10*HZ;
    }
    const by=turnTo(c.dir,Math.atan2(c.goal[1]-c.y,c.goal[0]-c.x));
    c.dir=turnTo(0,c.dir+Math.max(-.08,Math.min(.08,by)));
    c.x+=Math.cos(c.dir)*CRAB.pace/HZ;c.y+=Math.sin(c.dir)*CRAB.pace/HZ;
    const d=Math.hypot(c.x-MID,c.y-MID);
    if(d>RADIUS-4){c.x=MID+(c.x-MID)/d*(RADIUS-4);c.y=MID+(c.y-MID)/d*(RADIUS-4);c.goal=null;}
  }
  // --- The sleeping cannon ---
  nextCannon(born){
    this.cannonAt=Math.max(this.time+20*HZ,born+CANNON.every+Math.floor((this.random()-.5)*14*HZ));
  }
  snore(){
    const c=this.cannon,n=this.time;
    if(!c){
      if(n<this.cannonAt||this.visitor)return;
      const place=this.vent();
      if(!place){this.cannonAt=n+2*HZ;return;}
      const [x,y]=place;
      this.cannon={x,y,born:n,until:n+CANNON.stay,p:null};
      return this.emit('cannon',x,y,this.cannon.until);
    }
    if(!c.p){if(n>=c.until)this.tuckIn();return;}
    const {p}=c,there=this.here(p);
    // Whoever was in there has left the island.
    if(!there&&n<c.fireAt)return this.tuckIn();
    // Steps from before the gulp don't count.
    if(n===c.aimAt)c.want=null;
    if(n>=c.aimAt&&n<c.fireAt)this.aim(c);
    if(n===c.fireAt){
      c.landAt=n+Math.round(20+Math.hypot(c.tx-c.x,c.ty-c.y)*.55);
      p.dir=Math.atan2(c.ty-c.y,c.tx-c.x);
      this.emit('boom',p.id,c.tx,c.ty,c.landAt);
    }
    if(there&&n>c.fireAt&&n<=c.landAt){
      // Over the heads of everybody.
      const u=(n-c.fireAt)/(c.landAt-c.fireAt);
      p.x=c.x+(c.tx-c.x)*u;p.y=c.y+(c.ty-c.y)*u;
      if(n===c.landAt){p.x=c.tx;p.y=c.ty;this.touchdown(p,c);}
    }
    if(n>=c.doneAt){this.cannon=null;this.nextCannon(c.born);this.rest();}
  }
  // Back under the sand without a shot.
  tuckIn(){
    const {x,y,born}=this.cannon;
    this.cannon=null;
    this.nextCannon(born);this.rest();
    this.emit('cannonbye',x,y);
  }
  // Where a shot in this direction comes down. Short of the beach, or null if that is too close by.
  reach(x,y,dir){
    const ux=Math.cos(dir),uy=Math.sin(dir),ox=x-MID,oy=y-MID,b=ox*ux+oy*uy,edge=RADIUS-9;
    const d=Math.min(CANNON.far,-b+Math.sqrt(Math.max(0,b*b+edge*edge-ox*ox-oy*oy)));
    return d<CANNON.near?null:[x+ux*d,y+uy*d].map(n=>Math.round(n*10)/10);
  }
  // The closest direction to `dir` that isn't out to sea.
  bearing(c,dir){
    for(let i=0;i<=64;i++)for(const s of i?[1,-1]:[1]){
      const a=dir+s*i*.05;
      if(this.reach(c.x,c.y,a))return turnTo(0,a);
    }
    return Math.atan2(MID-c.y,MID-c.x);
  }
  // Lots to win, far from what p has already.
  goodSpot(c,p){
    let best=0,most=-Infinity;
    const from=this.random()*2*Math.PI;
    for(let i=0;i<24;i++){
      const a=from+i*Math.PI/12,to=this.reach(c.x,c.y,a);
      if(!to)continue;
      const [x,y]=to;
      let score=0;
      for(let dy=-14;dy<=14;dy+=2)for(let dx=-14;dx<=14;dx+=2){
        const X=Math.floor(x+dx),Y=Math.floor(y+dy);
        if(X<0||Y<0||X>=N||Y>=N)continue;
        const v=this.players.get(this.owner[Y*N+X]),near=Math.hypot(dx,dy)<CANNON.r;
        if(v===p)score-=1.5;
        else if(near)score+=v?v.spared>this.time?-3:1.2:1;
      }
      for(const it of this.items.values())if(Math.hypot(it.x-x,it.y-y)<CANNON.r)score+=it.kind===CHEST?5:1;
      if(this.king&&Math.hypot(this.king.x-x,this.king.y-y)<CANNON.r)score+=8;
      if(score>most){most=score;best=a;}
    }
    return this.bearing(c,best);
  }
  point(c,dir){
    // A turn past the sea jumps to the other side of it.
    const to=this.reach(c.x,c.y,dir);
    c.dir=turnTo(0,dir);
    if(to)[c.tx,c.ty]=to;
  }
  aim(c){
    const goal=c.want===null?c.auto:this.bearing(c,c.want),by=turnTo(c.dir,goal);
    this.point(c,Math.abs(by)<=CANNON.turn?goal:c.dir+Math.sign(by)*CANNON.turn);
  }
  gulp(p){
    const c=this.cannon,n=this.time,x=Math.round(p.x*10)/10,y=Math.round(p.y*10)/10;
    this.unwind(p);
    Object.assign(p,{shot:true,x:c.x,y:c.y});
    Object.assign(c,{p,want:null,aimAt:n+CANNON.gulp,fireAt:n+CANNON.gulp+CANNON.aim,landAt:0,x0:x,y0:y,from:n});
    c.doneAt=c.fireAt+CANNON.after;
    c.auto=this.goodSpot(c,p);
    this.point(c,c.auto);
    this.emit('gulp',p.id,x,y,n,c.aimAt,c.fireAt,c.tx,c.ty);
  }
  // SPLAT: a puddle of land, and a boing for whoever stood there.
  touchdown(p,{tx:x,ty:y}){
    const {r}=CANNON;
    p.shot=false;
    if(p.mind)Object.assign(p.mind,{plan:null,rush:null,chase:null,next:0});
    this.emit('splot',p.id,x,y);
    // First those right under it, so that they don't lose more than their loop.
    for(const v of this.alive)if(v!==p&&!v.shot&&v.spared<=this.time&&Math.hypot(v.x-x,v.y-y)<r)this.boing(v,x,y);
    for(const v of this.touched(x,y,r,p)){
      if(!this.safe(v))this.snip(v,p,'cut');
    }
    // Next to the puddle, or its new owner couldn't loop him.
    const {king}=this;
    if(king&&Math.hypot(king.x-x,king.y-y)<r+KING.r*.5){
      [king.x,king.y]=this.aside(king,x,y,r+KING.r+.5,RADIUS-4);
      king.dizzy=this.time+CANNON.dizzy;
      this.emit('kingdizzy',king.x,king.y,king.dizzy);
    }
    // Never a newcomer's patch, or anybody's last bit. What is left to them is at the rim.
    const left=new Map(),take=[],far=c=>Math.hypot(c%N+.5-x,Math.floor(c/N)+.5-y);
    for(const c of this.disc(x,y,r).sort((a,b)=>far(a)-far(b))){
      const v=this.players.get(this.owner[c]);
      if(v&&v!==p){
        const rest=left.get(v)??v.land;
        if(v.spared>this.time||rest<=CRUMB)continue;
        left.set(v,rest-1);
      }
      take.push(c);
    }
    this.claim(p,take,false,5);
    // All they had was taken while they were in the air, and there was nothing to be had here.
    if(this.here(p)&&p.land<=0)this.splat(p,null,'land');
  }
  // The nearest place on the island at `d` from x,y, straight away from it if there is room.
  aside(v,x,y,d,edge){
    const a=Math.atan2(v.y-y,v.x-x);
    for(let i=0;i<=32;i++)for(const s of [1,-1]){
      const X=x+Math.cos(a+s*i*.1)*d,Y=y+Math.sin(a+s*i*.1)*d;
      if(Math.hypot(X-MID,Y-MID)<edge)return [X,Y].map(n=>Math.round(n*10)/10);
    }
    return [v.x,v.y];
  }
  boing(v,x,y){
    const from=[v.x,v.y].map(n=>Math.round(n*10)/10);
    this.unwind(v);
    v.trip++;
    [v.x,v.y]=this.aside(v,x,y,CANNON.r+2.5,RADIUS-1);
    if(v.mind)Object.assign(v.mind,{plan:null,rush:null,chase:null,next:0});
    this.emit('boing',v.id,...from,v.x,v.y);
  }
  // --- The sneaky raccoon ---
  nextRaccoon(born){
    this.raccoonAt=Math.max(this.time+20*HZ,born+RACCOON.every+Math.floor((this.random()-.5)*14*HZ));
  }
  // Exact nearest cell owned by p from (x,y), using p's bounding box.
  nearestLand(p,x,y){
    if(!p||p.land<=0)return null;
    const {owner}=this,[l,t,r,b]=p.box,cx=Math.floor(x),cy=Math.floor(y);
    let best=null,bestD=Infinity;
    const look=(gx,gy)=>{
      if(gx<l||gx>r||gy<t||gy>b||owner[gy*N+gx]!==p.id)return;
      const d=(gx+.5-x)**2+(gy+.5-y)**2;
      if(d<bestD){bestD=d;best=[gx+.5,gy+.5];}
    };
    const maxR=Math.max(Math.abs(cx-l),Math.abs(r-cx),Math.abs(cy-t),Math.abs(b-cy));
    for(let rad=0;rad<=maxR;rad++){
      if(best&&rad>1&&(rad-1)*(rad-1)>=bestD)break;
      if(rad===0){look(cx,cy);continue;}
      for(let i=-rad;i<=rad;i++){
        look(cx+i,cy-rad);look(cx+i,cy+rad);
        if(i>-rad&&i<rad){look(cx-rad,cy+i);look(cx+rad,cy+i);}
      }
    }
    return best;
  }
  // Leader to rob, or second place if p already leads. Never targets a newcomer or tiny last-bit patch if anyone else can be robbed.
  pickTarget(p,skip=null){
    const ranked=this.alive.sort((a,b)=>b.land-a.land||a.id-b.id);
    const isLeader=ranked[0]===p;
    const v=ranked.find(q=>q!==p&&q!==skip&&q.spared<=this.time&&q.land>CRUMB)
      ||ranked.find(q=>q!==p&&q!==skip&&q.land>CRUMB)||null;
    return {v,isLeader};
  }
  // Scoops a contiguous bite out of v's border, leaving at least CRUMB cells and returning them to sand.
  biteLand(v,bx,by){
    const {owner}=this,rad=RACCOON.bite,cand=[];
    for(let cy=Math.max(0,Math.floor(by-rad));cy<=Math.min(N-1,Math.ceil(by+rad));cy++)
      for(let cx=Math.max(0,Math.floor(bx-rad));cx<=Math.min(N-1,Math.ceil(bx+rad));cx++){
        const c=cy*N+cx;
        if(owner[c]!==v.id)continue;
        const d=(cx+.5-bx)**2+(cy+.5-by)**2;
        if(d<=rad*rad)cand.push([d,c]);
      }
    cand.sort((a,b)=>a[0]-b[0]);
    const take=cand.slice(0,Math.min(RACCOON.maxBite,Math.max(0,v.land-CRUMB))).map(e=>e[1]);
    if(!take.length)return 0;
    for(const c of take){owner[c]=0;v.curse.delete(c);}
    v.land-=take.length;
    this.emit('land',0,6,...runs(take));
    return take.length;
  }
  // Splatters fresh land for p without taking a newcomer's patch or anybody's last bit.
  splatLand(p,x,y,r,mode=7){
    const left=new Map(),take=[],far=c=>Math.hypot(c%N+.5-x,Math.floor(c/N)+.5-y);
    for(const c of this.disc(x,y,r).sort((a,b)=>far(a)-far(b))){
      const v=this.players.get(this.owner[c]);
      if(v&&v!==p){
        const rest=left.get(v)??v.land;
        if(v.spared>this.time||rest<=CRUMB)continue;
        left.set(v,rest-1);
      }
      take.push(c);
    }
    this.claim(p,take,false,mode);
  }
  seaExit(x,y){
    const a=Math.hypot(x-MID,y-MID)>1?Math.atan2(y-MID,x-MID):this.random()*2*Math.PI;
    return [Math.round((MID+Math.cos(a)*(RADIUS+2))*10)/10,Math.round((MID+Math.sin(a)*(RADIUS+2))*10)/10];
  }
  fleeRaccoon(r){
    const [ex,ey]=this.seaExit(r.x,r.y);
    this.raccoon=null;
    this.nextRaccoon(r.born);
    this.rest();
    this.emit('raccoonflee',r.by||0,Math.round(r.x*10)/10,Math.round(r.y*10)/10,ex,ey);
  }
  hireRaccoon(p){
    const r=this.raccoon;
    const {v,isLeader}=this.pickTarget(p);
    if(!v){
      // Solo island: shrug, drop a little stash of land + 15 coins, and scurry off.
      const x=Math.round(r.x*10)/10,y=Math.round(r.y*10)/10;
      this.raccoon=null;
      this.nextRaccoon(r.born);
      this.rest();
      this.splatLand(p,x,y,RACCOON.splash);
      p.coins+=RACCOON.loot;
      return this.emit('raccoondump',p.id,x,y,0,RACCOON.loot);
    }
    const spot=this.nearestLand(v,r.x,r.y);
    if(spot)r.dir=Math.atan2(spot[1]-r.y,spot[0]-r.x);
    Object.assign(r,{state:'salute',p,v,by:p.id,to:v.id,bandit:isLeader,phaseUntil:this.time+RACCOON.salute,
      until:this.time+RACCOON.maxHeist,stolen:0,goal:spot,goalAt:this.time+6});
    this.emit('raccoongo',p.id,v.id,isLeader?1:0,Math.round(r.x*10)/10,Math.round(r.y*10)/10,r.phaseUntil);
  }
  prowl(){
    const r=this.raccoon,n=this.time;
    if(!r){
      if(n<this.raccoonAt||this.visitor)return;
      const place=this.vent();
      if(!place){this.raccoonAt=n+2*HZ;return;}
      const [x,y]=place,dir=this.random()*2*Math.PI-Math.PI;
      const nextGlance=n+Math.round((2+this.random()*2)*HZ);
      this.raccoon={x,y,dir,state:'sneak',by:0,to:0,bandit:false,born:n,until:n+RACCOON.stay,goal:null,goalAt:0,glanceUntil:0,nextGlance};
      return this.emit('raccoon',x,y,Math.round(dir*100),this.raccoon.until);
    }
    if(r.state==='sneak'){
      if(n>=r.until){
        const {x,y,born}=r;
        this.raccoon=null;
        this.nextRaccoon(born);
        this.rest();
        return this.emit('raccoonbye',Math.round(x*10)/10,Math.round(y*10)/10);
      }
      if(n<r.glanceUntil)return;
      if(n>=r.nextGlance){
        r.glanceUntil=n+RACCOON.glanceFor;
        r.nextGlance=r.glanceUntil+Math.round((3+this.random()*2)*HZ);
        return;
      }
      if(!r.goal||r.goalAt<n||Math.hypot(r.goal[0]-r.x,r.goal[1]-r.y)<2){
        let goal=this.spot(10);
        for(let i=0;i<12&&this.owner[at(...goal)];i++)goal=this.spot(10);
        r.goal=goal;r.goalAt=n+10*HZ;
      }
      const by=turnTo(r.dir,Math.atan2(r.goal[1]-r.y,r.goal[0]-r.x));
      r.dir=turnTo(0,r.dir+Math.max(-.09,Math.min(.09,by)));
      r.x+=Math.cos(r.dir)*RACCOON.tiptoe/HZ;r.y+=Math.sin(r.dir)*RACCOON.tiptoe/HZ;
      const d=Math.hypot(r.x-MID,r.y-MID);
      if(d>RADIUS-4){r.x=MID+(r.x-MID)/d*(RADIUS-4);r.y=MID+(r.y-MID)/d*(RADIUS-4);r.goal=null;}
      return;
    }
    // Active heist: must have living employer and not exceeded safety timeout.
    if(!this.here(r.p)||n>=r.until)return this.fleeRaccoon(r);
    if(r.state==='salute'){
      if(n>=r.phaseUntil)r.state='sprint';
      return;
    }
    if(r.state==='sprint'){
      if(!this.here(r.v)||r.v.land<=CRUMB){
        const {v}=this.pickTarget(r.p,r.v);
        if(!v)return this.fleeRaccoon(r);
        r.v=v;r.to=v.id;r.goal=null;
      }
      if(!r.goal||r.goalAt<=n||this.owner[at(r.goal[0],r.goal[1])]!==r.v.id){
        r.goal=this.nearestLand(r.v,r.x,r.y);r.goalAt=n+6;
      }
      if(!r.goal)return this.fleeRaccoon(r);
      const dx=r.goal[0]-r.x,dy=r.goal[1]-r.y,dist=Math.hypot(dx,dy);
      r.dir=Math.atan2(dy,dx);
      const step=Math.min(dist,RACCOON.sprint/HZ);
      r.x+=Math.cos(r.dir)*step;r.y+=Math.sin(r.dir)*step;
      if(dist<=1.6||this.owner[at(r.x,r.y)]===r.v.id){
        // Never rob a newcomer's patch or anybody's last bit.
        if(r.v.spared>n||r.v.land<=CRUMB){
          const {v}=this.pickTarget(r.p,r.v);
          if(!v||v.spared>n||v.land<=CRUMB)return this.fleeRaccoon(r);
          r.v=v;r.to=v.id;r.goal=null;
          return;
        }
        const stolen=this.biteLand(r.v,r.goal[0],r.goal[1]);
        if(!stolen)return this.fleeRaccoon(r);
        r.stolen=stolen;
        r.state='bolt';
        r.goal=this.nearestLand(r.p,r.x,r.y);r.goalAt=n+6;
        if(r.goal)r.dir=Math.atan2(r.goal[1]-r.y,r.goal[0]-r.x);
        this.emit('raccoonbite',r.by,r.v.id,stolen,Math.round(r.x*10)/10,Math.round(r.y*10)/10);
      }
      return;
    }
    // Bolting home with the swollen sack: leader or any rival can chase it down and touch it!
    let catcher=null,bestD=RACCOON.catchR;
    for(const q of this.players.values()){
      if(q===r.p||q.shot)continue;
      const d=Math.hypot(q.x-r.x,q.y-r.y);
      if(d<=bestD){bestD=d;catcher=q;}
    }
    if(catcher){
      const x=Math.round(r.x*10)/10,y=Math.round(r.y*10)/10,[ex,ey]=this.seaExit(r.x,r.y);
      this.raccoon=null;
      this.nextRaccoon(r.born);
      this.rest();
      this.splatLand(catcher,x,y,RACCOON.splash);
      return this.emit('raccooncatch',catcher.id,r.by,x,y,ex,ey);
    }
    if(r.p.land<=0){
      if(r.p.shot&&this.cannon?.p===r.p){r.goal=[this.cannon.tx,this.cannon.ty];}
      else return this.fleeRaccoon(r);
    }else if(!r.goal||r.goalAt<=n||this.owner[at(r.goal[0],r.goal[1])]!==r.p.id){
      r.goal=this.nearestLand(r.p,r.x,r.y);r.goalAt=n+6;
    }
    if(!r.goal)return this.fleeRaccoon(r);
    const dx=r.goal[0]-r.x,dy=r.goal[1]-r.y,dist=Math.hypot(dx,dy);
    r.dir=Math.atan2(dy,dx);
    const step=Math.min(dist,RACCOON.carry/HZ);
    r.x+=Math.cos(r.dir)*step;r.y+=Math.sin(r.dir)*step;
    if(r.p.land>0&&(dist<=1.35||this.owner[at(r.x,r.y)]===r.p.id)){
      const [hx,hy]=r.goal;
      const rad=Math.max(3.6,Math.min(6.4,Math.sqrt(r.stolen/Math.PI)*1.15));
      const outA=Math.hypot(r.x-hx,r.y-hy)>.2?Math.atan2(r.y-hy,r.x-hx):turnTo(0,r.dir+Math.PI);
      let sx=hx+Math.cos(outA)*rad*.42,sy=hy+Math.sin(outA)*rad*.42;
      const sd=Math.hypot(sx-MID,sy-MID);
      if(sd>RADIUS-1.5){sx=MID+(sx-MID)/sd*(RADIUS-1.5);sy=MID+(sy-MID)/sd*(RADIUS-1.5);}
      sx=Math.round(sx*10)/10;sy=Math.round(sy*10)/10;
      const employer=r.p,by=r.by,stolen=r.stolen;
      this.raccoon=null;
      this.nextRaccoon(r.born);
      this.rest();
      this.splatLand(employer,sx,sy,rad);
      employer.coins+=RACCOON.loot;
      this.emit('raccoondump',by,sx,sy,stolen,RACCOON.loot);
    }
  }
  // --- The tiny artist ---
  sketch(){
    const a=this.artist,n=this.time;
    const sig=this.signature;
    if(sig&&(n>=sig.until||this.owner[at(sig.x,sig.y)]!==sig.by))this.signature=null;
    if(a){
      if(n>=a.until)this.packUp();
      return;
    }
    if(n<this.artistAt||this.visitor)return;
    const place=this.vent(true);
    if(!place){this.artistAt=n+2*HZ;return;}
    const [x,y]=place;
    this.artist={x,y,born:n,until:n+ARTIST.stay};
    this.emit('artist',x,y,this.artist.until);
  }
  packUp(done=false){
    const {born}=this.artist;
    this.artist=null;
    this.artistAt=Math.max(this.time+20*HZ,born+ARTIST.every);
    this.rest();
    if(!done)this.emit('artistbye');
  }
  // Opposite the painter, with room for a miniature and a chance for a rival to reach it.
  canvasSpot(p){
    const a=Math.atan2(MID-p.y,MID-p.x),r=Math.max(34,Math.min(46,Math.hypot(p.x-MID,p.y-MID)));
    const ux=Math.cos(a),uy=Math.sin(a),tx=MID+r*ux,ty=MID+r*uy;
    let best=null,score=Infinity;
    for(let i=0;i<isle.length;i++){
      if(!isle[i]||this.owner[i])continue;
      const x=i%N+.5,y=Math.floor(i/N)+.5;
      if((x-MID)*ux+(y-MID)*uy<=0)continue;
      let d=(tx-x)**2+(ty-y)**2;
      if(d>=score)continue;
      for(let dy=-6;dy<=6;dy+=3)for(let dx=-6;dx<=6;dx+=3)if(this.owner[at(x+dx,y+dy)])d+=12;
      if(d<score){score=d;best={x,y};}
    }
    return best;
  }
  paintLoop(p,took){
    const a=this.artist;
    if(this.time>=a.until)return this.packUp();
    if(!a.p){
      if(!took.includes(at(a.x,a.y)))return;
      const canvas=this.canvasSpot(p);
      if(!canvas)return this.packUp();
      const line=[Math.round(p.x*100),Math.round(p.y*100)];
      Object.assign(a,{p,canvas,line,until:this.time+ARTIST.paint});
      return this.emit('paint',p.id,canvas.x,canvas.y,a.until,...line);
    }
    if(a.p!==p){
      if(!a.thief&&took.includes(at(a.canvas.x,a.canvas.y))){
        a.thief=p;
        this.emit('stealart',p.id);
      }
      return;
    }
    const winner=a.thief||p;
    this.packUp(true);
    this.printHome(winner,took,a.canvas,p.id);
  }
  // Downsample occupied 2x2 blocks, keeping even the thin parts of a loop.
  // Align a central painted cell with the easel. If the thief already owns
  // the sand there, start at the nearest fresh cell on that border.
  printHome(p,took,{x,y},painter){
    let l=N,t=N,r=0,b=0;
    for(const c of took){
      const u=c%N,v=Math.floor(c/N);
      l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v);
    }
    const shape=new Set();
    for(const c of took)shape.add(Math.floor((c%N-l)/2)+N*Math.floor((Math.floor(c/N)-t)/2));
    let anchor,nearest=Infinity;
    for(const c of shape){
      const d=(c%N-(r-l)/4)**2+(Math.floor(c/N)-(b-t)/4)**2;
      if(d<nearest){nearest=d;anchor=c;}
    }
    const left=new Map(),available=c=>{
      const v=this.players.get(this.owner[c]);
      return !v||v!==p&&v.spared<=this.time&&(left.get(v)??v.land)>CRUMB&&!this.cursed(p,c);
    };
    let center=at(x,y);
    if(!available(center)){
      let best=Infinity;
      for(let c=0;c<isle.length;c++)if(isle[c]&&available(c)){
        const d=(c%N+.5-x)**2+(Math.floor(c/N)+.5-y)**2;
        if(d<best){best=d;center=c;}
      }
    }
    const cells=[];
    shape.delete(anchor);
    for(const c of [anchor,...shape]){
      const u=center%N+c%N-anchor%N,v=Math.floor(center/N)+Math.floor(c/N)-Math.floor(anchor/N),i=v*N+u;
      if(u<0||u>=N||!isle[i])continue;
      const q=this.players.get(this.owner[i]);
      if(q!==p&&!available(i))continue;
      if(q&&q!==p)left.set(q,(left.get(q)??q.land)-1);
      cells.push(i);
    }
    if(!cells.length)return this.emit('artistbye');
    this.claim(p,cells,false,8);
    this.signature={by:p.id,x:center%N+.5,y:Math.floor(center/N)+.5,until:this.time+ARTIST.signature,painter,cells:runs(cells)};
    this.emit('signed',this.signature);
  }
  // --- The giant beach ball ---
  volley(){
    const b=this.ball,n=this.time;
    if(!b){
      if(n<this.ballAt||this.visitor)return;
      const place=this.vent();
      if(!place){this.ballAt=n+2*HZ;return;}
      const [x,y]=place;
      // to: when it comes down again. 0 while it lies in the sand.
      this.ball={x,y,born:n,until:n+BALL.stay,p:null,dir:0,to:0,rally:0};
      return this.emit('ball',x,y,this.ball.until);
    }
    if(!b.to){
      if(n<b.until)return;
      this.putAway();
      return this.emit('ballbye',b.x,b.y);
    }
    // Without its owner it is nobody's ball, until somebody heads it.
    if(b.p&&!this.here(b.p))b.p=null;
    const u=Math.min(1,(n-b.from)/(b.to-b.from));
    b.x=b.x0+(b.x1-b.x0)*u;b.y=b.y0+(b.y1-b.y0)*u;
    if(n>=b.again){
      let head=null,close=BALL.touch;
      for(const q of this.players.values()){
        const d=Math.hypot(b.x-q.x,b.y-q.y);
        // Head-on: only for those who are walking at it, not when it comes past from behind.
        if(d<close&&!q.shot&&Math.cos(b.dir-q.dir)<.5&&Math.abs(turnTo(q.dir,Math.atan2(b.y-q.y,b.x-q.x)))<1.05){close=d;head=q;}
      }
      if(head)this.header(head);
    }
    if(b.p)for(const v of this.touched(b.x,b.y,BALL.cut,b.p)){
      if(this.safe(v)){
        if(!(v.clang>n)){v.clang=n+15;this.emit('clang',v.id,b.p.id);}
      }else this.snip(v,b.p,'ball');
    }
    if(n>=b.to)this.bounce(b);
  }
  putAway(){
    const {born}=this.ball;
    this.ball=null;
    this.ballAt=Math.max(this.time+20*HZ,born+BALL.every+Math.floor((this.random()-.5)*14*HZ));
    this.rest();
  }
  // BONK. It is p's ball now, and it goes where p is going.
  header(p){
    const b=this.ball,n=this.time,was=b.p;
    // How high it was, so that it goes on from there.
    const u=b.to?(n-b.from)/(b.to-b.from):0,z=b.to?b.z*(1-u)+4*u*(1-u):0;
    if(!b.to)b.end=n+BALL.rally;
    // Heading your own ball turns it, but gives it no extra time.
    if(was!==p||!b.to){b.until=Math.min(b.end,n+BALL.fly);b.rally++;}
    b.p=p;b.dir=p.dir;b.again=n+BALL.again;
    this.emit('ballhit',p.id,was?.id||0,Math.round(b.x*100)/100,Math.round(b.y*100)/100,b.until,b.rally);
    this.leap(b,0,Math.min(1,z));
  }
  bounce(b){
    const n=this.time,x=Math.round(b.x*10)/10,y=Math.round(b.y*10)/10;
    if(n>=b.until){
      this.putAway();
      this.emit('ballpop',b.p?.id||0,x,y);
      if(b.p)this.splatLand(b.p,x,y,BALL.pop,9);
      return;
    }
    const dx=b.x-MID,dy=b.y-MID,beach=Math.hypot(dx,dy)>BALL.edge-.1;
    if(beach){
      // Off the shoreline as off a cushion, but never so flat that it would roll along the beach.
      const inward=Math.atan2(-dy,-dx),out=turnTo(0,b.dir+Math.PI);
      b.dir=turnTo(0,inward+Math.max(-.95,Math.min(.95,-turnTo(inward,out))));
    }
    this.leap(b,beach?2:1,0);
    if(b.p)this.splatLand(b.p,x,y,BALL.stamp,9);
  }
  // The way to the next bounce. Every flight to the shoreline is cut into even hops, so that it always lands right on it.
  // how: 0 off a head, 1 off the sand, 2 off the shoreline.
  leap(b,how,z){
    const ux=Math.cos(b.dir),uy=Math.sin(b.dir),ox=b.x-MID,oy=b.y-MID,along=ox*ux+oy*uy;
    const way=Math.max(0,-along+Math.sqrt(Math.max(0,along*along+BALL.edge**2-ox*ox-oy*oy)));
    const n=this.time,left=b.until-n,pace=BALL.speed/HZ;
    let len=way/Math.max(1,Math.round(way/BALL.hop)),ticks=Math.max(4,Math.round(len/pace));
    // The last one ends in time.
    if(left<ticks+8&&left*pace<=way){ticks=Math.max(1,left);len=ticks*pace;}
    Object.assign(b,{x0:b.x,y0:b.y,x1:b.x+ux*len,y1:b.y+uy*len,from:n,to:n+ticks,z});
    this.emit('ballhop',how,...[b.x0,b.y0,b.x1,b.y1].map(v=>Math.round(v*100)/100),n,b.to,Math.round(z*100)/100);
  }
  // --- Ghosts ---
  // Where p was splatted. killer: whom it is cross with, if there is anybody left to haunt.
  // There is always room for the ghost of a person. Bots only leave one while there is a place free,
  // or else the crowd of them would chase everybody else's away within seconds.
  linger(p,killer){
    if(p.bot&&this.ghosts.length>=GHOST.most)return 0;
    while(this.ghosts.length>=GHOST.most)this.emit('pop',this.ghosts.shift().id);
    const g={id:++this.ids,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,seat:p.id,hat:p.hat||0,name:p.name,guest:p.guest,by:killer,until:this.time+GHOST.stay};
    this.ghosts.push(g);
    this.emit('ghost',g.id,g.x,g.y,g.seat,g.hat,g.name,g.until);
    return g.id;
  }
  here(p){return !!p&&this.players.get(p.id)===p;}
  // Looped: off to the killer. Nobody haunts the dead or themselves, so then it becomes land.
  cheer(p,g){
    const {id,x,y,hat,by:v}=g;
    if(!this.here(v)||v===p)return this.burst(p,id,x,y);
    const own=!!g.guest&&g.guest===p.guest,from=this.time;
    const start=from+Math.round(Math.max(15,Math.min(50,Math.hypot(v.x-x,v.y-y)*.8))),until=start+(own?GHOST.revenge:GHOST.haunt);
    this.haunts.push({id,p,v,x,y,hat,own,from,start,until,steps:new Set(),got:0});
    this.emit('haunt',id,p.id,v.id,from,start,until,own?1:0);
  }
  burst(p,id,x,y){
    x=Math.round(x*10)/10;y=Math.round(y*10)/10;
    this.emit('burst',id,p.id,x,y);
    this.drip({p,x,y,r:GHOST.burst});
  }
  // Taken from p by a ghost that is still around.
  cursed(p,c){
    const q=p.curse.get(c);
    return !!q&&this.owner[c]===q.id&&this.here(q);
  }
  spook(){
    while(this.ghosts[0]?.until<=this.time)this.emit('pop',this.ghosts.shift().id);
    for(const h of [...this.haunts]){
      const {p,v}=h,wait=h.start-this.time;
      if(this.here(p)&&this.here(v)&&this.time<=h.until){
        if(wait>0)continue;
        // Only at home, and never from somebody who has just arrived.
        if(!v.out&&!v.shot&&v.spared<=this.time)for(const c of this.disc(v.x,v.y,1))if(this.owner[c]===v.id)h.steps.add(c);
        // A few steps at a time: whenever land changes hands, every browser has to paint it.
        if(wait%GHOST.step===0||this.time===h.until)this.haunt(h);
        if(this.time<h.until)continue;
      }
      this.haunts=this.haunts.filter(o=>o!==h);
      // Too late, somebody else got the killer while it was on its way.
      if(this.here(p)&&!this.here(v)&&wait>0){
        const u=1-wait/(h.start-h.from);
        this.burst(p,h.id,h.x+(v.x-h.x)*u,h.y+(v.y-h.y)*u);
        continue;
      }
      if(!this.haunts.some(o=>o.p===p&&o.v===v))for(const [c,q] of v.curse)if(q===p)v.curse.delete(c);
      this.emit('unhaunt',h.id,h.got);
    }
  }
  // The trail so far changes hands, but never somebody's last bit.
  haunt(h){
    const {p,v,steps}=h,cells=[...steps].filter(c=>this.owner[c]===v.id).slice(0,Math.max(0,v.land-CRUMB));
    steps.clear();
    for(const c of cells)v.curse.set(c,p);
    const had=p.land;
    this.claim(p,cells,false,4);
    h.got+=p.land-had;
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
      this.king={x,y,dir:0,goal:null,until:0,dizzy:0};
      if(this.crown)this.passCrown(this.crown,this.king);
      return this.emit('kingin');
    }
    if(king.dizzy>this.time)return;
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
      if(!this.safe(v))this.snip(v,null,'king');
    }
  }
  // --- Night, fireflies and fireworks ---
  isDark(){return !!this.night&&this.time>=this.night.dark&&this.time<this.night.dawn;}
  daylight(){
    const n=this.time;
    if(this.rockets.length){
      const due=this.rockets.filter(r=>r.at<=n);
      this.rockets=this.rockets.filter(r=>r.at>n);
      for(const r of due)if(this.here(r.p))this.sprinkle(r);
    }
    const nt=this.night;
    if(!nt){
      if(n<this.nightAt)return;
      const dusk=n,dark=dusk+NIGHT.sunset,dawn=dark+NIGHT.dark,end=dawn+NIGHT.dawn;
      this.night={dusk,dark,dawn,end};
      return this.emit('sunset',dusk,dark,dawn,end);
    }
    if(n===nt.dark){
      this.emit('night',nt.dawn);
      for(let i=0;i<NIGHT.clouds;i++)this.spawnCloud(2+(i%2?1:Math.floor(this.random()*2)));
    }
    if(this.isDark()){
      for(const f of [...this.flies.values()]){
        if(f.fx!==undefined&&n<f.at+NIGHT.scatterWait)continue;
        const [fx,fy]=fireflyAt(f,n);
        let best=null,close=NIGHT.pickup;
        for(const p of this.players.values()){
          if(p.shot||p.flies>=(p.bot?NIGHT.botMax:NIGHT.maxCarry))continue;
          const d=Math.hypot(p.x-fx,p.y-fy);
          if(d<close){close=d;best=p;}
        }
        if(best){
          this.flies.delete(f.id);
          best.flies++;
          this.emit('flygot',f.id,best.id,best.flies);
        }
      }
      if(n>nt.dark&&(n-nt.dark)%(3*HZ)===0&&n<nt.dawn-4*HZ&&this.flies.size<=NIGHT.maxWild-3){
        this.spawnCloud(2+Math.floor(this.random()*2));
      }
    }
    if(n===nt.dawn){
      this.flies.clear();
      this.emit('dawn',nt.end);
    }
    if(n>=nt.end){
      const born=nt.dusk;
      this.night=null;
      this.nightAt=Math.max(n+30*HZ,born+NIGHT.every);
    }
  }
  // A little cloud of fireflies drifting over free sand.
  spawnCloud(count=NIGHT.perCloud){
    let best=null,most=-Infinity;
    for(let i=0;i<30;i++){
      const [x,y]=this.spot(6);
      if(this.owner[at(x,y)])continue;
      let score=24;
      for(const f of this.flies.values())score=Math.min(score,Math.hypot(f.x-x,f.y-y));
      for(let dy=-4;dy<=4;dy+=2)for(let dx=-4;dx<=4;dx+=2)if(this.owner[at(x+dx,y+dy)])score-=2;
      if(score>most){most=score;best=[x,y];}
    }
    if(!best)return;
    const [cx,cy]=best,out=[];
    for(let i=0;i<count&&this.flies.size<NIGHT.maxWild;i++){
      const a=i/count*2*Math.PI+this.random()*.9,r=1.1+this.random()*1.8;
      let x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
      const d=Math.hypot(x-MID,y-MID);
      if(d>RADIUS-3){x=MID+(x-MID)/d*(RADIUS-3);y=MID+(y-MID)/d*(RADIUS-3);}
      x=Math.round(x*10)/10;y=Math.round(y*10)/10;
      const phase=Math.round(this.random()*628)/100;
      const f={id:++this.ids,x,y,a:phase,at:this.time};
      this.flies.set(f.id,f);
      out.push(f.id,x,y,phase);
    }
    if(out.length)this.emit('flies',...out);
  }
  // Splatted while carrying fireflies: they scatter where you fell, free for anyone to grab.
  scatterFlies(p,how){
    const count=p.flies;
    p.flies=0;
    if(how==='left'||!this.isDark())return;
    const fx=Math.round(p.x*10)/10,fy=Math.round(p.y*10)/10,out=[fx,fy];
    for(let i=0;i<count;i++){
      const a=i/count*2*Math.PI+this.random()*.5,r=2.5+this.random()*3.5;
      let x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
      const d=Math.hypot(x-MID,y-MID);
      if(d>RADIUS-2.5){x=MID+(x-MID)/d*(RADIUS-2.5);y=MID+(y-MID)/d*(RADIUS-2.5);}
      x=Math.round(x*10)/10;y=Math.round(y*10)/10;
      const phase=Math.round(this.random()*628)/100;
      const f={id:++this.ids,x,y,a:phase,fx,fy,at:this.time};
      this.flies.set(f.id,f);
      out.push(f.id,x,y,phase);
    }
    this.emit('flydrop',...out);
  }
  // Home in a closed loop: one rocket for every firefly, visible across the island.
  launchFireworks(p){
    const count=p.flies;
    p.flies=0;
    const x0=Math.round(p.x*10)/10,y0=Math.round(p.y*10)/10,base=this.random()*2*Math.PI,list=[];
    for(let i=0;i<count;i++){
      let tx=x0,ty=y0,far=12;
      for(let tries=0;tries<24;tries++){
        const a=base+(i+this.random()*.6)/count*2*Math.PI+(tries>3?this.random()*6.28:0);
        far=10+(i%3)*8+this.random()*9;
        tx=x0+Math.cos(a)*far;ty=y0+Math.sin(a)*far;
        if(Math.hypot(tx-MID,ty-MID)<RADIUS-5)break;
      }
      const d=Math.hypot(tx-MID,ty-MID);
      if(d>RADIUS-5){tx=MID+(tx-MID)/d*(RADIUS-5);ty=MID+(ty-MID)/d*(RADIUS-5);}
      tx=Math.round(tx*10)/10;ty=Math.round(ty*10)/10;
      const delay=i*4,flight=Math.round(24+Math.hypot(tx-x0,ty-y0)*.42);
      this.rockets.push({p,x:tx,y:ty,at:this.time+delay+flight});
      list.push(tx,ty,delay,flight);
    }
    this.emit('firework',p.id,x0,y0,...list);
  }
  // A small sprinkle of land where a rocket bursts. Spares newcomers and everybody's last bit.
  sprinkle({p,x,y}){
    const raw=new Set(this.disc(x,y,NIGHT.sprinkle));
    // Add a few sprinkled outer specks for a starry burst look.
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+this.random()*.9,r=NIGHT.sprinkle+.5+this.random()*.9;
      const gx=Math.floor(x+Math.cos(a)*r),gy=Math.floor(y+Math.sin(a)*r);
      if(gx>=0&&gx<N&&gy>=0&&gy<N&&isle[gy*N+gx])raw.add(gy*N+gx);
    }
    const left=new Map(),take=[];
    const far=c=>Math.hypot(c%N+.5-x,Math.floor(c/N)+.5-y);
    for(const c of [...raw].sort((a,b)=>far(a)-far(b))){
      const v=this.players.get(this.owner[c]);
      if(v&&v!==p){
        const rest=left.get(v)??v.land;
        if(v.spared>this.time||rest<=CRUMB||this.cursed(p,c))continue;
        left.set(v,rest-1);
      }
      take.push(c);
    }
    this.claim(p,take,false,10);
  }
}
