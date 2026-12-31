import { X,Y,MAX_POINTS,SECONDS,names,templates,route,ride,judge,valid } from './stage.mjs';
import { Link } from './link.mjs';
import { Sound } from './sound.mjs';
import { ink,cream,gold,red,mint,pen,push,pop,grad,dot,box,line,path,label,spark,glow,cabin,table,arm,sailor,napkin,stencil,print,machine,supplies,cup,title,timer,soundIcon,galleryIcon,nib,loupe,station,conductor } from './art.mjs';

const canvas=document.getElementById('c'), g=canvas.getContext('2d');
const actions=document.getElementById('actions'),status=document.getElementById('status');
const sound=new Sound();
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
let W,H,A,scale,phone,cy,zoom,ratio;
let mode='ready',overlay='',design=0,passenger=0,round,stats,rideNow,down=0,hand=[0,0],hover=false;
let buttons=[],pointer=[-5000,0],chosen=-1,keys=new Set(),last=0,signature='';
let rows=[],page=0,tab=0,local=[],puzzle=null,answer=null,example=0,online=false;
let message='',until=0;
const clock=()=>performance.now()/1000;
const say=s=>{status.textContent=s};
function toast(s){message=s;until=clock()+3.2;say(s)}
function resize(){
  const {width,height}=canvas.getBoundingClientRect();
  const r=width/height;
  phone=r<1.14;
  H=phone?Math.max(930,612/r):800;W=H*r;
  scale=width/W;A=W/2;
  cy=phone?H*.55:426;
  zoom=phone?Math.min(W/502,H/825,1.48):1;
  ratio=Math.min(2,window.devicePixelRatio||1,2400/width,1800/height);
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
}
resize();
window.addEventListener('resize',resize);

function start(){
  if(mode!=='ready'||overlay)return;
  mode='run';sound.enable();sound.bell();
  round={start:clock(),lines:[],points:0,distance:0,events:route(Math.random()*2**32),rail:-1,elapsed:0};
  rideNow=ride(round.events,0);
  hand=[0,0];hover=false;stats=judge(design,[]);
  round.sent=link.send({t:'begin',design});
  say('Trace the '+names[design]+'. Lift before jolts. 45 seconds.');
}
const localKey='midnight_ink_guest_v1';
const today=()=>new Date().toISOString().slice(0,10);
try{
  const log=JSON.parse(localStorage.getItem(localKey));
  if(log?.day===today()&&Array.isArray(log.rows))local=log.rows.filter(r=>r?.mine&&valid(r.lines)).slice(0,6)
}catch{}
function saveLocal(){
  try{localStorage.setItem(localKey,JSON.stringify({day:today(),rows:local}))}catch{}
}
function end(){
  if(mode!=='run')return;
  lift();mode='result';keys.clear();hover=false;
  stats=judge(design,round.lines);sound.bell();
  if(stats.length>=35){
    const entry={id:'local-'+round.start,design,lines:round.lines,mine:true,name:'You',score:stats.score,guesses:0,correct:0};
    local.unshift(entry);local=local.slice(0,6);
    saveLocal();
    if(online)link.send({t:'finish',lines:round.lines});
  }
  say(review()+' '+stats.score+' percent match.');
}
function next(){
  passenger++;
  if(!bag.length) {
    bag=[0,1,2,3,4].filter(i=>i!==design);
    for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  }
  design=bag.pop();
  mode='ready';overlay='';hover=false;
  say('Requested tattoo, '+names[design]);
}
let bag=[];
function review(){
  if(!stats.length)return 'Invisible ink?';
  if(stats.score>=90)return 'I’ll roll up both sleeves!';
  if(stats.score>=72)return 'Just like the sketch!';
  if(stats.score>=50)return 'It’s got character.';
  if(stats.coverage<30)return 'That’s it?';
  return 'Did we hit a cow?';
}
function tip(){
  return [Math.round(clamp(hand[0]+rideNow.dx,-X,X)),Math.round(clamp(hand[1]+rideNow.dy,-Y,Y))];
}
function mark(){
  if(!down||mode!=='run')return;
  const [x,y]=tip(),l=round.lines.at(-1);
  if(l.at(-2)===x&&l.at(-1)===y)return;
  if(l.length)round.distance+=Math.abs(x-l.at(-2))+Math.abs(y-l.at(-1));
  if(round.points>=MAX_POINTS||round.distance>36000){lift();toast('Out of ink!');return}
  l.push(x,y);round.points++;round.dirty=true;
}
function lower(id){
  if(down||round.lines.length>=400||round.points>=MAX_POINTS||round.distance>36000)return;
  down=id;round.lines.push([]);sound.buzz(true);mark()
}
function lift(){down=0;sound.buzz(false)}
function tick(t){
  const dt=clamp(t-last,0,.05);last=t;
  if(mode!=='run')return;
  const elapsed=t-round.start;
  if(elapsed>=SECONDS){end();return}
  round.elapsed=elapsed;
  rideNow=ride(round.events,elapsed);rideNow.time=elapsed;
  const {event,warn}=rideNow;
  if(event&&warn&&event!==round.warning){
    round.warning=event;sound.warn();say(warnings[event.type]);
  }
  if(event&&!warn&&event!==round.active){round.active=event;sound.bump(event.type)}
  const beat=Math.floor(elapsed/.68);
  if(round.rail!==beat){sound.rail();round.rail=beat}
  if(keys.size){
    const speed=(keys.has('Shift')?48:123)*dt;
    hand[0]=clamp(hand[0]+(keys.has('ArrowRight')-keys.has('ArrowLeft'))*speed,-X,X);
    hand[1]=clamp(hand[1]+(keys.has('ArrowDown')-keys.has('ArrowUp'))*speed,-Y,Y);
    hover=true;
  }
  mark();
  if(round.dirty&&(!round.measured||t-round.measured>.12)){
    stats=judge(design,round.lines);round.dirty=false;round.measured=t;
    if(online&&elapsed-(round.reported||0)>5){
      link.send({t:'preview',lines:round.lines});
      round.reported=elapsed;
    }
  }
}

function inside(x,y,w,h){return Math.abs(pointer[0]-x)<=w/2&&Math.abs(pointer[1]-y)<=h/2}
function button(txt,x,y,w,h,fn,style='dark',icon){
  const hot=inside(x,y,w,h)||buttons.length===chosen,primary=style==='red';
  buttons.push({txt,x,y,w,h,fn});
  push(x,y-(hot?3:0));
  const r=Math.min(18,h*.29);
  box(-w/2,-h/2+6,w,h,r,ink,ink,5);
  box(-w/2,-h/2+3,w,h,r,primary?'#912333':'#40314a',ink,4);
  box(-w/2,-h/2-2,w,h,r,primary?grad(-h/2,h,hot?'#ff8b42':'#ff623a','#cf2931'):hot?'#48445f':'#232338',ink,5);
  box(-w/2+5,-h/2+3,w-10,h-10,r-4,null,hot?cream:primary?'#ffb25a':'#c48854',2);
  if(icon){
    push(txt==='Wall'?-w*.25:0,-2,h/60);icon();pop()
  }
  if(txt==='Wall')label(txt,18,-1,22,cream,'b',w*.45);
  else if(!icon){
    if(primary&&w>340)for(let d of [-1,1])spark(d*(w/2-35),-2,11,cream);
    const size=h*(primary?.48:.4);
    label(txt,0,primary?1:-1,size,primary?'#781e2e':cream,primary?'isb':'b',w*(primary&&w>340?.72:.81));
    if(primary)label(txt,0,-2,size,cream,'isb',w*(w>340?.72:.81));
  }
  pop()
}
function controlBar(){
  const x=Math.min(A-48,835),y=phone?51:48;
  const stack=phone||W<1150;
  if(mode!=='run')button('Wall',x-(stack?9:111),stack?y+80:y,stack?101:134,56,wall,'dark',galleryIcon);
  button(sound.muted?'Sound on':'Mute',x,y,64,60,()=>sound.toggle(),'dark',()=>soundIcon(sound.muted))
}
const warnings={joint:'Rail joint!',curve:'Sharp bend!',tunnel:'Tunnel!',coffee:'Hot coffee!',conductor:'Conductor!',brake:'Brakes!'};
function warning(active){
  const {event,warn}=active;
  if(!event)return;
  const danger=warn||event.type==='joint'||event.type==='brake';
  const text=warn?'Lift!  '+warnings[event.type]:warnings[event.type];
  push(0,cy-zoom*181,phone?1.1:1);
  box(-147,-26,294,52,13,danger?red:'#292239',ink,5);
  label(text,0,0,24,cream,'b',255);
  pop()
}
function carriage(t,s,wide){
  const playing=mode==='run',event=s.event?.type;
  push(0,cy+s.shake,1,s.tilt);g.translate(0,-cy);
  cabin(W,t,s,phone);
  table(W,H,phone?391:269);
  const bob=Math.sin(t*5)*1.5;
  push(phone?Math.min(A*.58,259):Math.min(302,A*.46),phone?Math.max(164,cy-zoom*182-145):128+bob,phone?Math.min(1.13,H/1160):.925);
  sailor(passenger,t,s.warn?'wow':playing&&down&&Math.abs(s.dx)>20?'hurt':'wait');pop();
  push(0,cy,zoom,-.047);arm(W/zoom,passenger);pop();
  if(!phone){
    push(-wide+145,H-47,Math.min(1,W/1220),-.08);supplies();pop();
  }
  push(0,cy,zoom);stencil(design,passenger);
  if(playing)print(round.lines);
  pop();
  if(playing&&down&&round.touch){
    push(-Math.min(A*.62,402),phone?cy-zoom*204-18:cy-33,phone?.83:1);
    loupe(...tip(),design,round.lines);pop()
  }else if(phone){
    push(-Math.min(A*.62,313),cy-zoom*204-18,.74,-.155);napkin(design);pop();
  }else{
    push(-Math.min(wide*.694,495),cy-33,Math.min(1.05,W/1190),-.155);napkin(design);pop();
  }
  if(event==='coffee'){
    push(s.warn?-A+50:(A+100)*(s.phase*2-1),cy+70-50*Math.sin(s.phase*5),1.3,Math.sin(t*20)*.15);cup();pop()
  }
  if(mode==='ready'){
    push(phone?Math.max(175,A-217):Math.min(215,wide*.4),cy+(phone?98:26),phone?.91:Math.min(1.27,W/1020));machine(t);pop()
  }
  pop();
  push(phone?-A+117:-wide+Math.min(221,W*.183),phone?82:108,phone?.54:Math.min(1,W/1210));title();pop();
  if(event==='conductor'&&!s.warn){
    const size=phone?.66:Math.min(1,W/1070);
    push(0,0,size);conductor(W/size,s.phase);pop()
  }
}
function scene(t){
  const playing=mode==='run', s=playing?rideNow:{tilt:0,shake:0};
  if(s.dark)box(-A,-1,W,H+2,0,'#090815');
  else carriage(t,s,Math.min(A,840));
  push(phone?44:0,0,phone?.9:1);timer(playing?Math.ceil(SECONDS-round.elapsed):45);pop();
  if(!overlay)controlBar();
  if(mode==='ready'){
    const y=phone?H-101:723;
    label('Hold & drag to trace. Lift before jolts!',0,y-(phone?85:73),phone?25:22,cream,'b',Math.min(W-40,501),ink,6);
    if(!overlay)button('Start Inking',0,y,phone?424:386,phone?91:80,start,'red');
  }else if(playing){
    warning(s);
    const bottom=phone?H-135:704;
    const finish=round.elapsed>=4&&round.points;
    push(finish?-84:0,bottom);
    box(-152,-36,304,76,15,'#201e31',ink,4);
    box(-147,-31,294,66,12,null,'#b67e51',2);
    label('STENCIL   '+stats.coverage+'%',0,-10,19,cream,'b',185);
    box(-122,9,244,10,5,'#4e4256');
    if(stats.coverage)box(-122,9,244*stats.coverage/100,10,4,mint);
    pop();
    if(finish)button('Finish',162,bottom,144,63,end);
    label(!round.points?'Hold and drag on the dotted lines':s.warn?'Lift the needle!':'Clean ink   '+stats.clean+'%',0,bottom+65,22,s.warn?gold:cream,'b',440,ink,5);
    if(hover||down||s.dark){
      const [x,y]=tip();
      push(0,cy+s.shake,zoom,s.tilt);
      if(s.dark){glow(x,y,32,'rgba(250,132,34,.5)');spark(x,y,down?12:6,cream)}
      else if(!down||!round.touch)nib(x,y,!!down,x>142?-1:1);
      pop()
    }
  }
}

function wall(){
  overlay='wall';page=0;tab=0;chosen=-1;requestWall()
}
function requestWall(){if(online)link.send({t:'wall'})}
function close(){overlay='';chosen=-1;puzzle=null}
function examplePuzzle(id=[2,3,0,4,1][example++%5]){
  let i=0;
  const lines=templates[id].map(l=>l.map(v=>v+Math.sin(++i*9)*3+(i%67===0?39:0)));
  return {id:'sample',name:'House sample',lines,design:id,score:judge(id,lines).score};
}
const examples=[0,1,2,3].map(id=>examplePuzzle(id));
function guess(row){
  overlay='guess';answer=null;puzzle=null;
  if(row){puzzle=row;return}
  if(!online||!link.send({t:'next'}))puzzle=examplePuzzle()
}
function choose(choice){
  if(!puzzle||answer)return;
  if(puzzle.id==='sample')answer={choice,design:puzzle.design};
  else if(online)link.send({t:'guess',id:puzzle.id,choice});
  else toast('Connection lost')
}
function panel(heading,height){
  box(-A,0,W,H,0,'rgba(10,9,25,.81)');
  const y=H/2-height/2;
  box(-294,y,588,height,27,'#281f30',ink,8);
  box(-288,y+6,576,height-12,24,null,'#de9456',3);
  label(heading,0,y+54,40,cream,'isb',421);
  button('Close',237,y+51,63,59,close,'dark',()=>path('M-9 -9 L9 9 M-9 9 L9 -9',null,cream,4));
  return y
}
function frame(x,y,w,lines,tint='#ffd399'){
  push(x,y,w/300);
  box(-152,-152,304,311,9,ink,ink,5);
  box(-152,-152,304,304,9,'#b5673d',ink,6);
  box(-143,-143,286,286,6,null,gold,4);
  box(-135,-135,270,270,4,tint,ink,5);
  let extent=150;
  for(const l of lines)for(const v of l)extent=Math.max(extent,Math.abs(v)+4);
  push(0,0,128/extent);print(lines,ink,7);pop();pop()
}
function result(t){
  const s=stats.score;
  station(W,H,t);
  const mid=H/2;
  push(0,mid-264,.85);sailor(passenger,t,s>=72?'happy':s>=50?'wait':s<25?'wow':'hurt');pop();
  box(-283,mid-119,566,325,20,'#332335',ink,6);
  box(-276,mid-112,552,311,16,null,'#ce8647',3);
  frame(-131,mid+43,257,round.lines);
  label(names[design],136,mid-61,34,cream,'isb',227);
  label(s+'%',136,mid+4,65,gold,'b',223);
  label('MATCH',136,mid+50,16,gold);
  label(stats.coverage+'% traced',136,mid+102,20,cream);
  label(stats.clean+'% clean',136,mid+140,20,cream);
  label('“'+review()+'”',0,mid-144,28,cream,'isb',552,ink,7);
  if(!overlay){
    button('Next Passenger',0,mid+266,435,75,next,'red');
    button('Guess tattoos',-99,mid+351,282,58,()=>guess());
    button('Wall',154,mid+351,157,58,wall,'dark',galleryIcon)
  }
}
function gallery(){
  const y=panel('Parlor Wall',758);
  const list=[...local,...rows].filter(r=>tab!==2||r.mine);
  if(!list.length&&tab!==2)list.push(...examples);
  // Give real guesses a say as well as line quality.
  const rank=r=>((r.correct||0)*100+2*r.score)/((r.guesses||0)+2);
  if(tab<2)list.sort((a,b)=>(rank(b)-rank(a))*(tab===0?1:-1));
  const pages=Math.max(1,Math.ceil(list.length/4));
  page=clamp(page,0,pages-1);
  ['Finest','Disasters','My ink'].forEach((txt,i)=>button(txt,(i-1)*177,y+121,166,54,()=>{tab=i;page=0},i===tab?'red':'dark'));
  if(!list.length){
    label('No tattoos yet',0,y+349,30,cream,'isb',477);
    label('Finish a tattoo to hang it here.',0,y+410,22,gold,'b',490);
  }
  list.slice(page*4,page*4+4).forEach((r,i)=>{
    const x=i%2?128:-128,v=y+247+212*Math.floor(i/2);
    const active=inside(x,v,202,182)||buttons.length===chosen;
    frame(x,v,active?168:159,r.lines);
    label((r.mine?'You':r.name)+' · '+r.score+'%',x,v+99,18,active?gold:cream,'b',217);
    buttons.push({txt:'View tattoo '+(i+1),x,y:v,w:202,h:187,fn:()=>guess(r)});
  });
  if(pages>1){
    if(page>0)button('Prev',-169,y+614,117,49,()=>page--);
    if(page+1<pages)button('More',169,y+614,117,49,()=>page++);
    label((page+1)+' / '+pages,0,y+615,19,cream);
  }
  button('Guess tattoos',0,y+695,360,70,()=>guess(),'red')
}
function guessing(){
  const known=puzzle?.design!==undefined&&puzzle?.id!=='sample';
  const y=panel(known?'On the wall':'What was it?',748);
  if(!puzzle){label('Waiting for a passenger…',0,H/2,24);return}
  frame(0,y+272,340,puzzle.lines);
  label(puzzle.id==='sample'?'House sample':puzzle.mine?'Your ink':'Ink by '+puzzle.name,0,y+477,21,gold,'b',467);
  if(answer||known){
    const id=answer?.design??puzzle.design;
    label((answer?answer.choice===id?'Yes!  ':'Oops!  ':'')+names[id],0,y+530,34,cream,'isb',467);
    if(puzzle.guesses)label(puzzle.correct+' of '+puzzle.guesses+' recognized it',0,y+574,20,mint);
    button('Guess another',0,y+630,359,65,()=>guess(),'red');
    button('Back to wall',0,y+700,247,48,wall);
  }else names.forEach((name,i)=>button(name,i<3?(i-1)*179:(i-3.5)*179,y+(i<3?556:640),167,67,()=>choose(i)));
}
function receive(m){
  if(m.t==='auth'){online=true;if(overlay==='wall')requestWall();if(mode==='run'&&!round.sent)round.sent=link.send({t:'begin',design})}
  if(m.t==='lost'||m.t==='taken'||m.t==='guest'){
    online=false;
    if(mode==='run'&&m.t==='lost')round.sent=false;
    if(overlay==='guess'&&!puzzle)puzzle=examplePuzzle()
  }
  if(m.t==='saved'&&m.id){
    local.shift();saveLocal();
    if(overlay==='wall')requestWall()
  }
  if(m.t==='wall')rows=m.rows;
  if(m.t==='puzzle'&&overlay==='guess')puzzle=m.row||examplePuzzle();
  if(m.t==='answer'&&puzzle?.id===m.id){
    answer=m;Object.assign(puzzle,{guesses:m.guesses,correct:m.correct})
  }
  if(m.t==='gone'){toast('That frame has changed.');wall()}
  if(m.t==='reaction'){toast(m.name+(m.correct?' recognized it!':' guessed '+names[m.choice]+'!'));if(overlay==='wall')requestWall()}
  if(m.t==='reward'&&m.granted)toast(m.kind==='vote'?'+1 Vote':message==='+1 Vote'&&clock()<until?'+1 Vote   ·   +1 Idea':'+1 Idea')
}
const link=new Link(receive);
function draw(t){
  buttons=[];
  g.setTransform(ratio*scale,0,0,ratio*scale,canvas.width/2,0);
  pen(g);box(-A,0,W,H,0,ink);
  if(mode==='result')result(t);
  else scene(t);
  if(overlay==='wall')gallery();
  if(overlay==='guess')guessing();
  if(until>t){
    box(-236,12,472,47,14,ink,gold,2);label(message,0,36,22,cream,'b',441)
  }
  canvas.style.cursor=findButton()?'pointer':mode==='run'&&hover?'none':'default';
  const nextSig=buttons.map(b=>b.txt).join('/');
  if(signature!==nextSig){
    signature=nextSig;actions.replaceChildren();
    buttons.forEach((b,i)=>{
      const el=document.createElement('button');el.textContent=b.txt;
      el.onclick=()=>activate(buttons[i]);el.addEventListener('focus',()=>chosen=i);
      el.addEventListener('blur',()=>chosen=-1);actions.append(el)
    })
  }
}
function findButton(){return buttons.find(b=>inside(b.x,b.y,b.w,b.h))}
function activate(b){
  if(!b)return;
  sound.enable();chosen=-1;lift();b.fn();draw(clock());
}
function move(e){
  if(down&&down!=='pointer'+e.pointerId)return;
  pointer=[e.clientX/scale-A,e.clientY/scale];chosen=-1;
  if(mode!=='run')return;
  const x=pointer[0]/zoom,y=(pointer[1]-cy)/zoom;
  hover=Math.abs(x)<=X+20&&Math.abs(y)<=Y+10;
  hand=[clamp(x,-X,X),clamp(y,-Y,Y)];
  if(down)mark()
}
canvas.addEventListener('pointerdown',e=>{
  if(down||e.button>0)return;
  e.preventDefault();canvas.focus();move(e);
  const b=findButton();
  if(b){activate(b);return}
  if(mode==='ready'&&!overlay&&Math.abs(pointer[0])<155*zoom&&Math.abs(pointer[1]-cy)<140*zoom){
    start();move(e)
  }
  if(mode==='run'&&hover){
    round.touch=e.pointerType==='touch';canvas.setPointerCapture(e.pointerId);lower('pointer'+e.pointerId)
  }
});
canvas.addEventListener('pointermove',move);
canvas.addEventListener('pointerup',e=>{if(down==='pointer'+e.pointerId){move(e);lift();if(e.pointerType==='touch')hover=false}});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(down==='pointer'+e.pointerId)lift()});
canvas.addEventListener('pointerleave',()=>{hover=false;pointer=[-5000,0]});
window.addEventListener('blur',()=>{keys.clear();lift()});
window.addEventListener('keydown',e=>{
  if(e.target?.tagName==='BUTTON')return;
  if([' ','Enter','Escape','Shift'].includes(e.key)||e.key.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  if(e.key.toLowerCase()==='m')sound.toggle();
  if(overlay){if(e.key==='Escape')close();return}
  if(e.key==='Enter'){
    if(mode==='result')next();
    else if(mode==='ready')start();
    else if(round.elapsed>=4&&round.points)end()
  }else if(mode==='run'){
    if(e.key===' '){round.touch=false;lower('space')}
    if(e.key.startsWith('Arrow')||e.key==='Shift')keys.add(e.key)
  }
});
window.addEventListener('keyup',e=>{
  keys.delete(e.key);if(e.key===' '&&down==='space')lift()
});
function animate(){
  try{
    const t=clock();
    tick(t);draw(t);
  }catch(e){console.error('Frame failed',e)}
  requestAnimationFrame(animate)
}
animate()
