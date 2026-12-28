import {create,tick,kinds,relics,size,kingAction,ranking,lookAt,order,aimOf,tiltOf,angleOf,KING,EYE,FLIGHT} from './world.mjs';
import {Round} from './link.mjs';
import {View,themeOf,title,kingTips} from './render.mjs';
import {warmUp} from './models.mjs';
import {lastCall,LAST} from './lastcall.mjs';
import {pilot,computers,temper} from './pilot.mjs';
import {FLY} from './whizz.mjs';
import {play,music,unlock,setMute,rest} from './sound.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('#glass'),world=document.querySelector('#world'),status=document.querySelector('#status');
function read(key,fallback){
  try {return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value));}catch{}
}
// The record is a radius. Scores from the old game don't count.
const bestKey='slopraider_size_v1',muteKey='slopraider_muted',authKey='slopraider_auth_v1',codeKey='slopraider_invite_v1';
const ui={mode:'title',t:0,best:Number(read(bestKey,0))||0,mute:read(muteKey,false),touch:matchMedia('(pointer:coarse)').matches,
  toast:'',expires:0,hover:'',down:'',stick:null,thumb:null,hint:false,
  // Where I look, what I hold down, and whether the mouse is still free.
  yaw:0,pitch:0,fire:false,jump:false,steer:'mouse',free:false,sight:null,ahead:0,
  round:null,queue:null,knock:'',invited:false,owed:0,joined:[],from:0,grown:false,since:0,
  // The last second of the last call that was heard, and whether it was announced.
  second:99,called:false};
setMute(ui.mute);
const view=new View(canvas,world);
// How loud something is from where I am.
const loud=o=>{const {p}=ui.g;return Math.max(0,1-Math.hypot(o.x-p.x,o.y-p.y)/(16*p.r));};
view.yelped=t=>{if(ui.mode==='play'||ui.mode==='paused')play.yelp(loud(t));};
const quiet=()=>ui.mode==='title'||ui.mode==='wait';
view.whizzed=b=>{if(!quiet())return play.raspberry(b.mine?Math.max(.5,loud(b)):loud(b),b.deep,FLY/60);};
view.plopped=b=>{if(!quiet())play.plop(loud(b));};
view.squeaked=boots=>{if(!quiet())play.squeak(boots);};
view.burped=(p,deep)=>{
  if(ui.mode!=='title'&&ui.mode!=='wait'&&p===(ui.g.over?ui.g.champ:ui.g.p))play.burp(deep);
};

// Phones get fewer pixels when they can't keep up.
let quality=1;
function resize(){
  const w=innerWidth,h=innerHeight,ratio=Math.min(globalThis.devicePixelRatio||1,2);
  const k=Math.min(ratio,Math.sqrt(1.8e6/Math.max(1,w*h)));
  // Letters stay sharp when the world gets coarser.
  for(const [c,q] of [[canvas,k],[world,k*quality]]){
    c.width=Math.max(160,Math.round(w*q));
    c.height=Math.max(160,Math.round(h*q));
  }
  view.resize();
}
resize();
window.addEventListener('resize',resize);

// --- The line to the server ---

// Only normalized credentials are shared. Platform credentials stay on the server.
function sync({auth,progress}){
  if(auth){
    const {player_id,token,name}=auth,identity={player_id,token,name};
    save(authKey,identity);
    try {window.parent?.SlopBallot?.syncAuth(identity);}catch{}
  }
  if(progress)try {window.parent?.SlopBallot?.syncProgress(progress);}catch{}
}
// My own invite code stays the same, so an old link keeps working.
let myCode=read(codeKey,'');
if(!/^[a-z0-9]{8}$/.test(myCode)){
  myCode=Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>'abcdefghjkmnpqrstuvwxyz23456789'[n%31]).join('');
  save(codeKey,myCode);
}
// The link opens the site around the game, so look there.
function joinCode(){
  let hash='';
  try{hash=window.parent.location.hash||'';}catch{}
  const code=/[#&]join=([a-z0-9]{8})\b/.exec(hash||globalThis.location?.hash||'')?.[1];
  return code===myCode?undefined:code;
}
ui.invited=!!joinCode();
let line=null,heardAt=0,wanted=false,giveUp=0;
function connect(){
  if(line)return;
  try{
    const url=new URL('/ws',location.href);
    url.protocol=url.protocol==='https:'?'wss:':'ws:';
    const socket=new WebSocket(url),{player_id='',token='',name=''}=read(authKey,{});
    const mine=line={socket,todo:[{t:'hello',auth:{player_id,token,name},code:myCode}]};
    socket.onopen=()=>{for(const m of mine.todo.splice(0))socket.send(JSON.stringify(m));};
    socket.onmessage=e=>{if(line===mine)try{hear(JSON.parse(e.data));}catch(err){console.error('Message failed',err);}};
    socket.onclose=e=>{
      // Playing in another tab now. Two tabs shouldn't fight over the line.
      if(e?.code===4001)wanted=false;
      if(line===mine)hangUp();
    };
  }catch(err){
    console.warn('No connection',err.message);
    line=null;
  }
}
function tell(message){
  if(!line)return;
  if(line.socket.readyState===1)line.socket.send(JSON.stringify(message));
  else if(!Array.isArray(message))line.todo.push(message);
}
function hangUp(){
  const old=line;
  line=null;
  try{old?.socket.close();}catch{}
  if(ui.mode==='wait')alone();
  else if(ui.round){
    // The world goes on right where it was.
    const {round}=ui;
    ui.round=null;
    if(!ui.g.over){
      round.alone(()=>temper());
      notify('CONNECTION LOST. YOU PLAY ALONE');
    }
  }
  // Friends with my link should find me here.
  if(wanted&&old)setTimeout(connect,3000);
}
function hear(m){
  heardAt=performance.now();
  if(m.b)return ui.round?.apply(m);
  switch(m.t){
    case 'auth':return sync(m);
    case 'reward':
      sync(m);
      for(const reward of m.rewards){
        const words='+1 '+reward.toUpperCase()+' EARNED';
        ui.reward=ui.reward?'+1 VOTE AND +1 IDEA EARNED':words;
        notify(words);
        play.reward();
      }
      return;
    // No spot yet. The server says how long it takes and shows a round meanwhile.
    case 'wait':
      if(ui.mode!=='wait')return;
      if(!ui.queue)status.textContent=(m.name?'Waiting for a spot next to '+m.name:'Every round is full')+(m.left?'. '+m.left+' seconds at most':'');
      release();
      ui.queue={name:m.name,ahead:m.ahead,left:m.left,at:ui.t};
      giveUp=Infinity;
      return;
    case 'watch':
      if(ui.mode!=='wait')return;
      look(new Round(m,()=>{},effect,true));
      return;
    case 'dark':
      if(ui.mode==='wait')unlook();
      return;
    case 'knock':ui.knock=m.name;notify(m.name+' WAITS FOR YOUR NEXT ROUND');return;
    case 'guest':ui.guest=true;if(ui.round)notify('OFFLINE. NO BALLOT REWARDS');return;
    case 'start':
      if(ui.mode!=='wait')return tell({t:'leave'});
      if(ui.queue)play.start();
      begin(new Round(m,tell,effect));
      if(m.was)view.effect('in',m.was,ui.g);
  }
}
async function invite(){
  const link='https://slopraider.com/#join='+myCode;
  wanted=true;
  connect();
  try{await navigator.clipboard.writeText(link);}catch{
    // Older browsers only copy what is selected.
    try{
      const box=document.createElement('textarea');
      box.value=link;
      box.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
      document.body.appendChild(box);
      box.select();
      const copied=document.execCommand('copy');
      box.remove();
      if(!copied)throw Error('Not copied');
    }catch{window.prompt?.('Send this link to a friend:',link);return;}
  }
  notify('LINK COPIED. SEND IT TO A FRIEND');
}
function notify(words){
  ui.toast=words;
  ui.expires=ui.t+200;
  status.textContent=words;
}

// Watch a round while there is no spot in one.
function look(round){
  Object.assign(ui,{round,g:round.g,joined:[]});
  heardAt=performance.now();
  view.watch(ui.g);
  warm=warmUp(themeOf(ui.g));
}
function unlook(){
  if(!ui.round)return;
  ui.round=null;
  demo();
}
let steer;
const crowd=n=>[{name:'YOU'},...computers(n)].map((c,seat)=>({...c,seat}));
const anySeed=()=>Math.floor(Math.random()*4294967296);
function demo(){
  ui.g=create(anySeed(),crowd(3));
  // Big enough to have some fun with.
  ui.g.blobs.forEach((p,i)=>{
    const r=[3,3.6,2.4,1.8][i];
    Object.assign(p,{m:r*r,r,top:r,tier:2,brain:temper()});
  });
  steer=pilot({pace:12,aim:.8});
  view.watch(ui.g);
}
let warm=[][Symbol.iterator]();
function mode(next){
  ui.mode=next;
  letGo();
  ui.hover=ui.down='';
  if(next!=='play')release();
  status.textContent={title:'Slop Raider',wait:'Starting',play:'Playing',paused:'Paused'}[next]??status.textContent;
}
function start(now){
  if(ui.mode==='wait'&&!now)return;
  unlook();
  mode('wait');
  play.start();
  window.focus();
  // The browser only lends the mouse right after a click.
  grab();
  Object.assign(ui,{queue:null,round:null,reward:'',guest:false});
  giveUp=ui.t+270;
  connect();
  if(!line)return alone();
  tell({t:'play',join:now?undefined:joinCode()});
}
function begin(round,g=round.g){
  Object.assign(ui,{round,g,hint:true,record:false,hold:0,owed:0,knock:'',queue:null,joined:[],from:g.p.r,grown:false,since:g.time,second:99,called:false,yaw:angleOf(g.p.aim),pitch:0,sight:null});
  heardAt=performance.now();
  view.watch(g);
  warm=warmUp(themeOf(g));
  mode('play');
  grab();
  if(ui.guest)notify('OFFLINE. NO BALLOT REWARDS');
}
// Without a server there are only computer blobs to eat.
function alone(){
  tell({t:'leave'});
  const g=create(anySeed(),crowd(4));
  for(const p of g.blobs)if(p!==g.p)p.brain=temper();
  begin(null,g);
  notify('OFFLINE. NO BALLOT REWARDS');
}
let spotted=-99;
function effect(type,x,p=ui.g.p,s){
  const {g}=ui,mine=p===g.p;
  if(type==='join'){
    // The name may still change, so remember who it is.
    if(!mine)ui.joined=[...ui.joined.filter(j=>j.blob!==p),{blob:p,until:ui.t+220}].slice(-3);
    if(p.name===ui.knock)ui.knock='';
    if(ui.mode==='play'){play.tap();status.textContent=p.name+' joined';}
    return;
  }
  view.effect(type,x,g,p,s);
  if(ui.mode==='title'||ui.mode==='wait')return;
  const buzz=n=>{try {navigator.vibrate?.(n);}catch{}};
  switch(type){
    case 'shoot':return play.shoot(mine?1:.3*loud(p),!!p.powers.sauce);
    case 'hit':if(mine&&(x.kind!==KING||kingAction(g)==='bite'))play.hit();return;
    case 'splash':return;
    case 'scream':
      play.scream(mine?Math.max(.5,loud(x)):loud(x));
      if(mine){buzz(20);status.textContent='The chest runs away screaming';}
      return;
    case 'trip':return play.trip(loud(x));
    case 'whizz':if(mine)status.textContent='The slime flies off like a balloon';return;
    case 'block':case 'clang':if(s){if(x===g.p)play.clang();return;}break;
    case 'sting':
      if(s&&x===g.p)play.hit();
      if(mine&&!(s&&g.guest)){play.sting();ui.hold=0;buzz(20);}
      return;
    // Just a nudge, whoever it is.
    case 'bump':if(mine||x===g.p){play.bump();buzz(8);}return;
    case 'splat':
      if(x===g.p){play.splat(1);buzz(30);status.textContent='You splatted '+p.name;}
      else if(mine){play.hurt();buzz(80);status.textContent=x.name+' splatted you';}
      else play.splat(.4*loud(p));
      return;
  }
  if(!mine){
    if(type==='feast'||type==='over')play.feast();
    return;
  }
  const share=x?.r/p.r;
  switch(type){
    case 'pop':case 'eat':
      if(type==='eat'&&x.hidden>g.time)break;
      play.bite(share);
      if(share>.8){
        ui.hold=Math.max(ui.hold,2);
        buzz(10);
      }
      break;
    case 'leap':if(p.powers.boots)play.leap();else play.hop();break;
    case 'land':return;
    case 'hurt':play.hurt();buzz(40);break;
    case 'tier':
      play.tier();
      status.textContent='You can eat '+kinds[x].plural.toLowerCase();
      break;
    case 'feast':play.feast();ui.hold=8;break;
    case 'over':play.feast();break;
    // It only whistles once it is close.
    case 'moon':play.call();break;
    case 'spot':
      if(ui.t-spotted>40){spotted=ui.t;play.spot();}
      break;
    case 'relic':
      play.relic();
      status.textContent=relics[x.relic].label.toLowerCase();
      break;
    default:play[type]?.();
  }
}
function finish(){
  const {g}=ui,{p}=g,table=ranking(g);
  ui.round=null;
  ui.record=ui.grown&&p.top>ui.best;
  if(ui.record){ui.best=p.top;save(bestKey,ui.best);}
  ui.endedAt=ui.t;
  mode('over');
  status.textContent=(g.champ===p?'You ate the moon. ':g.champ.name+' ate the moon. ')+size(p.r).toFixed(1)+' metres. '+
    'Top 3: '+table.slice(0,3).map(b=>b===p?'you':b.name).join(', ')+'. You ate '+
    kinds.filter(k=>p.ate[k.id]).map(k=>p.ate[k.id]+' '+k.plural.toLowerCase()).join(', ');
}

// --- Hands on ---
// WASD walks and the mouse looks, as in any shooter. Without a mouse the left and right
// arrows turn, and on a phone one thumb walks while the other aims.
const walks={ArrowUp:[1,0],KeyW:[1,0],ArrowDown:[-1,0],KeyS:[-1,0],KeyA:[0,-1],KeyD:[0,1]},turns={ArrowLeft:-1,KeyQ:-1,ArrowRight:1,KeyE:1};
const triggers=['KeyF','KeyJ'],held=new Set();
const STEEPEST=1.35;
let spin=0,thumb=null,mouse=null,trigger=false;
const locked=()=>document.pointerLockElement===main;
function grab(){
  if(ui.touch||locked())return;
  // Some browsers answer with a promise, others with nothing.
  try{main.requestPointerLock?.()?.catch?.(()=>{});}catch{}
}
function release(){try{if(locked())document.exitPointerLock();}catch{}}
function letGo(){
  held.clear();
  ui.stick=thumb=null;
  trigger=ui.fire=ui.jump=false;spin=0;
}
function turn(dx,dy){
  ui.yaw=(ui.yaw+dx)%(2*Math.PI);
  ui.pitch=Math.max(-STEEPEST,Math.min(STEEPEST,ui.pitch-dy));
}
// What is nearest to the crosshair, and how far off it is.
function closest(){
  const {g}=ui,p=g.p;
  let best=.2,found=null;
  const look=(t,z)=>{
    const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy);
    if(d>(FLIGHT-1)*p.r+t.r||d<1e-6)return;
    const side=Math.atan2(dy,dx)-ui.yaw,yaw=Math.atan2(Math.sin(side),Math.cos(side)),off=Math.max(0,Math.abs(yaw)-Math.atan(t.r/d)*.6);
    if(off+d/p.r*.004<best){best=off+d/p.r*.004;found={t,yaw,off,pitch:Math.atan2(z+t.r*.8-EYE*p.r-p.z,d)};}
  };
  for(const t of g.things)if(typeof t.kind==='number'&&!t.dead&&!(t.hidden>g.time)&&t.r>.18*p.r&&t.r<2.2*p.r&&(t.kind!==KING||kingAction(g)==='bite'))look(t,0);
  for(const b of g.blobs)if(b!==p)look(b,b.z);
  return found;
}
// One tick of the hands: turn, help thumbs and keys a little, and pull the trigger.
function handle(){
  const {g}=ui;
  let way=0;
  for(const code of held)way+=turns[code]||0;
  spin=way?Math.min(1,spin+.08):0;
  if(way)turn(Math.sign(way)*(.016+.032*spin),0);
  // The mouse is still free: the edges of the screen turn, too.
  ui.free=ui.steer==='mouse'&&!ui.touch&&!locked();
  if(ui.free&&mouse){
    const x=mouse.x/innerWidth*2-1;
    if(Math.abs(x)>.8)turn(Math.sign(x)*(Math.abs(x)-.8)*.22,0);
  }
  ui.fire=trigger;
  if(ui.steer!=='mouse'||ui.touch){
    // Nobody can aim up and down with arrows, and hardly with a thumb.
    const near=closest(),calm=ui.touch&&thumb?.fresh>0?.04:.16;
    if(thumb)thumb.fresh--;
    ui.pitch+=((near?near.pitch:-.06)-ui.pitch)*calm;
    if(near&&ui.touch&&near.off<.12)ui.yaw+=near.yaw*.05;
  }
  ui.sight=lookAt(g,g.p,aimOf(ui.yaw),tiltOf(ui.pitch));
  // On a phone the gun goes off by itself when there is something worth it in front.
  if(ui.touch&&ui.sight){
    const {hit,blob}=ui.sight;
    if(hit.kind===KING){
      if(kingAction(g)==='bite')ui.fire=true;
    }else if(blob?!hit.spared&&!hit.safe:hit.mode!=='run'&&hit.r<1.5*g.p.r)ui.fire=true;
  }
}
// Everything my hands do in one tick, as one number for the server.
function orders(){
  let ahead=0,side=0;
  for(const code of held)if(walks[code]){ahead+=walks[code][0];side+=walks[code][1];}
  if(ui.stick&&Math.hypot(ui.stick.dx,ui.stick.dy)>.18){ahead=-ui.stick.dy;side=ui.stick.dx;}
  const walk=ahead||side?1+aimOf(ui.yaw+Math.atan2(side,ahead)):0;
  return order(walk,aimOf(ui.yaw),tiltOf(ui.pitch),ui.fire,ui.jump||held.has('Space'));
}
function activate(id){
  unlock();
  if(id!=='sound')play.tap();
  if(id==='start')start();
  if(id==='again'&&ui.t-ui.endedAt>75)start();
  if(id==='now')start(true);
  if(id==='invite')invite();
  if(id==='back'){tell({t:'leave'});unlook();mode('title');}
  if(id==='pause'){
    if(ui.mode==='play'){mode('paused');rest();}
    else if(ui.mode==='paused'){mode('play');grab();}
  }
  if(id==='resume'){mode('play');grab();}
  if(id==='leave'){tell({t:'leave'});ui.round=null;demo();mode('title');}
  if(id==='sound'){ui.mute=!ui.mute;save(muteKey,ui.mute);setMute(ui.mute);play.tap();}
}
const primary={title:'start',over:'again',paused:'resume'};
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const {code}=e,ok=code==='Space'||code==='Enter';
  if(ok&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
  const hand=walks[code]||turns[code]||triggers.includes(code);
  if(!hand&&!ok&&!['Escape','KeyP','KeyM'].includes(code))return;
  e.preventDefault();
  if(e.repeat)return;
  if(ui.mode==='play'&&(hand||ok)){
    unlock();
    ui.touch=false;
    held.add(code);
    if(turns[code])ui.steer='keys';
    if(triggers.includes(code)||code==='Enter')trigger=true;
  }
  else if(code==='KeyM')activate('sound');
  else if(ok){if(primary[ui.mode])activate(primary[ui.mode]);}
  else if(!hand)activate('pause');
});
window.addEventListener('keyup',e=>{
  held.delete(e.code);
  if(triggers.includes(e.code)||e.code==='Enter')trigger=false;
});
function away(){
  letGo();mouse=null;
  if(ui.mode==='play')activate('pause');
  rest();
}
window.addEventListener('blur',away);
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else heardAt=performance.now();});
// Escape gives the mouse back, and that is a break.
let had=false;
document.addEventListener('pointerlockchange',()=>{
  if(had&&!locked()&&ui.mode==='play')activate('pause');
  had=locked();
  // It took a while, and the round is not on any more.
  if(had&&ui.mode!=='play'&&(ui.mode!=='wait'||ui.queue))release();
});
try{window.parent.addEventListener('hashchange',()=>{ui.invited=!!joinCode();});}catch{}
const spot=e=>({x:e.clientX*canvas.width/innerWidth,y:e.clientY*canvas.height/innerHeight});
const within=(at,[x,y,r])=>Math.hypot(at.x-x,at.y-y)<r*1.25;
window.addEventListener('pointerdown',e=>{
  unlock();
  ui.touch=e.pointerType!=='mouse';
  if(ui.mode!=='play'||e.target instanceof HTMLButtonElement)return;
  if(!ui.touch){
    ui.steer='mouse';
    grab();
    if(!e.button)trigger=true;
    return;
  }
  const at=spot(e),{fire,jump}=view.spots(),id=e.pointerId;
  if(within(at,jump))ui.jump=id;
  else if(within(at,fire)){trigger=true;thumb={id,...at,fresh:0,fire:true};}
  else if(at.x<canvas.width*.45){if(!ui.stick)ui.stick={id,...at,dx:0,dy:0};}
  else if(!thumb)thumb={id,...at,fresh:0};
});
window.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){
    mouse={x:e.clientX,y:e.clientY};
    if(ui.mode!=='play')return;
    ui.touch=false;
    if(e.movementX||e.movementY){
      ui.steer='mouse';
      // Some browsers report a wild jump now and then.
      const fine=n=>Math.max(-250,Math.min(250,n||0))*.0023;
      turn(fine(e.movementX),fine(e.movementY));
    }
    return;
  }
  const at=spot(e),s=ui.stick;
  if(thumb?.id===e.pointerId){
    const k=.0085/view.dot;
    turn((at.x-thumb.x)*k,(at.y-thumb.y)*k*.8);
    Object.assign(thumb,at,{fresh:12});
    return;
  }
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
  if(e.pointerType==='mouse'){trigger=false;return;}
  if(ui.stick?.id===e.pointerId)ui.stick=null;
  if(ui.jump===e.pointerId)ui.jump=false;
  if(thumb?.id===e.pointerId){if(thumb.fire)trigger=false;thumb=null;}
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
  if(ui.mode==='wait'&&ui.round){
    ui.round.step(0);
    view.step(g);
    if(!g.over){
      ui.endedAt=ui.t;
      if(performance.now()-heardAt>4000)hangUp();
    }else if(ui.t-ui.endedAt>150)unlook();
  }else if(ui.mode==='title'||ui.mode==='wait'){
    tick(g,steer?.(g)||0,effect);
    if(g.over)demo();
    else view.step(g);
    // Too slow to wait for. Perhaps the next round.
    if(ui.mode==='wait'&&ui.t>giveUp)hangUp();
  }else if(ui.mode==='play'||ui.mode==='paused'&&ui.round){
    // Freeze for a moment on a big bite, so that it lands. The server doesn't, so catch up.
    if(ui.hold>0){
      ui.hold--;
      if(!ui.round)return;
      if(ui.owed<5){ui.owed++;return;}
    }
    advance();
    if(ui.owed>0&&ui.g===g&&!g.over){ui.owed--;advance();}
    if(ui.round&&performance.now()-heardAt>4000)hangUp();
  }else if(ui.mode==='over')view.step(g);
}
function advance(){
  const {g}=ui,playing=ui.mode==='play';
  if(g.over)return;
  if(playing)handle();
  const k=playing?orders():0;
  if(ui.round)ui.round.step(k);else tick(g,k,effect);
  // A big blob that was handed out isn't a record yet, not even with the moon in it.
  if(!g.over&&g.p.top>ui.from*1.1)ui.grown=true;
  view.step(g);
  if(playing){countDown();warn();if(view.scout(ui))play.glint();if(view.trackKing(ui))play.crown();}else view.alarm=view.kingMark=null;
  if(g.time-ui.since>420)ui.hint=false;
}
// The last seconds before the moon lands, each of them once, also when the server mends the clock.
function countDown(){
  const call=lastCall(ui.g),was=ui.second;
  if(!call||call.seconds>=was)return;
  ui.second=call.seconds;
  if(call.seconds>LAST)return;
  play.tick(call.seconds);
  if(call.seconds<5&&was>4)play.moon();
}
// The arrow for a hunter that I can't see. Its picture says who, and this says it aloud.
const sides={left:'on your left',right:'on your right',behind:'behind you',ahead:'in front of you'};
function warn(){
  const news=view.guard(ui);
  if(!news)return;
  const {t,side}=view.alarm,name=title(t).toLowerCase();
  if(news==='hop')play.alarm();
  status.textContent=(news==='hop'?'Hop! ':'')+name[0].toUpperCase()+name.slice(1)+' '+sides[side];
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
    // Together the clock doesn't wait for a slow phone.
    elapsed+=Math.min(ui.round?300:100,dt);
    while(elapsed>=1000/60-.01){elapsed-=1000/60;step();}
    if(ui.g.over&&(ui.mode==='play'||ui.mode==='paused'))finish();
    view.scene.prepare(warm.next().value);
    ui.ahead=ui.hold?0:Math.min(1,elapsed/(1000/60));
    ui.thumb=thumb;
    view.draw(ui);
    // Announce changes of instruction without reading out every change in size.
    const action=ui.mode==='play'?kingAction(ui.g):'';
    if(action&&action!==ui.lastKingAction)status.textContent='Slop King. '+kingTips[action];
    ui.lastKingAction=action;
    const call=ui.mode==='play'&&!ui.called&&lastCall(ui.g);
    if(call){ui.called=true;status.textContent=call.line+' seconds. '+call.advice;}
    updateButtons();
    if(ui.mode==='play')music(Math.min(ui.g.p.tier,KING),!!ui.g.king||!!ui.g.moon);
    // Two seconds of dropped frames cost a quarter of the resolution.
    if(ui.mode==='play'&&dt<100){
      frames++;
      if(dt>24)slow++;
      if(frames>=120){
        if(slow>50&&quality>.4){quality*=.75;view.scene.coarse=1/quality;resize();}
        frames=slow=0;
      }
    }
  }catch(err){console.error('Frame failed',err);}
}
requestAnimationFrame(frame);
