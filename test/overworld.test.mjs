import {PICK} from '../public/relics.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,RIGHT,JUMP,ATTACK,NOVA,FIREBALL,REVIVE,
  maxHP,maxMP,damage,defence,potency,foe,actionTicks
} from '../public/world.mjs';
import {
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_RETREAT,OW_UPGRADE,OW_SELECT_BASE,
  MAP_W,LAIR_DEFS,REPAIR_COST,realmBonuses,upgradeCost,
  tileIndex,buildingAt,hasSynergy,nextStep
} from '../public/map.mjs';

const select=(g,x,y)=>tick(g,OW_SELECT_BASE+tileIndex(x,y));
const advance=(g,n,k=0)=>{for(let i=0;i<n;i++)tick(g,k);};

test('Overworld buildings apply layout synergies and feed bonuses into zoomed-in stats and platforming',()=>{
  const g=create();
  assert.equal(g.view,'overworld');
  assert.equal(g.gold,35);
  assert.equal(maxHP(g),100);
  assert.equal(damage(g),15);

  // (1,1) is Plains adjacent to River (2,1) -> Fertile Village (+25 HP, +7G/T)
  select(g,1,1);
  tick(g,OW_BUILD[0]);
  assert.equal(g.gold,20);
  assert.equal(hasSynergy(g.ow,1,1,0),true);
  assert.equal(maxHP(g),125);
  assert.equal(g.hp,125);

  // (0,3) is Plains adjacent to Mountain (0,4) -> Masterwork Forge (+7 ATK, +10% Speed)
  select(g,0,3);
  tick(g,OW_BUILD[1]);
  assert.equal(g.gold,0);
  assert.equal(hasSynergy(g.ow,0,3,1),true);
  assert.equal(damage(g),22);
  assert.equal(realmBonuses(g).speedPct,10);

  // Grant gold to test Sacred Shrine & Bastion Towers
  g.gold=100;
  // (0,1) is adjacent to Forest (0,0) and Sanctuary (0,2) -> Sacred Shrine (+14 MP, +20% Spell, +2 MP/Turn)
  select(g,0,1);
  tick(g,OW_BUILD[2]);
  assert.equal(hasSynergy(g.ow,0,1,2),true);
  assert.equal(maxMP(g),50);
  assert.equal(realmBonuses(g).spellPct,20);
  assert.equal(realmBonuses(g).mpRegen,2);
  assert.ok(potency(g,FIREBALL)>Math.round(damage(g)*2.1));

  // Twin Watchtowers at (1,2) and (1,3) -> both gain Bastion synergy (+5 DEF each = +10 DEF)
  select(g,1,2);
  tick(g,OW_BUILD[3]);
  assert.equal(defence(g),3);
  select(g,1,3);
  tick(g,OW_BUILD[3]);
  assert.equal(defence(g),10);
  assert.ok(g.ow.buildings.every(b=>hasSynergy(g.ow,b.x,b.y,b.type)));
  assert.equal(g.gold,100-20-25-25);

  // Masterwork Forge increases platforming speed compared to a plain hero
  const plain=create();
  select(plain,LAIR_DEFS[0].x,LAIR_DEFS[0].y);
  tick(plain,OW_DESCEND);
  select(g,LAIR_DEFS[0].x,LAIR_DEFS[0].y);
  tick(g,OW_DESCEND);
  advance(plain,40,RIGHT);
  advance(g,40,RIGHT);
  assert.ok(g.p.x>plain.p.x+4);

  // Sacred Shrine restores MP at start of next battle turn
  advance(g,80,RIGHT);
  assert.ok(g.battle);
  g.mp=20;
  foe(g).hp=1000;
  tick(g,ATTACK);
  advance(g,actionTicks*2);
  assert.equal(g.battle.turn,2);
  assert.equal(g.mp,22);
});

test('Watchtowers fire on End Turn, weaken enemy units in zoomed-in battles, and skirmish victories reward the overworld',()=>{
  const g=create();
  g.gold=60;
  // Place Bastion Towers at (1,2) and (1,3) -> range 3 covers enemy unit at (3,2)!
  select(g,1,2);tick(g,OW_BUILD[3]);
  select(g,1,3);tick(g,OW_BUILD[3]);
  assert.equal(g.ow.units[0].x,3);
  assert.equal(g.ow.units[0].y,2);
  assert.equal(g.ow.units[0].owHp,3);

  const goldBefore=g.gold;
  tick(g,OW_END_TURN);
  assert.equal(g.ow.turn,2);
  // Both towers within Manhattan distance 3 hit the Slime Pack (3 - 2 = 1 HP left!)
  assert.equal(g.ow.units[0].owHp,1);
  assert.ok(g.gold>goldBefore);
  // Enemy marched west across Bridge (2,2)!
  assert.equal(g.ow.units[0].x,2);
  assert.equal(g.ow.units[0].y,2);

  // Descend onto the tower-weakened enemy unit at (2,2)
  select(g,2,2);
  tick(g,OW_DESCEND);
  assert.equal(g.view,'raid');
  assert.equal(g.stage,3);
  assert.equal(g.enemies.length,2);
  // Both skirmish foes start visibly damaged from Watchtower bombardment!
  assert.ok(g.enemies.every(e=>e.hp<e.max));

  // Clear the skirmish and verify vice-versa bonuses back on the Overworld
  const spawnBefore=g.ow.lairs[0].spawnIn;
  let steps=0;
  while(g.view==='raid'&&steps++<2000){
    if(g.battle){
      if(g.battle.phase==='choose')tick(g,g.mp>=22?NOVA:ATTACK);
      else tick(g,0);
    }else if(g.wait){
      tick(g,0);
    }else{
      const p=g.p;
      let k=RIGHT;
      if(p.floor>=0&&p.x>160&&p.floor===0)k|=JUMP;
      else if(p.floor>=0&&p.x>365&&p.floor===1)k|=JUMP;
      else if(p.floor<0)k|=g.last&JUMP;
      tick(g,k);
    }
  }
  assert.equal(g.view,'overworld');
  assert.equal(g.offer.length,3);
  const chosen=g.offer[2];
  tick(g,PICK[2]);
  assert.deepEqual(g.relics,{[chosen]:1});
  assert.equal(g.cleared,0);
  assert.equal(g.ow.units.length,0);
  assert.equal(g.ow.lairs[0].spawnIn,spawnBefore+2);
});

test('Enemy units damage buildings, repair restores them, Sanctuary fall loses and revives safely, and Citadel stays locked until 2 lairs seal',()=>{
  const g=create();
  // Citadel at (7,2) is locked before sealing Lairs 0 & 1
  select(g,LAIR_DEFS[2].x,LAIR_DEFS[2].y);
  tick(g,OW_DESCEND);
  assert.equal(g.view,'overworld');

  // Build a Village at (1,2) directly in the path of the bridge
  select(g,1,2);
  tick(g,OW_BUILD[0]);
  // End turns until enemy marches across bridge and attacks the Village
  tick(g,OW_END_TURN); // unit (3,2) -> (2,2)
  tick(g,OW_END_TURN); // unit (2,2) attacks Village at (1,2)
  const v=buildingAt(g.ow,1,2);
  assert.ok(v&&v.hp<v.maxHp);

  // Repair restores building HP
  const hpDamaged=v.hp;
  g.gold=20;
  select(g,1,2);
  tick(g,OW_REPAIR);
  assert.ok(v.hp>hpDamaged);
  assert.equal(g.gold,20-REPAIR_COST);

  // Retreat from a raid returns cleanly to overworld
  select(g,LAIR_DEFS[0].x,LAIR_DEFS[0].y);
  tick(g,OW_DESCEND);
  assert.equal(g.view,'raid');
  tick(g,OW_RETREAT);
  assert.equal(g.view,'overworld');

  // Sanctuary reaching 0 HP triggers defeat and REVIVE recovers safely
  g.ow.buildings=[];
  g.ow.sanctuaryHp=20;
  g.ow.units=[{id:99,lair:0,x:1,y:2,type:0,name:'Slime Pack',owHp:3,maxOwHp:3,bounty:18}];
  tick(g,OW_END_TURN);
  assert.equal(g.over,'lost');
  assert.equal(g.ow.sanctuaryHp,0);
  tick(g,REVIVE);
  assert.equal(g.over,'');
  assert.equal(g.view,'overworld');
  assert.equal(g.ow.sanctuaryHp,g.ow.sanctuaryMaxHp);
  assert.equal(g.ow.units.length,0);
});

test('Keyboard cursor movement stays clamped to the 8x6 overworld grid',()=>{
  const g=create();
  for(let i=0;i<10;i++)tick(g,OW_LEFT);
  for(let i=0;i<10;i++)tick(g,OW_UP);
  assert.equal(g.ow.cx,0);assert.equal(g.ow.cy,0);
  for(let i=0;i<12;i++)tick(g,OW_RIGHT);
  for(let i=0;i<12;i++)tick(g,OW_DOWN);
  assert.equal(g.ow.cx,MAP_W-1);assert.equal(g.ow.cy,5);
});

test('Upgrades are bought at their building, cost more each time, stop at five and outlive it',()=>{
  const g=create();
  g.gold=1000;
  select(g,1,1);
  const idle=structuredClone(g);
  tick(g,OW_UPGRADE);
  assert.deepEqual(g,idle,'bare ground has nothing to upgrade');
  const sites=[[1,1],[0,3],[0,1],[1,3]];
  sites.forEach(([x,y],type)=>{select(g,x,y);tick(g,OW_BUILD[type]);});
  const read=[maxHP,damage,maxMP,defence],gain=[20,5,8,3];
  sites.forEach(([x,y],type)=>{
    for(let rank=1;rank<=5;rank++){
      const before=read[type](g),{gold}=g,price=upgradeCost(g,type);
      select(g,x,y);tick(g,OW_UPGRADE);
      assert.equal(read[type](g),before+gain[type]);
      assert.equal(g.gold,gold-price);
      assert.equal(price,4+8*rank);
    }
    const {gold}=g;
    select(g,x,y);tick(g,OW_UPGRADE);
    assert.equal(g.gold,gold);
  });
  assert.deepEqual(g.ranks,[5,5,5,5]);
  const attack=damage(g);
  g.ow.buildings=[];
  assert.equal(damage(g),attack-7);
});

test('The highlighted step is always possible, and leads out of a loss with an empty purse',()=>{
  const g=create();
  const follow=()=>{
    const step=nextStep(g);
    assert.deepEqual([g.ow.cx,g.ow.cy],[step.x,step.y]);
    const before=JSON.stringify([g.gold,g.ranks,g.ow]);
    if(step.wait){tick(g,OW_END_TURN);return 'end';}
    if(step.build!==undefined){tick(g,OW_BUILD[step.build]);return 'build';}
    if(buildingAt(g.ow,step.x,step.y)){
      tick(g,OW_UPGRADE);
      assert.notEqual(JSON.stringify([g.gold,g.ranks,g.ow]),before);
      return 'upgrade';
    }
    tick(g,OW_DESCEND);
    assert.equal(g.view,'raid');
    return 'fight';
  };
  assert.deepEqual([follow(),follow(),follow()],['build','upgrade','fight']);
  assert.equal(g.stage,0);
  // Beaten by the King, with nothing left to spend.
  g.ow.lairs[0].sealed=g.ow.lairs[1].sealed=true;
  Object.assign(g,{cleared:2,gold:0});
  tick(g,OW_RETREAT);
  assert.equal(nextStep(g).wait,undefined,'no waiting around before the first loss');
  follow();
  assert.equal(g.stage,2);
  const attack=damage(g);
  g.hp=20;g.p.y=280;tick(g,0);
  tick(g,REVIVE);
  assert.equal(g.kingLosses,1);
  g.kingLosses=4;
  g.ow.units=[]; // A pack marching on the keep would be the next step instead.
  const steps=[];
  while(g.view==='overworld'){steps.push(follow());assert.ok(steps.length<200&&!g.over);}
  assert.ok(steps.includes('end'));
  assert.ok(damage(g)>attack);
  assert.deepEqual(g.ranks,[5,5,5,5]);
});
