// A pretend browser: the real app and the real drawing, without a page. The canvas writes down what
// it is told to draw, and throws on anything that a real one would silently get wrong.
// tools/paint.py turns that into pictures.
import {writeFileSync} from 'node:fs';
import {Hall,plainName} from '../hall.mjs';

const calls=['moveTo','lineTo','quadraticCurveTo','bezierCurveTo','ellipse','rect','closePath','beginPath','save','restore','setTransform','translate','rotate','scale','fillRect','clearRect'];
const counts={moveTo:2,lineTo:2,quadraticCurveTo:4,bezierCurveTo:6,ellipse:7,rect:4,setTransform:6,translate:2,rotate:1,scale:2,fillRect:4,clearRect:4};
function check(name,args){
  if(args.length!==(counts[name]??args.length)||args.some(a=>!Number.isFinite(a)))throw Error('Bad numbers for '+name+' '+args);
  if(name==='ellipse'&&(args[2]<0||args[3]<0))throw Error('Negative radius '+args);
}
class Path{
  ops=[];
  constructor(){for(const name of calls.slice(0,7))this[name]=(...a)=>{check(name,a);this.ops.push([name,...a]);};}
}
class Context{
  ops=[];depth=0;state={};
  constructor(){
    for(const name of calls)this[name]=(...a)=>{
      check(name,a);
      if(name==='save')this.depth++;
      if(name==='restore'&&--this.depth<0)throw Error('Too many restores');
      this.ops.push([name,...a]);
    };
    for(const name of ['fill','stroke','clip'])this[name]=path=>{if(path&&!(path instanceof Path))throw Error('Not a path');this.ops.push([name,...(path?[path.ops]:[])]);};
    for(const name of ['fillText','strokeText'])this[name]=(text,x,y)=>{check(name,[x,y]);if(/undefined|NaN|null/.test(text))throw Error('Bad words: '+text);this.ops.push([name,String(text),x,y]);};
    for(const name of ['fillStyle','strokeStyle','lineWidth','lineCap','lineJoin','globalAlpha','font','textAlign','textBaseline'])Object.defineProperty(this,name,{
      get:()=>this.state[name],
      set:v=>{
        if(/Style/.test(name)&&!/^#[\da-f]{6}$/i.test(v)||/Width|Alpha/.test(name)&&!Number.isFinite(v)||name==='globalAlpha'&&(v<0||v>1)||name==='font'&&!/^900 [\d.]+px /.test(v))throw Error('Bad '+name+' '+v);
        this.state[name]=v;this.ops.push([name,v]);
      }});
  }
  drawImage(img,...a){
    if(!(img instanceof Sheet)||a.length!==2&&a.length!==4)throw Error('Bad picture');
    if(!img.width||!img.height)throw Error('An empty picture');
    check('drawImage',a);
    if(img.ctx?.depth)throw Error('A save without a restore in a picture');
    this.ops.push(['drawImage',img,...a]);
  }
  measureText(words){return {width:String(words).length*parseFloat(this.state.font.slice(4))*.72};}
}
// A canvas that isn't on the page. A new size or a clean sweep starts it afresh, as in a browser.
class Sheet{
  static made=0;
  #size=[300,150];
  constructor(){Sheet.made++;}
  getContext(){
    if(!this.ctx){
      this.ctx=new Context();this.ctx.canvas=this;
      const {clearRect}=this.ctx;
      this.ctx.clearRect=(...a)=>{clearRect(...a);const {state}=this.ctx;this.ctx.ops=Object.entries(state);};
    }
    return this.ctx;
  }
  #to(i,n){if(!Number.isInteger(n)||n<0||n>8192)throw Error('Bad size '+n);this.#size[i]=n;if(this.ctx){this.ctx.ops=[];this.ctx.state={};this.ctx.depth=0;}}
  get width(){return this.#size[0];} set width(n){this.#to(0,n);}
  get height(){return this.#size[1];} set height(n){this.#to(1,n);}
}
export async function open({storage={},width=1280,height=720,ratio=1,hash='',online=true,touch=false,random}={}){
  const buttons=new Map(),store=new Map(Object.entries(storage).map(([k,v])=>[k,JSON.stringify(v)])),errors=[],synced=[],copied=[],sent=[],sockets=[];
  let frame,now=performance.now();
  const net={online,silent:false},soon=queueMicrotask,hall=new Hall({random,report:(s,what,value)=>what==='home'&&s.send({t:'reward',progress:{votes:1},rewards:value===1?['Vote','Idea']:['Vote']})});
  class Socket{
    readyState=0;
    constructor(url){
      this.url=String(url);sockets.push(this);
      const send=m=>{const data=JSON.stringify(m);soon(()=>{if(this.readyState===1&&!net.silent)this.onmessage({data});});};
      this.guest={id:'1',name:'P',line:null,send,all:send};
      soon(()=>{if(!net.online)return this.close();this.readyState=1;this.onopen();});
    }
    send(text){
      const m=JSON.parse(text),{guest:s}=this;
      if(net.silent)return;
      sent.push(m);
      if(m.t==='hello'){s.name=plainName(m.auth.name||'P');s.send({t:'auth',auth:{player_id:'1',token:'new',name:s.name},progress:{votes:0}});}
      else if(m.t==='go')hall.join(s,m.d);
      else if(m.t==='leave')hall.leave(s);
      else s.room?.hear(s,m);
    }
    close(code=1006){if(this.readyState>1)return;this.readyState=3;hall.leave(this.guest);soon(()=>this.onclose({code}));}
  }
  class Element extends EventTarget{
    style={};dataset={};attrs={};textContent='';disabled=false;
    appendChild(b){buttons.set(b.dataset.id,b);}
    remove(){buttons.delete(this.dataset.id);}
    setAttribute(k,v){this.attrs[k]=v;}
  }
  const ctx=new Context(),main=new Element(),canvas=Object.assign(new Element(),{width:0,height:0,getContext:()=>ctx}),status=new Element(),win=new EventTarget(),doc=new EventTarget();
  win.parent={location:{hash},SlopBallot:{syncAuth:a=>synced.push(a),syncProgress:p=>synced.push(p)}};
  Object.assign(doc,{hidden:false,body:main,querySelector:q=>({main,'#game':canvas,'#status':status})[q],createElement:kind=>kind==='canvas'?new Sheet():new Element()});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async words=>{copied.push(words);}}}});
  Object.assign(globalThis,{Path2D:Path,WebSocket:Socket,location:{href:'https://example.com/game/',hash:''},window:win,document:doc,innerWidth:width,innerHeight:height,devicePixelRatio:ratio,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},requestAnimationFrame:f=>frame=f,matchMedia:q=>({matches:touch&&q.includes('coarse')})});
  const real={error:console.error,warn:console.warn,now:performance.now};
  console.error=(...a)=>{errors.push(a);};console.warn=()=>{};
  performance.now=()=>now;
  const page={hall,net,sockets,buttons,store,synced,copied,sent,status,doc,win,canvas,ctx,errors,now:()=>now};
  const breathe=()=>new Promise(done=>setImmediate(done));
  // Some frames at 60 a second, with time for messages in between.
  page.run=async(n=1,each)=>{
    for(let i=0;i<n;i++){
      now+=1000/60;ctx.ops=[];ctx.depth=0;
      hall.tick(now);
      await null;await null;
      frame(now);
      if(ctx.depth)throw Error('A save without a restore');
      if(errors.length)throw errors[0].find(e=>e instanceof Error)??Error(errors[0].join(' '));
      if(i%8===0)await breathe();
      if(each?.(i)===false)return;
    }
  };
  page.click=id=>{const b=buttons.get(id);if(!b)throw Error('No '+id+' in '+[...buttons.keys()]);if(!b.disabled)b.onclick();};
  page.key=(code,type='keydown')=>win.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}));
  page.pointer=(type,x,y,pointerId=1)=>win.dispatchEvent(Object.assign(new Event(type),{clientX:x,clientY:y,pointerId}));
  // One line of the pencil, with a frame for every few points.
  page.stroke=async(points,every=4)=>{
    page.pointer('pointerdown',...points[0]);
    for(let i=1;i<points.length;i++){page.pointer('pointermove',...points[i]);if(i%every===0)await page.run();}
    page.pointer('pointerup',...points.at(-1));
  };
  page.room=()=>[...hall.rooms][0];
  page.hide=on=>{doc.hidden=on;doc.dispatchEvent(new Event('visibilitychange'));};
  page.made=()=>Sheet.made;
  page.shot=file=>{
    const ids=new Map(),sheets=[];
    const flat=ops=>ops.map(o=>{
      if(o[0]!=='drawImage')return o;
      let id=ids.get(o[1]);
      if(id===undefined){
        ids.set(o[1],id=sheets.length);sheets.push(null);
        sheets[id]={width:o[1].width,height:o[1].height,ops:flat(o[1].ctx.ops)};
      }
      return ['drawImage',id,...o.slice(2)];
    });
    writeFileSync(file,JSON.stringify({width:canvas.width,height:canvas.height,ops:flat(ctx.ops),sheets}));
  };
  page.close=()=>{Object.assign(console,{error:real.error,warn:real.warn});performance.now=real.now;};
  await import('../public/app.mjs?'+Math.random());
  await breathe();
  await page.run(3);
  return page;
}
