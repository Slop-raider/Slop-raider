// Fixed 60 Hz simulation of one world with up to eight blobs in it. The server runs
// it for everyone. Players run it too, to see their own moves at once, so only use
// arithmetic that every engine rounds alike: + - * / and Math.sqrt.

// One input per tick: 0 rests, 1 to 64 steer clockwise from east.
export const DIRS=64;
const round=n=>Math.round(n*1e6)/1e6;
export const heading=[[0,0],...Array.from({length:DIRS},(_,i)=>{
  const a=i*2*Math.PI/DIRS;
  return [round(Math.cos(a)),round(Math.sin(a))];
})];
export const validInput=k=>Number.isInteger(k)&&k>=0&&k<=DIRS;

// The menu, smallest first. Things are r to r*spread in radius, and the slop
// can eat whatever is smaller than itself. Cells are the grid they grow on.
export const kinds=[
  {id:'coin',plural:'COINS',r:.5,spread:1.2,cell:9,chance:.9,gain:.2},
  {id:'slime',plural:'SLIMES',r:1.15,spread:1.35,cell:8,chance:.9,gain:.17,moves:true,hunters:1},
  {id:'chest',plural:'CHESTS',r:2,spread:1.35,cell:14,chance:.75,gain:.14,solid:true,hunters:.4},
  {id:'knight',plural:'KNIGHTS',r:3.2,spread:1.3,cell:21,chance:.8,gain:.055,moves:true,hunters:1},
  {id:'tree',plural:'TREES',r:5,spread:1.35,cell:32,chance:.8,gain:.036,solid:true,hunters:0},
  {id:'house',plural:'HOUSES',r:9,spread:1.3,cell:54,chance:.85,gain:.037,solid:true,hunters:.4},
  {id:'mountain',plural:'MOUNTAINS',r:18,spread:1.4,cell:100,chance:.85,gain:.043,solid:true,hunters:.35},
  {id:'king',plural:'THE SLOP KING',r:42,spread:1,gain:.5,moves:true},
  {id:'moon',plural:'THE MOON',r:62,spread:1,gain:1}
];
export const COIN=0,SLIME=1,CHEST=2,KNIGHT=3,TREE=4,HOUSE=5,MOUNTAIN=6,KING=7,MOON=8;
export const RELIC='relic',GLOB='glob';
// Short powers, in ticks. The first two on offer are always Fang and Boots.
export const POWER=540;
export const relics={
  fang:{name:'TWIN FANG',line:'CUT BIG THINGS DOWN TO SIZE'},
  boots:{name:'FROG BOOTS',line:'LEAP OVER EVERYTHING'},
  sauce:{name:'HOT SAUCE',line:'RUN! RUN! RUN!'},
  mirror:{name:'MIRROR MAIL',line:'NOTHING CAN HURT YOU'},
  tap:{name:'MANA TAP',line:'FOOD COMES TO YOU'}
};
// The King comes for the first big blob, but in time for everyone.
export const KINGTIME=[95*60,130*60];
export const MOONFALL=180*60, FALL=270;
export const LEAP=36, PAUSE=13;
export const SEATS=8, BITE=1.12; // A blob must be this much bigger to bite another.
const SPEED=.112, SMALLEST=.92;
// Half of what a screen can show, in slop radii.
export const WIDE=14, TALL=17;

export const size=r=>r*.4; // Radius to the metres on screen.
// Can this blob eat that thing? One bite of the King each.
export const canEat=(p,t)=>t.kind===RELIC||t.kind===GLOB||t.r<p.r&&!(t.kind===KING&&p.bit);
export const canBite=(a,b)=>a.r>b.r*BITE&&!b.safe&&!b.spared;
export const SPARED=480; // How long other blobs leave a bitten one alone.
// For how many more ticks nobody can bite this blob.
export const shelter=p=>Math.max(p.safe,p.spared);
// How a rival looks to me: 'teeth' can bite me, 'scared' I can bite and 'flat' is too close
// in size. Nothing when only a bubble or mirror mail is in the way: those show by themselves.
export const face=(p,b)=>canBite(b,p)&&!p.powers.mirror?'teeth':canBite(p,b)&&!b.powers.mirror?'scared':
  p.r<=b.r*BITE&&b.r<=p.r*BITE?'flat':'';
// Things thin out and vanish as a blob outgrows them.
export const plenty=(p,k)=>Math.max(0,Math.min(1,(kinds[k].r/p.r-.16)/.24));
// Crumbs don't matter to a giant, and are left for the small ones.
export const minds=(p,t)=>t.key>0?t.rare<plenty(p,t.kind):t.kind===RELIC?p.r<2*t.r/.8:t.r>.1*p.r;
export const biggest=list=>list.reduce((a,b)=>b.r>a.r?b:a,list[0]);
export const ranking=g=>g.blobs.toSorted((a,b)=>b.r-a.r||a.i-b.i);

function hash(seed,a,b,c){
  let h=seed^Math.imul(a+101,0x9e3779b1);
  h=Math.imul(h^h>>>15,0x85ebca6b)^Math.imul(b,0xc2b2ae35);
  h=Math.imul(h^h>>>13,0x27d4eb2f)^Math.imul(c,0x165667b1);
  h=Math.imul(h^h>>>16,0x85ebca6b);
  h=Math.imul(h^h>>>13,0xc2b2ae35);
  return ((h^h>>>16)>>>0)/4294967296;
}
function roll(g){
  g.dice=(Math.imul(g.dice,1664525)+1013904223)>>>0;
  return g.dice/4294967296;
}
const length=(x,y)=>Math.sqrt(x*x+y*y);
const noop=()=>{};
// Most things never move or change. These are the others.
export function lively(g){
  const {lively:l}=g;
  if(l.from!==g.things){l.from=g.things;l.list=g.things.filter(t=>!t.still||t.stirred);}
  return l.list;
}
export function stir(g,t){
  if(t.stirred)return;
  t.stirred=true;
  if(t.still&&g.lively.from===g.things)g.lively.list.push(t);
}
export const hunting=t=>t.mode==='chase'||t.mode==='alert'||t.mode==='windup'||t.mode==='lunge';

// What grows in one cell of one kind's grid. It depends on nothing but the seed.
const clusters=[
  [[-2,0],[-1,0],[0,0],[1,0],[2,0]],
  [[0,-2],[0,-1],[0,0],[0,1],[0,2]],
  [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
  [[-1.8,0],[-.9,-1.4],[.9,-1.4],[1.8,0],[.9,1.4],[-.9,1.4]],
  [[-2,-1],[-1,0],[0,1],[1,0],[2,-1]]
];
function plan(g,k,cx,cy){
  const key=(k*8192+cx+4096)*8192+cy+4096;
  let list=g.plans.get(key);
  if(list)return list;
  if(g.plans.size>20000)g.plans.clear();
  list=[];
  const kind=kinds[k],c=kind.cell;
  const at=n=>hash(g.seed,k*16+n,cx,cy);
  if(at(0)<kind.chance){
    const x=(cx+.5+(at(1)-.5)*.5)*c,y=(cy+.5+(at(2)-.5)*.5)*c;
    let spots=[[0,0]];
    if(k===COIN)spots=clusters[Math.floor(at(3)*clusters.length)];
    if(k===KNIGHT||k===TREE||k===HOUSE){
      spots=[[0,0],[-1.15,.5],[.35,1.2]].slice(0,1+Math.floor(at(3)*(k===HOUSE?2:3)));
    }
    spots.forEach(([dx,dy],i)=>{
      const u=n=>hash(g.seed,k*16+n+7919*(i+1),cx,cy);
      const gap=k===COIN?1.5:kind.r*2;
      list.push({key:key*8+i,kind:k,x:x+dx*gap,y:y+dy*gap,
        r:kind.r*(1+(kind.spread-1)*u(4)),rare:u(5),look:Math.floor(u(6)*12),hunts:u(7)<kind.hunters});
    });
  }
  g.plans.set(key,list);
  return list;
}
// What grew here under this key, also where nobody has looked yet.
export function grown(g,key){
  const cell=Math.floor(key/8),row=Math.floor(cell/8192),k=Math.floor(row/8192);
  return key>0&&k<=MOUNTAIN?plan(g,k,row%8192-4096,cell%8192-4096)[key%8]:undefined;
}
// Nothing small may hide under something bigger, or on top of the start.
function crowded(g,o){
  for(const [x,y] of starts)if(length(o.x-x,o.y-y)<(o.kind===COIN?6:o.r*1.25+7))return true;
  for(let k=Math.max(o.kind+1,CHEST);k<=MOUNTAIN;k++){
    if(!kinds[k].solid)continue;
    const c=kinds[k].cell,cx=Math.floor(o.x/c),cy=Math.floor(o.y/c);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
      for(const q of plan(g,k,i,j))if(length(q.x-o.x,q.y-o.y)<q.r*1.05+o.r)return true;
    }
  }
  return false;
}
// Things that grew here have a key above zero, the same for everyone. Others count down.
export function add(g,o){
  // Every thing has the same fields in the same order, because that is a lot faster to run.
  const t={id:++g.count,key:-g.count,kind:0,x:0,y:0,r:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,rare:0,hunts:false,
    dead:false,ends:0,born:g.time,way:1+Math.floor(roll(g)*DIRS),prey:null,stirred:false,
    still:o.key>0&&!kinds[o.kind].moves&&!o.hunts,lands:0,worth:0,relic:'',royal:false,eye:null,asleep:0};
  Object.assign(t,o);
  if(g.lively.from===g.things&&!t.still)g.lively.list.push(t);
  g.things.push(t);
  for(const p of g.blobs)p.near?.push(t);
  if(t.key>0)g.live.add(t.key);
  return t;
}
// Fill in what one blob can see. A guest hears from the server about things that move.
export function scan(g,p){
  const {x,y,r}=p,w=(WIDE+1.5)*r,h=(TALL+1.5)*r;
  for(const [key,{k,cx,cy}] of p.cells){
    const c=kinds[k].cell;
    if(!plenty(p,k)||Math.abs((cx+.5)*c-x)>w*1.2+c||Math.abs((cy+.5)*c-y)>h*1.2+c)p.cells.delete(key);
  }
  for(let k=COIN;k<=MOUNTAIN;k++){
    const share=plenty(p,k),c=kinds[k].cell;
    if(!share)continue;
    for(let cx=Math.floor((x-w)/c);cx<=(x+w)/c;cx++)for(let cy=Math.floor((y-h)/c);cy<=(y+h)/c;cy++){
      const key=(k*8192+cx+4096)*8192+cy+4096;
      if(p.cells.has(key))continue;
      p.cells.set(key,{k,cx,cy});
      for(const o of plan(g,k,cx,cy)){
        if(g.guest&&(kinds[k].moves||o.hunts))continue;
        if(o.rare<share&&!g.live.has(o.key)&&!g.gone.has(o.key)&&!crowded(g,o))add(g,o);
      }
    }
  }
}
// Forget what is too far away or too small for everyone.
function prune(g){
  const eyes=g.guest?[g.p]:g.blobs;
  g.things=g.things.filter(t=>{
    if(t.key<0||g.guest&&(!t.still||t.stirred))return true;
    const far=kinds[t.kind].cell*2;
    for(const p of eyes)if(Math.abs(t.x-p.x)<(WIDE+1.5)*1.2*p.r+far&&Math.abs(t.y-p.y)<(TALL+1.5)*1.2*p.r+far&&t.rare<plenty(p,t.kind))return true;
    g.live.delete(t.key);
    return false;
  });
}

// Everyone starts in a ring, close enough to see each other.
const starts=Array.from({length:SEATS},(_,i)=>heading[1+i*DIRS/SEATS].map(n=>n*13));
// What grows where is the same for every round in a world.
const atlas=new Map();
function mapOf(seed){
  if(!atlas.has(seed)){
    if(atlas.size>3)atlas.delete(atlas.keys().next().value);
    atlas.set(seed,new Map());
  }
  return atlas.get(seed);
}
// crew: who plays, as {name,kind,seat}. A guest's world follows the server's.
export function create(seed=1,crew=[{}],me=0,guest=false){
  seed>>>=0;
  const g={seed,dice:seed,time:0,over:'',count:0,guest,blobs:[],p:null,champ:null,
    things:[],lively:{from:null,list:[]},walls:{at:-99,list:[]},plans:mapOf(seed),live:new Set(),gone:new Set(),king:null,kingCame:false,bites:0,moon:null,dropAt:0,bumps:new Map()};
  crew.forEach(({name='',kind='player',seat=0},i)=>{
    const [x,y]=starts[seat];
    g.blobs.push({i,seat,name,kind,x,y,vx:0,vy:0,m:1,r:1,way:1,input:0,safe:0,spared:0,leap:0,rest:0,z:0,powers:{},
      ate:{},hits:0,tier:0,top:1,relicAt:8*60,bag:[],bit:false,chased:0,cells:new Map(),near:null,lookAt:0,brain:null});
    for(let j=0;j<8;j++){
      const [u,v]=heading[1+j*8];
      add(g,{key:1e10+seat*8+j,kind:COIN,x:x+u*4,y:y+v*4,r:.5,look:j});
    }
  });
  g.p=g.blobs[me];
  for(const p of guest?[g.p]:g.blobs)scan(g,p);
  return g;
}

export function grow(p,m,emit){
  p.m+=m;
  p.r=Math.sqrt(p.m);
  if(p.r>p.top)p.top=p.r;
  while(p.tier<MOON&&p.top>kinds[p.tier+1].r){
    p.tier++;
    emit('tier',p.tier,p);
  }
}
export const meal=t=>t.kind===RELIC?0:t.kind===GLOB?t.worth:t.r*t.r*kinds[t.kind].gain;
function eat(g,p,t,emit){
  t.dead=true;
  if(t.key>0){g.gone.add(t.key);g.live.delete(t.key);}
  emit('eat',t,p);
  if(t.kind===RELIC){
    p.powers[t.relic]=POWER;
    p.lookAt=0;
    if(t.relic==='boots')p.rest=0;
    p.relicAt=g.time+13*60*luck(g,p);
    emit('relic',t,p);
    return;
  }
  if(t.kind!==GLOB){
    const id=kinds[t.kind].id;
    p.ate[id]=(p.ate[id]||0)+1;
  }
  grow(p,meal(t),emit);
}
// Everyone gets one bite. The King shrinks with each, so smaller blobs can follow.
function feast(g,p,t,emit){
  const r=kinds[KING].r*KINGLY**g.bites;
  p.bit=true;
  p.ate.king=1;
  g.bites++;
  t.r=Math.min(t.r,kinds[KING].r*KINGLY**g.bites);
  t.mode='stun';t.wait=60;t.prey=null;t.cut=14;
  emit('feast',t,p);
  grow(p,r*r*kinds[KING].gain,emit);
  const players=g.blobs.filter(b=>b.kind==='player');
  if(p.kind==='player'||!players.length){
    // The others get a while to bite him too, but not forever.
    const at=g.time+(players.every(b=>b.bit)?100:40*60);
    g.dropAt=g.dropAt?Math.min(g.dropAt,at):at;
  }
  if(g.blobs.every(b=>b.bit)){t.dead=true;g.king=null;}
}
const KINGLY=.86;
// Being behind brings relics sooner: down to half the wait.
const luck=(g,p)=>.4+.6*Math.min(1,p.r/biggest(g.blobs).r);

// Bites knock pieces off. Most of them can be gobbled back up.
function shed(g,p,loss,share,dx,dy){
  loss=Math.max(0,Math.min(loss,p.m-SMALLEST*SMALLEST));
  p.vx=dx*p.r*.34;
  p.vy=dy*p.r*.34;
  if(!loss)return 0;
  p.m-=loss;
  p.r=Math.sqrt(p.m);
  for(let i=0;i<7;i++){
    const [x,y]=heading[1+(Math.floor(roll(g)*9)+i*9)%DIRS],v=p.r*(.16+.12*roll(g));
    add(g,{kind:GLOB,x:p.x+x*p.r*.9,y:p.y+y*p.r*.9,vx:x*v,vy:y*v,r:Math.sqrt(loss/7),worth:loss*share/7,
      look:i,ends:g.time+420});
  }
  return loss;
}
function hurt(g,p,t,dx,dy,emit){
  shed(g,p,p.m*.17,.8,dx,dy);
  p.safe=150;
  p.hits++;
  t.mode='tired';t.wait=100;t.rest=220;
  emit('hurt',t,p);
}
const pairOf=(a,b)=>Math.min(a.i,b.i)*SEATS+Math.max(a.i,b.i);
// No bite, but a soft bounce for both, each in its own size. `why` is 'close' or 'spared'.
function bump(g,a,b,dx,dy,why,emit){
  const pair=pairOf(a,b);
  if(g.time<(g.bumps.get(pair)||0)||(a.vx-b.vx)*dx+(a.vy-b.vy)*dy<=0)return;
  g.bumps.set(pair,g.time+40);
  // A giant hardly notices a small one.
  const back=(Math.max(0,a.vx*dx+a.vy*dy)+a.r*.1)*Math.min(1,1.6*b.r/a.r),away=Math.max(0,-b.vx*dx-b.vy*dy)+b.r*.1;
  a.vx-=dx*back;a.vy-=dy*back;
  b.vx+=dx*away;b.vy+=dy*away;
  emit(why,a,b);
}
// Bigger blobs bite smaller ones, who are then left alone for a while.
function clash(g,emit){
  const {blobs}=g;
  for(let i=0;i<blobs.length;i++)for(let j=i+1;j<blobs.length;j++){
    const a=blobs[i].r>=blobs[j].r?blobs[i]:blobs[j],b=a===blobs[i]?blobs[j]:blobs[i];
    let dx=b.x-a.x,dy=b.y-a.y;
    const reach=a.r+b.r*2.7;
    if(dx>reach||dx<-reach||dy>reach||dy<-reach||a.leap||b.leap)continue;
    const dist=length(dx,dy)||1e-9;
    dx/=dist;dy/=dist;
    // Blades give the small one a chance to bite back.
    if(b.powers.fang&&!a.safe&&!a.spared&&dist<a.r*.85+b.r*2.6){
      shed(g,a,a.m*.12,.9,-dx,-dy);
      a.safe=90;a.spared=240;a.hits++;
      emit('bite',b,a);
    }
    const reached=dist<a.r*.9+b.r*.55;
    if(reached&&canBite(a,b)){
      if(b.powers.mirror){
        a.vx=-dx*a.r*.4;a.vy=-dy*a.r*.4;
        b.spared=40;
        emit('clang',a,b);
        continue;
      }
      const loss=shed(g,b,b.m*.17,.5,dx,dy);
      b.safe=150;b.spared=SPARED;b.hits++;
      // Time to get apart before the next bump.
      g.bumps.set(pairOf(a,b),g.time+60);
      emit('bite',a,b);
      grow(a,loss*.35,emit);
    }else if(a.r>b.r*BITE){
      if(reached)bump(g,a,b,dx,dy,'spared',emit);
    }else if(dist<(a.r+b.r)*.8){
      bump(g,a,b,dx,dy,'close',emit);
      const push=((a.r+b.r)*.8-dist)*.15;
      a.x-=dx*push;a.y-=dy*push;b.x+=dx*push;b.y+=dy*push;
    }
  }
}
// Relics can wear big things down, but the King stays a proper meal.
function trim(g,p,t,emit){
  const king=t.kind===KING;
  if(king)t.r=Math.max(t.r*.97,kinds[KING].r*KINGLY**g.bites*.88);
  else t.r=Math.max(t.r*.82,kinds[t.kind].r*.55);
  t.cut=14;stir(g,t);
  t.mode='stun';t.wait=king?14:45;
  emit('cut',t,p);
}

function wander(g,t,v){
  if(t.wait<=0){
    t.wait=60+Math.floor(roll(g)*120);
    t.way=roll(g)<.35?0:1+Math.floor(roll(g)*DIRS);
  }
  const [x,y]=heading[t.way];
  t.vx+=(x*v-t.vx)*.1;t.vy+=(y*v-t.vy)*.1;
}
// Whom a thing minds: whoever is nearest, counted in that blob's own size.
function nearest(g,t){
  if(g.blobs.length===1)return g.p;
  if(t.prey&&hunting(t))return t.prey;
  if(t.kind===KING){
    // He likes a challenge, and real players first.
    const left=g.blobs.filter(p=>!p.bit),players=left.filter(p=>p.kind==='player'&&p.r>t.r*.35);
    return biggest(players.length?players:left.length?left:g.blobs);
  }
  let best=g.p,least=Infinity;
  for(const p of g.blobs){
    const dx=t.x-p.x,dy=t.y-p.y,far=(dx*dx+dy*dy)/(p.r*p.r);
    if(far<least&&minds(p,t)){least=far;best=p;}
  }
  return best;
}
function think(g,t,emit){
  // Look up now and then. Things that nobody can see hold still meanwhile.
  if(!t.eye||(g.time+t.id)%8===0||t.prey)t.eye=nearest(g,t);
  const p=t.eye;
  // From the thing to the blob.
  let dx=p.x-t.x,dy=p.y-t.y;
  const dist=length(dx,dy)||1e-9;
  if(dist>TALL*1.2*p.r+t.r&&t.kind!==KING){t.asleep=g.time+20;t.vx=t.vy=0;return;}
  dx/=dist;dy/=dist;
  const R=p.r,v=SPEED*R,big=t.r>=R,kind=kinds[t.kind],king=t.kind===KING;
  const go=(x,y,s,ease=.14)=>{t.vx+=(x*s-t.vx)*ease;t.vy+=(y*s-t.vy)*ease;};
  t.wait--;
  if(t.rest>0)t.rest--;
  if(t.mode==='stun'){
    go(0,0,0);
    if(t.wait<=0){t.mode='idle';t.wait=0;}
    return;
  }
  if(!big){
    if(t.mode!=='idle'&&t.mode!=='flee'){t.mode='idle';t.wait=0;}
    if((kind.moves||t.hunts)&&dist<5*R+t.r){
      if(t.mode!=='flee'){t.mode='flee';emit('flee',t,p);}
      return go(-dx,-dy,v*(king?.52:t.kind===KNIGHT?.46:.36));
    }
    if(t.mode==='flee'){t.mode='idle';t.wait=0;}
    // The King is too proud to leave, even when he is the snack.
    if(king)go(dx,dy,v*.5);
    else if(kind.moves)wander(g,t,v*.16);
    else go(0,0,0);
    return;
  }
  switch(t.mode){
    case 'alert':
      go(0,0,0);
      if(t.wait<=0){t.mode='chase';t.wait=king?200:270;}
      return;
    case 'chase':
      go(dx,dy,v*(king?.64:.69));
      if(t.wait<=0){t.mode='tired';t.wait=80;t.rest=140;}
      else if(dist<2.3*R+t.r&&t.wait<(king?160:235)){t.mode='windup';t.wait=king?34:26;emit('windup',t,p);}
      return;
    case 'windup':
      go(-dx,-dy,v*.2);
      if(t.wait<=0){t.mode='lunge';t.wait=24;t.vx=dx*v*1.75;t.vy=dy*v*1.75;}
      return;
    case 'lunge':
      if(t.wait<=0){t.mode='tired';t.wait=king?70:85;t.rest=king?30:140;}
      return;
    case 'tired':
      go(0,0,0);
      if(t.wait<=0){t.mode='idle';t.wait=0;}
      return;
  }
  if(t.mode==='flee')t.mode='idle';
  const hungry=king?!p.bit:t.hunts&&t.r<2.6*R&&dist<6.5*R+t.r&&p.chased<(R<9?1:2);
  // Far from his prey, the King simply walks over.
  if(king&&hungry&&dist>14*R+t.r)return go(dx,dy,v*.9);
  if(hungry&&!t.rest&&!p.safe){
    t.mode='alert';t.wait=king?50:34;t.prey=p;
    if(!king)p.chased++;
    emit('spot',t,p);
  }else if(kind.moves)wander(g,t,v*.16);
  else go(0,0,0);
}

function gifts(g,p,emit){
  const [hx,hy]=heading[p.way];
  if(g.time>=p.relicAt){
    // One relic at a time. An ignored one moves on after a while.
    p.relicAt=g.time+22*60*luck(g,p);
    if(!p.bag.length){
      p.bag=Object.keys(relics);
      if(g.time<1000)p.bag=roll(g)<.5?['fang','boots']:['boots','fang'];
      else for(let i=p.bag.length-1;i>0;i--){
        const j=Math.floor(roll(g)*(i+1));
        [p.bag[i],p.bag[j]]=[p.bag[j],p.bag[i]];
      }
    }
    const t=add(g,{kind:RELIC,relic:p.bag.shift(),x:p.x+hx*8*p.r,y:p.y+hy*8*p.r,r:p.r*.8,prey:p,ends:g.time+16*60});
    emit('offer',t,p);
  }
  // It rains coins when there is nothing left to eat nearby.
  if((g.time+p.i*12)%100===0){
    let food=0;
    for(const t of g.things)if(t.r<p.r&&t.r>.3*p.r&&Math.abs(t.x-p.x)<9*p.r&&Math.abs(t.y-p.y)<9*p.r)food++;
    if(food<7){
      const [x,y]=heading[1+Math.floor(roll(g)*DIRS)],d=p.r*(4+3*roll(g));
      clusters[Math.floor(roll(g)*clusters.length)].forEach(([u,v],i)=>add(g,{kind:COIN,r:p.r*.42,look:i,
        x:p.x+x*d+u*p.r*1.3,y:p.y+y*d+v*p.r*1.3,lands:g.time+40+i*4,ends:g.time+1500}));
    }
  }
}
function specials(g,emit){
  for(const p of g.blobs)gifts(g,p,emit);
  if(!g.kingCame&&!g.moon&&(g.time>=KINGTIME[1]||g.time>=KINGTIME[0]&&g.blobs.some(p=>p.r>=23))){
    g.kingCame=true;
    const king=g.king=add(g,{kind:KING,r:kinds[KING].r,hunts:true}),p=nearest(g,king),[hx,hy]=heading[p.way],d=Math.max(15*p.r,p.r*5+100);
    king.x=p.x-hx*d;king.y=p.y-hy*d;
    emit('king',king);
  }
  // The King sheds snacks, so there is always a way to outgrow him.
  if(g.king&&g.time%170===0&&g.things.filter(t=>t.royal).length<7){
    const t=g.king,{r}=nearest(g,t),[x,y]=heading[1+Math.floor(roll(g)*DIRS)];
    add(g,{kind:SLIME,royal:true,x:t.x+x*t.r,y:t.y+y*t.r,vx:x*r*.3,vy:y*r*.3,r:r*(.42+.2*roll(g)),
      look:3,hunts:false,mode:'stun',wait:30});
  }
  if(!g.moon&&(g.time>=MOONFALL-FALL||g.dropAt&&g.time>=g.dropAt))fall(g,emit);
}
export function fall(g,emit=noop){
  g.moon={kind:MOON,r:kinds[MOON].r,x:0,y:0,wait:FALL,look:0};
  emit('moon',g.moon);
}

function useFangs(g,p,t,emit){
  for(const s of [0,DIRS/2]){
    const [x,y]=heading[1+(g.time+s)%DIRS];
    for(const d of [1.5,2.3])if(length(p.x+x*d*p.r-t.x,p.y+y*d*p.r-t.y)<.42*p.r+t.r*.85){
      if(t.kind!==KING&&canEat(p,t))eat(g,p,t,emit);
      else if(t.r<5*p.r)trim(g,p,t,emit);
      return;
    }
  }
}

// One step of a blob's own motion. Returns whether it just landed from a leap.
export function move(p,input,emit=noop){
  const {powers}=p;
  for(const id in powers)if(!--powers[id]){delete powers[id];emit('fade',id,p);}
  if(p.safe>0)p.safe--;
  if(p.spared>0)p.spared--;
  // Frog Boots leap by themselves, in whatever direction the slop is steered.
  let landed=false;
  if(p.leap>0){
    p.leap--;
    if(!p.leap){p.rest=PAUSE;landed=true;}
  }else if(powers.boots){
    if(p.rest>0)p.rest--;
    else if(input){p.leap=LEAP;emit('leap',p,p);}
  }
  const s=p.leap/LEAP,[ix,iy]=heading[input];
  p.z=4*s*(1-s)*2.1*p.r;
  p.input=input;
  if(input)p.way=input;
  const v=SPEED*p.r*(powers.sauce?1.5:1)*(p.leap?1.85:1),ease=p.safe>125?.05:.15;
  p.vx+=(ix*v-p.vx)*ease;
  p.vy+=(iy*v-p.vy)*ease;
  p.x+=p.vx;p.y+=p.vy;
  return landed;
}
// Too big to eat: slide around it. Ease out if a leap ended inside.
export function slide(p,t){
  const dx=p.x-t.x,dy=p.y-t.y,touch=(p.r+t.r)*.82;
  if(dx>touch||dx<-touch||dy>touch||dy<-touch)return;
  const dist=length(dx,dy)||1e-9;
  if(dist>=touch)return;
  const push=Math.min(touch-dist,p.r*.3);
  p.x+=dx/dist*push;p.y+=dy/dist*push;
}
// What a blob could touch within the next few ticks.
function around(g,p){
  if(!p.near||g.time>=p.lookAt||g.time<p.lookAt-6){
    const reach=(p.powers.tap?12:6)*p.r;
    p.lookAt=g.time+6;
    p.near=g.things.filter(t=>{
      const far=reach+t.r,dx=p.x-t.x,dy=p.y-t.y;
      return dx<far&&dx>-far&&dy<far&&dy>-far&&minds(p,t);
    });
  }
  return p.near;
}
// One tick of one blob: it moves, eats and bumps into things.
export function drive(g,p,input,emit=noop){
  if(g.over)return;
  const landed=move(p,input,emit),air=p.leap>0,{powers}=p,things=around(g,p);
  // Eating changes the slop's size, so read it afresh for every thing.
  for(let i=0,count=things.length;i<count;i++){
    const t=things[i],near=(powers.tap?8:3)*p.r+t.r;
    let dx=p.x-t.x,dy=p.y-t.y;
    if(dx>near||dx<-near||dy>near||dy<-near||t.dead||g.time<t.lands)continue;
    const food=canEat(p,t),dist=length(dx,dy)||1e-9;
    dx/=dist;dy/=dist;
    if(powers.tap&&food&&t.kind!==RELIC&&t.kind!==KING&&dist<8*p.r){
      const pull=SPEED*p.r*(1.5-dist/(8*p.r));
      t.x+=dx*pull;t.y+=dy*pull;
      stir(g,t);
    }
    if(air){
      // Snatch food from the air, but never touch the ground.
      if(food&&t.kind===RELIC&&dist<p.r*1.4)eat(g,p,t,emit);
      continue;
    }
    if(landed&&t.kind!==KING){
      if(food&&dist<1.9*p.r+t.r*.4){eat(g,p,t,emit);continue;}
      if(!food&&dist<1.7*p.r+t.r){t.mode='stun';t.wait=70;t.rest=60;stir(g,t);}
    }
    if(powers.fang&&!t.cut&&dist<3*p.r+t.r&&t.kind!==GLOB&&t.kind!==RELIC){
      useFangs(g,p,t,emit);
      if(t.dead)continue;
    }
    if(canEat(p,t)){
      const fresh=t.kind===GLOB&&t.ends-g.time>385;
      if(!fresh&&dist<p.r*1.06+t.r*.38){
        if(t.kind!==KING)eat(g,p,t,emit);
        // Only the server says who got a bite of the King.
        else if(!g.guest&&!g.moon)feast(g,p,t,emit);
      }
      continue;
    }
    if(dist>=(p.r+t.r)*.82)continue;
    if(hunting(t)&&t.mode!=='alert'||t.kind===KING&&t.mode!=='stun'&&!p.bit){
      if(powers.mirror){
        if(!t.cut){
          trim(g,p,t,emit);
          t.vx=-dx*p.r*.3;t.vy=-dy*p.r*.3;
          emit('clang',t,p);
        }
      }else if(!p.safe&&!g.guest)hurt(g,p,t,dx,dy,emit);
    }
    slide(p,t);
  }
}
// One tick of everything else.
export function advance(g,emit=noop){
  if(g.over)return;
  g.time++;
  if(g.time%4===0){
    for(const p of g.blobs)p.chased=0;
    for(const t of lively(g))if(t.prey&&t.kind<KING&&hunting(t))t.prey.chased++;
  }
  const some=lively(g);
  for(let i=0,count=some.length;i<count;i++){
    const t=some[i];
    if(t.still&&t.mode==='idle'&&!t.cut||t.asleep>g.time||t.dead||g.time<t.lands)continue;
    if(t.cut>0)t.cut--;
    if(t.ends&&g.time>=t.ends){t.dead=true;continue;}
    if(t.kind===GLOB||t.kind===RELIC){
      t.vx*=.9;t.vy*=.9;
      if(t.kind===RELIC&&t.prey)t.r=t.prey.r*.8;
    }else if(t.key>0||t.kind!==COIN)think(g,t,emit);
    t.x+=t.vx;t.y+=t.vy;
  }
  // Walkers go around houses and hills.
  if(g.time%4===0){
    // They hardly ever change, so now and then is often enough to look for them.
    if(g.time>=g.walls.at+24||g.time<g.walls.at)g.walls={at:g.time,list:g.things.filter(s=>!s.dead&&kinds[s.kind]?.solid&&s.mode==='idle').sort((a,b)=>a.x-b.x)};
    const walls=g.walls.list;
    for(const t of lively(g))if(!t.dead&&(t.vx||t.vy)&&t.kind<KING&&Math.abs(t.vx)+Math.abs(t.vy)>t.r*.002){
      const most=(kinds[MOUNTAIN].r*kinds[MOUNTAIN].spread+t.r)*.85;
      let i=0,end=walls.length;
      while(i<end){const mid=i+end>>1;if(walls[mid].x<t.x-most)i=mid+1;else end=mid;}
      for(;i<walls.length&&walls[i].x<t.x+most;i++){
        const s=walls[i],near=(s.r+t.r)*.85,dx=t.x-s.x,dy=t.y-s.y;
        if(dx>near||dx<-near||dy>near||dy<-near||s===t||s.r<t.r*.6||s.dead||s.mode!=='idle')continue;
        const d=length(dx,dy)||1e-9;
        if(d<near){const push=Math.min(near-d,t.r*.4);t.x+=dx/d*push;t.y+=dy/d*push;}
      }
    }
  }
  if(!g.guest)clash(g,emit);
  if(g.things.some(t=>t.dead))g.things=g.things.filter(t=>!t.dead);
  if(!g.guest)specials(g,emit);
  if(g.time%12===0)prune(g);
  for(const p of g.guest?[g.p]:g.blobs)if((g.time+p.i)%12===0)scan(g,p);

  // The moon comes down on the biggest blob, whoever that is by then.
  const m=g.moon;
  if(m){
    const champ=g.champ=biggest(g.blobs);
    m.wait--;
    m.x=champ.x;m.y=champ.y;
    m.r=Math.min(kinds[MOON].r,champ.r*.95);
    if(m.wait<=0&&!g.guest)finish(g,emit);
  }
}
export function finish(g,emit=noop){
  const {champ,moon}=g;
  champ.ate.moon=1;
  g.over='moon';
  emit('over',champ);
  grow(champ,moon.r*moon.r*kinds[MOON].gain,noop);
}
// A whole tick without a server. The other blobs steer by themselves.
export function tick(g,input,emit=noop){
  for(const p of g.blobs)drive(g,p,p===g.p?input:p.brain?.(g,p)??0,emit);
  advance(g,emit);
}
