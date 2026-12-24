import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from '../tools/browser.mjs';
import {ATTACK,DEFEND,NOVA,HEAL,levels,intent,foe,maxHP,unavailable} from '../public/world.mjs';
import {PICK} from '../public/relics.mjs';
import {OW_BUILD,OW_DESCEND,OW_END_TURN,OW_RETREAT,OW_UPGRADE,
  LAIR_DEFS,tileIndex,nextStep} from '../public/map.mjs';

const lair0=tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y);
const learned=JSON.stringify(['move','fight','relics','map','buildings']);

test('A newcomer fights within 10 seconds and meets one new thing at a time, on arrows and Space alone',async t=>{
  const page=await open(t),{key,press,draw,buttons}=page;
  assert.deepEqual([...buttons.keys()],['start','sound','full'],'nothing to read first');
  press('Space');
  await page.settle();
  const {ui}=page;
  assert.equal(ui.g.view,'raid');
  assert.equal(ui.g.stage,0);
  key('KeyD');
  let frames=0;
  while(!ui.g.battle){draw();frames++;}
  assert.ok(frames<600,frames+' frames');
  assert.deepEqual([...ui.learned],['move']);
  assert.deepEqual([...buttons.keys()].sort(),['abilities','attack','defend','details','pause']);

  // One hit, no victory screen, and the held key keeps the raider moving.
  press('Space');draw(24);
  assert.equal(ui.g.battle,null);
  assert.deepEqual(ui.pops.map(p=>p.text),['+10 EXP','+10 GOLD']);
  const {x}=ui.g.p;
  draw(10);
  assert.ok(ui.g.p.x>x+10);
  assert.ok([...ui.learned].includes('fight')&&!ui.learned.has('relics'));
  key('KeyD','keyup');

  // Follow the highlighted steps for the rest of the run.
  const seen=[];
  let held='';
  const hold=(...codes)=>{
    for(const c of ['ArrowRight','ArrowLeft','ArrowUp']){
      if(held.includes(c)&&!codes.includes(c))key(c,'keyup');
      if(!held.includes(c)&&codes.includes(c))key(c);
    }
    held=codes.join();
  };
  const choose=id=>{
    for(let i=0;i<6&&page.renderer.menu[ui.slot]!==id;i++)press('ArrowRight');
    press('Space');
  };
  for(let i=0;i<9000&&ui.mode!=='won';i++){
    const {g}=ui;
    if(!g.battle&&!g.offer&&!g.wager&&g.view==='raid'&&ui.mode==='play'){
      const {p}=g,f=levels[g.stage][p.floor];
      const live=g.enemies.filter(e=>e.hp);
      if(!f)hold(...held.includes('ArrowUp')?['ArrowRight','ArrowUp']:[]);
      else if(live.some(e=>e.floor===p.floor&&e.x<p.x))hold('ArrowLeft');
      else if(p.x>f[0]+f[2]-24&&!(f[3]&&live.some(e=>e.y>f[1]&&e.x>=f[0]&&e.x<f[0]+f[2])))hold('ArrowRight','ArrowUp');
      else hold('ArrowRight');
      draw();
      continue;
    }
    hold();
    if(ui.mode==='lost'){draw(30);press('Space');}
    else if(g.offer||g.wager){draw(20);press('Space');}
    else if(g.battle){
      if(g.battle.phase!=='choose')draw();
      else if(intent(g).heavy)choose('defend');
      else if(g.hp<=maxHP(g)/2&&!unavailable(g,HEAL)){choose('abilities');choose('heal');}
      else choose('attack');
    }else{
      const id=ui.end?'end':page.renderer.menu[ui.slot];
      seen.push(id);
      if(id==='go')assert.ok(!ui.learned.has('map')&&!ui.learned.has('buildings'));
      const before=JSON.stringify([g.ow,g.gold,ui.learned.has('map')]);
      press('Space');draw();
      assert.notEqual(JSON.stringify([g.ow,g.gold,ui.learned.has('map')])+g.view,before+'overworld','stuck on '+id);
    }
  }
  assert.equal(ui.mode,'won');
  assert.deepEqual(seen.slice(0,4),['go','build1','upgrade','build0']);
  assert.equal(seen.filter(id=>id==='go').length,1);
  assert.deepEqual(JSON.parse(page.store.get('slopraider_learned_v1')).filter(id=>id!=='heal'),['move','fight','relics','map','buildings']);

  // The next run opens on the map, with the first building ready to buy.
  draw(30);press('Space');
  assert.equal(ui.g.view,'overworld');
  assert.equal(page.renderer.menu[ui.slot],'build1');
  await page.settle();
});

test('Build, upgrade, end turns, raid, use details, leave, and play on a phone or offline',async t=>{
  const identity={player_id:'123',name:'Player',token:'old'};
  let offline=false;
  const page=await open(t,{
    storage:{slopraider_auth_v1:JSON.stringify(identity),slopraider_learned_v1:learned},
    respond:()=>offline?new Response('offline',{status:503}):undefined
  });
  const {key,press,click,draw,buttons,status,sent,store,window:win}=page,{ui}=page;
  click('start');
  await page.settle();
  assert.deepEqual(sent[0],{path:'./api/start',data:identity});
  assert.equal(page.synced[0].token,'new');
  assert.equal(JSON.parse(store.get('slopraider_auth_v1')).token,'new');
  assert.deepEqual(page.synced[1],{count:0});
  assert.match(status.textContent,/^Map/);

  // The suggested forge is open. Up and Down choose, Space buys, Escape closes.
  assert.ok(ui.open);
  press('ArrowUp');
  assert.equal(page.renderer.menu[ui.slot],'build0');
  press('ArrowDown','Space');
  assert.equal(ui.g.ow.buildings[0].type,1);
  assert.deepEqual([...buttons.keys()].filter(id=>!id.startsWith('tile')).sort(),['details','end','pause','upgrade']);
  press('Space');
  assert.deepEqual(ui.g.ranks,[0,1,0,0]);
  // Too poor for another one: say so and spend nothing.
  click('tile'+tileIndex(0,3));
  const {gold}=ui.g;
  click('upgrade');
  assert.equal(ui.g.gold,gold);
  assert.equal(ui.toast,'NOT ENOUGH GOLD');
  // Down past the last row reaches End turn. Up comes back.
  press('ArrowDown','ArrowDown','ArrowDown');
  assert.ok(ui.end);
  press('Space');
  assert.equal(ui.g.ow.turn,2);
  press('Escape');
  assert.ok(!ui.end);
  assert.equal(ui.mode,'play');

  // Rivers offer the way back to the next step.
  click('tile'+tileIndex(2,0));
  press('Space');
  const step=nextStep(ui.g);
  assert.deepEqual([ui.g.ow.cx,ui.g.ow.cy],[step.x,step.y]);
  click('tile'+lair0);
  press('Space');
  assert.equal(status.textContent,'Raiding');
  key('KeyD');draw(125);key('KeyD','keyup');
  assert.deepEqual(page.renderer.menu,['attack','defend','abilities']);
  await page.settle();

  // Battle: defend, pause and resume, look at details, back out of magic.
  foe(ui.g).hp=foe(ui.g).max=1000;
  press('ArrowRight','Space');draw(5);
  assert.ok(!buttons.has('defend'));
  press('Escape');
  assert.equal(status.textContent,'Paused');
  assert.deepEqual(page.renderer.menu,['resume','details','menu']);
  press('ArrowDown','Space');
  assert.match(status.textContent,/^Details/);
  press('Space');
  assert.equal(status.textContent,'Paused');
  press('Space');
  draw(60);
  click('abilities');
  assert.match(buttons.get('fireball').attrs['aria-label'],/Fireball, 8 MP.*damage/);
  press('Escape');
  assert.deepEqual(page.renderer.menu,['attack','defend','abilities']);
  press('Space');draw(50);
  click('abilities');click('nova');draw(24);
  foe(ui.g).hp=1;draw(30);
  press('Space');draw(30);
  assert.equal(ui.g.battle,null);
  assert.match(status.textContent,/Victory.*\+10 gold, \+10 EXP/);
  press('Escape');await page.settle();
  for(const k of [ATTACK,DEFEND,NOVA,OW_BUILD[1],OW_UPGRADE,OW_END_TURN,OW_DESCEND])assert.ok(page.inputs().includes(k),k);
  press('Escape');

  function levelUp(){
    Object.assign(ui.g.p,{x:ui.g.enemies[1].x-30,y:ui.g.enemies[1].y,floor:ui.g.enemies[1].floor});
    ui.g.exp=18;
    key('KeyD');for(let i=0;i<60&&!ui.g.battle;i++)draw();key('KeyD','keyup');
    foe(ui.g).hp=1;
    press('Space');draw(30);
    assert.match(status.textContent,/Choose a relic/);
    assert.deepEqual([...buttons.keys()].sort(),['details','pause','pick0','pick1','pick2']);
  }
  levelUp();
  const choice=ui.g.offer[1];
  press('ArrowRight','Space');
  assert.ok(ui.g.offer,'a mash carried over from the fight is ignored');
  draw(20);press('Space');
  assert.equal(ui.g.relics[choice],1);
  assert.match(status.textContent,/ x1$/);
  await page.settle();
  assert.deepEqual(page.inputs().filter(k=>PICK.includes(k)),[PICK[1]]);
  click('details');
  assert.match(status.textContent,/My relics.* x1/);
  press('ArrowRight','Space');
  assert.equal(ui.mode,'play');

  // Leave from the pause menu, then go again on a portrait phone.
  press('Escape');click('leave');
  assert.match(status.textContent,/^Map/);
  globalThis.innerWidth=390;globalThis.innerHeight=844;
  win.dispatchEvent(new Event('resize'));
  win.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch'}));
  draw();
  click('tile'+lair0);
  if(ui.g.view!=='raid')click('fight');
  assert.equal(status.textContent,'Raiding');
  buttons.get('jump').onpointerdown({pointerId:1,preventDefault(){}});
  buttons.get('right').onpointerdown({pointerId:2,preventDefault(){}});
  draw(10);
  win.dispatchEvent(new Event('blur'));
  draw();await page.settle();
  assert.equal(sent.at(-1).data.inputs.at(-1),6);
  assert.ok(page.inputs().includes(OW_RETREAT));
  assert.equal(status.textContent,'Paused');
  click('menu');

  // Offline play still works from start to relic.
  const warning=t.mock.method(console,'warn',()=>{});
  offline=true;
  click('start');
  await page.settle();
  assert.equal(warning.mock.calls[0].arguments[0],'Local play');
  const count=sent.length;
  click('tile'+lair0);click('fight');
  levelUp();
  draw(20);click('pick2');
  assert.equal(Object.keys(ui.g.relics).length,1);
  assert.equal(sent.length,count);
  assert.ok(Number(store.get('slopraider_best_v1'))>0);
});

test('Players from before this update keep their map start and only see the tip for buildings',async t=>{
  const page=await open(t,{storage:{slopraider_best_v1:'900'}});
  page.press('Enter');
  assert.equal(page.ui.g.view,'overworld');
  assert.deepEqual([...page.ui.learned],['move','fight','relics','map']);
  assert.equal(page.ui.g.ow.cx,nextStep(page.ui.g).x);
  await page.settle();
});
