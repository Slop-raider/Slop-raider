// Turn-based map: buildings and their upgrades, enemy units, and realm bonuses.
export const MAP_W=8, MAP_H=6, MAP_SIZE=MAP_W*MAP_H;

// Overworld input commands (disjoint from platform/battle codes 0..4096).
export const OW_UP=8192, OW_DOWN=8193, OW_LEFT=8194, OW_RIGHT=8195;
export const OW_BUILD=[8200,8201,8202,8203];
export const OW_DESCEND=8210, OW_END_TURN=8211, OW_REPAIR=8212, OW_RETREAT=8214, OW_UPGRADE=8215;
export const OW_SELECT_BASE=10000;

const OW_ACTIONS=[
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,
  ...OW_BUILD,
  OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_RETREAT,OW_UPGRADE
];
export const validOverworldInput=k=>OW_ACTIONS.includes(k)||
  (k>=OW_SELECT_BASE&&k<OW_SELECT_BASE+MAP_SIZE);

// Terrain tile kinds: '.' plains, 'F' forest, 'M' mountain, 'R' river, 'B' bridge, 'S' sanctuary, '0'/'1'/'2' lairs.
const MAP_ROWS=[
  'F.RMM.FM',
  '..R0...M',
  'S.B....2',
  '..R.F..M',
  'M.B..1..',
  'MFR...FM'
];
export const terrainAt=(x,y)=>MAP_ROWS[y]?.[x]??'M';
export const tileIndex=(x,y)=>y*MAP_W+x;
const inBounds=(x,y)=>x>=0&&x<MAP_W&&y>=0&&y<MAP_H;
export const SANCTUARY={x:0,y:2};

export const LAIR_DEFS=[
  {id:0,x:3,y:1,stage:0,name:'Sunlit Ruins',blessing:'VILLAGES GIVE MORE GOLD AND HP',
    bounty:25,income:8,spawnEvery:4,unitName:'Slime Pack',unitType:0,unitHp:3,unitBounty:18},
  {id:1,x:5,y:4,stage:1,name:'Ember Falls',blessing:'+20% ATTACK AND SPELLS',
    bounty:35,income:10,spawnEvery:5,unitName:'Cinder Pack',unitType:4,unitHp:4,unitBounty:28},
  {id:2,x:7,y:2,stage:2,name:'Slop Citadel',bounty:100}
];

// Each type raises one stat. It gives more beside the terrain or building in
// its rule. Every rank bought there adds the same amount again, for the run.
export const BUILDINGS=[
  {key:'village',name:'Village',cost:15,maxHp:60,stat:'MAX HP',base:15,near:25,rank:20,rule:'RIVER OR THE KEEP'},
  {key:'forge',name:'Forge',cost:20,maxHp:70,stat:'ATTACK',base:4,near:7,rank:5,rule:'MOUNTAIN OR VILLAGE'},
  {key:'shrine',name:'Shrine',cost:20,maxHp:60,stat:'MAX MP',base:8,near:14,rank:8,rule:'FOREST OR THE KEEP'},
  {key:'tower',name:'Tower',cost:25,maxHp:90,stat:'ARMOUR',base:3,near:5,rank:3,rule:'FORGE OR TOWER'}
];
export const MAX_RANK=5;
export const upgradeCost=(g,type)=>12+8*g.ranks[type];

export const REPAIR_COST=8;

function neighbors(x,y){
  const list=[];
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const nx=x+dx,ny=y+dy;
    if(inBounds(nx,ny))list.push([nx,ny]);
  }
  return list;
}

export function buildingAt(ow,x,y){
  return ow.buildings.find(b=>b.x===x&&b.y===y)||null;
}
export function unitAt(ow,x,y){
  return ow.units.find(u=>u.x===x&&u.y===y)||null;
}
export function lairAt(ow,x,y){
  return ow.lairs.find(l=>l.x===x&&l.y===y)||null;
}

export function hasSynergy(ow,x,y,type){
  const terrain=['RBS','M','FS',''][type],types=[[],[0],[],[1,3]][type];
  return neighbors(x,y).some(([nx,ny])=>terrain.includes(terrainAt(nx,ny))||
    types.includes(buildingAt(ow,nx,ny)?.type));
}
export const buildingValue=(ow,x,y,type)=>BUILDINGS[type][hasSynergy(ow,x,y,type)?'near':'base'];

export function createOverworld(){
  return {
    turn:1,
    cx:SANCTUARY.x,
    cy:SANCTUARY.y,
    sanctuaryHp:100,
    sanctuaryMaxHp:100,
    nextUnitId:2,
    buildings:[],
    lairs:LAIR_DEFS.map(d=>({
      id:d.id,x:d.x,y:d.y,stage:d.stage,
      sealed:false,spawnIn:d.id===0?3:d.id===1?4:99
    })),
    units:[
      {id:1,lair:0,x:3,y:2,type:0,name:'Slime Pack',owHp:3,maxOwHp:3,bounty:18}
    ],
    fx:[],
    fxTimer:0
  };
}

export function realmBonuses(g){
  const ow=g.ow,sunlit=ow.lairs[0].sealed,ember=ow.lairs[1].sealed;
  const sum=[0,0,0,0];
  let spellPct=0,mpRegen=0,speedPct=0,forges=0,villageGold=0;
  for(const b of ow.buildings){
    const near=hasSynergy(ow,b.x,b.y,b.type);
    sum[b.type]+=BUILDINGS[b.type][near?'near':'base'];
    if(b.type===0)villageGold+=near?7:4;
    else if(b.type===1){
      forges++;
      if(near)speedPct=10;
    }else if(b.type===2){
      spellPct+=near?20:12;
      if(near)mpRegen+=2;
    }
  }
  let [hp,atk,mp,def]=sum;
  if(sunlit){
    hp=Math.round(hp*1.1)+10;
    villageGold=Math.round(villageGold*1.5);
    speedPct+=5;
  }
  if(ember)spellPct+=20;
  return {
    hp,mp,atk,def,spellPct,speedPct,sunlit,ember,
    mpRegen:Math.min(6,mpRegen),
    coinBonus:Math.min(2,forges),
    goldPerTurn:6+g.level*2+villageGold+(sunlit?LAIR_DEFS[0].income:0)+(ember?LAIR_DEFS[1].income:0),
    towerDmg:1+(ember?1:0)+(g.level>=5?1:0)
  };
}

export function canBuild(g,x,y,type){
  if(!BUILDINGS[type]||!inBounds(x,y))return false;
  if(terrainAt(x,y)!=='.')return false;
  if(buildingAt(g.ow,x,y)||unitAt(g.ow,x,y))return false;
  return g.gold>=BUILDINGS[type].cost;
}

export function canDescend(g,x,y){
  const u=unitAt(g.ow,x,y);
  if(u)return {kind:'unit',unit:u,locked:false};
  const l=lairAt(g.ow,x,y);
  if(l&&!l.sealed){
    return {kind:'lair',lair:l,locked:l.id===2&&!(g.ow.lairs[0].sealed&&g.ow.lairs[1].sealed)};
  }
  return null;
}

export function canRepair(g,x,y){
  if(g.gold<REPAIR_COST)return false;
  if(x===SANCTUARY.x&&y===SANCTUARY.y)return g.ow.sanctuaryHp<g.ow.sanctuaryMaxHp;
  const b=buildingAt(g.ow,x,y);
  return !!(b&&b.hp<b.maxHp);
}

export function canUpgrade(g,x,y){
  const b=buildingAt(g.ow,x,y);
  return !!b&&g.ranks[b.type]<MAX_RANK&&g.gold>=upgradeCost(g,b.type);
}

function passableForEnemy(x,y){
  const ch=terrainAt(x,y);
  return ch!== 'M' && ch!== 'R';
}

function bfsNextStep(ow,sx,sy,targets){
  if(!targets.length)return null;
  const targetSet=new Set(targets.map(([x,y])=>tileIndex(x,y)));
  const start=tileIndex(sx,sy);
  if(targetSet.has(start))return [sx,sy];
  const visited=new Uint8Array(MAP_SIZE);
  const parent=new Int16Array(MAP_SIZE).fill(-1);
  const queue=[start];
  visited[start]=1;
  let found=-1;
  for(let qi=0;qi<queue.length;qi++){
    const cur=queue[qi];
    const cx=cur%MAP_W,cy=(cur-cx)/MAP_W;
    // Prefer moving west/towards sanctuary deterministically.
    for(const [dx,dy] of [[-1,0],[0,-1],[0,1],[1,0]]){
      const nx=cx+dx,ny=cy+dy;
      if(!inBounds(nx,ny)||!passableForEnemy(nx,ny))continue;
      const ni=tileIndex(nx,ny);
      if(visited[ni])continue;
      visited[ni]=1;
      parent[ni]=cur;
      if(targetSet.has(ni)){found=ni;break;}
      // Avoid walking through other enemy units if possible unless it's a target.
      if(!unitAt(ow,nx,ny))queue.push(ni);
    }
    if(found!==-1)break;
  }
  if(found===-1)return null;
  let step=found;
  while(parent[step]!==start&&parent[step]!==-1)step=parent[step];
  return [step%MAP_W,(step-(step%MAP_W))/MAP_W];
}

export function enemyNextTarget(ow,u){
  const targets=[[SANCTUARY.x,SANCTUARY.y],...ow.buildings.map(b=>[b.x,b.y])];
  return bfsNextStep(ow,u.x,u.y,targets);
}

// The one step to highlight: stop an attack, spend some gold, then raid.
// A repeated type in the plan is an upgrade. Sealing a lair opens more of it. So
// does a loss to the King, and then it is worth ending turns to pay for it.
const plan=[1,1,0,3,2,0,3,1,1,3,0,1,3,0,1,3,0,3,0,2,2,2,2,2],planned=[2,5,12];
export function nextStep(g){
  const {ow}=g;
  for(const u of ow.units){
    const step=enemyNextTarget(ow,u);
    if(step&&((step[0]===SANCTUARY.x&&step[1]===SANCTUARY.y)||buildingAt(ow,...step)))return {x:u.x,y:u.y};
  }
  const seen=[0,0,0,0];
  for(const type of plan.slice(0,planned[g.cleared]+3*g.kingLosses)){
    const b=ow.buildings.find(b=>b.type===type);
    if(b&&g.ranks[type]>=Math.min(MAX_RANK,seen[type]++))continue;
    if(g.gold<(b?upgradeCost(g,type):BUILDINGS[type].cost)){
      if(g.kingLosses)return {...SANCTUARY,wait:true};
      break;
    }
    if(b)return {x:b.x,y:b.y};
    const sites=[];
    for(let i=0;i<MAP_SIZE;i++){
      const x=i%MAP_W,y=(i-x)/MAP_W;
      if(!canBuild(g,x,y,type))continue;
      const far=Math.abs(x-SANCTUARY.x)+Math.abs(y-SANCTUARY.y);
      sites.push({x,y,build:type,rank:far+(hasSynergy(ow,x,y,type)?0:MAP_SIZE)});
    }
    if(sites.length)return sites.reduce((a,b)=>b.rank<a.rank?b:a);
  }
  const {x,y}=ow.lairs.find(l=>!l.sealed)??SANCTUARY;
  return {x,y};
}

export function endOverworldTurn(g,emit,lose){
  const ow=g.ow;
  const bonus=realmBonuses(g);
  ow.turn++;
  ow.fx=[];
  ow.fxTimer=34;

  // 1. Collect Gold income
  g.gold+=bonus.goldPerTurn;
  ow.fx.push({kind:'gold',x:SANCTUARY.x,y:SANCTUARY.y,amount:bonus.goldPerTurn});
  emit('ow_turn',bonus.goldPerTurn);

  // 2. Watchtower artillery phase
  for(const b of ow.buildings){
    if(b.type!==3)continue;
    const range=hasSynergy(ow,b.x,b.y,3)?3:2;
    let best=null,bestDist=99;
    for(const u of ow.units){
      if(u.owHp<=0)continue;
      const dist=Math.abs(u.x-b.x)+Math.abs(u.y-b.y);
      if(dist<=range&&(dist<bestDist||(dist===bestDist&&u.owHp<best.owHp))){
        best=u;bestDist=dist;
      }
    }
    if(best){
      best.owHp=Math.max(0,best.owHp-bonus.towerDmg);
      ow.fx.push({kind:'shot',x1:b.x,y1:b.y,x2:best.x,y2:best.y,dmg:bonus.towerDmg,killed:!best.owHp});
      emit('ow_shot');
      if(!best.owHp){
        g.gold+=8;
        g.score+=50;
        ow.fx.push({kind:'gold',x:best.x,y:best.y,amount:8});
      }
    }
  }
  ow.units=ow.units.filter(u=>u.owHp>0);

  // 3. Enemy march & raid buildings phase
  for(const u of ow.units){
    const step=enemyNextTarget(ow,u);
    if(!step)continue;
    const [nx,ny]=step;
    if(nx===SANCTUARY.x&&ny===SANCTUARY.y){
      const dmg=25;
      ow.sanctuaryHp=Math.max(0,ow.sanctuaryHp-dmg);
      ow.fx.push({kind:'hit',x:nx,y:ny,dmg});
      emit('ow_hit');
      if(!ow.sanctuaryHp){
        lose(g);
        return;
      }
      continue;
    }
    const targetB=buildingAt(ow,nx,ny);
    if(targetB){
      const dmg=targetB.type===3?18:28;
      targetB.hp=Math.max(0,targetB.hp-dmg);
      ow.fx.push({kind:'hit',x:nx,y:ny,dmg,razed:!targetB.hp});
      emit('ow_hit');
      if(!targetB.hp){
        ow.buildings=ow.buildings.filter(b=>b!==targetB);
      }
      continue;
    }
    if(!unitAt(ow,nx,ny)){
      u.x=nx;u.y=ny;
    }
  }

  // 4. Lair spawn phase (max 4 roaming units)
  for(const l of ow.lairs){
    if(l.sealed||l.id===2)continue;
    l.spawnIn--;
    if(l.spawnIn<=0){
      const def=LAIR_DEFS[l.id];
      l.spawnIn=def.spawnEvery;
      if(ow.units.length<4){
        const spot=neighbors(l.x,l.y).find(([nx,ny])=>
          passableForEnemy(nx,ny)&&!unitAt(ow,nx,ny)&&!buildingAt(ow,nx,ny)&&
          !(nx===SANCTUARY.x&&ny===SANCTUARY.y)&&!lairAt(ow,nx,ny)
        );
        if(spot){
          ow.units.push({
            id:ow.nextUnitId++,lair:l.id,x:spot[0],y:spot[1],
            type:def.unitType,name:def.unitName,
            owHp:def.unitHp,maxOwHp:def.unitHp,bounty:def.unitBounty
          });
          ow.fx.push({kind:'spawn',x:spot[0],y:spot[1]});
        }
      }
    }
  }
}

// Bring the raid's winnings home. Coins patch up the realm. Returns the bounty.
export function applyRaidVictoryToOverworld(g){
  const {ow,raid}=g;
  const heal=Math.floor((g.coinsTaken-raid.coinsStart)/10)*15;
  ow.sanctuaryHp=Math.min(ow.sanctuaryMaxHp,ow.sanctuaryHp+heal);
  for(const b of ow.buildings)b.hp=Math.min(b.maxHp,b.hp+heal);
  let bounty;
  if(raid.kind==='lair'){
    // Sealing a lair repairs everything and slows down the other one.
    ow.lairs[raid.lairIndex].sealed=true;
    ow.sanctuaryHp=ow.sanctuaryMaxHp;
    for(const b of ow.buildings)b.hp=b.maxHp;
    bounty=LAIR_DEFS[raid.lairIndex].bounty;
  }else{
    const [u]=ow.units.splice(ow.units.findIndex(u=>u.id===raid.unitId),1);
    for(const b of ow.buildings){
      if(Math.abs(b.x-u.x)+Math.abs(b.y-u.y)<=2)b.hp=Math.min(b.maxHp,b.hp+30);
    }
    g.score+=150;
    bounty=u.bounty;
  }
  for(const l of ow.lairs)if(!l.sealed&&l.id<2)l.spawnIn+=2;
  g.gold+=bounty;
  return bounty;
}
