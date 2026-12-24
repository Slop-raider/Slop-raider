import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,LEFT,RIGHT,JUMP,ATTACK,DEFEND,HEAL,FIREBALL,NOVA,REVIVE,
  maxHP,maxMP,damage,defence,gate,validInput,foe,intent,spells,actionTicks,guardMP
} from '../public/world.mjs';
import {
  tileIndex,LAIR_DEFS,OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_RETREAT,OW_UPGRADE,OW_SELECT_BASE
} from '../public/map.mjs';

function advance(g,n,keys=0) {
  for(let i=0;i<n;i++)tick(g,keys);
}
function enterLair0(g=create()){
  tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y));
  tick(g,OW_DESCEND);
  assert.equal(g.view,'raid');
  assert.equal(g.stage,0);
  return g;
}
// A tough stand-in, so that a fight can last long enough to study.
function encounter(hp=38){
  const g=enterLair0();
  g.enemies[0].hp=g.enemies[0].max=hp;
  advance(g,100,RIGHT);
  assert.equal(g.battle.phase,'choose');
  return g;
}
function turn(g,action){
  tick(g,action);
  advance(g,actionTicks*2);
}

test('Sword reach never starts combat, even at max Power or facing left',()=>{
  for(const power of [0,5])for(const face of [-1,1]){
    const g=enterLair0(),e=g.enemies[0];
    g.ranks[1]=power;
    g.p.face=face;
    g.p.x=e.x-face*22;
    advance(g,60);
    assert.equal(g.battle,null);
    const toward=face===1?RIGHT:LEFT;
    advance(g,4,toward);
    assert.equal(foe(g),e);
    assert.equal(g.battle.turn,1);
  }
});

test('A high jump clears a foe safely, and walking back into it starts combat',()=>{
  const g=enterLair0(),e=g.enemies[0];
  advance(g,55,RIGHT);
  advance(g,54,RIGHT|JUMP);
  assert.ok(g.p.x>e.x+38);
  assert.equal(g.p.floor,0);
  advance(g,30);
  assert.equal(g.battle,null);
  assert.equal(e.hp,e.max);
  advance(g,30,LEFT);
  assert.equal(foe(g),e);
  assert.ok(g.p.x>e.x);
});

test('Landing on a foe starts combat. Movement and waiting are frozen',()=>{
  const g=enterLair0();
  advance(g,31,RIGHT);
  advance(g,50,RIGHT|JUMP);
  assert.ok(g.p.y<foe(g).y&&g.p.y>foe(g).y-17);
  assert.ok(g.p.vy>0);
  assert.equal(g.battle.turn,1);
  g.gold=100;
  const before=structuredClone(g);
  advance(g,600,0);
  for(const k of [RIGHT,JUMP,LEFT,REVIVE,OW_UPGRADE,OW_RETREAT])tick(g,k);
  assert.deepEqual(g,before);
  turn(g,NOVA);
  assert.equal(g.battle,null);
  assert.equal(g.p.y,216);
  assert.equal(g.p.floor,0);
  assert.equal(g.enemies[0].hp,0);
  advance(g,10);
  assert.equal(g.battle,null);
});

test('Dodging past foes leaves the gate locked without starting a distant battle',()=>{
  const g=enterLair0();
  g.p.x=gate(g);
  g.p.y=208;
  advance(g,60);
  assert.equal(g.cleared,0);
  assert.equal(g.wait,0);
  assert.equal(g.battle,null);
  Object.assign(g.p,{x:g.enemies[1].x,y:g.enemies[1].y});
  tick(g,0);
  assert.equal(foe(g),g.enemies[1]);
});

test('The Slop King uses his larger body, excluding the sword and crown',()=>{
  const g=create();
  g.ow.lairs[0].sealed=g.ow.lairs[1].sealed=true;
  tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[2].x,LAIR_DEFS[2].y));
  tick(g,OW_DESCEND);
  const king=g.enemies[0];
  g.p.x=king.x-45;
  tick(g,0);
  assert.equal(g.battle,null);
  // The high ledge passes through the crown but clears the body.
  Object.assign(g.p,{x:king.x,y:king.y-60});
  advance(g,10);
  assert.equal(g.battle,null);
  Object.assign(g.p,{x:king.x-35,y:king.y-58,floor:-1});
  advance(g,10);
  assert.equal(foe(g),king);
  assert.ok(g.p.y<king.y-45);
});

test('Cataclysm is still heavy, with a smaller hit through Defend even in rage',()=>{
  const g=create();
  g.ow.lairs[0].sealed=g.ow.lairs[1].sealed=true;
  const citadel=LAIR_DEFS[2];
  tick(g,OW_SELECT_BASE+tileIndex(citadel.x,citadel.y));
  tick(g,OW_DESCEND);
  advance(g,150,RIGHT);
  turn(g,DEFEND);
  assert.equal(intent(g).name,'Cataclysm');
  assert.equal(intent(g).heavy,true);
  assert.equal(intent(g).power,140);
  foe(g).hp=foe(g).max/2;
  assert.equal(intent(g).power,180);
  const before=g.hp;
  turn(g,DEFEND);
  assert.equal(g.hp,before-36);
  assert.equal(intent(g).name,'Rest');
});

test('One input resolves a single exchange, even when other commands arrive during animations',()=>{
  const g=encounter();
  tick(g,ATTACK);
  advance(g,actionTicks,NOVA);
  assert.equal(g.battle.phase,'enemy');
  assert.equal(foe(g).hp,38-damage(g));
  assert.equal(g.hp,100);
  advance(g,actionTicks,DEFEND);
  assert.equal(g.hp,91);
  assert.equal(g.mp,36);
  assert.equal(g.battle.turn,2);
  assert.equal(g.battle.phase,'choose');
  advance(g,600);
  assert.equal(g.hp,91);
});

test('Defend reduces only this response and restores MP up to the cap',()=>{
  const g=encounter();
  g.mp=0;
  turn(g,DEFEND);
  assert.equal(g.mp,guardMP);
  assert.equal(g.hp,98);
  assert.equal(intent(g).power,18);
  turn(g,ATTACK);
  assert.equal(g.hp,80);
  turn(g,DEFEND);
  turn(g,DEFEND);
  assert.equal(g.mp,maxMP(g));
  assert.equal(g.hp,78);
});

test('Invalid casts consume no MP or turn. Heal, Fireball and Super Nova resolve at their listed costs',()=>{
  const g=encounter();
  const before=structuredClone(g);
  turn(g,HEAL);
  assert.deepEqual(g,before);
  g.mp=7;
  for(const s of spells)turn(g,s.key);
  assert.equal(g.mp,7);
  assert.equal(g.battle.turn,1);
  g.hp=44;g.mp=36;
  turn(g,HEAL);
  assert.equal(g.hp,44+45-9);
  assert.equal(g.mp,26);
  turn(g,FIREBALL);
  assert.equal(foe(g).hp,6);
  assert.equal(g.mp,18);
  turn(g,NOVA);
  assert.equal(g.battle.turn,3);
  turn(g,DEFEND);
  turn(g,NOVA);
  assert.equal(g.battle,null);
  assert.equal(g.mp,32-22+6);
  assert.equal(g.hp,62);
});

test('Victory pays once, stops retaliation and carries excess EXP through a level up',()=>{
  const g=encounter();
  const gold=g.gold;
  g.exp=15;g.hp=1;
  turn(g,NOVA);
  assert.equal(g.kills,1);
  assert.equal(g.level,2);
  assert.equal(g.exp,5);
  assert.equal(g.hp,maxHP(g));
  assert.equal(g.mp,maxMP(g));
  assert.equal(damage(g),19);
  assert.equal(g.gold,gold+10);
  assert.equal(g.battle,null);
  assert.equal(g.offer.length,3);
});

test('Upgrades carry into the raid and survive a death',()=>{
  const g=create();
  g.gold=1000;
  tick(g,OW_SELECT_BASE+tileIndex(1,3));
  tick(g,OW_BUILD[3]);
  for(let i=0;i<5;i++){tick(g,OW_SELECT_BASE+tileIndex(1,3));tick(g,OW_UPGRADE);}
  assert.equal(defence(g),18);
  const {gold}=g;
  enterLair0(g);
  advance(g,100,RIGHT);
  assert.equal(intent(g).power,1);
  g.battle=null;
  g.hp=20;g.p.y=280;
  tick(g,0);
  assert.equal(g.over,'lost');
  tick(g,REVIVE);
  assert.equal(g.view,'overworld');
  assert.equal(g.hp,100);
  assert.equal(g.gold,gold+g.coinsTaken);
  assert.deepEqual(g.ranks,[0,0,0,5]);
});

test('Replay validation separates movement from battle and map commands',()=>{
  for(const k of [...spells.map(s=>s.key),ATTACK,DEFEND,REVIVE,RIGHT|JUMP,0,
    OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,...OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_RETREAT,OW_UPGRADE,
    OW_SELECT_BASE,OW_SELECT_BASE+47])assert.ok(validInput(k));
  for(const k of [null,1.5,-1,65536,256,512,1024,2048,8213,ATTACK|DEFEND,REVIVE|JUMP,NOVA|RIGHT,OW_SELECT_BASE+48])assert.ok(!validInput(k));
});

test('Every regular foe falls to one or two plain sword hits at the level a raider meets it',()=>{
  const g=create();
  for(const lair of [0,1]){
    tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[lair].x,LAIR_DEFS[lair].y));
    tick(g,OW_DESCEND);
    for(const e of [...g.enemies]){
      Object.assign(g.p,{x:e.x,y:e.y,floor:e.floor});
      tick(g,0);
      let hits=0;
      while(g.battle){
        g.hp=maxHP(g);
        if(g.battle.phase==='choose')hits++;
        tick(g,ATTACK);
      }
      assert.ok(hits<=(lair?3:2),e.name+' took '+hits);
      if(g.offer){g.offer=['heart','heart','heart'];tick(g,8300);}
    }
    // Between the lairs a raider can afford a forge and one upgrade.
    tick(g,OW_RETREAT);
    if(!lair){
      g.ow.lairs[0].sealed=true;
      tick(g,OW_SELECT_BASE+tileIndex(0,3));
      tick(g,OW_BUILD[1]);tick(g,OW_SELECT_BASE+tileIndex(0,3));tick(g,OW_UPGRADE);
      assert.equal(g.ranks[1],1);
    }
  }
});
