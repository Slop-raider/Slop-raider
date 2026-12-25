import {create,tick,kinds,size,DIRS,HOUSE,KING} from './world.mjs';
import {View,themeOf} from './render.mjs';
import {warmUp} from './models.mjs';
import {pilot} from './pilot.mjs';
import {play,music,unlock,setMute,rest} from './sound.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('canvas'),status=document.querySelector('#status');
function read(key,fallback){
  try {return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value));}catch{}
}
// The record is a radius. Scores from the old game don't count.
const bestKey='slopraider_size_v1',muteKey='slopraider_muted',authKey='slopraider_auth_v1';
const ui={mode:'title',t:0,best:Number(read(bestKey,0))||0,mute:read(muteKey,false),touch:matchMedia('(pointer:coarse)').matches,
  toast:'',expires:0,hover:'',down:'',stick:null,hint:false};
setMute(ui.mute);
const view=new View(canvas);

// Phones get fewer pixels when they can't keep up.
let quality=1;
function resize(){
  const w=innerWidth,h=innerHeight,ratio=Math.min(globalThis.devicePixelRatio||1,2);
  const k=Math.min(ratio,Math.sqrt(1.8e6/Math.max(1,w*h)))*quality;
  canvas.width=Math.max(160,Math.round(w*k));
  canvas.height=Math.max(160,Math.round(h*k));
  view.resize();
}
resize();
window.addEventListener('resize',resize);

// Only normalized credentials are shared. Platform credentials stay on the server.
async function post(path,data,wait=14000){
  const res=await fetch('./api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(wait)});
  if(!res.ok)throw Error('Game service '+res.status);
  return res.json();
}
function sync({auth,progress}){
  if(auth){
    const {player_id,token,name}=auth,identity={player_id,token,name};
    save(authKey,identity);
    try {window.parent?.SlopBallot?.syncAuth(identity);}catch{}
  }
  if(progress)try {window.parent?.SlopBallot?.syncProgress(progress);}catch{}
}
// The server replays every input, in order, and hands out the rewards.
let run;
async function flush(s,urgent=false){
  if(!s||s.offline||!s.inputs.length)return;
  s.urgent||=urgent;
  if(s.busy)return;
  s.busy=true;
  try{
    while(s.inputs.length>=120||s.urgent&&s.inputs.length){
      s.urgent=false;
      const inputs=s.inputs.splice(0,3600),data=await post('input',{key:s.key,frame:s.frame,inputs});
      s.frame=data.frame;
      sync(data);
      for(const reward of data.rewards)if(s===run){
        const words='+1 '+reward.toUpperCase()+' EARNED';
        ui.reward=ui.reward?'+1 VOTE AND +1 IDEA EARNED':words;
        notify(words);
        play.reward();
      }
    }
  }catch(err){
    console.warn('Ballot connection lost',err.message);
    s.offline=true;
    s.inputs=[];
    if(s===run)notify('OFFLINE. NO BALLOT REWARDS');
  }finally{s.busy=false;}
}
function notify(words){
  ui.toast=words;
  ui.expires=ui.t+200;
  status.textContent=words;
}

let steer;
function demo(){
  ui.g=create(Math.floor(Math.random()*4294967296));
  // Big enough to have some fun with.
  ui.g.p.m=9;ui.g.p.r=3;ui.g.top=3;ui.g.tier=2;
  steer=pilot({pace:12});
  view.watch(ui.g);
}
let warm=[][Symbol.iterator]();
function mode(next){
  ui.mode=next;
  ui.stick=null;
  ui.hover=ui.down='';
  status.textContent={title:'Slop Raider',wait:'Starting',play:'Playing',paused:'Paused'}[next]??status.textContent;
}
async function start(){
  if(ui.mode==='wait')return;
  mode('wait');
  play.start();
  window.focus();
  const s=run={frame:0,inputs:[]};
  let seed=Math.floor(Math.random()*4294967296);
  try{
    // Every world comes from the server's seed, so ask for it first.
    const data=await post('start',read(authKey,{}),7000);
    sync(data);
    s.key=data.key;
    seed=data.seed;
  }catch(err){
    console.warn('Local play',err.message);
    s.offline=true;
  }
  if(s!==run)return;
  Object.assign(ui,{g:create(seed),hint:true,reward:'',record:false,hold:0});
  view.watch(ui.g);
  warm=warmUp(themeOf(ui.g));
  held.clear();
  mode('play');
  if(s.offline)notify('OFFLINE. NO BALLOT REWARDS');
}
function effect(type,x){
  const {g}=ui;
  view.effect(type,x,g);
  if(ui.mode==='title')return;
  const share=x?.r/g.p.r;
  switch(type){
    case 'eat':
      play.bite(share);
      if(share>.6){
        ui.hold=Math.max(ui.hold,share>.8?4:2);
        try {navigator.vibrate?.(12);}catch{}
      }
      break;
    case 'hurt':play.hurt();ui.hold=5;try {navigator.vibrate?.(60);}catch{}break;
    case 'tier':
      play.tier();
      status.textContent='You can eat '+kinds[x].plural.toLowerCase();
      if(x===HOUSE)flush(run,true);
      break;
    case 'feast':play.feast();ui.hold=16;break;
    case 'over':
      if(x==='flat')play.flat();else play.feast();
      break;
    default:play[type]?.();
  }
}
function finish(){
  const {g}=ui;
  flush(run,true);
  ui.record=g.top>ui.best;
  if(ui.record){ui.best=g.top;save(bestKey,ui.best);}
  ui.endedAt=ui.t;
  mode('over');
  status.textContent=(g.over==='moon'?'You ate the moon. ':'The moon got you. ')+size(g.top).toFixed(1)+' metres. '+
    kinds.filter(k=>g.ate[k.id]).map(k=>g.ate[k.id]+' '+k.plural.toLowerCase()).join(', ');
}

// Steer with the mouse, the arrows or one thumb.
const arrows={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
const held=new Set();
let mouse=null;
const aim=(x,y)=>1+(Math.round(Math.atan2(y,x)*DIRS/(2*Math.PI))+DIRS)%DIRS;
function direction(){
  if(held.size){
    let x=0,y=0;
    for(const code of held){x+=arrows[code][0];y+=arrows[code][1];}
    return x||y?aim(x,y):0;
  }
  if(ui.stick){
    const {dx,dy}=ui.stick;
    return Math.hypot(dx,dy)>.18?aim(dx,dy):0;
  }
  if(mouse){
    const [x,y]=view.screen(ui.g.p.x,ui.g.p.y),dx=mouse.x-x,dy=(mouse.y-y)/.8;
    return Math.hypot(dx,dy)>ui.g.p.r*view.z*.5?aim(dx,dy):0;
  }
  return 0;
}
function activate(id){
  unlock();
  if(id!=='sound')play.tap();
  if(id==='start')start();
  if(id==='again'&&ui.t-ui.endedAt>75)start();
  if(id==='pause'){
    if(ui.mode==='play'){mode('paused');flush(run,true);rest();}
    else if(ui.mode==='paused')mode('play');
  }
  if(id==='resume')mode('play');
  if(id==='leave'){flush(run,true);demo();mode('title');}
  if(id==='sound'){ui.mute=!ui.mute;save(muteKey,ui.mute);setMute(ui.mute);play.tap();}
}
const primary={title:'start',over:'again',paused:'resume'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const {code}=e,ok=code==='Space'||code==='Enter';
  if(ok&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
  if(!arrows[code]&&!ok&&!['Escape','KeyP','KeyM'].includes(code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(arrows[code]){unlock();held.add(code);mouse=null;}
  else if(code==='KeyM')activate('sound');
  else if(ok){if(primary[ui.mode])activate(primary[ui.mode]);}
  else activate('pause');
});
window.addEventListener('keyup',e=>held.delete(e.code));
function away(){
  held.clear();ui.stick=null;mouse=null;
  if(ui.mode==='play')activate('pause');
  rest();
}
window.addEventListener('blur',away);
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();});
const spot=e=>({x:e.clientX*canvas.width/innerWidth,y:e.clientY*canvas.height/innerHeight});
window.addEventListener('pointerdown',e=>{
  unlock();
  ui.touch=e.pointerType!=='mouse';
  if(!ui.touch){mouse=spot(e);return;}
  if(ui.mode==='play'&&!ui.stick&&!(e.target instanceof HTMLButtonElement))ui.stick={id:e.pointerId,...spot(e),dx:0,dy:0};
});
window.addEventListener('pointermove',e=>{
  const at=spot(e);
  if(e.pointerType==='mouse'){mouse=at;return;}
  const s=ui.stick;
  if(s?.id!==e.pointerId)return;
  // The stick trails a thumb that wanders off.
  const reach=20*view.dot;
  let dx=(at.x-s.x)/reach,dy=(at.y-s.y)/reach;
  const n=Math.hypot(dx,dy);
  if(n>1){
    dx/=n;dy/=n;
    s.x=at.x-dx*reach;s.y=at.y-dy*reach;
  }
  s.dx=dx;s.dy=dy;
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
  ui.down='';
  if(ui.stick?.id===e.pointerId)ui.stick=null;
});
main.addEventListener('contextmenu',e=>e.preventDefault());

const buttons=new Map();
function updateButtons(){
  for(const [id,b] of buttons)if(!view.buttons.some(x=>x.id===id)){buttons.delete(id);b.remove();}
  for(const {id,label,area:[x,y,w,h]} of view.buttons){
    let b=buttons.get(id);
    if(!b){
      b=document.createElement('button');
      b.dataset.id=id;
      b.onpointerenter=e=>{if(e.pointerType==='mouse')ui.hover=id;};
      b.onpointerleave=()=>{if(ui.hover===id)ui.hover='';};
      b.onpointerdown=()=>{ui.down=id;};
      b.onclick=()=>{b.blur();activate(id);};
      main.appendChild(b);
      buttons.set(id,b);
    }
    const {width:cw,height:ch}=canvas,style='left:'+x*100/cw+'%;top:'+y*100/ch+'%;width:'+w*100/cw+'%;height:'+h*100/ch+'%';
    if(b.getAttribute('style')!==style)b.setAttribute('style',style);
    if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
  }
}

function step(){
  ui.t++;
  const {g}=ui;
  if(ui.mode==='title'||ui.mode==='wait'){
    tick(g,steer(g),effect);
    if(g.over)demo();
    else view.step(g);
  }else if(ui.mode==='play'){
    // Freeze for a moment on a big bite, so that it lands.
    if(ui.hold>0){ui.hold--;return;}
    const k=direction();
    tick(g,k,effect);
    view.step(g);
    if(g.time>420)ui.hint=false;
    if(!run.offline){
      run.inputs.push(k);
      if(run.inputs.length>=120||g.kingEaten&&!run.fed)flush(run,g.kingEaten&&!run.fed);
      run.fed=g.kingEaten;
    }
    if(g.over)finish();
  }else if(ui.mode==='over')view.step(g);
}
demo();
warm=warmUp(themeOf(ui.g));
let previous=performance.now(),elapsed=0,slow=0,frames=0;
function frame(now){
  requestAnimationFrame(frame);
  try{
    let dt=now-previous;
    previous=now;
    // Count display frames as whole ticks when they nearly are, to avoid judder.
    if(Math.abs(dt-1000/60)<2.5)dt=1000/60;
    elapsed+=Math.min(100,dt);
    while(elapsed>=1000/60-.01){elapsed-=1000/60;step();}
    warm.next();
    view.draw(ui);
    updateButtons();
    if(ui.mode==='play')music(Math.min(ui.g.tier,KING),!!ui.g.king||!!ui.g.moon);
    // Two seconds of dropped frames cost a quarter of the resolution.
    if(ui.mode==='play'&&dt<100){
      frames++;
      if(dt>24)slow++;
      if(frames>=120){
        if(slow>50&&quality>.45){quality*=.75;resize();}
        frames=slow=0;
      }
    }
  }catch(err){console.error('Frame failed',err);}
}
requestAnimationFrame(frame);
