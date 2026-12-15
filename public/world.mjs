// Fixed 60 Hz simulation. The server replays the same inputs for ballot rewards.
export const LEFT=1, RIGHT=2, JUMP=4, HIT=8, HEAVY=16, LUNGE=32, CAST=64, ROLL=128;
export const SELECT=[256,512,1024,2048], BUY=[4096,8192,16384], REVIVE=32768;
export function validInput(keys){
  if(!Number.isInteger(keys)||keys<0)return false;
  if(keys>=BUY[0])return keys===REVIVE||BUY.includes(keys);
  const selection=keys&0xf00;
  return !selection||SELECT.includes(selection);
}
export const spells=[
  {name:'Heal',cost:35,info:'Restore 45 HP'},
  {name:'Fireball',cost:25,info:'Blast a foe ahead'},
  {name:'Fury',cost:40,info:'Double damage for 10s'},
  {name:'Vanish',cost:30,info:'Hide for 6s or until attack'}
];
export const stats=['Health','Damage','Defence'];
export const cost=(g,i)=>10+g.stats[i]*5;
export const maxHP=g=>100+20*g.stats[0];
export const damage=g=>10+g.stats[1]*2;
export const defence=g=>g.stats[2]*10;
export const threats=['Calm','Rising','Dire','Phantom'];
// Costs, startup, active window, recovery, reach and base damage.
export const moves={
  [HIT]:  {cost:15,wind:2,active:9,recover:9,reach:30,power:1},
  [HEAVY]:{cost:30,wind:12,active:13,recover:14,reach:44,power:2.5},
  [LUNGE]:{cost:22,wind:4,active:9,recover:12,reach:38,power:1.5}
};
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
// Extra patrols join once per tier. A retreat never resets their health.
const reinforcements=[
  [[5,45],[8,60,1],[2,172]],
  [[2,151],[10,32,1],[12,155]],
  [[2,43],[1,35,1],[0,460]]
];
function enemy(g,[i,dx,type=0],n,tier=0){
  const [x,y,w]=levels[g.stage][i],hp=[10,20,180][type];
  return {x:x+dx,y,home:y,lo:x+15,hi:x+w-15,vx:-0.45-type*.18,vy:0,type,hp,max:hp,
    flash:0,age:40*n,tier,phantom:false,shot:60+31*(n%5),swing:0};
}
function enter(g,stage) {
  g.stage=stage;
  g.time=0;
  g.wait=0;
  g.shots=[];
  g.threat=0;
  g.spawned=0;
  const platforms=levels[stage];
  g.p={x:48,y:platforms[0][1],vx:0,vy:0,face:1,floor:0,save:0,grace:6,buffer:0,attack:0,inv:0,step:0,
    stamina:100,mana:100,rest:0,cast:0,buff:0,hidden:0,castQueue:0,roll:0,move:0,swing:0,combo:0,link:0,queue:0,queued:0};
  g.enemies=spawns[stage].map((s,n)=>enemy(g,s,n));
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
  const g={stage:0,hp:100,score:0,coinsTaken:0,cleared:0,over:'',last:0,
    stats:[0,0,0],souls:0,earned:0,kills:0,deaths:0,relief:0,pressure:0,spell:1};
  enter(g,0);
  return g;
}
const approach=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const noop=()=>{};

function difficulty(g,emit){
  // Kills and gates raise pressure. Wounds suppress it, death removes it.
  const tier=clamp(Math.floor((g.pressure-g.relief)/2)-Math.floor((1-g.hp/maxHP(g))*3),0,3);
  if(tier===g.threat)return;
  g.threat=tier;
  while(g.spawned<tier){
    const spawn=reinforcements[g.stage][g.spawned++];
    g.enemies.push(enemy(g,spawn,g.enemies.length,g.spawned));
  }
  for(const e of g.enemies){
    if(e.phantom&&tier<3){
      e.x=clamp(e.x,e.lo,e.hi);
      e.y=e.home;e.vy=0;e.vx=-.5;e.age=0;
    }
    e.phantom=tier===3;
  }
  if(tier<3)g.shots=g.shots.filter(s=>!s.hostile);
  emit('threat',g.p.x,g.p.y);
}

function cast(g,emit){
  const p=g.p,i=g.spell,price=spells[i].cost;
  if(p.mana<price){emit('empty');return;}
  if(i===0&&g.hp===maxHP(g)){emit('full');return;}
  p.cast=24;
  p.mana-=price;
  if(i===0)g.hp=Math.min(maxHP(g),g.hp+45);
  if(i===1){
    p.hidden=0;
    const target=g.enemies.filter(e=>e.hp&&e.tier<=g.threat&&(e.x-p.x)*p.face>=0&&Math.abs(e.x-p.x)<300)
      .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    const y=p.y-13;
    const slope=target?clamp((target.y-(target.type===2?24:9)-y)/Math.max(20,Math.abs(target.x-p.x)),-1,1):0;
    g.shots.push({x:p.x,y,vx:p.face*4.5,vy:4.5*slope,life:80,power:damage(g)*3*(p.buff?2:1)});
  }
  if(i===2)p.buff=600;
  if(i===3)p.hidden=360;
  emit(['heal','fire','fury','vanish'][i],p.x,p.y-12);
}

function combat(g,keys,press,emit){
  const p=g.p;
  for(const k of ['inv','cast','buff','hidden','roll','castQueue','rest','attack','queued','link'])if(p[k])p[k]--;
  if(!p.link)p.combo=0;
  p.mana=Math.min(100,p.mana+.085);
  if(!p.rest&&!p.attack&&!p.roll)p.stamina=Math.min(100,p.stamina+1.15);
  for(let i=0;i<4;i++)if(keys&SELECT[i])g.spell=i;
  if(press&CAST)p.castQueue=20;
  const pressed=press&(LUNGE|HEAVY|HIT);
  if(pressed){
    p.queue=pressed&LUNGE?LUNGE:pressed&HEAVY?HEAVY:HIT;
    p.queued=16;
  }
  if(p.roll||p.cast>12||p.attack)return;
  if(p.castQueue&&!p.cast){p.castQueue=0;cast(g,emit);return;}
  const move=p.queued?p.queue:keys&LUNGE?LUNGE:keys&HEAVY?HEAVY:keys&HIT;
  const roll=press&ROLL;
  if(!move&&!roll)return;
  const price=roll?20:moves[move].cost;
  if(p.stamina<price){
    if(pressed||roll)emit('tired');
    return;
  }
  p.stamina-=price;
  p.rest=26;
  p.queued=0;
  if(roll){
    p.roll=16;p.inv=Math.max(18,p.inv);
    emit('roll',p.x,p.y);
    return;
  }
  const m=moves[move];
  p.combo=p.link&&move!==p.move&&p.combo<3?p.combo+1:1;
  p.move=move;
  p.attack=m.wind+m.active+m.recover;
  p.link=p.attack+32;
  p.hidden=0;
  p.swing++;
  emit(move===HEAVY?'heavy':move===LUNGE?'lunge':'slash',p.x,p.y-13);
}

function strike(g,e,power,emit){
  const boss=e.type===2;
  e.hp=Math.max(0,e.hp-Math.round(power));
  e.flash=10;
  g.score+=e.hp?25:boss?1000:100;
  emit(e.hp?'hit':'pop',e.x,e.y-(boss?24:9));
  if(e.hp)return;
  const reward=[5,10,50][e.type]*(e.phantom?2:1);
  g.souls+=reward;g.earned+=reward;g.kills++;
  g.pressure=Math.min(6+g.relief,g.pressure+1);
  emit('souls',e.x,e.y-22,reward);
}
function hurt(g,direction,emit){
  const p=g.p;
  p.inv=56;
  p.vx=2.4*direction; p.vy=-3; p.grace=0;
  g.hp=Math.max(0,g.hp-20+defence(g)/5);
  p.combo=p.link=0;
  emit('hurt',p.x,p.y-12);
  if(!g.hp){
    g.over='lost';g.deaths++;g.relief=Math.min(4,g.relief+2);g.pressure=Math.max(0,g.pressure-4);
  }
}
function hunt(g,e,emit){
  const p=g.p,boss=e.type===2;
  const dx=p.x-e.x,dy=p.y-e.y;
  // Phantoms float across gaps, closing in and casting in staggered volleys.
  if(p.hidden||e.flash)return;
  const speed=boss?1.25:1.05;
  e.x=approach(e.x,p.x,speed);
  e.y=approach(e.y,clamp(p.y-4,90,220),.8);
  if(Math.abs(dx)>255||Math.abs(dy)>150||--e.shot>0)return;
  e.shot=boss?90:152;
  const y=e.y-(boss?27:10),aim=p.y-12-y;
  const v=2.25/Math.max(1,Math.hypot(dx,aim));
  g.shots.push({x:e.x,y,vx:dx*v,vy:aim*v,life:135,hostile:true});
  emit('hex',e.x,y);
}
function patrol(g,e,emit){
  const boss=e.type===2;
  if(boss){
    const period=e.hp<=e.max/2?85:106;
    if(e.y===e.home&&e.age>=period&&!g.p.hidden){
      e.age=0;e.vy=-6.4;
      e.vx=clamp((g.p.x-e.x)/54,-4.4,4.4);
      emit('thump',e.x,e.y);
    }
  }else if(e.type&&e.age%105===0)e.vy=-4;
  if(!boss||e.y<e.home||e.vy<0)e.x+=e.vx;
  if(e.x<e.lo||e.x>e.hi){
    e.vx=-e.vx;
    e.x=clamp(e.x,e.lo,e.hi);
  }
  e.vy+=.23;e.y+=e.vy;
  if(e.y>=e.home){
    if(boss&&e.vy>2)emit('thump',e.x,e.home);
    e.y=e.home;e.vy=0;
  }
}
function projectiles(g,emit){
  const p=g.p;
  for(const s of g.shots){
    s.x+=s.vx;s.y+=s.vy;s.life--;
    if(s.hostile){
      if(!p.inv&&!p.hidden&&Math.abs(p.x-s.x)<11&&Math.abs(p.y-12-s.y)<15){
        s.life=0;
        hurt(g,Math.sign(s.vx),emit);
      }
    }else{
      for(const e of g.enemies){
        if(!e.hp||e.tier>g.threat)continue;
        const boss=e.type===2;
        if(Math.abs(e.x-s.x)<(boss?34:16)&&Math.abs(e.y-(boss?24:9)-s.y)<(boss?30:15)){
          strike(g,e,s.power,emit);
          s.life=0;break;
        }
      }
    }
  }
  g.shots=g.shots.filter(s=>s.life>0);
}

export function tick(g,keys,emit=noop) {
  if(g.over){
    if(g.over==='lost'&&keys===REVIVE){
      enter(g,g.stage);
      g.over='';g.last=0;g.hp=maxHP(g);
      g.p.inv=60;
      emit('stage');
    }
    return;
  }
  // Spending Souls is a separate menu action. It cannot advance combat.
  const stat=BUY.indexOf(keys);
  if(stat!==-1){
    if(g.stats[stat]<5&&g.souls>=cost(g,stat)){
      g.souls-=cost(g,stat);
      g.stats[stat]++;
      if(stat===0)g.hp+=20;
      emit('upgrade',g.p.x,g.p.y-12);
    }
    return;
  }
  if(g.wait){
    if(!--g.wait) {
      g.relief=Math.max(0,g.relief-2);
      enter(g,g.stage+1);
      g.hp=Math.min(maxHP(g),g.hp+40);
      emit('stage');
    }
    return;
  }
  g.time++;
  const p=g.p, platforms=levels[g.stage], press=keys & ~g.last;
  g.last=keys;
  const dir=!!(keys&RIGHT)-!!(keys&LEFT);
  if(p.inv<47&&!p.roll) {
    p.vx=approach(p.vx,dir*2.15,dir ? .42 : .5);
    if(dir && p.attack<=9) p.face=dir;
  }
  combat(g,keys,press,emit);
  const m=moves[p.move],active=m&&p.attack>m.recover&&p.attack<=m.recover+m.active;
  const dash=p.roll?3.4:active&&p.move===LUNGE?3:0;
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
  p.x=clamp(p.x+p.vx+dash*p.face,8,width(g)-8);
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
    hurt(g,0,emit);
    emit('fall',x,y);
    p.vy=0;
    return;
  }
  for(const c of g.coins){
    if(!c.got && Math.abs(p.x-c.x)<12 && Math.abs(p.y-13-c.y)<18){
      c.got=true;
      if(c.heart) g.hp=Math.min(maxHP(g),g.hp+20);
      else g.coinsTaken++;
      g.score+=10;
      emit(c.heart?'heal':'coin',c.x,c.y);
    }
  }
  projectiles(g,emit);
  if(g.over)return;
  for(const e of g.enemies){
    if(!e.hp||e.tier>g.threat)continue;
    const boss=e.type===2,r=boss?28:11,h=boss?47:17;
    e.age++;
    if(e.flash)e.flash--;
    if(e.phantom)hunt(g,e,emit);
    else patrol(g,e,emit);
    const dx=e.x-p.x,dy=p.y-(e.y-h);
    const stomp=!p.hidden&&!p.roll&&Math.abs(dx)<r+6&&dy>=0&&dy<12&&p.vy>0;
    const hit=active&&e.swing!==p.swing&&dx*p.face>=-r&&dx*p.face<=r+m.reach&&dy>=-3&&dy<h+29;
    if(hit){
      e.swing=p.swing;
      strike(g,e,damage(g)*m.power*(1+.25*(p.combo-1))*(p.buff?2:1),emit);
    }else if(stomp&&!e.flash){
      p.vy=-4.75;p.grace=0;emit('jump',p.x,p.y);
      strike(g,e,damage(g),emit);
    }else if(!p.inv&&!p.hidden&&!e.flash&&Math.abs(dx)<r+5&&dy>2&&dy<h+22){
      hurt(g,dx>0?-1:1,emit);
      if(g.over)return;
    }
  }
  difficulty(g,emit);
  if(g.stage<2 ? p.x>=gate(g)-10 : !g.enemies[0].hp){
    g.cleared++;
    g.pressure=Math.min(6+g.relief,g.pressure+1);
    g.score+=500;
    if(g.stage===2)g.over='won';
    else g.wait=100;
    emit('clear',p.x,p.y);
  }
}
