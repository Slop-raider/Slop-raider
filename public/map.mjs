// Turn-based overworld strategy map, buildings, synergies, units, and realm bonuses.
export const MAP_W=8, MAP_H=6, MAP_SIZE=MAP_W*MAP_H;

// Overworld input commands (disjoint from platform/battle/shop codes 0..4096).
export const OW_UP=8192, OW_DOWN=8193, OW_LEFT=8194, OW_RIGHT=8195;
export const OW_BUILD=[8200,8201,8202,8203];
export const OW_DESCEND=8210, OW_END_TURN=8211, OW_REPAIR=8212, OW_DEMOLISH=8213, OW_RETREAT=8214;
export const OW_SELECT_BASE=10000;

export const OW_ACTIONS=[
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,
  ...OW_BUILD,
  OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_DEMOLISH,OW_RETREAT
];
export const validOverworldInput=k=>OW_ACTIONS.includes(k)||
  (k>=OW_SELECT_BASE&&k<OW_SELECT_BASE+MAP_SIZE);

// Terrain tile kinds: '.' plains, 'F' forest, 'M' mountain, 'R' river, 'B' bridge, 'S' sanctuary, '0'/'1'/'2' lairs.
export const MAP_ROWS=[
  'F.RMM.FM',
  '..R0...M',
  'S.B....2',
  '..R.F..M',
  'M.B..1..',
  'MFR...FM'
];
export const terrainAt=(x,y)=>MAP_ROWS[y]?.[x]??'M';
export const tileIndex=(x,y)=>y*MAP_W+x;
export const inBounds=(x,y)=>x>=0&&x<MAP_W&&y>=0&&y<MAP_H;
export const SANCTUARY={x:0,y:2};

export const LAIR_DEFS=[
  {id:0,x:3,y:1,stage:0,name:'Sunlit Ruins',short:'Ruins',blessing:'Sunlit Blessing',
    desc:'Villages +50% Gold, +10% HP',bounty:25,income:8,spawnEvery:4,unitName:'Slime Pack',unitType:0,unitHp:3,unitBounty:18},
  {id:1,x:5,y:4,stage:1,name:'Ember Falls',short:'Ember',blessing:'Ember Blessing',
    desc:'+20% ATK & Magic, Towers +1',bounty:35,income:10,spawnEvery:5,unitName:'Cinder Pack',unitType:4,unitHp:4,unitBounty:28},
  {id:2,x:7,y:2,stage:2,name:'Slop Citadel',short:'Citadel',blessing:'Peace Restored',
    desc:'Defeat the Slop King',bounty:100,income:0,spawnEvery:99,unitName:'Royal Guard',unitType:2,unitHp:5,unitBounty:40}
];

export const BUILDINGS=[
  {id:0,key:'village',name:'Village',cost:15,maxHp:60,
    base:'+15 HP  +4G/T',synName:'Fertile',synRule:'Near River/Keep',synBonus:'+10 HP  +3G/T'},
  {id:1,key:'forge',name:'Forge',cost:20,maxHp:70,
    base:'+4 ATK  +Gold',synName:'Masterwork',synRule:'Near Peak/Village',synBonus:'+3 ATK  +10% Spd'},
  {id:2,key:'shrine',name:'Shrine',cost:20,maxHp:60,
    base:'+8 MP  +12% Spl',synName:'Sacred',synRule:'Near Wood/Keep',synBonus:'+6 MP  +2 MP/Turn'},
  {id:3,key:'tower',name:'Tower',cost:25,maxHp:90,
    base:'+3 DEF  Rng 2',synName:'Bastion',synRule:'Near Tower/Forge',synBonus:'+2 DEF  Rng 3'}
];

export const REPAIR_COST=8;

export function neighbors(x,y){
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

export function buildingSynergy(ow,x,y,type){
  const adj=neighbors(x,y);
  const hasTerrain=ch=>adj.some(([nx,ny])=>terrainAt(nx,ny)===ch);
  const hasBuild=id=>adj.some(([nx,ny])=>{
    const b=buildingAt(ow,nx,ny);
    return b&&b.type===id;
  });
  const def=BUILDINGS[type];
  let active=false;
  if(type===0) active=hasTerrain('R')||hasTerrain('B')||hasTerrain('S');
  else if(type===1) active=hasTerrain('M')||hasBuild(0);
  else if(type===2) active=hasTerrain('F')||hasTerrain('S');
  else if(type===3) active=hasBuild(3)||hasBuild(1);
  return {active,name:def.synName,rule:def.synRule,bonus:def.synBonus};
}

export function createOverworld(){
  return {
    turn:1,
    cx:1,
    cy:1,
    sanctuaryHp:100,
    sanctuaryMaxHp:100,
    prosperity:0,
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
    fxTimer:0,
    banner:null
  };
}

export function realmBonuses(g){
  const ow=g.ow;
  if(!ow){
    return {hp:0,mp:0,atk:0,def:0,spellPct:0,mpRegen:0,speedPct:0,coinBonus:0,
      goldPerTurn:6,pop:10,towerDmg:1,sunlit:false,ember:false,citadelOpen:false,
      buildings:0,synergies:0};
  }
  const sunlit=ow.lairs[0].sealed;
  const ember=ow.lairs[1].sealed;
  const citadelOpen=sunlit&&ember;
  let hp=0,mp=0,atk=0,def=0,spellPct=0,mpRegen=0,speedPct=0,forges=0,masterForge=0;
  let villageGold=0,pop=10+ow.prosperity+(sunlit?15:0)+(ember?20:0),synergies=0;

  for(const b of ow.buildings){
    const syn=buildingSynergy(ow,b.x,b.y,b.type).active;
    if(syn)synergies++;
    if(b.type===0){
      hp+=syn?25:15;
      villageGold+=syn?7:4;
      pop+=syn?15:10;
    }else if(b.type===1){
      atk+=syn?7:4;
      forges++;
      if(syn)masterForge++;
    }else if(b.type===2){
      mp+=syn?14:8;
      spellPct+=syn?20:12;
      if(syn)mpRegen+=2;
    }else if(b.type===3){
      def+=syn?5:3;
    }
  }
  if(sunlit){
    hp=Math.round(hp*1.1)+10;
    villageGold=Math.round(villageGold*1.5);
    speedPct+=5;
  }
  if(masterForge>0) speedPct+=10;
  if(ember){
    spellPct+=20;
  }
  mpRegen=Math.min(6,mpRegen);
  const baseIncome=6+g.level*2;
  const blessingIncome=(sunlit?LAIR_DEFS[0].income:0)+(ember?LAIR_DEFS[1].income:0);
  const goldPerTurn=baseIncome+villageGold+blessingIncome;
  const towerDmg=1+(ember?1:0)+(g.level>=5?1:0);
  const coinBonus=Math.min(2,forges);
  return {
    hp,mp,atk,def,spellPct,mpRegen,speedPct,coinBonus,
    goldPerTurn,pop,towerDmg,sunlit,ember,citadelOpen,
    buildings:ow.buildings.length,synergies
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
    const locked=l.id===2&&!(g.ow.lairs[0].sealed&&g.ow.lairs[1].sealed);
    return {kind:'lair',lair:l,locked};
  }
  return null;
}

export function canRepair(g,x,y){
  if(g.gold<REPAIR_COST)return false;
  if(x===SANCTUARY.x&&y===SANCTUARY.y)return g.ow.sanctuaryHp<g.ow.sanctuaryMaxHp;
  const b=buildingAt(g.ow,x,y);
  return !!(b&&b.hp<b.maxHp);
}

export function canDemolish(g,x,y){
  return !!buildingAt(g.ow,x,y);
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

export function endOverworldTurn(g,emit,lose){
  const ow=g.ow;
  const bonus=realmBonuses(g);
  ow.turn++;
  ow.fx=[];
  ow.fxTimer=34;
  ow.banner=null;

  // 1. Collect Gold income
  g.gold+=bonus.goldPerTurn;
  ow.fx.push({kind:'gold',x:SANCTUARY.x,y:SANCTUARY.y,amount:bonus.goldPerTurn});
  emit('ow_turn',bonus.goldPerTurn);

  // 2. Watchtower artillery phase
  for(const b of ow.buildings){
    if(b.type!==3)continue;
    const syn=buildingSynergy(ow,b.x,b.y,3).active;
    const range=syn?3:2;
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

export function applyRaidVictoryToOverworld(g,raid,emit){
  const ow=g.ow;
  const coinsEarned=Math.max(0,g.coinsTaken-(raid?.coinsStart??0));
  const coinProsp=Math.floor(coinsEarned/10)*5;
  const coinHeal=Math.floor(coinsEarned/10)*15;
  if(coinProsp>0){
    ow.prosperity+=coinProsp;
    ow.sanctuaryHp=Math.min(ow.sanctuaryMaxHp,ow.sanctuaryHp+coinHeal);
    for(const b of ow.buildings)b.hp=Math.min(b.maxHp,b.hp+coinHeal);
  }
  if(raid?.kind==='lair'){
    const l=ow.lairs[raid.lairIndex];
    const def=LAIR_DEFS[raid.lairIndex];
    if(l&&!l.sealed){
      l.sealed=true;
      g.gold+=def.bounty;
      // Purifying a lair restores buildings and delays remaining lair spawns.
      ow.sanctuaryHp=ow.sanctuaryMaxHp;
      for(const b of ow.buildings)b.hp=b.maxHp;
      for(const other of ow.lairs)if(!other.sealed&&other.id<2)other.spawnIn+=2;
      const unlocked=ow.lairs[0].sealed&&ow.lairs[1].sealed&&raid.lairIndex<2;
      ow.banner={
        title:def.name+' Sealed!',
        sub:'+'+def.bounty+'G  '+def.blessing,
        detail:unlocked?'CITADEL BARRIER SHATTERED!':def.desc,
        timer:240
      };
      // Move cursor to Citadel if just unlocked, else stay on sealed lair.
      if(unlocked){ow.cx=LAIR_DEFS[2].x;ow.cy=LAIR_DEFS[2].y;}
    }
  }else if(raid?.kind==='unit'){
    const idx=ow.units.findIndex(u=>u.id===raid.unitId);
    const u=idx>=0?ow.units[idx]:null;
    if(u){
      ow.units.splice(idx,1);
      g.gold+=u.bounty;
      g.score+=150;
      ow.prosperity+=5;
      for(const l of ow.lairs)if(!l.sealed&&l.id<2)l.spawnIn+=2;
      // Repair nearby buildings on skirmish victory.
      for(const b of ow.buildings){
        if(Math.abs(b.x-u.x)+Math.abs(b.y-u.y)<=2)b.hp=Math.min(b.maxHp,b.hp+30);
      }
      ow.banner={
        title:u.name+' Routed!',
        sub:'+'+u.bounty+'G  +5 POP  LAIRS +2T',
        detail:coinProsp?'+'+coinProsp+' BONUS PROSPERITY FROM COINS':'NEARBY BUILDINGS REPAIRED',
        timer:210
      };
    }
  }
  emit('ow_return');
}
