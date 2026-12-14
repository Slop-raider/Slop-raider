// Fixed 60 Hz simulation. The server replays the same inputs for ballot rewards.
export const LEFT=1, RIGHT=2, JUMP=4, HIT=8;
export const names=['Sunlit ruins','Ember falls','The Slop King'];
export const levels=[
  // Left edge, surface, width, optional floating ledge
  [[0,216,290],[334,193,166],[544,214,220],[620,156,78,1],[812,180,144],[1000,213,225],[1100,159,74,1],[1268,180,130],[1442,208,270]],
  [[0,216,188],[236,177,104],[394,211,182],[620,170,114],[778,133,98,1],[920,179,174],[1140,214,145],[1328,170,102],[1474,208,196],[1536,150,84,1],[1718,173,104],[1865,138,88,1],[1992,201,240]],
  [[0,220,500],[86,160,80,1],[334,160,80,1]]
];
export const end = g => levels[g.stage].at(g.stage===2 ? 0 : -1);
export const width = g => end(g)[0]+end(g)[2];
export const gate = g => width(g)-68;
const spawns=[
  [[0,221],[1,84],[2,62],[4,88,1],[5,137],[6,72],[7,76,1]],
  [[1,70],[2,77,1],[3,80],[5,53],[5,132],[6,96,1],[7,66],[8,58],[8,150,1],[10,70],[12,94,1]],
  [[0,380,2]]
];
function enter(g,stage) {
  g.stage=stage;
  g.time=0;
  g.wait=0;
  const platforms=levels[stage];
  g.p={x:48,y:platforms[0][1],vx:0,vy:0,face:1,floor:0,save:0,grace:6,buffer:0,attack:0,inv:0,step:0};
  g.enemies=spawns[stage].map(([i,dx,type=0],n)=>{
    const [x,y,w]=platforms[i];
    return {x:x+dx,y,home:y,lo:x+15,hi:x+w-15,vx:-0.45-type*.18,vy:0,type,hp:[1,2,12][type],flash:0,age:40*n};
  });
  g.coins=[];
  if(stage===2) return;
  for(const [i,[x,y,w,float]] of platforms.entries()){
    if(i && !(float && x<platforms[i-1][0]+platforms[i-1][2])){
      const prev=platforms.slice(0,i).filter(a=>a[0]+a[2]<=x).sort((a,b)=>(b[0]+b[2])-(a[0]+a[2]))[0];
      if(prev){
        const edge=prev[0]+prev[2];
        for(let k=1;k<=3;k++) g.coins.push({x:(edge+x)/2+(k-2)*19,y:Math.min(prev[1],y)-(k===2?63:53)});
      }
    }
    if(float || w>140) for(let j=-1;j<=1;j++) g.coins.push({x:x+w/2+j*19,y:y-23,heart:!!float&&j===0});
  }
}
export function create(){
  const g={stage:0,hp:5,score:0,coinsTaken:0,cleared:0,over:'',last:0};
  enter(g,0);
  return g;
}
const approach=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
const noop=()=>{};
export function tick(g,keys,emit=noop) {
  if(g.over) return;
  if(g.wait){
    if(!--g.wait) {
      enter(g,g.stage+1);
      g.hp=Math.min(5,g.hp+2);
      emit('stage');
    }
    return;
  }
  g.time++;
  const p=g.p, platforms=levels[g.stage], press=keys & ~g.last;
  g.last=keys;
  const dir=!!(keys&RIGHT)-!!(keys&LEFT);
  if(p.inv) p.inv--;
  if(p.attack) p.attack--;
  if(p.inv<47) {
    p.vx=approach(p.vx,dir*2.15,dir ? .42 : .5);
    if(dir && p.attack<12) p.face=dir;
  }
  if((keys&HIT) && !p.attack){
    p.attack=21;
    emit('slash',p.x,p.y-13);
  }
  if(p.floor>=0) p.grace=6;
  else if(p.grace) p.grace--;
  if(press&JUMP) p.buffer=7;
  if(p.buffer && p.grace){
    p.vy=-5.85;
    p.buffer=p.grace=0;
    emit('jump',p.x,p.y);
  }
  if(p.buffer) p.buffer--;
  if(!(keys&JUMP)&&p.vy < -3.4) p.vy=-3.4;
  p.x=Math.max(8,Math.min(width(g)-8,p.x+p.vx));
  p.step+=Math.abs(p.vx);
  p.vy=Math.min(7,p.vy+.218);
  p.floor=-1;
  for(let i=0;i<platforms.length;i++){
    const [x,y,w]=platforms[i];
    if(p.x>x-5 && p.x<x+w+5 && p.y<=y && p.y+p.vy>=y){
      if(p.vy>3) emit('land',p.x,y);
      p.y=y; p.vy=0; p.floor=i;
      if(p.x>x+5 && p.x<x+w-5) p.save=i;
      break;
    }
  }
  p.y+=p.vy;
  function hurt(direction){
    p.inv=56;
    p.vx=2.4*direction; p.vy=-3; p.grace=0;
    g.hp--;
    emit('hurt',p.x,p.y-12);
    if(!g.hp) g.over='lost';
  }
  if(p.y>275){
    const [x,y]=platforms[p.save];
    p.x=x+25; p.y=y;
    hurt(0);
    emit('fall',x,y);
    p.vy=0;
    return;
  }
  for(const c of g.coins){
    if(!c.got && Math.abs(p.x-c.x)<12 && Math.abs(p.y-13-c.y)<18){
      c.got=true;
      if(c.heart) g.hp=Math.min(5,g.hp+1);
      else g.coinsTaken++;
      g.score+=10;
      emit(c.heart?'heal':'coin',c.x,c.y);
    }
  }
  for(const e of g.enemies){
    if(e.hp<=0) continue;
    const boss=e.type===2, r=boss?28:11, h=boss?47:17;
    e.age++;
    if(e.flash) e.flash--;
    if(boss){
      const period=e.hp<=6?85:106;
      if(e.y===e.home && e.age>=period){
        e.age=0; e.vy=-6.4;
        e.vx=Math.max(-4.4,Math.min(4.4,(p.x-e.x)/54));
        emit('thump',e.x,e.y);
      }
    } else if(e.type && e.age%105===0) e.vy=-4;
    if(!boss || e.y<e.home || e.vy<0) e.x+=e.vx;
    if(e.x<e.lo || e.x>e.hi){
      e.vx=-e.vx;
      e.x=Math.max(e.lo,Math.min(e.hi,e.x));
    }
    e.vy+=.23; e.y+=e.vy;
    if(e.y>=e.home){
      if(boss && e.vy>2) emit('thump',e.x,e.home);
      e.y=e.home; e.vy=0;
    }
    const dx=e.x-p.x, dy=p.y-(e.y-h);
    const stomp=Math.abs(dx)<r+6 && dy>=0 && dy<12 && p.vy>0;
    const hit=p.attack>=12 && dx*p.face>=-r && dx*p.face<=r+30 && dy>=-3 && dy<h+29;
    if(stomp || (hit && !e.flash)){
      if(stomp) {p.vy=-4.75; p.grace=0; emit('jump',p.x,p.y);}
      if(e.flash) continue;
      e.hp--; e.flash=boss?18:13;
      g.score+=e.hp?25:boss?1000:100;
      emit(e.hp?'hit':'pop',e.x,e.y-h/2);
    } else if(!p.inv && !e.flash && Math.abs(dx)<r+5 && dy>2 && dy<h+22){
      hurt(dx>0?-1:1);
      if(g.over) return;
    }
  }
  if(g.stage<2 ? p.x>=gate(g)-10 : !g.enemies[0].hp){
    g.cleared++;
    g.score+=500;
    if(g.stage===2) g.over='won';
    else g.wait=100;
    emit('clear',p.x,p.y);
  }
}
