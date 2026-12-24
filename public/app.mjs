import {Renderer} from './render.mjs';
import {PICK,rollRelics,relics} from './relics.mjs';
import {chestSummary} from './chest.mjs';
import {detailPages} from './details.mjs';
import {moves} from './battle.mjs';
import {create,tick,CHEST,LEFT,RIGHT,JUMP,ATTACK,DEFEND,HEAL,FIREBALL,NOVA,REVIVE,unavailable,foe} from './world.mjs';
import {OW_UP,OW_DOWN,OW_LEFT,OW_RIGHT,OW_BUILD,OW_DESCEND,OW_END_TURN,OW_REPAIR,OW_RETREAT,OW_UPGRADE,OW_SELECT_BASE,
  MAP_W,MAP_H,LAIR_DEFS,tileIndex,canBuild,canDescend,canRepair,canUpgrade,nextStep} from './map.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('canvas'),status=document.querySelector('#status');
const ctx=canvas.getContext('2d',{alpha:false});
function read(key,fallback){
  try {return JSON.parse(localStorage.getItem(key))??fallback;} catch{return fallback;}
}
function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value));}catch{}
}
const bestKey='slopraider_best_v1', muteKey='slopraider_muted',authKey='slopraider_auth_v1',learnKey='slopraider_learned_v1';
const ui={mode:'title',t:0,best:Number(read(bestKey,0))||0,keys:0,slot:0,particles:[],pops:[],shake:0,
  touch:matchMedia('(pointer:coarse)').matches,mute:read(muteKey,false),full:document.fullscreenEnabled};
// Tips already used up. Anyone with a score from before tips knows the basics.
ui.learned=new Set(read(learnKey,ui.best?['move','fight','relics','map']:[]));
function learn(id){
  if(ui.learned.has(id))return;
  ui.learned.add(id);
  save(learnKey,[...ui.learned]);
}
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
function seedRun(seed=Math.floor(Math.random()*4294967296)){
  ui.g.seed=seed;
  if(ui.g.offer){
    rollRelics(ui.g);
    effect('draft');
  }
}
async function connect(s){
  try{
    const {key,auth,progress,seed}=await post('start',read(authKey,{}));
    if(s!==run)return;
    seedRun(seed);
    sync({auth,progress});
    s.key=key;
    if(s.inputs.length>=120||s.urgent)flush(s);
  }catch(err){
    console.warn('Local play',err.message);
    if(s===run){ui.offline=true;seedRun();}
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
function pop(text,color){
  ui.pops.push({text,color,age:70});
}
function chord(notes,gap,len=.26,wave='square',vol=.045){
  notes.forEach((n,i)=>tone(n,n,len,i*gap,wave,vol));
}
const mapStatus='Map. Arrows pick a square, Space uses it';
function effect(type,x,y,value){
  switch(type){
    case 'encounter':
      reset();ui.particles=[];ui.pops=[];ui.toast='';
      learn('move');
      tone(220,330,.18);tone(330,660,.25,.12);
      commandMenu(false);
      return;
    case 'wager':
      reset();
      status.textContent=chestSummary(ui.g);
      tone(196,185,.16,0,'triangle',.16);tone(277,262,.3,.17,'triangle',.16);
      return;
    case 'chest_leave':reset();status.textContent='Raiding';tone(330,220,.12);return;
    case 'chest_take':
      reset();pop('+'+value+' GOLD','ffdf34');
      status.textContent='+'+value+' gold';
      chord([784,988,1319],.06,.16);break;
    case 'escape':
      reset();pop('IT KEPT ITS '+value+' GOLD','ff6582');
      status.textContent='The chest ran off with its '+value+' gold. You keep everything else';
      [660,520,610,470,560,420].forEach((n,i)=>tone(n,n*.8,.07,.1+i*.09));return;
    case 'command':
      if(value===HEAL){learn('heal');tone(330,880,.3,0,'triangle',.15);}
      if(value===FIREBALL)tone(570,65,.3,0,'sawtooth');
      if(value===NOVA){tone(140,1060,.16);tone(650,50,.4,.12,'sawtooth');}
      if(value===ATTACK)tone(520,65,.12,.05,'triangle',.18);
      if(value===DEFEND)tone(174,392,.15);
      return;
    case 'impact':
      if(value===ATTACK){
        tone(155,42,.22,0,'triangle',.24);
        tone(1320,880,.19,.01,'square',.025);
        return;
      }
      tone(value===HEAL||value===DEFEND?880:110,240,.12);
      return;
    case 'counter':tone(219,51,.24,0,'sawtooth');return;
    case 'turn':commandMenu(false);return;
    case 'victory':
      reset();learn('fight');
      if(value.levelUp)pop('LEVEL UP!','8ef989');
      if(value.exp)pop('+'+value.exp+' EXP','66f7fa');
      pop('+'+value.gold+' GOLD','ffdf34');
      status.textContent='Victory. +'+value.gold+' gold'+(value.exp?', +'+value.exp+' EXP':'');
      chord([523,659,784,1047],.06);break;
    case 'draft':
      reset();
      status.textContent='Choose a relic. '+ui.g.offer.map(id=>relics[id].name).join(', ');
      if(ui.g.offer.length)chord([523,784,1047],.07,.26,'triangle',.13);
      return;
    case 'relic':{
      reset();learn('relics');
      const name=relics[value].name+' x'+ui.g.relics[value];
      if(ui.g.view==='overworld'){arrive();notify(name);}
      else{pop(name,'d39aff');status.textContent=name;}
      tone(523,1047,.18);tone(1319,1568,.3,.13);
      return;
    }
    case 'jump':tone(230,670,.18);break;
    case 'land':tone(110,62,.07,0,'triangle');break;
    case 'coin':case 'heal':tone(960,960,.08);tone(1440,1440,.19,.07);break;
    case 'hurt':tone(219,51,.34,0,'sawtooth');ui.shake=5;break;
    case 'clear':pop('+'+value+' GOLD','ffdf34');chord([523,659,784,1047],.09,.32);break;
    case 'fall':if(ui.g.hp&&ui.g.stage===0)notify('HOLD JUMP TO GO HIGHER');return;
    case 'ow_move':tone(420,520,.05);return;
    case 'ow_build':case 'ow_upgrade':
      learn('buildings');arrive();
      tone(330,660,.13);tone(523,784,.16,.07);return;
    case 'ow_next':arrive();return;
    case 'ow_repair':arrive();tone(440,880,.18,0,'triangle',.1);return;
    case 'ow_turn':tone(587,880,.11);tone(880,1175,.14,.07);return;
    case 'ow_shot':tone(740,280,.11,0,'square',.04);return;
    case 'ow_hit':tone(160,70,.18,0,'sawtooth');return;
    case 'descend':
      reset();ui.particles=[];ui.pops=[];ui.toast='';renderer.camera=0;
      chord([659,523,392,262],.05,.14);
      status.textContent='Raiding';return;
    case 'ow_return':
      reset();arrive();ui.particles=[];ui.pops=[];if(!ui.toast?.endsWith('EARNED'))ui.toast='';
      chord([392,523,659,784],.05,.14);
      status.textContent=mapStatus;return;
  }
  const c={victory:'ffdf34',chest_take:'ffdf34',hurt:'ff6646',heal:'ff4264',coin:'ffdf34',clear:'ffed42'}[type]||'e3ffde';
  for(let i=0;i<({clear:44,victory:24}[type]||10);i++)ui.particles.push({x,y,vx:Math.random()*4-2,vy:Math.random()*-2.6,
    age:8+Math.random()*12,size:Math.random()>.5?1:2,color:c});
}

// The same few buttons everywhere: arrows or WASD to move or choose, Space (or
// Enter) to jump or confirm, Escape to go back or pause. On touch, just tap.
const directions={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const walking={left:LEFT,right:RIGHT,up:JUMP,jump:JUMP};
const cursorKeys={up:OW_UP,down:OW_DOWN,left:OW_LEFT,right:OW_RIGHT};
// Movement keys and fingers that are down. A key can stay down through a fight.
const held=new Map(),pointers=new Map();
let tapped=0;
const pending=[];
const running=()=>ui.mode==='play'&&ui.g.view==='raid'&&!ui.g.battle&&!ui.g.offer&&!ui.g.wager;
const onMap=()=>ui.mode==='play'&&ui.g.view==='overworld'&&!ui.g.offer;
// Start each screen from a clean slate, ignoring a mash carried over from the last.
function reset(){
  tapped=0;pending.length=0;pointers.clear();ui.keys=0;ui.down=ui.hover='';
  for(const [code,bit] of held)if(bit===JUMP)held.delete(code);
  ui.slot=0;ui.opened=ui.t;
}
// Open the suggested building when the cursor lands on the next step, or
// focus the End turn button when the next step is to earn some gold.
function arrive(){
  const {cx,cy}=ui.g.ow,step=nextStep(ui.g);
  ui.open=ui.learned.has('map')&&step.x===cx&&step.y===cy&&step.build!==undefined;
  ui.slot=ui.open?step.build:0;
  ui.end=!!step.wait&&step.x===cx&&step.y===cy;
}
function commandMenu(magic){
  ui.magic=magic;
  // Start on a spell that can be cast.
  ui.slot=magic&&unavailable(ui.g,HEAL)&&!unavailable(ui.g,FIREBALL)?1:0;
  status.textContent=foe(ui.g).name+' turn '+ui.g.battle.turn+'. '+
    (magic?'Heal, Fireball, Super Nova':'Attack, Defend, Abilities');
}
function refuse(reason){
  tone(130,100,.12);
  if(ui.g.battle)status.textContent=reason;
  else notify(reason.toUpperCase());
}
function mode(next){
  reset();
  ui.mode=next;
  status.textContent={title:'Slop Raider',play:ui.g?.view==='overworld'?mapStatus:'Raiding',
    paused:'Paused',lost:'Raid over',won:'Raid complete'}[next];
  if(next==='play'&&ui.g.view==='overworld')arrive();
  if(next==='play'&&ui.g.wager)status.textContent=chestSummary(ui.g);
  if(next==='details'){
    const list=Object.entries(ui.g.relics).map(([id,n])=>relics[id].name+' x'+n+'. '+relics[id].lines(n).join(' '));
    status.textContent='Details. '+(list.length?'My relics. '+list.join(' '):'No relics yet.');
  }
}
function start(){
  window.focus();
  Object.assign(ui,{offline:false,particles:[],pops:[],shake:0,toast:'',g:create(null)});
  save(learnKey,[...ui.learned]);
  run={frame:0,inputs:[]};
  mode('play');
  // Newcomers go straight to the first fight and meet the map afterwards.
  if(!ui.learned.has('map')){
    const {x,y}=LAIR_DEFS[0];
    simulate(OW_SELECT_BASE+tileIndex(x,y));
    simulate(OW_DESCEND);
  }
  connect(run);
  tone(392,523,.15);tone(784,784,.25,.09);
}
function notify(text){
  ui.toast=text;
  ui.expires=ui.t+165;
  status.textContent=text;
}
function goBack(){
  const g=ui.g;
  if(ui.mode==='play'){
    if(g.battle&&ui.magic&&g.battle.phase==='choose')commandMenu(false);
    else if(g.wager)activate('chest2');
    else if(onMap()&&(ui.open||ui.end)){ui.open=ui.end=false;ui.slot=0;}
    else activate('pause');
  }else if(ui.mode==='paused')mode('play');
  else if(ui.mode==='details')mode(ui.back);
}
function activate(id){
  unlock();
  const g=ui.g,n=Number(id.at(-1));
  if(moves[id]){
    if(g.battle?.phase!=='choose'||pending.length)return;
    const reason=unavailable(g,moves[id]);
    return reason?refuse(reason):pending.push(moves[id]);
  }
  if(id.startsWith('pick')||id.startsWith('chest')){
    if(!pending.length&&ui.t-ui.opened>=18)pending.push(id[0]==='p'?PICK[n]:CHEST[n]);
    return;
  }
  if(onMap()){
    const {cx,cy}=g.ow;
    if(id.startsWith('tile')){
      learn('map');
      const target=canDescend(g,cx,cy);
      ui.open=ui.end=false;ui.slot=0;
      const tile=Number(id.slice(4));
      pending.push(tile===tileIndex(cx,cy)&&target&&!target.locked?OW_DESCEND:OW_SELECT_BASE+tile);
      return;
    }
    if(id.startsWith('build'))return canBuild(g,cx,cy,n)?pending.push(OW_BUILD[n]):refuse('Not enough gold');
    if(id==='upgrade')return canUpgrade(g,cx,cy)?pending.push(OW_UPGRADE):refuse('Not enough gold');
    if(id==='repair')return canRepair(g,cx,cy)?pending.push(OW_REPAIR):refuse('Not enough gold');
    if(id==='fight')return pending.push(OW_DESCEND);
    if(id==='end')return pending.push(OW_END_TURN);
    if(id==='go'){
      learn('map');
      const {x,y}=nextStep(g);
      simulate(OW_SELECT_BASE+tileIndex(x,y));
      return arrive();
    }
  }
  switch(id){
    case 'abilities':
      if(g.battle?.phase==='choose'&&!pending.length){commandMenu(true);tone(523,784,.1);}
      break;
    case 'sound':
      ui.mute=!ui.mute;save(muteKey,ui.mute);unlock();tone(660,880,.1);break;
    case 'full':
      (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
        .catch(()=>notify('FULLSCREEN UNAVAILABLE'));break;
    case 'details':ui.back=ui.mode;ui.page=0;mode('details');flush(run,true);break;
    case 'next':ui.page=(ui.page+1)%detailPages(g);break;
    case 'back':goBack();break;
    case 'pause':mode('paused');flush(run,true);break;
    case 'leave':simulate(OW_RETREAT);mode('play');break;
    case 'menu':mode('title');ui.toast='';break;
    case 'resume':
      if(ui.mode==='paused')mode('play');
      else if(ui.t-ui.endedAt<=24)break;
      else if(ui.mode==='lost'){simulate(REVIVE);mode('play');}
      else start();
      break;
    case 'start':start();break;
  }
}
function choose(dir){
  const count=renderer.menu.length;
  if(onMap()){
    const {cx,cy}=ui.g.ow;
    if(ui.end){
      if(dir==='up'||dir==='left')ui.end=false;
      return;
    }
    if(!ui.open||dir==='left'||dir==='right'){
      ui.open=false;ui.slot=0;
      learn('map');
      // Past the last row or column waits the End turn button.
      if((dir==='right'&&cx===MAP_W-1)||(dir==='down'&&cy===MAP_H-1))ui.end=true;
      else pending.push(cursorKeys[dir]);
      return;
    }
  }
  if(!count)return;
  ui.slot=(ui.slot+(dir==='up'||dir==='left'?count-1:1))%count;
  tone(460,560,.06);
}
function confirm(){
  if(onMap()){
    if(ui.end||!renderer.menu.length)return activate('end');
    if(!ui.open&&renderer.menu.length>1){ui.open=true;ui.slot=0;return tone(460,560,.06);}
  }
  const id=renderer.menu[ui.slot];
  if(id)activate(id);
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const {code}=e,dir=directions[code],ok=code==='Space'||code==='Enter';
  if(e.target instanceof HTMLButtonElement&&ok&&e.target.matches(':focus-visible'))return;
  if(!dir&&!ok&&code!=='Escape')return;
  e.preventDefault();
  if(e.repeat)return;
  unlock();
  const bit=dir?walking[dir]:JUMP;
  if(code==='Escape')goBack();
  else if(running()){
    if(bit){held.set(code,bit);tapped|=bit;}
  }else{
    if(dir&&(bit===LEFT||bit===RIGHT))held.set(code,bit);
    if(dir)choose(dir);
    else confirm();
  }
});
window.addEventListener('keyup',e=>held.delete(e.code));
function leave(){
  reset();held.clear();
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
    const bit=walking[document.elementFromPoint(e.clientX,e.clientY)?.dataset.id];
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
      b.onpointerleave=()=>{if(ui.hover===id)ui.hover='';};
      // Pointing at a menu button selects it, just like the arrows do.
      b.onpointermove=e=>{
        const i=renderer.menu.indexOf(id);
        if(i<0||e?.pointerType==='touch')return;
        ui.slot=i;
        if(onMap()){ui.open=true;ui.end=false;}
      };
      b.onpointerdown=e=>{
        e.preventDefault();
        ui.down=id;
        if(walking[id]){
          pointers.set(e.pointerId,walking[id]);
          tapped|=walking[id];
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
  if(!running())return simulate(pending.shift()??0);
  let k=tapped;
  tapped=0;
  for(const bit of held.values())k|=bit;
  for(const bit of pointers.values())k|=bit;
  ui.keys=k;
  ui.shake*=.78;
  ui.particles=ui.particles.filter(f=>{
    f.x+=f.vx;f.y+=f.vy;f.vy+=.17;
    return --f.age>0;
  });
  ui.pops=ui.pops.filter(f=>--f.age>0);
  simulate(k);
}
function simulate(k){
  const g=ui.g,cleared=g.cleared;
  tick(g,k,effect);
  if(!run.offline){
    run.inputs.push(k);
    if(g.cleared!==cleared||g.over||PICK.includes(k))flush(run,true);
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
