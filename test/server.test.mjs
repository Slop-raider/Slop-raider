import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as path} from 'node:path';
import {once} from 'node:events';
import {Server} from 'node:http';
import {SAMPLES} from '../public/doodles.mjs';
import {LINES} from '../public/legs.mjs';

const sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function until(check,ms=8000){
  const end=performance.now()+ms;
  while(!check()){assert.ok(performance.now()<end,'waited too long for '+check);await sleep(5);}
}
// The real server on a real port, with a pretend platform.
test('HTTP, sockets and the ballot contract, with rewards for what the server saw',async t=>{
  const calls=[];
  let down=false,server,ready;
  const startup=new Promise(done=>ready=done),folder=await mkdtemp(path(tmpdir(),'slop-')),tokenFile=path(folder,'token'),token='internal-token',file=path(folder,'book','doodles.json');
  t.after(()=>rm(folder,{recursive:true}));
  await writeFile(tokenFile,token+'\n');
  Object.assign(process.env,{SLOP_INTERNAL_TOKEN_FILE:tokenFile,SLOP_DOODLES_FILE:file,SLOP_PLATFORM_URL:'http://platform',HOST:'127.0.0.1',PORT:'0'});
  t.mock.method(console,'log',()=>{});t.mock.method(console,'warn',()=>{});
  const failed=t.mock.method(console,'error',()=>{}),listen=Server.prototype.listen,web=globalThis.fetch;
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
  assert.equal(calls[0].body.goal,'Finish a race → Vote · Win a race → Idea');
  const get=async(path,options)=>{const res=await web(site+path,options);return {status:res.status,type:res.headers.get('content-type'),text:await res.text()};};
  assert.deepEqual(JSON.parse((await get('/health')).text),{status:'ok',online_players:0});
  // Every module that a page would load is served and preloaded, and nothing else is.
  const index=(await get('/')).text;
  assert.match(index,/src=".\/app.mjs"/);
  for(const file of await readdir(new URL('../public/',import.meta.url))){
    const res=await get('/'+file);
    assert.equal(res.status,200,file);assert.match(res.type,file.endsWith('.mjs')?/javascript/:/html/);
    if(file.endsWith('.mjs'))assert.ok(index.includes('"./'+file+'"'),file+' is not preloaded');
    for(const [,name] of res.text.matchAll(/from '\.\/([\w-]+\.mjs)'/g))assert.equal((await get('/'+name)).status,200,name);
    assert.doesNotMatch(res.text,/from '\.\.|from 'node:/,file+' only needs what a browser has');
  }
  const first=await web(site+'/app.mjs'),tag=first.headers.get('etag');await first.text();
  assert.equal((await web(site+'/app.mjs',{headers:{'If-None-Match':tag}})).status,304);
  for(const path of ['/server.mjs','/book.mjs','/%2e%2e/server.mjs','/nope','/ws'])assert.equal((await get(path)).status,404);

  async function join(name,play=true){
    const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws'),me={ws,name,got:[],news:0,closed:null};
    lines.push(me);
    me.say=m=>{if(ws.readyState===1)ws.send(JSON.stringify(m));};
    me.of=type=>me.got.filter(m=>m.t===type);
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(Array.isArray(m))me.news++;else me.got.push(m);};
    ws.onclose=e=>{me.closed=e.code;};
    await once(ws,'open');
    me.say({t:'hello',auth:{player_id:name.toLowerCase(),token:'old',name}});
    if(play)me.say({t:'go',d:SAMPLES[1].d});
    return me;
  }
  const guest=name=>[...hall.rooms].flatMap(r=>[...r.guests]).find(s=>s.name===name);
  const [ann,bob,cy]=await Promise.all(['Ann','Bob','Cy'].map(n=>join(n))),fan=await join('Fan',false);
  await until(()=>[ann,bob,cy].every(me=>me.of('race').length&&me.of('auth').length&&me.news>3));
  assert.deepEqual(cy.of('auth')[0].auth,{player_id:'cy',token:'session',name:'Cy'});
  assert.equal(hall.rooms.size,1);assert.equal(fan.news,0);
  assert.equal(JSON.parse((await get('/health')).text).online_players,3);
  // Lines reach everybody.
  ann.say({t:'legs',p:LINES.wheel()});
  await until(()=>bob.of('legs').some(m=>m.id===guest('ANN').racer.id));
  // The same player in a new tab takes over from the old one.
  const tab=await join('Cy',false);
  await until(()=>cy.closed!==null);
  assert.equal(cy.closed,4001);assert.equal(tab.closed,null);
  // Renames come from the platform, with its token only.
  const rename=(body,key=token)=>get('/internal/rename',{method:'POST',headers:{'X-Internal-Token':key},body:JSON.stringify(body)});
  assert.equal((await rename({player_id:'bob',name:'Eve'},'wrong')).status,403);
  assert.equal((await rename({player_id:7})).status,400);
  assert.equal((await rename({player_id:'bob',name:'Eve'})).status,200);
  await until(()=>ann.of('name').some(m=>m.name==='EVE'));
  // Rewards: a vote for the finish, an idea for the win. Bob has just had his.
  const room=[...hall.rooms][0];
  await until(()=>room.phase==='race');
  for(const [i,name] of ['ANN','EVE'].entries()){guest(name).racer.runner.x=room.track.finish+1;await until(()=>guest(name).racer.done);assert.equal(guest(name).racer.place,i+1);}
  await until(()=>ann.of('reward').some(m=>m.rewards.length)&&bob.of('reward').some(m=>m.progress.votes));
  const grants=id=>calls.filter(c=>c.body?.player_id===id&&c.path.includes('grant-')).map(c=>[c.path,c.body.reason]);
  assert.deepEqual(ann.of('reward').flatMap(m=>m.rewards),['Vote','Idea']);
  assert.deepEqual(bob.of('reward').flatMap(m=>m.rewards),[]);
  assert.deepEqual(grants('ann'),[['game/grant-vote','race_finished'],['game/grant-proposal','race_won']]);
  assert.deepEqual(grants('bob'),[['game/grant-vote','race_finished']]);
  for(const c of calls.filter(c=>c.path==='game/goal-progress'))assert.ok(c.body.label&&c.body.current<=c.body.target);
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));
  // Their drawings are kept in a file outside the game.
  let kept='';
  for(let i=0;i<300&&!kept.includes('EVE');i++){await sleep(20);kept=await readFile(file,'utf8').catch(()=>'');}
  assert.deepEqual(JSON.parse(kept).doodles.map(d=>d.n),['ANN','EVE']);
  // Too much at once is not welcome, and nonsense is hung up on. It hurts nobody else.
  const pest=await join('Pest',false);
  for(let i=0;i<60;i++)pest.say({t:'leave'});
  await until(()=>pest.closed!==null);
  const upgrade='GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n';
  await Promise.all([[1,2,3,4],[129,5,1,2,3,4,5],[129,255,0,0,0,0,255,255,255,255],[129,131,0,0,0,0,123,123,123]].map(async bytes=>{
    const raw=net.connect(port,'127.0.0.1');
    let text='';
    raw.on('data',d=>text+=d.toString('latin1'));raw.on('error',()=>{});raw.write(upgrade);
    await until(()=>text.includes('s3pPLMBiTxaQ9kYGzzhZRbK+xOo='));
    raw.write(Buffer.from(bytes));
    await Promise.race([once(raw,'close'),sleep(2000).then(()=>assert.fail('still open'))]);
  }));
  // Without the platform there is still a game, just no rewards.
  down=true;
  const zed=await join('Zed');
  await until(()=>zed.of('race').length&&zed.of('guest').length);
  assert.equal(guest('ZED').racer.name,'ZED');
  assert.equal(failed.mock.callCount(),0);
});
