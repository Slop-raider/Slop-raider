// The sleeping cannon, whoever flies out of it, and the ducklings that are fired after them.
import {CANNON} from './world.mjs';
import {HATS,INK,PAPER,YELLOW,disc,poly,slab,blob} from './look.mjs';
import {stamp} from './stamp.mjs';
import {waddle} from './ducks.mjs';
import {TILT,THICK} from './ground.mjs';
import {play} from './sound.mjs';

const IRON='#5c6a94',SHINE='#93a4d1',DARK='#3b4470',WOOD='#cf7a30';
const clamp=x=>Math.min(1,Math.max(0,x)),arc=x=>4*x*(1-x),TOP=3.4;
const TIP=1.72; // How far the muzzle is from the middle of the body.

// About 1 wide to each side, standing on 0,0. mood: sleep, wide (it has just swallowed somebody) or burp.
function bodyArt(c,mood){
  disc(c,0,-.82,1.13,1.02,INK);disc(c,0,-.82,1,.89,DARK);disc(c,-.05,-.9,.93,.79,IRON);
  c.save();c.translate(-.52,-1.3);c.rotate(-.7);disc(c,0,0,.15,.3,SHINE);c.restore();
  if(mood==='wide')for(const s of [-1,1])disc(c,s*.72,-.6,.26,.24,'#ff9db1');
  for(const s of [-1,1]){
    if(mood==='wide'){disc(c,s*.34,-1.02,.27,.31,INK);disc(c,s*.34,-1.02,.2,.24,'#ffffff');disc(c,s*.34,-1.1,.1,.12,INK);}
    else{
      // Fast asleep, or very content.
      const up=mood==='burp'?-1:1;
      c.strokeStyle=INK;c.lineWidth=.12;c.beginPath();c.ellipse(s*.34,-1-.06*up,.2,.13,0,up>0?.2:Math.PI+.2,up>0?Math.PI-.2:2*Math.PI-.2);c.stroke();
    }
  }
  if(mood==='burp'){disc(c,0,-.56,.2,.17,INK);disc(c,0,-.5,.12,.08,'#ff7d8c');}
  else if(mood==='wide'){c.strokeStyle=INK;c.lineWidth=.11;c.beginPath();c.moveTo(-.18,-.58);c.lineTo(.18,-.58);c.stroke();}
  else{disc(c,.05,-.6,.11,.09,INK);disc(c,.05,-.58,.05,.04,'#ff7d8c');}
  // Two little wheels.
  for(const s of [-1,1]){
    disc(c,s*.86,-.2,.46,.5,INK);disc(c,s*.86,-.2,.35,.39,WOOD);disc(c,s*.86,-.2,.22,.25,'#a3551f');
    slab(c,s*.86-.05,-.55,.1,.7,.04,WOOD);slab(c,s*.86-.33,-.25,.66,.1,.04,WOOD);
    disc(c,s*.86,-.2,.11,.12,INK);disc(c,s*.86,-.2,.06,.07,YELLOW);
  }
}
// Points along +x, from the middle of the body.
function barrelArt(c){
  poly(c,INK,-.2,-.72,1.5,-.62,1.5,.62,-.2,.72);
  poly(c,DARK,-.2,-.6,1.5,-.5,1.5,.5,-.2,.6);
  poly(c,IRON,-.2,-.6,1.5,-.5,1.5,.22,-.2,.26);
  poly(c,SHINE,.1,-.44,1.4,-.38,1.4,-.2,.1,-.24);
  slab(c,.62,-.74,.34,1.48,.12,INK);slab(c,.71,-.64,.16,1.28,.06,YELLOW);
  slab(c,1.34,-.82,.44,1.64,.2,INK);slab(c,1.43,-.72,.26,1.44,.12,YELLOW);
  slab(c,1.43,-.72,.12,1.44,.06,'#fff3b8');
}
// A nightcap over the muzzle. It droops to the right of where the barrel points.
function capArt(c){
  for(const [g,fill] of [[.12,INK],[0,'#a25bff']]){
    c.fillStyle=fill;c.beginPath();c.moveTo(-.02,-.8-g);
    c.quadraticCurveTo(1-g*.2,-.86-g,1.22+g,.28);c.quadraticCurveTo(1.34+g,.9,1.06+g,1.32+g);
    c.quadraticCurveTo(.74-g,1.05,.5,.62+g);c.quadraticCurveTo(.3,.76+g,-.02,.8+g);c.closePath();c.fill();
  }
  c.strokeStyle='#d9b8ff';c.lineWidth=.17;c.beginPath();c.moveTo(.46,-.66);c.quadraticCurveTo(.62,0,.42,.56);c.moveTo(.9,-.4);c.quadraticCurveTo(.86,.2,.76,.8);c.stroke();
  slab(c,-.3,-.94,.5,1.88,.24,INK);slab(c,-.21,-.84,.32,1.68,.16,PAPER);
  disc(c,1.12,1.46,.34,.34,INK);disc(c,1.12,1.46,.24,.24,PAPER);disc(c,1.05,1.4,.09,.09,'#ffffff');
}
// The way the barrel leans on the glass for a shot in this direction: always up a bit.
const lean=dir=>Math.atan2(Math.sin(dir)*.6-1.05,Math.cos(dir)*.95);
const DOZE=-1.05;

// scale: real pixels in one unit. who: {color,hat} of whoever is in there. rise: how far it is out of the sand.
export function cannon(c,{t=0,mood='sleep',dir=null,cap=1,who=null,rise=1,kick=0,shake=0,scale=20,calm=false}){
  const doze=mood==='sleep'&&!calm?Math.sin(t*2.1):0,aim=dir===null?DOZE+doze*.05:lean(dir);
  if(rise<=0)return;
  c.save();
  c.scale(1+doze*.035+kick*.2,rise*(1-doze*.035-kick*.22));
  if(shake&&!calm)c.translate(Math.sin(t*61)*shake,0);
  // The barrel sits behind its face, unless it points towards us.
  c.save();c.translate(0,-1.12);c.rotate(aim);c.translate(-kick*.4,0);
  if(who){
    c.save();c.translate(TIP+.02,0);c.rotate(Math.PI/2);
    const peek=calm?.1:.1+Math.max(0,Math.sin(t*7))*.09;
    disc(c,0,-peek,.6,.5,INK);disc(c,0,-peek,.49,.4,who.color.main);
    c.translate(0,-peek-.34);c.scale(.82,.82);
    const style=HATS[who.hat];
    if(who.hat&&style&&!style.animated)stamp(c,'hat'+who.hat,scale,-1.34,-1.66,2.68,2.5,g=>style.draw(g));
    else if(who.hat)style?.draw(c,t);
    c.restore();
  }
  stamp(c,'cannonbarrel',scale,-.4,-.95,2.3,1.9,barrelArt);
  if(cap>0){c.save();c.translate(TIP-.12,0);c.scale(cap,cap);stamp(c,'cannoncap',scale,-.4,-1.05,2.1,3,capArt);c.restore();}
  c.restore();
  stamp(c,'cannon'+mood,scale,-1.45,-2,2.9,2.4,g=>bodyArt(g,mood));
  c.restore();
}
// Off the map, on the map: a small one that stands for all of it.
export function cannonIcon(c,scale){stamp(c,'cannonicon',scale,-1.7,-3.3,4.1,3.7,g=>cannon(g,{calm:true,scale:40}));}

// Somebody in the air, with the wind in their cheeks.
export function flyer(c,{color,hat=0,dir=0,t=0,royal=false,scale=20,calm=false}){
  c.save();
  c.translate(0,-.7);c.rotate(Math.cos(dir)*.42+(calm?0:Math.sin(t*9)*.06));c.scale(.94,1.08);c.translate(0,.7);
  const flap=s=>calm?.3:.3+Math.sin(t*43+s)*.14;
  const cheeks=(g,fill)=>{for(const s of [-1,1])disc(c,s*(.92+flap(s)*.6),-.42-flap(s)*.25,.34+flap(s)+g,.36-flap(s)*.25+g,fill);};
  cheeks(.12,INK);
  blob(c,{color,dir,t,go:0,hat,royal,mood:'yum',scale});
  cheeks(0,color.main);
  for(const s of [-1,1])disc(c,s*(.86+flap(s)*.6),-.5,.17,.1,'#ff9db1');
  c.restore();
}

// Height of a shot at part u of its way, from the muzzle to the ground.
export const loft=(u,dist)=>TOP*(1-u)+THICK*u+arc(u)*(7+dist*.14);

// Dots through the air, and a ring where the puddle will be. Everybody sees it, so everybody can get away.
export function aimArc(c,{cannon:n,x,y,t,color,from=0,strong=true,calm=false},{ground,stand,X,Y,seen}){
  const {r}=CANNON,dist=Math.hypot(x-n.x,y-n.y);
  if(seen(x,y,r)){
    ground();
    c.globalAlpha=.24;disc(c,x,y,r,r,color.main);
    c.globalAlpha=.9;
    const turn=calm?0:t*.9;
    for(const [ink,wide] of [[INK,.62],[color.light,.34]]){
      c.strokeStyle=ink;c.lineWidth=wide;c.beginPath();
      for(let i=0;i<10;i++){const a=turn+i*Math.PI/5;c.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));c.ellipse(x,y,r,r,0,a,a+.36);}
      c.stroke();
    }
    c.globalAlpha=1;
  }
  stand(X,Y);
  const dots=17,shift=calm?0:t*1.8%1;
  for(const [grow,fill] of [[.17,INK],[0,strong?PAPER:color.light]]){
    c.fillStyle=fill;c.globalAlpha=strong?1:.7;c.beginPath();
    for(let i=0;i<dots;i++){
      const u=(i+shift)/dots;
      if(u<from)continue;
      const dx=n.x+(x-n.x)*u-X,dy=(n.y+(y-n.y)*u-Y)*TILT-loft(u,dist),s=.3+.22*u+grow;
      c.moveTo(dx+s,dy);c.ellipse(dx,dy,s,s,0,0,2*Math.PI);
    }
    c.fill();
  }
  c.globalAlpha=1;
}

// Everything about the ducklings of the player. It never leaves this browser, just like the parade.
// They hop into the barrel, come out pop pop pop, and pile up on their hero's head. The last one misses.
const HOP=.42,GAP=4,BOUNCE=26;
export class Volley{
  birds=[];
  // birds: the parade, just as the loop closed.
  load(birds,t){this.birds=birds.map((b,i)=>({x:b.x,y:b.y,face:b.face,bucket:i===birds.length-1,at:t+.12+i*.1}));this.pile=0;this.done=0;}
  get busy(){return this.birds.length>0;}
  // Where duckling i is at tick `now`: {x,y,z,...}, or null while it is out of sight.
  place(b,i,p,n,now,t,dt,calm){
    const s=n?.shot??this.shot;
    if(!s)return null;
    if(!s.landAt||now<s.fireAt){
      const u=clamp((t-b.at)/HOP);
      if(u>=1)return null;
      return {x:b.x+(this.x-b.x)*u,y:b.y+(this.y-b.y)*u,z:.5+TOP*1.1*u+arc(u)*2,cheer:u>0,step:calm?0:Math.sin(t*30+i),size:1.15*(1-u*.35)};
    }
    const out=s.fireAt+8+i*GAP,fly=s.landAt-s.fireAt,u=(now-out)/fly;
    if(u<0)return null;
    if(!b.out){b.out=true;play.popDuck(i);}
    const head=THICK+1.95+(p.hat?.9:0)+this.pile*.02,miss=b.bucket&&this.birds.length>1;
    // The last one comes down short, on its bucket.
    const back=Math.atan2(this.y-s.ty,this.x-s.tx),X=miss?s.tx+Math.cos(back)*6.5:p.sx,Y=miss?s.ty+Math.sin(back)*6.5:p.sy;
    const spot=i*.86;
    if(u<1){
      const x=this.x+(X-this.x)*u,y=this.y+(Y-this.y)*u,dist=Math.hypot(X-this.x,Y-this.y);
      return {x,y,z:loft(u,dist)+(miss?0:(head+spot-THICK)*u),cheer:true,step:calm?0:Math.sin(t*34+i),tilt:calm?0:u*(miss?Math.PI*3:Math.PI*2),size:1.15,air:true};
    }
    if(!miss){
      if(!b.home){b.home=true;b.since=t;play.plop();}
      const sway=calm?0:Math.sin(t*6-i*.7)*.07*(i+1),land=arc(clamp((t-b.since)/.25))*.3;
      return {x:p.sx+sway,y:p.sy+.02,z:head+spot-land,step:0,open:t-b.since<.3,size:1.1,pile:true};
    }
    const v=(now-out-fly)/BOUNCE;
    if(v<1){
      if(!b.bonked){b.bonked=true;play.bonk(.5);}
      const hop=v*3%1,high=[2.6,1.5,.7][Math.min(2,Math.floor(v*3))];
      b.x=X;b.y=Y;
      return {x:X,y:Y,z:.5+(calm?0:arc(hop)*high),tilt:v<.95&&!calm?Math.PI:0,step:calm?0:Math.sin(t*30),size:1.15,stars:true};
    }
    if(b.home)return {x:p.sx,y:p.sy+.02,z:head+spot-.86,step:0,size:1.1,pile:true};
    // Up, shake, and after them on foot. Faster and faster, or it would never catch up with somebody who walks on.
    b.ran=(b.ran||0)+dt;
    const dx=p.sx-b.x,dy=p.sy-b.y,d=Math.hypot(dx,dy),go=Math.min(d,dt*(8+b.ran*9));
    if(d<.8){b.home=true;b.since=t;play.quack();}
    else{b.x+=dx/d*go;b.y+=dy/d*go;}
    return {x:b.x,y:b.y,z:.55+(calm?0:Math.abs(Math.sin(t*17))*.12),face:dx<0?-1:1,step:calm?0:Math.sin(t*17),size:1.15,huff:true};
  }
  // Draws those on the ground or in the air. The pile goes along with its hero.
  draw(c,stand,p,n,now,t,dt,scale,calm,dive){
    if(!this.busy)return;
    if(!p){this.birds=[];return;}
    if(n?.shot?.id===p.id){this.x=n.x;this.y=n.y;this.shot=n.shot;}
    if(this.x===undefined)return;
    const spots=this.birds.map((b,i)=>this.place(b,i,p,n,now,t,dt,calm));
    spots.forEach((o,i)=>{
      if(!o)return;
      const b=this.birds[i];
      if(!o.pile){stand(o.x,o.y);c.globalAlpha=.2;disc(c,0,0,.5,.24,INK);c.globalAlpha=1;}
      stand(o.x,o.y,1,o.z);
      waddle(c,{face:b.face||1,...o,huff:false,bucket:b.bucket},scale*1.15);
      if(o.stars)for(const s of [-1,1])disc(c,s*.8,-.5+Math.sin(t*20+s)*.15,.11,.11,YELLOW);
    });
    // All there: a moment of glory, then everybody down. Out on a trip they line up behind their hero again.
    if(this.birds.every(b=>b.home))this.done+=dt;
    if(this.done>1.4){
      if(!(p.flags&1))dive(this.birds.map((b,i)=>({...b,...(spots[i]||{x:p.sx,y:p.sy}),step:0,born:t,bucket:b.bucket,face:b.face||1})));
      this.birds=[];
    }
  }
}
