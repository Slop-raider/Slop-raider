import test from 'node:test';
import assert from 'node:assert/strict';
import {
  create,tick,HIT,HEAVY,LUNGE,ROLL,CAST,SELECT,BUY,REVIVE,
  maxHP,damage,defence,cost,gate,validInput
} from '../public/world.mjs';

function advance(g,n,keys=0) {
  for(let i=0;i<n;i++)tick(g,keys);
}

test('A mixed chain hits once per swing, gains power and moves forward on lunge',()=>{
  const g=create(),p=g.p,e=g.enemies[0];
  Object.assign(e,{x:p.x+24,vx:0,hp:100});
  tick(g,HIT);
  advance(g,10);
  assert.equal(e.hp,90);
  tick(g,HEAVY); // buffered during recovery
  advance(g,10);
  assert.equal(p.combo,2);
  assert.equal(e.hp,90);
  advance(g,30);
  assert.equal(e.hp,59);
  tick(g,LUNGE);
  advance(g,19);
  assert.equal(p.combo,3);
  assert.equal(e.hp,36);
  assert.equal(p.x,75);
  assert.ok(p.stamina<40);
  advance(g,80);
  assert.equal(p.combo,0);
  assert.equal(p.stamina,100);
});

test('Exhaustion blocks a swing and rolling spends stamina to evade contact',()=>{
  const g=create();
  g.p.stamina=0;
  tick(g,HEAVY);
  assert.equal(g.p.attack,0);
  advance(g,90);
  assert.equal(g.p.stamina,100);
  g.enemies[0].x=g.p.x+12;
  tick(g,ROLL);
  assert.equal(g.p.stamina,80);
  advance(g,15);
  assert.equal(g.hp,100);
  assert.ok(g.p.x>95);
});

test('Heal consumes mana only when needed. Fireball connects at range and Fury doubles damage',()=>{
  const g=create();
  tick(g,SELECT[0]|CAST);
  assert.equal(g.p.mana,100);
  g.hp=40;
  tick(g,0);
  tick(g,CAST);
  assert.equal(g.hp,85);
  assert.equal(g.p.mana,65);
  advance(g,24);
  tick(g,SELECT[2]|CAST);
  assert.equal(g.p.buff,600);
  advance(g,24);
  const target=g.enemies[0];
  target.hp=70;
  tick(g,SELECT[1]|CAST);
  assert.equal(g.shots[0].power,60);
  advance(g,45);
  assert.equal(target.hp,10);
  assert.equal(g.shots.length,0);
  tick(g,CAST);
  assert.equal(g.shots.length,0);
  assert.ok(g.p.mana<25);
});

test('Danger adds patrols, turns all enemies into pursuing casters, then falls with HP',()=>{
  const g=create(),count=g.enemies.length;
  for(let i=1;i<=3;i++){
    g.pressure=i*2;
    tick(g,0);
    assert.equal(g.enemies.length,count+i);
    assert.equal(g.threat,i);
  }
  assert.ok(g.enemies.every(e=>e.phantom));
  const e=g.enemies[0],x=e.x;
  advance(g,62);
  assert.ok(e.x<x-55);
  assert.ok(g.shots.some(s=>s.hostile));
  advance(g,50);
  assert.ok(g.hp<100);
  g.hp=30;
  tick(g,0);
  assert.equal(g.threat,1);
  assert.ok(!g.enemies.some(e=>e.phantom));
  assert.equal(g.shots.length,0);
  g.hp=100;
  tick(g,0);
  assert.equal(g.threat,3);
  assert.equal(g.enemies.length,count+3);
});

test('Vanish stops targeting and prevents contact until an attack',()=>{
  const g=create();
  g.pressure=6;
  tick(g,0);
  const e=g.enemies[0];
  e.x=g.p.x;
  tick(g,CAST|SELECT[3]);
  advance(g,90);
  assert.ok(g.p.hidden>0);
  assert.equal(g.hp,100);
  assert.equal(g.shots.length,0);
  tick(g,HIT);
  assert.equal(g.p.hidden,0);
});

test('Souls are awarded once, upgrades charge rising prices and defence reduces damage',()=>{
  const g=create();
  g.pressure=6;
  tick(g,0);
  g.enemies[0].x=g.p.x+30;
  advance(g,12,HIT);
  assert.equal(g.kills,1);
  assert.equal(g.souls,10);
  const time=g.time;
  tick(g,BUY[0]);
  assert.equal(g.souls,0);
  assert.equal(maxHP(g),120);
  assert.equal(g.hp,120);
  assert.equal(cost(g,0),15);
  tick(g,BUY[1]);
  assert.equal(damage(g),10);
  g.souls=20;
  tick(g,BUY[1]);tick(g,BUY[2]);
  assert.equal(damage(g),12);
  assert.equal(defence(g),10);
  assert.equal(g.souls,0);
  assert.equal(g.time,time);
  g.enemies[1].x=g.p.x;
  g.enemies[1].y=g.p.y;
  tick(g,0);
  assert.equal(g.hp,102);
});

test('Death eases the current stage without losing stats, Souls or granting another clear',()=>{
  const g=create();
  g.p.x=gate(g);
  tick(g,0);
  advance(g,100);
  assert.equal(g.stage,1);
  g.souls=16;
  tick(g,BUY[0]);
  g.pressure=6;
  tick(g,0);
  assert.equal(g.threat,3);
  g.hp=20;
  g.p.y=280;
  tick(g,0);
  assert.equal(g.over,'lost');
  tick(g,REVIVE);
  tick(g,0);
  assert.equal(g.deaths,1);
  assert.equal(g.stage,1);
  assert.equal(g.cleared,1);
  assert.equal(g.souls,6);
  assert.equal(g.hp,120);
  assert.equal(g.threat,0);
  assert.equal(g.over,'');
});

test('Replay inputs distinguish actions, menus and invalid combinations',()=>{
  for(const k of [...BUY,...SELECT,SELECT[2]|CAST|HIT,REVIVE])assert.ok(validInput(k));
  for(const k of [null,1.5,-1,65536,BUY[0]|BUY[1],SELECT[0]|SELECT[1],REVIVE|HIT])assert.ok(!validInput(k));
});
