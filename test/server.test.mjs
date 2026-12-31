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
import {CAMP,dayOf,titleOf} from '../public/stage.mjs';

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

test('Frighten the Badger, server and page',async t=>{
  const dir=await mkdtemp(join(process.cwd(),'.test-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const calls=[];
  process.env.SLOP_INTERNAL_TOKEN_FILE=join(dir,'token');
  process.env.SLOP_SHADOW_FILE=join(dir,'shows');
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
  const join_=async(id,name)=>{const c=new Client('ws://localhost/ws');c.tell({t:'hello',auth:{player_id:id,token:'x',name}});await until(()=>c.last('auth')&&c.got.filter(m=>m.t==='night').length>1);return c;};
  const tell=async(c,show,wait=31000)=>{c.tell({t:'begin'});time+=wait;c.tell({t:'tell',date:dayOf(),props:show.props,moves:show.moves,twigs:show.twigs});return c.last('pinned');};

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
  let margo,pim,id;
  await t.test('telling a story pins it up and pays once it earns it',async()=>{
    margo=await join_('margo','Margo');pim=await join_('pim','Pim<b>');
    assert.equal(margo.last('night').title,titleOf(dayOf()));
    assert.equal((await tell(margo,CAMP[2],5000)).id,null,'too quick to be thirty seconds');
    id=(await tell(margo,CAMP[2])).id;assert.ok(id);
    await until(()=>calls.some(c=>c.path==='game/grant-proposal'&&c.body.player_id==='margo'));
    assert.ok(calls.some(c=>c.path==='game/grant-vote'&&c.body.player_id==='margo'));
    assert.deepEqual(calls.find(c=>c.path==='game/goal-progress').body,{player_id:'margo',label:'Gasps in one story',current:3,target:3});
    const before=calls.length;time+=9000;
    assert.ok((await tell(pim,{...CAMP[0],moves:[0,0,0,50,0,0],twigs:[]})).id);
    await wait(20);
    assert.ok(!calls.slice(before).some(c=>c.path.startsWith('game/grant')));
    margo.tell({t:'begin'});time+=31000;margo.tell({t:'tell',date:dayOf(),props:['fork'],moves:[],twigs:[]});
    assert.equal(margo.last('pinned').id,null);
  });
  await t.test('a stranger watches and the teller gets the eyes back',async()=>{
    pim.tell({t:'next'});
    const show=pim.last('show').show;
    assert.equal(show.id,id);assert.equal(show.name,'Margo');assert.deepEqual(show.moves,CAMP[2].moves);assert.equal(show.mine,false);
    pim.tell({t:'react',id,spans:[10,90]});
    assert.equal(margo.last('eyes'),undefined,'nobody reacts to a show they have not sat through');
    time+=31000;pim.tell({t:'react',id,spans:[10,90,200,260]});
    assert.deepEqual(margo.last('eyes'),{t:'eyes',id,name:'Pimb',wide:true});
    assert.equal(margo.last('night').mine[0].fresh,1);
    time+=5000;margo.tell({t:'get',id});
    assert.deepEqual(margo.last('show').show.watchers,[{name:'Pimb',spans:[10,90,200,260]}]);
    time+=5000;pim.tell({t:'next'});assert.equal(pim.last('show').show,null,'nothing twice, and not your own');
    assert.ok(![...margo.got,...pim.got].some(m=>m.t!=='auth'&&/"(by|pim|margo)"/.test(JSON.stringify(m))),'ids stay on the server');
  });
  await t.test('renaming',async()=>{
    const body=JSON.stringify({player_id:'margo',name:'Mint'});
    assert.equal((await request('/internal/rename','POST',body)).status,403);
    assert.equal((await request('/internal/rename','POST',body,{'x-internal-token':'secret'})).status,200);
    time+=5000;pim.tell({t:'get',id});assert.equal(pim.last('show').show.name,'Mint');
  });
  await t.test('the best-loved show opens the next night',async()=>{
    today+=864e5;time+=9000;
    const bo=await join_('bo','Bo'),night=bo.last('night');
    assert.equal(night.date,'2027-03-02');assert.equal(night.count,0);assert.equal(night.opener.id,id);
    bo.tell({t:'next'});
    assert.equal(bo.last('show').show.opener,true);assert.equal(bo.last('show').show.title,titleOf('2027-03-01'));
    assert.equal(margo.last('night').mine.length,1,'last night is still there for its teller');
    bo.close();
  });
  await t.test('bad messages do not bring the camp down',async()=>{
    for(const m of [null,[],{t:5},{t:'hello',auth:7},{t:'react',id:{},spans:4},{t:'get',id:null},{t:'tell',moves:'x'}]){
      time+=9000;const c=new Client('ws://localhost/ws');c.tell({t:'hello',auth:{}});c.tell(m);c.close();
    }
    assert.equal((await request('/health')).status,200);
  });
  await t.test('an evening on the page',async()=>{
    time+=20000;
    const page=openPage({width:390,height:844,storage:{slopraider_auth_v1:JSON.stringify({player_id:'wren',token:'w',name:'Wren'})}});
    globalThis.location=page.window.location;
    globalThis.window.location.href='http://localhost/game/';
    const {probe}=await import('../public/app.mjs'),s=()=>probe.state;
    const frames=(n,dt=33)=>{while(n--){page.el('c').getContext().ops.length=0;time+=dt;for(const f of page.frames.splice(0))f(time);assert.equal(page.el('c').getContext().depth(),0);}};
    const tap=id=>{const b=s().hits.find(h=>h.id===id);assert.ok(b,'no '+id+' in '+s().view);page.tap(b.x+b.w/2,b.y+b.h/2);frames(2);};
    const reach=(view,most=1200)=>{while(s().view!==view){assert.ok(most-->0,'never reached '+view+', still '+s().view);frames(1);}};
    const drag=(i,x,z)=>{const h=s().hands[i],{l}=s(),a=probe.place(h,i),b=[l.sheet.cx+x*l.sheet.w/2,l.top+z*(l.floor-l.top)];page.finger('down',...a,i+1);for(let k=1;k<=5;k++){page.finger('move',a[0]+(b[0]-a[0])*k/5,a[1]+(b[1]-a[1])*k/5,i+1);frames(2);}};
    frames(3);await until(()=>page.auth);frames(2);
    assert.equal(page.auth.player_id,'wren');
    assert.equal(page.ids.get('actions').children[0].textContent,'Sound off');
    tap('watch');assert.equal(s().view,'card');assert.equal(s().player.show.name,'Mint');
    reach('watch');frames(60);
    page.finger('down',200,700);frames(40);page.finger('up',200,700);
    assert.equal(s().spans.length,2);assert.ok(s().spans[1]-s().spans[0]>12);
    reach('after');
    assert.equal(margo.last('eyes').name,'Wren');assert.ok(margo.last('eyes').wide);
    tap('tell');assert.equal(s().view,'pit');assert.equal(new Set(s().kit).size,3);
    drag(0,-.2,.3);drag(1,.3,.3);
    assert.ok(s().hands[0].z>.2&&s().hands[1].z>.2);
    // Two fingers, two puppets.
    page.finger('move',150,500,1);page.finger('move',250,520,2);frames(2);
    assert.ok(s().hands[0].x<s().hands[1].x);
    page.finger('up',150,500,1);page.finger('up',250,520,2);frames(20);
    const k=probe.knob(s().hands[0],0),was=s().hands[0].a;
    page.finger('down',...k,1);page.finger('move',k[0]+60,k[1]-30,1);page.finger('up',k[0]+60,k[1]-30,1);frames(2);
    assert.notEqual(s().hands[0].a,was);
    const up=s().hands[1].y,{l}=s();
    page.listeners.keydown[0]({key:'2',preventDefault(){}});page.listeners.keydown[0]({key:'w',preventDefault(){}});frames(8);page.listeners.keyup[0]({key:'w'});
    assert.ok(s().hands[1].y>up);
    tap('begin');assert.equal(s().view,'ready');reach('show');
    frames(150);
    const pile=probe.twigPile();page.tap(pile.x,pile.y);drag(0,0,1);page.finger('up',l.sheet.cx,l.floor,1);
    reach('bow');
    assert.ok(s().result.gasp>=1);assert.equal(s().rec.show.twigs.length,1);
    await until(()=>/Your story is up/.test(s().pinned));frames(2);
    assert.ok(margo.last('night').shows.some(v=>v.name==='Wren'));
    await until(()=>/earned a vote/.test(s().toast?.words));
    assert.equal(page.progress.last,'game/grant-vote');
    tap('front');reach('after');tap('back');tap('list');
    assert.ok(s().hits.some(h=>/^row-/.test(h.id)));
    tap('mute');tap('back');
    // The line drops; the show goes on.
    probe.link.ws.close();tap('watch');assert.equal(s().player.show.camp,true);
  });
  await t.test('everything is written down',async()=>{
    await wait(4300);
    const saved=JSON.parse(await readFile(join(dir,'shows'),'utf8'));
    assert.deepEqual(Object.keys(saved.nights),['2027-03-01','2027-03-02']);
    assert.equal(saved.nights['2027-03-01'].shows.find(v=>v.id===id).seen.length,2);
  });
});
