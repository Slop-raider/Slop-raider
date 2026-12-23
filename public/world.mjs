// Fixed 60 Hz simulation. The server replays the same inputs for ballot rewards.
import {PICK,rollRelics} from './relics.mjs';
import {
  MAP_W,MAP_H,MAP_SIZE,SANCTUARY,LAIR_DEFS,BUILDINGS,REPAIR_COST,
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,
  OW_REPAIR,OW_DEMOLISH,OW_RETREAT,OW_SELECT_BASE,
  validOverworldInput,createOverworld,realmBonuses,buildingAt,
  canBuild,canDescend,canRepair,canDemolish,endOverworldTurn,applyRaidVictoryToOverworld
} from './map.mjs';

export {
  MAP_W,MAP_H,MAP_SIZE,SANCTUARY,LAIR_DEFS,BUILDINGS,REPAIR_COST,
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,
  OW_REPAIR,OW_DEMOLISH,OW_RETREAT,OW_SELECT_BASE,
  realmBonuses,canBuild,canDescend,canRepair,canDemolish
};

export const LEFT=1, RIGHT=2, JUMP=4;
export const ATTACK=8, DEFEND=16, HEAL=32, FIREBALL=64, NOVA=128, CONTINUE=256;
export const BUY=[512,1024,2048], REVIVE=4096;
export const spells=[
  {name:'Heal',cost:10,key:HEAL},
  {name:'Fireball',cost:8,key:FIREBALL},
  {name:'Super Nova',cost:22,key:NOVA}
];
// Take the gold, hit the chest, or walk away for now.
export const CHEST=[8400,8401,8402];
const actions=[ATTACK,DEFEND,...spells.map(s=>s.key)];
export const validInput=k=>Number.isInteger(k)&&k>=0&&
  (k<8||actions.includes(k)||k===CONTINUE||BUY.includes(k)||PICK.includes(k)||CHEST.includes(k)||k===REVIVE||validOverworldInput(k));

export const stats=['Health','Power','Armour'];
export const cost=(g,i)=>12+g.stats[i]*8;
export const maxHP=g=>100+12*(g.level-1)+20*g.stats[0]+realmBonuses(g).hp+40*(g.relics.heart||0);
export const maxMP=g=>36+4*(g.level-1)+realmBonuses(g).mp;
export function damage(g){
  const b=realmBonuses(g);
  const base=15+4*(g.level-1)+5*g.stats[1]+b.atk;
  return b.ember?Math.round(base*1.2):base;
}
export const defence=g=>g.stats[2]*3+realmBonuses(g).def;
export const nextLevel=g=>10+10*g.level;
export const guardMP=14;
// Preview and resolve the same bundle of hits. On-hit bonuses apply to
// echoes and counters too, but never recursively trigger more hits.
export function strike(g,key){
  const {fang=0,tap=0,bat=0,echo=0,star=0,sauce=0,mirror=0,boots=0,duck=0,pig=0}=g.relics;
  const b=g.battle;
  const sword=key===ATTACK,guard=key===DEFEND;
  const hits=guard?mirror:sword?1+fang:1+echo;
  // Rest exposes the foe to the blade, before flat on-hit bonuses.
  // Realm, Star and Echo each add a share of the original spell.
  const base=guard?(mirror?intent(g).power*mirror:0):
    sword?damage(g)*hits*(b?intent(g).swordMult:1):
    damage(g)*(key===NOVA?4:2.1)*(1+realmBonuses(g).spellPct/100+.8*star+.5*echo);
  const manaBonus=sword?tap*Math.floor(g.mp/4):0;
  const bonus=hits*(manaBonus+12*duck+pig*Math.min(25,8+Math.floor(g.gold/10)));
  const boost=(1+.5*sauce)*(b?.turn===1?1+.35*boots:1)*(guard?1:1+(b?.charge||0));
  return {
    hits,total:Math.round((base+bonus)*boost),
    heal:sword&&bat?Math.min(maxHP(g)-g.hp,hits*8*bat):0,
    mana:sword&&tap?Math.min(maxMP(g)-g.mp,hits*5*tap):0
  };
}
export function potency(g,key){
  if(key===DEFEND)return Math.min(maxMP(g)-g.mp,guardMP);
  if(key===HEAL)return Math.min(maxHP(g)-g.hp,Math.ceil(maxHP(g)*Math.min(.75,.45*(1+realmBonuses(g).spellPct/100))));
  return strike(g,key).total;
}
export const names=['Sunlit ruins','Ember falls','The Slop King','Skirmish'];
export const levels=[
  // Left edge, surface, width, optional floating ledge
  [[0,216,290],[334,193,166],[544,214,220],[620,156,78,1],[812,180,144],[1000,213,225],[1100,159,74,1],[1268,180,130],[1442,208,270]],
  [[0,216,188],[236,177,104],[394,211,182],[620,170,114],[778,133,98,1],[920,179,174],[1140,214,145],[1328,170,102],[1474,208,196],[1536,150,84,1],[1718,173,104],[1865,138,88,1],[1992,201,240]],
  [[0,220,500],[86,160,80,1],[334,160,80,1]],
  [[0,216,185],[225,188,165],[260,136,76,1],[430,212,175]]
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
   [8,124,3,'Tempest',315,27,28],[12,64,4,'Inferno',356,30,30]],
  [[0,380,2,'Slop King',3400,56,100]]
];
// One suspicious chest waits before each exit. It pays double if beaten.
// Name, HP, power and the gold inside.
export const chestType=5;
const chests=[
  [['Sleepy Chest',150,20,25],['Grumpy Chest',220,36,35],['Greedy Chest',300,52,50]],
  [['Sleepy Chest',340,44,40],['Grumpy Chest',470,66,55],['Greedy Chest',620,94,80]]
];
// The lair owns its chest, so a retreat can't refill or replace it.
export const chestOf=g=>g.raid?.kind==='lair'?g.ow.lairs[g.raid.lairIndex].chest??null:null;
function placeChest(g,lairIndex){
  const lair=g.ow.lairs[lairIndex];
  if(!chests[lairIndex]||lair.chest)return;
  const floor=levels[g.stage].length-1;
  lair.chest={state:'shut',near:false,type:chestType,x:gate(g)-52,y:end(g)[1],floor};
}
function buildCoins(stage){
  const coins=[];
  if(stage===2) return coins;
  const platforms=levels[stage];
  for(const [i,[x,y,w,float]] of platforms.entries()){
    if(i && !(float && x<platforms[i-1][0]+platforms[i-1][2])){
      const prev=platforms.slice(0,i).filter(a=>a[0]+a[2]<=x).sort((a,b)=>(b[0]+b[2])-(a[0]+a[2]))[0];
      if(prev){
        const edge=prev[0]+prev[2];
        for(let k=1;k<=3;k++) coins.push({x:(edge+x)/2+(k-2)*19,y:Math.min(prev[1],y)-(k===2?63:53)});
      }
    }
    if(float || w>140) for(let j=-1;j<=1;j++) coins.push({x:x+w/2+j*19,y:y-23,heart:!!float&&j===0});
  }
  return coins;
}
function enter(g,stage,customEnemies=null) {
  g.view='raid';
  g.stage=stage;
  g.time=0;
  g.wait=0;
  g.last=0;
  g.battle=null;
  g.wager=false;
  const platforms=levels[stage];
  g.p={x:48,y:platforms[0][1],vx:0,vy:0,face:1,floor:0,save:0,grace:6,buffer:0,airJumps:0,step:0};
  g.enemies=customEnemies||spawns[stage].map(([floor,dx,type,name,hp,power,reward])=>{
    const [x,y]=platforms[floor];
    return {x:x+dx,y,floor,type,name,hp,max:hp,power,reward,weakened:false};
  });
  g.coins=buildCoins(stage);
}
function enterLair(g,lairIndex,emit){
  g.raid={kind:'lair',lairIndex,coinsStart:g.coinsTaken,theme:lairIndex};
  g.hp=maxHP(g);
  g.mp=maxMP(g);
  enter(g,lairIndex);
  placeChest(g,lairIndex);
  emit('descend');
}
function enterSkirmish(g,unit,emit){
  const platforms=levels[3];
  const hpScale=.5+.5*(unit.owHp/unit.maxOwHp);
  const weakened=unit.owHp<unit.maxOwHp;
  const ember=unit.lair===1;
  const defs=ember?
    [[1,95,4,'Cinder Imp',150+g.level*12,18+Math.min(9,g.level),18],
     [3,95,3,'Storm Jelly',180+g.level*14,20+Math.min(10,g.level),22]]:
    [[1,95,0,'Bud Slime',42+g.level*8,9+Math.min(7,g.level),10],
     [3,95,1,'Violet Ooze',66+g.level*10,11+Math.min(8,g.level),13]];
  const enemies=defs.map(([floor,dx,type,name,max,power,reward])=>{
    const [x,y]=platforms[floor];
    return {x:x+dx,y,floor,type,name,hp:Math.max(1,Math.round(max*hpScale)),max,power,reward,weakened};
  });
  g.raid={kind:'unit',unitId:unit.id,lair:unit.lair,coinsStart:g.coinsTaken,theme:ember?1:0,weakened};
  g.hp=maxHP(g);
  g.mp=maxMP(g);
  enter(g,3,enemies);
  emit('descend');
}
export function create(seed=1){
  const ow=createOverworld();
  const g={view:'overworld',stage:0,hp:100,mp:36,level:1,exp:0,gold:35,score:0,coinsTaken:0,
    cleared:0,over:'',stats:[0,0,0],kills:0,deaths:0,ow,raid:null,
    time:0,wait:0,last:0,battle:null,p:{x:48,y:216,vx:0,vy:0,face:1,floor:0,save:0,grace:6,buffer:0,airJumps:0,step:0},
    seed,relics:{},offer:null,wager:false,enemies:[],coins:[]};
  return g;
}
const approach=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const noop=()=>{};

export const foe=g=>g.battle.chest?chestOf(g):g.enemies[g.battle.index];
export const actionFrames=32;
// Each enemy family cycles through a sequence of moves and power multipliers.
const patterns=[
  [['Tackle',1],['Crush',2],['Rest',0]],
  [['Hex',1],['Flare',2],['Rest',0]],
  [['Royal Claw',1],['Cataclysm',2.5],['Rest',0],['Dark Tide',1]],
  [['Dive',2],['Rest',0],['Gust',1]],
  [['Scorch',1],['Eruption',3],['Rest',0]],
  [['Nibble',1],['Big Bite',2],['Coin Cough',1],['Rest',0]]
];
export function intent(g){
  const e=foe(g),pattern=patterns[e.type];
  const [name,multiplier]=pattern[(g.battle.turn-1)%pattern.length];
  const rage=e.type===2&&e.hp<=e.max/2;
  const base=(e.power+(rage?16:0))*multiplier;
  const hit=Math.max(1,base-defence(g))+10*(g.relics.sauce||0);
  return {name,power:base?Math.round(hit*(1+.25*(g.relics.star||0))):0,
    heavy:multiplier>1,swordMult:name==='Rest'?3:1};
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
function draft(g,emit){
  rollRelics(g);
  emit('draft');
}
function takeRelic(g,keys,emit){
  const id=g.offer[PICK.indexOf(keys)];
  if(!id)return;
  const hp=maxHP(g);
  g.relics[id]=(g.relics[id]||0)+1;
  g.hp+=maxHP(g)-hp;
  g.offer=null;
  if(g.view==='overworld'&&g.ow.banner)g.ow.banner.relic=id;
  emit('relic',0,0,id);
}
function clear(g,emit){
  if(g.raid?.kind==='unit'){
    g.wait=45;
    applyRaidVictoryToOverworld(g,g.raid,emit);
    emit('clear',g.p.x,g.p.y);
    return;
  }
  g.cleared++;
  g.score+=500;
  applyRaidVictoryToOverworld(g,g.raid,emit);
  if(g.stage===2)g.over='won';
  else g.wait=60;
  emit('clear',g.p.x,g.p.y);
}
// Play the coming fight with only sword and shield, using the real hits and
// the raider's current HP, MP and relics. Magic can always beat this forecast.
export function chestForecast(g){
  const c=chestOf(g);
  const s={...g,battle:{chest:true,turn:1,charge:0}},b=s.battle;
  let left=c.max;
  const bite=intent(s).power;
  b.turn=2;
  const bigBite=intent(s).power;
  for(b.turn=1;b.turn<=60;b.turn++){
    const move=intent(s),key=move.heavy?DEFEND:ATTACK,hit=strike(s,key);
    left-=hit.total;
    if(left<=0)break;
    if(key===DEFEND)b.charge+=g.relics.drum||0;
    else b.charge=0;
    s.mp=Math.min(maxMP(g),s.mp+hit.mana+(key===DEFEND?guardMP:0));
    s.hp+=hit.heal-(key===DEFEND?Math.ceil(move.power/5):move.power);
    if(s.hp<=0)break;
  }
  const spare=left<=0?s.hp/g.hp:0;
  return {bite,bigBite,turns:b.turn,
    rating:spare>.65?'Easy':spare>.35?'Fair':spare>0?'Tough':'Deadly'};
}
function meetChest(g,emit){
  const c=chestOf(g),p=g.p;
  if(c?.state!=='shut')return false;
  const near=Math.abs(p.x-c.x)<18&&p.y>c.y-17&&p.y-knightHeight<c.y;
  if(!near||c.near){c.near=near;return false;}
  c.near=true;
  if(!c.name){
    // The raid clock varies between runs and, unlike the run seed, is always
    // known to the client while a slow connection is still starting.
    const list=chests[g.raid.lairIndex];
    const [name,max,power,gold]=list[(g.time+g.coinsTaken)%list.length];
    Object.assign(c,{name,max,hp:max,power,gold});
  }
  g.wager=true;
  p.vx=0;
  g.last=0;
  emit('wager');
  return true;
}
function chooseChest(g,key,emit){
  const c=chestOf(g),choice=CHEST.indexOf(key);
  if(choice===-1)return;
  g.wager=false;
  if(choice===0){
    c.state='open';
    g.gold+=c.gold;
    g.score+=c.gold*10;
    emit('chest_take',c.x,c.y-12,c.gold);
  }else if(choice===1){
    c.state='awake';
    g.battle={chest:true,phase:'choose',turn:1,timer:0,turnRegen:0,charge:0,hp:g.hp,mp:g.mp};
    emit('encounter');
  }else emit('chest_leave');
}
// Losing costs only the gold in the chest. The raider gets back up as before.
function chestEscape(g,b,emit){
  foe(g).state='fled';
  g.hp=b.hp;
  g.mp=Math.max(g.mp,b.mp);
  b.phase='escape';
  emit('escape');
}
function victory(g,b,emit){
  const e=foe(g);
  b.gold=b.chest?e.gold*2:e.reward;
  g.kills++;
  g.score+=b.gold*10;
  g.gold+=b.gold;
  if(b.chest)e.state='open';
  else g.exp+=e.reward;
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
  if(b.phase==='victory'||b.phase==='escape'){
    if(b.phase==='escape')b.timer++;
    if(key!==CONTINUE)return;
    // End even an airborne encounter safely on the defeated sentry's ledge.
    const p=g.p;
    Object.assign(p,{x:Math.max(p.x,e.x-28),y:e.y,floor:e.floor,save:e.floor,
      vx:0,vy:0,buffer:0,grace:6,airJumps:0});
    g.battle=null;
    g.last=0;
    if(g.raid?.kind==='unit'&&g.enemies.every(en=>!en.hp)){
      clear(g,emit);
      return;
    }
    emit('return');
    if(b.levelUp)draft(g,emit);
    return;
  }
  if(b.phase==='choose'){
    if(!actions.includes(key)||unavailable(g,key))return;
    b.phase='hero';
    b.command=key;
    b.intent=intent(g); // A change of boss phase never changes an announced move.
    b.strike=key===HEAL?null:strike(g,key);
    b.amount=key===DEFEND||key===HEAL?potency(g,key):b.strike.total;
    if(key===DEFEND)b.charge=(b.charge||0)+(g.relics.drum||0);
    else if(key!==HEAL)b.charge=0;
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
      if(b.strike){
        e.hp=Math.max(0,e.hp-b.strike.total);
        g.hp+=b.strike.heal;
        g.mp+=b.strike.mana;
      }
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
  }else if(!g.hp){
    if(b.chest)chestEscape(g,b,emit);
    else lose(g);
  }
  else{
    b.turn++;
    const regen=realmBonuses(g).mpRegen;
    b.turnRegen=regen?Math.min(maxMP(g)-g.mp,regen):0;
    g.mp+=b.turnRegen;
    b.phase='choose';
    emit('turn');
  }
}
// Both sprites are anchored at the feet. Keep the knight's body independent
// of the blade, cape and plume, and ignore decorative parts on slimes.
const knightHalfWidth=7, knightHeight=24;
const slimeHalfWidth=11, slimeHeight=17;
export const raidFoeScale=e=>e.type===2?3:1;
function encounter(g,emit){
  const p=g.p;
  const index=g.enemies.findIndex(e=>{
    const scale=raidFoeScale(e);
    return e.hp>0 && Math.abs(p.x-e.x)<knightHalfWidth+slimeHalfWidth*scale
      && p.y>e.y-slimeHeight*scale && p.y-knightHeight<e.y;
  });
  if(index<0)return false;
  g.battle={index,phase:'choose',turn:1,timer:0,turnRegen:0,charge:0};
  emit('encounter');
  return true;
}
function buyStat(g,stat,emit){
  if(g.stats[stat]<5&&g.gold>=cost(g,stat)){
    g.gold-=cost(g,stat);
    g.stats[stat]++;
    if(stat===0)g.hp+=20;
    emit('upgrade');
  }
}
function overworldTick(g,keys,emit){
  const ow=g.ow;
  if(ow.fxTimer>0)ow.fxTimer--;
  if(ow.banner&&--ow.banner.timer<=0)ow.banner=null;
  const stat=BUY.indexOf(keys);
  if(stat!==-1)return buyStat(g,stat,emit);
  if(!keys)return;
  if(keys===OW_UP&&ow.cy>0){ow.cy--;emit('ow_move');return;}
  if(keys===OW_DOWN&&ow.cy<MAP_H-1){ow.cy++;emit('ow_move');return;}
  if(keys===OW_LEFT&&ow.cx>0){ow.cx--;emit('ow_move');return;}
  if(keys===OW_RIGHT&&ow.cx<MAP_W-1){ow.cx++;emit('ow_move');return;}
  if(keys>=OW_SELECT_BASE&&keys<OW_SELECT_BASE+MAP_SIZE){
    const idx=keys-OW_SELECT_BASE;
    const nx=idx%MAP_W,ny=(idx-nx)/MAP_W;
    if(ow.cx!==nx||ow.cy!==ny){ow.cx=nx;ow.cy=ny;emit('ow_move');}
    return;
  }
  const bType=OW_BUILD.indexOf(keys);
  if(bType!==-1){
    if(canBuild(g,ow.cx,ow.cy,bType)){
      const prevHp=maxHP(g),prevMp=maxMP(g);
      const def=BUILDINGS[bType];
      g.gold-=def.cost;
      ow.buildings.push({x:ow.cx,y:ow.cy,type:bType,hp:def.maxHp,maxHp:def.maxHp});
      g.hp+=Math.max(0,maxHP(g)-prevHp);
      g.mp+=Math.max(0,maxMP(g)-prevMp);
      g.score+=25;
      ow.fx=[{kind:'build',x:ow.cx,y:ow.cy,type:bType}];
      ow.fxTimer=22;
      emit('ow_build',ow.cx,ow.cy,bType);
    }
    return;
  }
  if(keys===OW_REPAIR){
    if(canRepair(g,ow.cx,ow.cy)){
      g.gold-=REPAIR_COST;
      if(ow.cx===SANCTUARY.x&&ow.cy===SANCTUARY.y){
        ow.sanctuaryHp=Math.min(ow.sanctuaryMaxHp,ow.sanctuaryHp+50);
      }else{
        const b=buildingAt(ow,ow.cx,ow.cy);
        if(b)b.hp=Math.min(b.maxHp,b.hp+50);
      }
      ow.fx=[{kind:'repair',x:ow.cx,y:ow.cy}];
      ow.fxTimer=20;
      emit('ow_repair');
    }
    return;
  }
  if(keys===OW_DEMOLISH){
    if(canDemolish(g,ow.cx,ow.cy)){
      const idx=ow.buildings.findIndex(b=>b.x===ow.cx&&b.y===ow.cy);
      if(idx>=0){
        const b=ow.buildings[idx];
        g.gold+=Math.floor(BUILDINGS[b.type].cost/2);
        ow.buildings.splice(idx,1);
        g.hp=Math.min(g.hp,maxHP(g));
        g.mp=Math.min(g.mp,maxMP(g));
        emit('ow_demolish');
      }
    }
    return;
  }
  if(keys===OW_END_TURN){
    endOverworldTurn(g,emit,lose);
    g.hp=Math.min(g.hp,maxHP(g));
    g.mp=Math.min(g.mp,maxMP(g));
    return;
  }
  if(keys===OW_DESCEND){
    const target=canDescend(g,ow.cx,ow.cy);
    if(target&&!target.locked){
      if(target.kind==='lair')enterLair(g,target.lair.id,emit);
      else enterSkirmish(g,target.unit,emit);
    }
  }
}
export function tick(g,keys,emit=noop) {
  if(g.over){
    if(g.over==='lost'&&keys===REVIVE){
      g.over='';
      g.view='overworld';
      g.battle=null;
      g.raid=null;
      g.wait=0;
      g.ow.sanctuaryHp=g.ow.sanctuaryMaxHp;
      // Clear immediate threat on the keep so the player can always recover.
      g.ow.units=g.ow.units.filter(u=>Math.abs(u.x-SANCTUARY.x)+Math.abs(u.y-SANCTUARY.y)>1);
      g.hp=maxHP(g);
      g.mp=maxMP(g);
      emit('ow_return');
    }
    return;
  }
  if(g.offer)return takeRelic(g,keys,emit);
  if(g.view==='overworld')return overworldTick(g,keys,emit);
  if(g.battle)return battleTick(g,keys,emit);
  if(g.wait){
    if(!--g.wait) {
      g.view='overworld';
      g.raid=null;
      g.battle=null;
      g.hp=maxHP(g);
      g.mp=maxMP(g);
      emit('ow_return');
      draft(g,emit);
    }
    return;
  }
  if(keys===OW_RETREAT){
    g.view='overworld';
    g.raid=null;
    g.wager=false;
    g.last=0;
    g.hp=maxHP(g);
    g.mp=maxMP(g);
    emit('ow_return');
    return;
  }
  const stat=BUY.indexOf(keys);
  if(stat!==-1)return buyStat(g,stat,emit);
  if(g.wager)return chooseChest(g,keys,emit);
  if(keys>7)return;
  g.time++;
  const p=g.p, platforms=levels[g.stage], press=keys & ~g.last;
  g.last=keys;
  const bonus=realmBonuses(g);
  const topSpeed=2.15*(1+bonus.speedPct/100);
  const dir=!!(keys&RIGHT)-!!(keys&LEFT);
  p.vx=approach(p.vx,dir*topSpeed,dir ? .42 : .5);
  if(dir)p.face=dir;
  if(p.floor>=0){p.grace=6;p.airJumps=0;}
  else if(p.grace) p.grace--;
  if(press&JUMP) p.buffer=7;
  if(p.buffer && (p.grace||p.airJumps<(g.relics.boots||0))){
    if(!p.grace)p.airJumps++;
    p.vy=bonus.speedPct>=10?-6.02:-5.85;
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
      else {
        g.coinsTaken++;
        const extra=bonus.coinBonus&&g.coinsTaken%(4-bonus.coinBonus)===0?1:0;
        g.gold+=1+extra;
      }
      g.score+=10;
      emit(c.heart?'heal':'coin',c.x,c.y);
    }
  }
  if(encounter(g,emit)||meetChest(g,emit))return;
  if(g.stage<2&&p.x>=gate(g)-10&&g.enemies.every(e=>!e.hp))clear(g,emit);
}
