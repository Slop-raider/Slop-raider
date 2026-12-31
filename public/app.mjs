import {daily,N,HZ,LIMIT,FINISH,runner,advance,clamp,bend,record,bound,shift,spread,step,valid,wet,elevation,replay} from './walk.mjs';
import {g,local,back,pen,ink,cream,coral,line,rect,dot,oval,box,words,meadow,sky,track,roadside,critter,toe,hint,butterfly,tau} from './art.mjs';
import {layout,top,deck,editBar,begin,find,hits,hit,btn,panel,icon,action} from './ui.mjs';
import {Link} from './link.mjs';

const $=id=>document.getElementById(id);
const canvas=$('c'),ctx=canvas.getContext('2d');
const read=k=>{try{return JSON.parse(localStorage.getItem('wiggle-'+k));}catch{return null;}};
const save=(k,v)=>{try{localStorage.setItem('wiggle-'+k,JSON.stringify(v));}catch{}};
let l,dpr,background,hot,pressed,pointer,drag,scrubbing=false;
let view='teach',modal=null,muted=!!read('mute'),notice='',until=0;
let course,paths,face,selected,phase,playing,history,best,field={},audio;
let signedIn=false;
let now=0,previous=0,mouse=[0,0],focus='',race=[],result,clock=0,particles=[],lastSync=0;
const clockText=tick=>(tick/HZ).toFixed(2)+' s';
const rankText=n=>n+(['th','st','nd','rd'][n]||'th');
const taught=()=>paths.some(Boolean);
function notify(text,time=2.6){
  notice=text; until=now+time;
  $('status').textContent=text;
}
function persist(){save('pad',{date:course.date,paths,face,best});}
function setup(date){
  cancel();
  course=daily(date);
  const a=read('pad'),same=a?.date===course.date && valid(course,a.paths);
  paths=same?a.paths:course.legs.map(()=>null);
  face=same&&a.face===-1?-1:1;
  best=same&&a.best&&valid(course,a.best.paths)?a.best:null;
  selected=-1; phase=0; playing=taught();history=[];
  field={}; modal=drag=pointer=null; view='teach';race=[];
}
setup();
const link=new Link(m=>{
  if(m.t==='auth')signedIn=true;
  if(['guest','lost','taken'].includes(m.t))signedIn=false;
  if(m.t==='field'){
    if(course.date!==m.date){setup(m.date);notify('A new daily course is ready!');}
    field=m;
    if(m.best && (!best||m.best.tick<=best.tick)){best=m.best;persist();}
  }
  if(m.t==='taken')notify('Another tab is saving your runs.');
  if(m.t==='reward'&&m.granted)notify(m.kind==='vote'?'+1 vote for reaching 10 m!':'+1 idea for finishing!');
});
function blip(freq=450,end=640,duration=.11,volume=.07){
  if(muted)return;
  try {
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const t=audio.currentTime, osc=audio.createOscillator(),v=audio.createGain();
    osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.008);
    v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(v);v.connect(audio.destination);osc.start(t);osc.stop(t+duration+.01);
  }catch{}
}
function resize(){
  l=layout(window.innerWidth,window.innerHeight);
  dpr=Math.min(window.devicePixelRatio||1,2,3000/window.innerWidth);
  canvas.width=Math.round(window.innerWidth*dpr);canvas.height=Math.round(window.innerHeight*dpr);
  background=null;
}
resize(); window.addEventListener('resize',resize);
function snapshot(){
  history.push({paths,face,selected});
  if(history.length>60)history.shift();
}
function pick(i){selected=i;until=0;}
function put(p){
  paths=paths.map((v,i)=>i===selected?p:v);persist();
}
function undo(){
  if(!history.length)return notify('Draw a step to undo it.');
  ({paths,face,selected}=history.pop());playing=taught();persist();
  if(!playing)phase=0;
}
function reset(){
  if(!taught()&&face===1)return;
  snapshot(); paths=paths.map(()=>null);phase=0;playing=false;face=1;pick(-1);persist();
}
function turn(){
  if(view==='run'){
    const {r,entry}=race[0];
    if(entry.turns.length>=100)return;
    if(entry.turns.at(-1)===r.tick)entry.turns.pop();
    else entry.turns.push(r.tick);
    r.face*=-1;face=r.face;link.send({t:'turn',tick:r.tick});
  }else if(view==='teach'){snapshot(); face*=-1;persist();}
  blip(420,220);
}
function play(){
  if(!taught()){open('help');return;}
  if(playing)notify('Paused. Drag a foot to adjust this pose.');
  playing=!playing;
}
function scrub(t){playing=false;phase=t;}
function copy(){
  snapshot();paths=spread(course,paths[selected],selected);persist();
  playing=true;notify('Copied with alternating steps!');
}
function offset(n){
  snapshot();put(shift(paths[selected],n));
  notify(n>0?'Shifted ¼ second later':'Shifted ¼ second earlier',1.3);
}
function clear(){
  snapshot();put(null);pick(-1);
  if(!taught()){playing=false;phase=0;}
}
function open(id){modal=id;until=0;if(id==='race')link.send({t:'field'});}
function close(){modal=null;if(view!=='teach'&&race[0]?.r.done)teach();}
function example(){
  snapshot();pick(course.legs.length-1);put(step(1.05));face=1;persist();
  playing=true;phase=0;close();notify('One step! Draw another or copy it.');
}
function teach(){
  if(view==='run' && !race[0].r.done)link.send({t:'update',tick:race[0].r.tick});
  view='teach';modal=null;race=[];particles=[];until=0;playing=taught();pick(-1);persist();
}
function start(group=false) {
  if(!taught()&&!group)return open('help');
  const entry=group?best:{face,paths,turns:[],name:'YOU'};
  if(!entry)return;
  const entries=[entry];
  if(group){
    entries.push(...(field.ghosts||[]));
    for(let i=entries.length-1;i<5;i++){
      const n=[1.06,.79,.63,.94,.88][i];
      const p=course.legs.map((_,j)=>step(n,j*Math.PI+(i*.68)));
      if(i>2)p[0]=null;
      const bot={paths:p,face:1,turns:[],name:'Pace '+(i+1),bot:true};
      const state=replay(course,bot);
      if(state.done)entries.push({...bot,tick:state.tick});
    }
  }
  view=group?'race':'run';modal=null;until=0;clock=0;lastSync=0;particles=[];
  race=entries.map((entry,i)=>({entry,r:runner(course,entry.paths,entry.face),name:i?entry.name:'YOU'}));
  if(!group)link.send({t:'run',date:course.date,paths,face});
  blip(300,850,.24);
}
function finish(){
  const {r,entry}=race[0], group=view==='race';
  const faster=r.done && (!best||best.tick>r.tick);
  if(!group && faster){best={...entry,tick:r.tick};persist();}
  const rank=1+race.filter(x=>x.entry.tick<r.tick).length;
  result={faster,group,rank,done:r.done,tick:r.tick,far:r.far};
  if(r.done) {
    for(let i=0;i<120;i++)particles.push({x:Math.random(),y:Math.random()-.45,v:Math.random()+.2,a:Math.random()*tau});
    blip(470,1250,.4);
  }
  modal='result';
}
function simulate(dt){
  if(modal)return;
  if(view==='teach'){
    if(playing&&!scrubbing)phase=(phase+dt/2)%1;
    return;
  }
  clock+=dt;
  const r=race[0].r;
  while(r.tick<Math.floor(clock*HZ)&&r.tick<LIMIT&&!r.done){
    for(const lane of race){
      const o=lane.r;
      if(view==='race'&&!o.done&&lane.entry.turns.includes(o.tick))o.face*=-1;
      const wasWet=wet(course,o.x);
      advance(o);
      if(o===r){
        if(!wasWet&&wet(course,o.x))blip(450,90,.33);
        else if(o.tick%30===0&&Math.abs(o.v)>.2)blip(160,60,.08,.037);
      }
    }
  }
  if(view==='run' && (r.tick-lastSync>=60 || r.done || r.tick>=LIMIT)){
    link.send({t:'update',tick:r.tick});lastSync=r.tick;
  }
  if(r.done||r.tick>=LIMIT)finish();
}
function editor(t){
  const {w,h,zoom,compact,x,ground,grass}=l;
  const extent=Math.max(1,...paths.map((p,i)=>!p?0:Math.max(...p.map(v=>Math.abs(course.legs[i].x+v[0])))));
  const s=l.drawScale=Math.min(l.s,(x-7)/(extent+28));
  if(!background){
    background=document.createElement('canvas');background.width=canvas.width;background.height=canvas.height;
    pen(background.getContext('2d'));local(0,0,dpr*zoom);
    meadow(w,h,grass,compact?.67:1,1);
    back();pen(ctx);
  }
  g.drawImage(background,0,0,w,h);
  butterfly(w*(compact?.19:.228),grass-(compact?173:125),t,compact?.86:1.04);
  const toward=face===1?course.legs.length-1:0;
  const dx=clamp((mouse[0]-x)/130,-1,1)*face,dy=clamp((mouse[1]-ground+150*s)/115,-1,1);
  local(x,ground,s*face,0,s);
  oval(0,5,222,31,'rgba(63,102,24,.23)');
  for(const [i,p] of paths.entries()){
    const [u,v]=toe(course.legs[i],p,phase);
    oval(u,course.legs[i].y+13,26,8,'rgba(62,95,24,.24)');
    const radius=Math.max(32*s,compact?21:24);
    hit('foot'+i,x+u*s*face-radius,ground+v*s-radius,2*radius,2*radius,()=>pick(i),'Foot '+(i+1),true);
  }
  critter(course,paths,phase,t,{look:mouse[0]?[dx,dy]:[.5,.4],expression:drag?'oh':'',edit:true,selected,hover:hot?.startsWith('foot')?Number(hot.slice(4)):-1,drag});
  if(drag && drag.points.length>=2){
    const l=course.legs[drag.i];
    line(drag.points.flatMap(([u,v])=>[u+l.x,v+l.y]),'rgba(47,73,55,.52)',7);
    line(drag.points.flatMap(([u,v])=>[u+l.x,v+l.y]),cream,4);
  }
  back();
  if(!taught()&&!drag){
    const a=course.legs[toward];
    const compactHint=compact||w/2/s-Math.abs(a.x)<211;
    const k=compactHint?Math.min(s,(w/2-Math.abs(a.x)*s-6)/112,(l.y-ground+18*s)/161):s;
    local(x+a.x*s*face,ground+a.y*s,k);hint(0,0,t,false,compactHint);back();
  }
  top(w,compact,muted,open,()=>{muted=!muted;save('mute',muted);if(!muted)blip();},course);
  deck(l,{play,playing,phase,turn,undo,reset,canUndo:!!history.length,go:()=>start(),scrub});
  if(paths[selected]&&!drag)editBar(l,{selected,copy,shift:offset,clear});
}
function raceView(t) {
  const {w,h,compact}=l, {r}=race[0],group=view==='race';
  const scale=group?(w-138)/FINISH:Math.min(156,w/5.15);
  const origin=group?64:w*.32-scale*r.x;
  const spacing=(h-197)/race.length;
  const base=group?119+spacing*.7:h*.666;
  const k=group?spacing*.23:scale*.67;
  sky(w,base,compact?.62:1,r.tick/HZ,group?0:r.x*scale);
  box(0,base,w,h-base,'#70bc41');
  if(!group)roadside(w,h,base,compact?.6:1,scale*r.x,t);
  for(let i=race.length-1;i>=0;i--){
    const lane=race[i],a=lane.r;
    const y=base+(race.length-1-i)*spacing;
    track(course,w,y,scale,origin,k,group);
    const x=origin+scale*a.x,z=y-k*elevation(course,a.x);
    const s=group?Math.min(.22,spacing/460):Math.min(.615,scale/180);
    oval(x,z,191*s,18*s,'rgba(41,81,31,.29)');
    const bob=Math.sin(a.tick/9.55)**2*11;
    const floor=u=>{
      if(group)return bob;
      const offset=s*a.face*u;
      const footZ=k*elevation(course,a.x+Math.cos(a.angle)*offset/scale);
      return (y-footZ-z-Math.sin(a.angle)*offset)/s+bob;
    };
    local(x,z-a.hop*k-bob*s,s*a.face,a.angle,s);
    critter(course,a.paths,a.tick/(2*HZ),t,{floor,spin:a.spin*a.face,expression:a.done?'yay':a.x<-.2?'oh':'',color:i});
    back();
    if(wet(course,a.x)){
      for(let j=0;j<7;j++){
        const f=(t*3+j*.41)%1;
        dot(x+s*(j%2?1:-1)*(110+130*f),z-s*(96+j*3)*Math.sin(f*Math.PI),s*7,'#c7ffff');
      }
    }
    if(group) {
      const label=lane.name.slice(0,compact?8:12)+(a.done?'  '+clockText(a.tick):'');
      const xx=x<w*.56?x+s*217+8:x-s*217-8;
      words(label,xx,z-24,compact?12:15,i?ink:'#be3027',x<w*.56?'left':'right',cream,4);
    }
  }
  if(!group)roadside(w,h,base,compact?.58:1,scale*r.x,t,true);
  const len=Math.min(620,w-44);
  local(w/2,50,1);
  panel(-len/2,-27,len,54,24,cream,3,4);
  icon('clock',-len/2+26,0,.8);
  words(clockText(r.tick),-len/2+45,0,16,ink,'left');
  const a=-len/2+130,b=len/2-106;
  rect(a,-6,b-a,12,6,'#ebd3a2');
  const distance=(b-a)*r.far/FINISH;
  if(distance>0)rect(a,-6,distance,12,6,coral);
  dot(a+distance,0,8,'#ffca28',ink,2.4);
  words(group?rankText(1+race.filter(({r:o})=>o.x>r.x).length)+' / '+race.length:Math.floor(r.far)+' / 20 m',len/2-50,0,15);
  back();
  if(!group){
    let tip='';
    if(r.speed*r.face<-.045&&r.tick>38)tip='Going backwards? Tap Turn!';
    else if(r.tick>116 && Math.abs(r.speed)<.13)tip='Try a wider loop close to the grass.';
    else if(Math.abs(r.x-course.step)<.01&&Math.abs(r.v)<.06)tip='Lift a foot higher to clear the step!';
    if(tip)words(tip,w/2,h-134,compact?17:21,ink,'center',cream,6);
    action('turn',w/2+91,h-66,160,'Turn',turn,'#ffcf36');
  }
  action('teach',w/2-(group?0:91),h-66,160,'Edit walk',teach,cream);
}
function overlay(){
  const {w,h}=l,help=modal==='help',board=modal==='race',res=modal==='result';
  hits.length=0;
  box(0,0,w,h,'rgba(39,35,54,.36)');
  if(res)for(const [i,p] of particles.entries()){
    local(p.x*w+14*Math.sin(now*3+p.a),p.y*h,1,p.a+now*4);
    box(-4,-7,8,14,['#ff7261','#ffd739','#fff','#73dcf3'][i%4]);back();
  }
  const dw=Math.min(w-32,494),dh=help?427:board?433:314,x=w/2,y=(h-dh)/2;
  panel(x-dw/2,y,dw,dh);
  const title=help?'How to walk':board?'Daily race':!result.done?'Time’s up!':result.group?rankText(result.rank)+' place!':'Made it!';
  words(title,x,y+44,30);
  btn('close',x+dw/2-34,y+33,38,38,res?teach:close,'Close',()=>icon('close',0,0,.68),cream,20,2,2.7);
  const txt=(str,py,size=16,c=ink)=>words(str,x,y+py,size,c,'center',null,0,700);
  if(help) {
    for(const [i,[heading,line1,line2]] of [
      ['Draw a step','Drag a foot left along the grass.','It repeats your stroke every 2 seconds.'],
      ['Tune the loop','Scrub the timeline, then drag to fine-tune.','Tap a trained foot to shift or copy its step.'],
      ['Go for 20 m','Turn if you walk backwards. Lift a foot','high to climb the step and unlock the race.']
    ].entries()){
      const at=y+90+86*i;
      dot(x-dw/2+39,at+3,16,'#ffcf36',ink,2.8);
      words(i+1,x-dw/2+39,at+3,17);
      const xx=x-dw/2+66;
      words(heading,xx,at,19,ink,'left');
      for(const [j,str]of [line1,line2].entries())words(str,xx,at+26+21*j,dw<420?12.4:15,'#744837','left',null,0,700);
    }
    action('example',x,y+375,255,taught()?'Show a sample step':'Try a sample step',example);
  }else if(board){
    txt(course.title+'  ·  '+course.date,87,16,'#95553b');
    const rows=field.leaders||[];
    if(!rows.length){
      icon('cup',x,y+167,2.45);
      txt(signedIn?'No times posted yet.':'Playing on this device',235,18);
    }else{
      for(const [i,row] of rows.entries()){
        const a=y+127+i*32;
        rect(x-dw/2+25,a-15,dw-50,29,9,i===0?'#ffe48a':'#ffefc2');
        words(i+1,x-dw/2+47,a,15);words(row.name.slice(0,16),x-dw/2+72,a,dw<420?13:15,ink,'left');
        words(clockText(row.tick),x+dw/2-45,a,15,ink,'right');
      }
    }
    txt(best?'Your best   '+clockText(best.tick)+(field.rank?'   ·   #'+field.rank:''):'Finish the course to unlock the race.',307,16);
    txt(best?(field.ghosts?.length===5?'Race the fastest five walks.':'Open lanes use computer pacers.'):'New creature and course at midnight UTC.',335,14,'#88523d');
    action('raceGo',x,y+383,251,best?'Race my best':'Back to training',best?()=>start(true):close);
  }else{
    txt(result.done?clockText(result.tick):Math.floor(result.far)+' / 20 m',101,34,'#c3412b');
    txt(!result.done?'Try a bigger step or copy it to all feet.':result.group?'Your best walk against today’s field':result.faster?'New personal best!':'Best time   '+clockText(best.tick),153);
    action('again',x,y+208,245,!result.done?'Try again':result.group?'Race again':'Daily race',!result.done?()=>start():result.group?()=>start(true):()=>open('race'));
    hit('edit',x-90,y+249,180,51,teach,'Edit walk');
    words('Edit walk',x,y+271,18,hot==='edit'?coral:ink);
  }
}
function draw(){
  const {w,h,zoom}=l;
  pen(ctx);
  g.setTransform(zoom*dpr,0,0,zoom*dpr,0,0);
  begin(hot||focus,pressed);
  if(view==='teach')editor(now);
  else raceView(now);
  if(modal)overlay();
  if(until>now){
    const y=modal?60:view==='teach'?l.y-89:112;
    const k=Math.min(17,(w-54)/(notice.length*.63));
    words(notice,w/2,y,k,ink,'center',cream,6);
  }
  syncButtons();
}
let previousIds='';
function syncButtons(){
  const ids=hits.map(a=>a.id+a.label).join(',');
  if(ids===previousIds)return;
  previousIds=ids;
  $('actions').replaceChildren(...hits.map(h=>{
    const button=document.createElement('button');
    button.textContent=h.label;
    button.onclick=()=>{const a=hits.find(v=>v.id===h.id);if(a)a.act(a.x+a.w/2);};
    button.onfocus=()=>{focus=h.id;};button.onblur=()=>{focus='';};
    return button;
  }));
}
function frame(ms){
  const dt=previous?clamp((ms-previous)/1000,0,.1):0;previous=ms;now=ms/1000;
  try{
    for(const p of particles)p.y+=p.v*dt*.61;
    simulate(dt);
    draw();
  }catch(err){console.error('Frame failed:',err);}
  requestAnimationFrame(frame);
}
function locate(e) {
  const b=canvas.getBoundingClientRect();
  mouse=[(e.clientX-b.left)*l.w/b.width,(e.clientY-b.top)*l.h/b.height];
  const h=find(...mouse);
  hot=h?.id;canvas.style.cursor=drag?'grabbing':hot?.startsWith('foot')?'grab':hot?'pointer':'default';
  return h;
}
function moveFoot(){
  const [x,y]=mouse,leg=course.legs[drag.i];
  const dx=(x-drag.x)/l.drawScale*face,dy=(y-drag.y)/l.drawScale;
  const [u,v]=bound(drag.u+dx,drag.v+dy);
  drag.p=[leg.x+u,leg.y+v];
  if(!drag.moved && Math.hypot(dx,dy)<6)return;
  drag.moved=true;
  const last=drag.points.at(-1);
  if(Math.abs(last[0]-u)+Math.abs(last[1]-v)>1&&drag.points.length<1600)drag.points.push([u,v,performance.now()]);
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer!=null)return;
  e.preventDefault();
  const h=locate(e);
  if(!h){if(!modal&&view==='teach')pick(-1);return;}
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  pressed=h.id;
  if(pressed.startsWith('foot')){
    const i=+pressed.slice(4),leg=course.legs[i],p=toe(leg,paths[i],phase);
    const u=p[0]-leg.x,v=p[1]-leg.y;
    drag={i,p,x:mouse[0],y:mouse[1],u,v,points:[[u,v,performance.now()]],t:phase,tweak:!playing&&!!paths[i]};
    pick(i);blip(330+i*28,520);
  }
  if(pressed==='scrub'){scrubbing=h;h.act(mouse[0]);}
});
canvas.addEventListener('pointermove',e=>{
  if(pointer!=null && e.pointerId!==pointer)return;
  locate(e);
  if(scrubbing)scrubbing.act(mouse[0]);
  if(drag)moveFoot();
});
function cancel(){
  pointer=null;drag=null;scrubbing=false;pressed=null;
}
canvas.addEventListener('pointercancel',cancel);
canvas.addEventListener('lostpointercapture',cancel);
canvas.addEventListener('pointerup',e=>{
  if(pointer!==e.pointerId)return;
  const h=locate(e);
  if(drag){
    moveFoot();
    if(drag.moved&&drag.points.length>1){
      snapshot();
      const p=drag.points.at(-1);
      put(drag.tweak?bend(paths[selected],phase,p[0]-drag.u,p[1]-drag.v):record(drag.points,drag.t));
      if(!drag.tweak)playing=true;
      blip(590,890);
    }else if(!paths[drag.i])notify('Drag left along the grass to teach a step.');
  }else if(scrubbing)scrubbing.act(mouse[0]);
  else if(h && pressed===h.id){
    if(h.id!=='sound')blip();
    h.act(mouse[0]);
  }
  cancel();
});
window.addEventListener('keydown',e=>{
  if(pointer!=null || e.repeat||e.target?.tagName==='BUTTON')return;
  const k=e.key.toLowerCase();
  if(modal){if(k==='escape')modal==='result'?teach():close();return;}
  if(k==='escape'){teach();return;}
  if(view==='race')return;
  if(k==='t')turn();
  if(view!=='teach')return;
  if(k===' '){e.preventDefault();play();}
  if(k==='enter')start();
  if(k==='h')open('help');
  if(k==='z'){e.preventDefault();undo();}
  if(k==='r')reset();
  if(+k>=1&&+k<=paths.length)pick(+k-1);
  if(k==='arrowleft'||k==='arrowright'){
    const n=k==='arrowleft'?-1:1;
    if(e.shiftKey&&paths[selected]) offset(n*6);
    else scrub((phase+n/N+1)%1);
  }
  if(k==='c'&&paths[selected])copy();
  if(k==='delete'&&paths[selected])clear();
});
requestAnimationFrame(frame);
export const probe={get state(){return {course,paths,selected,face,phase,playing,view,modal,race,best,field,l,hits};},link};
