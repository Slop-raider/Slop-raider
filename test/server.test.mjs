// In-memory transport exercises the HTTP, WebSocket and game contracts without
// opening any ports or connecting to a real ballot service.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {EventEmitter} from 'node:events';
import {Readable} from 'node:stream';
import {mkdtemp,readFile,writeFile,rm,readdir,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {openPage} from '../tools/fakedom.mjs';
import {day,replay,step,spread} from '../public/walk.mjs';

let server,time=1000;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn){
  for(let i=0;i<200;i++){
    if(fn())return;
    await wait(5);
  }
  assert.fail('Timed out waiting for '+fn);
}
function request(url,method='GET',body='',headers={}){
  return new Promise(resolve=>{
    const req=Object.assign(Readable.from([body]),{url,method,headers});
    const res={
      headers:{},setHeader(k,v){this.headers[k]=v;},
      writeHead(status){this.status=status;},
      end(text){resolve({status:this.status,headers:this.headers,text:text?.toString()});}
    };
    server.emit('request',req,res);
  });
}
class Client {
  readyState=0; got=[];
  constructor(url){
    assert.equal(url,'ws://localhost/ws');
    const stream=this.stream=new EventEmitter();
    stream.writable=true;
    stream.destroy=()=>{this.readyState=3;};
    stream.write=data=>{
      if(typeof data==='string'){assert.match(data,/^HTTP\/1.1 101/);return;}
      if(data[0]!==129)return;
      const msg=data.subarray(data[1]<126?2:4).toString();
      this.got.push(JSON.parse(msg));
      this.onmessage?.({data:msg});
    };
    server.emit('upgrade',{url:'/ws',method:'GET',headers:{
      'sec-websocket-key':'abcdefghijklmnopqrstuA==','sec-websocket-version':'13',upgrade:'websocket'}},stream);
    queueMicrotask(()=>{this.readyState=1;this.onopen?.();});
  }
  send(text){
    const data=Buffer.from(text),n=data.length;
    const mask=[11,39,190,88];
    const head=Buffer.from([129,...(n<126?[n|128]:[254,n>>8,n&255]),...mask]);
    for(let i=0;i<n;i++)data[i]^=mask[i%4];
    this.stream.emit('data',Buffer.concat([head,data]));
  }
  tell(m){this.send(JSON.stringify(m));}
  last(t){return this.got.findLast(m=>m.t===t);}
  close(){this.stream.emit('end');}
}
test('Wiggle Walk server and game client',async t=>{
  const dir=await mkdtemp(join(process.cwd(),'.test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const calls=[];
  process.env.SLOP_INTERNAL_TOKEN_FILE=join(dir,'token');
  process.env.SLOP_WIGGLE_FILE=join(dir,'daily');
  process.env.SLOP_PLATFORM_URL='http://platform';
  process.env.HOST='127.0.0.1';process.env.PORT='8181';
  await writeFile(join(dir,'token'),' secret \n');
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const path=url.split('/internal/')[1],body=JSON.parse(opts.body);
    calls.push({path,body,url,opts});
    const id=body.player_id;
    return Response.json(path==='auth/ensure'?
      {auth:{player_id:id,token:'tok-'+id,name:body.name},progress:{votes:0}}:
      {granted:true,progress:{last:path}});
  });
  t.mock.method(http.Server.prototype,'listen',function(port,host,ready){
    assert.equal(port,8181);assert.equal(host,'127.0.0.1');
    server=this;this.address=()=>({port});ready();
  });
  t.mock.method(performance,'now',()=>time);
  globalThis.WebSocket=Client;
  await import('../server.mjs');
  await until(()=>calls.some(c=>c.path==='game/goal'&&/Vote.*Idea/.test(c.body.goal)));
  await t.test('startup, asset paths, HTTP health and cache',async()=>{
    assert.ok((await stat('run.sh')).mode&0o111);
    assert.match(await readFile('run.sh','utf8'),/exec node server.mjs/);
    const health=await request('/health');
    assert.equal(health.status,200);
    assert.deepEqual(JSON.parse(health.text),{status:'ok',online_players:0});
    const html=(await request('/')).text;
    for(const f of await readdir('public')){
      const res=await request('/'+f);
      assert.equal(res.text,await readFile('public/'+f,'utf8'));
      if(f.endsWith('.mjs'))assert.ok(html.includes('"./'+f+'"'));
      assert.equal((await request('/'+f,'GET','',{'if-none-match':res.headers.ETag})).status,304);
    }
    assert.equal((await request('/server.mjs')).status,404);
  });
  const page=openPage({url:'http://localhost/game/',storage:{slopraider_auth_v1:JSON.stringify({name:'Pip',player_id:'pip',token:'x'})}});
  const {probe}=await import('../public/app.mjs');
  const state=()=>probe.state;
  const point=id=>{
    const {l,hits}=state(),a=hits.find(v=>v.id===id);
    assert.ok(a,'missing '+id);
    return [(a.x+a.w/2)*l.zoom,(a.y+a.h/2)*l.zoom];
  };
  function pump(n=1){
    for(let i=0;i<n;i++){
      time+=100;
      for(const f of page.frames.splice(0))f(time);
    }
  }
  function tap(id){page.tap(...point(id));pump();}
  const other=new Client('ws://localhost/ws');
  other.tell({t:'hello',auth:{player_id:'rival',name:'Pepper'}});
  await until(()=>page.auth?.player_id==='pip'&&other.last('auth'));
  assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token,'tok-pip');
  assert.equal(JSON.parse((await request('/health')).text).online_players,2);
  const c=state().course;
  const rival={face:-1,paths:spread(c,step(1.34),0),turns:[0]};
  const tick=replay(c,rival).tick;
  other.tell({t:'run',date:day(),face:-1,paths:rival.paths});
  other.tell({t:'turn',tick:0});
  other.tell({t:'update',tick});
  assert.equal(other.last('field').count,0,'no instant finish');
  pump();
  tap('race');
  assert.equal(state().modal,'race');
  tap('raceGo');
  const [x,y]=point('foot0');
  page.drag([[x,y],[x-60,y],[x-145,y]]);
  pump();
  tap('copy'); tap('go');
  assert.equal(state().view,'run');
  pump(190);
  assert.equal(state().modal,'result');
  assert.ok(state().best);
  assert.equal(state().best.tick,state().field.best.tick);
  assert.equal(other.last('field').best,undefined);
  other.tell({t:'update',tick});
  await until(()=>page.progress?.last==='game/grant-proposal');
  assert.ok(calls.some(c=>c.body.player_id==='pip'&&c.path==='game/grant-vote'));
  assert.ok(calls.some(c=>c.body.player_id==='pip'&&c.body.current===20&&c.body.target===20));
  assert.ok(calls.every(c=>c.opts.headers['X-Internal-Token']==='secret'&&c.url.startsWith('http://platform/internal/')));
  tap('again');
  assert.equal(state().field.count,2);
  assert.equal(state().field.ghosts[0].name,'PEPPER');
  assert.equal(state().field.ghosts[0].tick,tick);
  assert.equal(state().field.ghosts[0].turns[0],0);
  tap('raceGo');
  assert.equal(state().race.length,6);
  assert.equal(state().race[1].name,'PEPPER');
  assert.ok(!JSON.stringify(state().field).includes('tok-'));
  pump(190);assert.equal(state().modal,'result');
  const rename=JSON.stringify({player_id:'rival',name:'Mint'});
  assert.equal((await request('/internal/rename','POST',rename)).status,403);
  assert.equal((await request('/internal/rename','POST',rename,{'x-internal-token':'secret'})).status,200);
  other.close();probe.link.ws.close();
  assert.equal(JSON.parse((await request('/health')).text).online_players,0);
  await wait(2600);
  const saved=JSON.parse(await readFile(join(dir,'daily'),'utf8'));
  assert.equal(saved.entries.length,2);
  assert.equal(new Map(saved.entries).get('rival').name,'MINT');
});
