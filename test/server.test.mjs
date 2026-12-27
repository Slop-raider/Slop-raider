import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import {mkdtemp,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as path} from 'node:path';
import {once} from 'node:events';
import {Server} from 'node:http';
import {pilot} from '../public/pilot.mjs';
import {Round} from '../public/link.mjs';
import {HOUSE,KING,LIMIT} from '../public/world.mjs';

const sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function until(check,ms=8000){
  const end=performance.now()+ms;
  while(!check()){
    assert.ok(performance.now()<end,'waited too long for '+check);
    await sleep(5);
  }
}
// The real server on a real port, with a pretend platform and a clock that can run fast.
test('HTTP, sockets and the ballot contract, with rewards for what the server saw',async t=>{
  const calls=[],real=Date.now,begin=real(),zero=performance.now();
  let speed=1,base=0,from=0,down=false,server,ready;
  const elapsed=()=>performance.now()-zero,clock=()=>base+(elapsed()-from)*speed;
  const hurry=n=>{base=clock();from=elapsed();speed=n;};
  const startup=new Promise(done=>ready=done),folder=await mkdtemp(path(tmpdir(),'slop-')),tokenFile=path(folder,'token'),token='internal-token';
  t.after(()=>rm(folder,{recursive:true}));
  await writeFile(tokenFile,token+'\n');
  Object.assign(process.env,{SLOP_INTERNAL_TOKEN_FILE:tokenFile,SLOP_PLATFORM_URL:'http://platform',HOST:'127.0.0.1',PORT:'0'});
  t.mock.method(Date,'now',()=>begin+clock());
  t.mock.method(console,'log',()=>{});
  t.mock.method(console,'warn',()=>{});
  const listen=Server.prototype.listen,web=globalThis.fetch;
  t.mock.method(Server.prototype,'listen',function(...args){server=this;return listen.apply(this,args);});
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const path=url.slice('http://platform/internal/'.length),body=options.body&&JSON.parse(options.body);
    calls.push({path,body,options});
    if(path==='game/goal')ready();
    if(down)throw Error('down');
    if(path==='auth/ensure')return Response.json({auth:{player_id:body.player_id||'new',name:body.name||'Nobody',token:'session'},progress:{votes:0}});
    if(path.startsWith('game/grant-'))return Response.json({granted:!body.player_id.startsWith('bob'),progress:{votes:1}});
    if(path.startsWith('player/'))return Response.json({found:true,progress:{votes:0}});
    return Response.json({ok:true});
  });
  const {hall}=await import('../server.mjs');
  await startup;
  const {port}=server.address(),site='http://127.0.0.1:'+port;
  const lines=[];
  t.after(()=>{for(const l of lines)l.ws.close();server.close();server.closeAllConnections();});
  assert.equal(calls[0].body.goal,'Shoot and eat your way to house size after you join → Vote · Bite the Slop King → Idea');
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
  }
  for(const path of ['/server.mjs','/rooms.mjs','/%2e%2e/server.mjs','/nope','/ws'])assert.equal((await get(path)).status,404);

  // A player: the real client side of a round over a real socket.
  async function join(name,options={}){
    const ws=new WebSocket('ws://127.0.0.1:'+port+'/ws'),me={ws,name,got:[],round:null,ticks:0,closed:null};
    lines.push(me);
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      if(m.t==='start'){
        me.round=new Round(m,k=>{if(ws.readyState===1)ws.send(JSON.stringify(k));});
        me.began=clock();me.ticks=0;me.steer=pilot({pace:6,sight:11});
      }else if(m.b)me.round?.apply(m);
      else me.got.push(m);
    };
    ws.onclose=e=>{me.closed=e.code;};
    me.say=m=>ws.send(JSON.stringify(m));
    me.of=type=>me.got.filter(m=>m.t===type);
    me.step=()=>{
      if(!me.round||me.round.g.over||me.closed)return;
      for(const due=Math.floor((clock()-me.began)*.06);me.ticks<due;me.ticks++)me.round.step(me.steer(me.round.g));
    };
    await once(ws,'open');
    me.say({t:'hello',auth:{player_id:name.toLowerCase(),token:'old',name},...options});
    return me;
  }
  // Eight at once on real sockets. One hangs up, one goes silent, one talks nonsense.
  const eight=await Promise.all(Array.from({length:8},(_,i)=>join('P'+i)));
  for(const me of eight)me.say({t:'play'});
  await until(()=>eight.every(me=>me.round));
  await until(()=>eight.every(me=>me.of('auth').length));
  assert.deepEqual(eight[3].of('auth')[0].auth,{player_id:'p3',token:'session',name:'P3'});
  assert.equal((await online()).online_players,8);
  // Seats go by who came first, so look up how the first player sees another.
  const seat=i=>eight[0].round.g.blobs[eight[i].round.g.p.i];
  const runs=setInterval(()=>eight.forEach((me,i)=>i!==6&&me.step()),16);
  t.after(()=>clearInterval(runs));
  await sleep(1500);
  eight[7].ws.close();
  eight[5].say([1,LIMIT]);
  await until(()=>eight[5].closed!==null);
  await sleep(600);
  assert.equal(seat(7).kind,'computer');
  assert.ok(eight.slice(0,5).every(me=>!me.closed&&me.round.g.time>100&&me.round.pending.length<30));
  assert.equal((await online()).online_players,6);
  const [seen,self]=[seat(1),eight[1].round.g.p];
  assert.ok(Math.hypot(seen.x-self.x,seen.y-self.y)<6*self.r,'seen where it is');
  clearInterval(runs);
  // The same player in a new tab takes over from the old one.
  const tab=await join('P1');
  await until(()=>eight[1].closed!==null);
  assert.equal(eight[1].closed,4001);
  assert.equal(tab.closed,null);

  // Renames come from the platform, with its token only.
  const rename=(body,key=token)=>get('/internal/rename',{method:'POST',headers:{'X-Internal-Token':key},body:JSON.stringify(body)});
  assert.equal((await rename({player_id:'p2',name:'Eve'},'wrong')).status,403);
  assert.equal((await rename({player_id:7})).status,400);
  assert.equal((await rename({player_id:'p2',name:'Eve'})).status,200);
  await until(()=>seat(2).name==='EVE');
  for(const me of eight)me.ws.close();
  await sleep(50);

  // Nonsense on the line is hung up on, and hurts nobody else.
  const upgrade='GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n';
  for(const bytes of [[1,2,3,4],[129,5,1,2,3,4,5],[129,255,0,0,0,0,255,255,255,255],[129,131,0,0,0,0,123,123,123]]){
    const raw=net.connect(port,'127.0.0.1');
    let text='';
    raw.on('data',d=>text+=d.toString('latin1'));
    raw.on('error',()=>{});
    raw.write(upgrade);
    await until(()=>text.includes('s3pPLMBiTxaQ9kYGzzhZRbK+xOo='));
    raw.write(Buffer.from(bytes));
    await Promise.race([once(raw,'close'),sleep(2000).then(()=>assert.fail('still open'))]);
  }

  // The end of a round on a fast clock, for one player who can earn and one who has just done so.
  const pair=await Promise.all(['Ann','Bob'].map(name=>join(name)));
  for(const me of pair)me.say({t:'play'});
  hurry(6);
  // The first report comes with the login, so nobody may grow before that.
  await until(()=>pair.every(me=>me.round&&me.of('auth').length));
  assert.equal(hall.rooms.size,1);
  const [{g}]=hall.rooms;
  g.time=95*60;
  for(const p of g.blobs)if(p.kind==='player')Object.assign(p,{r:44,m:44*44});
  const end=performance.now()+40000;
  while(!pair.every(me=>me.round.g.over)){
    assert.ok(performance.now()<end,'the round takes too long');
    for(const me of pair)me.step();
    await sleep(1);
  }
  hurry(1);
  await sleep(80);
  for(const me of pair){
    const id=me.name.toLowerCase(),mine=calls.filter(c=>c.body?.player_id===id);
    assert.ok(me.round.g.p.bit,'a run that bites the King');
    assert.deepEqual(me.of('reward').flatMap(m=>m.rewards),id.startsWith('ann')?['Vote','Idea']:[]);
    assert.deepEqual(me.of('reward').at(-1).progress,{votes:1});
    assert.deepEqual(mine.filter(c=>c.path.includes('grant-')).map(c=>[c.path,c.body]),[
      ['game/grant-vote',{player_id:id,reason:'house_size'}],['game/grant-proposal',{player_id:id,reason:'boss_kill'}]]);
    const steps=mine.filter(c=>c.path==='game/goal-progress').map(c=>c.body);
    assert.deepEqual(steps.map(p=>p.current),steps.map(p=>p.current).toSorted((a,b)=>a-b));
    assert.ok(steps.every(p=>p.current<=p.target&&p.label));
    assert.equal(steps[0].target,HOUSE);
    assert.equal(steps.at(-1).current,KING);
  }
  assert.ok(calls.every(c=>c.options.headers['X-Internal-Token']===token));

  // Without the platform there is still a round, just no rewards.
  down=true;
  const guest=await join('Zed');
  guest.say({t:'play'});
  await until(()=>guest.round&&guest.of('guest').length);
  assert.equal(guest.round.g.p.name,'ZED');
});
