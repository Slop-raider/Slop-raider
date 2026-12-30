import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as path} from 'node:path';
import {once} from 'node:events';
import {Server} from 'node:http';
import {Island} from '../public/link.mjs';
import {at} from '../public/world.mjs';

const sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function until(check,ms=8000){
  const end=performance.now()+ms;
  while(!check()){
    assert.ok(performance.now()<end,'waited too long for '+check);
    await sleep(5);
  }
}
// The real server on a real port, with a pretend platform.
test('HTTP, sockets and the ballot contract, with rewards for what the server saw',async t=>{
  const calls=[];
  let down=false,server,ready;
  const startup=new Promise(done=>ready=done),folder=await mkdtemp(path(tmpdir(),'slop-')),tokenFile=path(folder,'token'),token='internal-token';
  t.after(()=>rm(folder,{recursive:true}));
  await writeFile(tokenFile,token+'\n');
  Object.assign(process.env,{SLOP_INTERNAL_TOKEN_FILE:tokenFile,SLOP_BOTTLES_FILE:path(folder,'sea','bottles.json'),SLOP_PLATFORM_URL:'http://platform',HOST:'127.0.0.1',PORT:'0'});
  t.mock.method(console,'log',()=>{});
  t.mock.method(console,'warn',()=>{});
  const failed=t.mock.method(console,'error',()=>{});
  const listen=Server.prototype.listen,web=globalThis.fetch;
  t.mock.method(Server.prototype,'listen',function(...args){server=this;return listen.apply(this,args);});
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const path=url.slice('http://platform/internal/'.length),body=options.body&&JSON.parse(options.body);
    calls.push({path,body,options});
    if(path==='game/goal')ready();
    if(down)throw Error('down');
    if(path==='auth/ensure')return Response.json({auth:{player_id:body.player_id||'new',name:body.name||'Nobody',token:'session'},progress:{votes:0}});
    if(path.startsWith('game/grant-'))return Response.json({granted:!body.player_id.startsWith('bob'),progress:{votes:1}});
    return Response.json({progress:{votes:0}});
  });
  const {hall}=await import('../server.mjs');
  await startup;
  const {port}=server.address(),site='http://127.0.0.1:'+port,lines=[];
  t.after(()=>{for(const l of lines)l.ws.close();server.close();server.closeAllConnections();});
  assert.equal(calls[0].body.goal,'Own 5% of the island → Vote · Loop the Slop King → Idea');
  const get=async(path,options)=>{const res=await web(site+path,options);return {status:res.status,type:res.headers.get('content-type'),text:await res.text()};};
  const online=async()=>JSON.parse((await get('/health')).text);
  assert.deepEqual(await online(),{status:'ok',online_players:0});
  assert.match((await get('/')).text,/src=".\/app.mjs"/);
  // Every module that a page would load is served, and nothing else.
  for(const file of await readdir(new URL('../public/',import.meta.url))){
    const res=await get('/'+file);
    assert.equal(res.status,200,file);
    assert.match(res.type,file.endsWith('.mjs')?/javascript/:/html/);
    for(const [,name] of res.text.matchAll(/from '\.\/([\w-]+\.mjs)'/g))assert.equal((await get('/'+name)).status,200,name);
    assert.doesNotMatch(res.text,/from '\.\.|from 'node:/,file+' only needs what a browser has');
  }
  // The page asks for all of them at once, and keeps what hasn't changed.
  const index=(await get('/')).text;
  for(const file of (await readdir(new URL('../public/',import.meta.url))).filter(f=>f.endsWith('.mjs')))assert.ok(index.includes('"./'+file+'"'),file+' is not preloaded');
  const first=await web(site+'/app.mjs'),tag=first.headers.get('etag');
  await first.text();
  assert.equal(first.headers.get('cache-control'),'no-cache');
  for(const [match,status] of [[tag,304],['W/'+tag,304],['"old", '+tag,304],['"old"',200]]){
    const res=await web(site+'/app.mjs',{headers:{'If-None-Match':match}});
    assert.equal(res.status,status,match);assert.equal((await res.text()).length>0,status===200);
  }
  assert.equal((await web(site+'/health')).headers.get('cache-control'),'no-store');
  for(const path of ['/server.mjs','/hall.mjs','/%2e%2e/server.mjs','/nope','/ws'])assert.equal((await get(path)).status,404);

  async function join(name,play=true){
    const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws'),me={ws,name,got:[],closed:null,ends:[]};
    lines.push(me);
    me.say=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};
    me.island=new Island(me.say);
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.t==='start'||m.t==='watch'||m.t==='sync')me.island.load(m);
      else if(m.t==='end'){me.ends.push(m);me.island.me=null;}
      else if(!m.t)me.island.apply(m);
      else me.got.push(m);
    };
    ws.onclose=e=>{me.closed=e.code;};
    me.of=type=>me.got.filter(m=>m.t===type);
    await once(ws,'open');
    me.say({t:'hello',auth:{player_id:name.toLowerCase(),token:'old',name}});
    me.say({t:play?'play':'watch',hat:3});
    return me;
  }
  const blob=name=>[...hall.arenas].flatMap(a=>a.people).find(s=>s.name===name)?.blob;
  // Four on one island and one who watches.
  const four=await Promise.all(['Ann','Bob','Cy','Dee'].map(n=>join(n))),fan=await join('Fan',false);
  await until(()=>[...four,fan].every(me=>me.island.owner&&me.of('auth').length));
  assert.deepEqual(four[2].of('auth')[0].auth,{player_id:'cy',token:'session',name:'Cy'});
  assert.equal(hall.arenas.size,1);
  assert.equal((await online()).online_players,4);
  for(const n of ['ANN','BOB','CY','DEE'])blob(n).spared=1e9;
  const walk=setInterval(()=>four.forEach(me=>me.island.step(1)),1000/30);
  t.after(()=>clearInterval(walk));
  await sleep(1200);
  assert.ok(four[0].island.pending.length<20&&fan.island.n>60);
  assert.equal([...fan.island.players.values()].filter(p=>!p.bot).length,4);
  assert.equal(fan.island.players.get(blob('ANN').id).hat,3);
  // Nonsense and hanging up.
  four[3].say([1.5,1]);
  await until(()=>four[3].closed!==null);
  await until(()=>hall.players===3);
  // The same player in a new tab takes over from the old one.
  const tab=await join('Cy',false);
  await until(()=>four[2].closed!==null);
  assert.equal(four[2].closed,4001);assert.equal(tab.closed,null);
  // Renames come from the platform, with its token only.
  const rename=(body,key=token)=>get('/internal/rename',{method:'POST',headers:{'X-Internal-Token':key},body:JSON.stringify(body)});
  assert.equal((await rename({player_id:'bob',name:'Eve'},'wrong')).status,403);
  assert.equal((await rename({player_id:7})).status,400);
  const {id}=blob('BOB');
  assert.equal((await rename({player_id:'bob',name:'Eve'})).status,200);
  await until(()=>fan.island.players.get(id)?.name==='EVE');

  // Rewards: land first, then the King. Each once in a life, and Bob has just had his.
  const {world}=[...hall.arenas][0];
  for(const [name,x] of [['ANN',40],['EVE',110]]){
    const p=blob(name);
    Object.assign(p,{x,y:75}); // Far apart, so that they don't share land.
    world.claim(p,world.disc(p.x,p.y,24),false);
    world.king={x:p.x,y:p.y,dir:0};
    world.owner[at(p.x,p.y)]=0;p.land--;
    world.claim(p,[at(p.x,p.y)],true);
  }
  await until(()=>['ann','bob'].every(id=>calls.some(c=>c.path==='game/grant-proposal'&&c.body.player_id===id)));
  await sleep(200);
  for(const [i,id] of ['ann','bob'].entries()){
    const mine=calls.filter(c=>c.body?.player_id===id);
    assert.deepEqual(four[i].of('reward').flatMap(m=>m.rewards),i?[]:['Vote','Idea']);
    assert.deepEqual(four[i].of('reward').at(-1).progress,{votes:1});
    assert.deepEqual(mine.filter(c=>c.path.includes('grant-')).map(c=>[c.path,c.body]),[
      ['game/grant-vote',{player_id:id,reason:'land_owned'}],['game/grant-proposal',{player_id:id,reason:'boss_loop'}]]);
    const steps=mine.filter(c=>c.path==='game/goal-progress').map(c=>c.body);
    assert.ok(steps.length<8&&steps.every(p=>p.current<=p.target&&p.label));
    assert.deepEqual([steps[0].current,steps[0].target],[0,5]);assert.deepEqual([steps.at(-1).current,steps.at(-1).target],[1,1]);
  }
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
  // The end of a life, and today's best.
  world.splat(blob('ANN'),blob('EVE'),'cut');
  await until(()=>four[0].ends.length);
  assert.equal(four[0].ends[0].by,'EVE');assert.equal(four[0].ends[0].kings,1);
  assert.equal(four[0].ends[0].best[0][0],'ANN');

  // A message for a stranger, kept in a file outside the game.
  four[0].say({t:'throw',w:[0,1,0]});four[0].say({t:'throw',w:[2,2,2]});four[0].say({t:'throw',w:[2,2,2]});
  await until(()=>four[0].of('thrown').length===2);
  const [no,yes]=four[0].of('thrown').map(m=>m.id);
  assert.equal(no,'','that was no sentence');assert.match(yes,/^[0-9a-f]{12}$/);
  assert.equal(hall.sea.bottles.size,1,'one for each life');
  hall.sea.open({},hall.sea.bottles.get(yes));
  four[0].say({t:'mail',mine:[yes],read:'nonsense'});
  await until(()=>four[0].of('mail').length);
  assert.deepEqual(four[0].of('mail')[0].news,[[yes,1,0,0,0]]);
  let kept='';
  for(let i=0;i<200&&!kept.includes('"n":1');i++){await sleep(20);kept=await readFile(process.env.SLOP_BOTTLES_FILE,'utf8').catch(()=>'');}
  assert.equal(JSON.parse(kept).bottles[0].id,yes);

  // Coming and going all the time is not welcome.
  const pest=await join('Pest',false);
  for(let i=0;i<40;i++)pest.say({t:'leave'});
  await until(()=>pest.closed!==null);
  // Nonsense on the line is hung up on, and hurts nobody else.
  const upgrade='GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n';
  await Promise.all([[1,2,3,4],[129,5,1,2,3,4,5],[129,255,0,0,0,0,255,255,255,255],[129,131,0,0,0,0,123,123,123]].map(async bytes=>{
    const raw=net.connect(port,'127.0.0.1');
    let text='';
    raw.on('data',d=>text+=d.toString('latin1'));
    raw.on('error',()=>{});
    raw.write(upgrade);
    await until(()=>text.includes('s3pPLMBiTxaQ9kYGzzhZRbK+xOo='));
    raw.write(Buffer.from(bytes));
    await Promise.race([once(raw,'close'),sleep(2000).then(()=>assert.fail('still open'))]);
  }));
  // Without the platform there is still a game, just no rewards.
  down=true;
  const guest=await join('Zed');
  await until(()=>guest.island.me&&guest.of('guest').length);
  assert.equal(guest.island.players.get(guest.island.you).name,'ZED');
  assert.equal(failed.mock.callCount(),0);
});
