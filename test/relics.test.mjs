import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,validInput,
  ATTACK,DEFEND,NOVA,HEAL,REVIVE,JUMP,RIGHT,gate,
  foe,maxHP,maxMP,intent,strike,potency,actionTicks,impactFrame
} from '../public/world.mjs';
import {OW_SELECT_BASE,OW_DESCEND,OW_RETREAT,OW_END_TURN,OW_UPGRADE,OW_BUILD} from '../public/map.mjs';
import {PICK,rollRelics,relics} from '../public/relics.mjs';
import {Renderer} from '../public/render.mjs';

function advance(g,n,key=0){
  for(let i=0;i<n;i++)tick(g,key);
}
function raid(seed){
  const g=create(seed);
  tick(g,OW_SELECT_BASE+11);
  tick(g,OW_DESCEND);
  return g;
}
function encounter(seed){
  const g=raid(seed);
  g.enemies[0].hp=g.enemies[0].max=38;
  advance(g,100,RIGHT);
  return g;
}
function turn(g,key){
  tick(g,key);
  advance(g,actionTicks*2);
}

test('Clear a lair, freeze the world for three distinct choices, take exactly one',()=>{
  const g=raid(0);
  for(const key of PICK)assert.ok(validInput(key));
  assert.ok(!validInput(PICK[2]+1));
  assert.ok(!validInput(PICK[0]-1));
  for(const e of g.enemies)e.hp=0;
  Object.assign(g.p,{x:gate(g),y:208});
  tick(g,0);
  assert.equal(g.cleared,1);
  assert.equal(g.offer,null);
  advance(g,g.wait,OW_RETREAT);
  assert.equal(g.view,'overworld');
  assert.equal(g.offer.length,3);
  assert.equal(new Set(g.offer).size,3);
  const snapshot=structuredClone(g);
  for(const key of [0,RIGHT,NOVA,OW_UPGRADE,REVIVE,OW_END_TURN,OW_DESCEND,OW_RETREAT,PICK[2]+1])tick(g,key);
  assert.deepEqual(g,snapshot);
  for(const [i,key] of PICK.entries()){
    const copy=structuredClone(g);
    tick(copy,key);
    assert.deepEqual(copy.relics,{[g.offer[i]]:1});
    assert.equal(copy.offer,null);
    const after=structuredClone(copy);
    tick(after,0); // An extra pick behaves like an idle overworld tick.
    tick(copy,key);
    assert.deepEqual(after,copy);
    assert.equal(copy.cleared,1);
  }
});

test('Level-up offers are seeded and follow the last blow. A slow start cannot consume a provisional pick',()=>{
  const levelUp=seed=>{
    const g=encounter(seed);
    g.exp=15;
    turn(g,NOVA);
    assert.equal(g.battle,null);
    return g;
  };
  const g=levelUp(1),late=levelUp(null);
  assert.equal(g.view,'raid');
  assert.deepEqual(late.offer,[]);
  tick(late,PICK[0]);
  assert.deepEqual(late.relics,{});
  late.seed=1;
  rollRelics(late);
  assert.deepEqual(late,g);
  assert.notDeepEqual(levelUp(0xfedcb).offer,g.offer);
  const frozen=structuredClone(g);
  advance(g,100,RIGHT|JUMP);
  assert.deepEqual(g,frozen);
});

test('Repeats stack, survive a retreat or revive, and reset with a new run',()=>{
  const g=raid();
  for(let n=1;n<=2;n++){
    g.offer=['duck','heart','bat'];
    tick(g,PICK[1]);
    assert.equal(g.relics.heart,n);
    assert.equal(g.hp,100+n*40);
    assert.equal(maxHP(g),g.hp);
  }
  tick(g,OW_RETREAT);
  tick(g,OW_SELECT_BASE+11);
  tick(g,OW_DESCEND);
  assert.equal(g.hp,180);
  g.hp=1;g.p.y=280;
  tick(g,0);
  assert.equal(g.over,'lost');
  tick(g,REVIVE);
  assert.equal(g.hp,180);
  assert.equal(g.relics.heart,2);
  assert.deepEqual(create().relics,{});
});

test('Twin Fang multiplies duck and gold damage, lifesteal and mana, all capped at impact',()=>{
  const g=encounter();
  g.relics={fang:2,duck:2,pig:1,bat:1,tap:1};
  g.gold=400;g.hp=90;g.mp=2;
  foe(g).hp=1000;
  const amount=3*(15+24+25);
  assert.deepEqual(strike(g,ATTACK),{hits:3,total:amount,heal:10,mana:15});
  assert.equal(potency(g,ATTACK),amount);
  tick(g,ATTACK);
  advance(g,impactFrame/2-1);
  assert.equal(g.hp,90);
  tick(g,0);
  assert.equal(foe(g).hp,1000-amount);
  assert.equal(g.hp,maxHP(g));
  assert.equal(g.mp,17);
  advance(g,actionTicks*2-impactFrame/2);
  assert.equal(g.hp,91);
  assert.equal(g.mp,17);
});

test('Mana Tap reads MP before the swing and Piggy Bank still works after shopping',()=>{
  const g=encounter();
  g.relics={fang:1,tap:2,pig:1};
  g.gold=0;g.mp=7;
  foe(g).hp=1000;
  const first=2*(15+2+8);
  assert.deepEqual(strike(g,ATTACK),{hits:2,total:first,heal:0,mana:20});
  turn(g,ATTACK);
  assert.equal(foe(g).hp,1000-first);
  assert.equal(g.mp,27);
  g.gold=39;
  assert.equal(potency(g,ATTACK),2*(15+12+11));
  assert.equal(potency(g,NOVA),15*4+11);
});

test('Rest triples each sword hit before flat bonuses, and only for that turn',()=>{
  const g=encounter();
  g.relics={fang:1,duck:1};
  foe(g).hp=1000;
  const normal=potency(g,ATTACK),nova=potency(g,NOVA);
  turn(g,DEFEND);
  turn(g,DEFEND);
  assert.equal(intent(g).name,'Rest');
  const preview=potency(g,ATTACK);
  assert.equal(preview,2*(3*15+12));
  assert.equal(potency(g,NOVA),nova);
  turn(g,ATTACK);
  assert.equal(foe(g).hp,1000-preview);
  assert.equal(potency(g,ATTACK),normal);
});

test('A shrine, Glass Star and echoes add to the same base spell before first-turn bonuses',()=>{
  const g=create();
  tick(g,OW_SELECT_BASE+8); // Sacred Shrine beside the keep
  tick(g,OW_BUILD[2]);
  tick(g,OW_SELECT_BASE+11);
  tick(g,OW_DESCEND);
  advance(g,100,RIGHT);
  g.relics={echo:2,star:1,boots:2};
  foe(g).hp=1000;
  const preview=potency(g,NOVA);
  assert.equal(preview,Math.round(15*4*(1+.2+.8+2*.5)*1.7));
  turn(g,NOVA);
  assert.equal(foe(g).hp,1000-preview);
});

test('Curses modify telegraphed hits. Mirror counters and drum charges combine with spell echoes',()=>{
  const g=encounter();
  g.relics={mirror:2,drum:1,echo:2,sauce:1,star:1,duck:1};
  foe(g).hp=3000;
  assert.equal(intent(g).power,24);
  const counter=(24+12)*2*1.5;
  turn(g,DEFEND);
  assert.equal(g.hp,95);
  assert.equal(foe(g).hp,3000-counter);
  assert.equal(g.battle.charge,1);
  turn(g,DEFEND);
  assert.equal(g.battle.charge,2);
  assert.equal(intent(g).power,0);
  turn(g,HEAL);
  assert.equal(g.battle.charge,2);
  assert.equal(g.hp,maxHP(g));
  const before=foe(g).hp;
  const nova=Math.round((15*4*(1+.8+2*.5)+12*3)*1.5*3);
  assert.equal(potency(g,NOVA),nova);
  turn(g,NOVA);
  assert.equal(foe(g).hp,before-nova);
  assert.equal(g.battle.charge,0);
  assert.equal(g.mp,maxMP(g)-32);
  assert.equal(g.hp,76);
});

test('Frog Boots grant one more midair jump per stack and a first-turn bonus',()=>{
  const g=raid();
  g.relics.boots=2;
  advance(g,12,JUMP);
  for(let i=1;i<=2;i++){
    tick(g,0);tick(g,JUMP);
    assert.equal(g.p.airJumps,i);
    assert.ok(g.p.vy<-5);
  }
  tick(g,0);tick(g,JUMP);
  assert.ok(g.p.vy>-4);
  advance(g,140);
  assert.equal(g.p.airJumps,0);
  advance(g,100,RIGHT);
  assert.equal(potency(g,ATTACK),Math.round(15*1.7));
  turn(g,DEFEND);
  assert.equal(potency(g,ATTACK),15);
});

test('Relic cards, details pages and effects render across screen sizes without exposing underlying controls',()=>{
  const ids=Object.keys(relics);
  const g=raid();
  g.relics=Object.fromEntries(ids.map(id=>[id,1]));
  const fight=encounter();
  fight.relics=g.relics;
  tick(fight,ATTACK);
  advance(fight,6);
  for(const [w,h] of [[320,288],[320,430],[320,680],[454,288],[512,288],[820,288]]){
    const r=new Renderer(w,h);
    const draw=(state,mode,page)=>{
      const before=structuredClone(state);
      const a=r.draw({g:state,mode,page,slot:0,t:100,touch:w===320,particles:[],best:0,full:true});
      assert.ok(a.data.every(p=>p>>>24===255));
      assert.deepEqual(state,before);
      for(const {area:[x,y,bw,bh]} of r.buttons)assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h);
      return r.buttons.map(b=>b.id);
    };
    for(let i=0;i<ids.length;i+=3){
      g.offer=ids.slice(i,i+3);
      assert.deepEqual(draw(g,'play'),['pick0','pick1','pick2','pause','details']);
      assert.ok(r.buttons[0].label.includes('STACK x2'));
    }
    for(let i=0;i<4;i++)assert.deepEqual(draw(g,'details',i),['next','back']);
    draw(fight,'play');
  }
});
