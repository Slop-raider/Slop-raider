import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Renderer } from '../public/render.mjs';
import {create,tick,RIGHT,JUMP,ATTACK,DEFEND,NOVA,HEAL,FIREBALL,CONTINUE,BUY,REVIVE,levels,cost,foe,maxHP,intent,potency} from '../public/world.mjs';
function command(g){
  const e=foe(g);
  if(e.hp<=potency(g,ATTACK))return ATTACK;
  if(e.hp<=potency(g,FIREBALL)&&g.mp>=8)return FIREBALL;
  if(e.hp<=potency(g,NOVA)&&g.mp>=22)return NOVA;
  if(intent(g).heavy)return DEFEND;
  if(g.hp<=maxHP(g)*.52&&g.mp>=10)return HEAL;
  if(g.mp>=(g.stage===2?34:22))return NOVA;
  if(g.mp>=8&&g.stage!==2)return FIREBALL;
  return ATTACK;
}
function play(){
  const game=create(), inputs=[];
  while(!game.over && inputs.length<12000){
    const {p,stage,last,battle:b}=game;
    let k=0;
    if(b){
      if(b.phase==='victory')k=CONTINUE;
      if(b.phase==='choose')k=command(game);
    }else if(!game.wait){
      const stat=[1,2,0].find(i=>game.stats[i]<5&&game.gold>=cost(game,i));
      if(stat!=null)k=BUY[stat];
      else{
        k=RIGHT;
        if(p.floor>=0){
          const [x,,w]=levels[stage][p.floor];
          if(p.x>x+w-24) k|=JUMP;
        }else k|=last&JUMP;
      }
    }
    inputs.push(k);
    tick(game,k);
  }
  return {game,inputs};
}

test('A complete raid can be won with ordinary player inputs and replayed exactly',()=>{
  const {game,inputs}=play();
  assert.equal(game.over,'won');
  assert.equal(game.cleared,3);
  assert.equal(game.kills,12);
  assert.ok(game.battle.turn>20);
  assert.ok(game.level>=7);
  assert.ok(game.coinsTaken>0);
  assert.ok(game.hp>0);
  const replay=create();
  for(const k of inputs) tick(replay,k);
  assert.deepEqual(replay,game);
});

test('A raid that ignores the King’s announced attacks loses and can retry the boss',()=>{
  const {inputs}=play(),g=create();
  for(const k of inputs){
    tick(g,k);
    if(g.battle&&g.stage===2)break;
  }
  for(let i=0;i<1000&&!g.over;i++)tick(g,ATTACK);
  assert.equal(g.over,'lost');
  assert.ok(foe(g).hp>foe(g).max/2);
  const end=structuredClone(g);
  tick(g,JUMP|RIGHT);
  assert.deepEqual(g,end);
  tick(g,REVIVE);
  assert.equal(g.over,'');
  assert.equal(g.cleared,2);
  assert.equal(g.stage,2);
  assert.equal(g.battle,null);
  assert.equal(g.hp,maxHP(g));
  assert.deepEqual(g.stats,end.stats);
  assert.equal(g.gold,end.gold);
  assert.equal(g.level,end.level);
});

test('A fall costs 20 HP and respawns the raider. A held jump goes higher.',()=>{
  const g=create();
  for(let i=0;i<80;i++)tick(g,RIGHT);
  tick(g,NOVA);
  for(let i=0;i<40;i++)tick(g,0);
  tick(g,CONTINUE);
  for(let i=0;i<80&&g.p.x<309;i++)tick(g,RIGHT);
  for(let i=0;i<30;i++)tick(g,0);
  assert.equal(g.hp,80);
  assert.equal(g.p.y,216);
  const high=create(),low=create();
  for(let i=0;i<26;i++){
    tick(high,JUMP);
    tick(low,i<3?JUMP:0);
  }
  assert.ok(high.p.y+30<low.p.y);
});

test('Render screens, battle menus and effects with opaque pixels and controls in bounds',()=>{
  const {game,inputs}=play();
  const states=[];
  const g=create();
  for(const key of inputs){
    tick(g,key);
    const b=g.battle;
    if(!b)continue;
    const choosing=b.phase==='choose';
    const name=choosing?'choice'+g.stage:b.phase==='victory'?'victory':
      b.timer===18?b.phase+(b.phase==='hero'?b.command:b.intent.name):'';
    if(name&&!states.some(state=>state.name===name)){
      states.push({name,mode:'play',g:structuredClone(g)});
    }
  }
  for(const k of [ATTACK,DEFEND,NOVA,HEAL,FIREBALL])assert.ok(states.some(s=>s.name==='hero'+k));
  assert.ok(states.some(s=>s.name==='enemyCataclysm'));
  states.push({...states.find(s=>s.name==='choice0'),magic:true,cursor:2});
  for(const mode of ['title','play','shop','guide','paused','lost','won']){
    states.push({mode,g:mode==='won'?game:create()});
  }
  for(const [w,h] of [[320,680],[320,288],[384,288],[512,288],[838,288]]){
    const r=new Renderer(w,h);
    for(const state of states){
      const a=r.draw({t:80,touch:w<400,particles:[],best:5,full:true,...state});
      assert.ok(a.data.every(px=>px>>>24===255));
      for(const {area:[x,y,bw,bh]} of r.buttons)assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h);
      if(state.magic)assert.ok(r.buttons.some(button=>button.label==='Back'));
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
  for(const file of ['app','world','render','art','night','battle'])assert.equal((await request('/'+file+'.mjs')).status,200);
  assert.equal((await request('/server.mjs')).status,404);
  const {data}=await request('/api/start',auth);
  assert.deepEqual(data.auth,auth);
  assert.deepEqual(calls[1].body,auth);
  assert.equal((await request('/health')).data.online_players,1);
  const {key}=data;
  const input=(inputs,frame=0)=>request('/api/input',{frame,inputs,key});
  assert.equal((await input([32769])).status,400);
  assert.equal((await input([1],3)).status,409);
  const {inputs}=play();
  assert.equal((await input(inputs.slice(0,1000))).status,409);
  assert.equal((await input(inputs)).status,400);
  async function replayRaid(key){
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
  const result=await replayRaid(key);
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
  const replay=await replayRaid(again.data.key);
  assert.deepEqual(replay.rewards,[]);
  assert.deepEqual(replay.progress,{votes:1});
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
});
