import {Renderer} from './render.mjs';
import {create,tick,LEFT,RIGHT,JUMP,ATTACK,DEFEND,HEAL,FIREBALL,NOVA,CONTINUE,BUY,REVIVE,spells,unavailable,foe} from './world.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('canvas'),status=document.querySelector('#status');
const ctx=canvas.getContext('2d',{alpha:false});
function read(key,fallback){
  try {return JSON.parse(localStorage.getItem(key))??fallback;} catch{return fallback;}
}
function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value));}catch{}
}
const bestKey='slopraider_best_v1', muteKey='slopraider_muted',authKey='slopraider_auth_v1';
const ui={mode:'title',t:0,best:Number(read(bestKey,0))||0,keys:0,particles:[],shake:0,
  touch:matchMedia('(pointer:coarse)').matches,mute:read(muteKey,false),full:document.fullscreenEnabled};
let renderer,pixels;
function resize(){
  const ratio=Math.max(.4,Math.min(3,innerWidth/Math.max(1,innerHeight)));
  const w=Math.max(320,2*Math.round(144*ratio));
  const h=Math.max(288,2*Math.round(160/ratio));
  if(canvas.width===w&&canvas.height===h)return;
  main.style.width='min(100vw, '+100*w/h+'vh)';
  main.style.height='min(100vh, '+100*h/w+'vw)';
  canvas.width=w; canvas.height=h;
  renderer=new Renderer(w,h);
  pixels=ctx.createImageData(w,h);
}
resize();
window.addEventListener('resize',resize);

// Only normalized credentials are shared. Platform credentials stay on the server.
async function post(path,data){
  const res=await fetch('./api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(14000)});
  if(!res.ok) throw Error('Game service '+res.status);
  return res.json();
}
function sync({auth,progress}){
  if(auth){
    const {player_id,token,name}=auth;
    const identity={player_id,token,name};
    save(authKey,identity);
    try {window.parent?.SlopBallot?.syncAuth(identity);}catch{}
  }
  if(progress)try {window.parent?.SlopBallot?.syncProgress(progress);}catch{}
}
let run;
async function connect(s){
  try{
    const {key,auth,progress}=await post('start',read(authKey,{}));
    if(s!==run)return;
    sync({auth,progress});
    s.key=key;
    if(s.inputs.length>=120||s.urgent)flush(s);
  }catch(err){
    console.warn('Local play',err.message);
    if(s===run)ui.offline=true;
    s.offline=true;
    s.inputs=[];
  }
}
async function flush(s,urgent=false){
  if(!s.inputs.length||s.offline)return;
  s.urgent ||= urgent;
  if(s.busy||!s.key)return;
  s.busy=true;
  try{
    while(s===run && (s.inputs.length>=120||s.urgent)){
      s.urgent=false;
      const inputs=s.inputs.splice(0,3600);
      const data=await post('input',{key:s.key,frame:s.frame,inputs});
      if(s!==run)return;
      s.frame=data.frame;
      sync(data);
      for(const reward of data.rewards)notify('+1 '+reward+' EARNED');
    }
  }catch(err){
    console.warn('Ballot connection lost',err.message);
    if(s===run)ui.offline=true;
    s.offline=true;
    s.inputs=[];
  }finally{s.busy=false;}
}

let audio;
function unlock(){
  if(ui.mute)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function tone(hz,to,len,delay=0,wave='square',vol=.045){
  if(!audio||ui.mute)return;
  const start=audio.currentTime+delay, osc=audio.createOscillator(), gain=audio.createGain();
  osc.type=wave;
  osc.frequency.setValueAtTime(hz,start);
  osc.frequency.exponentialRampToValueAtTime(to,start+len);
  gain.gain.setValueAtTime(vol,start);
  gain.gain.exponentialRampToValueAtTime(.0001,start+len);
  osc.connect(gain);gain.connect(audio.destination);
  osc.start(start);osc.stop(start+len);
}
function effect(type,x,y,value){
  switch(type){
    case 'encounter':
      reset();ui.particles=[];ui.toast='';
      tone(220,330,.18);tone(330,660,.25,.12);
      commandMenu(false);
      return;
    case 'command':
      if(value===HEAL)tone(330,880,.4,0,'triangle',.15);
      if(value===FIREBALL)tone(570,65,.4,0,'sawtooth');
      if(value===NOVA){tone(140,1060,.32);tone(650,50,.5,.21,'sawtooth');}
      if(value===ATTACK)tone(410,80,.145,.12,'triangle',.15);
      if(value===DEFEND)tone(174,392,.2);
      return;
    case 'impact':
      tone(value===HEAL||value===DEFEND?880:110,240,.12);
      return;
    case 'counter':tone(219,51,.24,0,'sawtooth');return;
    case 'turn':commandMenu(false);return;
    case 'victory':
      status.textContent='Victory! +'+foe(ui.g).reward+' EXP and gold. Continue';
      [523,659,784,1047].forEach((n,i)=>tone(n,n,.25,i*.075));return;
    case 'return':
      reset();status.textContent='Raiding';return;
    case 'upgrade':tone(440,880,.2);tone(880,1320,.22,.11);return;
    case 'jump':tone(230,670,.18);break;
    case 'land':tone(110,62,.07,0,'triangle');break;
    case 'coin':case 'heal':tone(960,960,.08);tone(1440,1440,.19,.07);break;
    case 'hurt':tone(219,51,.34,0,'sawtooth');ui.shake=5;break;
    case 'clear':[523,659,784,1047].forEach((n,i)=>tone(n,n,.32,i*.09));break;
    case 'stage':ui.particles=[];ui.toast='';renderer.camera=0;return;
    case 'fall':if(ui.g.hp&&ui.g.stage===0)notify('HOLD JUMP FOR HEIGHT');return;
  }
  const c={hurt:'ff6646',heal:'ff4264',coin:'ffdf34',clear:'ffed42'}[type]||'e3ffde';
  for(let i=0;i<(type==='clear'?44:10);i++)ui.particles.push({x,y,vx:Math.random()*4-2,vy:Math.random()*-2.6,
    age:8+Math.random()*12,size:Math.random()>.5?1:2,color:c});
}

const held=new Set(),pointers=new Map();
const keymap={KeyA:LEFT,ArrowLeft:LEFT,KeyD:RIGHT,ArrowRight:RIGHT,Space:JUMP,ArrowUp:JUMP,KeyW:JUMP};
const touchmap={left:LEFT,right:RIGHT,jump:JUMP};
let tapped=0,pending=0;
function reset(){
  tapped=pending=0;held.clear();pointers.clear();ui.keys=0;ui.down=ui.hover='';
}
function commandMenu(magic){
  ui.magic=magic;
  ui.cursor=magic&&unavailable(ui.g,HEAL)&&!unavailable(ui.g,FIREBALL)?1:0;
  ui.hover='';
  status.textContent=foe(ui.g).name+' turn '+ui.g.battle.turn+'. '+
    (magic?'Heal, Fireball, Super Nova':'Attack, Defend, Abilities');
}
function choose(index){
  if(pending||ui.g.battle.phase!=='choose')return;
  if(index===3||(!ui.magic&&index===2)){
    commandMenu(index===2);
    tone(523,784,.1);
    return;
  }
  ui.cursor=index;
  const key=ui.magic?spells[index].key:[ATTACK,DEFEND][index];
  const reason=unavailable(ui.g,key);
  if(reason){tone(130,100,.12);status.textContent=reason;return;}
  pending=key;
}
function mode(next){
  reset();
  ui.mode=next;
  status.textContent={title:'Slop Raider',play:'Raiding',paused:'Paused',shop:'Gold shop',guide:'How to play',lost:'Raid over',won:'Raid complete'}[next];
}
function start(){
  window.focus();
  mode('play');
  ui.offline=false;
  ui.particles=[];ui.g=create();ui.shake=0;ui.toast='';
  renderer.camera=0;
  run={frame:0,inputs:[]};
  connect(run);
  tone(392,523,.15);tone(784,784,.25,.09);
}
function notify(text){
  ui.toast=text;
  ui.expires=ui.t+165;
  status.textContent=text;
}
function activate(id){
  unlock();
  if(ui.mode==='play'&&ui.g.battle){
    if(id.startsWith('command'))return choose(Number(id.at(-1)));
    if(id==='continue'&&ui.g.battle.phase==='victory')pending=CONTINUE;
  }
  if(ui.mode==='shop'&&id.startsWith('buy')){
    simulate(BUY[Number(id.at(-1))]);
    return;
  }
  switch(id){
    case 'sound':
      ui.mute=!ui.mute;save(muteKey,ui.mute);unlock();tone(660,880,.1);break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
        .catch(()=>notify('FULLSCREEN UNAVAILABLE'));break;
    case 'shop':
      if(!['play','paused'].includes(ui.mode)||ui.g.battle||ui.g.wait)break;
      ui.back=ui.mode;mode('shop');flush(run,true);break;
    case 'guide':ui.back=ui.mode;mode('guide');break;
    case 'back':mode(ui.back);break;
    case 'pause':mode('paused');flush(run,true);break;
    case 'menu':mode('title');ui.toast='';break;
    case 'retry':
      if(ui.mode==='paused')mode('play');
      else if(ui.mode==='lost'){simulate(REVIVE);mode('play');}
      else start();
      break;
    case 'start':start();break;
  }
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const code=e.code;
  if(e.target instanceof HTMLButtonElement && (code==='Enter'||code==='Space')&&e.target.matches(':focus-visible'))return;
  if(keymap[code]||code==='Enter'||code==='Escape'||code==='ArrowDown')e.preventDefault();
  if(e.repeat)return;
  unlock();
  const digit=code.startsWith('Digit')?Number(code.slice(5))-1:-1;
  const b=ui.mode==='play'&&ui.g.battle;
  const backToCommands=code==='Escape'&&ui.magic&&b?.phase==='choose';
  const globalKey=code==='KeyM'||code==='KeyP'||(code==='Escape'&&!backToCommands);
  if(b&&!globalKey){
    const confirm=code==='Enter'||code==='Space';
    if(b.phase==='victory'&&confirm)activate('continue');
    if(b.phase!=='choose'||pending)return;
    const count=ui.magic?4:3;
    if(code==='Escape'||code==='Backspace')commandMenu(false);
    else if(digit>=0&&digit<count)choose(digit);
    else if(confirm)choose(ui.cursor);
    else if(['ArrowDown','ArrowUp','KeyW','KeyS'].includes(code)){
      ui.hover='';
      ui.cursor=(ui.cursor+count+(['KeyW','ArrowUp'].includes(code)?-1:1))%count;
      tone(460,560,.06);
    }
    return;
  }
  if(BUY[digit]&&ui.mode==='shop'){
    activate('buy'+digit);
  }else if(code==='KeyB'){
    if(ui.mode==='shop')activate('back');
    else activate('shop');
  }else if(code==='KeyM')activate('sound');
  else if(code==='KeyP'||code==='Escape'){
    if(ui.mode==='play')activate('pause');
    else if(ui.mode==='paused')activate('retry');
    else if(ui.mode==='shop'||ui.mode==='guide')activate('back');
  } else if((code==='Enter'||code==='Space')&&ui.mode!=='play'){
    if(ui.mode==='title')start();
    else if(ui.mode==='paused')mode('play');
    else if(ui.mode==='guide'||ui.mode==='shop')activate('back');
    else if(ui.t-ui.endedAt>24)activate('retry');
  } else if(keymap[code] && ui.mode==='play'){
    held.add(code);tapped|=keymap[code];
  }
});
window.addEventListener('keyup',e=>held.delete(e.code));
function leave(){
  reset();
  if(ui.mode==='play')activate('pause');
}
window.addEventListener('blur',leave);
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});
window.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')ui.touch=true;
  unlock();
});
window.addEventListener('pointermove',e=>{
  if(pointers.has(e.pointerId)){
    const bit=touchmap[document.elementFromPoint(e.clientX,e.clientY)?.dataset.id];
    pointers.set(e.pointerId,bit||0);
  }
});
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
  pointers.delete(e.pointerId);ui.down='';
});
main.addEventListener('contextmenu',e=>e.preventDefault());
const buttons=new Map();
function updateButtons(){
  for(const [id,b] of buttons)if(!renderer.buttons.some(x=>x.id===id)){
    buttons.delete(id); b.remove();
  }
  for(const {id,label,area} of renderer.buttons){
    let b=buttons.get(id);
    if(!b){
      b=document.createElement('button');
      b.dataset.id=id;
      b.onpointerenter=()=>ui.hover=id;
      if(id.startsWith('command')){
        b.onpointermove=()=>{ui.cursor=Number(id.at(-1));};
      }
      b.onpointerleave=()=>{if(ui.hover===id)ui.hover='';};
      b.onpointerdown=e=>{
        e.preventDefault();
        ui.down=id;
        if(touchmap[id]){
          pointers.set(e.pointerId,touchmap[id]);
          tapped|=touchmap[id];
        }
      };
      b.onclick=()=>{b.blur();activate(id);};
      main.appendChild(b);
      buttons.set(id,b);
    }
    const [x,y,w,h]=area;
    const style='left:'+x*100/canvas.width+'%;top:'+y*100/canvas.height+'%;width:'+w*100/canvas.width+'%;height:'+h*100/canvas.height+'%';
    if(b.getAttribute('style')!==style)b.setAttribute('style',style);
    if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
  }
}
function step(){
  ui.t++;
  if(ui.t>=ui.expires)ui.toast='';
  if(ui.mode!=='play')return;
  if(ui.g.battle){
    const k=pending;
    pending=0;
    simulate(k);
    return;
  }
  let k=tapped;
  tapped=0;
  for(const code of held)k|=keymap[code];
  for(const bit of pointers.values())k|=bit;
  ui.keys=k;
  ui.shake*=.78;
  ui.particles=ui.particles.filter(f=>{
    f.x+=f.vx;f.y+=f.vy;f.vy+=.17;
    return --f.age>0;
  });
  simulate(k);
}
function simulate(k){
  const g=ui.g,cleared=g.cleared;
  tick(g,k,effect);
  if(!run.offline){
    run.inputs.push(k);
    if(g.cleared!==cleared||g.over)flush(run,true);
    else if(run.inputs.length>=120)flush(run);
  }
  if(g.score>ui.best){ui.best=g.score;save(bestKey,ui.best);}
  if(g.over){
    if(g.over==='lost')tone(327,55,.65,.1);
    mode(g.over);ui.endedAt=ui.t;
  }
}
let previous=performance.now(),elapsed=0;
function frame(now){
  try{
    elapsed+=Math.min(120,now-previous);
    previous=now;
    while(elapsed>=1000/60){elapsed-=1000/60;step();}
    const a=renderer.draw(ui);
    pixels.data.set(new Uint8ClampedArray(a.data.buffer));
    ctx.putImageData(pixels,0,0);
    updateButtons();
  }catch(err){console.error('Frame failed',err);}
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
