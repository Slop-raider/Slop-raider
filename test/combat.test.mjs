import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,LEFT,RIGHT,JUMP,ATTACK,DEFEND,HEAL,FIREBALL,NOVA,CONTINUE,BUY,REVIVE,
  OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_DEMOLISH,OW_RETREAT,OW_SELECT_BASE,
  LAIR_DEFS,maxHP,maxMP,damage,defence,cost,gate,validInput,foe,intent,spells,actionFrames,guardMP
} from '../public/world.mjs';
import {tileIndex} from '../public/map.mjs';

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
function encounter(){
  const g=enterLair0();
  advance(g,100,RIGHT);
  assert.equal(g.battle.phase,'choose');
  return g;
}
function turn(g,action){
  tick(g,action);
  advance(g,actionFrames*2);
}

test('High jumps enter battle before passing a foe. Movement, waiting and purchases are frozen',()=>{
  const g=enterLair0();
  advance(g,40,RIGHT);
  advance(g,40,RIGHT|JUMP);
  assert.ok(g.p.y<foe(g).y-65);
  assert.ok(g.p.x<foe(g).x);
  assert.equal(g.battle.turn,1);
  g.gold=100;
  const before=structuredClone(g);
  advance(g,600,0);
  for(const k of [RIGHT,JUMP,LEFT,BUY[0],REVIVE,CONTINUE,OW_RETREAT])tick(g,k);
  assert.deepEqual(g,before);
  turn(g,NOVA);
  tick(g,CONTINUE);
  assert.equal(g.battle,null);
  assert.equal(g.p.y,216);
  assert.equal(g.p.floor,0);
  assert.equal(g.enemies[0].hp,0);
  advance(g,10);
  assert.equal(g.battle,null);
});

test('Even if the player reaches the gate early it cannot bypass any encounter',()=>{
  const g=enterLair0();
  g.p.x=gate(g);
  tick(g,0);
  assert.equal(g.cleared,0);
  assert.equal(g.battle.index,0);
});

test('One input resolves a single exchange, even when other commands arrive during animations',()=>{
  const g=encounter();
  tick(g,ATTACK);
  advance(g,actionFrames,NOVA);
  assert.equal(g.battle.phase,'enemy');
  assert.equal(foe(g).hp,38-damage(g));
  assert.equal(g.hp,100);
  advance(g,actionFrames,DEFEND);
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
  assert.equal(g.battle.phase,'victory');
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
  const end=structuredClone(g);
  advance(g,60,ATTACK);
  tick(g,BUY[0]);
  assert.deepEqual(g,end);
});

test('Coins and enemy gold buy persistent upgrades at increasing prices outside combat',()=>{
  const g=encounter();
  assert.equal(g.gold,38);
  g.gold=3;
  turn(g,NOVA);
  tick(g,CONTINUE);
  tick(g,BUY[0]);
  assert.equal(g.gold,1);
  assert.equal(g.hp,120);
  assert.equal(cost(g,0),20);
  tick(g,BUY[1]);
  assert.equal(damage(g),15);
  g.gold=1000;
  tick(g,BUY[1]);
  assert.equal(damage(g),20);
  advance(g,6,BUY[2]);
  assert.equal(defence(g),15);
  assert.equal(g.gold,1000-12-140);
  g.hp=20;g.p.y=280;
  tick(g,0);
  assert.equal(g.over,'lost');
  tick(g,REVIVE);
  assert.equal(g.view,'overworld');
  assert.equal(g.hp,120);
  assert.equal(g.gold,848);
  assert.deepEqual(g.stats,[1,1,5]);
  enterLair0(g);
  advance(g,100,RIGHT);
  assert.equal(intent(g).power,1);
});

test('Replay validation separates movement from battle, shop, and overworld commands',()=>{
  for(const k of [...BUY,...spells.map(s=>s.key),ATTACK,DEFEND,CONTINUE,REVIVE,RIGHT|JUMP,0,
    OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,...OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_DEMOLISH,OW_RETREAT,
    OW_SELECT_BASE,OW_SELECT_BASE+47])assert.ok(validInput(k));
  for(const k of [null,1.5,-1,65536,BUY[0]|BUY[1],ATTACK|DEFEND,REVIVE|JUMP,NOVA|RIGHT,OW_SELECT_BASE+48])assert.ok(!validInput(k));
});
