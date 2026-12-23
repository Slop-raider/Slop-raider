import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,validInput,CHEST,chestOf,chestForecast,gate,foe,intent,maxHP,cost,
  RIGHT,LEFT,ATTACK,DEFEND,CONTINUE,BUY,REVIVE,OW_SELECT_BASE,OW_DESCEND,OW_RETREAT,LAIR_DEFS
} from '../public/world.mjs';
import {tileIndex} from '../public/map.mjs';
import {Renderer} from '../public/render.mjs';

const advance=(g,n,key=0)=>{for(let i=0;i<n;i++)tick(g,key);};
function descend(g,lair){
  tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[lair].x,LAIR_DEFS[lair].y));
  tick(g,OW_DESCEND);
  return g;
}
// Stand on the last platform and walk into the chest. Delay changes its kind.
function meet(lair=0,delay=0){
  const g=descend(create(),lair),c=chestOf(g);
  Object.assign(g.p,{x:c.x-25,y:c.y,floor:c.floor,save:c.floor});
  advance(g,delay);
  for(let i=0;i<60&&!g.wager;i++)tick(g,RIGHT);
  assert.ok(g.wager);
  return g;
}
function lose(g){
  tick(g,CHEST[1]);
  for(let i=0;i<3000&&g.battle.phase!=='escape';i++)tick(g,g.battle.phase==='choose'?ATTACK:0);
  assert.equal(g.battle.phase,'escape');
}

test('Each regular lair has one chest by the exit. The Citadel and skirmishes have none',()=>{
  for(const lair of [0,1]){
    const g=descend(create(),lair),c=chestOf(g);
    assert.equal(c.state,'shut');
    assert.ok(gate(g)-c.x>=40&&gate(g)-c.x<=70);
    assert.ok(g.enemies.every(e=>Math.abs(e.x-c.x)>=40),'a foe hides the chest');
  }
  const king=create();
  king.ow.lairs[0].sealed=king.ow.lairs[1].sealed=true;
  assert.equal(chestOf(descend(king,2)),null);
  const skirmish=create();
  tick(skirmish,OW_SELECT_BASE+tileIndex(3,2));tick(skirmish,OW_DESCEND);
  assert.equal(skirmish.raid.kind,'unit');
  assert.equal(chestOf(skirmish),null);
});

test('Meeting the chest freezes the raid until a valid choice, but still allows shopping',()=>{
  for(const key of CHEST)assert.ok(validInput(key));
  assert.ok(!validInput(CHEST[2]+1)&&!validInput(CHEST[0]-1));
  const g=meet(),before=structuredClone(g);
  for(const key of [0,RIGHT,LEFT,ATTACK,CONTINUE,REVIVE,OW_DESCEND])tick(g,key);
  assert.deepEqual(g,before);
  g.gold=100;
  const price=cost(g,2),bite=chestForecast(g).bite;
  tick(g,BUY[2]);
  assert.equal(g.gold,100-price);
  assert.equal(chestForecast(g).bite,bite-3);
  assert.ok(g.wager);
});

test('Taking the gold pays the shown amount once, and the chest never refills',()=>{
  const g=meet(),{gold}=chestOf(g),before=g.gold;
  tick(g,CHEST[0]);
  assert.equal(g.gold,before+gold);
  assert.equal(g.battle,null);
  tick(g,CHEST[0]);
  advance(g,20,LEFT);advance(g,20,RIGHT);
  assert.equal(g.wager,false);
  tick(g,OW_RETREAT);
  descend(g,0);
  assert.equal(chestOf(g).state,'open');
  Object.assign(g.p,{x:chestOf(g).x,y:chestOf(g).y});
  tick(g,0);
  assert.equal(g.wager,false);
});

test('Walking away asks again only after leaving, with the same chest. A retreat keeps it too',()=>{
  const g=meet(),same={...chestOf(g)};
  tick(g,CHEST[2]);
  advance(g,60);
  assert.equal(g.wager,false);
  advance(g,25,LEFT);
  for(let i=0;i<60&&!g.wager;i++)tick(g,RIGHT);
  assert.ok(g.wager);
  assert.deepEqual(chestOf(g),same);
  tick(g,OW_RETREAT);
  assert.equal(g.view,'overworld');
  assert.equal(g.wager,false);
  descend(g,0);
  assert.equal(chestOf(g).name,same.name);
  assert.equal(chestOf(g).max,same.max);
});

test('Beating the chest pays exactly double and gives no EXP. Foes still guard the gate',()=>{
  const g=meet(),{gold}=chestOf(g),before={...g};
  tick(g,CHEST[1]);
  assert.equal(foe(g),chestOf(g));
  assert.equal(foe(g).hp,foe(g).max);
  foe(g).hp=1;
  tick(g,ATTACK);advance(g,40);
  assert.equal(g.battle.phase,'victory');
  assert.equal(g.gold,before.gold+gold*2);
  assert.equal(g.exp,before.exp);
  tick(g,CONTINUE);
  assert.equal(g.battle,null);
  assert.equal(chestOf(g).state,'open');
  g.p.x=gate(g);
  advance(g,10);
  assert.equal(g.cleared,0);
  for(const e of g.enemies)e.hp=0;
  tick(g,0);
  assert.equal(g.cleared,1);
});

test('Losing costs only the chest’s gold. It is not a death and everything earned is kept',()=>{
  const g=meet();
  Object.assign(g,{hp:31,mp:20,gold:77,exp:9,level:2,coinsTaken:12,relics:{duck:1}});
  g.enemies[0].hp=0;
  const kept=structuredClone(g);
  lose(g);
  for(const key of ['hp','mp','gold','exp','level','score','kills','deaths','coinsTaken','relics','stats','enemies','coins','over','cleared'])
    assert.deepEqual(g[key],kept[key],key);
  advance(g,200);
  tick(g,CONTINUE);
  assert.equal(g.battle,null);
  assert.equal(g.view,'raid');
  assert.equal(chestOf(g).state,'fled');
  advance(g,30,LEFT);advance(g,30,RIGHT);
  assert.equal(g.wager,false);
  for(const e of g.enemies)e.hp=0;
  g.p.x=gate(g);
  tick(g,0);
  assert.equal(g.cleared,1);
});

test('The preview matches the real fight, including its sword-and-shield forecast',()=>{
  const names=new Set(),ratings=new Set();
  for(const lair of [0,1])for(let delay=0;delay<3;delay++)for(const power of [0,3,5]){
    const g=meet(lair,delay);
    g.level=3+lair*4;g.stats=[power,power,power];g.hp=maxHP(g);
    g.relics={bat:1,tap:1,mirror:1,drum:1};
    const c=chestOf(g),frozen=structuredClone(g),forecast=chestForecast(g);
    assert.deepEqual(g,frozen);
    names.add(c.name);ratings.add(forecast.rating);
    tick(g,CHEST[1]);
    assert.equal(intent(g).power,forecast.bite);
    let turn=1;
    while(!['victory','escape'].includes(g.battle.phase)){
      if(g.battle.phase==='choose'){
        turn=g.battle.turn;
        if(turn===2)assert.equal(intent(g).power,forecast.bigBite);
        tick(g,intent(g).heavy?DEFEND:ATTACK);
      }else tick(g,0);
    }
    assert.equal(turn,forecast.turns);
    assert.equal(g.battle.phase==='victory',forecast.rating!=='Deadly',c.name);
  }
  assert.equal(names.size,3);
  assert.ok(ratings.size>=3);
});

test('Every chest scene draws opaque pixels with its controls in bounds',()=>{
  const ask=meet(1,2),shut=descend(create(),0),fight=structuredClone(ask);
  shut.p.x=chestOf(shut).x-60;
  tick(fight,CHEST[1]);
  const fled=structuredClone(ask);
  lose(fled);
  const won=structuredClone(fight);
  foe(won).hp=1;tick(won,ATTACK);advance(won,40);
  const open=structuredClone(won);tick(open,CONTINUE);
  for(const [w,h] of [[320,288],[320,680],[384,288],[512,288],[838,288]]){
    const r=new Renderer(w,h);
    for(const [name,g] of Object.entries({shut,ask,fight,fled,won,open}))for(let i=0;i<3;i++){
      if(name==='fled')advance(g,30);
      const before=structuredClone(g);
      const a=r.draw({mode:'play',g,t:i*37,slot:i%2,touch:w<400,particles:[],best:0,full:true});
      assert.deepEqual(g,before);
      assert.ok(a.data.every(p=>p>>>24===255),name);
      for(const {area:[x,y,bw,bh]} of r.buttons)assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h,name);
      const ids=r.buttons.map(b=>b.id);
      if(name==='ask'){
        assert.deepEqual(ids,['chest0','chest1','shop','chest2','pause']);
        assert.ok(r.buttons[0].label.includes(String(chestOf(g).gold)));
        assert.ok(r.buttons[1].label.includes(String(chestOf(g).gold*2)));
      }
      if(name==='won'||name==='fled')assert.deepEqual(ids,['continue','pause']);
    }
  }
});
