import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';

test('Client boots, syncs parent identity, accepts keyboard and touch, pauses, and restarts',async t=>{
  const buttons=new Map(),storage=new Map(),errors=[],sent=[],progress=[],auth=[];
  let frame,draws=0,offline=false;
  class Element extends EventTarget {
    style={};
    dataset={};
    attrs={};
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
    getContext(){return {
      createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:()=>draws++
    };}
  }
  const main=new Element(),canvas=new Element(),status=new Element();
  const identity={player_id:'123',name:'Player',token:'old'};
  storage.set('slopraider_auth_v1',JSON.stringify(identity));
  const win=new EventTarget();
  win.parent={SlopBallot:{syncAuth:a=>auth.push(a),syncProgress:p=>progress.push(p)}};
  win.focus=()=>{};
  const doc=new EventTarget();
  doc.querySelector=name=>({main,canvas,'#status':status})[name];
  doc.createElement=()=>new Element();
  doc.fullscreenEnabled=true;
  Object.assign(globalThis,{
    window:win,document:doc,innerWidth:1280,innerHeight:720,HTMLButtonElement:Element,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:false})
  });
  t.mock.method(console,'error',(...args)=>errors.push(args));
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    const data=JSON.parse(opts.body);
    sent.push({path,data});
    if(offline)return new Response('offline',{status:503});
    if(path==='./api/start')return Response.json({auth:{...identity,token:'new'},progress:{count:0},key:'abc'});
    return Response.json({frame:data.frame+data.inputs.length,rewards:[]});
  });
  await import('../public/app.mjs');
  let now=performance.now();
  function draw(n=1){
    for(let i=0;i<n;i++) frame(now+=17);
    assert.deepEqual(errors,[]);
  }
  function key(code,up=false){
    win.dispatchEvent(Object.assign(new Event(up?'keyup':'keydown'),{code}));
  }
  draw();
  assert.ok(buttons.has('start'));
  buttons.get('start').onclick();
  await setImmediate();
  assert.deepEqual(sent[0],{path:'./api/start',data:identity});
  assert.equal(auth[0].token,'new');
  assert.equal(JSON.parse(storage.get('slopraider_auth_v1')).token,'new');
  assert.deepEqual(progress[0],{count:0});
  key('KeyD');key('KeyJ');
  draw(125);
  assert.equal(sent[1].path,'./api/input');
  assert.ok(sent[1].data.inputs.every(k=>k===10));
  await setImmediate();
  key('Escape');
  draw();
  assert.equal(status.textContent,'Paused');
  buttons.get('retry').onclick();
  globalThis.innerWidth=390;globalThis.innerHeight=844;
  win.dispatchEvent(new Event('resize'));
  win.dispatchEvent(Object.assign(new Event('pointerdown'),{pointerType:'touch'}));
  draw();
  buttons.get('jump').onpointerdown({pointerId:1,preventDefault(){}});
  buttons.get('right').onpointerdown({pointerId:2,preventDefault(){}});
  await setImmediate();
  draw(10);
  win.dispatchEvent(new Event('blur'));
  draw();
  assert.equal(sent.at(-1).data.inputs.at(-1),6);
  assert.equal(status.textContent,'Paused');
  buttons.get('menu').onclick();
  draw();
  key('Enter');
  draw();
  assert.equal(status.textContent,'Raiding');
  assert.equal(sent.at(-1).data.token,'new');
  assert.ok(draws>=138);
  await setImmediate();

  const warning=t.mock.method(console,'warn',()=>{});
  key('Escape');
  draw();
  buttons.get('menu').onclick();
  draw();
  offline=true;
  buttons.get('start').onclick();
  await setImmediate();
  assert.equal(warning.mock.calls[0].arguments[0],'Local play');
  const count=sent.length;
  key('KeyD');
  draw(130);
  assert.equal(sent.length,count);
  assert.equal(status.textContent,'Raiding');
  assert.ok(Number(storage.get('slopraider_best_v1'))>0);
  key('Escape');
  draw();
  assert.equal(status.textContent,'Paused');
});
