// Fixed 60 Hz simulation of one world with up to eight blobs in it. The server runs
// it for everyone. Players run it too, to see their own moves at once, so only use
// arithmetic that every engine rounds alike: + - * / and Math.sqrt.

// The compass: 1 to DIRS are the headings clockwise from east, and 0 is standing still.
export const DIRS=1024;
const round=n=>Math.round(n*1e6)/1e6;
export const heading=[[0,0],...Array.from({length:DIRS},(_,i)=>{
  const a=i*2*Math.PI/DIRS;
  return [round(Math.cos(a)),round(Math.sin(a))];
})];
// How far up or down a blob looks, from STEEP below the horizon to STEEP above it.
export const TILTS=256, LEVEL=TILTS/2, STEEP=80*Math.PI/180;
const slopes=Array.from({length:TILTS},(_,i)=>{const a=(i-LEVEL)/LEVEL*STEEP;return [round(Math.cos(a)),round(Math.sin(a))];});
// One input per tick, in one number: where to walk, where to look, and the two buttons.
// Anything below WALKS only walks, and leaves the eyes where they are.
export const WALKS=DIRS+1, LIMIT=WALKS*4*DIRS*TILTS;
export const order=(walk,aim,tilt,fire,jump)=>walk+WALKS*((fire?1:0)+(jump?2:0)+4*(aim+DIRS*tilt));
export const walkOf=k=>k%WALKS;
export const firing=k=>((k-k%WALKS)/WALKS&1)===1;
export const validInput=k=>Number.isInteger(k)&&k>=0&&k<LIMIT;
// Angles in radians to steps, for whoever holds the mouse. Not for the simulation itself.
export const aimOf=a=>((Math.round(a*DIRS/(2*Math.PI))%DIRS)+DIRS)%DIRS;
export const tiltOf=a=>Math.max(0,Math.min(TILTS-1,Math.round(a/STEEP*LEVEL)+LEVEL));
export const angleOf=aim=>aim*2*Math.PI/DIRS, slopeOf=tilt=>(tilt-LEVEL)/LEVEL*STEEP;

// The menu, smallest first. Things are r to r*spread in radius, and the slop
// can eat whatever is smaller than itself. Cells are the grid they grow on.
export const kinds=[
  {id:'coin',plural:'COINS',r:.5,spread:1.2,cell:9,chance:.9,gain:.144},
  {id:'slime',plural:'SLIMES',r:1.15,spread:1.35,cell:8,chance:.9,gain:.108,moves:true,hunters:.55},
  {id:'chest',plural:'CHESTS',r:2,spread:1.35,cell:14,chance:.75,gain:.086,solid:true,hunters:.25},
  {id:'knight',plural:'KNIGHTS',r:3.2,spread:1.3,cell:21,chance:.8,gain:.037,moves:true,hunters:.6},
  {id:'tree',plural:'TREES',r:5,spread:1.35,cell:32,chance:.8,gain:.024,solid:true,hunters:0},
  {id:'house',plural:'HOUSES',r:9,spread:1.3,cell:54,chance:.85,gain:.024,solid:true,hunters:.25},
  {id:'mountain',plural:'MOUNTAINS',r:18,spread:1.4,cell:100,chance:.85,gain:.029,solid:true,hunters:.25},
  {id:'king',plural:'THE SLOP KING',r:42,spread:1,gain:.5,moves:true},
  {id:'moon',plural:'THE MOON',r:62,spread:1,gain:1}
];
export const COIN=0,SLIME=1,CHEST=2,KNIGHT=3,TREE=4,HOUSE=5,MOUNTAIN=6,KING=7,MOON=8;
export const RELIC='relic',GLOB='glob';
// Short powers, in ticks. Each has one job, and one shape (`relicArt`) and one colour wherever it shows.
// The name floats over it, and the label says what it does once it is yours. Three words at most.
export const POWER=660;
export const relics={
  sauce:{name:'HOT SAUCE',label:'SHOOT FASTER',color:'ff7a2a'},
  boots:{name:'FROG BOOTS',label:'LEAP OVER EVERYTHING',color:'3dd273'},
  mirror:{name:'MIRROR MAIL',label:'HITS BOUNCE OFF',color:'4fb4ff'}
};
// The powers a blob has, the newest first.
export const worn=p=>Object.keys(p.powers).sort((a,b)=>p.powers[b]-p.powers[a]);
// The King comes for the first big blob, but in time for everyone.
export const KINGTIME=[95*60,130*60];
export const MOONFALL=180*60, FALL=270;
export const LEAP=36, PAUSE=13;
export const SEATS=8, BITE=1.12; // A blob must be this much bigger to bite another.
export const SPEED=.088;
const SMALLEST=.92;
// How far a blob can see, in its own radii. Beyond that there is only haze.
export const WIDE=17, TALL=17;
// The slop gun. Everything is counted in the shooter's own size: a shot flies 16 radii.
export const COOL=12, HOT=6, FLIGHT=17, EYE=1.15, HEALTH=100, STING=9;
const FAST=.95, FAT=.22;
// A chest that is shot may get up and run, for RUN ticks. It loses ten coins on the way, SPILL of
// its food in each, and what it has left is for whoever catches it.
export const RUN=300;
const SPILL=.05, DROP=30, SCURRY=.62*SPEED;
// How wide and how tall things are for a shot, in their own radii.
const shapes=[[1,3.1],[1,1.8],[1,1.9],[1.05,3],[1,3.1],[1,2.6],[.8,1.75],[1,2.2]];

export const size=r=>r*.4; // Radius to the metres on screen.
// Can this blob eat that thing? One bite of the King each.
export const canEat=(p,t)=>t.kind===RELIC||t.kind===GLOB||t.r<p.r&&!(t.kind===KING&&p.bit);
// Each bite lowers the limit for everyone. A shot can bite him only if already bigger.
export const kingFloor=g=>kinds[KING].r*KINGLY**g.bites*LEAST;
export function kingAction(g){
  if(g.p.bit)return 'done';
  if(!g.king||g.king.dead||g.moon)return '';
  if(canEat(g.p,g.king))return 'bite';
  return g.king.r<=kingFloor(g)?'grow':'shrink';
}
export const canBite=(a,b)=>a.r>b.r*BITE&&!b.safe&&!b.spared;
export const SPARED=660; // How long other blobs leave a bitten one alone.
// For how many more ticks nobody can bite this blob.
export const shelter=p=>Math.max(p.safe,p.spared);
// How many shots it takes. Food needs two at most, and what is bigger than the shooter a lot more.
export const toughness=(p,t)=>{const k=t.r/p.r;return t.mode==='flop'&&k<1?1:Math.max(1,k<1?2.2*k*k:4*k*k*k);};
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
      const hunts=u(7)<kind.hunters;
      // A quarter of all chests hunt, and a third of all chests are runners.
      list.push({key:key*8+i,kind:k,x:x+dx*gap,y:y+dy*gap,
        r:kind.r*(1+(kind.spread-1)*u(4)),rare:u(5),look:Math.floor(u(6)*12),hunts,runs:k===CHEST&&!hunts&&u(8)<4/9});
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
  const t={id:++g.count,key:-g.count,kind:0,x:0,y:0,r:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,look:0,rare:0,hunts:false,runs:false,
    dead:false,ends:0,born:g.time,way:1+Math.floor(roll(g)*DIRS),prey:null,stirred:false,
    still:o.key>0&&!kinds[o.kind].moves&&!o.hunts,lands:0,worth:0,relic:'',royal:false,eye:null,asleep:0,dent:0,struck:-999,hidden:0};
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
        if(o.rare<share&&!g.live.has(o.key)&&!g.gone.has(o.key)&&!g.ran.has(o.key)&&!crowded(g,o))add(g,o);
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

// Everyone starts in a ring, close enough to see each other with room to breathe.
const starts=Array.from({length:SEATS},(_,i)=>heading[1+i*DIRS/SEATS].map(n=>n*19));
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
    things:[],shots:[],lively:{from:null,list:[]},walls:{at:-99,list:[]},plans:mapOf(seed),live:new Set(),gone:new Set(),ran:new Set(),king:null,kingCame:false,bites:0,moon:null,dropAt:0,bumps:new Map()};
  crew.forEach(({name='',kind='player',seat=0},i)=>{
    const [x,y]=starts[seat];
    g.blobs.push({i,seat,name,kind,x,y,vx:0,vy:0,m:1,r:1,way:1,input:0,safe:0,spared:0,leap:0,rest:0,z:0,powers:{},
      // Everyone starts with a look at the others.
      aim:(seat*DIRS/SEATS+DIRS/2)%DIRS,tilt:LEVEL,hp:HEALTH,stung:-999,cool:0,splats:0,
      ate:{},hits:0,tier:0,top:1,relicAt:8*60,bag:[],bit:false,chased:0,cells:new Map(),near:null,lookAt:0,brain:null,spooked:false});
    for(let j=0;j<8;j++){
      const [u,v]=heading[1+j*DIRS/8];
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
export const meal=t=>t.kind===RELIC?0:t.kind===GLOB?t.worth:t.worth||t.r*t.r*kinds[t.kind].gain*(1-SPILL*spilt(t));
// How many coins a chest has lost so far.
const spilt=t=>t.mode==='run'?Math.floor((RUN-t.wait)/DROP):t.mode==='flop'?RUN/DROP:0;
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
  t.mode='stun';t.wait=60;t.prey=null;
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
  p.vx=dx*p.r*.24;
  p.vy=dy*p.r*.24;
  if(!loss)return 0;
  p.m-=loss;
  p.r=Math.sqrt(p.m);
  p.hp=HEALTH;
  for(let i=0;i<7;i++){
    const [x,y]=heading[1+(Math.floor(roll(g)*146)+i*146)%DIRS],v=p.r*(.14+.1*roll(g));
    add(g,{kind:GLOB,x:p.x+x*p.r*.9,y:p.y+y*p.r*.9,vx:x*v,vy:y*v,r:Math.sqrt(loss/7),worth:loss*share/7,
      look:i,ends:g.time+480});
  }
  return loss;
}
function hurt(g,p,t,dx,dy,emit){
  shed(g,p,p.m*.12,.8,dx,dy);
  p.safe=210;
  p.hits++;
  t.mode='tired';t.wait=130;t.rest=280;
  emit('hurt',t,p);
}
const pairOf=(a,b)=>Math.min(a.i,b.i)*SEATS+Math.max(a.i,b.i);
// No bite, but a soft bounce for both, each in its own size. `why` is 'close' or 'spared'.
function bump(g,a,b,dx,dy,why,emit){
  const pair=pairOf(a,b);
  if(g.time<(g.bumps.get(pair)||0)||(a.vx-b.vx)*dx+(a.vy-b.vy)*dy<=0)return;
  g.bumps.set(pair,g.time+40);
  // A giant hardly notices a small one.
  const back=(Math.max(0,a.vx*dx+a.vy*dy)+a.r*.07)*Math.min(1,1.6*b.r/a.r),away=Math.max(0,-b.vx*dx-b.vy*dy)+b.r*.07;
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
    const reached=dist<a.r*.9+b.r*.55;
    if(reached&&canBite(a,b)){
      if(b.powers.mirror){
        a.vx=-dx*a.r*.32;a.vy=-dy*a.r*.32;
        b.spared=40;
        emit('clang',a,b);
        continue;
      }
      const loss=shed(g,b,b.m*.12,.5,dx,dy);
      b.safe=180;b.spared=SPARED;b.hits++;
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
    if((kind.moves||t.hunts)&&dist<4*R+t.r){
      if(t.mode!=='flee'){t.mode='flee';emit('flee',t,p);}
      return go(-dx,-dy,v*(king?.46:t.kind===KNIGHT?.36:.28));
    }
    if(t.mode==='flee'){t.mode='idle';t.wait=0;}
    // The King is too proud to leave, even when he is the snack.
    if(king)go(dx,dy,v*.45);
    else if(kind.moves)wander(g,t,v*.14);
    else go(0,0,0);
    return;
  }
  switch(t.mode){
    case 'alert':
      go(0,0,0);
      if(t.wait<=0){t.mode='chase';t.wait=king?180:210;}
      return;
    case 'chase':
      go(dx,dy,v*(king?.54:.56));
      if(t.wait<=0){t.mode='tired';t.wait=100;t.rest=180;}
      else if(dist<2.3*R+t.r&&t.wait<(king?150:180)){t.mode='windup';t.wait=king?46:40;emit('windup',t,p);}
      return;
    case 'windup':
      go(-dx,-dy,v*.18);
      if(t.wait<=0){t.mode='lunge';t.wait=24;t.vx=dx*v*1.45;t.vy=dy*v*1.45;}
      return;
    case 'lunge':
      if(t.wait<=0){t.mode='tired';t.wait=king?90:110;t.rest=king?60:220;}
      return;
    case 'tired':
      go(0,0,0);
      if(t.wait<=0){t.mode='idle';t.wait=0;}
      return;
  }
  if(t.mode==='flee')t.mode='idle';
  const hungry=king?!p.bit:t.hunts&&t.r<2.6*R&&dist<5.5*R+t.r&&p.chased<1;
  // Far from his prey, the King simply walks over.
  if(king&&hungry&&dist>14*R+t.r)return go(dx,dy,v*.8);
  if(hungry&&!t.rest&&!p.safe){
    t.mode='alert';t.wait=king?64:52;t.prey=p;
    if(!king)p.chased++;
    emit('spot',t,p);
  }else if(kind.moves)wander(g,t,v*.14);
  else go(0,0,0);
}

// --- Chests that run away ---
// Will this chest run when that blob shoots it? The first one a player shoots always does, so
// nobody misses it. One that is already after somebody has other plans.
export const skittish=(p,t)=>t.kind===CHEST&&(t.mode==='idle'||t.mode==='flee')&&(t.runs||p.kind==='player'&&!p.spooked);
export function spook(g,p,t,emit=noop){
  stir(g,t);
  Object.assign(t,{mode:'run',wait:RUN,hunts:false,prey:p,asleep:0,dent:0,hidden:0});
  p.spooked=true;
  // It never goes back to where it grew.
  g.ran.add(t.key);
  emit('scream',t,p);
}
// Away from whoever shot it, in zigzags, and slower than they are. Then it trips and stays down.
const zigzag=[1.1,-1.1,.5,-1.3,1.2,-.6];
function scamper(g,t,emit){
  if(t.mode==='flop'){t.vx*=.8;t.vy*=.8;return;}
  const p=t.prey||g.p,dx=t.x-p.x,dy=t.y-p.y,dist=length(dx,dy)||1e-9,v=SCURRY*p.r;
  t.wait--;
  const side=zigzag[(Math.max(0,Math.floor(t.wait/24))+t.look)%zigzag.length],n=v/Math.sqrt(1+side*side)/dist;
  t.vx+=((dx-dy*side)*n-t.vx)*.2;t.vy+=((dy+dx*side)*n-t.vy)*.2;
  if(!g.guest&&t.wait%DROP===0){
    const [x,y]=heading[1+Math.floor(roll(g)*DIRS)],k=.03*p.r;
    add(g,{kind:COIN,x:t.x,y:t.y,vx:x*k-t.vx*.6,vy:y*k-t.vy*.6,r:Math.max(.3*t.r,.16*p.r),
      worth:t.r*t.r*kinds[CHEST].gain*SPILL,ends:g.time+900});
  }
  if(t.wait<=0){t.mode='flop';t.wait=0;emit('trip',t,p);}
}

function gifts(g,p,emit){
  // Right where it is looking.
  const [hx,hy]=heading[1+p.aim];
  if(g.time>=p.relicAt){
    // One relic at a time. An ignored one moves on after a while.
    p.relicAt=g.time+22*60*luck(g,p);
    if(!p.bag.length){
      p.bag=Object.keys(relics);
      for(let i=p.bag.length-1;i>0;i--){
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
    const king=g.king=add(g,{kind:KING,r:kinds[KING].r,hunts:true}),p=nearest(g,king),[hx,hy]=heading[1+p.aim],d=Math.max(15*p.r,p.r*5+100);
    king.x=p.x+hx*d;king.y=p.y+hy*d;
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

// One step of a blob's own motion.
export function move(p,input,emit=noop){
  const {powers}=p;
  for(const id in powers)if(!--powers[id]){delete powers[id];emit('fade',id,p);}
  if(p.safe>0)p.safe--;
  if(p.spared>0)p.spared--;
  const walk=input%WALKS,keys=(input-walk)/WALKS;
  if(keys){p.aim=keys>>2&DIRS-1;p.tilt=keys>>12;}
  // Everybody can hop. Frog Boots turn that into a leap over anything.
  if(p.leap>0){
    p.leap--;
    if(!p.leap)p.rest=PAUSE;
  }else if(p.rest>0)p.rest--;
  else if(keys&2){p.leap=LEAP;emit('leap',p,p);}
  const s=p.leap/LEAP,[ix,iy]=heading[walk];
  p.z=4*s*(1-s)*(powers.boots?2.1:.9)*p.r;
  p.input=input;
  if(walk)p.way=walk;
  const v=SPEED*p.r*(p.leap?powers.boots?1.6:1.15:1),ease=p.safe>185?.06:.15;
  p.vx+=(ix*v-p.vx)*ease;
  p.vy+=(iy*v-p.vy)*ease;
  p.x+=p.vx;p.y+=p.vy;
}
// Nobody should get their eyes inside a big house.
export const contact=(p,t)=>Math.max((p.r+t.r)*.82,t.r+p.r*.6);
// Too big to eat: slide around it. Ease out if a leap ended inside.
export function slide(p,t){
  const dx=p.x-t.x,dy=p.y-t.y,touch=contact(p,t);
  if(dx>touch||dx<-touch||dy>touch||dy<-touch)return;
  const dist=length(dx,dy)||1e-9;
  if(dist>=touch)return;
  const push=Math.min(touch-dist,p.r*.3);
  p.x+=dx/dist*push;p.y+=dy/dist*push;
}
// What a blob could touch within the next few ticks.
function around(g,p){
  if(!p.near||g.time>=p.lookAt||g.time<p.lookAt-6){
    const reach=6*p.r;
    p.lookAt=g.time+6;
    p.near=g.things.filter(t=>{
      const far=reach+t.r,dx=p.x-t.x,dy=p.y-t.y;
      return dx<far&&dx>-far&&dy<far&&dy>-far&&minds(p,t);
    });
  }
  return p.near;
}
// --- The slop gun ---
// Shots are not sent to anyone. Whoever knows where a blob looks and that it fires can see them
// for themselves, but only the server says what they did.
export function trigger(g,p,input,emit=noop){
  if(p.cool>0)p.cool--;
  if(p.cool||!firing(input))return;
  p.cool=p.powers.sauce?HOT:COOL;
  const s=aimed(g,p,p.aim,p.tilt);
  g.shots.push(s);
  emit('shoot',s,p);
}
function aimed(g,p,aim,tilt){
  const [hx,hy]=heading[1+aim],[flat,up]=slopes[tilt];
  const s={by:p,x:p.x+hx*.5*p.r,y:p.y+hy*.5*p.r,z:p.z+EYE*p.r,hx,hy,flat,up,v:FAST*p.r,r:FAT*p.r,
    left:FLIGHT,near:null};
  s.near=ahead(g,s);
  return s;
}
// What a blob would hit if it fired now: {hit,blob}, or nothing.
export function lookAt(g,p,aim,tilt){
  const s=aimed(g,p,aim,tilt);
  s.v*=FLIGHT;
  const at=meet(g,s);
  return at.hit?at:null;
}
// Everything a shot might meet on its way.
function ahead(g,s){
  const p=s.by,far=s.v*(FLIGHT+1),slack=3*p.r;
  return g.things.filter(t=>{
    if(t.dead||t.kind===GLOB||t.kind===RELIC)return false;
    const dx=t.x-s.x,dy=t.y-s.y,along=dx*s.hx+dy*s.hy;
    if(along<-t.r-slack||along>far+t.r+slack)return false;
    const side=dx*s.hy-dy*s.hx,most=t.r*1.1+slack;
    return side<most&&side>-most&&minds(p,t);
  });
}
// When in this tick, from 0 to 1, a shot runs into an upright drum. 2 is never.
function pierce(s,x,y,r,low,high){
  const dx=x-s.x,dy=y-s.y,along=dx*s.hx+dy*s.hy,off=dx*dx+dy*dy-along*along,reach=r+s.r;
  if(off>=reach*reach||along<-reach)return 2;
  const half=Math.sqrt(reach*reach-off),v=s.v*s.flat,start=(along-half)/v,end=(along+half)/v;
  if(start>1||end<0)return 2;
  const from=Math.max(0,start),to=Math.min(1,end),a=s.z+s.up*s.v*from,b=s.z+s.up*s.v*to;
  return Math.min(a,b)<high+s.r&&Math.max(a,b)>low-s.r?from:2;
}
// The first thing in the way of a shot within one step of it.
function meet(g,s){
  let first=1.5,hit=null,blob=false,ground=false;
  for(const t of s.near){
    if(t.dead||t.hidden>g.time||g.time<t.lands)continue;
    const [wide,tall]=shapes[t.kind],at=pierce(s,t.x,t.y,t.r*wide,0,t.r*tall);
    if(at<first){first=at;hit=t;}
  }
  for(const b of g.blobs)if(b!==s.by){
    const at=pierce(s,b.x,b.y,b.r,b.z,b.z+b.r*1.4);
    if(at<first){first=at;hit=b;blob=true;}
  }
  const land=s.up<0?s.z/(-s.up*s.v):2;
  if(land<=1&&land<first){first=land;hit=null;blob=false;ground=true;}
  return {first,hit,blob,ground};
}
function fly(g,emit){
  for(let i=0,count=g.shots.length;i<count;i++){
    const s=g.shots[i],{first,hit,blob,ground}=meet(g,s);
    if(ground)s.left=0;
    const step=s.v*Math.min(1,first);
    s.x+=s.hx*s.flat*step;s.y+=s.hy*s.flat*step;s.z+=s.up*step;
    if(hit){
      s.left=0;
      if(blob)sting(g,s,hit,emit);else strike(g,s,hit,emit);
    }else if(ground)emit('splash',s,s.by);
    else s.left--;
  }
  if(g.shots.some(s=>!s.left))g.shots=g.shots.filter(s=>s.left);
}
// A shot hits a thing. What gives in is gulped down on the spot, from any distance.
function strike(g,s,t,emit){
  const p=s.by;
  emit('hit',t,p,s);
  // The guns of others are only for show here.
  if(g.guest&&p!==g.p)return;
  t.struck=g.time;
  if(t.kind===KING){
    if(g.guest||g.moon)return;
    if(canEat(p,t))feast(g,p,t,emit);
    else t.r=Math.max(t.r*(1-WHITTLE*Math.min(1.5,p.r/t.r)),Math.min(t.r,kingFloor(g)));
    return;
  }
  // Shots only knock some gold off a running chest: catch it, or wait until it trips.
  if(t.mode==='run')return;
  // Only the server says when one starts to run.
  if(skittish(p,t)){if(!g.guest)spook(g,p,t,emit);return;}
  t.dent+=1/toughness(p,t);
  if(t.dent>.999){
    // It goes out of sight until the server says who got it.
    if(g.guest){t.hidden=g.time+45;t.dent=0;emit('pop',t,p,s);}
    else eat(g,p,t,emit);
    return;
  }
  if(g.guest||!kinds[t.kind].moves&&!t.hunts)return;
  const push=.1*p.r*Math.min(1,p.r/t.r);
  t.vx+=s.hx*push;t.vy+=s.hy*push;
  // It knows where that came from.
  if(t.hunts&&t.r>=p.r&&t.r<2.6*p.r&&t.mode==='idle'&&!t.rest&&!p.safe){
    t.mode='alert';t.wait=52;t.prey=p;t.asleep=0;p.chased++;
    emit('spot',t,p);
  }
}
// How fast shots wear the King down, and how far.
const WHITTLE=.0038, LEAST=.74;
// A shot hits a blob. That takes health, and only an empty one costs slop.
function sting(g,s,b,emit){
  const p=s.by;
  if(shelter(b))return emit('block',p,b,s);
  if(b.powers.mirror){
    // Back to where it came from.
    s.by=b;s.hx=-s.hx;s.hy=-s.hy;s.up=-s.up;s.left=FLIGHT;
    s.near=ahead(g,s);
    return emit('clang',p,b);
  }
  emit('sting',p,b,s);
  if(g.guest)return;
  // No shooting from inside a bubble.
  p.safe=p.spared=0;
  b.hp-=STING*Math.max(.5,Math.min(1.5,p.r/b.r));
  b.stung=g.time;
  if(b.hp>0)return;
  const loss=shed(g,b,b.m*.12,.5,s.hx,s.hy);
  b.hp=HEALTH;b.safe=180;b.spared=SPARED;b.hits++;
  p.splats++;
  emit('splat',p,b);
  grow(p,loss*.35,emit);
}

// One tick of one blob: it moves, shoots, eats and bumps into things.
export function drive(g,p,input,emit=noop){
  if(g.over)return;
  move(p,input,emit);
  const {powers}=p,air=p.leap>0&&!!powers.boots,things=around(g,p);
  trigger(g,p,input,emit);
  // Eating changes the slop's size, so read it afresh for every thing.
  for(let i=0,count=things.length;i<count;i++){
    const t=things[i],near=3*p.r+t.r;
    let dx=p.x-t.x,dy=p.y-t.y;
    if(dx>near||dx<-near||dy>near||dy<-near||t.dead||g.time<t.lands)continue;
    const food=canEat(p,t),dist=length(dx,dy)||1e-9;
    dx/=dist;dy/=dist;
    if(air){
      // Snatch food from the air, but never touch the ground.
      if(food&&t.kind===RELIC&&dist<p.r*1.4)eat(g,p,t,emit);
      continue;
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
    if(dist>=contact(p,t))continue;
    if(hunting(t)&&t.mode!=='alert'||t.kind===KING&&t.mode!=='stun'&&!p.bit){
      if(powers.mirror){
        // It bounces off dizzy, but in one piece.
        t.mode='stun';t.wait=t.kind===KING?14:45;
        t.vx=-dx*p.r*.3;t.vy=-dy*p.r*.3;
        stir(g,t);
        emit('clang',t,p);
      }else if(!p.safe&&!p.leap&&!g.guest)hurt(g,p,t,dx,dy,emit);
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
    if(t.still&&t.mode==='idle'||t.asleep>g.time||t.dead||g.time<t.lands)continue;
    if(t.ends&&g.time>=t.ends){t.dead=true;continue;}
    if(t.kind===GLOB||t.kind===RELIC){
      t.vx*=.9;t.vy*=.9;
      if(t.kind===RELIC&&t.prey)t.r=t.prey.r*.8;
    }else if(t.mode==='run'||t.mode==='flop')scamper(g,t,emit);
    else if(t.key>0||t.kind!==COIN)think(g,t,emit);
    else{t.vx*=.9;t.vy*=.9;}
    t.x+=t.vx;t.y+=t.vy;
  }
  fly(g,emit);
  if(!g.guest)for(const p of g.blobs)if(p.hp<HEALTH&&g.time-p.stung>120)p.hp=Math.min(HEALTH,p.hp+.6);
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
