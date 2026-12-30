// The island and everybody on it.
import {N,MID,RADIUS,HZ,ARTIST,BALL,KING,CRAB,CANNON,RACCOON,GOLD,SLIME,fireflyAt} from './world.mjs';
import {Ground,TILT,THICK,shore} from './ground.mjs';
import {SKY,nightMood,glow,nightEyes,firefly,sparkle} from './night.mjs';
import {SHAPES,SHAPE_STAY} from './shapes.mjs';
import {drawLivingShape} from './sketch.mjs';
import {turn} from './stamp.mjs';
import {Parade,waddle,giantMum,webbedFoot,mumState} from './ducks.mjs';
import {ghost,drift} from './ghosts.mjs';
import {HOUSE_COLORS,house,hermitCrab,houseWearer,nakedCrab} from './crab.mjs';
import {artist,easel,paw,thread} from './artist.mjs';
import {raccoon} from './raccoon.mjs';
import {beachBall,ballPose,ballPath,blownAway,CONFETTI} from './ball.mjs';
import {Preview} from './preview.mjs';
import {Fives,arrows,bow,knotted,ribbon} from './knot.mjs';
import {cannon,flyer,aimArc,loft,Volley} from './cannon.mjs';
import {COLORS,KINGLY,INK,PAPER,YELLOW,disc,poly,slab,outline,blob,thing,coronet,star,text,setGlass,ROYAL_SCALE,volcano,heap,smoke} from './look.mjs';
import {bottle,washing,ebb,audience,listener} from './bottle.mjs';
import {play} from './sound.mjs';

export {TILT};
const sizeOf=item=>item.kind===2?1.05:item.kind===GOLD?1.15:.85;
const clamp01=x=>Math.min(1,Math.max(0,x));
const lit=new Uint8Array(N*N); // Scratch paper for the outline of new land.
function nearLand(owner,x,y){
  const cx=Math.floor(x),cy=Math.floor(y);
  for(let dy=-2;dy<=2;dy+=2)for(let dx=-2;dx<=2;dx+=2){
    const gx=cx+dx,gy=cy+dy;
    if(gx>=0&&gx<N&&gy>=0&&gy<N&&owner[gy*N+gx])return true;
  }
  return false;
}

function ring(c,x,y,r,angle){
  c.strokeStyle='#ffffff';c.lineWidth=.3;c.globalAlpha=.8;c.beginPath();
  for(let i=0;i<8;i++){
    const a=angle+i*Math.PI/4;
    c.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));
    c.ellipse(x,y,r,r,0,a,a+.45);
  }
  c.stroke();c.globalAlpha=1;
}

// Stroke only runs that can cross the screen. A straight stretch can be hundreds
// of samples long. Keep its endpoints while it stays within .02 cells of its
// initial direction. Ducks, warnings and the preview still get every sample.
export function tailPath(points,l,t,r,b){
  let path=null,pen=false;
  let ax,ay,vx,vy,tolerance;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],z=points[i],x=a[0],y=a[1],X=z[0],Y=z[1];
    if(x<l&&X<l||x>r&&X>r||y<t&&Y<t||y>b&&Y>b){
      if(pen)path.lineTo(x,y);
      pen=false;
      continue;
    }
    if(!pen){
      path??=new Path2D();
      path.moveTo(x,y);
      pen=true;
    }else{
      if((X-x)*vx+(Y-y)*vy>0&&((X-ax)*vy-(Y-ay)*vx)**2<=tolerance)continue;
      path.lineTo(x,y);
    }
    ax=x;ay=y;vx=X-x;vy=Y-y;tolerance=.02**2*(vx*vx+vy*vy);
  }
  if(pen){const end=points.at(-1);path.lineTo(end[0],end[1]);}
  return path;
}

export class View{
  parade=new Parade();
  preview=new Preview();
  ground=new Ground();
  volley=new Volley();
  fives=new Fives();
  base=20;zoom=1; // k is these two together. The zoom is only for shots from the cannon.
  // dust: how much of the slop that flies around, 0 to 1. seen: goes up when any land changes.
  dust=1;seen=0;era=0;
  lands=new Map();bits=[];words=[];flashes=[];quips=[];lava=[];fireworks=[];craters=[];footprints=[];splashes=[];crabRun=[];houseFly=null;reclaims=[];snaps=[];naps=[];puffs=[];raccoonRun=[];raccoonJoy=[];strays=[];tides=[];shake=0;x=MID;y=MID;k=20;calm=false;
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});}
  reset(island,x,y){this.era++;this.ground.old=true;this.flight=null;this.houseFly=null;this.parade=new Parade();this.preview.clear();this.lands.clear();this.bits=[];this.words=[];this.flashes=[];this.quips=[];this.lava=[];this.fireworks=[];this.craters=[];this.footprints=[];this.splashes=[];this.crabRun=[];this.reclaims=[];this.snaps=[];this.naps=[];this.puffs=[];this.raccoonRun=[];this.raccoonJoy=[];this.strays=[];this.tides=[];this.volley=new Volley();this.fives=new Fives();this.zoom=1;if(x!==undefined){this.x=x;this.y=y;}}
  launchFireworks(id,x0,y0,list,n){
    const color=COLORS[id]||COLORS[1];
    for(let i=0;i<list.length;i+=4){
      const [tx,ty,delay,flight]=list.slice(i,i+4);
      this.fireworks.push({id,x0,y0,tx,ty,from:n+delay,to:n+delay+flight,high:11+flight*.14,color,launched:false,burst:false,age:0});
    }
    if(this.fireworks.length>60)this.fireworks.splice(0,this.fireworks.length-60);
  }
  fleeRaccoon(x0,y0,ex,ey,caught=false){
    this.raccoonRun.push({x0,y0,ex,ey,x:x0,y:y0,t:0,caught,dur:Math.max(.55,Math.hypot(ex-x0,ey-y0)/RACCOON.flee)});
    if(this.raccoonRun.length>3)this.raccoonRun.shift();
  }
  cheerRaccoon(x,y,face=1){
    this.raccoonJoy.push({x,y,face,t:0});
    if(this.raccoonJoy.length>2)this.raccoonJoy.shift();
  }
  popHouse(to,kind,cx,cy,ex,ey){
    this.houseFly={to,kind,start:{x:cx,y:cy,z:.5},pos:{x:cx,y:cy,z:.5},age:0};
    this.crabRun.push({x0:cx,y0:cy,ex,ey,x:cx,y:cy,t:0,dur:Math.max(.55,Math.hypot(ex-cx,ey-cy)/CRAB.flee)});
    if(this.crabRun.length>3)this.crabRun.shift();
  }
  shatterHouse(kind,ox,oy,hx,hy,color){
    const cols=HOUSE_COLORS[kind]||[PAPER];
    for(const col of cols)this.splash(ox,oy,col,12,1.35);
    this.splash(hx,hy,color?.light||PAPER,12,.9);
    this.snaps.push({x0:ox,y0:oy,x1:hx,y1:hy,color:color?.light||PAPER,t:0});
    if(this.snaps.length>4)this.snaps.shift();
  }
  reclaimHouse(id,kind,x,y){
    const a=Math.hypot(x-MID,y-MID)>1?Math.atan2(y-MID,x-MID):0;
    const sx=x+Math.cos(a)*6.5,sy=y+Math.sin(a)*6.5;
    const ex=x+Math.cos(a)*16,ey=y+Math.sin(a)*16;
    this.reclaims.push({id,kind,x,y,sx,sy,ex,ey,cx:sx,cy:sy,t:0});
    if(this.reclaims.length>3)this.reclaims.shift();
  }
  // A bottle rolls back into the surf.
  adrift(x,y){this.tides.push(ebb(x,y));if(this.tides.length>4)this.tides.shift();}
  // The cannon goes back to sleep under the sand.
  tuckIn(x,y){this.naps.push({x,y,t:0});if(this.naps.length>2)this.naps.shift();}
  // The parade of the player jumps into the barrel instead of into the land.
  loadDucks(t){
    if(!this.parade.birds.length)return;
    this.volley.load(this.parade.birds,t);
    this.parade.birds=[];this.parade.trip=null;
  }
  footprint(x,y,dir,side,colorId){
    this.footprints.push({x,y,dir,side,colorId,t:0});
    if(this.footprints.length>28)this.footprints.shift();
  }
  // A second splat in midair redirects the same crown.
  toss(to,from,x,y,until){
    const start=this.flight?.pos??{x,y,z:from?2.3:3.6};
    this.flight=until?{to,start,pos:start,age:0}:null;
  }
  fly(ui,dt){
    const f=this.flight,{island,t}=ui;
    if(!f)return;
    const target=f.to?island.players.get(f.to):island.king;
    if(!target||island.crown!==f.to){this.flight=null;return;}
    const {x,y,z}=f.start,dx=target.sx-x,dy=target.sy-y;
    f.duration??=this.calm?.12:.62+Math.min(.76,Math.hypot(dx,dy)*.012);
    f.age+=dt;
    const u=Math.min(1,f.age/f.duration),ease=u*u*(3-2*u);
    const height=f.to?1.22*(target.hat?1.8:1.52)+((target.flags&1)?.12:THICK):3.5;
    f.pos={x:x+dx*ease,y:y+dy*ease,z:z+(height-z)*ease+4*u*(1-u)*5};
    if(u<1){
      f.spin=Math.sin(u*Math.PI*2)*.38;
      f.press=this.calm?0:Math.max(0,1-(1-u)*14);
      return;
    }
    this.flight=null;
    target.landed=t;
    if(ui.mode==='play'||ui.mode==='over')play.toot(f.to===island.you?1:.55);
    if(!this.calm&&f.to&&f.to===island.you)this.shake=Math.max(.45,this.shake);
  }
  // From the island to the glass, in CSS pixels.
  put(x,y,z=0){return [(x-this.x)*this.k+this.w/2,(y-this.y)*this.k*TILT+this.h/2-z*this.k];}
  splash(x,y,color,n=14,force=1){
    n=Math.ceil(this.calm?n/3:n*this.dust);
    for(let i=0;i<n;i++){
      const a=Math.random()*2*Math.PI,v=(2+Math.random()*7)*force;
      this.bits.push({x,y,z:.6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:4+Math.random()*8*force,r:.14+Math.random()*.3,color,life:1});
    }
    const most=Math.ceil(260*this.dust);
    if(this.bits.length>most)this.bits.splice(0,this.bits.length-most);
  }
  // Slips of paper that whirl down slowly.
  confetti(x,y,n=60){
    n=Math.ceil(this.calm?n/4:n*this.dust);
    for(let i=0;i<n;i++){
      const a=Math.random()*2*Math.PI,v=2+Math.random()*9;
      this.bits.push({x,y,z:2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:6+Math.random()*9,r:.24+Math.random()*.16,color:CONFETTI[Math.floor(i/n*CONFETTI.length)],life:1,slip:Math.random()*7});
    }
  }
  say(x,y,text,color=PAPER,big=1){this.words.push({x,y,text,color,big,t:0});if(this.words.length>12)this.words.shift();}
  // Small, non-blocking duckling chatter beside your blob.
  quip(yell,reply,tag,side=1,x=this.x,y=this.y){
    this.quips=[{yell,reply,tag:tag||'',side:side||1,x,y,t:0,dur:3.4}];
  }
  // Light up a closed loop's outline for 1 second when the ducklings examine what you drew (reuses the flash path).
  glowLast(){
    const last=this.flashes.at(-1);
    if(last)last.sketch=true;
  }
  flash(cells,color){
    let l=N,t=N,r=0,b=0,n=0;
    for(let i=0;i<cells.length;i+=2)for(let c=cells[i],end=c+cells[i+1];c<end;c++){
      if(!lit[c]){lit[c]=1;n++;}
      const x=c%N,y=(c-x)/N;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    this.flashes.push({...outline(lit,1,[l,t,r,b]),color,t:0});
    for(let i=0;i<cells.length;i+=2)lit.fill(0,cells[i],cells[i]+cells[i+1]);
    return n;
  }
  // Something small to say, x,y,z above the ground.
  bubble(words,x,y,z,wide){
    const {c}=this,[bx,by]=this.put(x,y,z),bh=22;
    slab(c,bx-wide/2-2,by-bh/2-2,wide+4,bh+4,11,INK);
    poly(c,INK,bx-6,by+bh/2,bx+6,by+bh/2,bx,by+bh/2+8);
    slab(c,bx-wide/2,by-bh/2,wide,bh,9,PAPER);
    poly(c,PAPER,bx-4,by+bh/2-1,bx+4,by+bh/2-1,bx,by+bh/2+5);
    text(c,words,bx,by+1,13,INK,'center',0,0,1);
  }
  // Slop on its way through the air. blobs: [x,y,r,ticks...], n: the tick when it all began.
  erupt(x,y,blobs,color,n){
    this.sink(x,y,color);
    this.splash(x,y,color.main,50,1.7);
    for(let i=0;i<blobs.length;i+=4){
      const [X,Y,r,wait]=blobs.slice(i,i+4);
      this.lava.push({x0:x,y0:y,x:X,y:Y,r,from:n+i/4*1.5,to:n+wait,high:7+wait*.12,color});
    }
  }
  // What is left goes back into the ground. No color: a sad burp.
  sink(x,y,color){this.craters.push({x,y,color,t:0});}
  refresh(island){
    const {dirty,owner,land}=island,boxes=[];
    if(!dirty.size)return;
    for(const id of dirty)if(land[id])boxes[id]=[N,N,0,0];
    for(let c=0,y=0;y<N;y++)for(let x=0;x<N;x++,c++){
      const b=owner[c]&&boxes[owner[c]];
      if(!b)continue;
      if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y;
    }
    for(const id of dirty){
      const was=this.lands.get(id),box=boxes[id];
      if(!was&&!box)continue;
      if(box)this.lands.set(id,outline(owner,id,box));else this.lands.delete(id);
      this.seen++;
      if(was&&this.ground.touches(was.box)||box&&this.ground.touches(box))this.ground.old=true;
    }
    dirty.clear();
  }
  draw(ui,dt){
    const {c,canvas}=this,{island}=ui,ratio=this.ratio=canvas.width/ui.w,t=ui.t;
    this.w=ui.w;this.h=ui.h;
    turn();setGlass(ratio);
    this.fly(ui,dt);
    if(this.houseFly){
      const f=this.houseFly,target=island.players.get(f.to);
      if(!target||!((target.flags>>4)&3)){this.houseFly=null;}
      else{
        const {x,y,z}=f.start,dx=target.sx-x,dy=target.sy-y;
        f.duration??=this.calm?.12:.36+Math.min(.32,Math.hypot(dx,dy)*.01);
        f.age+=dt;
        const u=Math.min(1,f.age/f.duration),ease=u*u*(3-2*u);
        f.pos={x:x+dx*ease,y:y+dy*ease,z:z+(THICK-z)*ease+4*u*(1-u)*4.2};
        f.spin=Math.sin(u*Math.PI*2)*.3;
        if(u>=1){this.houseFly=null;target.houseLanded=t;}
      }
    }
    this.refresh(island);
    // Bigger land, wider view.
    const goal=Math.sqrt(ui.w*ui.h/1450)*(ui.mode==='play'||ui.mode==='over'?1:.86)/(1+Math.min(.45,island.percent(ui.eye)*.012));
    this.base+=(goal-this.base)*Math.min(1,dt*3);
    if(Math.abs(goal-this.base)<goal*.003)this.base=goal;
    // Far enough away to see the cannon and the place where I come down, whichever way it points.
    const gun=island.cannon,shot=gun?.shot,aloft=ui.mode==='play'&&island.players.get(island.you)?.aloft;
    const small=Math.min(1,Math.min(ui.w/(CANNON.far+14),ui.h/(CANNON.far*TILT+24))/this.base),away=aloft&&aloft.phase!=='gulp'&&!(aloft.phase==='air'&&aloft.u>.72);
    this.zoom+=((away?small:1)-this.zoom)*Math.min(1,dt*(away?6:4.5));
    if(!away&&this.zoom>.985)this.zoom=1;
    this.k=this.base*this.zoom;
    let who=ui.look;
    if(aloft&&shot&&(aloft.phase==='in'||aloft.phase==='air'&&aloft.u<.5))who=[(gun.x+shot.ax)/2,(gun.y+shot.ay)/2];
    if(who){const s=Math.min(1,dt*(aloft?8:ui.mode==='play'?14:2.5));this.x+=(who[0]-this.x)*s;this.y+=(who[1]-this.y)*s;}
    this.shake=Math.max(0,this.shake-dt*2.4);
    // fine: how sharp the pictures are. The same during a shot, or it would need a new set at every step of the zoom.
    const {k}=this,fine=this.base*ratio,jolt=this.calm?0:this.shake*this.shake*9,ox=Math.sin(t*71)*jolt,oy=Math.cos(t*83)*jolt;
    const X=this.x,Y=this.y;
    const ground=(dx=0,dy=0)=>c.setTransform(k*ratio,0,0,k*TILT*ratio,(ui.w/2+ox-(X-dx)*k)*ratio,(ui.h/2+oy-(Y-dy)*k*TILT)*ratio);
    const stand=(x,y,s=1,z=0)=>c.setTransform(k*s*ratio,0,0,k*s*ratio,(ui.w/2+ox+(x-X)*k)*ratio,(ui.h/2+oy+(y-Y)*k*TILT-z*k)*ratio);
    const wide=ui.w/2/k+3,high=ui.h/2/k/TILT+4,seen=(x,y,m=0)=>Math.abs(x-X)<wide+m&&Math.abs(y-Y)<high+m;
    // Where the server is by now, in ticks, but smooth.
    const now=island.show+3,mood=nightMood(island.night,now),sky=SKY[mood.step],dark=mood.dark,nightCaps=dark>=.55;
    c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
    // The sea, with rings of foam.
    const far=Math.hypot(Math.abs(X-MID)+wide,Math.abs(Y-MID)+high);
    if(!this.ground.cacheSea&&far>RADIUS-2){
      c.setTransform(1,0,0,1,0,0);
      c.fillStyle=sky.sea;c.fillRect(0,0,canvas.width,canvas.height);
      ground();
      shore(c,Math.sin(t*1.3)*.35,sky);
    }
    this.ground.draw(c,this.lands,{x:X,y:Y,k,ratio,ox,oy,still:k===goal,rough:this.zoom<1?this.base*small*ratio:0,step:mood.step},canvas.width,canvas.height);
    const lift=THICK/TILT;
    const mp=mumState(island.mum,now);
    // Keep every tail (including its danger flash) visible over the parade.
    const art=island.artist,painter=island.players.get(art?.by),canvasSpot=art?.canvas;
    const target=canvasSpot||art,paintColor=COLORS[art?.thief||art?.by];
    const signed=island.signature;
    if(signed&&seen(signed.x,signed.y,3)){
      const age=Math.max(0,ARTIST.signature-(signed.until-now));
      stand(signed.x,signed.y,1,THICK);
      c.globalAlpha=clamp01((signed.until-now)/18);
      paw(c,0,0,.87+(this.calm?0:1.6*(1-clamp01(age/13))**2));
      c.globalAlpha=1;
    }
    if(painter&&canvasSpot){
      ground(0,-lift);
      thread(c,painter.sx,painter.sy,canvasSpot.x,canvasSpot.y,1.3,paintColor.light,this.calm?0:t*3%1);
    }
    const me=island.players.get(island.you),trail=me&&island.tail(me),mineColor=me&&COLORS[me.id];
    // Tied to somebody, it is about the loop of the two of us.
    const knot=ui.mode==='play'&&me&&trail&&island.ties.get(me.id),pal=knot&&island.mate(me.id),end=pal&&island.tail(pal);
    const mate=end&&{id:pal.id,x:pal.sx,y:pal.sy,trail:end,box:this.lands.get(pal.id)?.box,ribbon:[knot.ax,knot.ay,knot.bx,knot.by]};
    if(ui.mode==='play'&&me&&trail)this.preview.update(island,me,trail,this.lands.get(me.id)?.box,mate?.box?mate:null);
    else this.preview.clear();
    if(mineColor){
      this.preview.drawArea(c,ground,mineColor,t,this.calm);
      this.preview.drawLine(c,ground,mineColor,t,this.calm);
      if(mate)this.preview.drawOther(c,ground,COLORS[pal.id],t,this.calm);
      // Small ring under the feet of rivals, the Slop King, volcano or lost duckling currently inside your loop.
      if(this.preview.active&&this.preview.count){
        ground();
        const k=island.king;
        const v=island.volcano;
        const d=island.duck;
        const cr=island.crab;
        const rc=island.raccoon;
        for(const g of island.ghosts.values())if(this.preview.catches(g.x,g.y))this.preview.drawRing(c,g.x,g.y,mineColor,t,this.calm,false);
        if(target&&painter!==me&&!art.thief&&this.preview.catches(target.x,target.y))this.preview.drawRing(c,target.x,target.y,mineColor,t,this.calm,true);
        if(v&&this.preview.catches(v.x,v.y))this.preview.drawRing(c,v.x,v.y,mineColor,t,this.calm,true);
        if(d&&this.preview.catches(d.x,d.y))this.preview.drawRing(c,d.x,d.y,mineColor,t,this.calm,true);
        if(gun&&!shot&&this.preview.catches(gun.x,gun.y))this.preview.drawRing(c,gun.x,gun.y,mineColor,t,this.calm,true);
        if(island.ball&&!island.ball.to&&this.preview.catches(island.ball.x,island.ball.y))this.preview.drawRing(c,island.ball.x,island.ball.y,mineColor,t,this.calm,true);
        if(cr&&this.preview.catches(cr.sx,cr.sy))this.preview.drawRing(c,cr.sx,cr.sy,mineColor,t,this.calm,true);
        if(rc&&rc.state===0&&this.preview.catches(rc.sx,rc.sy))this.preview.drawRing(c,rc.sx,rc.sy,mineColor,t,this.calm,true);
        if(k&&this.preview.catches(k.sx,k.sy))this.preview.drawRing(c,k.sx,k.sy,mineColor,t,this.calm,true);
        for(const p of island.players.values())if(p.id!==island.you&&!(p.flags&8)&&seen(p.sx,p.sy,2)&&this.preview.catches(p.sx,p.sy)){
          this.preview.drawRing(c,p.sx,p.sy,mineColor,t,this.calm,false);
        }
      }
    }
    // Land that was just taken lights up and settles. Decent drawings hold a golden outline for 1 second.
    for(const f of this.flashes){
      f.t+=dt*(f.sketch?1:1.7);
      if(f.t>=1)continue;
      const fillT=f.sketch?f.t*1.7:f.t;
      ground(0,-lift-(fillT<1?(1-fillT)*(1-fillT)*1.1:0));
      if(fillT<1){c.globalAlpha=(1-fillT)*.85;c.fillStyle='#ffffff';c.fill(f.path);}
      c.globalAlpha=f.sketch?(1-f.t)*.95:(1-f.t)*.85;
      c.strokeStyle=f.sketch?YELLOW:f.color.light;c.lineWidth=f.sketch?.72:.5;c.stroke(f.path);
      c.globalAlpha=1;
    }
    this.flashes=this.flashes.filter(f=>f.t<1);
    // Living-land shapes: for 3 seconds, matched land briefly becomes the thing for everybody nearby!
    for(const s of island.shapes){
      if(now<s.born||now>=s.until||!seen(s.cx,s.cy,s.r*2+4))continue;
      const age=(now-s.born)/HZ,left=(s.until-now)/HZ;
      const pop=this.calm?1:Math.min(1,age/.22)*(1+.12*Math.max(0,1-age/.32));
      const fade=Math.min(1,age/.18,left/.4);
      if(fade<=.02)continue;
      ground(0,-lift);
      c.save();
      c.translate(s.cx,s.cy);
      if(s.mirror)c.scale(-1,1);
      c.rotate(s.ang);
      c.scale(s.r*pop,s.r*pop);
      c.globalAlpha=fade;
      drawLivingShape(c,s.idx,t,this.calm,COLORS[s.id]);
      c.restore();
      c.globalAlpha=1;
    }
    // Giant mum's webbed footprints (ready-made stamped pictures on the ground).
    for(const f of this.footprints){
      f.t+=dt;
      if(f.t>=9||!seen(f.x,f.y,4))continue;
      const pop=this.calm?1:Math.min(1,.7+f.t*3),fade=f.t>7?Math.max(0,1-(f.t-7)/2):1;
      ground(0,-lift);
      c.translate(f.x,f.y);c.scale(pop,pop);
      c.globalAlpha=.88*fade;
      webbedFoot(c,f.colorId,f.dir,f.side,fine);
      c.globalAlpha=1;
    }
    this.footprints=this.footprints.filter(f=>f.t<9);
    // Dotted line showing everybody giant mum's straight path (1 second warning + ahead while walking).
    if(mp&&(mp.phase==='warn'||mp.phase==='walk')){
      const m=island.mum,ux=Math.cos(m.dir),uy=Math.sin(m.dir),rem=Math.hypot(m.ex-mp.x,m.ey-mp.y);
      const step=2.6,shift=this.calm?0:(t*7)%step,strong=mp.phase==='warn';
      const dotCol=COLORS[m.id]?.light||YELLOW;
      ground(0,-lift);
      for(const [alpha,r,fill] of [[strong?.78:.48,strong?.62:.46,INK],[strong?.98:.68,strong?.42:.3,strong?YELLOW:dotCol]]){
        c.globalAlpha=alpha;c.fillStyle=fill;c.beginPath();
        for(let s=2+shift;s<rem;s+=step){
          const dx=mp.x+ux*s,dy=mp.y+uy*s;
          if(!seen(dx,dy,2))continue;
          c.moveTo(dx+r,dy);c.ellipse(dx,dy,r,r,0,0,2*Math.PI);
        }
        c.fill();
      }
      c.globalAlpha=1;
    }
    // Enormous splash rings in the sea after mum dives in.
    for(const s of this.splashes){
      s.t+=dt*.85;
      if(s.t>=1||!seen(s.x,s.y,14))continue;
      ground();
      for(let i=0;i<3;i++){
        const u=Math.max(0,s.t-i*.14)/.86;
        if(u<=0||u>=1)continue;
        c.globalAlpha=(1-u)*.9;c.strokeStyle=i===1?'#8ee6ea':PAPER;c.lineWidth=.55*(1-u*.5);
        c.beginPath();c.ellipse(s.x,s.y,1.6+u*10.5,1.6+u*10.5,0,0,2*Math.PI);c.stroke();
      }
      c.globalAlpha=1;
    }
    this.splashes=this.splashes.filter(s=>s.t<1);
    // Elastic snap-back streaks when a crab house shatters and bounces a blob safely home.
    for(const s of this.snaps){
      s.t+=dt*2.4;
      if(s.t>=1)continue;
      const u=Math.min(1,s.t*1.6),sx=s.x0+(s.x1-s.x0)*u,sy=s.y0+(s.y1-s.y0)*u;
      ground(0,-.1);
      c.globalAlpha=(1-s.t)*.85;c.strokeStyle=PAPER;c.lineWidth=1.1*(1-s.t*.5);
      c.beginPath();c.moveTo(sx,sy);c.lineTo(s.x1,s.y1);c.stroke();
      c.strokeStyle=s.color;c.lineWidth=.45;
      c.beginPath();c.ellipse(s.x1,s.y1,1.2+s.t*3.2,1.2+s.t*3.2,0,0,2*Math.PI);c.stroke();
      c.globalAlpha=1;
    }
    this.snaps=this.snaps.filter(s=>s.t<1);
    // The beach ball, and the way it is going.
    const ball=island.ball,ballAt=island.bouncing(now),pose=ball&&ballPose(ball,ballAt,now,t,this.calm);
    if(ballAt?.flying&&!this.calm)ballPath(c,ball,ballAt,COLORS[ball.by]||{light:PAPER},ground,lift,seen);
    // The ducklings of whoever it belongs to hop along with it.
    this.parade.hop=ballAt?.flying&&me&&ball.by===me.id?(this.calm?.001:Math.max(.001,Math.min(1,ballAt.z))):0;
    drift(island,now,dt);
    this.parade.sheet=false;
    for(const h of island.haunts.values())if(h.own&&me&&h.by===me.id)this.parade.sheet=true;
    const rc=island.raccoon;
    this.parade.bandit=!!(rc&&rc.state>=1&&rc.bandit&&me&&rc.by===me.id);
    this.parade.setNight(dark>=.7,t);
    // Nobody walks in a parade while there is a letter to hear.
    this.parade.follow(this.volley.busy||ui.letter&&!ui.letter.gone?null:trail,me,t,dt,TILT,this.calm,Math.min(ui.w,ui.h)/(2*this.base),mp);
    this.parade.draw(c,stand,t,this.calm,fine,ballAt);
    this.fives.draw(c,stand,seen,t,dt,fine,this.calm,(birds,t)=>this.parade.plunge(birds,t));
    const ties=new Set(island.ties.values());
    for(const k of ties)if(seen(k.x,k.y,3))ribbon(c,k,ground);
    // Tails. At night, every tail glows so you can see what to bite and what to avoid.
    for(const p of island.players.values()){
      const list=p===me?trail:island.tail(p);
      if(!list||list.length<2)continue;
      const path=tailPath(list,X-wide,Y-high,X+wide,Y+high);
      if(!path)continue;
      const color=COLORS[p.id],mine=p.id===island.you,hot=mine&&ui.danger>0&&Math.sin(t*22)>0;
      if(dark>.4){ground(0,-.1);c.strokeStyle=color.light;c.lineWidth=2.15;c.globalAlpha=.3*dark;c.stroke(path);c.globalAlpha=1;}
      else{ground(0,.3);c.strokeStyle=color.deep;c.lineWidth=1.3;c.stroke(path);}
      if(p.flags&4){ground(0,-.1);c.strokeStyle='#ffffff';c.lineWidth=1.75;c.globalAlpha=.75;c.stroke(path);c.globalAlpha=1;}
      ground(0,-.1);c.strokeStyle=hot?'#ffffff':color.main;c.lineWidth=1.05;c.stroke(path);
      ground(-.04,-.32);c.strokeStyle=hot?'#ff4f79':color.light;c.lineWidth=.24+.12*dark;c.stroke(path);
    }
    if(mate&&this.preview.home){ground(0,-.1);arrows(c,me.sx,me.sy,this.preview.home,COLORS[pal.id].main,t,this.calm);}
    // Where somebody is going to come down, and their shadow on the way there.
    const pilot=shot&&island.players.get(shot.id),flying=pilot?.aloft;
    if(flying&&flying.phase!=='gulp'&&now>=shot.aimAt){
      const air=flying.phase==='air';
      aimArc(c,{cannon:gun,x:shot.ax,y:shot.ay,t,color:COLORS[pilot.id],from:air?flying.u:0,strong:pilot.id===island.you,calm:this.calm},{ground,stand,X,Y,seen});
      if(air&&seen(pilot.sx,pilot.sy,4)){const r=1.5+flying.u*1.6;ground();c.globalAlpha=.36;disc(c,pilot.sx,pilot.sy,r,r,INK);c.globalAlpha=1;}
    }
    // Everything that stands up, back to front.
    const up=[];
    for(const i of island.items.values()){
      if(!seen(i.x,i.y))continue;
      const u=Math.min(1,Math.max(0,(island.n-i.at)/9)),live=i.kind===SLIME||i.kind===GOLD;
      up.push({y:i.fy+(i.y-i.fy)*u,x:i.fx+(i.x-i.fx)*u,i,u,z:live?Math.sin(u*Math.PI)*.9:0});
    }
    for(const k of ties)if(seen(k.x,k.y,3))up.push({x:k.x,y:k.y,bow:k});
    const {king}=island;
    if(king&&seen(king.sx,king.sy,6))up.push({x:king.sx,y:king.sy,king});
    const hill=island.volcano;
    if(hill&&seen(hill.x,hill.y,8))up.push({x:hill.x,y:hill.y,hill});
    const lost=island.duck;
    if(lost&&seen(lost.x,lost.y,6))up.push({x:lost.x,y:lost.y,lost});
    if(gun&&seen(gun.x,gun.y,7))up.push({x:gun.x,y:gun.y,gun});
    for(const o of this.naps){o.t+=dt;if(o.t<1&&seen(o.x,o.y,6))up.push({x:o.x,y:o.y,nap:o});}
    this.naps=this.naps.filter(o=>o.t<1);
    const cr=island.crab;
    if(cr&&seen(cr.sx,cr.sy,6))up.push({x:cr.sx,y:cr.sy,crab:cr});
    if(art&&seen(art.x,art.y,6))up.push({x:art.x,y:art.y,artist:true});
    if(canvasSpot&&seen(canvasSpot.x,canvasSpot.y,5))up.push({...canvasSpot,easel:true});
    if(rc&&seen(rc.sx,rc.sy,6))up.push({x:rc.sx,y:rc.sy,raccoon:rc});
    if(pose&&seen(pose.x,pose.y,8))up.push({x:pose.x,y:pose.y,ball:pose});
    for(const s of this.strays){
      s.t+=dt;
      const gone=blownAway(s);
      if(!gone)s.done=true;else if(seen(gone.x,gone.y,4))up.push({x:gone.x,y:gone.y,ball:gone});
    }
    this.strays=this.strays.filter(s=>!s.done);
    for(const b of island.bottles.values()){
      const at=washing(b,now,t,this.calm);
      if(seen(at.x,at.y,3))up.push({x:at.x,y:at.y,bottle:at});
    }
    for(const b of this.tides){
      b.t+=dt;
      const u=Math.min(1,b.t/b.dur);
      b.x=b.x0+(b.ex-b.x0)*u;b.y=b.y0+(b.ey-b.y0)*u;
      if(u>=1){b.done=true;if(seen(b.x,b.y,8)){this.splash(b.x,b.y,PAPER,9,.8);this.splash(b.x,b.y,'#8ee6ea',9,.7);}}
      else if(seen(b.x,b.y,3))up.push({x:b.x,y:b.y,bottle:{u,z:this.calm?0:Math.abs(Math.sin(b.t*7))*.5,turn:this.calm?1.15:b.t*9*(b.ex<b.x0?-1:1)}});
    }
    this.tides=this.tides.filter(b=>!b.done);
    if(me&&ui.letter&&!me.aloft)for(const d of audience(me,ui.letter,t,dt))up.push(d);
    for(const r of this.raccoonRun){
      r.t+=dt;
      const u=Math.min(1,r.t/r.dur);
      r.x=r.x0+(r.ex-r.x0)*u;r.y=r.y0+(r.ey-r.y0)*u;
      if(u>=1){r.done=true;if(seen(r.ex,r.ey,8)){this.splash(r.ex,r.ey,PAPER,12,1.1);this.splash(r.ex,r.ey,'#8ee6ea',10,.9);}}
      else if(seen(r.x,r.y,4))up.push({x:r.x,y:r.y,rflee:r});
    }
    this.raccoonRun=this.raccoonRun.filter(r=>!r.done);
    for(const r of this.raccoonJoy){
      r.t+=dt;
      if(r.t<1.1&&seen(r.x,r.y,4))up.push({x:r.x,y:r.y,rjoy:r});
    }
    this.raccoonJoy=this.raccoonJoy.filter(r=>r.t<1.1);
    for(const r of this.crabRun){
      r.t+=dt;
      const u=Math.min(1,r.t/r.dur);
      r.x=r.x0+(r.ex-r.x0)*u;r.y=r.y0+(r.ey-r.y0)*u;
      if(u>=1){r.done=true;if(seen(r.ex,r.ey,8)){this.splash(r.ex,r.ey,PAPER,12,1.1);this.splash(r.ex,r.ey,'#8ee6ea',10,.9);}}
      else if(seen(r.x,r.y,4))up.push({x:r.x,y:r.y,naked:r});
    }
    this.crabRun=this.crabRun.filter(r=>!r.done);
    for(const r of this.reclaims){
      r.t+=dt;
      const p=island.players.get(r.id);
      if(r.t<.32){
        if(p&&p.sx!==undefined){r.x=p.sx;r.y=p.sy;}
        const u=r.t/.32;
        r.cx=r.sx+(r.x-r.sx)*u;r.cy=r.sy+(r.y-r.sy)*u;
      }else{
        const u=Math.min(1,(r.t-.32)/1.05);
        r.cx=r.x+(r.ex-r.x)*u;r.cy=r.y+(r.ey-r.y)*u;
      }
      if(r.t<1.37&&seen(r.cx,r.cy,5))up.push({x:r.cx,y:r.cy,reclaim:r});
    }
    this.reclaims=this.reclaims.filter(r=>r.t<1.37);
    for(const g of island.ghosts.values())if(seen(g.x,g.y,3))up.push({x:g.x,y:g.y,ghost:g});
    for(const h of island.haunts.values())if(h.shown&&seen(h.sx,h.sy-h.z,3))up.push({x:h.sx,y:h.sy,haunt:h});
    if(mp){
      const m=island.mum;
      if(!mp.rider&&mp.duckX!==undefined&&seen(mp.duckX,mp.duckY,6))up.push({x:mp.duckX,y:mp.duckY,chick:mp});
      if(seen(mp.x,mp.y,12))up.push({x:mp.x,y:mp.y,mum:mp});
      if(mp.sub==='wink'&&!m.winked){
        m.winked=true;
        if(ui.mode==='play'||ui.mode==='over'){
          const far=Math.max(0,1-Math.hypot(mp.x-X,mp.y-Y)/42);
          if(far>.05)play.wink(far);
        }
      }
      if(mp.sub==='plunge'&&mp.plunge>=.72&&!m.splashed){
        m.splashed=true;
        this.splashes.push({x:mp.x,y:mp.y,t:0});
        this.splash(mp.x,mp.y,PAPER,34,2.0);
        this.splash(mp.x,mp.y,'#8ee6ea',26,1.7);
        const far=Math.max(0,1-Math.hypot(mp.x-X,mp.y-Y)/48);
        if(far>.05&&(ui.mode==='play'||ui.mode==='over')){
          this.shake=Math.max(this.shake,.55*far);
          play.bigSplash(far);
        }
      }
    }
    for(const o of this.craters){o.t+=dt*1.4;if(o.t<1&&seen(o.x,o.y,5))up.push({x:o.x,y:o.y,crater:o});}
    this.craters=this.craters.filter(o=>o.t<1);
    const lead=ui.table[0],refX=me?me.sx:X,refY=me?me.sy:Y;
    for(const p of island.players.values()){
      if(p.aloft?.phase==='in'||p.aloft?.phase==='air')continue;
      // Boing! In a bow from under the splash to where the server has put them.
      const b=p.boing;
      let x=p.sx,y=p.sy,z=0,spin=0;
      if(b){
        b.t+=dt*2;
        if(b.t>=1||this.calm)p.boing=null;
        else{x=b.x+(p.sx-b.x)*b.t;y=b.y+(p.sy-b.y)*b.t;z=4*b.t*(1-b.t)*4.5;spin=Math.sin(b.t*Math.PI)*.9*(p.sx<b.x?-1:1);}
      }else if(p.aloft){z=4*p.aloft.u*(1-p.aloft.u)*2.5+p.aloft.u*3;}
      if(seen(x,y,2)){
        const hidden=dark>.65&&p.id!==island.you&&island.crown!==p.id&&!nearLand(island.owner,x,y)&&Math.hypot(x-refX,y-refY)>10.5;
        up.push({x,y,p,z,spin,hidden});
      }
    }
    up.sort((a,b)=>a.y-b.y);
    // The shadows of all the little things at once.
    ground();c.globalAlpha=.2;c.fillStyle=INK;c.beginPath();
    for(const o of up)if(o.i){const s=sizeOf(o.i);c.moveTo(o.x+s*.95,o.y+.12);c.ellipse(o.x,o.y+.12,s*.95,s*.75,0,0,2*Math.PI);}
    c.fill();c.globalAlpha=1;
    for(const o of up){
      if(o.i){
        const s=sizeOf(o.i),born=o.i.kind===0||o.i.kind===2?Math.min(1,.2+o.u*1.1):1;
        stand(o.x,o.y,s*born,o.z+(o.i.kind===0?Math.sin(t*3+o.i.id)*.08+.1:.1));
        thing(c,o.i.kind,t+o.i.id,fine*s,nightCaps);
      }else if(o.bow){
        const {bow:k}=o;
        k.born??=t-(k.at<0?9:0);
        ground();c.globalAlpha=.24;disc(c,o.x,o.y+.15,1.2,.6,INK);c.globalAlpha=1;
        stand(o.x,o.y,1,.75);
        knotted(c,k,t,t-k.born,fine,this.calm);
      }else if(o.hill){
        // First only smoke and a trembling heap, then all of it.
        const wait=hill.up-now,out=Math.min(1,Math.max(0,-wait/12)),late=Math.max(0,1-(hill.until-now)/240);
        const high=Math.max(0,1-wait/150),rise=wait>0?.15+.26*high:.22+.78*(out+Math.sin(out*Math.PI)*.35),tremble=this.calm||wait<=0?0:Math.sin(t*47)*.09;
        ground();
        ring(c,o.x,o.y,4.1,-t*.5);
        c.globalAlpha=.24;disc(c,o.x,o.y+.35,3.2,2.3,INK);c.globalAlpha=1;
        if(dark>.2){stand(o.x,o.y,1,1.6);c.globalAlpha=dark;glow(c,'volc','#ff6e26',YELLOW,4.6,fine);c.globalAlpha=1;}
        stand(o.x+tremble,o.y,2);
        if(wait>0)heap(c,high);else volcano(c,{t:this.calm?0:t,rise,rage:this.calm?0:late,scale:2*fine});
        stand(o.x,o.y,2,1.5*2*rise);
        smoke(c,this.calm?t*.4:t,wait>0?9:5,wait>0?5:2.2);
      }else if(o.crater){
        const {t:u,color}=o.crater,left=(1-u)*(1-u);
        stand(o.x,o.y,2);
        volcano(c,{t:this.calm?0:t,rise:color?left*(1+(this.calm?0:Math.sin(u*30)*.25)):left,rage:color?1:0,sad:!color,color});
        if(!color){stand(o.x,o.y,2,3*left+u*2);c.globalAlpha=1-u;disc(c,0,0,.3+u*.5,.26+u*.42,'#6f6385');c.globalAlpha=1;}
      }else if(o.lost){
        ground();
        ring(c,o.x,o.y,2.8,-t*.7);
        c.globalAlpha=.22;disc(c,o.x,o.y+.25,.9,.65,INK);c.globalAlpha=1;
        const peep=(t*1.2)%1<.26,face=Math.sin(t*1.5)>=0?1:-1,hop=this.calm?0:peep?Math.abs(Math.sin(t*16))*.35:0;
        stand(o.x,o.y,1,hop+.45);
        waddle(c,{size:1.35,face,step:0,open:peep},fine*1.35);
      }else if(o.gun){
        const S=1.75,age=(now-gun.at)/14,since=shot?.landAt?now-shot.fireAt:-1;
        let rise=clamp01(age);
        rise+=Math.sin(rise*Math.PI)*.25;
        ground();
        if(!shot)ring(c,o.x,o.y,3.5,-t*.55);
        const out=since<0?1:1-clamp01((since-66)/22);
        c.globalAlpha=.24*out;disc(c,o.x,o.y+.3,2.2,1.6,INK);c.globalAlpha=1;
        const dir=shot?Math.atan2(shot.ay-gun.y,shot.ax-gun.x):0;
        let pose={rise};
        if(shot&&since<0){
          const u=clamp01((now-shot.from)/(shot.aimAt-shot.from)),left=clamp01((shot.fireAt-now)/45);
          const full=pilot&&flying?.phase==='in';
          pose={mood:'wide',dir:now<shot.aimAt?null:dir,cap:Math.max(0,1-u*3),who:full?{color:COLORS[pilot.id],hat:pilot.hat}:null,
            kick:this.calm?0:full?.5*Math.exp(-(now-shot.aimAt+4)*.25)*Math.cos((now-shot.aimAt)*.8)+(1-left)*.3:0,shake:full?.05*(1-left):0};
        }else if(shot){
          const calmly=since<48;
          pose={mood:since<20?'wide':since<48?'burp':'sleep',dir:calmly?dir:null,cap:clamp01((since-50)/8),kick:this.calm?0:Math.exp(-since*.16)*Math.cos(since*.5),rise:out};
          if(since>=22&&!shot.burped){shot.burped=true;this.puffs.push({x:o.x+Math.cos(dir)*2.6,y:o.y,t:0});if(ui.mode==='play')play.burp(.7*Math.max(0,1-Math.hypot(o.x-X,o.y-Y)/40));}
        }
        stand(o.x,o.y,S);
        cannon(c,{t,scale:fine*S,calm:this.calm,...pose});
      }else if(o.nap){
        stand(o.x,o.y,1.75);
        cannon(c,{t,scale:fine*1.75,calm:this.calm,rise:(1-o.nap.t)**2});
      }else if(o.crab){
        const cr=o.crab;
        ground();
        ring(c,o.x,o.y,2.85,-t*.65);
        c.globalAlpha=.24;disc(c,o.x,o.y+.28,1.35,1.05,INK);c.globalAlpha=1;
        stand(o.x,o.y,1.25,.08);
        hermitCrab(c,{kind:cr.kind,dir:cr.sd,t,peek:cr.peek,scale:fine*1.25,calm:this.calm});
      }else if(o.artist||o.easel){
        ground();
        if(o.easel?!art.thief:!art.by)ring(c,o.x,o.y,o.easel?2.5:3.3,this.calm?0:-t*.65);
        c.globalAlpha=.22;disc(c,o.x,o.y+.18,o.easel?1.8:2.55,1,INK);c.globalAlpha=1;
        if(o.easel){
          stand(o.x,o.y,.062,.1);
          easel(c,fine*.062,art.line,art.thief||art.by);
        }else{
          stand(o.x-.65,o.y,.04,.12);
          artist(c,fine*.04,this.calm?0:t,art.by,this.calm?1:Math.max(0,(ARTIST.paint-art.until+now)/HZ));
        }
      }else if(o.ball){
        const {z,fade=1}=o.ball,by=fade<1||o.ball!==pose?0:ball.by,low=1/(1+z*.16);
        ground();
        if(o.ball===pose&&!ball.to)ring(c,ball.x,ball.y,3.7,this.calm?0:-t*.6);
        c.globalAlpha=(ball?.to?.36:.24)*fade;disc(c,o.x,o.y+.3,BALL.r*low,BALL.r*.8*low,INK);c.globalAlpha=fade;
        if(dark>.2){
          stand(o.x,o.y+.6,1,z+BALL.r*.85);
          c.globalAlpha=dark*fade;glow(c,'ball'+by,COLORS[by]?.main||YELLOW,COLORS[by]?.light||PAPER,BALL.r*2.15,fine);c.globalAlpha=fade;
        }
        stand(o.x,o.y+.6,BALL.r,z);
        beachBall(c,{by,roll:o.ball.roll,squash:o.ball.squash},fine*BALL.r);
        c.globalAlpha=1;
      }else if(o.bottle){
        const {z,turn,u}=o.bottle;
        ground();c.globalAlpha=.2;disc(c,o.x,o.y+.2,1.05,.6,INK);c.globalAlpha=1;
        stand(o.x,o.y,1,z+.35);c.rotate(turn);
        bottle(c,true,fine);
        // A glint, now and then.
        const shine=(t*.55+o.x)%1;
        if(u>=1&&shine<.3){const s=(this.calm?.6:Math.sin(shine/.3*Math.PI));stand(o.x,o.y,1,.95);disc(c,.35,-.3,.09,.5*s+.05,'#ffffff');disc(c,.35,-.3,.5*s+.05,.09,'#ffffff');}
      }else if(o.duckling!==undefined){
        ground();c.globalAlpha=.2*o.pop;disc(c,o.x,o.y+.3,.6,.4,INK);c.globalAlpha=1;
        stand(o.x,o.y,1,(me&&me.flags&1?0:THICK)+.45);
        listener(c,o,ui.letter,t,fine,this.calm);
      }else if(o.raccoon){
        const r=o.raccoon,face=Math.cos(r.sd)<0?-1:1;
        const pose=r.state===0?(r.glance?'glance':'sneak'):r.state===1?(r.bandit?'shrug':'salute'):r.state===2?'sprint':'bolt';
        ground();
        if(r.state===0)ring(c,o.x,o.y,2.7,-t*.7);
        else if(r.state===3){
          // Highlight that rivals can chase and touch the bolting raccoon!
          const col=COLORS[r.by]?.light||YELLOW;
          c.strokeStyle=col;c.lineWidth=.26;c.globalAlpha=.85;c.beginPath();
          for(let i=0;i<6;i++){const a=t*2.4+i*Math.PI/3;c.moveTo(o.x+2.1*Math.cos(a),o.y+2.1*Math.sin(a));c.ellipse(o.x,o.y,2.1,2.1,0,a,a+.55);}
          c.stroke();c.globalAlpha=1;
        }
        c.globalAlpha=.24;disc(c,o.x,o.y+.25,1.25,.95,INK);c.globalAlpha=1;
        stand(o.x,o.y,1.22,.12);
        raccoon(c,{pose,face,by:r.by,t,scale:fine*1.22,calm:this.calm});
      }else if(o.rflee){
        const r=o.rflee;
        ground();c.globalAlpha=.2;disc(c,o.x,o.y+.22,1.0,.75,INK);c.globalAlpha=1;
        stand(o.x,o.y,1.15,.14);
        raccoon(c,{pose:'flee',face:r.ex>=r.x0?1:-1,t,scale:fine*1.15,calm:this.calm});
      }else if(o.rjoy){
        const r=o.rjoy,fade=r.t>.75?Math.max(0,(1.1-r.t)/.35):1;
        ground();c.globalAlpha=.2*fade;disc(c,o.x,o.y+.22,1.0,.75,INK);c.globalAlpha=fade;
        stand(o.x,o.y,1.2,.12);
        raccoon(c,{pose:'cheer',face:r.face,t,scale:fine*1.2,calm:this.calm});
        c.globalAlpha=1;
      }else if(o.naked){
        const r=o.naked;
        ground();c.globalAlpha=.2;disc(c,o.x,o.y+.22,.9,.7,INK);c.globalAlpha=1;
        stand(o.x,o.y,1.05,.1);
        nakedCrab(c,{face:r.ex>=r.x0?1:-1,t,scale:fine*1.05,calm:this.calm});
      }else if(o.reclaim){
        const r=o.reclaim,fade=r.t>1.05?Math.max(0,(1.37-r.t)/.32):1;
        ground();c.globalAlpha=.2*fade;disc(c,o.x,o.y+.25,1.2,.9,INK);c.globalAlpha=fade;
        stand(o.x,o.y,1.18,.08+(r.t>=.32&&r.t<.55?Math.sin((r.t-.32)/.23*Math.PI)*.9:0));
        if(r.t<.32)nakedCrab(c,{face:r.x>=r.sx?1:-1,t,scale:fine*1.18,calm:this.calm});
        else hermitCrab(c,{kind:r.kind,dir:Math.atan2(r.ey-r.y,r.ex-r.x),t,peek:false,scale:fine*1.18,calm:this.calm});
        c.globalAlpha=1;
      }else if(o.ghost){
        const g=o.ghost,own=g.id===island.mine,age=Math.min(1,(now-g.at)/12),fade=Math.min(1,Math.max(0,(g.until-now)/20));
        ground();
        // Loop here. My own one asks a bit louder.
        ring(c,o.x,o.y,own?2.5+(this.calm?0:Math.sin(t*5)*.2):2.1,t*.6);
        c.globalAlpha=.2*fade;disc(c,o.x,o.y+.25,.95,.75,INK);
        stand(o.x,o.y,1.15*Math.max(.2,age),.75+(this.calm?0:Math.sin(t*2.6+g.id)*.18+(1-age)*1.5));
        c.globalAlpha=.3+.62*fade;
        ghost(c,{color:g.seat,hat:g.hat,t:this.calm?0:t},fine*1.15);
        c.globalAlpha=1;
      }else if(o.haunt){
        const h=o.haunt,jab=this.calm||!h.there?0:Math.max(0,Math.sin(t*5.7+h.id))*.3;
        ground();c.globalAlpha=.18;disc(c,o.x,o.y+.25,.95,.75,INK);
        stand(o.x,o.y,1.15+jab*.4,.9+h.z+(this.calm?0:Math.sin(t*4+h.id)*.2)+jab);
        c.globalAlpha=.9;
        ghost(c,{color:h.by,hat:h.hat,boo:true,t:this.calm?0:t},fine*1.15);
        c.globalAlpha=1;
      }else if(o.chick){
        ground();
        c.globalAlpha=.2;disc(c,o.x,o.y+.2,.75,.55,INK);c.globalAlpha=1;
        stand(o.x,o.y,1,o.chick.duckZ+.45);
        waddle(c,{size:1.25,face:o.chick.face,step:this.calm?0:Math.sin(t*22),cheer:true},fine*1.25);
      }else if(o.mum){
        const mp=o.mum,diving=mp.sub==='plunge';
        const fade=diving?Math.max(0,1-Math.max(0,mp.plunge-.68)/.32):1;
        if(fade>0){
          ground();
          c.globalAlpha=.24*fade;disc(c,o.x,o.y+.5,3.7,2.7,INK);c.globalAlpha=fade;
          stand(o.x,o.y,1,3.2+(this.calm?0:mp.hop));
          giantMum(c,{size:8.2,face:mp.face,pose:mp.pose,step:this.calm?0:mp.step,tilt:this.calm?0:mp.tilt,rider:mp.rider},fine);
          if(mp.sub==='wink'){
            const s=this.calm?.6:.5+.3*Math.sin(t*14);
            star(c,mp.face*2.4,-2.2,s);
          }
          c.globalAlpha=1;
        }
      }else if(o.king){
        const dizzy=king.dizzy>now;
        ground();
        // Loop here.
        ring(c,o.x,o.y,KING.r*1.75,t*(dizzy?1.4:.5));
        c.globalAlpha=.22;disc(c,o.x,o.y+.3,KING.r*(dizzy?1.25:1.1),KING.r*.95,INK);c.globalAlpha=1;
        if(dark>.2){stand(o.x,o.y,1,KING.r*.9);c.globalAlpha=dark;glow(c,'king',island.crown?KINGLY.main:YELLOW,PAPER,KING.r*2.2,fine);c.globalAlpha=1;}
        stand(o.x,o.y,KING.r*.92,dizzy?0:Math.abs(Math.sin(t*3.2))*.35);
        if(dizzy)c.scale(1.16,.84);
        blob(c,{color:KINGLY,dir:king.sd,t:t*.6,go:dizzy?0:1,king:true,royal:!this.flight,dizzy,scale:fine*KING.r*.92});
        if(dizzy){
          for(let i=0;i<3;i++){
            const a=(this.calm?0:t*5)+i*2.094;
            star(c,Math.cos(a)*1.2,-2.25+Math.sin(a)*.28,.32);
          }
        }
      }else{
        const {p,hidden}=o,color=COLORS[p.id],home=!(p.flags&1),flies=p.flags>>7&31;
        const grow=1.22*Math.min(1,.3+(island.n-p.born)/12);
        if(hidden){
          // Away from glowing land at night: just a pair of blinking eyes in the dark.
          stand(o.x,o.y,grow*(p.aloft?1-.45*p.aloft.u:1),.12+o.z);
          nightEyes(c,{dir:p.sd,t:t+p.id*.37,scale:fine*1.22});
        }else{
          ground();c.globalAlpha=.24;disc(c,o.x,o.y+.25,1.35,1.25,INK);c.globalAlpha=1;
          const royal=island.crown===p.id&&!this.flight;
          if(royal&&dark>.2){
            stand(o.x,o.y,1,1.1+o.z);
            c.globalAlpha=dark;glow(c,'crown',YELLOW,'#ffffff',3.3,fine);c.globalAlpha=1;
          }
          // Down the barrel head first.
          stand(o.x,o.y,grow*(p.aloft?1-.45*p.aloft.u:1),(home?THICK:.12)+o.z);
          if(o.spin)c.rotate(o.spin);
          // A mighty headbutt: back, and then all of it forward.
          const butt=(t-p.butt)/.42;
          if(butt<1&&!this.calm){
            const push=Math.sin(butt*Math.PI*1.5-.6)*(1-butt)*1.1;
            c.translate(Math.cos(p.sd)*push,Math.sin(p.sd)*push*TILT);c.rotate(Math.cos(p.sd)*push*.5);c.scale(1+push*.22,1-push*.22);
          }
          // Hot Sauce burns behind the back, not in the face.
          if(p.flags&2)for(let i=0;i<3;i++){const u=(t*2.4+i/3)%1;c.globalAlpha=1-u;poly(c,i%2?'#ff9626':'#ff4f29',-.85+i*.85-.16,.1-u*.2,-.85+i*.85,-1.3-u*1.1,-.85+i*.85+.16,.1-u*.2);c.globalAlpha=1;}
          const released=t-p.released,landed=t-p.landed;
          const press=royal?1:this.flight?.to===p.id?this.flight.press:0;
          let hatHeight=1-.8*press;
          if(!this.calm){
            if(!royal&&released<.65)hatHeight=1-.8*Math.exp(-released*7)*Math.cos(released*21);
            if(royal&&landed<.35){
              const squash=.2*Math.sin(Math.PI*landed/.35)**2;
              c.scale(1+squash,1-squash);
            }
          }
          const houseKind=(p.flags>>4)&3,wearing=houseKind&&this.houseFly?.to!==p.id;
          const hLand=t-p.houseLanded;
          if(!this.calm&&wearing&&hLand<.32){
            const squash=.22*Math.sin(Math.PI*hLand/.32)**2;
            c.scale(1+squash,1-squash);
          }
          if(wearing)houseWearer(c,{color,dir:p.sd,t:t+p.id*.37,hat:p.hat,lead:p===lead,royal,hatHeight,kind:houseKind,wobble:!!(p.flags&64),scale:fine*1.22,calm:this.calm});
          else blob(c,{color,dir:p.sd,t:t+p.id*.37,hat:p.hat,lead:p===lead,royal,hatHeight,mood:home?'':'brave',scale:fine*1.22});
          if(royal){
            if(!this.calm&&landed<.54){
              const u=landed/.54;
              for(let i=0;i<7;i++){
                const a=i*Math.PI/6,d=2.2+u*1.6;
                star(c,Math.cos(a)*d,-2-Math.sin(a)*d,.31*(1-u*u));
              }
            }
            for(const side of [-1,1]){
              const r=this.calm?.13:.12+.09*Math.sin(t*7+side*2);
              disc(c,side*1.72,-2.36,r,r*.27,PAPER);disc(c,side*1.72,-2.36,r*.27,r*1.25,PAPER);
            }
            if(dark>.2){
              // Extra bright crown sparkles in the dark: no hiding for the crown wearer!
              for(let i=0;i<4;i++){
                const a=(this.calm?0:t*3.2)+i*Math.PI/2,sr=(this.calm?.28:.24+.14*Math.sin(t*9+i*1.7))*dark;
                c.save();c.translate(Math.cos(a)*1.9,-1.8+Math.sin(a)*.85);c.scale(sr,sr);
                sparkle(c,fine*.38);
                c.restore();
              }
            }
          }
          if(p.flags&12){
            c.globalAlpha=.2;disc(c,0,-.66,1.62,1.62,'#ffffff');c.globalAlpha=.9;
            c.strokeStyle='#ffffff';c.lineWidth=.11;c.beginPath();c.ellipse(0,-.66,1.62,1.62,0,royal?5.7:0,royal?10:2*Math.PI);c.stroke();
            c.lineWidth=.16;c.beginPath();c.ellipse(0,-.66,1.3,1.3,0,3.5,royal?3.85:4.4);c.stroke();c.globalAlpha=1;
          }
        }
        // A message in a bottle, balanced on the hat until they are home.
        if(p.flags&4096&&!hidden){
          stand(o.x+Math.cos(p.sd)*.2,o.y,.8,(home?THICK:.12)+o.z+2.65+(p.hat||(p.flags>>4)&3?1.35:0)+(island.crown===p.id?1.3:0));
          c.rotate(this.calm?.2:Math.sin(t*6.5+p.id)*.2);
          bottle(c,true,fine*.8);
        }
        // Carried fireflies circle the blob's hat, glowing brightly even in the dark!
        if(flies>0){
          const rad=1.25+Math.min(6,flies)*.08;
          for(let fi=0;fi<flies;fi++){
            const a=(this.calm?0:t*3.4)+fi*2*Math.PI/flies;
            const z=2.25+o.z+(this.calm?0:Math.sin(t*4.5+fi*1.7)*.25);
            stand(o.x+Math.cos(a)*rad,o.y+Math.sin(a)*rad*.55,.58,z);
            c.globalAlpha=this.calm?.9:.72+.28*Math.sin(t*7+fi*2.1);
            firefly(c,fine*.58);
          }
          c.globalAlpha=1;
        }
      }
    }
    for(const o of this.puffs){
      // A smoke ring, well done.
      o.t+=dt*.7;
      if(o.t>=1||!seen(o.x,o.y,6))continue;
      stand(o.x,o.y,1,4.6+o.t*4);
      const r=.5+o.t*1.7;
      c.globalAlpha=(1-o.t)*.9;
      for(const [ink,thick] of [[INK,.75],[PAPER,.48]]){c.strokeStyle=ink;c.lineWidth=thick*(1-o.t*.4);c.beginPath();c.ellipse(0,0,r,r*.45,0,0,2*Math.PI);c.stroke();}
      c.globalAlpha=1;
    }
    this.puffs=this.puffs.filter(o=>o.t<1);
    // High over everybody, and a bit closer to us.
    if(flying?.phase==='air'){
      const {u}=flying,z=loft(u,Math.hypot(shot.tx-gun.x,shot.ty-gun.y)),s=1.22*(1+.55*4*u*(1-u));
      if(seen(pilot.sx,pilot.sy-z/TILT,4)){
        stand(pilot.sx,pilot.sy,s,z);
        flyer(c,{color:COLORS[pilot.id],hat:pilot.hat,dir:pilot.sd,t,royal:island.crown===pilot.id&&!this.flight,scale:fine*1.22,calm:this.calm});
      }
    }
    this.volley.draw(c,stand,me,gun,now,t,dt,fine,this.calm,birds=>this.parade.dive(birds,t,me));
    // Slop from the volcano, and where it comes down.
    for(const b of this.lava){
      const u=(now-b.from)/(b.to-b.from);
      if(u<0)continue;
      if(u>=1){b.done=true;if(seen(b.x,b.y,3))this.splash(b.x,b.y,b.color.main,8,.8);continue;}
      const x=b.x0+(b.x-b.x0)*u,y=b.y0+(b.y-b.y0)*u,z=3+(.5-3)*u+4*u*(1-u)*b.high,s=b.r*.42;
      if(seen(b.x,b.y,b.r)){
        ground();c.globalAlpha=.12+.2*u;disc(c,b.x,b.y,b.r*(.3+.6*u),b.r*(.3+.6*u),b.color.deep);c.globalAlpha=1;
      }
      // A short tail of drops behind it.
      for(let i=3;i>0;i--){
        const v=Math.max(0,u-i*.045);
        const tx=b.x0+(b.x-b.x0)*v,ty=b.y0+(b.y-b.y0)*v,tz=3-2.5*v+4*v*(1-v)*b.high;
        if(!seen(tx,ty-tz/TILT))continue;
        stand(tx,ty,s,tz);
        disc(c,0,0,.75-i*.16,.75-i*.16,b.color.dark);
      }
      if(!seen(x,y-z/TILT))continue;
      stand(x,y,s,z);
      disc(c,0,0,1.16,1.16,INK);disc(c,0,0,1,1,b.color.main);disc(c,-.3,-.34,.32,.26,b.color.light);
    }
    this.lava=this.lava.filter(b=>!b.done);
    // Wild fireflies drifting over the free sand.
    if(island.flies.size){
      for(const f of island.flies.values()){
        const [fx,fy]=fireflyAt(f,now);
        if(!seen(fx,fy,3))continue;
        const bob=this.calm?.85:.85+Math.sin(t*2.6+f.a)*.35;
        stand(fx,fy,.74,bob);
        c.globalAlpha=this.calm?.88:.65+.35*Math.sin(t*5.2+f.id*1.9);
        firefly(c,fine*.74);
      }
      c.globalAlpha=1;
    }
    // Fireworks: climbing rockets and bright colorful bursts visible high in the sky!
    for(const fw of this.fireworks){
      if(now<fw.from)continue;
      if(!fw.launched){
        fw.launched=true;
        if(ui.mode==='play'||ui.mode==='over')play.rocket(Math.max(.22,1-Math.hypot(fw.x0-X,fw.y0-Y)/62));
      }
      if(now<fw.to){
        const u=(now-fw.from)/Math.max(1,fw.to-fw.from);
        const rx=fw.x0+(fw.tx-fw.x0)*u,ry=fw.y0+(fw.ty-fw.y0)*u,rz=1.2+Math.sin(u*Math.PI*.62)*fw.high;
        if(seen(fw.tx,fw.ty,3)){
          ground();c.globalAlpha=.18+.22*u;
          c.strokeStyle=fw.color.light;c.lineWidth=.22;c.beginPath();c.ellipse(fw.tx,fw.ty,2.2*(1-u*.3),2.2*(1-u*.3),0,0,2*Math.PI);c.stroke();
          c.globalAlpha=1;
        }
        if(seen(rx,ry-rz/TILT,6)){
          for(let i=3;i>0;i--){
            const v=Math.max(0,u-i*.04);
            const tx=fw.x0+(fw.tx-fw.x0)*v,ty=fw.y0+(fw.ty-fw.y0)*v,tz=1.2+Math.sin(v*Math.PI*.62)*fw.high;
            stand(tx,ty,1,tz);
            c.globalAlpha=.75-i*.18;disc(c,0,0,.38-i*.07,.38-i*.07,i===1?YELLOW:fw.color.light);
          }
          c.globalAlpha=1;
          stand(rx,ry,1,rz);
          disc(c,0,0,.5,.5,fw.color.main);disc(c,0,0,.28,.28,'#ffffff');
        }
      }else{
        if(!fw.burst){
          fw.burst=true;fw.age=0;
          if(ui.mode==='play'||ui.mode==='over')play.firework(Math.max(.25,1-Math.hypot(fw.tx-X,fw.ty-Y)/68));
        }
        fw.age+=dt;
        const b=fw.age/.95;
        if(b<1&&seen(fw.tx,fw.ty-fw.high/TILT,14)){
          const rad=(1-(1-b)*(1-b))*5.2,drop=b*b*2.6,fade=Math.max(0,1-b*b);
          if(b<.45){
            stand(fw.tx,fw.ty,1,fw.high-drop*.3);
            c.globalAlpha=(1-b/.45)*.85;glow(c,'fw'+fw.id,fw.color.main,fw.color.light,3.4+b*4.5,fine);c.globalAlpha=1;
          }
          stand(fw.tx,fw.ty,1,fw.high-drop);
          const cols=[fw.color.light,fw.color.main,YELLOW];
          for(let ci=0;ci<3;ci++){
            c.fillStyle=cols[ci];c.globalAlpha=fade;c.beginPath();
            for(let s=ci;s<12;s+=3){
              const a=s*Math.PI/6+fw.id*.3,r2=rad*(ci===2?.65:1),sx=Math.cos(a)*r2,sy=Math.sin(a)*r2*.82;
              const sr=(.34-b*.18)*(ci===0?1.15:1);
              if(sr>.02){c.moveTo(sx+sr,sy);c.ellipse(sx,sy,sr,sr,0,0,2*Math.PI);}
            }
            c.fill();
          }
          c.globalAlpha=1;
        }
      }
    }
    this.fireworks=this.fireworks.filter(fw=>!fw.burst||fw.age<.95);
    // Draw adjacent drops of the same colour in a single path, in screen order.
    let ink=null;
    for(const b of this.bits){
      if(b.slip!==undefined&&b.vz<0){const slow=Math.exp(-dt*3);b.vx*=slow;b.vy*=slow;b.vz=Math.max(b.vz,-3.4);b.vz+=17*dt;}
      b.vz-=24*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(b.z<0){b.z=0;b.vx=b.vy=0;b.life-=dt*2.2;}
      const y=b.y*TILT-b.z;
      if(b.life<=0||!seen(b.x,y/TILT))continue;
      if(ink!==b.color){
        if(ink)c.fill();else stand(X,Y);
        c.fillStyle=ink=b.color;c.beginPath();
      }
      const r=b.r*b.life*1.25,x=b.x-X,dy=y-Y*TILT;
      c.moveTo(x+r,dy);c.ellipse(x,dy,r,b.z?b.slip===undefined?r:r*(.2+.8*Math.abs(Math.sin(t*9+b.slip))):r*.5,0,0,2*Math.PI);
    }
    if(ink)c.fill();
    this.bits=this.bits.filter(b=>b.life>0);
    if(this.houseFly){
      const {pos,kind,spin=0}=this.houseFly;
      stand(pos.x,pos.y,1.22,pos.z);
      if(!this.calm)c.rotate(spin);
      house(c,kind,fine*1.22);
    }
    if(this.flight&&!this.calm){
      const {start,pos,spin}=this.flight;
      for(let i=1;i<=5;i++){
        const u=.022*i;
        stand(pos.x+(start.x-pos.x)*u,pos.y+(start.y-pos.y)*u,1,pos.z+Math.sin(i*3+t*18)*.4);
        star(c,0,0,.4-i*.05);
      }
      stand(pos.x,pos.y,1.22,pos.z);
      c.rotate(spin);coronet(c,0,ROYAL_SCALE,fine*1.22);
    }
    // Names, "peep!" bubble, and words that float up.
    c.setTransform(ratio,0,0,ratio,ox*ratio,oy*ratio);
    if(art&&!art.by&&seen(art.x,art.y,5))this.bubble('Loop me!',art.x,art.y,3.8+20/k,80);
    if(canvasSpot&&seen(canvasSpot.x,canvasSpot.y,5)){
      const label=art.thief?'Stolen!':art.by===island.you?'Your canvas':'Loop to steal!';
      this.bubble(label,canvasSpot.x,canvasSpot.y,3.7+20/k,art.thief?68:112);
    }
    if(lost&&seen(lost.x,lost.y,4)){
      const bob=this.calm?0:Math.sin(t*4)*.2;
      this.bubble('peep!',lost.x,lost.y,2.45+bob,52);
    }
    if(gun&&!shot&&seen(gun.x,gun.y,4))this.bubble('zzz',gun.x+1.4,gun.y,6.4+(this.calm?0:Math.sin(t*2.1)*.25),44);
    if(cr&&seen(cr.sx,cr.sy,4)){
      const bob=this.calm?0:Math.sin(t*4.5)*.18;
      this.bubble('knock knock',cr.sx,cr.sy,3.2+bob,96);
    }
    if(rc&&seen(rc.sx,rc.sy,4)){
      const bob=this.calm?0:Math.sin(t*4.8)*.18;
      if(rc.state===0)this.bubble('psst!',rc.sx,rc.sy,2.6+bob,52);
      else if(rc.state===1)this.bubble(rc.bandit?'2nd place!':'aye aye!',rc.sx,rc.sy,2.8+bob,rc.bandit?84:70);
    }
    if(ball&&!ball.to&&seen(ball.x,ball.y,4))this.bubble('boing?',pose.x,pose.y,5.6+pose.z,62);
    for(const r of this.raccoonRun)if(r.caught&&seen(r.x,r.y,4)){
      const bob=this.calm?0:Math.sin(t*14)*.12;
      this.bubble('squeak!',r.x,r.y,2.3+bob,68);
    }
    for(const r of this.raccoonJoy)if(r.t<.85&&seen(r.x,r.y,4)){
      this.bubble('chitter!',r.x,r.y,2.6,72);
    }
    for(const r of this.crabRun)if(seen(r.x,r.y,4)){
      const bob=this.calm?0:Math.sin(t*14)*.12;
      this.bubble("don't look!",r.x,r.y,2.1+bob,86);
    }
    for(const r of this.reclaims)if(r.t>=.25&&r.t<=1&&seen(r.cx,r.cy,4))this.bubble('MINE!',r.cx,r.cy,3.1,56);
    // Now and then, each at its own moment.
    for(const o of up)if(o.ghost&&(t*.45+o.ghost.id*.37)%1<.6)this.bubble('hmpf',o.x,o.y,o.ghost.hat?4.8:3.6,50);
      else if(o.haunt?.there&&(t*.9+o.haunt.id*.37)%1<.6)this.bubble('boo!',o.x,o.y,o.haunt.hat?5.4:4.1,48);
    const size=Math.round(Math.max(10,Math.min(15,this.base*.62))*2)/2;
    const loose=ui.mode==='play'&&me&&trail&&trail.length>8&&!me.aloft&&!island.ties.has(me.id);
    for(const o of up)if(o.p&&o.p.id!==island.you&&!o.hidden){
      const [x,y]=this.put(o.x,o.y,-1.35);
      text(c,o.p.name,x,y,size,o.p.id===ui.nemesis?'#ff9db1':PAPER,'center',3.5,0,Math.max(.72,this.zoom));
      // Both of us are out and free: a bow over their head says that we could. They see one over mine.
      if(loose&&o.p.flags&1&&o.p.points.length>4&&!o.p.aloft&&!island.ties.has(o.p.id)&&Math.hypot(o.x-me.sx,o.y-me.sy)<22){
        const [bx,by]=this.put(o.x,o.y,(o.p.hat||(o.p.flags>>4)&3?4.4:3.3)+(this.calm?0:Math.sin(t*6)*.16)),s=Math.max(9,this.base*.55);
        c.save();c.translate(bx,by);c.scale(s,s);bow(c,0,0,s*ratio);c.restore();
      }
    }
    if(flying?.phase==='air'&&pilot.id!==island.you){
      const [x,y]=this.put(pilot.sx,pilot.sy,loft(flying.u,Math.hypot(shot.tx-gun.x,shot.ty-gun.y))-2);
      text(c,pilot.name,x,y,size,PAPER,'center',3.5,0,1);
    }
    for(const w of this.words){
      w.t+=dt*.8;
      if(w.t>=1)continue;
      const [x,y]=this.put(w.x,w.y,2.6+w.t*2.2),s=Math.min(1,w.t*9)*(1+.25*Math.max(0,1-w.t*7));
      c.globalAlpha=Math.min(1,(1-w.t)*3);
      text(c,w.text,x,y,22*w.big,w.color,'center',6,0,Math.max(8/22/w.big,s));
      c.globalAlpha=1;
    }
    this.words=this.words.filter(w=>w.t<1);
    // Tiny unobtrusive "First whale today: Pim" label on living shapes visible nearby.
    for(const s of island.shapes){
      if(!s.firstName||now<s.born||now>=s.until||!seen(s.cx,s.cy,s.r*2+4))continue;
      const shape=SHAPES[s.idx];
      if(!shape)continue;
      const left=(s.until-now)/HZ,age=(now-s.born)/HZ,fade=Math.min(1,age/.25,left/.45);
      if(fade<=.02)continue;
      const [sx,sy]=this.put(s.cx,s.cy+s.r*.95,.15);
      c.globalAlpha=fade*.92;
      text(c,'First '+shape.name+' today: '+s.firstName,sx,sy,ui.w<700?10.5:12,s.first?YELLOW:PAPER,'center',3,220,1);
      c.globalAlpha=1;
    }
    // Duckling guesses beside your blob in small letters — silent & fading quickly if a rival gets close.
    for(const q of this.quips){
      q.t+=dt*(ui.rivalClose?5:1);
      if(q.t>=q.dur)continue;
      if(me){q.x+=(me.sx-q.x)*Math.min(1,dt*10);q.y+=(me.sy-q.y)*Math.min(1,dt*10);}
      const fade=Math.min(1,q.t/.16,(q.dur-q.t)/.45);
      const small=ui.w<700,fs1=small?12:14,fs2=small?10:11.5;
      const [bx,by]=this.put(q.x+q.side*2.6,q.y,1.35);
      const align=q.side>0?'left':'right';
      const cx=Math.max(12,Math.min(ui.w-12,bx)),cy=Math.max(40,Math.min(ui.h-36,by));
      c.globalAlpha=Math.max(0,fade);
      text(c,q.yell,cx,cy,fs1,YELLOW,align,3.5,small?145:195,1);
      if(q.reply&&q.t>.32){
        const rFade=Math.min(1,(q.t-.32)/.22)*fade;
        c.globalAlpha=Math.max(0,rFade);
        text(c,q.reply,cx,cy+(small?14:16),fs2,PAPER,align,3,small?155:210,1);
      }
      if(q.tag&&q.t>.5){
        const tFade=Math.min(1,(q.t-.5)/.22)*fade;
        c.globalAlpha=Math.max(0,tFade);
        text(c,q.tag,cx,cy+(small?27:31),small?9.5:10.5,'#ffe89a',align,3,small?165:220,1);
      }
      c.globalAlpha=1;
    }
    this.quips=this.quips.filter(q=>q.t<q.dur);
  }
}
