// The game in the browser: what is going on, and what fingers and pencils do. `glass.mjs` paints it.
import {Link} from './link.mjs';
import {Land,legPath} from './scene.mjs';
import {Track,HILL,HILL_WIDE,HILL_HIGH} from './track.mjs';
import {legs,cleanLine,REACH,GRID,INK} from './legs.mjs';
import {CRAYONS,STROKES,POINTS,cleanDoodle,measure} from './doodles.mjs';
import {Sticker,INKY} from './paint.mjs';
import {Sound} from './sound.mjs';
import {Glass} from './glass.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('#game'),status=document.querySelector('#status');
const AUTH='slopraider_auth_v1',MINE='doodle_derby_v1';
const read=key=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
const keep=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));}catch{}};
const outside=(what,v)=>{try{window.parent?.SlopBallot?.[what]?.(v);}catch{}};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k);
export const nth=n=>n+(n===1?'ST':n===2?'ND':n===3?'RD':'TH');

const known=read(MINE)||{};
const saved={sound:known.sound!==false,races:Number(known.races)||0,met:{...known.met},d:cleanDoodle(known.d)};
const store=()=>keep(MINE,saved);
const sound=new Sound(saved.sound);
let now=performance.now();
function say(words){if(status.textContent!==words)status.textContent=words;}

// Everything that glass.mjs needs to know.
const game={
  mode:'paper',saved,sound,now,
  paper:{strokes:saved.d?.s.map(k=>k.slice())||[],color:0,line:null,id:null,born:saved.d?now-999:0,box:null,look:[0,0],note:''},
  race:{on:false,racers:new Map(),me:0,phase:'ready',ends:0,offset:null,bits:[],toast:null,hill:null,pick:0,rewards:null,hop:null},
  pad:{line:null,ink:0,id:null,hill:false},
  get me(){return this.race.racers.get(this.race.me);},
  // What time it is in the race, on the server.
  get clock(){return this.race.offset===null?0:now/1000+this.race.offset;},
  get drawsHill(){const {race}=this;return race.on&&(!!this.me?.done||race.phase==='rest')&&!race.sent;},
  toast,sparks,store,sendHill,go,leave,sheetChanged,
  sketch(strokes){this.paper.strokes=strokes;this.paper.born=now;this.paper.note='';sheetChanged();sound.play('eyes');},
  hide(r){link.send({t:'hide',id:r.id});r.scribbled=true;this.race.pick=0;sound.play('scratch');}
};
const {paper,race,pad}=game;
const glass=new Glass(game,canvas,main);

// --- The sheet of paper ---
const points=()=>paper.strokes.reduce((n,k)=>n+(k.length-1)/2,0);
function sheetChanged(){
  const d=cleanDoodle({s:paper.strokes});
  paper.box=d&&measure(d);
  if(!d)paper.born=0;
  saved.d=d;store();
}
sheetChanged();
function paperMode(words){
  Object.assign(race,{on:false,offset:null,hop:null});
  Object.assign(pad,{line:null,id:null});
  game.mode='paper';paper.note=words;say(words||'Draw anything');
}
function go(){
  if(!saved.d||game.mode!=='paper')return;
  sound.play('pop');
  paper.note='';paper.line=null;
  race.hop={from:now,land:0,sticker:new Sticker(saved.d)};
  game.mode='race';
  link.go(saved.d);
}
function leave(){link.leave();paperMode('');sound.play('click');}

// --- News ---
const link=new Link(hear,()=>{const a=read(AUTH)||{};return {player_id:String(a.player_id||''),token:String(a.token||''),name:String(a.name||'')};});
function wear(r,line,pop=true){
  r.line=line;r.legs=legs(line);r.front=legPath(r.legs);r.back=legPath(r.legs,-1);
  if(pop)r.pop=0;
}
function meet(c){
  const r={...c,sticker:new Sticker(c.d),legs:null,pop:1,buf:[],x:1,y:.5,a:0,vx:0,vy:0,last:0,flags:0,tilt:0,squash:0,blink:Math.random()*4,step:0};
  if(c.line)wear(r,c.line);
  race.racers.set(r.id,r);
}
function toast(words,long=2.6,color=INKY){race.toast={words,color,from:now,until:now+long*1000};say(words);}
function sparks(x,y,color,n,fast=4){
  for(let i=0;i<n&&race.bits.length<130;i++)race.bits.push({x,y,vx:(Math.random()-.5)*fast*1.6,vy:Math.random()*fast+1,a:Math.random()*6,life:.5+Math.random()*.6,color});
}
function hear(m){
  if(Array.isArray(m)){
    if(!race.on)return;
    const t=m[0]/1000,o=t-now/1000;
    // The quickest news tells best what time it is over there.
    race.offset=Math.abs(o-race.offset)>.6||o>race.offset?o:race.offset+(o-race.offset)*.02;
    for(let i=1;i<m.length;i+=5){
      const r=race.racers.get(m[i]);
      if(!r)continue;
      r.buf.push([t,m[i+1]/100,m[i+2]/100,m[i+3]/100,m[i+4]]);
      if(r.buf.length>30)r.buf.shift();
    }
    return;
  }
  if(m.t==='auth'){
    const {player_id,token,name}=m.auth;
    keep(AUTH,{player_id,token,name});outside('syncAuth',{player_id,token,name});
  }
  if(m.t==='auth'||m.t==='reward'){
    if(m.progress)outside('syncProgress',m.progress);
    if(m.rewards?.length){race.rewards={words:m.rewards.map(w=>'+1 '+w.toUpperCase()).join('  '),until:now+6000};sound.play('reward');}
    return;
  }
  if(m.t==='idle')return paperMode('STILL THERE? RACE IT AGAIN!');
  if(m.t==='full')return paperMode('ALL RACES ARE FULL. TRY AGAIN SOON!');
  if(m.t==='taken')return paperMode('YOU ARE RACING IN ANOTHER TAB');
  if(game.mode!=='race')return;
  if(m.t==='race')return newRace(m);
  if(!race.on)return;
  const r=race.racers.get(m.id);
  if(m.t==='in'){if(!race.racers.has(m.r.id))meet(m.r);}
  else if(m.t==='out')race.racers.delete(m.id);
  else if(m.t==='phase')phase(m);
  else if(m.t==='hill'){race.hill=null;race.sent=m.h;sound.play('hill');}
  else if(!r)return;
  else if(m.t==='name')r.name=m.name;
  else if(m.t==='blank')r.sticker=new Sticker(m.d);
  else if(m.t==='legs'){
    // Our own are on already.
    wear(r,m.p,r.id!==race.me);
    if(r.id!==race.me&&Math.abs(r.x-glass.cam.at)<12)sparks(r.x,r.y,r.sticker.color,4);
  }else if(m.t==='done'){
    r.done=m.time;r.place=m.place;
    for(let i=0;i<14;i++)sparks(race.track.finish,3+Math.random()*2,CRAYONS[1+i%7],1,7);
    if(r.id!==race.me)return;
    race.home=now;race.pick=0;pad.line=null;pad.id=null;saved.races++;store();
    sound.play(m.place===1?'win':'home');
    toast(m.place===1?'YOU WIN!':nth(m.place)+' PLACE!',3,m.place===1?'#e63946':INKY);
  }
}
function newRace(m){
  Object.assign(race,{on:true,me:m.you,phase:m.phase,ends:m.ends,crown:m.crown,best:m.best,last:m.last,offset:m.time-now/1000,
    hill:null,sent:null,pick:0,bits:[],moved:now,farthest:0,home:now,rested:now-(m.phase==='rest'?999:0),beep:9,section:null,need:'wheel',worn:'',watch:m.you});
  race.track=new Track(m.plan);race.land=new Land(race.track);
  race.racers.clear();m.racers.forEach(meet);
  pad.line=null;pad.id=null;
  glass.cut();
  if(race.hop)race.hop.land=now;
  const king=race.racers.get(m.crown);
  if(link.room)toast('NO CONNECTION: BOTS ONLY, NO VOTES',4,'#e63946');
  else if(m.phase==='race')toast('GO GO GO! DRAW SOME LEGS!',3);
  else if(m.phase==='ready')toast(!saved.races?'NOW DRAW ITS LEGS!':king?(king===game.me?'YOU WEAR':king.name+' WEARS')+' THE CROWN':'NEW TRACK! DRAW LEGS',3);
}
function phase(m){
  const before=race.phase;
  race.phase=m.p;race.ends=m.ends;
  if(m.p==='race'&&before==='ready'){race.moved=now;sound.play('go');toast(game.me?.legs?'GO!':'DRAW LEGS OR STAY HERE!',game.me?.legs?1:3);}
  if(m.hurry&&!game.me?.done)toast('HURRY! '+Math.round(m.ends-m.time)+' SECONDS LEFT',2.5,'#e63946');
  if(m.p!=='rest'||before==='rest')return;
  Object.assign(race,{last:m.order,best:m.best,crown:m.crown,rested:now});
  m.order.forEach(([id],i)=>{const o=race.racers.get(id);if(o)o.place=i+1;});
  if(!pad.hill){pad.line=null;pad.id=null;}
}

// --- Pencils ---
const inside=(p,x,y)=>x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h;
const toSheet=(x,y)=>{const s=glass.sheet();return [clamp(Math.round((x-s.x)/s.s*100),0,100),clamp(Math.round((y-s.y)/s.s*100),0,100)];};
function down(e){
  if(e.target?.dataset?.id||e.button>0||paper.line||pad.id!==null)return;
  sound.wake();
  const x=e.clientX,y=e.clientY;
  if(game.mode==='paper'){
    const s=glass.sheet();
    if(!inside({x:s.x-8,y:s.y-8,w:s.s+16,h:s.s+16},x,y))return;
    if(paper.strokes.length>=STROKES||points()>=POINTS-1){paper.note='THE PAPER IS FULL. RACE IT!';return;}
    paper.line=[paper.color,...toSheet(x,y)];paper.id=e.pointerId;paper.note='';
    return;
  }
  if(!race.on||!game.me)return;
  const over=!!game.me.done||race.phase==='rest',p=glass.pad(over);
  if(inside(p,x,y)){
    if(over&&race.sent)return;
    Object.assign(pad,{id:e.pointerId,ink:0,line:[[x,y]],hill:over});
    return;
  }
  // Tapping a rival offers to scribble over that drawing.
  const {cam}=glass;
  let near=1.4;
  race.pick=0;
  for(const r of race.racers.values()){
    const d=Math.hypot(cam.sx(r.seen??r.x)-x,cam.sy(r.y+.4)-y)/cam.u;
    if(r.id!==race.me&&!r.scribbled&&d<near){near=d;race.pick=r.id;race.picked=now;}
  }
}
function move(e){
  const x=e.clientX,y=e.clientY;
  if(paper.line&&e.pointerId===paper.id){
    const [u,v]=toSheet(x,y),k=paper.line,d=Math.hypot(u-k.at(-2),v-k.at(-1)),s=glass.sheet();
    if(d>=2&&points()+(k.length-1)/2<POINTS){k.push(u,v);sound.play('scratch',Math.min(1,d/12));}
    paper.look=[(x-s.x)/s.s*2-1,(y-s.y)/s.s*2-1];
  }else if(pad.line&&e.pointerId===pad.id){
    const [a,b]=pad.line.at(-1),d=Math.hypot(x-a,y-b);
    if(pad.hill){if(d>=3&&pad.line.length<600){pad.line.push([x,y]);sound.play('scratch',.5);}return;}
    const k=glass.scale(glass.pad());
    if(d>=k*.13&&pad.ink<INK&&pad.line.length<118){pad.ink+=d/k;pad.line.push([x,y]);sound.play('scratch',Math.min(1,d/20));}
  }
}
function up(e){
  if(paper.line&&e.pointerId===paper.id){
    paper.strokes.push(paper.line);paper.line=null;
    if(!paper.born){paper.born=now;sound.play('eyes');say('It is alive! Draw on, or press race it.');}
    sheetChanged();
  }
  if(pad.id===null||e.pointerId!==pad.id)return;
  const {line,hill}=pad;
  pad.id=null;pad.line=null;
  if(!race.on||!line||e.type==='pointercancel')return;
  if(hill){if(game.drawsHill&&line.length>3)race.hill=heights(line);return;}
  const r=game.me;
  if(line.length<2||!r||r.done||race.phase==='rest')return;
  const p=glass.pad(),k=glass.scale(p),cx=p.x+p.w/2,cy=p.y+p.h/2,whole=v=>clamp(Math.round(v/k*GRID),-1000,1000);
  const flat=cleanLine(line.flatMap(([x,y])=>[whole(x-cx),whole(cy-y)]));
  if(!flat)return;
  link.send({t:'legs',p:flat});
  wear(r,flat);race.moved=now;sound.play('pop');sparks(r.x,r.y,r.sticker.color,8);
}
// The top of the line, at even distances, in hundredths of the highest hill.
function heights(line){
  const b=glass.hillBox(),out=Array(HILL).fill(0);
  for(let i=1;i<line.length;i++){
    const [ax,ay]=line[i-1],[bx,by]=line[i],n=Math.max(1,Math.ceil(Math.abs(bx-ax)/(b.w/HILL)*2));
    for(let k=0;k<=n;k++){
      const at=Math.round((ax+(bx-ax)*k/n-b.x)/b.w*(HILL+1))-1,v=clamp(Math.round((b.y-(ay+(by-ay)*k/n))/b.h*100),0,100);
      if(at>=0&&at<HILL)out[at]=Math.max(out[at],v);
    }
  }
  return Math.max(...out)<8?null:out;
}
function sendHill(){if(race.hill&&!race.sent){link.send({t:'hill',p:race.hill});race.sent=race.hill;}}
window.addEventListener('pointerdown',down);
window.addEventListener('pointermove',move);
window.addEventListener('pointerup',up);
window.addEventListener('pointercancel',up);

// --- Where everybody is, a tenth of a second ago ---
function follow(r,t,dt){
  const {buf}=r,mine=r.id===race.me;
  r.pop=Math.min(1,r.pop+dt*3.4);
  r.blink-=dt;if(r.blink<-.14)r.blink=1.5+Math.random()*4;
  if(!buf.length)return;
  let i=buf.length-1;
  while(i>0&&buf[i-1][0]>t)i--;
  const b=buf[i],a=buf[i-1]||b,k=b===a?1:clamp((t-a[0])/(b[0]-a[0]||1),0,1.6);
  const x=a[1]+(b[1]-a[1])*k,y=a[2]+(b[2]-a[2])*k,jump=Math.hypot(x-r.x,y-r.y)>6,vx=(x-r.x)/dt,vy=(y-r.y)/dt,was=r.flags;
  r.x=x;r.y=y;r.a=a[3]+(b[3]-a[3])*k;r.flags=b[4];
  if(jump)return;
  const bump=vy-r.last,close=Math.abs(x-glass.cam.at)<14,wet=r.flags&1;
  r.vx+=(vx-r.vx)*Math.min(1,dt*10);r.vy+=(vy-r.vy)*Math.min(1,dt*18);
  r.squash+=(clamp(bump*.05,-.35,.35)-r.squash)*Math.min(1,dt*14);
  r.tilt+=(clamp(-r.vy*.03+r.vx*.012,-.45,.45)-r.tilt)*Math.min(1,dt*9);
  if(wet&&!(was&1)&&close){sparks(x,y,'#48b4e8',12,6);if(mine)sound.play('splash');}
  if(mine&&r.flags&2&&!(was&2))sound.play('plane');
  if(mine&&vy>9&&r.last<6&&!(r.flags&7))sound.play('boing');
  if(mine&&bump>5)sound.play('thud',clamp(bump/18,0,1));
  r.last=vy;
  // A tick and some dust for every quarter turn.
  const turn=Math.floor(r.a/1.571);
  if(turn===r.step)return;
  r.step=turn;
  if(!close||r.flags&6||race.phase!=='race')return;
  sparks(x-.2,y-(wet?0:Math.min(r.legs?.far||.5,1)),wet?'#8fd3f4':'#cbb58b',wet?3:1,3);
  if(mine)sound.play(wet?'splash':'step',Math.random());
}

// --- Every frame ---
let before=0,slow=16;
function frame(){
  requestAnimationFrame(frame);
  now=game.now=performance.now();
  const raw=now-before,dt=clamp(raw/1000,.001,.05);
  before=now;
  // Too slow for this phone? Fewer pixels.
  slow=slow*.98+(raw<200?raw:16)*.02;
  if(slow>25&&glass.sharp>1){glass.sharp=glass.sharp>1.5?1.5:1;slow=16;}
  try{
    link.tick(now);
    if(race.on)for(const r of race.racers.values())follow(r,game.clock-.11,dt);
    glass.draw(dt);
  }catch(err){console.error('Frame failed:',err);}
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  pad.line=paper.line=null;pad.id=null;
  for(const r of race.racers.values())r.buf.length=0;
});
say('Draw anything. It will come alive and race.');
requestAnimationFrame(frame);
