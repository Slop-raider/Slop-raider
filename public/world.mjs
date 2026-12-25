// Fixed 60 Hz simulation. The server replays the same inputs for ballot rewards,
// so only use arithmetic that every engine rounds alike: + - * / and Math.sqrt.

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
  {id:'king',plural:'THE SLOP KING',r:42,spread:1,gain:1.6,moves:true},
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
export const MOONFALL=180*60, FALL=270;
export const LEAP=36, PAUSE=13;
const SPEED=.112, SMALLEST=.92;
// Half of what a screen can show, in slop radii.
export const WIDE=14, TALL=17;

export const size=r=>r*.4; // Radius to the metres on screen.
export const canEat=(g,t)=>t.kind===RELIC||t.kind===GLOB||t.r<g.p.r;
// Things thin out and vanish as the slop outgrows them.
export const plenty=(g,k)=>Math.max(0,Math.min(1,(kinds[k].r/g.p.r-.16)/.24));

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
  if(g.plans.size>6000)g.plans.clear();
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
// Nothing small may hide under something bigger, or on top of the start.
function crowded(g,o){
  const start=length(o.x,o.y);
  if(o.kind===COIN?start<6:start<o.r*1.25+7)return true;
  for(let k=Math.max(o.kind+1,CHEST);k<=MOUNTAIN;k++){
    if(!kinds[k].solid)continue;
    const c=kinds[k].cell,cx=Math.floor(o.x/c),cy=Math.floor(o.y/c);
    for(let i=cx-1;i<=cx+1;i++)for(let j=cy-1;j<=cy+1;j++){
      for(const q of plan(g,k,i,j))if(length(q.x-o.x,q.y-o.y)<q.r*1.05+o.r)return true;
    }
  }
  return false;
}
function add(g,o){
  const t={id:++g.count,kind:0,x:0,y:0,r:0,vx:0,vy:0,mode:'idle',wait:0,rest:0,cut:0,look:0,rare:0,hunts:false,
    dead:false,ends:0,born:g.time,key:undefined,way:1+Math.floor(roll(g)*DIRS),
    still:o.key!==undefined&&!kinds[o.kind].moves&&!o.hunts,...o};
  g.things.push(t);
  if(t.key!==undefined)g.live.add(t.key);
  return t;
}
function scan(g){
  const {x,y,r}=g.p,w=(WIDE+1.5)*r,h=(TALL+1.5)*r;
  for(const [key,{k,cx,cy}] of g.cells){
    const c=kinds[k].cell;
    if(!plenty(g,k)||Math.abs((cx+.5)*c-x)>w*1.2+c||Math.abs((cy+.5)*c-y)>h*1.2+c)g.cells.delete(key);
  }
  g.things=g.things.filter(t=>{
    if(t.key===undefined)return true;
    const far=kinds[t.kind].cell*2;
    if(t.rare<plenty(g,t.kind)&&Math.abs(t.x-x)<w*1.2+far&&Math.abs(t.y-y)<h*1.2+far)return true;
    g.live.delete(t.key);
    return false;
  });
  for(let k=COIN;k<=MOUNTAIN;k++){
    const share=plenty(g,k),c=kinds[k].cell;
    if(!share)continue;
    for(let cx=Math.floor((x-w)/c);cx<=(x+w)/c;cx++)for(let cy=Math.floor((y-h)/c);cy<=(y+h)/c;cy++){
      const key=(k*8192+cx+4096)*8192+cy+4096;
      if(g.cells.has(key))continue;
      g.cells.set(key,{k,cx,cy});
      for(const o of plan(g,k,cx,cy)){
        if(o.rare<share&&!g.live.has(o.key)&&!g.gone.has(o.key)&&!crowded(g,o))add(g,o);
      }
    }
  }
}

export function create(seed=1){
  seed>>>=0;
  const g={seed,dice:seed,time:0,over:'',count:0,
    p:{x:0,y:0,vx:0,vy:0,m:1,r:1,way:1,safe:0,leap:0,z:0},
    things:[],plans:new Map(),cells:new Map(),live:new Set(),gone:new Set(),
    ate:{},hits:0,tier:0,top:1,powers:{},relicAt:8*60,bag:[],king:null,kingEaten:false,moon:null};
  for(let i=0;i<8;i++){
    const [x,y]=heading[1+i*8];
    add(g,{kind:COIN,x:x*4,y:y*4,r:.5,look:i,rare:0});
  }
  scan(g);
  return g;
}

function grow(g,m,emit){
  const p=g.p;
  p.m+=m;
  p.r=Math.sqrt(p.m);
  if(p.r>g.top)g.top=p.r;
  while(g.tier<MOON&&g.top>kinds[g.tier+1].r){
    g.tier++;
    emit('tier',g.tier);
  }
}
function eat(g,t,emit){
  t.dead=true;
  if(t.key!==undefined){g.gone.add(t.key);g.live.delete(t.key);}
  emit('eat',t);
  if(t.kind===RELIC){
    g.powers[t.relic]=POWER;
    if(t.relic==='boots')g.p.rest=0;
    g.relicAt=g.time+13*60;
    emit('relic',t);
    return;
  }
  if(t.kind===GLOB)return grow(g,t.worth,emit);
  const id=kinds[t.kind].id;
  g.ate[id]=(g.ate[id]||0)+1;
  if(t.kind===KING){
    g.king=null;
    g.kingEaten=true;
    emit('feast',t);
  }
  // Even a King cut down to size is filling enough to take on the moon.
  const r=t.kind===KING?kinds[KING].r:t.r;
  grow(g,r*r*kinds[t.kind].gain,emit);
}
// Big things knock pieces off. Most of them can be gobbled back up.
function hurt(g,t,dx,dy,emit){
  const p=g.p,loss=Math.min(p.m*.17,p.m-SMALLEST*SMALLEST);
  p.safe=150;
  p.vx=dx*p.r*.34;
  p.vy=dy*p.r*.34;
  g.hits++;
  t.mode='tired';t.wait=100;t.rest=220;
  emit('hurt',t);
  if(loss<=0)return;
  p.m-=loss;
  p.r=Math.sqrt(p.m);
  for(let i=0;i<7;i++){
    const [x,y]=heading[1+(Math.floor(roll(g)*9)+i*9)%DIRS],v=p.r*(.16+.12*roll(g));
    add(g,{kind:GLOB,x:p.x+x*p.r*.9,y:p.y+y*p.r*.9,vx:x*v,vy:y*v,r:Math.sqrt(loss/7),worth:loss*.115,
      look:i,ends:g.time+420});
  }
}
// Relics can wear big things down, but the King stays a proper meal.
function trim(g,t,emit){
  const king=t.kind===KING;
  t.r=Math.max(t.r*(king?.97:.82),kinds[t.kind].r*(king?.88:.55));
  t.cut=14;
  t.mode='stun';t.wait=king?14:45;
  emit('cut',t);
}

function wander(g,t,v){
  if(t.wait<=0){
    t.wait=60+Math.floor(roll(g)*120);
    t.way=roll(g)<.35?0:1+Math.floor(roll(g)*DIRS);
  }
  const [x,y]=heading[t.way];
  t.vx+=(x*v-t.vx)*.1;t.vy+=(y*v-t.vy)*.1;
}
// dx, dy point from the thing to the slop.
function think(g,t,dx,dy,dist,emit){
  const p=g.p,R=p.r,v=SPEED*R,big=t.r>=R,kind=kinds[t.kind],king=t.kind===KING;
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
      if(t.mode!=='flee'){t.mode='flee';emit('flee',t);}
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
      else if(dist<2.3*R+t.r&&t.wait<(king?160:235)){t.mode='windup';t.wait=king?34:26;emit('windup',t);}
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
  const hungry=king||t.hunts&&t.r<2.6*R&&dist<6.5*R+t.r&&g.chasers<(R<9?1:2);
  if(hungry&&!t.rest&&!p.safe){
    t.mode='alert';t.wait=king?50:34;
    if(!king)g.chasers++;
    emit('spot',t);
  }else if(kind.moves)wander(g,t,v*.16);
  else go(0,0,0);
}

function spawnSpecials(g,emit){
  const p=g.p,[hx,hy]=heading[p.way];
  if(g.time>=g.relicAt){
    // One relic at a time. An ignored one moves on after a while.
    g.relicAt=g.time+22*60;
    if(!g.bag.length){
      g.bag=Object.keys(relics);
      if(g.time<1000)g.bag=roll(g)<.5?['fang','boots']:['boots','fang'];
      else for(let i=g.bag.length-1;i>0;i--){
        const j=Math.floor(roll(g)*(i+1));
        [g.bag[i],g.bag[j]]=[g.bag[j],g.bag[i]];
      }
    }
    add(g,{kind:RELIC,relic:g.bag.shift(),x:p.x+hx*8*p.r,y:p.y+hy*8*p.r,r:p.r*.8,ends:g.time+16*60});
    emit('offer');
  }
  if(!g.king&&!g.kingEaten&&!g.moon&&p.r>=23){
    g.king=add(g,{kind:KING,x:p.x-hx*15*p.r,y:p.y-hy*15*p.r,r:kinds[KING].r,hunts:true,look:0});
    emit('king',g.king);
  }
  // It rains coins when there is nothing left to eat nearby.
  if(g.time%100===0){
    let food=0;
    for(const t of g.things)if(t.r<p.r&&t.r>.3*p.r&&Math.abs(t.x-p.x)<9*p.r&&Math.abs(t.y-p.y)<9*p.r)food++;
    if(food<7){
      const [x,y]=heading[1+Math.floor(roll(g)*DIRS)],d=p.r*(4+3*roll(g));
      clusters[Math.floor(roll(g)*clusters.length)].forEach(([u,v],i)=>add(g,{kind:COIN,r:p.r*.42,look:i,
        x:p.x+x*d+u*p.r*1.3,y:p.y+y*d+v*p.r*1.3,lands:g.time+40+i*4,ends:g.time+1500}));
    }
  }
  // The King sheds snacks, so there is always a way to outgrow him.
  if(g.king&&g.time%170===0&&g.things.filter(t=>t.royal).length<7){
    const t=g.king,[x,y]=heading[1+Math.floor(roll(g)*DIRS)];
    add(g,{kind:SLIME,royal:true,x:t.x+x*t.r,y:t.y+y*t.r,vx:x*p.r*.3,vy:y*p.r*.3,r:p.r*(.42+.2*roll(g)),
      look:3,hunts:false,mode:'stun',wait:30});
  }
  if(!g.moon&&(g.time>=MOONFALL-FALL||g.kingEaten&&!g.king&&g.time>=(g.dropAt??=g.time+100))){
    g.moon={kind:MOON,r:kinds[MOON].r,wait:FALL,look:0};
    emit('moon',g.moon);
  }
}

function useFangs(g,t,emit){
  const p=g.p;
  for(const s of [0,DIRS/2]){
    const [x,y]=heading[1+(g.time+s)%DIRS];
    for(const d of [1.5,2.3])if(length(p.x+x*d*p.r-t.x,p.y+y*d*p.r-t.y)<.42*p.r+t.r*.85){
      if(canEat(g,t))eat(g,t,emit);
      else if(t.r<5*p.r)trim(g,t,emit);
      return;
    }
  }
}

export function tick(g,input,emit=noop){
  if(g.over)return;
  g.time++;
  const p=g.p,{powers}=g;
  for(const id in powers)if(!--powers[id]){delete powers[id];emit('fade',id);}
  if(p.safe>0)p.safe--;

  // Frog Boots leap by themselves, in whatever direction the slop is steered.
  let landed=false;
  if(p.leap>0){
    p.leap--;
    const s=p.leap/LEAP;
    p.z=4*s*(1-s)*2.1*p.r;
    if(!p.leap){p.z=0;p.rest=PAUSE;landed=true;}
  }else if(powers.boots){
    if(p.rest>0)p.rest--;
    else if(input){p.leap=LEAP;emit('leap');}
  }
  const air=p.leap>0;
  const [ix,iy]=heading[input];
  if(input)p.way=input;
  const v=SPEED*p.r*(powers.sauce?1.5:1)*(air?1.85:1);
  const ease=p.safe>125?.05:.15;
  p.vx+=(ix*v-p.vx)*ease;
  p.vy+=(iy*v-p.vy)*ease;
  p.x+=p.vx;p.y+=p.vy;

  g.chasers=0;
  for(const t of g.things)if(hunting(t)&&t.kind!==KING)g.chasers++;
  // Eating changes the slop's size, so read it afresh for every thing.
  const count=g.things.length;
  for(let i=0;i<count;i++){
    const t=g.things[i];
    if(t.dead||t.kind===COIN&&g.time<t.lands)continue;
    let dx=p.x-t.x,dy=p.y-t.y;
    const near=(powers.tap?8:3)*p.r+t.r;
    if(t.still&&t.mode==='idle'&&!t.cut&&(dx>near||dx<-near||dy>near||dy<-near))continue;
    let dist=length(dx,dy)||1e-9;
    dx/=dist;dy/=dist;
    if(t.cut>0)t.cut--;
    if(t.ends&&g.time>=t.ends){t.dead=true;continue;}
    if(t.kind===GLOB||t.kind===RELIC){
      t.vx*=.9;t.vy*=.9;
      if(t.kind===RELIC)t.r=p.r*.8;
    }else if(!t.still||t.mode==='stun')think(g,t,dx,dy,dist,emit);
    const food=canEat(g,t);
    if(powers.tap&&food&&t.kind!==RELIC&&dist<8*p.r){
      const pull=SPEED*p.r*(1.5-dist/(8*p.r));
      t.x+=dx*pull;t.y+=dy*pull;
    }
    t.x+=t.vx;t.y+=t.vy;
    if(air){
      // Snatch food from the air, but never touch the ground.
      if(food&&t.kind===RELIC&&dist<p.r*1.4)eat(g,t,emit);
      continue;
    }
    if(landed){
      if(food&&dist<1.9*p.r+t.r*.4){eat(g,t,emit);continue;}
      if(!food&&t.kind!==KING&&dist<1.7*p.r+t.r){t.mode='stun';t.wait=70;t.rest=60;}
    }
    if(powers.fang&&!t.cut&&dist<3*p.r+t.r&&t.kind!==GLOB&&t.kind!==RELIC){
      useFangs(g,t,emit);
      if(t.dead)continue;
    }
    if(canEat(g,t)){
      const fresh=t.kind===GLOB&&t.ends-g.time>385;
      if(!fresh&&dist<p.r*1.06+t.r*.38)eat(g,t,emit);
      continue;
    }
    const touch=p.r*.82+t.r*.82;
    if(dist>=touch)continue;
    if(hunting(t)&&t.mode!=='alert'||t.kind===KING&&t.mode!=='stun'){
      if(powers.mirror){
        if(!t.cut){
          trim(g,t,emit);
          t.vx=-dx*p.r*.3;t.vy=-dy*p.r*.3;
          emit('clang',t);
        }
      }else if(!p.safe)hurt(g,t,dx,dy,emit);
    }
    // Too big to eat: slide around it. Ease out if a leap ended inside.
    const push=Math.min(touch-dist,p.r*.3);
    p.x+=dx*push;p.y+=dy*push;
  }
  // Walkers go around houses and hills.
  const inView=t=>Math.abs(t.x-p.x)<14*p.r+t.r&&Math.abs(t.y-p.y)<14*p.r+t.r;
  const walls=g.time%4?null:g.things.filter(s=>!s.dead&&kinds[s.kind]?.solid&&s.mode==='idle'&&inView(s));
  if(walls)for(const t of g.things)if(!t.dead&&(t.vx||t.vy)&&t.kind<KING&&inView(t)){
    for(const s of walls){
      if(s===t||s.r<t.r*.6)continue;
      const dx=t.x-s.x,dy=t.y-s.y,near=(s.r+t.r)*.85;
      if(Math.abs(dx)>near||Math.abs(dy)>near)continue;
      const d=length(dx,dy)||1e-9;
      if(d<near){const push=Math.min(near-d,t.r*.4);t.x+=dx/d*push;t.y+=dy/d*push;}
    }
  }
  if(g.things.some(t=>t.dead))g.things=g.things.filter(t=>!t.dead);
  spawnSpecials(g,emit);
  if(g.time%12===0)scan(g);

  // The moon comes down on the slop. Open wide.
  const m=g.moon;
  if(m){
    m.wait--;
    m.x=p.x;m.y=p.y;
    if(m.wait<=0){
      if(m.r<p.r){
        g.ate.moon=1;
        grow(g,m.r*m.r*kinds[MOON].gain,emit);
        g.over='moon';
      }else g.over='flat';
      emit('over',g.over);
    }
  }
}
