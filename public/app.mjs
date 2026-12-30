import {N,HZ,LAND,VOTE,KING,KNOT,CRAB,RACCOON,BALL,COIN,SLIME,CHEST,GOLD,POWERS,at,turnTo} from './world.mjs';
import {SHAPES,SHAPE_MIN_CELLS,extractContour,expandRuns,normalizeContour,classifyPotato,banter,packContour} from './shapes.mjs';
import {Arena} from './arena.mjs';
import {Island} from './link.mjs';
import {View,TILT} from './view.mjs';
import {Hud,DARES,PRIZE,causes,pct} from './hud.mjs';
import {HATS,COLORS,KINGLY,YELLOW,PAPER} from './look.mjs';
import {Pace,PIXELS,DUST} from './pace.mjs';
import {handful,proper,sentence,tidings} from './words.mjs';
import {STAY,BYE} from './post.mjs';
import {play,music,unlock,setMute,rest} from './sound.mjs';

const main=document.querySelector('main'),canvas=document.querySelector('#game'),status=document.querySelector('#status');
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
const authKey='slopraider_auth_v1',codeKey='slopraider_invite_v1',muteKey='slopraider_muted',bestKey='slopraider_land_v1',purseKey='slopraider_hats_v1',dareKey='slopraider_dare_v1',learntKey='slopraider_loops_v1',bookKey='slopraider_sketchbook_v1',postKey='slopraider_bottles_v1';

const purse=read(purseKey,{}),whole=n=>Number.isInteger(n)&&n>=0?n:0;
const savedBook=read(bookKey,{}),cleanBook={};
if(savedBook&&typeof savedBook==='object'){
  for(const s of SHAPES){
    const e=savedBook[s.id];
    if(e&&Array.isArray(e.c)&&e.c.length>=6&&e.c.every(Number.isFinite))
      cleanBook[s.id]={n:Math.max(1,whole(e.n)||1),s:Number(e.s)||0,c:e.c,a:Number(e.a)||0,m:e.m?1:0,k:whole(e.k)||1};
  }
}
// My bottles, with everything the ducklings have told me about them, and which ones of others I have read.
const oldPost=read(postKey,{}),post={
  mine:(Array.isArray(oldPost?.mine)?oldPost.mine:[]).filter(b=>typeof b?.id==='string').slice(-20).map(({id,told})=>({id,told:Array.from({length:4},(_,i)=>whole(told?.[i]))})),
  read:(Array.isArray(oldPost?.read)?oldPost.read:[]).filter(id=>typeof id==='string').slice(-100)};
const keepPost=()=>save(postKey,{mine:post.mine.map(({id,told})=>({id,told})),read:post.read});
const ui={mode:'title',t:0,w:1,h:1,r:1,island:null,view:null,table:[],look:null,eye:0,color:1+Math.floor(Math.random()*6),
  wallet:whole(purse.coins),owned:[0,...(Array.isArray(purse.owned)?purse.owned.filter(i=>HATS[i]&&i):[])],hat:0,
  book:cleanBook,bookPage:0,bestDrawing:null,rivalClose:false,
  best:Number(read(bestKey,0))||0,mute:!!read(muteKey,false),dare:null,nemesis:0,danger:0,hint:'',peak:0,voted:false,loopedKing:false,
  toast:'',toastAt:0,toastEnd:0,hover:'',down:'',stick:null,end:null,endAt:0,news:null,letter:null,cask:null,pen:null,thrownAt:0,cause:'',earned:'',from:'title'};
if(ui.owned.includes(purse.hat))ui.hat=purse.hat;
const keep=()=>save(purseKey,{coins:ui.wallet,owned:ui.owned.filter(i=>i),hat:ui.hat});
const keepBook=()=>save(bookKey,ui.book);
function today(){
  const day=Math.floor(Date.now()/864e5);
  if(ui.dare?.day===day)return;
  const dare=DARES[day%DARES.length],old=read(dareKey,{});
  ui.dare={...dare,day,count:old.day===day?Number(old.count)||0:0};
}
today();
// Something that may count for today's dare. A share only counts when it beats the last one.
function dared(id,n=1){
  const {dare}=ui;
  if(dare.id!==id||dare.count>=dare.goal)return;
  const count=id==='share'?Math.max(dare.count,Math.floor(n)):dare.count+n;
  if(count===dare.count)return;
  dare.count=count;
  save(dareKey,{day:dare.day,count});
  if(count<dare.goal)return;
  ui.wallet+=PRIZE;keep();
  notify('DARE DONE! +'+PRIZE+' COINS',YELLOW);play.reward();
}
setMute(ui.mute);
const view=ui.view=new View(canvas),hud=new Hud();
view.calm=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const phone=!!globalThis.matchMedia?.('(pointer:coarse)').matches,pace=ui.pace=new Pace();
view.ground.cacheSea=phone;
function resize(){
  ui.w=Math.max(1,innerWidth);ui.h=Math.max(1,innerHeight);
  // Start with a smaller backing store on high-density phones, including the first few
  // seconds before Pace has any measurements. Input and camera stay in CSS pixels.
  const most=Math.min(globalThis.devicePixelRatio||1,phone?1.5:2);
  const r=Math.min(most,Math.sqrt((phone?.95e6:2.6e6)/(ui.w*ui.h)))*PIXELS[pace.level];
  const w=Math.max(1,Math.round(ui.w*r)),h=Math.max(1,Math.round(ui.h*r));
  view.dust=DUST[pace.level]*(phone?.7:1);
  // Even the same size again would cost a whole new canvas.
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  ui.r=canvas.width/ui.w;
}
resize();
window.addEventListener('resize',resize);
function notify(words,color=PAPER,secs=2.6){Object.assign(ui,{toast:words,toastColor:color,toastAt:ui.t,toastEnd:ui.t+secs});status.textContent=words;}
const buzz=n=>{try{navigator.vibrate?.(n);}catch{}};

// --- The line to the server ---
// Only normalized credentials are shared. Platform credentials stay on the server.
function sync({auth,progress}){
  if(auth){
    const {player_id,token,name}=auth,identity={player_id,token,name};
    save(authKey,identity);
    try{window.parent?.SlopBallot?.syncAuth(identity);}catch{}
  }
  if(progress)try{window.parent?.SlopBallot?.syncProgress(progress);}catch{}
}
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
const link='https://slopraider.com/#join='+myCode;
let line=null,local=null,heardAt=0,asked=0,retry=0,resting=false,taken=false,acc=0;
const island=ui.island=new Island(steps=>say(steps),event);
function connect(){
  if(line||taken)return;
  retry=ui.t+6;
  try{
    const url=new URL('/ws',location.href);
    url.protocol=url.protocol==='https:'?'wss:':'ws:';
    const socket=new WebSocket(url),{player_id='',token='',name=''}=read(authKey,{})||{},mine=line={socket,open:false};
    heardAt=performance.now();
    socket.onopen=()=>{
      mine.open=true;
      socket.send(JSON.stringify({t:'hello',auth:{player_id,token,name},code:myCode}));
      askPost();
      if((ui.mode==='join'||ui.waiting)&&!local)ask();
      else if(ui.mode!=='play'&&!resting)socket.send('{"t":"watch"}');
    };
    socket.onmessage=e=>{if(line===mine)try{hear(JSON.parse(e.data));}catch(err){console.error('Message failed',err);}};
    socket.onclose=e=>{
      // Playing in another tab now. Two tabs shouldn't fight over the line.
      if(e?.code===4001)taken=true;
      if(line===mine)hangUp();
    };
  }catch(err){console.warn('No connection',err.message);line=null;}
}
function hangUp(){
  const old=line;
  line=null;
  try{old?.socket.close();}catch{}
  if(local)return;
  const was=ui.mode;
  alone();
  if(was==='play'){
    ui.mode='join';ask();
    notify(taken?'YOU PLAY IN ANOTHER TAB':'CONNECTION LOST. FRESH START!');
  }else if(was==='join'||ui.waiting)ask();
}
// Without a server there is an island in this very browser, with computer blobs only.
function alone(){
  if(local)return;
  const arena=new Arena({warm:30*HZ}),guest={name:'YOU',send:hear,all:hear};
  local={arena,guest};
  ui.guest=true;
  arena.watch(guest);
}
function say(m){
  if(local){
    const {arena,guest}=local;
    if(Array.isArray(m))arena.input(guest,m);
    else if(m.t==='play')arena.join(guest,m.hat);
    else if(m.t==='leave'){arena.leave(guest);arena.watch(guest);}
    return;
  }
  if(line?.socket.readyState===1)line.socket.send(JSON.stringify(m));
}
// One place on an island, please.
function ask(){
  asked=ui.t;
  say({t:'play',join:joinCode(),hat:ui.hat});
}
// Has anybody found my bottles?
function askPost(){
  if(line?.open)line.socket.send(JSON.stringify({t:'mail',mine:post.mine.map(b=>b.id),read:post.read}));
}
function gotPost(list){
  const sum=[0,0,0,0];
  let many=0,sunk=true;
  for(const b of post.mine){
    const now=list.find(([id])=>id===b.id)?.slice(1);
    if(!now)continue;
    b.now=now;
    const more=now.map((n,i)=>Math.max(0,n-b.told[i]));
    if(!more.some(n=>n))continue;
    more.forEach((n,i)=>sum[i]+=n);
    // A stamp can come after the news of its reader. That reader still counts for the story.
    many++;if(now[0]<10)sunk=false;
  }
  const lines=tidings({found:Math.max(sum[0],sum[1]+sum[2]+sum[3]),stamps:sum.slice(1)},many>1);
  ui.news=lines.length?{lines,sunk}:null;
  if(ui.news&&ui.mode==='title')status.textContent=lines.join(' ');
}
// It is told once. Whoever closes the page before playing hears it again.
function toldPost(){
  if(!ui.news)return;
  for(const b of post.mine)if(b.now)b.told=b.now.map((n,i)=>Math.max(n,b.told[i]));
  ui.news=null;keepPost();
}
let homecoming=null,pendingDraw=null,inspectSpot=null;
function rivalNearby(me){
  if(!me)return false;
  if(ui.danger>0)return true;
  const pal=island.mate(me.id),mx=me.sx??me.x,my=me.sy??me.y;
  for(const p of island.players.values()){
    if(p===me||p===pal)continue;
    const px=p.sx??p.x,py=p.sy??p.y;
    if((px-mx)**2+(py-my)**2<14*14||(p.x-mx)**2+(p.y-my)**2<14*14)return true;
  }
  const k=island.king;
  if(k&&!(k.dizzy>island.n)&&(((k.sx??k.x)-mx)**2+((k.sy??k.y)-my)**2<14*14||(k.x-mx)**2+(k.y-my)**2<14*14))return true;
  return false;
}
function recordBestDrawing(cand){
  const cur=ui.bestDrawing;
  if(!cur){ui.bestDrawing=cand;return;}
  if(cand.rank>cur.rank)ui.bestDrawing=cand;
}
function hear(m){
  heardAt=performance.now();
  if(m.a!==undefined)return earn(m);
  switch(m.t){
    case undefined:{
      if(!island.owner)return;
      pendingDraw=null;inspectSpot=null;
      island.apply(m);
      // If my decent-sized loop didn't match any of the 40 silhouettes, the ducklings honestly call it a potato!
      if(pendingDraw&&ui.mode==='play'&&!document.hidden){
        const me=island.players.get(island.you);
        const flat=expandRuns(pendingDraw.cells),ext=extractContour(flat,N);
        if(ext&&me){
          const norm=normalizeContour(ext.poly,2),packed=packContour(norm);
          const pot=classifyPotato(norm,ext.cells,island.n+me.trip*17);
          inspectSpot={x:norm.cx,y:norm.cy};
          view.glowLast(COLORS[me.id]);
          const rank=pot.kind==='regret'?24:pot.kind==='angry'?22:pot.kind==='mega'?20:pot.kind==='long'?18:14;
          recordBestDrawing({
            rank,shapeIdx:-1,potatoKind:pot.kind,name:pot.label.toUpperCase(),
            yell:pot.yell,quip:pot.quip,contour:packed,angle:0,mirror:0,
            colorId:me.id,firstToday:false,firstName:'',duckCount:Math.max(1,view.parade.birds.length)
          });
          if(!rivalNearby(me)){
            const side=Math.cos(me.sd??me.dir)>=0?-1:1;
            view.quip(pot.yell,pot.quip,'',side,me.sx??me.x,me.sy??me.y);
            play.guess(false);
          }
        }
      }
      pendingDraw=null;
      // Land arrives just before the crown won by that same loop.
      const wearer=island.you&&island.crown===island.you&&island.players.get(island.you);
      // Crossing only a protected patch can bring the ducks home with no new land.
      if(!homecoming&&wearer&&!(wearer.flags&1)&&view.parade.birds.length&&!document.hidden)
        homecoming=[at(wearer.x,wearer.y),1];
      if(homecoming)view.parade.close(homecoming,ui.t,wearer,inspectSpot);
      homecoming=null;inspectSpot=null;
      return;
    }
    case 'auth':sync(m);ui.guest=false;return;
    case 'guest':ui.guest=true;return;
    case 'reward':
      sync(m);
      for(const reward of m.rewards){
        const words='+1 '+reward.toUpperCase()+' EARNED!';
        ui.earned=ui.earned?'+1 VOTE AND +1 IDEA EARNED!':words;
        notify(words,YELLOW,4);play.reward();
      }
      return;
    case 'full':if(ui.mode==='join'||ui.waiting){ui.waiting=false;if(ui.mode==='join')ui.mode='title';notify('THE ISLAND IS FULL. TRY AGAIN IN A MOMENT');}return;
    case 'watch':case 'sync':
      island.load(m);
      view.flight=null;
      if(m.t==='watch')view.reset(island);
      return;
    case 'start':
      if(ui.mode!=='join'&&!ui.waiting)return say({t:'leave'});
      return begin(m);
    case 'end':return finish(m);
    case 'mail':return gotPost(m.news);
    case 'thrown':
      if(!m.id){ui.thrownAt=0;return notify('THE TIDE IS OUT. TRY AGAIN LATER');}
      post.mine.push({id:m.id,told:[0,0,0,0]});
      if(post.mine.length>20)post.mine.shift();
      return keepPost();
    case 'letter':
      if(!proper(m.w))return;
      post.read.push(m.id);
      if(post.read.length>100)post.read.shift();
      keepPost();
      if(ui.mode!=='play')return;
      ui.letter={id:m.id,w:m.w,c:m.c,d:m.d,s:m.s,last:!!m.last,at:ui.t,word:0,dim:1,sent:0,stamp:0,gone:0};
      status.textContent=(m.c?'A message in a bottle from a stranger: ':'A message in a bottle from your own ducklings: ')+sentence(m.w);
      return;
  }
}
function begin(m){
  island.load(m);
  const me=island.players.get(m.you);
  view.reset(island,me.x,me.y);
  // That blob may be somebody else by now.
  const foe=island.players.get(ui.nemesis);
  if(!foe||foe.name!==ui.foeName)ui.nemesis=0;
  Object.assign(ui,{mode:'play',waiting:false,letter:null,cask:null,pen:null,thrownAt:0,color:m.you,eye:m.you,want:me.dir,peak:0,voted:false,loopedKing:false,counted:0,danger:0,rivalClose:false,bestDrawing:null,earned:'',shared:false,first:false,loops:0,hintEnd:0,stick:null,aim:null});
  acc=0;
  play.start();
  status.textContent='Playing';
  const spirit=island.ghosts.get(island.mine);
  if(spirit&&spirit.until>island.n+2*HZ)notify('YOUR GHOST IS STILL HERE. LOOP IT!',PAPER,3.5);
  if(ui.guest)notify(local?'OFFLINE. NO BALLOT REWARDS':'NO BALLOT REWARDS RIGHT NOW');
}
function earn(m){
  island.own(m);
  if(ui.mode!=='play')return;
  const more=m.c-ui.counted;
  if(more>0){ui.counted=m.c;ui.wallet+=more;keep();}
}
function finish(end){
  if(ui.mode!=='play')return;
  const more=end.coins-ui.counted;
  if(more>0){ui.wallet+=more;keep();}
  const last=island.me;
  // The personal end message can arrive before the island's splat broadcast.
  ui.survivors=end.how==='left'||end.how==='away'?0:view.parade.birds.length;
  island.me=null;island.you=0;island.mine=end.ghost||0;
  ui.record=end.top>ui.best;
  if(ui.record){ui.best=end.top;save(bestKey,ui.best);}
  Object.assign(ui,{mode:'over',end,endAt:ui.t,letter:null,cask:local?null:end.pen||null,pen:null,thrownAt:0,stick:null,hint:'',danger:0,nemesis:end.id||0,foeName:end.by,
    cause:end.how==='mum'&&!end.by?causes.mum(''):(causes[end.how]||causes.cut)(end.by||(end.how==='knot'?'':'Somebody'))});
  if(end.crowned&&end.by)ui.cause+=' and stole your crown!';
  if(last)ui.look=[last.x,last.y];
  ui.eye=0;
  view.quips=[];
  held.clear();
  view.shake=1;play.dead();buzz(120);
  status.textContent=ui.cause+'. You owned '+pct(end.top)+' of the island.';
}

// --- What happens on the island ---
const loud=(x,y)=>ui.look?Math.max(0,1-Math.hypot(x-ui.look[0],y-ui.look[1])/26):0;
let clangAt=0;
function event(type,a,what){
  if(document.hidden)return;
  const you=ui.mode==='play'?island.you:0,name=id=>island.players.get(id)?.name||'SOMEBODY';
  switch(type){
    case 'land':{
      const [id,loop,...cells]=a,p=island.players.get(id);
      // Raccoon bit a chunk out of the leader's border back into sand.
      if(loop===6)return;
      if(!p||island.n-p.born<3&&!loop)return;
      // A printed home is extra land, never another loop.
      if(loop===8){view.flash(cells,COLORS[id]);return;}
      // Raccoon splatter on delivery or catcher's splash.
      if(loop===7){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+.5;
        if(id!==you&&!loud(x,y))return;
        const n=view.flash(cells,COLORS[id]);
        if(id===you){view.say(x,y+1,'+'+Math.max(.1,n/LAND*100).toFixed(1)+'%',COLORS[id].light,1.35);play.land(1);}
        return;
      }
      // Under every bounce of the beach ball. Only the big splash at the end gets a number.
      if(loop===9){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+.5;
        if(id!==you&&!loud(x,y))return;
        const n=view.flash(cells,COLORS[id]);
        if(id===you&&n>40)view.say(x,y+7,'+'+(n/LAND*100).toFixed(1)+'%',COLORS[id].light,1.3);
        return;
      }
      // Small sprinkle of land dropped by a firework burst.
      if(loop===10){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+.5;
        if(id!==you&&!loud(x,y))return;
        const n=view.flash(cells,COLORS[id]);
        if(id===you&&loud(x,y))view.say(x,y+1,'+'+Math.max(.1,n/LAND*100).toFixed(1)+'%',COLORS[id].light,.85);
        return;
      }
      // Slop from the volcano comes down far from whoever set it off.
      if(loop===2){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+1.5,far=loud(x,y);
        if(!far)return;
        const n=view.flash(cells,COLORS[id]);
        play.drip(far);
        if(id===you)view.say(x,y,'+'+Math.max(.1,n/LAND*100).toFixed(1)+'%',COLORS[id].light,.85);
        return;
      }
      // Giant mum's webbed footprints become land in your colour.
      if(loop===3){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+1.5;
        if(id===you||loud(x,y))view.flash(cells,COLORS[id]);
        return;
      }
      // The puddle under somebody who fell out of the sky.
      if(loop===5){
        const c=cells[0]+(cells[1]>>1),x=c%N+.5,y=Math.floor(c/N)+.5;
        if(id!==you&&!loud(x,y))return;
        const n=view.flash(cells,COLORS[id]);
        if(id===you){view.say(p.sx??p.x,(p.sy??p.y)+3,'+'+Math.max(.1,n/LAND*100).toFixed(1)+'%',COLORS[id].light,1.3);play.land(1);}
        return;
      }
      // What a ghost takes, a few steps at a time.
      if(loop===4){
        const c=cells[0],x=c%N+.5,y=Math.floor(c/N)+.5;
        if(loud(x,y))view.splash(x,y,COLORS[id].light,3,.5);
        return;
      }
      if(id!==you&&!loud(p.x,p.y))return;
      const n=view.flash(cells,COLORS[id]);
      if(id!==you)return;
      if(loop){
        homecoming=cells;
        if(n>=SHAPE_MIN_CELLS)pendingDraw={cells,n};
      }
      const share=n/LAND*100;
      view.say(p.sx??p.x,p.sy??p.y,'+'+(share>=10?share.toFixed(0):Math.max(.1,share).toFixed(1))+'%',COLORS[id].light,Math.min(1.7,.9+share*.12));
      play.land(share);buzz(Math.min(40,10+share*6));
      ui.loops++;
      return;
    }
    case 'shape':{
      const s=what;
      if(!s)return;
      const shape=SHAPES[s.idx];
      if(!shape)return;
      if(s.id===you&&you){
        const me=island.players.get(you);
        let packed=null;
        if(pendingDraw){
          const ext=extractContour(expandRuns(pendingDraw.cells),N);
          if(ext)packed=packContour(normalizeContour(ext.poly,2));
        }
        if(!packed)packed=packContour(normalizeContour(shape.pts,0));
        pendingDraw=null;
        inspectSpot={x:s.cx,y:s.cy};
        view.glowLast(COLORS[you]);
        const prev=ui.book[shape.id],isNew=!prev;
        const entry={
          n:(prev?.n||0)+1,
          s:Math.max(prev?.s||0,s.score),
          c:(!prev||s.score>=prev.s)?packed:prev.c,
          a:(!prev||s.score>=prev.s)?s.ang:(prev.a||0),
          m:(!prev||s.score>=prev.s)?(s.mirror?1:0):(prev.m||0),
          k:(!prev||s.score>=prev.s)?you:(prev.k||you)
        };
        ui.book[shape.id]=entry;
        keepBook();
        const lines=banter(s.idx,s.runner,island.n+(me?.trip||0)*37);
        const rank=100+s.score+(s.first?40:0)+(isNew?20:0);
        recordBestDrawing({
          rank,shapeIdx:s.idx,potatoKind:null,name:shape.name.toUpperCase(),
          yell:lines.yell,quip:lines.quip,contour:packed,angle:s.ang,mirror:s.mirror?1:0,
          colorId:you,firstToday:s.first,firstName:s.firstName,duckCount:Math.max(1,view.parade.birds.length)
        });
        if(me&&!rivalNearby(me)){
          const side=Math.cos(me.sd??me.dir)>=0?-1:1;
          const tag=isNew?'New in sketchbook! ('+Object.keys(ui.book).length+'/'+SHAPES.length+')':'';
          view.quip(lines.yell,lines.quip,tag,side,me.sx??me.x,me.sy??me.y);
          play.guess(true);
        }
      }else if(loud(s.cx,s.cy)>0){
        view.glowLast(COLORS[s.id]);
      }
      return;
    }
    case 'splat':{
      const [id,by,how]=a;
      if(how==='left'||how==='away')return;
      view.splash(what.x,what.y,COLORS[id].main,26,1.2);
      if(by===you&&you){
        const revenge=id===ui.nemesis&&what.name===ui.foeName;
        view.say(what.x,what.y,how==='loop'?'SWALLOWED!':how==='mum'?'STOMPED!':how==='ball'?'FLATTENED!':how==='knot'?'TWO FOR ONE!':'SPLAT!',YELLOW,1.5);
        if(island.crown===id)notify((revenge?'REVENGE! ':'')+'CROWN STOLEN! +'+KING.bounty+' BONUS COINS',YELLOW,3);
        else notify(revenge?'REVENGE! '+what.name+' IS GONE. +25 COINS':how==='mum'?'MUM STOMPED '+what.name+'! +10 COINS':how==='ball'?'YOUR BALL FLATTENED '+what.name+'! +10 COINS':how==='knot'?'TWO FOR ONE! '+what.name+' WENT, TOO. +10 COINS':'YOU '+(how==='cut'?'SPLATTED ':'SWALLOWED ')+what.name+'! +10 COINS',YELLOW);
        if(revenge){ui.wallet+=25;keep();}
        view.shake=.8;play.splat();play.kill();buzz(60);
        dared('cut');if(how==='loop')dared('loop');
      }else play.splat(loud(what.x,what.y)*.6);
      if(id===ui.nemesis&&ui.mode==='play')ui.nemesis=0;
      return;
    }
    // Two tails tied together, by me or by two others.
    case 'knot':{
      const [p,q,x,y]=a,mine=you&&(p===you||q===you),far=loud(x,y);
      if(far||mine){view.splash(x,y,COLORS[p].light,8,.8);view.splash(x,y,COLORS[q].light,8,.8);view.say(x,y,'KNOT!',YELLOW,1.5);}
      if(ui.mode!=='play')return;
      play.knot(mine?1:.7*far);
      if(mine){view.shake=Math.max(view.shake,.4);buzz([30,40,30]);notify('TIED TO '+name(p===you?q:p)+'! GO TO EACH OTHER\'S LAND',YELLOW,4);}
      else if(far>.2)notify(name(p)+' AND '+name(q)+' TIED A KNOT. CUT IT!',PAPER,3);
      return;
    }
    case 'untie':{
      const [p,q,home]=a,mine=you&&(p===you||q===you);
      if(what&&(mine||loud(what.x,what.y)))view.splash(what.x,what.y,PAPER,8,.6);
      if(!mine||ui.mode!=='play')return;
      play.loosen();
      notify(home===you?'KNOT UNTIED. SAFE AT HOME':home?name(home)+' WENT HOME. THE KNOT IS UNDONE':'THE KNOT CAME LOOSE!',home===you?'#8bf071':PAPER,3);
      return;
    }
    case 'unite':{
      const [p,q,px,py,qx,qy]=a,mine=you&&(p===you||q===you),A=island.players.get(p),B=island.players.get(q);
      if(!A||!B)return;
      const party=(x,y,most)=>{view.fives.meet(x,y,[p,A.points],[q,B.points],most,mine?1:.6*loud(x,y));view.say(x,y-1.5,'HIGH FIVE!',YELLOW,1.2);};
      if(mine){
        // Off to the seam instead of diving into the land.
        view.parade.birds=[];view.parade.trip=null;
        if(p===you)party(px,py);else party(qx,qy);
      }else{
        if(loud(px,py))party(px,py,4);
        if(loud(qx,qy)&&Math.hypot(px-qx,py-qy)>9)party(qx,qy,4);
      }
      if(ui.mode!=='play')return;
      play.unite(mine?1:.6*Math.max(loud(px,py),loud(qx,qy)));
      if(mine){
        view.shake=Math.max(view.shake,.7);buzz([40,30,80]);
        notify((p===you?'YOU':name(p))+' CLOSED IT FOR BOTH! +'+KNOT.worth+' COINS EACH',YELLOW,4);
      }
      return;
    }
    case 'loot':{
      const [,by,kind,power]=a;
      if(!what)return;
      view.splash(what.x,what.y,kind===SLIME?'#7be04d':YELLOW,kind===COIN?4:9,.7);
      if(by!==you||!you)return;
      play.coin(kind);
      dared(['coin','slime','chest','slime'][kind]);
      if(kind===GOLD)notify('GOLDEN SLIME! +25 COINS',YELLOW);
      if(kind===CHEST){
        play.chest();
        const i=POWERS.indexOf(power);
        notify(['HOT SAUCE! YOU ARE FASTER','BUBBLE! NOBODY CAN CUT YOUR TAIL','BIG SPLASH! MORE LAND'][i],['#ffb35c','#a8f0ff','#8bf071'][i]);
      }
      return;
    }
    case 'king':
      if(what)view.splash(what.x,what.y,KINGLY.main,60,1.6);
      if(a[0]===you&&you){ui.loopedKing=true;notify('KING LOOPED! HIS CROWN IS YOURS! +'+KING.worth,YELLOW,4);view.shake=1;play.king();buzz(100);dared('king');}
      return;
    case 'crown':{
      const [to,from,x,y,until]=a;
      view.toss(to,from,x,y,until);
      if(!until)return;
      if(!to){
        const former=island.players.get(from);
        if(former)former.released=ui.t;
        if(you)play.whistle();
      }else if(you&&to!==you)notify(name(to)+' HAS THE CROWN! SPLAT FOR +'+KING.bounty,YELLOW,3);
      return;
    }
    // Everybody hears the volcano, wherever they are.
    case 'smoke':
      if(ui.mode!=='play')return;
      notify('THE GROUND RUMBLES. RACE TO THE SMOKE!','#ffb35c',4);
      view.shake=Math.max(view.shake,.3+.3*loud(...a));play.rumble(.4+.6*loud(...a));buzz([40,60,40,60,40]);
      return;
    case 'rise':
      view.splash(a[0],a[1],'#70435c',22,1.1);
      if(ui.mode==='play'){notify('A VOLCANO! LOOP IT',YELLOW,3);play.rise(.35+.65*loud(...a));}
      return;
    case 'erupt':{
      const [id,x,y,...blobs]=a,mine=id===you&&you;
      view.erupt(x,y,blobs,COLORS[id],island.n);
      if(ui.mode!=='play')return;
      view.shake=Math.max(view.shake,mine?1:.35+.5*loud(x,y));
      play.erupt(mine?1:.4+.6*loud(x,y));
      if(mine){view.say(x,y,'KABOOM!',YELLOW,1.7);notify('IT RAINS LAND! EVERY SPLAT IS HOME',YELLOW,4);buzz(120);}
      else notify(name(id)+' SET OFF THE VOLCANO',COLORS[id].light);
      return;
    }
    case 'burp':
      view.sink(...a);
      if(ui.mode==='play'){if(loud(...a))view.say(...a,'BURP...',PAPER,1.1);play.burp(.35+.65*loud(...a));notify('NOBODY LOOPED THE VOLCANO. BURP...');}
      return;
    case 'duck':
      if(ui.mode==='play'){
        play.peep(.4+.6*loud(a[0],a[1]));
        notify('A LOST DUCKLING! LOOP IT!',YELLOW,3.5);
      }
      return;
    case 'crab':
      if(ui.mode==='play'){
        play.knock(.4+.6*loud(a[0],a[1]));
        notify('A HERMIT CRAB! LOOP IT FOR HOUSE ARMOR','#ff9ec2',3.5);
      }
      return;
    case 'cannon':
      if(ui.mode==='play'){play.snore(.5+.5*loud(a[0],a[1]));notify('A SLEEPING CANNON! LOOP IT AND FLY!','#d9b8ff',3.5);}
      return;
    case 'cannonbye':view.tuckIn(...a);return;
    case 'gulp':{
      const [id,x,y]=a,mine=id===you&&you,far=loud(x,y);
      if(mine){
        // They come along instead of diving into the land.
        view.loadDucks(ui.t);homecoming=null;
        ui.aim={own:false};
        play.gulp();buzz(60);notify('GULP! HOLD ON TO YOUR HAT!',YELLOW,2.4);
      }else if(ui.mode==='play'){play.gulp(far);notify(name(id)+' IS IN THE CANNON. LOOK UP!',COLORS[id]?.light||PAPER,3);}
      if(far||mine)view.say(island.cannon.x,island.cannon.y,'GULP!',YELLOW,1.3);
      return;
    }
    case 'boom':{
      const {x,y}=island.cannon||{x:0,y:0},mine=a[0]===you&&you,far=loud(x,y);
      if(far||mine){view.splash(x,y,'#fff8e6',26,1.3);view.splash(x,y,'#ff9626',16,1.5);view.say(x,y,'BOOM!',YELLOW,2);}
      if(ui.mode!=='play')return;
      play.boom(mine?1:.3+.7*far);view.shake=Math.max(view.shake,mine?1:.6*far);
      if(mine)buzz([90,30,40]);
      return;
    }
    case 'splot':{
      const [id,x,y]=a,mine=id===you&&you,far=loud(x,y);
      if(!far&&!mine)return;
      view.splash(x,y,COLORS[id].main,54,1.7);view.splash(x,y,COLORS[id].light,20,1.3);
      view.say(x,y-1,'SPLAT!',COLORS[id].light,2);
      if(ui.mode!=='play')return;
      play.splat(mine?1:far);play.bigSplash(mine?.8:.6*far);view.shake=Math.max(view.shake,mine?1:.6*far);
      if(mine){buzz(120);notify('YOUR SECOND HOME! START LOOPS FROM HERE',COLORS[id].light,3.5);}
      return;
    }
    case 'boing':{
      const [id,x0,y0,x,y]=a,p=island.players.get(id),mine=id===you&&you,far=loud(x0,y0);
      if(p)p.boing={x:x0,y:y0,t:0};
      if(!far&&!mine)return;
      view.say(x,y,'BOING!','#a8f0ff',1.3);
      if(ui.mode==='play')play.boing(mine?1:far);
      if(mine){buzz([30,30,60]);notify('BOING! YOU ARE STILL IN ONE PIECE','#a8f0ff',3);}
      return;
    }
    case 'crabbye':
      if(loud(a[0],a[1]))view.splash(a[0],a[1],'#f0dfb4',10,.6);
      return;
    case 'crabpop':{
      const [by,kind,cx,cy,ex,ey]=a,mine=by===you&&you,far=loud(cx,cy);
      view.popHouse(by,kind,cx,cy,ex,ey);
      view.say(cx,cy,'PLOP!',YELLOW,1.5);
      if(ui.mode!=='play')return;
      play.crabPlop(mine?1:.45+.55*far);
      play.squeak(mine?.9:.35+.65*far);
      if(mine){view.shake=Math.max(view.shake,.5);buzz(50);notify(CRAB.houses[kind]+' ARMOR! SAVES YOU ONCE','#8bf2e8',3.5);}
      else notify(name(by)+' STOLE THE CRAB\'S '+CRAB.houses[kind]+'!',COLORS[by]?.light||PAPER,3);
      return;
    }
    case 'shatter':{
      const [vid,bid,kind,ox,oy,hx,hy]=a,far=Math.max(loud(ox,oy),loud(hx,hy));
      view.shatterHouse(kind,ox,oy,hx,hy,COLORS[vid]);
      if(vid===you&&you){
        view.say(hx,hy,'SAVED!','#8bf071',1.6);
        notify('HOUSE SHATTERED! BACK HOME SAFE!','#8bf071',3.5);
        view.shake=Math.max(view.shake,.7);play.shatter(1);buzz([40,30,70]);
      }else if(bid===you&&you){
        view.say(ox,oy,'CRACK! +'+CRAB.bounty,YELLOW,1.4);
        notify('BROKE '+name(vid)+'\'S HOUSE! +'+CRAB.bounty+' COINS',YELLOW,3);
        view.shake=Math.max(view.shake,.5);play.shatter(1);play.coin(1);buzz(40);
      }else if(ui.mode==='play'&&far>.05)play.shatter(far);
      return;
    }
    case 'reclaim':{
      const [id,kind,x,y]=a,mine=id===you&&you,far=loud(x,y);
      view.reclaimHouse(id,kind,x,y);
      if(ui.mode!=='play')return;
      if(mine){play.reclaim(1);notify('THE CRAB TOOK ITS HOUSE BACK!','#ff9ec2',3);}
      else if(far>.05)play.reclaim(far);
      return;
    }
    case 'artist':
      if(you){play.plop();notify('LOOP THE ARTIST FOR A SECOND HOME!',YELLOW,3.5);}
      return;
    case 'paint':{
      const {x,y,by}=island.artist;
      view.splash(x,y,COLORS[by].main,16);
      if(you){
        play.plop();
        if(by===you)notify('CLOSE ANOTHER LOOP IN 8s!',YELLOW,2.4);
        else notify('LOOP THE CANVAS TO STEAL THE PAINTING!',COLORS[by].light,2.4);
      }
      return;
    }
    case 'stealart':
      if(!you)return;
      if(a[0])play.clang();
      notify(!a[0]?'THE CANVAS IS FREE AGAIN!':a[0]===you?'YOU STOLE THE PAINTING!':name(a[0])+' STOLE THE PAINTING!',YELLOW);
      return;
    case 'signed':{
      const [{by,x,y,painter}]=a;
      view.splash(x,y,COLORS[by].main,24,1.3);
      if(!you)return;
      if(you===by){play.reward();buzz(60);notify('SECOND HOME PAINTED!',YELLOW,3);}
      else if(you===painter)notify(name(by)+' GOT YOUR SECOND HOME!',COLORS[by].light);
      else if(loud(x,y))play.plop();
      return;
    }
    case 'artistbye':
      if(you&&what?.by&&(what.by===you||what.thief===you))notify('PAINTING UNFINISHED',PAPER);
      return;
    case 'raccoon':
      if(ui.mode==='play'){
        play.psst(.45+.55*loud(a[0],a[1]));
        notify('A SNEAKY RACCOON! LOOP IT TO ROB THE LEADER!','#d8c8ff',3.5);
      }
      return;
    case 'ball':
      if(ui.mode==='play'){play.ballHello(.45+.55*loud(a[0],a[1]));notify('A GIANT BEACH BALL! LOOP IT!',YELLOW,3.5);}
      return;
    case 'ballbye':
      view.strays.push({x:a[0],y:a[1],t:0});
      return;
    case 'ballhit':{
      const [id,from,x,y,,rally]=a,mine=id===you&&you,lost=from===you&&you&&!mine,far=loud(x,y),p=island.players.get(id);
      ui.bops=0;
      if(p)p.butt=ui.t;
      // Sent off by my own loop: they stay to watch instead of diving in.
      if(mine&&rally===1&&from!==id){view.parade.watch(ui.t);homecoming=null;}
      if(far||mine||lost){view.splash(x,y,COLORS[id].light,18,1.2);view.say(x,y,from===id?'NICE!':rally>1?'BONK! x'+rally:'BONK!',COLORS[id].light,1.6);}
      if(ui.mode!=='play')return;
      play.header(mine||lost?1:.3+.7*far);view.shake=Math.max(view.shake,mine?.7:.35*far);
      if(from===id){if(mine)buzz(30);return;}
      if(mine){buzz(60);notify(rally>1?'GREAT HEADER! IT\'S YOUR BALL NOW':'HEADBUTT! EVERY BOUNCE IS YOUR LAND',YELLOW,3.2);}
      else if(lost){buzz([40,30,40]);notify(name(id)+' STOLE YOUR BALL! HEAD IT BACK!','#ff9db1',3.2);}
      else if(rally===1)notify(name(id)+' HAS THE BALL. WALK INTO IT TO STEAL IT!',COLORS[id].light,3.4);
      return;
    }
    case 'ballhop':{
      const [how,x,y]=a,{by}=island.ball||{};
      if(!how)return;
      ui.bops=(ui.bops||0)+1;
      const far=loud(x,y),mine=by===you&&you;
      if(far){view.splash(x,y,COLORS[by]?.main||'#f0dfb4',how===2?14:8,how===2?1:.7);view.shake=Math.max(view.shake,.2*far);}
      if(far&&how===2)view.say(x,y,'BOING!',COLORS[by]?.light||PAPER,1.2);
      if(ui.mode==='play')play.bop(ui.bops,mine?Math.max(.35,far):far,how===2);
      return;
    }
    case 'ballpop':{
      const [id,x,y]=a,mine=id===you&&you,far=loud(x,y);
      if(far||mine){view.splash(x,y,COLORS[id]?.main||PAPER,26,1.4);view.confetti(x,y);view.say(x,y,'BANG!',YELLOW,2);}
      if(ui.mode!=='play')return;
      play.ballPop(mine?1:.25+.75*far);view.shake=Math.max(view.shake,mine?.8:.6*far);
      if(mine){buzz([80,30,30]);notify('BANG! ONE LAST BIG SPLASH FOR YOU',COLORS[id].light,3);}
      return;
    }
    case 'raccoonbye':
      if(loud(a[0],a[1]))view.splash(a[0],a[1],'#f0dfb4',10,.6);
      return;
    case 'raccoongo':{
      const [by,to,bandit,rx,ry]=a,mine=by===you&&you,victim=to===you&&you,far=loud(rx,ry);
      if(far||mine)view.splash(rx,ry,COLORS[by]?.light||PAPER,12,.9);
      if(ui.mode!=='play')return;
      play.salute(mine||victim?1:.35+.65*far);
      if(mine){
        buzz(40);
        notify(bandit?'ALREADY #1! RACCOON ROBS '+name(to)+' INSTEAD!':'HEIST ON! RACCOON IS ROBBING '+name(to)+'!',YELLOW,3.5);
      }else if(victim){
        buzz([40,40,40]);
        notify(name(by)+' SENT A RACCOON TO ROB YOU!','#ff9db1',3.5);
      }else notify(name(by)+' SENT A RACCOON AFTER '+name(to)+'!',COLORS[by]?.light||PAPER,3);
      return;
    }
    case 'raccoonbite':{
      const [by,to,,bx,by_]=a,mine=by===you&&you,victim=to===you&&you,far=loud(bx,by_);
      if(far||mine||victim){
        view.splash(bx,by_,COLORS[to]?.main||PAPER,24,1.25);
        view.say(bx,by_,'YOINK!',COLORS[by]?.light||YELLOW,1.45);
      }
      if(ui.mode!=='play')return;
      play.yoink(mine||victim?1:.35+.65*far);
      if(victim){view.shake=Math.max(view.shake,.55);buzz([60,30,60]);notify('YOINK! CHASE THE RACCOON TO STOP IT!','#ff9db1',3.8);}
      else if(mine){buzz(40);notify('YOINK! YOUR RACCOON IS BOLTING HOME!',YELLOW,3.2);}
      else notify(name(by)+'\'S RACCOON ROBBED '+name(to)+'! CATCH IT!',COLORS[by]?.light||PAPER,3);
      return;
    }
    case 'raccoondump':{
      const [by,sx,sy,,coins]=a,mine=by===you&&you,far=loud(sx,sy);
      view.cheerRaccoon(sx,sy,what?Math.cos(what.sd)<0?-1:1:1);
      if(far||mine){
        view.splash(sx,sy,COLORS[by]?.main||YELLOW,32,1.35);
        view.splash(sx,sy,YELLOW,14,1.1);
        view.say(sx,sy-1,'+'+coins+' COINS!',YELLOW,1.4);
      }
      if(ui.mode!=='play')return;
      play.chitter(mine?1:.35+.65*far);
      if(mine){view.shake=Math.max(view.shake,.45);buzz([30,30,70]);play.coin(2);notify('HEIST COMPLETE! FRESH LAND +'+coins+' COINS!',YELLOW,3.8);}
      else if(far>.15)notify(name(by)+'\'S RACCOON DELIVERED THE LOOT!',COLORS[by]?.light||PAPER,2.8);
      return;
    }
    case 'raccooncatch':{
      const [catcher,by,cx,cy,ex,ey]=a,mine=catcher===you&&you,lost=by===you&&you,far=loud(cx,cy);
      view.fleeRaccoon(cx,cy,ex,ey,true);
      if(far||mine||lost){
        view.splash(cx,cy,COLORS[catcher]?.main||YELLOW,24,1.2);
        view.say(cx,cy,'CAUGHT!',YELLOW,1.45);
      }
      if(ui.mode!=='play')return;
      play.raccoonSqueak(mine||lost?1:.35+.65*far);
      if(mine){view.shake=Math.max(view.shake,.45);buzz(60);notify('CAUGHT THE RACCOON! FREE LAND SPLASH!','#8bf071',3.5);}
      else if(lost){buzz([40,40]);notify(name(catcher)+' CAUGHT YOUR RACCOON!','#ff9db1',3.5);}
      else notify(name(catcher)+' CAUGHT THE RACCOON!',COLORS[catcher]?.light||PAPER,2.8);
      return;
    }
    case 'raccoonflee':{
      const [,fx,fy,ex,ey]=a,far=loud(fx,fy);
      view.fleeRaccoon(fx,fy,ex,ey,false);
      if(ui.mode==='play'&&far>.1)play.raccoonSqueak(far*.7);
      return;
    }
    case 'mum':{
      const [id,x0,y0]=a,mine=id===you&&you,far=loud(x0,y0);
      view.splash(x0,y0,'#fff4b8',22,1.3);
      view.say(x0,y0,'QUACK!',YELLOW,2);
      if(ui.mode!=='play')return;
      view.shake=Math.max(view.shake,mine?1:.45+.55*far);
      play.bigQuack(mine?1:.45+.55*far);
      if(mine){notify('MUM IS HERE! STOMP TIME!',YELLOW,3.5);buzz([50,40,80]);}
      else notify(name(id)+' FOUND THE DUCKLING! WATCH OUT!',COLORS[id]?.light||YELLOW,3);
      return;
    }
    case 'foot':{
      const [id,fx,fy,dir,side]=a;
      view.footprint(fx,fy,dir/100,side,id);
      const far=loud(fx,fy);
      if(far>.05){
        if(ui.mode==='play')play.stomp(far);
        view.shake=Math.max(view.shake,.18*far);
        if(id&&COLORS[id])view.splash(fx,fy,COLORS[id].main,6,.6);
      }
      return;
    }
    case 'bump':{
      const [id,bx,by]=a;
      view.splash(bx,by,'#a8f0ff',8,.7);
      if(id===you&&you){view.say(bx,by,'BOOP!','#a8f0ff',1.1);play.clang();}
      else if(ui.mode==='play'&&loud(bx,by)>.15)play.clang();
      return;
    }
    case 'kingdizzy':{
      const [kx,ky]=a;
      view.splash(kx,ky,YELLOW,24,1.2);
      view.say(kx,ky,'DIZZY!',YELLOW,1.5);
      if(ui.mode==='play'){
        const far=.4+.6*loud(kx,ky);
        play.bonk(far);
        view.shake=Math.max(view.shake,.4*far);
        notify('THE SLOP KING IS DIZZY! LOOP HIM NOW!',YELLOW,3.5);
      }
      return;
    }
    case 'ghost':{
      const [,x,y,seat]=a,far=loud(x,y);
      if(!far)return;
      view.splash(x,y,COLORS[seat].light,8,.6);
      if(ui.mode==='play')play.hmpf(far);
      return;
    }
    case 'pop':
      if(!what||!loud(what.x,what.y))return;
      view.splash(what.x,what.y,PAPER,10,.7);
      if(ui.mode==='play')play.poof(loud(what.x,what.y));
      return;
    case 'haunt':{
      const [,by,to,,,,own]=a;
      if(!what)return;
      const far=loud(what.x,what.y);
      if(far)view.splash(what.x,what.y,COLORS[by].light,14,.9);
      if(!you)return;
      if(by===you){
        play.cheerUp();buzz(40);
        view.say(what.x,what.y,own?'REVENGE!':'WHEEE!',COLORS[by].light,1.4);
        notify((own?'SWEET REVENGE! YOUR GHOST':what.name+'\'S GHOST')+' HAUNTS '+name(to),COLORS[by].light,3.5);
      }else if(to===you){
        play.boo();buzz([60,40,60]);
        notify('A GHOST IS AFTER YOUR LAND! GET OUT OF HOME','#ff9db1',3.5);
      }else play.cheerUp(far*.7);
      return;
    }
    // Nobody left to haunt.
    case 'burst':{
      const [,by,x,y]=a,far=loud(x,y);
      if(far){view.splash(x,y,COLORS[by].main,30,1.3);if(ui.mode==='play')play.poof(far);}
      if(by===you&&you){view.say(x,y,'POOF!',YELLOW,1.4);notify('THE GHOST BURST INTO LAND FOR YOU!',YELLOW,3);}
      return;
    }
    case 'unhaunt':{
      if(!what)return;
      if(what.shown&&loud(what.sx,what.sy)){view.splash(what.sx,what.sy,PAPER,10,.7);if(ui.mode==='play')play.poof(loud(what.sx,what.sy));}
      if(!you)return;
      if(what.by===you&&a[1])notify('YOUR GHOST TOOK '+Math.max(.1,a[1]/LAND*100).toFixed(1)+'% FOR YOU',COLORS[you].light);
      else if(what.to===you&&!island.haunter(you))notify('THE GHOST IS GONE. HOME SWEET HOME!','#8bf071');
      return;
    }
    case 'kingin':
      if(you){
        notify(view.flight?'THE KING CALLED HIS CROWN BACK!':'LOOP THE SLOP KING TO STEAL HIS CROWN!',YELLOW);
        if(!view.flight)play.crown();
      }
      return;
    // Messages from strangers.
    case 'bottle':{
      const [,x,y]=a,near=ui.look?Math.hypot(x-ui.look[0],y-ui.look[1]):99;
      if(ui.mode!=='play')return;
      play.clink(Math.max(.25,1-near/40));
      if(near<34)notify('CLINK! A MESSAGE WASHED ASHORE','#a8f0ff',3);
      return;
    }
    case 'bottlegot':
      if(what&&loud(what.x,what.y))view.splash(what.x,what.y,'#a8f0ff',6,.5);
      if(a[1]===you&&you){play.scoop();buzz(20);notify('A MESSAGE IN A BOTTLE! BRING IT HOME','#a8f0ff',3);}
      return;
    case 'bottlebye':if(what)view.adrift(what.x,what.y);return;
    case 'bottlelost':view.adrift(...a);return;
    case 'cork':{
      const p=island.players.get(a[0]),mine=a[0]===you&&you;
      if(!p)return;
      const x=p.sx??p.x,y=p.sy??p.y,far=loud(x,y);
      if(far||mine){view.splash(x,y,PAPER,8,.7);view.say(x,y-1,'POP!',PAPER,1.1);}
      if(ui.mode==='play')play.cork(mine?1:.7*far);
      return;
    }
    case 'sunset':
      if(ui.mode==='play'){play.sunset();notify('THE SUN IS SETTING! NIGHT IN 5s','#ffb35c',3.5);}
      return;
    case 'night':
      if(ui.mode==='play'){play.owl();notify('NIGHT FALLS! CATCH FIREFLIES FOR FIREWORKS','#9cc4ff',3.5);}
      return;
    case 'dawn':
      if(ui.mode==='play'){play.rooster();notify('GOOD MORNING! THE SUN IS UP',YELLOW,3);}
      return;
    case 'flygot':{
      const [,by,count]=a;
      if(what&&loud(what.x,what.y))view.splash(what.x,what.y,'#d8ff66',6,.5);
      if(by===you&&you){
        play.firefly(count);
        if(count===1)notify('FIREFLY! CARRY IT HOME IN A LOOP','#d8ff66',2.8);
      }
      return;
    }
    case 'flydrop':{
      const [fx,fy]=a,far=loud(fx,fy);
      if(far){view.splash(fx,fy,'#e8ff7a',14,.8);if(ui.mode==='play')play.flyScatter(far);}
      return;
    }
    case 'firework':{
      const [id,x0,y0,...list]=a,count=list.length/4,mine=id===you&&you;
      view.launchFireworks(id,x0,y0,list,island.n);
      if(ui.mode!=='play')return;
      if(mine){
        view.say(x0,y0,count+(count===1?' FIREWORK!':' FIREWORKS!'),YELLOW,1.5);
        notify(count+' FIREWORK'+(count>1?'S':'')+'! SPRINKLING LAND',COLORS[id].light,3.2);
        buzz(50);
      }else if(count>=4){
        notify(name(id)+' LAUNCHED '+count+' FIREWORKS!',COLORS[id]?.light||YELLOW,2.8);
      }
      return;
    }
    case 'clang':if((a[0]===you||a[1]===you)&&you&&ui.t>clangAt){clangAt=ui.t+.4;play.clang();}
  }
}

// --- Hands on ---
const ways={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]},held=new Set();
let finger=null,mouse=null;
function pointed(x,y){
  const me=island.players.get(island.you);
  if(!me||me.sx===undefined)return;
  const [X,Y]=view.put(me.sx,me.sy,.6);
  if(Math.hypot(x-X,y-Y)>10)ui.want=Math.atan2((y-Y)/TILT,x-X);
}
window.addEventListener('pointermove',e=>{
  awake();
  if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];ui.keys=false;return;}
  if(!finger||e.pointerId!==finger.id)return;
  let dx=e.clientX-finger.x,dy=e.clientY-finger.y;
  const d=Math.hypot(dx,dy);
  // The middle of the stick comes along with the thumb.
  if(d>46){finger.x+=dx*(1-46/d);finger.y+=dy*(1-46/d);dx*=46/d;dy*=46/d;}
  if(d>7){ui.want=Math.atan2(dy/TILT,dx);if(ui.aim?.fresh)ui.aim.own=true;}
  ui.stick={x:finger.x,y:finger.y,dx,dy};
});
window.addEventListener('pointerdown',e=>{
  unlock();awake();
  if(e.pointerType==='mouse'){mouse=[e.clientX,e.clientY];return;}
  ui.touch=true;
  if(ui.mode!=='play'||e.target?.dataset?.id)return;
  mouse=null;ui.keys=false;
  finger={id:e.pointerId,x:e.clientX,y:e.clientY};
  if(ui.aim)ui.aim.fresh=true;
  ui.stick={x:e.clientX,y:e.clientY,dx:0,dy:0};
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{if(finger?.id===e.pointerId){finger=null;ui.stick=null;}});
window.addEventListener('keydown',e=>{
  awake();
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(ways[e.code]){
    e.preventDefault();
    if(ui.mode==='book'&&!e.repeat){
      if(e.code==='ArrowLeft'||e.code==='KeyA')act('bookprev');
      else if(e.code==='ArrowRight'||e.code==='KeyD')act('booknext');
      return;
    }
    if(!held.has(e.code)&&ui.aim)ui.aim.own=true;
    held.add(e.code);ui.keys=true;
    return;
  }
  if(e.repeat)return;
  if(e.code==='KeyM')return act('sound');
  if(ui.letter&&/^(Digit|Numpad)[123]$/.test(e.code))return act('stamp'+(Number(e.code.at(-1))-1));
  if(e.code==='Escape'&&ui.pen)return act('penback');
  if(e.code==='Escape')return act({play:'leave',hats:'back',book:'back',over:'title'}[ui.mode]);
  if((e.code==='Space'||e.code==='Enter')&&!e.target?.dataset?.id){
    e.preventDefault();
    act({title:'start',over:'again',hats:'back',book:'back'}[ui.mode]);
  }
});
window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>held.clear());
window.addEventListener('contextmenu',e=>e.preventDefault());
let touchedAt=0;
// Nobody looks at the title screen: no need to keep sending it an island.
function awake(){
  touchedAt=ui.t;
  if(!resting||document.hidden)return;
  resting=false;heardAt=performance.now();
  if(ui.mode!=='play'&&!local)say({t:'watch'});
}
function doze(){
  if(resting||ui.mode==='play'||ui.mode==='join'||ui.waiting)return;
  resting=true;
  if(!local)say({t:'rest'});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){doze();rest();held.clear();}else{awake();unlock();}});

function steer(){
  if(ui.keys){
    let x=0,y=0;
    for(const code of held){x+=ways[code][0];y+=ways[code][1];}
    if(x||y)ui.want=Math.atan2(y,x);
  }else if(mouse){
    // In the cannon the camera moves along with the aim, so there it counts from the middle of the screen.
    if(ui.aim){if(Math.hypot(mouse[0]-ui.w/2,mouse[1]-ui.h/2)>10)ui.want=Math.atan2((mouse[1]-ui.h/2)/TILT,mouse[0]-ui.w/2);}
    else pointed(...mouse);
  }
  island.step(ui.aim?aiming():ui.want);
}
// In the cannon: a direction as soon as I do something, or null, and then it finds a good spot by itself.
function aiming(){
  const {aim}=ui,shot=island.cannon?.shot;
  // Land first, then steer on from the direction I flew in.
  if(!shot||shot.id!==island.you||shot.landAt&&island.n>=shot.landAt){ui.aim=null;return ui.want;}
  // Whatever I was doing until it had swallowed me doesn't count.
  if(island.n<shot.aimAt){Object.assign(aim,{own:false,fresh:false,want:ui.want,mouse});return null;}
  if(!aim.own){
    if(!ui.keys&&mouse&&aim.mouse)aim.own=Math.hypot(mouse[0]-aim.mouse[0],mouse[1]-aim.mouse[1])>24;
    else if(finger)aim.own=Math.abs(turnTo(aim.want,ui.want))>.35;
  }
  return aim.own?ui.want:null;
}
async function copy(words){
  try{await navigator.clipboard.writeText(words);return true;}catch{}
  // Older browsers only copy what is selected.
  try{
    const box=document.createElement('textarea');
    box.value=words;
    box.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';
    document.body.appendChild(box);
    box.select();
    const copied=document.execCommand('copy');
    box.remove();
    if(copied)return true;
  }catch{}
  window.prompt?.('Copy this:',words);
  return false;
}
async function pass(words){
  if(navigator.share&&globalThis.matchMedia?.('(pointer:coarse)').matches){
    try{await navigator.share({title:'Slop Raider',text:words,url:link});return false;}
    catch(err){if(err?.name==='AbortError')return false;}
  }
  return copy(words+' '+link);
}
function act(id){
  if(!id)return;
  unlock();
  if(id==='start'&&ui.mode==='title'||id==='again'&&ui.mode==='over'&&!ui.waiting&&ui.t-ui.endAt>.45){
    today();play.tap();if(ui.mode==='title')toldPost();
    if(ui.mode==='title')ui.mode='join';else ui.waiting=true;
    // Move over to the server as soon as it is there.
    if(line?.open)local=null;
    asked=ui.t;
    if(local||line?.open)ask();else connect();
  }else if(id==='leave'&&ui.mode==='play'){
    Object.assign(ui,{mode:'title',hint:'',danger:0,stick:null,eye:0,letter:null});
    island.me=null;island.you=0;
    play.tap();say({t:'leave'});askPost();
  }else if(id==='title'&&!ui.waiting){ui.mode='title';ui.pen=null;askPost();}
  else if(id==='bottle'&&ui.mode==='over'&&ui.cask&&!ui.thrownAt&&!ui.pen){ui.pen={w:[],hand:handful([])};ui.toastEnd=0;play.page();}
  else if(ui.pen&&ui.mode==='over'&&/^(tile\d|pen(back|mix)|throw)$/.test(id)){
    const {pen}=ui,n=pen.w.length;
    if(id==='throw'){
      if(n<3)return;
      ui.pen=null;ui.thrownAt=ui.t;
      say({t:'throw',w:pen.w});play.toss();
      notify('OFF IT GOES. SOMEBODY WILL FIND IT','#a8f0ff',3);
      return;
    }
    if(id==='penback'){if(!n)ui.pen=null;else pen.w.pop();}
    else if(id==='penmix'){if(n<3)pen.hand=handful(pen.w);}
    else{
      const i=pen.hand[Number(id.at(-1))];
      if(n>2||i===undefined)return;
      pen.w.push(i);
    }
    play.page();
    if(ui.pen&&id!=='penmix'&&pen.w.length<3)pen.hand=handful(pen.w);
  }else if(/^stamp[012]$/.test(id)){
    const {letter}=ui;
    if(ui.mode!=='play'||!letter||letter.sent||letter.word<3)return;
    letter.stamp=Number(id.at(-1));letter.sent=ui.t;
    say({t:'stamp',id:letter.id,kind:letter.stamp});
    play.stamped();buzz(20);
  }
  else if(id==='hats'&&(ui.mode==='title'||ui.mode==='over')&&!ui.waiting){ui.from=ui.mode;ui.mode='hats';play.tap();}
  else if(id==='book'&&(ui.mode==='title'||ui.mode==='over')&&!ui.waiting){ui.from=ui.mode;ui.mode='book';play.page();}
  else if(id==='bookprev'&&ui.mode==='book'&&ui.bookPage>0){ui.bookPage--;play.page();}
  else if(id==='booknext'&&ui.mode==='book'&&ui.bookPage<Math.ceil(SHAPES.length/8)-1){ui.bookPage++;play.page();}
  else if(id==='back'){ui.mode=ui.from;play.tap();}
  else if(id==='sound'){ui.mute=!ui.mute;save(muteKey,ui.mute);setMute(ui.mute);play.tap();}
  else if(id==='invite'){play.tap();pass('Loop it and it\'s yours. Meet me on Slop Island:').then(ok=>ok&&notify('LINK COPIED. SEND IT TO A FRIEND',YELLOW));}
  else if(id==='share'){
    const {end,bestDrawing:d}=ui;
    play.tap();
    const art=d?' My ducklings thought I drew '+(d.shapeIdx>=0?SHAPES[d.shapeIdx].a+' '+SHAPES[d.shapeIdx].name:d.name.toLowerCase())+'.':'';
    pass('I owned '+pct(end.top)+' of Slop Island'+(end.kills?' and splatted '+end.kills+(end.kills>1?' rivals':' rival'):'')+(end.kings?' and looped the Slop King':'')+'.'+art+' Can you beat that?').then(ok=>{if(ok){ui.shared=true;notify('COPIED. GO BRAG!',YELLOW);}});
  }else if(/^hat\d+$/.test(id)){
    const i=Number(id.slice(3)),{price,name}=HATS[i];
    if(!ui.owned.includes(i)){
      if(ui.wallet<price){play.clang();return notify((price-ui.wallet)+' MORE COINS FOR '+name);}
      ui.wallet-=price;ui.owned.push(i);play.buy();notify(name+' HAT IS YOURS!',YELLOW);
    }else play.tap();
    ui.hat=i;keep();
  }
}
// Real buttons lie over the painted ones, for keyboards and screen readers.
const real=new Map();
function place(){
  const now=new Set();
  for(const {id,label,x,y,w,h,off} of hud.buttons){
    now.add(id);
    let b=real.get(id);
    if(!b){
      b=document.createElement('button');
      b.type='button';b.dataset.id=id;
      b.onclick=()=>act(id);
      b.addEventListener('pointerenter',()=>{ui.hover=id;});
      b.addEventListener('pointerleave',()=>{if(ui.hover===id)ui.hover='';if(ui.down===id)ui.down='';});
      b.addEventListener('pointerdown',()=>{ui.down=id;});
      b.addEventListener('pointerup',()=>{ui.down='';});
      main.appendChild(b);real.set(id,b);
    }
    const at=[x,y,w,h].map(n=>Math.round(n)).join();
    if(b.at!==at){b.at=at;Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}
    if(b.says!==label){b.says=label;b.setAttribute('aria-label',label);}
    if(b.disabled!==!!off)b.disabled=!!off;
  }
  for(const [id,b] of real)if(!now.has(id)){b.remove();real.delete(id);if(ui.hover===id)ui.hover='';if(ui.down===id)ui.down='';}
}

// The first game explains itself, one line at a time.
let learnt=!!read(learntKey,false);
function teach(me){
  if(learnt||ui.aim){ui.hint='';return;}
  const out=me.flags&1,pal=island.mate(me.id);
  if(pal){ui.hint='YOU SHARE ONE LOOP! WALK TO '+pal.name+'\'S LAND';return;}
  if(ui.loops>=2){
    ui.hintEnd||=ui.t+6;
    ui.hint='CUT A RIVAL\'S TAIL TO SPLAT THEM. GUARD YOURS!';
    if(ui.t>ui.hintEnd){learnt=true;save(learntKey,true);}
  }else if(ui.loops===1&&!out)ui.hint='YOURS! LOOP COINS, CHESTS AND RIVALS, TOO';
  else if(!out)ui.hint=(ui.touch?'DRAG TO STEER':'STEER WITH THE MOUSE OR ARROWS')+'. LEAVE YOUR PATCH!';
  else ui.hint=me.points.length>9?'NOW GO BACK HOME TO CLOSE THE LOOP':'DRAW A LOOP...';
}
let alarmAt=0;
function watchOut(me){
  // In a knot the tail of the other one is as good as mine.
  const pal=island.mate(me.id),tail=pal?[...me.points,...pal.points]:me.points;
  const close=p=>{
    if((p.sx-me.sx)**2+(p.sy-me.sy)**2>=1600)return false;
    for(let i=0;i<tail.length;i+=2){
      const q=tail[i];
      if((p.sx-q[0])**2+(p.sy-q[1])**2<6.5**2)return true;
    }
    return false;
  };
  ui.danger=0;
  if(me.flags&1&&!(me.flags&12)){
    if(island.king&&!(island.king.dizzy>island.n)&&close(island.king))ui.danger=1;
    else if(island.mum&&island.mum.id!==me.id&&island.n<island.mum.atBeach){
      const m=island.mum,ux=Math.cos(m.dir),uy=Math.sin(m.dir),ahead=Math.hypot(m.ex-m.x0,m.ey-m.y0);
      for(let i=0;i<tail.length;i+=2){
        const px=tail[i][0]-m.x0,py=tail[i][1]-m.y0,proj=px*ux+py*uy;
        if(proj>-4&&proj<ahead+2&&Math.abs(px*-uy+py*ux)<5.2){ui.danger=1;break;}
      }
    }
    const b=island.ball,at=!ui.danger&&b?.to&&b.by&&b.by!==me.id&&island.bouncing(island.n);
    if(at){
      const far=Math.hypot(b.x1-b.x0,b.y1-b.y0)||1,ux=(b.x1-b.x0)/far,uy=(b.y1-b.y0)/far;
      for(let i=0;i<tail.length;i+=2){
        const px=tail[i][0]-at.x,py=tail[i][1]-at.y,ahead=px*ux+py*uy;
        if(ahead>-1&&ahead<BALL.hop*1.5&&Math.abs(px*-uy+py*ux)<BALL.cut+1){ui.danger=1;break;}
      }
    }
    if(!ui.danger)for(const p of island.players.values())if(p!==me&&p!==pal&&close(p)){ui.danger=1;break;}
  }
  if(ui.danger&&ui.t>alarmAt){alarmAt=ui.t+.7;play.alarm();}
}

// One tile after the other, very seriously. Then it waits a while for a stamp.
function readOut(me,dt){
  const {letter:l}=ui;
  if(!l)return;
  const age=ui.t-l.at,word=Math.max(0,Math.min(3,Math.floor((age-.35)/.75)));
  if(word>l.word){l.word=word;play.speak(word);}
  l.dim+=((ui.danger?.25:ui.rivalClose&&me.flags&1?.55:1)-l.dim)*Math.min(1,dt*6);
  // Then they are off, or at once when it gets dangerous.
  if(ui.danger||me.flags&1&&age>5||l.sent&&ui.t-l.sent>1.1)l.gone||=ui.t;
  if(l.sent&&!l.off&&ui.t-l.sent>1.1){l.off=true;play.toss();}
  if(l.sent?ui.t-l.sent>BYE:age>STAY)ui.letter=null;
}
let last=0,errors=0;
function frame(now){
  requestAnimationFrame(frame);
  // Sixty a second is plenty on a phone, even if its screen can do 120: it stays cool, and that keeps it fast.
  if(phone&&now-last<(ui.mode==='hats'||ui.mode==='book'?24:10))return;
  try{
    const pause=(now-last)/1000,dt=Math.min(.1,Math.max(0,(now-last)/1000));
    last=now;ui.t+=dt;
    // Whoever can't keep up gets fewer pixels.
    if(ui.mode!=='hats'&&ui.mode!=='book'&&pace.feed(pause))resize();
    if(local)local.arena.run(performance.now());
    if(line&&!resting&&performance.now()-heardAt>7000)hangUp();
    if(!line&&ui.t>retry&&!resting)connect();
    // The server doesn't answer. Nobody waits for a game here.
    if((ui.mode==='join'||ui.waiting)&&ui.t-asked>5){asked=ui.t;hangUp();}
    // Back on the real island once nobody plays on the one in here.
    if(local&&line?.open&&(ui.mode==='title'||ui.mode==='over'&&!ui.waiting)){local=null;say({t:'watch'});}
    if(!local&&ui.mode!=='play'&&ui.t-touchedAt>240)doze();
    if(!island.owner)return;
    if(ui.mode==='play'){
      acc=Math.min(acc+dt*HZ,8);
      while(acc>=1&&island.me){acc--;steer();}
    }
    island.frame(dt,Math.min(1,acc));
    ui.table=island.ranking();
    const me=ui.mode==='play'&&island.players.get(island.you);
    if(me){
      ui.look=[me.sx,me.sy];
      ui.peak=Math.max(ui.peak,island.percent(me.id));
      if(ui.peak>=VOTE)ui.voted=true;
      dared('share',ui.peak);
      const [first]=ui.table;
      if(first===me&&!ui.first&&ui.loops>1){ui.first=true;notify('YOU ARE THE BIGGEST ON THE ISLAND!',YELLOW);play.crown();}
      else if(first!==me&&ui.first&&island.land[first.id]>island.land[me.id]*1.1)ui.first=false;
      teach(me);watchOut(me);ui.rivalClose=rivalNearby(me);readOut(me,dt);
    }else if(ui.mode!=='over'||ui.t-ui.endAt>2){
      // Follow somebody interesting.
      let star=island.players.get(ui.eye);
      if(!star){star=island.players.get(ui.nemesis)||ui.table[0];ui.eye=star?.id||0;}
      if(star)ui.look=[star.sx,star.sy];
    }
    view.draw(ui,dt);
    if(ui.mode==='play'&&!document.hidden)for(const h of island.haunts.values())if(h.there&&!(h.booAt>ui.t)){h.booAt=ui.t+2.2;play.boo(.7*loud(h.sx,h.sy));}
    hud.draw(view.c,ui);
    place();
    if(ui.mode==='play')music(me&&me.flags&1,ui.danger);
  }catch(err){if(errors++<5)console.error('Frame failed',err);}
}
connect();
if(!line)alone();
requestAnimationFrame(frame);
