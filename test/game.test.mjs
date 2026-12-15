import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import { create,tick,LEFT,RIGHT,JUMP,HIT,levels,BUY,CAST,SELECT,HEAVY,cost } from '../public/world.mjs';
import { Renderer } from '../public/render.mjs';

function play(){
  const game=create(), inputs=[];
  while(!game.over && inputs.length<4000){
    const {p,stage,last}=game;
    let k=HIT;
    if(stage===2){
      const dx=game.enemies[0].x-p.x;
      if(Math.abs(dx)>20) k|=dx>0?RIGHT:LEFT;
    }else{
      k|=RIGHT;
      if(p.floor>=0){
        const [x,,w]=levels[stage][p.floor];
        if(p.x>x+w-24) k|=JUMP;
      } else k|=last&JUMP;
    }
    if(!game.wait){
      if(game.hp<=60&&p.mana>=35&&!p.attack&&!p.cast) k|=CAST|SELECT[0];
      else if(game.stats[1]<3&&game.souls>=cost(game,1))k=BUY[1];
      else if(game.stats[2]<5&&game.souls>=cost(game,2))k=BUY[2];
      else if(stage===2){
        if(!p.buff&&p.mana>=40&&!p.attack&&!p.cast)k|=CAST|SELECT[2];
        else if(p.move===HIT)k=(k^HIT)|HEAVY;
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
  assert.ok(game.coinsTaken>0);
  assert.ok(game.hp>0);
  const replay=create();
  for(const k of inputs) tick(replay,k);
  assert.deepEqual(replay,game);
});

test('Idle movement eventually loses and inputs stop changing the result',()=>{
  const g=create();
  for(let i=0;i<2400;i++)tick(g,RIGHT);
  assert.equal(g.over,'lost');
  assert.equal(g.hp,0);
  const end=structuredClone(g);
  tick(g,JUMP|RIGHT);
  assert.deepEqual(g,end);
});

test('A fall costs 20 HP and respawns the raider. A held jump goes higher.',()=>{
  const g=create();
  g.p.x=309;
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

test('Render all screens at common viewport shapes with controls in bounds',()=>{
  const {game}=play();
  for(const [w,h] of [[320,680],[384,288],[512,288],[838,288]]){
    const r=new Renderer(w,h);
    for(const mode of ['title','play','shop','guide','paused','lost','won']){
      const a=r.draw({t:80,mode,g:mode==='won'?game:create(),touch:true,particles:[],best:5,full:true});
      assert.ok(a.data.every(px=>px>>>24===255));
      for(const {area:[x,y,bw,bh]} of r.buttons)assert.ok(x>=0&&y>=0&&x+bw<=w&&y+bh<=h);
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
  for(const file of ['app','world','render','art','night'])assert.equal((await request('/'+file+'.mjs')).status,200);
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
  assert.equal((await input(inputs)).status,409);
  now+=60000;
  const result=await input(inputs);
  assert.equal(result.status,200);
  assert.deepEqual(result.data.rewards,['Vote','Idea']);
  assert.equal((await input(inputs)).status,409);
  assert.equal((await request('/health')).data.online_players,0);
  assert.deepEqual(calls.filter(c=>c.path==='game/goal-progress').map(c=>c.body.current),[0,1,2,3]);
  assert.deepEqual(calls.filter(c=>c.path.includes('grant-')).map(c=>c.body),[
    {player_id:'player',reason:'stage_clear'},{player_id:'player',reason:'boss_kill'}
  ]);
  cooldown=true;
  const again=await request('/api/start',auth);
  now+=60000;
  assert.equal((await input([RIGHT])).status,401);
  const replay=await request('/api/input',{frame:0,inputs,key:again.data.key});
  assert.equal(replay.status,200);
  assert.deepEqual(replay.data.rewards,[]);
  assert.deepEqual(replay.data.progress,{votes:1});
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
});
