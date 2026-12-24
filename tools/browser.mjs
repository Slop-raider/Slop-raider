// A pretend browser for the client tests: real app, real drawing, no page.
import {setImmediate} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {Renderer} from '../public/render.mjs';

export async function open(t,{storage={},touch=false,width=1280,height=720,respond=()=>undefined}={}){
  const buttons=new Map(),store=new Map(Object.entries(storage)),errors=[],sent=[],synced=[];
  let frame,now=performance.now();
  const page={buttons,store,sent,synced};
  // Watch the live client state, so tests can set up a scene.
  const original=Renderer.prototype.draw;
  t.mock.method(Renderer.prototype,'draw',function(ui){
    page.ui=ui;page.renderer=this;
    return original.call(this,ui);
  });
  class Element extends EventTarget {
    style={};dataset={};attrs={};
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
    getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};}
  }
  const main=new Element(),canvas=new Element();
  page.status=new Element();
  const win=page.window=new EventTarget(),doc=new EventTarget();
  win.focus=()=>{};
  win.parent={SlopBallot:{syncAuth:a=>synced.push(a),syncProgress:p=>synced.push(p)}};
  doc.fullscreenEnabled=true;
  doc.querySelector=name=>({main,canvas,'#status':page.status})[name];
  doc.createElement=()=>new Element();
  Object.assign(globalThis,{window:win,document:doc,innerWidth:width,innerHeight:height,HTMLButtonElement:Element,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:touch})});
  t.mock.method(console,'error',(...args)=>errors.push(args));
  t.mock.method(globalThis,'fetch',async(path,opts)=>{
    const data=JSON.parse(opts.body);
    sent.push({path,data});
    return respond(path,data)??Response.json(path==='./api/start'?
      {auth:{player_id:'1',name:'P',token:'new'},progress:{count:0},key:'k',seed:1}:
      {frame:data.frame+data.inputs.length,rewards:[]});
  });
  page.draw=(n=1)=>{
    for(let i=0;i<n;i++)frame(now+=17);
    assert.deepEqual(errors,[]);
  };
  page.key=(code,type='keydown')=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
  // A quick tap of a key, then one frame.
  page.press=(...codes)=>{for(const code of codes){page.key(code);page.key(code,'keyup');page.draw();}};
  page.click=id=>{
    assert.ok(buttons.has(id),'no '+id+' in '+[...buttons.keys()]);
    buttons.get(id).onclick();
    page.draw();
  };
  page.settle=()=>setImmediate();
  page.inputs=()=>sent.flatMap(x=>x.data.inputs||[]);
  await import('../public/app.mjs?'+Math.random());
  page.draw();
  return page;
}
