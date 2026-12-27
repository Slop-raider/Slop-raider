// A pretend browser: the real app and the real drawing, without a page.
import {setImmediate} from 'node:timers/promises';
import {writeFileSync} from 'node:fs';
import {Canvas,png} from './canvas.mjs';
import {GL} from './gl.mjs';
import {Hall,plainName} from '../rooms.mjs';

export async function open({most,storage={},touch=false,width=1280,height=720,hash='',online=true,random,webgl=true,lock=false}={}){
  const buttons=new Map(),store=new Map(Object.entries(storage)),errors=[],sent=[],synced=[],copied=[],sockets=[];
  let frame,now=performance.now();
  // The other end of the line is a real hall, on the clock of the frames.
  const hall=new Hall({random,most,report:s=>s.send({t:'reward',progress:{level:s.level},rewards:s.level===5?['Vote']:s.level===7?['Idea']:[]})});
  const net={online,silent:false};
  const soon=queueMicrotask;
  class Socket{
    readyState=0;
    constructor(url){
      this.url=String(url);
      sockets.push(this);
      const s=this.session={id:'1',name:'P',send:m=>{const e={data:JSON.stringify(m)};soon(()=>{if(this.readyState===1&&!net.silent)this.onmessage(e);});}};
      soon(()=>{
        if(!net.online)return this.close();
        this.readyState=1;this.onopen();
        s.send({t:'auth',auth:{player_id:'1',name:'P',token:'new'},progress:{count:0}});
      });
    }
    send(text){
      const m=JSON.parse(text),{session:s}=this;
      sent.push(m);
      if(Array.isArray(m)){if(!hall.input(s,m))throw Error('Bad input '+text);}
      else if(m.t==='hello'){s.name=plainName(m.auth.name);hall.host(s,m.code);}
      else if(m.t==='play')hall.play(s,now,m.join);
      else if(m.t==='leave')hall.leave(s);
    }
    close(){
      if(this.readyState>1)return;
      this.readyState=3;
      hall.drop(this.session,now);
      soon(()=>this.onclose({code:1006}));
    }
  }
  class Element extends EventTarget{
    style={};dataset={};attrs={};textContent='';
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    blur(){}
    matches(){return false;}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
  }
  const main=new Element(),canvas=new Canvas(),world=new Canvas(),status=new Element(),win=new EventTarget(),doc=new EventTarget();
  if(webgl)world.gl=new GL(world);
  // A mouse that can be borrowed, if the browser is one that lends it.
  const held=on=>{doc.pointerLockElement=on?main:null;doc.dispatchEvent(new Event('pointerlockchange'));};
  if(lock)main.requestPointerLock=async()=>held(true);
  doc.exitPointerLock=()=>held(false);
  win.focus=()=>{};
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async text=>{copied.push(text);}}}});
  win.parent={location:{hash},addEventListener(){},SlopBallot:{syncAuth:a=>synced.push(a),syncProgress:p=>synced.push(p)}};
  doc.querySelector=name=>({main,'#glass':canvas,'#world':world,'#status':status})[name];
  doc.createElement=name=>name==='canvas'?new Canvas():new Element();
  Object.assign(globalThis,{WebSocket:Socket,location:{href:'https://slopraider.com/game/',hash:''},window:win,document:doc,innerWidth:width,innerHeight:height,HTMLButtonElement:Element,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    requestAnimationFrame:cb=>frame=cb,matchMedia:()=>({matches:touch})});
  const {error,warn}=console;
  console.error=(...args)=>{errors.push(args);};
  console.warn=()=>{};
  // Watch the live client state, and skip the painting between screenshots.
  const {View}=await import('../public/render.mjs'),paint=View.prototype.draw;
  const page={hall,net,sockets,copied,buttons,store,sent,synced,status,canvas,world,doc,win,errors,painting:true};
  View.prototype.draw=function(ui){
    page.ui=ui;page.view=this;
    if(page.painting)return paint.call(this,ui);
    this.camera(ui);
  };
  // Run some frames, and paint only the last one.
  page.draw=(n=1,paint=true)=>{
    for(let i=1;i<=n;i++){
      page.painting=paint&&i===n;
      now+=1000/60;
      hall.tick(now);
      frame(now);
    }
    if(errors.length)throw errors[0].find(e=>e instanceof Error)??Error(errors[0].join(' '));
  };
  page.skip=n=>page.draw(n,false);
  page.shot=file=>{page.draw();writeFileSync(file,png(canvas));};
  page.key=(code,type='keydown')=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
  page.pointer=(type,x,y,pointerType='touch',pointerId=1,more={})=>
    win.dispatchEvent(Object.assign(new Event(type),{clientX:x,clientY:y,pointerType,pointerId,...more}));
  // Move the mouse by so many pixels.
  page.mouse=(movementX,movementY=0)=>page.pointer('pointermove',width/2,height/2,'mouse',1,{movementX,movementY});
  page.click=id=>{
    if(!buttons.has(id))throw Error('No '+id+' in '+[...buttons.keys()]);
    buttons.get(id).onclick();
  };
  page.settle=async()=>{for(let i=0;i<4;i++){await setImmediate();await new Promise(done=>setTimeout(done));}};
  // Frames with time for messages to arrive in between.
  page.pass=async(n,each)=>{
    for(let i=0;i<n;i++){
      page.skip(1);
      await setImmediate();
      if(each?.(i)===false)return;
    }
  };
  // Press Play and wait for the round to begin.
  page.join=async(id='start')=>{
    page.click(id);
    await page.settle();
    for(let i=0;i<400&&page.ui.mode==='wait';i++){page.skip(1);await setImmediate();}
    page.draw();
  };
  page.close=()=>{console.error=error;console.warn=warn;View.prototype.draw=paint;};
  await import('../public/app.mjs?'+Math.random());
  page.draw();
  return page;
}
