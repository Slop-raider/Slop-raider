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
import {templates} from '../public/stage.mjs';

let server,time=1000,today=Date.UTC(2027,2,1,20);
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
      const msg=data.subarray(data[1]<126?2:data[1]===126?4:10).toString();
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

test('Midnight Ink, server and page',async t=>{
  const dir=await mkdtemp(join(process.cwd(),'.test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const calls=[];
  process.env.SLOP_INTERNAL_TOKEN_FILE=join(dir,'token');
  process.env.SLOP_INK_FILE=join(dir,'ink');
  process.env.SLOP_PLATFORM_URL='http://platform';
  process.env.HOST='127.0.0.1';process.env.PORT='8181';
  await writeFile(join(dir,'token'),' secret \n');
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    const path=url.split('/internal/')[1],body=JSON.parse(opts.body);
    assert.equal(opts.headers['X-Internal-Token'],'secret');
    calls.push({path,body});
    const id=body.player_id||'new';
    return Response.json(path==='auth/ensure'?{auth:{player_id:id,token:'tok-'+id,name:body.name},progress:{votes:0}}:{granted:true,progress:{last:path}});
  });
  t.mock.method(http.Server.prototype,'listen',function(port,host,ready){
    assert.equal(port,8181);assert.equal(host,'127.0.0.1');
    server=this;this.address=()=>({port});ready();
  });
  t.mock.method(performance,'now',()=>time);
  t.mock.method(Date,'now',()=>today);
  globalThis.WebSocket=Client;globalThis.TESTING=true;
  await import('../server.mjs');
  await until(()=>calls.some(c=>c.path==='game/goal'&&/Vote.*Idea/.test(c.body.goal)));
  const join_=async(id,name)=>{const c=new Client('ws://localhost/ws');c.tell({t:'hello',auth:{player_id:id,token:'x',name}});await until(()=>c.last('auth'));return c;};
  await t.test('files and health',async()=>{
    assert.ok((await stat('run.sh')).mode&0o111);
    const h=await request('/health');
    assert.equal(h.status,200);assert.deepEqual(JSON.parse(h.text),{status:'ok',online_players:0});
    const index=await request('/');
    assert.equal(index.status,200);assert.doesNotMatch(index.text,/(src|href)="\//);
    for(const f of (await readdir('public')).filter(f=>f.endsWith('.mjs'))){
      const r=await request('/'+f);assert.equal(r.status,200);assert.match(r.headers['Content-Type']||r.headers['content-type']||'text/javascript',/javascript/);
      for(const [,dep] of (await readFile('public/'+f,'utf8')).matchAll(/from '\.\/([\w.]+)'/g))assert.equal((await request('/'+dep)).status,200);
    }
    assert.equal((await request('/server.mjs')).status,404);
  });
  const lines=templates[0].map(l=>l.map(Math.round));
  const margo=await join_('margo','Margo'),pim=await join_('pim','Pim<b>');
  let id;
  function submit(c,lines,ms=45000){
    c.tell({t:'begin',design:0});time+=ms;c.tell({t:'finish',lines,score:100});
    return c.last('saved');
  }
  await t.test('server checks time, consumes rounds, validates ink and recomputes score',async()=>{
    assert.equal(JSON.parse((await request('/health')).text).online_players,2);
    assert.equal(submit(margo,lines,3000).id,null);
    assert.equal(submit(margo,lines,56000).id,null);
    assert.equal(submit(margo,[[222,220,123,340]]).id,null);
    const saved=submit(margo,lines);id=saved.id;
    assert.ok(id);assert.equal(saved.score,100);
    margo.tell({t:'finish',lines});assert.equal(margo.last('saved').id,null);
    await until(()=>calls.some(c=>c.path==='game/grant-proposal'));
    assert.equal(calls.filter(c=>c.path==='game/grant-vote').length,1);
    assert.deepEqual(calls.find(c=>c.path==='game/goal-progress').body,{player_id:'margo',label:'Tattoo match (%)',current:85,target:85});
    assert.equal(submit(pim,[[-200,110,-199,-135]]).score,0);
    await until(()=>calls.some(c=>c.path==='game/goal-progress'&&c.body.current===0));
    assert.equal(calls.filter(c=>c.path.startsWith('game/grant')).length,2);
  });
  await t.test('blind guess and artist feedback, no repeats or self guesses',()=>{
    pim.tell({t:'wall'});
    const frame=pim.last('wall').rows.find(f=>f.id===id);
    assert.equal(frame.name,'Margo');assert.ok(!('design' in frame));assert.deepEqual(frame.lines,lines);
    pim.tell({t:'next'});assert.deepEqual(pim.last('puzzle').row,frame);
    margo.tell({t:'guess',id,choice:0});assert.ok(!margo.last('answer'));
    pim.tell({t:'guess',id,choice:9});assert.ok(!pim.last('answer'));
    pim.tell({t:'guess',id,choice:2});
    assert.deepEqual(margo.last('reaction'),{t:'reaction',id,name:'Pimb',choice:2,correct:false});
    assert.deepEqual(pim.last('answer'),{t:'answer',id,choice:2,design:0,correct:0,guesses:1});
    pim.tell({t:'guess',id,choice:0});assert.equal(pim.last('answer').choice,2);
    pim.tell({t:'next'});assert.equal(pim.last('puzzle').row,null);
    margo.tell({t:'wall'});assert.equal(margo.last('wall').rows.find(f=>f.mine).guesses,1);
    assert.ok(![...margo.got,...pim.got].some(m=>m.t!=='auth'&&/"(by|pim|margo)"/.test(JSON.stringify(m))));
  });
  await t.test('authenticated rename updates the wall',async()=>{
    const body=JSON.stringify({player_id:'margo',name:'Mint'});
    assert.equal((await request('/internal/rename','POST',body)).status,403);
    assert.equal((await request('/internal/rename','POST',body,{'x-internal-token':'secret'})).status,200);
    time+=5000;pim.tell({t:'wall'});assert.equal(pim.last('wall').rows.find(f=>f.id===id).name,'Mint');
  });
  await t.test('phone touch play, bridge, timer, early finish, wall and guessing',async()=>{
    time+=20000;
    const page=openPage({width:390,height:844,url:'http://localhost/game/',storage:{slopraider_auth_v1:JSON.stringify({player_id:'wren',token:'w',name:'Wren'})}});
    await import('../public/app.mjs');
    const pump=async(ms=25)=>{time+=ms;await page.pump();assert.equal(page.el('c').getContext().depth(),0)};
    const click=async txt=>{const b=page.button(txt);assert.ok(b,'missing '+txt);b.click();await pump()};
    await until(()=>page.auth);
    assert.equal(page.auth.player_id,'wren');
    assert.equal(JSON.parse(page.store.get('slopraider_auth_v1')).token,'tok-wren');
    page.tap(195,780);await pump();
    assert.ok(!page.button('Start Inking'));
    const k=390/502;
    for(const l of lines){
      const pts=[];
      for(let i=0;i<l.length;i+=2)pts.push([195+l[i]*k,844*.55+l[i+1]*k]);
      page.drag(pts);
    }
    await pump(5000);await click('Finish');
    assert.match(page.el('status').textContent,/100 percent/);
    await until(()=>page.progress?.last==='game/grant-proposal');
    assert.ok(page.audio.starts>5);
    await click('Wall');await click('My ink');
    await click('View tattoo');assert.ok(page.button('Back to wall'));
    await click('Guess another');await pump();
    await click('Anchor');await pump();
    assert.ok(page.button('Back to wall'));assert.ok(pim.last('reaction'));
    await click('Close');await click('Next Passenger');await click('Start Inking');
    await pump(16500);await pump(28450);assert.ok(!page.button('Next Passenger'));
    await pump(70);assert.ok(page.button('Next Passenger'));assert.match(page.el('status').textContent,/Invisible/);
    await click('Next Passenger');await click('Mute');assert.equal(page.store.get('ink_mute'),'yes');
  });
  await t.test('live score previews update the goal without paying',async()=>{
    const count=calls.length;
    pim.tell({t:'begin',design:0});time+=5000;
    pim.tell({t:'preview',lines});
    await until(()=>calls.slice(count).some(c=>c.path==='game/goal-progress'&&c.body.current===85));
    await wait(25);
    assert.ok(!calls.slice(count).some(c=>c.path.startsWith('game/grant')));
  });
  await t.test('persistence, fresh wall at midnight',async()=>{
    await wait(4200);
    const saved=JSON.parse(await readFile(join(dir,'ink'),'utf8'));
    assert.equal(saved.frames.find(f=>f.id===id).votes[0].choice,2);
    assert.equal(saved.frames.length,3);
    time+=10000;today+=864e5;
    margo.tell({t:'wall'});assert.deepEqual(margo.last('wall').rows,[]);
  });
  await t.test('vote without proposal on a middling match, and limits per artist',async()=>{
    const messy=[...lines,[-210,-120,-210,120,-210,-120]];
    const count=calls.length;
    const {score}=submit(pim,messy);
    assert.ok(score>=50&&score<85);
    await until(()=>calls.slice(count).some(c=>c.path==='game/grant-vote'));
    await wait(30);
    assert.ok(!calls.slice(count).some(c=>c.path==='game/grant-proposal'));
    for(let i=0;i<7;i++)submit(pim,[[0,0,100,100]]);
    pim.tell({t:'wall'});assert.equal(pim.last('wall').rows.length,6);
    margo.close();pim.close();
  });
});
