import {PICK} from '../public/relics.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Renderer } from '../public/render.mjs';
import { color } from '../public/art.mjs';
import {
  create,tick,CHEST,LEFT,RIGHT,JUMP,ATTACK,DEFEND,NOVA,HEAL,FIREBALL,REVIVE,
  levels,foe,maxHP,intent,potency,impactFrame
} from '../public/world.mjs';
import {
  OW_BUILD,OW_DESCEND,OW_END_TURN,OW_UPGRADE,OW_SELECT_BASE,LAIR_DEFS,SANCTUARY,
  tileIndex,buildingAt,canBuild,canUpgrade,realmBonuses,hasSynergy
} from '../public/map.mjs';

function command(g){
  const e=foe(g);
  if(e.hp<=potency(g,ATTACK))return ATTACK;
  if(e.hp<=potency(g,FIREBALL)&&g.mp>=8)return FIREBALL;
  if(e.hp<=potency(g,NOVA)&&g.mp>=22)return NOVA;
  if(intent(g).heavy)return DEFEND;
  if(g.hp<=maxHP(g)*.55&&g.mp>=10)return HEAL;
  if(g.mp>=(g.stage===2?34:22))return NOVA;
  if(g.mp>=8&&g.stage!==2)return FIREBALL;
  return ATTACK;
}

// Strategic ActRaiser build plan: Fertile Village, Masterwork Forge, Sacred Shrine, Bastion Towers!
const buildPlan=[
  [1,1,0], // Fertile Village (by River)
  [0,3,1], // Masterwork Forge (by Mountain)
  [0,1,2], // Sacred Shrine (by Forest & Keep)
  [1,2,3], // Watchtower (by Bridge)
  [1,3,3], // Bastion Watchtower (by Tower & River)
  [1,4,1], // Masterwork Forge (by Mountain)
  [4,2,2], // Sacred Shrine (by Forest)
];

function play(seed=1){
  const game=create(seed), inputs=[];
  const push=k=>{inputs.push(k);tick(game,k);};
  let skirmished=false;

  while(!game.over && inputs.length<14000){
    if(game.offer){push(PICK[0]);continue;}
    if(game.wager){push(CHEST[0]);continue;}
    if(game.view==='overworld'){
      // 1. Execute strategic builds whenever affordable
      const nextBuild=buildPlan.find(([x,y,type])=>!buildingAt(game.ow,x,y)&&canBuild(game,x,y,type));
      if(nextBuild){
        const [x,y,type]=nextBuild;
        if(game.ow.cx!==x||game.ow.cy!==y)push(OW_SELECT_BASE+tileIndex(x,y));
        else push(OW_BUILD[type]);
        continue;
      }
      // 2. After building our first Bastion Towers & Lair 0 sealed, end turn once so towers fire and earn income
      if(game.ow.turn===1&&game.ow.buildings.length>=2){
        push(OW_END_TURN);
        continue;
      }
      // 3. Intercept the initial overworld enemy unit in a zoomed-in Skirmish once
      if(!skirmished&&game.ow.units.length>0){
        const u=game.ow.units[0];
        if(game.ow.cx!==u.x||game.ow.cy!==u.y)push(OW_SELECT_BASE+tileIndex(u.x,u.y));
        else {skirmished=true;push(OW_DESCEND);}
        continue;
      }
      // 4. Upgrade the buildings once most of them are up
      if(game.ow.buildings.length>=4){
        const b=[1,3,0].map(type=>game.ow.buildings.find(b=>b.type===type)).find(b=>b&&canUpgrade(game,b.x,b.y));
        if(b){
          if(game.ow.cx!==b.x||game.ow.cy!==b.y)push(OW_SELECT_BASE+tileIndex(b.x,b.y));
          else push(OW_UPGRADE);
          continue;
        }
      }
      // 5. Descend into the next unsealed Lair (0 -> 1 -> 2)
      const nextLair=game.ow.lairs.find(l=>!l.sealed);
      if(nextLair){
        if(game.ow.cx!==nextLair.x||game.ow.cy!==nextLair.y)push(OW_SELECT_BASE+tileIndex(nextLair.x,nextLair.y));
        else push(OW_DESCEND);
        continue;
      }
      push(0);
      continue;
    }

    const {p,stage,last,battle:b}=game;
    let k=0;
    if(b){
      if(b.phase==='choose')k=command(game);
    }else if(!game.wait){
      k=RIGHT;
      if(p.floor>=0){
        const [x,y,w,floating]=levels[stage][p.floor];
        // Walk off ledges above live foes, then turn back to engage them.
        const below=floating&&game.enemies.some(e=>e.hp&&e.y>y&&e.x>=x&&e.x<x+w);
        if(game.enemies.some(e=>e.hp&&e.floor===p.floor&&e.x<p.x))k=LEFT;
        else if(!below&&p.x>x+w-24)k|=JUMP;
      }else k=last&JUMP?RIGHT|JUMP:0;
    }
    push(k);
  }
  return {game,inputs};
}

test('A complete ActRaiser overworld + zoomed-in raid can be won and replayed deterministically',()=>{
  const {game,inputs}=play();
  assert.equal(game.over,'won');
  assert.equal(game.cleared,3);
  assert.equal(game.offer,null);
  const picks=inputs.filter(key=>PICK.includes(key)).length;
  assert.ok(picks>=3);
  assert.equal(Object.values(game.relics).reduce((sum,n)=>sum+n,0),picks);
  assert.ok(game.kills>=12);
  assert.ok(game.ow.buildings.length>=5);
  assert.ok(game.ow.buildings.filter(b=>hasSynergy(game.ow,b.x,b.y,b.type)).length>=4);
  assert.equal(realmBonuses(game).sunlit,true);
  assert.equal(realmBonuses(game).ember,true);
  assert.ok(game.level>=7);
  assert.ok(game.coinsTaken>0);
  assert.ok(game.hp>0);
  const replay=create();
  for(const k of inputs) tick(replay,k);
  assert.deepEqual(replay,game);
});

test('Ignoring the Slop King’s announced attacks loses and revives safely to the Overworld',()=>{
  const {inputs}=play(),g=create();
  for(const k of inputs){
    tick(g,k);
    if(g.battle&&g.stage===2)break;
  }
  assert.equal(g.stage,2);
  for(let i=0;i<1500&&!g.over;i++)tick(g,ATTACK);
  assert.equal(g.over,'lost');
  const end=structuredClone(g);
  tick(g,JUMP|RIGHT);
  assert.deepEqual(g,end);
  tick(g,REVIVE);
  assert.equal(g.over,'');
  assert.equal(g.view,'overworld');
  assert.equal(g.cleared,2);
  assert.equal(g.battle,null);
  assert.equal(g.hp,maxHP(g));
  assert.deepEqual(g.ranks,end.ranks);
  assert.equal(g.gold,end.gold);
  assert.equal(g.level,end.level);
  assert.equal(g.ow.buildings.length,end.ow.buildings.length);
});

test('A fall costs 20 HP and respawns the raider. A held jump goes higher.',()=>{
  const g=create();
  tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y));
  tick(g,OW_DESCEND);
  for(let i=0;i<80;i++)tick(g,RIGHT);
  tick(g,NOVA);
  for(let i=0;i<40;i++)tick(g,0);
  assert.equal(g.battle,null);
  for(let i=0;i<80&&g.p.x<309;i++)tick(g,RIGHT);
  for(let i=0;i<30;i++)tick(g,0);
  assert.equal(g.hp,80);
  assert.equal(g.p.y,216);
  const high=create(),low=create();
  for(const x of [high,low]){
    tick(x,OW_SELECT_BASE+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y));
    tick(x,OW_DESCEND);
  }
  for(let i=0;i<26;i++){
    tick(high,JUMP);
    tick(low,i<3?JUMP:0);
  }
  assert.ok(high.p.y+30<low.p.y);
});

test('Forge upgrades extend the greatsword in raids and on the map, and attacks reach the foe on impact',()=>{
  // Measure the lit face of the blade in the actual game frames.
  const steel=color('8effff');
  function reach(renderer,g){
    const {w,data}=renderer.draw({mode:'play',g,t:0,particles:[],best:0});
    let right=-1;
    for(let i=0;i<data.length;i++)if(data[i]===steel)right=Math.max(right,i%w);
    return right;
  }
  const g=create(),r=new Renderer(512,288);
  tick(g,OW_SELECT_BASE+tileIndex(0,3));
  tick(g,OW_BUILD[1]);
  const map=structuredClone(g);
  tick(g,OW_SELECT_BASE+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y));
  tick(g,OW_DESCEND);
  let raid=g.p.x+25,preview=0;
  for(let rank=0;rank<=5;rank++){
    if(rank){
      map.gold=200;
      tick(map,OW_SELECT_BASE+tileIndex(0,3));
      tick(map,OW_UPGRADE);
      assert.equal(map.ranks[1],rank);
      g.ranks=[...map.ranks];
    }
    tick(map,OW_SELECT_BASE+tileIndex(0,3));
    const next=reach(r,g),shown=reach(r,map);
    assert.ok(next>raid&&shown>preview,'blade grows at rank '+rank);
    assert.equal(r.buttons.some(b=>b.id==='upgrade'),rank<5);
    raid=next;preview=shown;
    if(rank!==0&&rank!==5)continue;
    const fight=structuredClone(g);
    for(let i=0;i<100;i++)tick(fight,RIGHT);
    const before=foe(fight).hp,amount=potency(fight,ATTACK);
    tick(fight,ATTACK);
    for(let i=2;i<impactFrame;i+=2)tick(fight,0);
    assert.equal(foe(fight).hp,before);
    tick(fight,0);
    assert.equal(foe(fight).hp,Math.max(0,before-amount));
    for(const [w,h] of [[320,288],[320,680],[512,288],[838,288]]){
      const target=w/2+Math.min(w*.252,160);
      assert.ok(Math.abs(reach(new Renderer(w,h),fight)-target)<5,'missed foe at '+w+'x'+h);
    }
  }
});

test('Render overworld, skirmishes, battle menus, and overlays with opaque pixels and controls in bounds',()=>{
  // Keep a build that needs all five moves, including Heal, for frame coverage.
  const seed=29;
  const {game,inputs}=play(seed);
  const states=[];
  const g=create(seed);
  for(const key of inputs){
    tick(g,key);
    const b=g.battle;
    if(g.view==='overworld'&&g.ow.fxTimer===34&&!states.some(s=>s.name==='ow_fx')){
      states.push({name:'ow_fx',mode:'play',g:structuredClone(g)});
    }
    if(g.view==='raid'&&g.stage===3&&!b&&!states.some(s=>s.name==='skirmish')){
      states.push({name:'skirmish',mode:'play',g:structuredClone(g)});
    }
    if(!b)continue;
    const choosing=b.phase==='choose';
    const name=choosing?'choice'+g.stage:
      b.timer===18?b.phase+(b.phase==='hero'?b.command:b.intent.name):'';
    if(name&&!states.some(state=>state.name===name)){
      states.push({name,mode:'play',g:structuredClone(g)});
    }
  }
  // Overworld selection variants: Plains, Sanctuary, Lair, Locked Citadel, Enemy Unit, Building
  for(const [label,tx,ty] of [['ow_plains',1,1],['ow_keep',SANCTUARY.x,SANCTUARY.y],
    ['ow_lair',LAIR_DEFS[0].x,LAIR_DEFS[0].y],['ow_citadel',LAIR_DEFS[2].x,LAIR_DEFS[2].y],
    ['ow_unit',3,2]]){
    const s=create();
    tick(s,OW_SELECT_BASE+tileIndex(tx,ty));
    states.push({name:label,mode:'play',g:s});
  }
  const built=create();
  tick(built,OW_SELECT_BASE+tileIndex(1,1));
  tick(built,OW_BUILD[0]);
  states.push({name:'ow_building',mode:'play',g:built});

  for(const k of [ATTACK,DEFEND,NOVA,HEAL,FIREBALL])assert.ok(states.some(s=>s.name==='hero'+k));
  assert.ok(states.some(s=>s.name==='enemyCataclysm'));
  states.push({...states.find(s=>s.name==='choice0'),magic:true,slot:2});
  for(const mode of ['title','play','details','paused','lost','won']){
    states.push({mode,g:mode==='won'?game:create()});
  }
  // Paused during raid (shows the way out)
  const raidPaused=create();
  tick(raidPaused,OW_SELECT_BASE+tileIndex(LAIR_DEFS[0].x,LAIR_DEFS[0].y));
  tick(raidPaused,OW_DESCEND);
  states.push({name:'raid_paused',mode:'paused',g:raidPaused});

  for(const [w,h] of [[320,680],[320,288],[384,288],[512,288],[838,288]]){
    const r=new Renderer(w,h);
    for(const state of states){
      const a=r.draw({t:80,touch:w<400,particles:[],best:5,full:true,...state});
      assert.ok(a.data.every(px=>px>>>24===255),'non-opaque pixel in '+state.name+' '+state.mode+' '+w+'x'+h);
      for(const {id,area:[x,y,bw,bh]} of r.buttons){
        assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h,
          'button out of bounds: '+id+' ['+[x,y,bw,bh]+'] in '+w+'x'+h+' ('+(state.name||state.mode)+')');
      }
      if(state.magic)assert.ok(r.buttons.some(button=>button.id==='back'));
    }
  }
});

test('HTTP and ballot contract including authenticated, ordered, verified grants', async t=>{
  // Exercise the real request handler without opening a listening socket.
  const calls=[];
  const auth={player_id:'player',name:'Test',token:'session'};
  let now=1000,server,goalReady,cooldown=false;
  const startup=new Promise(resolve=>goalReady=resolve);
  const tokenFile=new URL('../run.sh',import.meta.url);
  const token=(await readFile(tokenFile,'utf8')).trim();
  process.env.SLOP_INTERNAL_TOKEN_FILE=tokenFile.pathname;
  process.env.SLOP_PLATFORM_URL='http://platform';
  process.env.HOST='127.0.0.1';
  process.env.PORT='8092';
  t.mock.method(Date,'now',()=>now);
  t.mock.method(Server.prototype,'listen',function(port,host,ready){
    server=this;
    assert.equal(port,8092);
    assert.equal(host,'127.0.0.1');
    this.address=()=>({port});
    ready();
    return this;
  });
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const path=url.slice('http://platform/internal/'.length);
    const body=options.body&&JSON.parse(options.body);
    calls.push({path,body,options});
    if(path==='game/goal')goalReady();
    if(path==='auth/ensure')return Response.json({auth,progress:{votes:0}});
    if(path.startsWith('game/grant-'))return Response.json({granted:!cooldown,progress:{votes:1}});
    if(path.startsWith('player/'))return Response.json({found:true,progress:{votes:0}});
    return Response.json({ok:true});
  });
  await import('../server.mjs');
  await startup;
  assert.match(calls[0].body.goal,/Vote.*Idea/);
  function request(url,body){
    const req=Readable.from(body?[JSON.stringify(body)]:[]);
    Object.assign(req,{method:body?'POST':'GET',url,headers:{'content-type':'application/json'}});
    return new Promise(resolve=>{
      let status,headers;
      server.emit('request',req,{
        setHeader(){},writeHead(s,h){status=s;headers=h;},
        end(data){resolve({status,data:headers['Content-Type']==='application/json'?JSON.parse(data):data.toString()});}
      });
    });
  }
  assert.deepEqual(await request('/health'),{status:200,data:{status:'ok',online_players:0}});
  assert.match((await request('/')).data,/src=".\/app.mjs"/);
  for(const file of ['app','world','map','overworld','render','art','pixels','voxels','island','night','battle','chest','relics','relic-art','ui','details'])assert.equal((await request('/'+file+'.mjs')).status,200);
  assert.equal((await request('/server.mjs')).status,404);
  const {data}=await request('/api/start',auth);
  assert.ok(Number.isInteger(data.seed)&&data.seed>=0&&data.seed<=0xffffffff);
  assert.deepEqual(data.auth,auth);
  assert.deepEqual(calls[1].body,auth);
  assert.equal((await request('/health')).data.online_players,1);
  const {key}=data;
  const input=(inputs,frame=0)=>request('/api/input',{frame,inputs,key});
  assert.equal((await input([32769])).status,400);
  assert.equal((await input([1],3)).status,409);
  const {inputs}=play(data.seed);
  assert.equal((await input(inputs.slice(0,1000))).status,409);
  assert.equal((await input(Array(3601).fill(0))).status,400);
  async function replayRaid(key,inputs){
    const rewards=[];
    let progress;
    for(let frame=0;frame<inputs.length;frame+=120){
      now+=2000;
      const batch=inputs.slice(frame,frame+120);
      const result=await request('/api/input',{frame,inputs:batch,key});
      assert.equal(result.status,200);
      assert.equal(result.data.frame,frame+batch.length);
      rewards.push(...result.data.rewards);
      if(result.data.progress)progress=result.data.progress;
    }
    return {rewards,progress};
  }
  const result=await replayRaid(key,inputs);
  assert.deepEqual(result.rewards,['Vote','Idea']);
  assert.equal((await input(inputs.slice(0,120))).status,409);
  assert.equal((await request('/health')).data.online_players,0);
  assert.deepEqual(calls.filter(c=>c.path==='game/goal-progress').map(c=>c.body.current),[0,1,2,3]);
  assert.deepEqual(calls.filter(c=>c.path.includes('grant-')).map(c=>c.body),[
    {player_id:'player',reason:'stage_clear'},{player_id:'player',reason:'boss_kill'}
  ]);
  cooldown=true;
  const again=await request('/api/start',auth);
  now+=60000;
  assert.equal((await input([RIGHT])).status,401);
  const replay=await replayRaid(again.data.key,play(again.data.seed).inputs);
  assert.deepEqual(replay.rewards,[]);
  assert.deepEqual(replay.progress,{votes:1});
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
});
