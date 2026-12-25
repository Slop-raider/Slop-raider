import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {Server} from 'node:http';
import {create,tick,HOUSE} from '../public/world.mjs';
import {pilot} from '../public/pilot.mjs';

// Inputs of a whole run that eats the King on this seed.
function perform(seed){
  for(const pace of [6,8,10,12,14,16,18]){
    const g=create(seed),steer=pilot({pace}),inputs=[];
    while(!g.over){const k=steer(g);inputs.push(k);tick(g,k);}
    if(g.kingEaten)return inputs;
  }
  assert.fail('no winning run on seed '+seed);
}
test('HTTP and ballot contract, with rewards only for replayed runs',async t=>{
  // Exercise the real request handler without opening a listening socket.
  const calls=[],auth={player_id:'player',name:'Test',token:'session'};
  let now=1000,server,ready,cooldown=false;
  const startup=new Promise(done=>ready=done),tokenFile=new URL('../run.sh',import.meta.url);
  const token=(await readFile(tokenFile,'utf8')).trim();
  Object.assign(process.env,{SLOP_INTERNAL_TOKEN_FILE:tokenFile.pathname,SLOP_PLATFORM_URL:'http://platform',HOST:'127.0.0.1',PORT:'8092'});
  t.mock.method(Date,'now',()=>now);
  t.mock.method(console,'log',()=>{});
  t.mock.method(Server.prototype,'listen',function(port,host,listening){
    server=this;
    assert.deepEqual([port,host],[8092,'127.0.0.1']);
    this.address=()=>({port});
    listening();
    return this;
  });
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const path=url.slice('http://platform/internal/'.length),body=options.body&&JSON.parse(options.body);
    calls.push({path,body,options});
    if(path==='game/goal')ready();
    if(path==='auth/ensure')return Response.json({auth,progress:{votes:0}});
    if(path.startsWith('game/grant-'))return Response.json({granted:!cooldown,progress:{votes:1}});
    if(path.startsWith('player/'))return Response.json({found:true,progress:{votes:0}});
    return Response.json({ok:true});
  });
  await import('../server.mjs');
  await startup;
  assert.equal(calls[0].body.goal,'Grow to house size → Vote · Eat the Slop King → Idea');
  function request(url,body,type='application/json'){
    const req=Readable.from(body?[JSON.stringify(body)]:[]);
    Object.assign(req,{method:body?'POST':'GET',url,headers:{'content-type':type}});
    return new Promise(done=>{
      let status,headers;
      server.emit('request',req,{
        setHeader(){},writeHead(s,h){status=s;headers=h;},
        end(data){done({status,type:headers['Content-Type'],data:headers['Content-Type']==='application/json'?JSON.parse(data):String(data)});}
      });
    });
  }
  assert.deepEqual((await request('/health')).data,{status:'ok',online_players:0});
  assert.match((await request('/')).data,/src=".\/app.mjs"/);
  // Every module that a page would load is served, and nothing else.
  for(const file of await readdir(new URL('../public/',import.meta.url))){
    const res=await request('/'+file);
    assert.equal(res.status,200,file);
    assert.match(res.type,file.endsWith('.mjs')?/javascript/:/html/);
    for(const [,name] of res.data.matchAll(/from '\.\/([\w-]+\.mjs)'/g))assert.equal((await request('/'+name)).status,200,name);
  }
  for(const path of ['/server.mjs','/../server.mjs','/nope'])assert.equal((await request(path)).status,404);
  assert.equal((await request('/api/start',auth,'text/plain')).status,415);
  assert.equal((await request('/api/start',{player_id:7})).status,400);

  const {data}=await request('/api/start',auth);
  assert.ok(Number.isInteger(data.seed)&&data.seed>=0&&data.seed<=0xffffffff);
  assert.deepEqual(data.auth,auth);
  assert.equal((await request('/health')).data.online_players,1);
  const input=(inputs,frame=0,key=data.key)=>request('/api/input',{frame,inputs,key});
  assert.equal((await input([65])).status,400);
  assert.equal((await input(['1'])).status,400);
  assert.equal((await input(Array(3601).fill(0))).status,400);
  assert.equal((await input([1],3)).status,409);
  assert.equal((await input([1],0,'wrong')).status,401);
  assert.equal((await input(Array(1000).fill(1))).status,409,'faster than time itself');

  async function replay({key,seed}){
    const inputs=perform(seed),rewards=[];
    let progress;
    for(let frame=0;frame<inputs.length;frame+=120){
      now+=2000;
      const batch=inputs.slice(frame,frame+120),res=await input(batch,frame,key);
      assert.equal(res.status,200);
      assert.equal(res.data.frame,frame+batch.length);
      rewards.push(...res.data.rewards);
      progress=res.data.progress??progress;
    }
    return {rewards,progress,inputs};
  }
  calls.length=0;
  const first=await replay(data);
  assert.deepEqual(first.rewards,['Vote','Idea']);
  assert.equal((await input(first.inputs.slice(0,120))).status,409,'no replaying');
  assert.equal((await request('/health')).data.online_players,0);
  assert.deepEqual(calls.filter(c=>c.path.includes('grant-')).map(c=>[c.path,c.body]),[
    ['game/grant-vote',{player_id:'player',reason:'house_size'}],['game/grant-proposal',{player_id:'player',reason:'boss_kill'}]
  ]);
  const progress=calls.filter(c=>c.path==='game/goal-progress').map(c=>c.body);
  assert.deepEqual(progress.map(p=>p.current),[1,2,3,4,5,6,7]);
  assert.ok(progress.every(p=>p.current<=p.target&&p.label));
  assert.equal(progress[3].target,HOUSE);

  cooldown=true;
  now+=1000;
  const again=(await request('/api/start',auth)).data;
  assert.equal((await input([1])).status,401,'an old session ends when a new one starts');
  const second=await replay(again);
  assert.deepEqual(second.rewards,[]);
  assert.deepEqual(second.progress,{votes:1});
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
});
