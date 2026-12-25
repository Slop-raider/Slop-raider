// A pretend browser: the real app and the real drawing, without a page.
import {setImmediate} from 'node:timers/promises';
import {writeFileSync} from 'node:fs';
import {Canvas,png} from './canvas.mjs';

export async function open({storage={},touch=false,width=1280,height=720,respond=()=>undefined}={}){
  const buttons=new Map(),store=new Map(Object.entries(storage)),errors=[],sent=[],synced=[];
  let frame,now=performance.now();
  class Element extends EventTarget{
    style={};dataset={};attrs={};textContent='';
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
  }
  const main=new Element(),canvas=new Canvas(),status=new Element(),win=new EventTarget(),doc=new EventTarget();
  win.focus=()=>{};
  win.parent={SlopBallot:{syncAuth:a=>synced.push(a),syncProgress:p=>synced.push(p)}};
  doc.querySelector=name=>({main,canvas,'#status':status})[name];
  doc.createElement=name=>name==='canvas'?new Canvas():new Element();
  Object.assign(globalThis,{window:win,document:doc,innerWidth:width,innerHeight:height,HTMLButtonElement:Element,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:touch})});
  const {error,warn}=console;
  console.error=(...args)=>{errors.push(args);};
  console.warn=()=>{};
  globalThis.fetch=async(path,opts)=>{
    const data=JSON.parse(opts.body);
    sent.push({path,data});
    return await respond(path,data)??Response.json(path==='./api/start'?
      {auth:{player_id:'1',name:'P',token:'new'},progress:{count:0},key:'k',seed:1}:
      {frame:data.frame+data.inputs.length,rewards:[]});
  };
  // Watch the live client state, and skip the painting between screenshots.
  const {View}=await import('../public/render.mjs'),paint=View.prototype.draw;
  const page={buttons,store,sent,synced,status,canvas,win,errors,painting:true};
  View.prototype.draw=function(ui){
    page.ui=ui;page.view=this;
    if(page.painting)return paint.call(this,ui);
    this.z=this.scale/this.r;
  };
  // Run some frames, and paint only the last one.
  page.draw=(n=1,paint=true)=>{
    for(let i=1;i<=n;i++){
      page.painting=paint&&i===n;
      frame(now+=1000/60);
    }
    if(errors.length)throw errors[0].find(e=>e instanceof Error)??Error(errors[0].join(' '));
  };
  page.skip=n=>page.draw(n,false);
  page.shot=file=>{page.draw();writeFileSync(file,png(canvas));};
  page.key=(code,type='keydown')=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
  page.pointer=(type,x,y,pointerType='touch',pointerId=1)=>
    win.dispatchEvent(Object.assign(new Event(type),{clientX:x,clientY:y,pointerType,pointerId}));
  page.click=id=>{
    if(!buttons.has(id))throw Error('No '+id+' in '+[...buttons.keys()]);
    buttons.get(id).onclick();
  };
  page.settle=async()=>{for(let i=0;i<4;i++)await setImmediate();};
  page.close=()=>{console.error=error;console.warn=warn;View.prototype.draw=paint;};
  await import('../public/app.mjs?'+Math.random());
  page.draw();
  return page;
}
