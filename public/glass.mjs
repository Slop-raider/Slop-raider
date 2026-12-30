// Everything you see: the sheet of paper, the race, the pad and the buttons.
import {icon,ICON} from './scene.mjs';
import {NEED,HILL,HILL_WIDE,HILL_HIGH} from './track.mjs';
import {REACH,GRID,INK} from './legs.mjs';
import {CRAYONS,SAMPLES} from './doodles.mjs';
import {crayon,eyes,card,mix,trace,INKY,PAPER} from './paint.mjs';
import {write,wide} from './letters.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=k=>k*k*(3-2*k),TAU=Math.PI*2;
const nth=n=>n+(n===1?'ST':n===2?'ND':n===3?'RD':'TH');
const LASTCALL=25.5,RED='#e63946',GREEN='#2fae5b',GREY='#7d8597';
const TIPS={wheel:'FLAT AHEAD: A BIG WHEEL IS FAST',spikes:'SPIKES CLIMB AND PADDLE',small:'LOW ROOF: DRAW A TINY WHEEL'};
const MEET={bumps:'BUMPS! ROLL OVER THEM',pits:'PITS! STAY BIG',stairs:'STEPS! SPIKES CLIMB',cliff:'A WALL! SPIKES CLIMB',slide:'WHEEEE! WHEELS ROLL',tunnel:'LOW ROOF! GO TINY',pool:'WATER! SPIKES PADDLE',spring:'BOING!'};
const SPREAD=[-2.1,2.4,4.6,-3.9,6.8,9,11.2];

export class Glass{
  W=0;H=0;ratio=1;sharp=2;buttons=new Map();
  constructor(game,canvas,main){
    Object.assign(this,{game,canvas,main,ctx:canvas.getContext('2d')});
    const cam=this.cam={x:0,y:0,u:30,ox:0,oy:0,w:1,h:1,at:0,left:0,right:0,sx:x=>(x-cam.x)*cam.u+cam.ox,sy:y=>(cam.y-y)*cam.u+cam.oy};
  }
  get flat(){return this.W>this.H*1.1;}
  // A phone on its side: the pad goes under the right thumb and the race gets the full height.
  get short(){return this.flat&&this.H<500;}
  get mid(){return this.short?(this.W-this.pad().w-12)/2:this.W/2;}
  // --- Where things are ---
  sheet(){
    const {W,H}=this;
    if(this.flat){
      const s=Math.min(H-92,W*.52),side=Math.min(230,W*.3),x=(W-s-side-26)/2;
      return {x,y:H-s-24,s,side:x+s+26,wide:side};
    }
    // Tall phones have room to spare: some of it goes above, some below.
    const s=Math.min(W-32,H-322),top=Math.max(0,H-s-322)*.4;
    return {x:(W-s)/2,y:104+top,s,top};
  }
  pad(hill=false){
    const {W,H,flat}=this;
    if(this.short){
      const w=hill?W*.46:Math.min(H-104,W*.36),h=hill?(w-20)*HILL_HIGH/HILL_WIDE+60:w;
      return {x:W-w-12,y:H-h-12,w,h};
    }
    const h=flat?clamp(H*.37,120,290):Math.min(H*.34,W*.8);
    // A hill is drawn in its true proportions.
    if(hill){const w=Math.min(W-24,640,(h-60)*HILL_WIDE/HILL_HIGH+20),high=(w-20)*HILL_HIGH/HILL_WIDE+60;return {x:(W-w)/2,y:H-high-12,w,h:high};}
    const w=flat?Math.min(W-24,h*1.7):W-24;
    return {x:(W-w)/2,y:H-h-12,w,h};
  }
  hillBox(){const p=this.pad(true);return {x:p.x+10,w:p.w-20,y:p.y+p.h-14,h:(p.w-20)*HILL_HIGH/HILL_WIDE};}
  scale(p){return Math.min(p.h-30,p.w-30)/2/REACH;}
  cut(){this.fresh=true;}
  // --- Buttons: painted here, with real ones on top for fingers, keys and screen readers ---
  button(id,label,x,y,w,h,act,paint,disabled=false){
    this.wanted.add(id);
    let b=this.buttons.get(id);
    if(!b){
      b=document.createElement('button');b.dataset.id=id;
      this.buttons.set(id,b);this.main.appendChild(b);
    }
    const at=[x,y,w,h].map(Math.round).join();
    if(b.dataset.at!==at){b.dataset.at=at;Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});}
    if(b.dataset.label!==label){b.dataset.label=label;b.setAttribute('aria-label',label);}
    b.disabled=disabled;
    b.onclick=()=>{this.game.sound.wake();act();};
    paint();
  }
  plate(id,words,x,y,w,h,color,act,{size=h*.36,ink=INKY,off=false}={}){
    const {ctx}=this;
    this.button(id,words,x,y,w,h,act,()=>{
      card(ctx,x,y,w,h,off?mix(color,'#ffd24a',.45):color,{drop:off?0:h>50?6:4,edge:off?mix(INKY,'#ffd24a',.55):INKY});
      write(ctx,words,x+w/2,y+h/2,size,{most:w-22,color:off?mix(ink,'#ffd24a',.5):ink});
    },off);
  }
  note(words,x,y,size=17){const {ctx}=this,w=Math.min(this.W-30,wide(words,size)+36);card(ctx,x-w/2,y-18,w,36,'#ffc917',{drop:4});write(ctx,words,x,y,size,{most:w-20});}
  speaker(x,y,s){
    const {ctx}=this,{sound,saved,store}=this.game,u=s/40;
    this.button('sound',sound.on?'Sound off':'Sound on',x,y,s,s,()=>{sound.set(!sound.on);saved.sound=sound.on;store();},()=>{
      card(ctx,x,y,s,s,'#ffffff',{drop:3,line:2.5,round:10});
      ctx.beginPath();ctx.moveTo(x+9*u,y+16*u);ctx.lineTo(x+15*u,y+16*u);ctx.lineTo(x+22*u,y+10*u);ctx.lineTo(x+22*u,y+30*u);ctx.lineTo(x+15*u,y+24*u);ctx.lineTo(x+9*u,y+24*u);ctx.closePath();ctx.fillStyle=INKY;ctx.fill();
      ctx.strokeStyle=sound.on?INKY:RED;ctx.lineWidth=3*u;ctx.lineCap='round';ctx.beginPath();
      if(sound.on){ctx.moveTo(x+27*u,y+15*u);ctx.quadraticCurveTo(x+32*u,y+20*u,x+27*u,y+25*u);}
      else{ctx.moveTo(x+26*u,y+16*u);ctx.lineTo(x+33*u,y+24*u);ctx.moveTo(x+33*u,y+16*u);ctx.lineTo(x+26*u,y+24*u);}
      ctx.stroke();
    });
  }
  pencil(x,y,tilt,s=1){
    const {ctx}=this;
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(s,s);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-6,-14);ctx.lineTo(-6,-46);ctx.lineTo(6,-46);ctx.lineTo(6,-14);ctx.closePath();
    ctx.fillStyle='#ffc917';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
    ctx.beginPath();ctx.rect(-6,-54,12,8);ctx.fillStyle='#ff6fae';ctx.fill();ctx.stroke();ctx.restore();
  }
  draw(dt){
    const {game,canvas,ctx}=this,w=innerWidth,h=innerHeight,r=Math.min(this.sharp,devicePixelRatio||1);
    if(w!==this.W||h!==this.H||r!==this.ratio||!this.sized){
      Object.assign(this,{W:w,H:h,ratio:r,sized:true});
      canvas.width=Math.max(1,Math.round(w*r));canvas.height=Math.max(1,Math.round(h*r));
    }
    ctx.setTransform(r,0,0,r,0,0);
    this.wanted=new Set();
    const time=game.now/1000,{race}=game;
    if(game.mode==='paper')this.paper(time);
    else{
      if(race.on&&game.me)this.race(time,dt);else this.desk();
      if(race.hop)this.hop(time);
    }
    for(const [id,b] of this.buttons)if(!this.wanted.has(id)){b.remove();this.buttons.delete(id);}
  }
  // --- The sheet of paper ---
  desk(){
    const {ctx,W,H}=this;
    ctx.fillStyle='#ffd24a';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='#ffc930';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();
    for(let i=-H;i<W;i+=46){ctx.moveTo(i,H+10);ctx.lineTo(i+H+20,-10);}
    ctx.stroke();
  }
  paper(time){
    this.desk();
    const {ctx,W,H,flat,game}=this,{paper,saved,sound,now}=game,s=this.sheet(),{x,y}=s,q=s.s,alive=!!(paper.born&&saved.d);
    write(ctx,'DOODLE DERBY',W/2-(flat||s.top>20?0:22),flat?33:36+s.top*.8,flat?26:24+Math.min(8,s.top*.12),{color:RED,edge:'#ffffff',most:flat||s.top<=20?W-130:W-40,tilt:-.015});
    const words=paper.note||(alive?'IT IS ALIVE! ADD MORE, OR RACE IT':'DRAW ANYTHING. IT COMES ALIVE!');
    if(!flat)write(ctx,words,W/2,77+s.top*.92,14.5,{most:W-36});
    card(ctx,x,y,q,q,PAPER,{drop:8,round:8});
    ctx.beginPath();
    for(let i=1;i<10;i++){ctx.moveTo(x+q*i/10,y+5);ctx.lineTo(x+q*i/10,y+q-5);ctx.moveTo(x+5,y+q*i/10);ctx.lineTo(x+q-5,y+q*i/10);}
    ctx.strokeStyle='#dbe7ee';ctx.lineWidth=1.5;ctx.stroke();
    for(const [a,t] of [[.12,-.5],[.88,.5]]){ctx.save();ctx.translate(x+q*a,y);ctx.rotate(t);ctx.globalAlpha=.8;ctx.fillStyle='#9fdcf5';ctx.fillRect(-26,-9,52,18);ctx.restore();}
    if(!paper.strokes.length&&!paper.line)this.idea(time,x,y,q);
    ctx.save();ctx.translate(x,y);ctx.scale(q/100,q/100);
    const b=paper.box,breath=alive&&!paper.line?Math.sin(time*3)*.01:0;
    if(b){ctx.translate(b.cx,b.y1);ctx.scale(1-breath,1+breath);ctx.translate(-b.cx,-b.y1);}
    crayon(ctx,paper.strokes);
    if(paper.line)crayon(ctx,[paper.line.slice()]);
    if(b){
      const k=clamp((now-paper.born)/350,0,1),size=b.size*.1*(k<1?ease(k)*(1+Math.sin(k*Math.PI)*.5):1);
      if(!paper.line){paper.look[0]*=.97;paper.look[1]=paper.look[1]*.97+.01;}
      if(size>.2)eyes(ctx,b.ex,b.ey,size,paper.look[0],paper.look[1],time%3.7<.13?1:0);
    }
    ctx.restore();
    // Crayons and the rest.
    const box=flat?{x:s.side,y:y+34,w:s.wide}:{x:16,y:y+q+22,w:W-32},across=flat?3:9,step=box.w/across,rad=Math.min(step*.42,flat?Math.min(24,q*.06):21),row=rad*2.35;
    if(flat)write(ctx,words,s.side,y+10,13,{align:'left',most:s.wide});
    CRAYONS.forEach((c,i)=>{
      const cx=box.x+step*(i%across+.5),cy=box.y+rad+Math.floor(i/across)*row,on=paper.color===i;
      this.button('crayon'+i,'Crayon '+(i+1),cx-step/2,cy-rad-3,step,rad*2+6,()=>{paper.color=i;sound.play('click');},()=>{
        ctx.beginPath();ctx.ellipse(cx,cy,rad*(on?1:.78),rad*(on?1:.78),0,0,TAU);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=on?'#ffffff':INKY;ctx.lineWidth=on?5:2.5;ctx.stroke();
        if(on){ctx.beginPath();ctx.ellipse(cx,cy,rad+3,rad+3,0,0,TAU);ctx.strokeStyle=INKY;ctx.lineWidth=2.5;ctx.stroke();}
      });
    });
    const ty=box.y+(flat?row*3+6:rad*2+14),th=flat?Math.min(42,q*.13):42,tw=(box.w-16)/3,off=!paper.strokes.length;
    this.plate('undo','UNDO',box.x,ty,tw,th,'#ffffff',()=>{paper.strokes.pop();game.sheetChanged();sound.play('click');},{size:13,off});
    this.plate('new','NEW',box.x+tw+8,ty,tw,th,'#ffffff',()=>{paper.strokes=[];game.sheetChanged();sound.play('click');},{size:13,off});
    this.plate('idea','IDEA',box.x+tw*2+16,ty,tw,th,'#ffffff',()=>{
      paper.idea=((paper.idea??Math.floor(Math.random()*SAMPLES.length))+1)%SAMPLES.length;
      game.sketch(SAMPLES[paper.idea].d.s.map(k=>k.slice()));
    },{size:13});
    const gh=flat?Math.min(74,q*.2):62,gy=flat?y+q-gh:Math.min(ty+th+18,H-gh-16),beat=alive&&!paper.line?Math.sin(time*5)*2:0;
    this.plate('go',alive?'RACE IT!':'DRAW FIRST',box.x-beat,gy-beat/2,box.w+beat*2,gh+beat,alive?GREEN:'#fff1c2',game.go,{size:gh*.38,ink:alive?'#ffffff':INKY,off:!alive});
    this.speaker(W-54,14,40);
  }
  // Somebody else's idea, very faint, that draws itself on an empty sheet.
  idea(time,x,y,q){
    const {ctx}=this,list=SAMPLES[Math.floor(time/3.6)%SAMPLES.length].d.s,k=(time%3.6)/3.6;
    let left=list.reduce((n,l)=>n+l.length,0)*Math.min(1,k*1.5),tip=null;
    ctx.save();ctx.translate(x+q*.2,y+q*.2);ctx.scale(q*.006,q*.006);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#cfd8e0';ctx.lineWidth=3.5;
    for(const l of list){
      const n=Math.min((l.length-1)/2,Math.floor(left/2));
      left-=l.length;
      if(n<1)break;
      ctx.beginPath();ctx.moveTo(l[1],l[2]);
      for(let i=1;i<n;i++)ctx.lineTo(l[1+i*2],l[2+i*2]);
      ctx.stroke();tip=[l[n*2-1],l[n*2]];
    }
    ctx.restore();
    if(tip)this.pencil(x+q*(.2+tip[0]*.006),y+q*(.2+tip[1]*.006),.6,1.2);
  }
  // From the paper into the race: the drawing jumps out.
  hop(time){
    const {ctx,W,H,game,cam}=this,{race,now}=game,{hop}=race,s=this.sheet(),b=hop.sticker.box,x=s.x+b.cx/100*s.s,y=s.y+b.cy/100*s.s,u=b.size/200*s.s,face={ratio:this.ratio,look:[.8,0]};
    if(!hop.land){
      hop.sticker.draw(ctx,x,y-Math.abs(Math.sin(time*7))*18,u,{...face,squash:Math.sin(time*14)*.12});
      if(now-hop.from>900)write(ctx,'FINDING A RACE...',W/2,H-60,18,{edge:'#ffffff'});
      return;
    }
    const r=game.me,k=clamp((now-hop.land)/800,0,1),e=ease(k);
    if(!r)return;
    hop.sticker.draw(ctx,x+(cam.sx(r.x)-x)*e,y+(cam.sy(r.y+.42)-y)*e-Math.sin(e*Math.PI)*H*.12,u+(cam.u-u)*e,{...face,tilt:e*TAU});
    if(k===1){race.hop=null;game.sound.play('thud',.6);game.sparks(r.x,r.y,r.sticker.color,12);}
  }
  // --- The race ---
  race(time,dt){
    const {ctx,W,H,flat,game,cam}=this,{race,now,pad,saved}=game,mine=game.me,left=race.ends-game.clock,rest=race.phase==='rest',over=!!mine.done||rest;
    // Done? Then look at whoever is still at it.
    const running=mine.done&&!rest&&now-race.home>3200?[...race.racers.values()].filter(r=>!r.done).sort((a,b)=>b.x-a.x):[];
    const star=running.find(r=>r.id===race.watch)||running.find(r=>!r.bot)||running[0]||mine;
    race.watch=star.id;
    const p=this.pad(over),party=rest||star.done;
    cam.w=W;cam.h=H;cam.u=flat?Math.min(W/26,Math.max(18,(this.pad().y-50)/8)):Math.min(W/13,H/22);
    cam.ox=W*(flat?.33:.25);cam.oy=this.pad().y-cam.u*(flat?1.75:3.1);
    if(this.short)Object.assign(cam,{u:Math.min(W/30,H/12.5),ox:W*.17,oy:H*.74});
    const tx=party?race.track.finish+(flat?5:3.4):star.x+clamp(star.vx*.1,-.3,.9),ty=party?0:clamp((star.y-.6)*.85,-2.6,9),jump=this.fresh||Math.abs(tx-cam.x)>25;
    this.fresh=false;
    cam.x+=(tx-cam.x)*(jump?1:Math.min(1,dt*7));cam.y+=(ty-cam.y)*(jump?1:Math.min(1,dt*4));
    cam.at=cam.x;cam.left=cam.x-cam.ox/cam.u;cam.right=cam.left+W/cam.u;
    this.watch(mine);
    const {land}=race;
    land.backdrop(ctx,cam,time);land.banners(ctx,cam,false);land.ground(ctx,cam,time);land.posts(ctx,cam);
    // Before the start everybody stands apart, so you can see the drawings.
    const apart=race.phase==='ready'?ease(clamp((left-.2)/.9,0,1)):0;
    let i=0;
    const all=[...race.racers.values()].filter(r=>r!==mine);
    for(const r of all){r.seen=r.x+SPREAD[i++%7]*apart;this.racer(r,r.seen,time);}
    mine.seen=mine.x;
    if(!race.hop)this.racer(mine,mine.x,time);
    land.water(ctx,cam,time);land.banners(ctx,cam,true);
    race.bits=race.bits.filter(b=>(b.life-=dt)>0);
    ctx.lineCap='round';
    for(const b of race.bits){
      b.vy-=13*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=dt*8;
      const x=cam.sx(b.x),y=cam.sy(b.y),s=cam.u*.13;
      ctx.globalAlpha=clamp(b.life*3,0,1);ctx.strokeStyle=b.color;ctx.lineWidth=cam.u*.13;
      ctx.beginPath();ctx.moveTo(x-Math.cos(b.a)*s,y-Math.sin(b.a)*s);ctx.lineTo(x+Math.cos(b.a)*s,y+Math.sin(b.a)*s);ctx.stroke();
    }
    ctx.globalAlpha=1;
    if(!rest)this.names([...all,mine]);
    const pick=race.racers.get(race.pick);
    if(pick&&now-race.picked<3500)
      this.plate('hide','SCRIBBLE OUT',clamp(cam.sx(pick.seen)-70,8,W-148),Math.max(112,cam.sy(pick.y)-cam.u*3.6),140,34,'#ffffff',()=>game.hide(pick),{size:12});
    this.top(time,left,rest);
    if(over)this.hillPad(time,left);else this.legPad(time);
  }
  // What is coming, whether it goes well, and what to say about it.
  watch(mine){
    const {race,now,saved}=this.game;
    if(mine.x>race.farthest+.5||race.phase!=='race'){race.farthest=mine.x;race.moved=now;}
    const next=race.track.section(mine.x+1.5),l=mine.legs;
    race.need=NEED[next.kind]||'wheel';
    if(l){const near=l.pts.filter(q=>Math.hypot(...q)<l.far*.55).length/l.pts.length;race.worn=l.far<.95?'small':near>.18?'spikes':'wheel';}
    if(next===race.section||race.phase!=='race'||mine.done||mine.flags&2)return;
    race.section=next;
    if(next.hill?.n)this.game.toast('HILL BY '+next.hill.n,2.4,CRAYONS[next.hill.c]);
    else if(!saved.met[next.kind]&&MEET[next.kind]){saved.met[next.kind]=1;this.game.store();this.game.toast(MEET[next.kind],2.4);}
  }
  racer(r,x,time){
    const {ctx,W,cam,game,ratio}=this,{race,pad}=game,u=cam.u,px=cam.sx(x),py=cam.sy(r.y),mine=r===game.me;
    if(px<-u*3||px>W+u*3)return;
    const color=mix(r.sticker.color,INKY,.12),wait=race.phase==='ready'?Math.sin(time*5+r.id)*.09:0;
    // New legs pop out a bit too far and spring back.
    const size=u*(r.pop<1?1-(1-r.pop)**3+Math.sin(r.pop*Math.PI)*.25:1);
    const leg=(path,shade)=>{
      if(!path||size<1)return;
      ctx.save();ctx.translate(px,py);ctx.rotate(-r.a);ctx.scale(size,size);ctx.lineCap='round';ctx.lineJoin='round';
      ctx.strokeStyle='#ffffff';ctx.lineWidth=.34;ctx.stroke(path);ctx.strokeStyle=shade;ctx.lineWidth=.19;ctx.stroke(path);ctx.restore();
    };
    ctx.globalAlpha=mine||race.phase!=='race'||r.done?1:.75;
    leg(r.back,mix(color,'#ffffff',.42));
    if(r.flags&2)this.plane(px,py-u*1.9,u);
    // In a tunnel the paper gets squashed a little.
    const low=r.y<2.2&&race.track.roofs.some(o=>x>o.x0-.6&&x<o.x1+.6),drawing=mine&&pad.line;
    if(r.scribbled)this.scribble(px,py-u*.4,u);
    else r.sticker.draw(ctx,px,py-u*(low?.12:.42+wait),u*(low?.76:1),{ratio,tilt:r.tilt,squash:r.squash+(low?.28:0)+wait*.6,
      look:drawing?[0,1]:[clamp(r.vx*.2,.2,.9),clamp(-r.vy*.12,-.8,.8)],blink:r.blink<0?1:0,wide:r.vy<-8?1.35:1});
    if(r.id===race.crown&&!r.scribbled)this.crown(px+r.tilt*u,py-u*(low?.95:1.6),u*.5,r.tilt);
    leg(r.front,color);
    ctx.beginPath();ctx.ellipse(px,py,u*.13,u*.13,0,0,TAU);ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=u*.06;ctx.stroke();
    ctx.globalAlpha=1;
  }
  scribble(x,y,u){
    const {ctx}=this;
    ctx.strokeStyle='#8f96a8';ctx.lineWidth=u*.22;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-u*.5,y-u*.9);
    for(let i=1;i<9;i++)ctx.lineTo(x+(i%2?1:-1)*u*(.95-Math.abs(i-4)*.12),y+(i-4)*u*.22);
    ctx.stroke();
  }
  crown(x,y,s,tilt=0){
    const {ctx}=this;
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
    ctx.beginPath();ctx.moveTo(-s,s*.5);ctx.lineTo(-s*1.1,-s*.6);ctx.lineTo(-s*.45,0);ctx.lineTo(0,-s*.9);ctx.lineTo(s*.45,0);ctx.lineTo(s*1.1,-s*.6);ctx.lineTo(s,s*.5);ctx.closePath();
    ctx.fillStyle='#ffc917';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=s*.2;ctx.lineJoin='round';ctx.stroke();ctx.restore();
  }
  plane(x,y,u){
    const {ctx}=this;
    ctx.beginPath();ctx.moveTo(x-u*1.7,y-u*.7);ctx.lineTo(x+u*2,y);ctx.lineTo(x-u*1.3,y+u*.5);ctx.lineTo(x-u*.9,y);ctx.closePath();
    ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=u*.1;ctx.lineJoin='round';ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-u*.9,y);ctx.lineTo(x+u*2,y);ctx.moveTo(x-u*.3,y+u*.2);ctx.lineTo(x,y+u);ctx.stroke();
  }
  // Each on a line of its own when they would touch.
  names(all){
    const {ctx,W,cam,game}=this,rows=[],size=clamp(cam.u*.36,9,14);
    for(const r of all.sort((a,b)=>a.seen-b.seen)){
      const px=cam.sx(r.seen),mine=r===game.me,name=mine?'YOU':r.name,half=wide(name,size)/2+5;
      if(px<-20||px>W+20||game.race.hop&&mine)continue;
      let row=0;
      while(rows[row]>px-half)row++;
      if(row>3)continue;
      rows[row]=px+half;
      write(ctx,name,px,Math.max(108,cam.sy(r.y)-cam.u*(r.id===game.race.crown?2.7:1.95)-row*size*1.6),size,{edge:'#ffffff',color:mine?RED:r.bot?GREY:INKY});
    }
  }
  // --- The pad for legs ---
  shadow(kind,p,time,strong){
    const {ctx}=this,k=this.scale(p),l=ICON[kind],n=l.length/2-1,cx=p.x+p.w/2,cy=p.y+p.h/2,at=clamp((time%2.6)/1.7,0,.999)*n,m=kind==='spikes'?6:kind==='small'?1:2,i0=Math.floor(at);
    ctx.beginPath();ctx.fillStyle=strong?'#ff8c1a':'#aab6c4';
    const spot=(i,f)=>[cx+(l[i*2]+(l[i*2+2]-l[i*2])*f)/GRID*k,cy-(l[i*2+1]+(l[i*2+3]-l[i*2+1])*f)/GRID*k];
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const [x,y]=spot(i,j/m);ctx.moveTo(x+3,y);ctx.ellipse(x,y,3,3,0,0,TAU);}
    ctx.fill();
    // A pencil that shows how.
    this.pencil(...spot(i0,at-i0),.6);
  }
  legPad(time){
    const {ctx,W,game}=this,{race,pad,saved,now}=game,r=game.me,p=this.pad(),k=this.scale(p),cx=p.x+p.w/2,cy=p.y+p.h/2,color=r.sticker.color;
    card(ctx,p.x,p.y,p.w,p.h,'#ffffff',{drop:5,round:16});
    ctx.beginPath();ctx.ellipse(cx,cy,REACH*k,REACH*k,0,0,TAU);ctx.strokeStyle='#e3ebf1';ctx.lineWidth=2;ctx.stroke();
    // Whoever is new gets an example every time, others when they are stuck.
    const stuck=race.phase==='race'&&now-race.moved>3000&&!(r.flags&2),teach=saved.races<1&&race.worn!==race.need,show=!pad.line&&(!r.legs||stuck||teach);
    if(!pad.line&&r.legs){
      ctx.save();ctx.translate(cx,cy);ctx.scale(k,k);ctx.lineCap='round';ctx.lineJoin='round';ctx.globalAlpha=show?.16:.42;
      ctx.strokeStyle=color;ctx.lineWidth=.16;ctx.stroke(r.back);ctx.stroke(r.front);ctx.restore();
    }
    if(show)this.shadow(race.need,p,time,stuck);
    if(pad.line&&!pad.hill){
      const {line}=pad,left=Math.max(0,1-pad.ink/INK);
      ctx.lineCap='round';ctx.lineJoin='round';
      // The other leg draws itself.
      ctx.strokeStyle=mix(color,'#ffffff',.65);ctx.lineWidth=k*.15;ctx.stroke(trace(new Path2D(),line.length,i=>[2*cx-line[i][0],2*cy-line[i][1]]));
      ctx.strokeStyle=color;ctx.lineWidth=k*.19;ctx.stroke(trace(new Path2D(),line.length,i=>line[i]));
      ctx.fillStyle='#e3ebf1';ctx.fillRect(p.x+16,p.y+p.h-12,p.w-32,5);ctx.fillStyle=left<.2?RED:color;ctx.fillRect(p.x+16,p.y+p.h-12,(p.w-32)*left,5);
    }
    ctx.beginPath();ctx.ellipse(cx,cy,6,6,0,0,TAU);ctx.fillStyle=RED;ctx.fill();ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.stroke();
    const words=!r.legs?'DRAW LEGS AROUND THE DOT':stuck?'STUCK? TRY THIS!':teach?TIPS[race.need]:'';
    if(words)write(ctx,words,cx,p.y-14,14,{edge:'#ffffff',color:stuck?RED:INKY,most:this.short?p.w:W-30});
  }
  // --- The pad for hills ---
  hillPad(time,left){
    const {ctx,game}=this,{race,pad}=game,r=game.me,p=this.pad(true),b=this.hillBox(),line=pad.hill?pad.line:null,h=race.sent||race.hill;
    card(ctx,p.x,p.y,p.w,p.h,'#ffffff',{drop:5,round:16});
    ctx.beginPath();
    for(let i=1;i<=5;i++){ctx.moveTo(b.x,b.y-b.h*i/5);ctx.lineTo(b.x+b.w,b.y-b.h*i/5);}
    ctx.strokeStyle='#e3ebf1';ctx.lineWidth=1.5;ctx.stroke();
    ctx.lineCap='round';ctx.lineJoin='round';
    if(line){ctx.strokeStyle=r.sticker.color;ctx.lineWidth=6;ctx.stroke(trace(new Path2D(),line.length,i=>[clamp(line[i][0],b.x,b.x+b.w),clamp(line[i][1],b.y-b.h,b.y)]));}
    else if(h){
      ctx.beginPath();ctx.moveTo(b.x,b.y);h.forEach((v,i)=>ctx.lineTo(b.x+b.w*(i+1)/(HILL+1),b.y-b.h*v/100));ctx.lineTo(b.x+b.w,b.y);ctx.closePath();
      ctx.fillStyle=mix(r.sticker.color,'#ffffff',.4);ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=3;ctx.stroke();
    }else{
      // An example, one dot after the other.
      const spot=i=>[b.x+b.w*(.12+i*.026),b.y-b.h*(.12+Math.sin(i/29*Math.PI)*(.42+Math.sin(i*.6)*.25))],n=Math.floor(29*clamp((time%3)/2,0,1));
      ctx.fillStyle='#aab6c4';ctx.beginPath();
      for(let i=0;i<=n;i++){const [x,y]=spot(i);ctx.moveTo(x+3,y);ctx.ellipse(x,y,3,3,0,0,TAU);}
      ctx.fill();this.pencil(...spot(n),.6,.8);
    }
    ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+b.w,b.y);ctx.strokeStyle=INKY;ctx.lineWidth=3;ctx.stroke();
    if(h&&!race.sent&&!line){
      const bw=Math.min(150,p.w*.4);
      write(ctx,'DRAW AGAIN, OR',p.x+(p.w-bw)/2,p.y+23,13,{most:p.w-bw-30});
      this.plate('hill','USE IT!',p.x+p.w-bw-8,p.y+6,bw,32,GREEN,game.sendHill,{size:14,ink:'#ffffff'});
      if(race.phase==='rest'&&left<.9)game.sendHill();
    }else write(ctx,race.sent?'YOUR HILL IS IN THE NEXT RACE!':'DRAW A HILL FOR THE NEXT RACE',p.x+p.w/2,p.y+23,14,{most:p.w-30});
  }
  // --- The top ---
  top(time,left,rest){
    const {ctx,W,H,flat,game,cam}=this,{race,now,sound}=game,mine=game.me,x0=70,x1=W-74,y=33,word=this.short?108:flat?86:126;
    this.button('home','New doodle',12,13,40,40,game.leave,()=>{card(ctx,12,13,40,40,'#ffffff',{drop:3,line:2.5,round:10});this.pencil(23,44,.7,.62);});
    this.speaker(W-52,13,40);
    // How far everybody is, with the colors of what is coming.
    const at=x=>x0+(x1-x0)*clamp(x/race.track.finish,0,1),bar=(a,b,color,w)=>{ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();};
    ctx.lineCap='round';bar(x0,x1,INKY,11);bar(x0,x1,'#ffffff',6);ctx.lineCap='butt';
    for(const p of race.land.pieces)if(!['run','start','finish'].includes(p.kind))bar(at(p.a),at(p.b),p.kind==='pool'?'#48b4e8':p.color,6);
    for(const r of [...race.racers.values()].sort((a,b)=>(a===mine)-(b===mine)))if(!r.scribbled)r.sticker.draw(ctx,at(r.x),y-(r===mine?3:0),r===mine?17:10,{ratio:this.ratio});
    if(race.phase==='race'&&!mine.done){
      const place=1+[...race.racers.values()].filter(r=>r!==mine&&(r.done||r.x>mine.x)).length;
      write(ctx,nth(place),18,82,28,{align:'left',edge:'#ffffff',color:place===1?RED:INKY});
      if(left<LASTCALL)write(ctx,String(Math.max(0,Math.ceil(left))),W-18,82,26,{align:'right',edge:'#ffffff',color:RED});
    }
    const n=Math.ceil(left);
    if(race.phase==='ready'&&n>0&&n<4){
      if(race.beep!==n){race.beep=n;sound.play('tick');}
      write(ctx,String(n),this.mid,flat?Math.min(150,H*.36):H*.27,(flat?40:54)+left%1*26,{color:RED,edge:'#ffffff'});
    }
    if(rest&&now-race.rested>1700)this.podium(time,left);
    else if(race.toast&&now<race.toast.until){
      const k=clamp((now-race.toast.from)/180,0,1);
      write(ctx,race.toast.words,this.mid,word,(flat?22:19)*(1.35-.35*k),{most:this.mid*2-24,edge:'#ffffff',color:race.toast.color});
    }
    if(mine.done&&!rest&&now-race.home>3200)write(ctx,nth(mine.place)+' IN '+mine.done.toFixed(1)+' SEC',W/2,82,18,{most:W-40,edge:'#ffffff'});
    if(race.rewards&&now<race.rewards.until)this.note(race.rewards.words,W/2,rest?84:word+36);
  }
  podium(time,left){
    const {ctx,W,H,flat,game}=this,{race,now}=game,mine=game.me,pad=this.pad(true),side=this.short,room=side?H-68-20:pad.y-38-68,w=side?pad.x-24:Math.min(W-24,flat?520:420),h=Math.min(room,flat?270:330),x=side?12:(W-w)/2,y=68+(room-h)*.3,cx=x+w/2,small=h<210;
    const k=ease(clamp((now-race.rested-1700)/300,0,1)),words='NEXT RACE IN '+Math.max(0,Math.ceil(left));
    ctx.save();ctx.translate(cx,y+h/2);ctx.scale(.7+.3*k,.7+.3*k);ctx.translate(-cx,-y-h/2);
    card(ctx,x,y,w,h,PAPER,{drop:7,round:18});
    write(ctx,mine.place===1?'YOU WON!':'YOU CAME '+nth(mine.place||1),cx,y+(small?17:26),small?14:21,{color:mine.place===1?RED:INKY,most:w-30});
    const base=y+h-(small?22:54),u=Math.min(h*(small?.15:h<285?.122:.15),w*.1),step=w*.3;
    (race.last||[]).slice(0,3).forEach(([id,done],i)=>{
      const r=race.racers.get(id),px=cx+[0,-1,1][i]*step,tall=u*(small?[1.1,.8,.5]:[1.9,1.3,.8])[i],jump=done?Math.abs(Math.sin(time*(6-i)+i))*u*.3:0;
      card(ctx,px-step*.42,base-tall,step*.84,tall,['#ffc917','#cfd6df','#e8a25c'][i],{drop:0,round:5});
      write(ctx,String(i+1),px,base-tall/2,Math.min(tall*.6,20));
      if(!r)return;
      if(r.scribbled)this.scribble(px,base-tall-u,u);
      else{
        r.sticker.draw(ctx,px,base-tall-u*1.02-jump,u,{ratio:this.ratio,look:[Math.sin(time*2+i),0],tilt:Math.sin(time*5+i)*.08,blink:r.blink<0?1:0});
        if(!i&&done)this.crown(px,base-tall-u*2.3-jump,u*.42);
      }
      write(ctx,r===mine?'YOU':r.name,px,base+12,small?9:11,{most:step-8,color:r===mine?RED:INKY});
    });
    if(!small){const best=race.best?.[0];write(ctx,best?'MOST WINS TODAY: '+best[0]+', '+best[1]:'WIN A RACE TO GET ON THE BOARD',cx,y+h-17,11,{most:w-30,color:GREY});}
    ctx.restore();
    write(ctx,words,pad.x+pad.w/2,pad.y-15,14,{edge:'#ffffff'});
  }
}
