// Fixed 60 Hz simulation. The server replays the same inputs for ballot rewards.
export const LEFT=1, RIGHT=2, JUMP=4;
export const ATTACK=8, DEFEND=16, HEAL=32, FIREBALL=64, NOVA=128, CONTINUE=256;
export const BUY=[512,1024,2048], REVIVE=4096;
export const spells=[
  {name:'Heal',cost:10,key:HEAL},
  {name:'Fireball',cost:8,key:FIREBALL},
  {name:'Super Nova',cost:22,key:NOVA}
];
const actions=[ATTACK,DEFEND,...spells.map(s=>s.key)];
export const validInput=k=>Number.isInteger(k)&&k>=0&&
  (k<8||actions.includes(k)||k===CONTINUE||BUY.includes(k)||k===REVIVE);

export const stats=['Health','Power','Armour'];
export const cost=(g,i)=>12+g.stats[i]*8;
export const maxHP=g=>100+12*(g.level-1)+20*g.stats[0];
export const maxMP=g=>36+4*(g.level-1);
export const damage=g=>15+4*(g.level-1)+5*g.stats[1];
export const defence=g=>g.stats[2]*3;
export const nextLevel=g=>10+10*g.level;
export const guardMP=14;
export function potency(g,key){
  if(key===DEFEND)return Math.min(maxMP(g)-g.mp,guardMP);
  if(key===HEAL)return Math.min(maxHP(g)-g.hp,Math.ceil(maxHP(g)*.45));
  return Math.round(damage(g)*(key===NOVA?4:key===FIREBALL?2.1:1));
}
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
// Platform, offset, sprite, name, HP, power, EXP and gold.
const spawns=[
  [[0,221,0,'Bud Slime',38,9,10],[1,87,1,'Violet Ooze',66,11,12],
   [2,136,3,'Sky Jelly',108,13,14],[5,108,0,'Moss Golem',126,15,16],
   [7,75,1,'Hex Pudding',168,17,18]],
  [[1,72,4,'Cinder Imp',195,19,20],[2,104,3,'Storm Jelly',230,21,22],
   [5,99,1,'Hex Fiend',252,23,24],[6,89,4,'Lava Imp',282,25,26],
   [8,124,3,'Tempest',315,27,28],[12,112,4,'Inferno',356,30,30]],
  [[0,380,2,'Slop King',1850,44,100]]
];
function enter(g,stage) {
  g.stage=stage;
  g.time=0;
  g.wait=0;
  g.last=0;
  g.battle=null;
  const platforms=levels[stage];
  g.p={x:48,y:platforms[0][1],vx:0,vy:0,face:1,floor:0,save:0,grace:6,buffer:0,step:0};
  g.enemies=spawns[stage].map(([floor,dx,type,name,hp,power,reward])=>{
    const [x,y]=platforms[floor];
    return {x:x+dx,y,floor,type,name,hp,max:hp,power,reward};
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
  const g={stage:0,hp:100,mp:36,level:1,exp:0,gold:0,score:0,coinsTaken:0,
    cleared:0,over:'',stats:[0,0,0],kills:0,deaths:0};
  enter(g,0);
  return g;
}
const approach=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const noop=()=>{};

export const foe=g=>g.enemies[g.battle.index];
export const actionFrames=32;
// Each enemy family cycles through a sequence of moves and power multipliers.
const patterns=[
  [['Tackle',1],['Crush',2],['Rest',0]],
  [['Hex',1],['Flare',2],['Rest',0]],
  [['Royal Claw',1],['Cataclysm',3],['Rest',0],['Dark Tide',1]],
  [['Dive',2],['Rest',0],['Gust',1]],
  [['Scorch',1],['Eruption',3],['Rest',0]]
];
export function intent(g){
  const e=foe(g),pattern=patterns[e.type];
  const [name,multiplier]=pattern[(g.battle.turn-1)%pattern.length];
  const rage=e.type===2&&e.hp<=e.max/2;
  const base=(e.power+(rage?12:0))*multiplier;
  return {name,power:base?Math.max(1,base-defence(g)):0,heavy:multiplier>1};
}
export function unavailable(g,key){
  const s=spells.find(s=>s.key===key);
  if(s&&g.mp<s.cost)return 'Not enough MP';
  if(key===HEAL&&g.hp===maxHP(g))return 'HP already full';
  return '';
}
function lose(g){
  g.over='lost';
  g.deaths++;
}
function clear(g,emit){
  g.cleared++;
  g.score+=500;
  if(g.stage===2)g.over='won';
  else g.wait=100;
  emit('clear',g.p.x,g.p.y);
}
function victory(g,b,emit){
  const e=foe(g);
  g.kills++;
  g.score+=e.reward*10;
  g.gold+=e.reward;
  g.exp+=e.reward;
  b.recovery=Math.min(maxMP(g)-g.mp,6);
  g.mp+=b.recovery;
  while(g.exp>=nextLevel(g)){
    g.exp-=nextLevel(g);
    g.level++;
    g.hp=maxHP(g);
    g.mp=maxMP(g);
    b.levelUp=true;
  }
  b.phase='victory';
  emit('victory');
  if(e.type===2)clear(g,emit);
}
function battleTick(g,key,emit){
  const b=g.battle,e=foe(g);
  if(b.phase==='victory'){
    if(key!==CONTINUE)return;
    // End even an airborne encounter safely on the defeated sentry's ledge.
    const p=g.p;
    Object.assign(p,{x:Math.max(p.x,e.x-28),y:e.y,floor:e.floor,save:e.floor,
      vx:0,vy:0,buffer:0,grace:6});
    g.battle=null;
    g.last=0;
    emit('return');
    return;
  }
  if(b.phase==='choose'){
    if(!actions.includes(key)||unavailable(g,key))return;
    b.phase='hero';
    b.command=key;
    b.intent=intent(g); // A change of boss phase never changes an announced move.
    b.amount=potency(g,key);
    g.mp-=spells.find(s=>s.key===key)?.cost??0;
    b.timer=0;
    emit('command',0,0,key);
    return;
  }
  b.timer++;
  if(b.timer===16){
    if(b.phase==='hero'){
      if(b.command===DEFEND)g.mp+=b.amount;
      else if(b.command===HEAL)g.hp+=b.amount;
      else e.hp=Math.max(0,e.hp-b.amount);
      emit('impact',0,0,b.command);
    }else{
      g.hp=Math.max(0,g.hp-b.hit);
      if(b.hit)emit('counter');
    }
  }
  if(b.timer<actionFrames)return;
  b.timer=0;
  if(b.phase==='hero'){
    if(!e.hp)return victory(g,b,emit);
    b.phase='enemy';
    b.hit=b.command===DEFEND?Math.ceil(b.intent.power/5):b.intent.power;
  }else if(!g.hp)lose(g);
  else{
    b.turn++;
    b.phase='choose';
    emit('turn');
  }
}
function encounter(g,emit){
  // The proximity radius extends up the whole jump arc, including high ledges.
  // Crossing the sentry's X also catches a player arriving from a respawn.
  const index=g.enemies.findIndex(e=>{
    const radius=e.type===2?76:38;
    return e.hp&&(Math.abs(g.p.x-e.x)<=radius||g.p.x>e.x);
  });
  if(index<0)return false;
  g.battle={index,phase:'choose',turn:1,timer:0};
  emit('encounter');
  return true;
}
export function tick(g,keys,emit=noop) {
  if(g.over){
    if(g.over==='lost'&&keys===REVIVE){
      enter(g,g.stage);
      g.over='';g.hp=maxHP(g);g.mp=maxMP(g);
      emit('stage');
    }
    return;
  }
  if(g.battle)return battleTick(g,keys,emit);
  if(g.wait){
    if(!--g.wait) {
      enter(g,g.stage+1);
      g.hp=maxHP(g);
      g.mp=maxMP(g);
      emit('stage');
    }
    return;
  }
  const stat=BUY.indexOf(keys);
  if(stat!==-1){
    if(g.stats[stat]<5&&g.gold>=cost(g,stat)){
      g.gold-=cost(g,stat);
      g.stats[stat]++;
      if(stat===0)g.hp+=20;
      emit('upgrade');
    }
    return;
  }
  if(keys>7)return;
  g.time++;
  const p=g.p, platforms=levels[g.stage], press=keys & ~g.last;
  g.last=keys;
  const dir=!!(keys&RIGHT)-!!(keys&LEFT);
  p.vx=approach(p.vx,dir*2.15,dir ? .42 : .5);
  if(dir)p.face=dir;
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
  p.x=clamp(p.x+p.vx,8,width(g)-8);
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
  if(p.y>275){
    const [x,y]=platforms[p.save];
    p.x=x+25; p.y=y;
    g.hp=Math.max(0,g.hp-20);
    emit('hurt',x,y);
    if(!g.hp)lose(g);
    emit('fall',x,y);
    p.vy=0;
    return;
  }
  for(const c of g.coins){
    if(!c.got && Math.abs(p.x-c.x)<12 && Math.abs(p.y-13-c.y)<18){
      c.got=true;
      if(c.heart) g.hp=Math.min(maxHP(g),g.hp+20);
      else {g.coinsTaken++;g.gold++;}
      g.score+=10;
      emit(c.heart?'heal':'coin',c.x,c.y);
    }
  }
  if(encounter(g,emit))return;
  if(g.stage<2&&p.x>=gate(g)-10&&g.enemies.every(e=>!e.hp))clear(g,emit);
}
