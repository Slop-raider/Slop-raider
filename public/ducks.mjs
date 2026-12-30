// The parade is local to the player. Its only map is the polyline already drawn on screen.
// Also draws the lost duckling, giant mum, and her big webbed footprints as ready-made pictures.
import {N,DUCK} from './world.mjs';
import {COLORS,INK,PAPER,YELLOW,disc,poly,slab,star} from './look.mjs';
import {lantern} from './night.mjs';
import {stamp} from './stamp.mjs';
import {play} from './sound.mjs';

const clamp=x=>Math.min(1,Math.max(0,x)),arc=x=>4*x*(1-x);
const BILL='#ff8123',DOWN='#ffe44c';

// A 32-unit duck, centred on its tummy and facing right.
export function duck(c,{size,face=1,step=0,bucket=false,tilt=0,cheer=false,huff=false,open=false,bow=0,salute=false,sheet=false,bandit=false}){
  c.save();
  c.scale(size*face/32,size/32);
  c.rotate(salute?0:tilt+step*.1);
  c.lineCap=c.lineJoin='round';
  for(const s of [-1,1]){
    const st=salute?0:step;
    const x=-1+s*(4.5+st*2),y=14.5-Math.max(0,st*s)*3;
    disc(c,x,y,4.4,3.2,INK);disc(c,x,y,2.7,1.7,BILL);
  }
  if(bow){
    c.translate(0,10);c.rotate(bow*.93);c.translate(0,-10);
  }
  if(sheet)return shroud(c,{step,bucket,open:open||cheer,bandit});
  // One continuous outline from the upturned tail to the crown.
  c.beginPath();c.moveTo(-6,-2);
  c.bezierCurveTo(-9,-16,11,-18,11,-5);
  c.quadraticCurveTo(11,-1,8,1);
  c.bezierCurveTo(12,13,-8,17,-13,6);
  c.lineTo(-15,0);c.quadraticCurveTo(-11,2,-6,-2);
  c.closePath();c.lineWidth=4.4;c.strokeStyle=INK;c.stroke();
  c.fillStyle=DOWN;c.fill();
  c.beginPath();c.moveTo(-13,3);c.quadraticCurveTo(-3,12,8,3);
  c.bezierCurveTo(9,13,-10,16,-13,3);c.fillStyle='#ffb126';c.fill();
  if(salute){
    // Little wing raised crisply to the brow in a proud salute!
    c.save();c.translate(3,-5);c.rotate(-1.05);
    disc(c,1,0,6.2,3.4,INK);disc(c,1,0,4.8,2.3,YELLOW);
    disc(c,2,-.6,2,.8,'#fff6a4');c.restore();
  }else{
    c.save();c.translate(-4,4);c.rotate(cheer?1.1+step*.5:step*.26);
    disc(c,-2,0,6,3.8,'#df861d');disc(c,-2,-1,5.7,3.4,YELLOW);
    disc(c,-4,-2,2.4,.95,'#fff6a4');c.restore();
  }

  if(open||cheer){
    disc(c,11,-1,5.3,4,INK);disc(c,11,0,3.6,1.9,BILL);
  }
  const by=cheer||open?-4:-2.6;
  disc(c,12,by,5.6,3.4,INK);disc(c,12,by,4,1.8,BILL);
  disc(c,-1,-2,2.5,1.4,'#ff9870');
  if(bandit){
    // Tiny bandit domino mask across the eyes with little fluttering tie-tails behind the head!
    poly(c,INK,-7,-6,-14,-9,-12,-5,-7,-4);
    poly(c,INK,-7,-5,-13,-2,-11,-5,-7,-6);
    slab(c,-7.5,-9.5,18.2,6.2,3.1,INK);
    disc(c,3,-6.2,3.6,3.4,INK);
  }
  if(bow){
    c.lineWidth=2;c.strokeStyle=bandit?PAPER:INK;c.beginPath();c.moveTo(1,-6);c.quadraticCurveTo(3,-3,6,-6);c.stroke();c.strokeStyle=INK;
  }else if(cheer){
    c.lineWidth=2;c.strokeStyle=bandit?PAPER:INK;c.beginPath();c.moveTo(1,-5);c.quadraticCurveTo(3,-9,5,-5);c.stroke();c.strokeStyle=INK;
  }else if(bandit){
    disc(c,3,-6.2,2.4,2.6,PAPER);disc(c,3.6,-6.2,1.25,1.45,INK);disc(c,3.1,-6.8,.55,.55,PAPER);
  }else{
    disc(c,3,-6,2.4,2.85,INK);disc(c,3.7,-7,.85,.9,PAPER);
    if(huff){c.lineWidth=2;c.beginPath();c.moveTo(0,-10);c.lineTo(5,-7);c.stroke();}
  }
  if(bucket){
    c.save();c.translate(1,-11);c.rotate(.19+(salute?0:step*.09));
    poly(c,INK,-10,1,-7,-10,6,-10,9,1);
    poly(c,'#2699cb',-7,-1,-5.5,-8,4.5,-8,6.5,-1);
    slab(c,-4.5,-7,3,5,1,'#93f5f2');
    slab(c,-11,-3,21,5,2,INK);slab(c,-9.5,-1.5,18,2,1,'#60e3f2');
    c.lineWidth=1.6;c.beginPath();c.moveTo(-6,-1);c.quadraticCurveTo(-10,6,-14,3);c.quadraticCurveTo(-17,-2,-8,-6);c.stroke();
    disc(c,-6,-1,1.7,1.7,INK);disc(c,-6,-1,.85,.85,PAPER);c.restore();
  }else{
    c.save();c.translate(-2,-9.5);c.rotate(-.8);
    disc(c,0,0,2.5,1.25,'#fff9b8');c.restore();
  }
  c.restore();
}

// The rest of a duck with a tiny white sheet over it, two holes to look through and its bill sticking out.
function shroud(c,{step,bucket,open,bandit=false}){
  const sway=step*1.2;
  c.beginPath();c.moveTo(-14+sway,9);
  c.bezierCurveTo(-15,0,-8,-3,-7,-8);c.bezierCurveTo(-5,-18,11,-17,11,-6);c.quadraticCurveTo(10,3,12+sway,10);
  c.quadraticCurveTo(9+sway,14,6+sway,10);c.quadraticCurveTo(2+sway,15,-2+sway,10);c.quadraticCurveTo(-6+sway,15,-9+sway,10);c.quadraticCurveTo(-12+sway,13,-14+sway,9);
  c.closePath();c.lineWidth=4.4;c.strokeStyle=INK;c.stroke();c.fillStyle='#ffffff';c.fill();
  c.lineWidth=1.6;c.strokeStyle='#cfc6e6';c.beginPath();c.moveTo(-6,0);c.quadraticCurveTo(-8,4,-7+sway,8);c.moveTo(2,2);c.quadraticCurveTo(1,6,2+sway,9);c.stroke();
  if(open){disc(c,11,0,5,3.8,INK);disc(c,11,.8,3.4,1.8,BILL);}
  disc(c,12,-2.6,5.6,3.4,INK);disc(c,12,-2.6,4,1.8,BILL);
  if(bandit){
    poly(c,INK,-7,-7,-14,-10,-12,-6,-7,-5);
    slab(c,-7.5,-10.2,18.2,6.2,3.1,INK);
    for(const x of [-.5,5.5]){disc(c,x,-7,2.1,2.4,PAPER);disc(c,x+.5,-7,1.1,1.3,INK);}
  }else{
    for(const x of [-.5,5.5]){disc(c,x,-7,2.3,2.9,INK);disc(c,x+.7,-8,.8,.9,PAPER);}
  }
  if(bucket){
    c.save();c.translate(1,-12);c.rotate(.19+step*.09);
    poly(c,INK,-10,1,-7,-10,6,-10,9,1);poly(c,'#2699cb',-7,-1,-5.5,-8,4.5,-8,6.5,-1);
    slab(c,-11,-3,21,5,2,INK);slab(c,-9.5,-1.5,18,2,1,'#60e3f2');
    c.restore();
  }
  c.restore();
}

// A duck on its way, from a small set of pictures. scale: real pixels in one unit.
const STEPS=4;
export function waddle(c,o,scale){
  if(o.huff||o.bow)return duck(c,o);
  const {size,face=1,step=0,bucket=false,open=false,cheer=false,salute=false,tilt=0,sheet=false,bandit=false}=o,n=salute?0:Math.round(step*STEPS);
  c.save();c.scale(size*face,size);c.rotate(salute?0:tilt);
  stamp(c,'duck'+n+(bucket?'b':'')+(salute?'s':cheer?'c':open?'o':'')+(sheet?'g':'')+(bandit?'m':''),scale,-.75,-.85,1.5,1.5,g=>duck(g,{size:1,step:n/STEPS,bucket,open,cheer,salute,sheet,bandit}));
  c.restore();
}

// Giant mother duck (as big as a house!), drawn in a 64-unit box normalised to 1 unit.
function mumArt(c,{pose='walk',step=0,rider=false}){
  c.save();
  c.scale(1/64,1/64);
  c.lineCap=c.lineJoin='round';
  const quack=pose==='quack',wink=pose==='wink',dive=pose==='dive';
  // Giant orange webbed feet.
  for(const s of [-1,1]){
    const lift=dive?-10:quack?0:Math.max(0,step*s)*9;
    const fx=dive?-28+s*4:-3+s*(11+step*6),fy=dive?16+s*4:33-lift;
    c.save();c.translate(fx,fy);c.rotate(dive?.9:s*step*.18);
    poly(c,INK,-11,-4,13,-9,16,0,13,9,-11,4);
    poly(c,BILL,-8,-2,10,-6,12,0,10,6,-8,2);
    c.restore();
  }
  // Plump mother-duck body with upturned tail and warm golden feathers.
  c.beginPath();c.moveTo(-14,-6);
  c.bezierCurveTo(-20,-39,24,-42,25,-12);
  c.quadraticCurveTo(26,-1,19,5);
  c.bezierCurveTo(27,30,-19,38,-31,14);
  c.lineTo(-37,-1);c.quadraticCurveTo(-27,5,-14,-6);
  c.closePath();
  c.lineWidth=7;c.strokeStyle=INK;c.stroke();
  c.fillStyle='#ffe860';c.fill();
  // Warm golden belly shadow & creamy fluffy chest sheen.
  c.beginPath();c.moveTo(-30,8);c.quadraticCurveTo(-7,27,18,8);
  c.bezierCurveTo(21,29,-22,35,-30,8);c.fillStyle='#f6ac27';c.fill();
  disc(c,8,-18,11,9,'#fff6be');
  // Cute triple feather tuft on top of her head.
  c.save();c.translate(-1,-34);
  for(const [a,rx,ry] of [[-.55,5,9],[0,5.5,11],[.5,4.5,8]]){
    c.save();c.rotate(a);disc(c,0,-4,rx+2.5,ry+2.5,INK);disc(c,0,-4,rx,ry,'#ffe860');c.restore();
  }
  c.restore();
  // Expressive side wing.
  c.save();c.translate(-9,8);c.rotate(quack?-.85:dive?-.55:wink?-.35:step*.28);
  disc(c,-4,0,15.5,9.5,INK);disc(c,-4,0,13,7.5,'#e8921e');
  disc(c,-4,-1.8,12.5,6.8,YELLOW);disc(c,-9,-4,5,2,'#fff7c0');
  c.restore();
  // Big grateful orange bill (wide open on QUACK!).
  if(quack){
    disc(c,27,-1,13,9.5,INK);disc(c,27,0,9.5,5.5,'#ff5978');
    disc(c,29,-9.5,14,7.5,INK);disc(c,29,-9.5,10.5,4.2,BILL);
  }else{
    disc(c,27,-6,13.5,8,INK);disc(c,27,-6,10,4.6,BILL);
    c.lineWidth=2.5;c.strokeStyle=INK;c.beginPath();c.moveTo(20,-5);c.quadraticCurveTo(27,-2,34,-6);c.stroke();
  }
  // Rosy cheek.
  disc(c,2,-5,6,3.4,'#ff9473');
  // Eye + cute lashes, or a big playful WINK!
  if(wink){
    c.lineWidth=4.2;c.strokeStyle=INK;c.beginPath();c.moveTo(4,-14);c.quadraticCurveTo(10,-21,16,-14);c.stroke();
    c.lineWidth=2.8;c.beginPath();c.moveTo(2,-16);c.lineTo(0,-19);c.moveTo(16,-15);c.lineTo(19,-18);c.stroke();
  }else{
    disc(c,9,-15,5.5,6.4,INK);disc(c,10.5,-17.5,2.1,2.2,PAPER);
    c.lineWidth=2.6;c.strokeStyle=INK;c.beginPath();c.moveTo(4,-20);c.lineTo(1,-23);c.moveTo(8,-21.5);c.lineTo(7,-25);c.stroke();
  }
  // Rescued duckling tucked safely on her back/head!
  if(rider){
    c.save();c.translate(-6,-37);
    duck(c,{size:20,face:1,cheer:wink,open:dive});
    c.restore();
  }
  c.restore();
}
// Giant mum drawn via cached ready-made pictures (at most ~8 stamps total).
export function giantMum(c,{size=8,face=1,pose='walk',step=0,tilt=0,rider=false},scale){
  const n=pose==='walk'?Math.round(step*2):0;
  const key='mum_'+(pose==='walk'?'w'+n:pose)+(rider?'r':'');
  c.save();c.scale(size*face,size);c.rotate(tilt);
  stamp(c,key,Math.min(200,scale*size),-1.05,-1.05,2.1,1.9,g=>mumArt(g,{pose,step:n/2,rider}));
  c.restore();
}

// Big webbed duck footprint pointing along +x, cached per colour as a ready-made picture.
function footArt(c,color){
  const rim=color?color.deep:'#9d7b47',mid=color?color.dark:'#c7a974',hi=color?color.light:'#fff3cf';
  const shape=(pad,fill)=>{
    c.fillStyle=fill;c.beginPath();
    // Rounded heel back to left, three splayed webbed toes to the right.
    c.moveTo(-1.7-pad,0);
    c.quadraticCurveTo(-1.5-pad,-.85-pad,-.3,-.65-pad);
    // Top splayed toe
    c.quadraticCurveTo(.8,-1.8-pad,1.8+pad,-1.65-pad);
    c.quadraticCurveTo(2.3+pad,-1.2,1.35,-.62);
    // Concave web to middle toe
    c.quadraticCurveTo(1.75,-.55,2.45+pad,-.35-pad*.5);
    c.quadraticCurveTo(2.95+pad,0,2.45+pad,.35+pad*.5);
    // Concave web to bottom splayed toe
    c.quadraticCurveTo(1.75,.55,1.35,.62);
    c.quadraticCurveTo(2.3+pad,1.2,1.8+pad,1.65+pad);
    c.quadraticCurveTo(.8,1.8+pad,-.3,.65+pad);
    c.quadraticCurveTo(-1.5-pad,.85+pad,-1.7-pad,0);
    c.closePath();c.fill();
  };
  shape(.22,INK);
  shape(0,rim);
  c.save();c.scale(.86,.86);shape(0,mid);c.restore();
  // Toe highlight ribs.
  c.strokeStyle=hi;c.lineWidth=.22;c.lineCap='round';c.beginPath();
  c.moveTo(-.6,0);c.lineTo(2.0,0);
  c.moveTo(-.4,-.25);c.lineTo(1.45,-1.25);
  c.moveTo(-.4,.25);c.lineTo(1.45,1.25);
  c.stroke();
}
export function webbedFoot(c,colorId,dir,side,scale){
  c.save();c.rotate(dir);c.scale(1,side);
  stamp(c,'foot'+colorId,scale,-2.2,-2.2,5.5,4.4,g=>footArt(g,COLORS[colorId]));
  c.restore();
}

// Smooth client-side state for giant mum & her rescued duckling at sub-tick `now`.
export function mumState(m,now){
  if(!m||now>=m.until)return null;
  const face=Math.cos(m.dir)>=0?1:-1;
  if(now<m.go){
    const u=clamp(1-(m.go-now)/DUCK.warn);
    // Rescued duckling begins hopping excitedly toward the beach.
    const du=u*.22;
    return {x:m.x0,y:m.y0,phase:'warn',u,dir:m.dir,face,pose:'quack',step:0,hop:arc(Math.min(1,u*2.4))*1.8,tilt:0,rider:false,
      duckX:m.dx+(m.ex-m.dx)*du,duckY:m.dy+(m.ey-m.dy)*du,duckZ:Math.abs(Math.sin(now*.5))*.8};
  }
  if(now<m.atBeach){
    const u=clamp((now-m.go)/Math.max(1,m.atBeach-m.go));
    const x=m.x0+(m.ex-m.x0)*u,y=m.y0+(m.ey-m.y0)*u;
    const dist=Math.hypot(m.ex-m.x0,m.ey-m.y0);
    const phase=u*dist/DUCK.stride*Math.PI;
    const step=Math.sin(phase);
    // Little duckling scurries ahead to wait at the beach.
    const du=clamp(.22+u*1.35);
    return {x,y,phase:'walk',u,dir:m.dir,face,pose:'walk',step,hop:Math.abs(step)*.55,tilt:step*.08,rider:false,
      duckX:m.dx+(m.ex-m.dx)*du,duckY:m.dy+(m.ey-m.dy)*du,duckZ:Math.abs(Math.sin(now*.65))*.7};
  }
  const u=clamp((now-m.atBeach)/Math.max(1,m.until-m.atBeach));
  if(u<.25){
    // Scoops up her duckling at the beach!
    const s=u/.25;
    return {x:m.ex,y:m.ey,phase:'dive',sub:'scoop',u,dir:m.dir,face,pose:'walk',step:0,hop:0,tilt:-.12*arc(s),rider:s>.75,
      duckX:m.ex+(1-s)*Math.cos(m.dir)*2.2,duckY:m.ey+(1-s)*Math.sin(m.dir)*2.2,duckZ:s*5.2+arc(s)*1.6};
  }
  if(u<.6){
    // Proudly gives you a wink with her duckling safely aboard!
    return {x:m.ex,y:m.ey,phase:'dive',sub:'wink',u,dir:m.dir,face,pose:'wink',step:0,hop:0,tilt:0,rider:true};
  }
  // Leaps off the beach and dives into the sea!
  const d=(u-.6)/.4,leap=d*7.5;
  return {x:m.ex+Math.cos(m.dir)*leap,y:m.ey+Math.sin(m.dir)*leap,phase:'dive',sub:'plunge',u,plunge:d,dir:m.dir,face,
    pose:'dive',step:0,hop:arc(Math.min(1,d*1.45))*4.2-Math.max(0,d-.55)*6,tilt:.55*face*d,rider:true};
}

// Walk backwards once, stopping after the eighth place even on very long trips.
// The first duck can step out from home before there's a full gap behind the blob.
function places(path,dir,tilt,gap){
  const slots=[];
  let i=path.length-1,[x,y]=path[i],dx=Math.cos(dir),dy=Math.sin(dir),travel=0;
  while(i>0&&slots.length<8){
    const [a,b]=path[--i],len=Math.hypot(x-a,(y-b)*tilt);
    if(len<.001)continue;
    dx=(x-a)/len;dy=(y-b)*tilt/len;
    while(slots.length<8){
      const need=2.55+slots.length*gap-travel;
      if(need>len)break;
      slots.push({x:x-dx*need,y:y-dy*need/tilt,dx,dy});
    }
    travel+=len;x=a;y=b;
  }
  if(!slots.length){
    if(travel<.4){dx=Math.cos(dir);dy=Math.sin(dir);}
    slots.push({x:x-dx*(2.55-travel),y:y-dy*(2.55-travel)/tilt,dx,dy});
  }
  return slots;
}

// On a narrow loop the nearest new cell may be the tail itself.
function landing({x,y},runs){
  let best=Infinity,tx,ty;
  for(let i=0;i<runs.length;i+=2){
    for(let n=runs[i],end=n+runs[i+1];n<end;n++){
      const a=n%N+.5,b=Math.floor(n/N)+.5,d=(a-x)**2+(b-y)**2;
      if(d<best){best=d;tx=a;ty=b;}
    }
  }
  return {tx,ty};
}

export class Parade{
  birds=[];divers=[];fans=[];hop=0;sheet=false;bandit=false; // Dressed up as ghosts (revenge) or bandits (leader heist).
  lit=false;blowout=null;
  setNight(dark,t){
    if(dark){
      this.lit=true;this.blowout=null;
    }else if(this.lit){
      this.lit=false;
      if(this.birds.length)this.blowout={start:t,n:this.birds.length,heard:new Set()};
    }
  }
  // Lantern state for duckling i at time t: {mode:0|1|2, puff:0..1, smoke:0..1, huff, open, tries}.
  // Non-last ducklings blow out one by one; the last duckling always needs three tries!
  lanternState(i,t){
    if(this.lit)return {mode:0,puff:0,smoke:0,huff:false,open:false,tries:0};
    const b=this.blowout;
    if(!b||!this.birds.length)return null;
    const count=Math.min(b.n,this.birds.length),last=count-1;
    if(i>last)return null;
    const base=b.start+.25+i*.42;
    if(i<last){
      const e=t-base;
      if(e<0)return {mode:0,puff:0,smoke:0,huff:false,open:false,tries:0};
      if(e<.22)return {mode:1,puff:e/.22,smoke:0,huff:false,open:true,tries:1,cue:'p'+i};
      if(e<.82)return {mode:2,puff:0,smoke:(e-.22)/.6,huff:false,open:false,tries:1};
      return null;
    }
    // Last duckling: tries 1 and 2 sputter back on; try 3 finally blows it out!
    const e=t-base,gap=.62;
    if(e<0)return {mode:0,puff:0,smoke:0,huff:false,open:false,tries:0};
    for(let k=0;k<3;k++){
      const te=e-k*gap;
      if(te<0)break;
      if(te<.22)return {mode:1,puff:te/.22,smoke:0,huff:k>0,open:true,tries:k+1,cue:'l'+k,fail:k<2};
      if(k<2&&te<gap)return {mode:0,puff:0,smoke:0,huff:k>0,open:false,tries:k+1,flare:Math.max(0,1-(te-.22)/.24)};
      if(k===2){
        if(te<.85)return {mode:2,puff:0,smoke:(te-.22)/.63,huff:false,open:false,tries:3};
        this.blowout=null;
        return null;
      }
    }
    return {mode:0,puff:0,smoke:0,huff:false,open:false,tries:0};
  }
  drawLantern(c,d,i,state,t,calm,scale){
    if(!state)return;
    const sway=calm?0:Math.sin(t*7.2+i*1.4)*.14+d.step*.08;
    const lx=d.face*(.54+sway*.35),ly=-.06;
    // Little wooden twig holding the paper lantern ahead of the duckling's bill.
    c.strokeStyle=INK;c.lineWidth=.08;c.beginPath();c.moveTo(d.face*.22,-.04);c.lineTo(lx,ly-.26);c.stroke();
    c.save();c.translate(lx,ly);c.rotate(sway);
    const pulse=state.mode===0&&!calm?(state.flare?1+.22*state.flare:1+.05*Math.sin(t*11+i*2)):state.mode===1?.86:1;
    c.scale(.54*pulse,.54*pulse);
    lantern(c,state.mode,scale*.54);
    c.restore();
    if(state.puff>0){
      const u=state.puff;
      c.globalAlpha=(1-u)*.85;
      disc(c,d.face*(.32+u*.32),-.12-u*.05,.09+u*.11,.06+u*.07,PAPER);
      disc(c,d.face*(.42+u*.38),-.06,.06+u*.08,.05+u*.06,PAPER);
      c.globalAlpha=1;
    }
    if(state.smoke>0){
      const u=state.smoke;
      c.globalAlpha=(1-u)*.65;
      disc(c,lx+Math.sin(u*8)*.08,ly-.22-u*.58,.08+u*.12,.07+u*.1,PAPER);
      c.globalAlpha=1;
    }
  }
  follow(path,p,t,dt,tilt,calm,room,mum=null){
    if(!path){this.birds=[];this.trip=null;this.blowout=null;return;}
    if(this.trip!==p.trip){
      this.trip=p.trip;this.start=t;this.birds=[];
      this.side=Math.cos(p.sd)>=0?1:-1;
      play.quack();
    }
    // On a phone, bunch up so the straggler stays in the picture.
    const gap=Math.min(2.55,Math.max(1.4,(room-3.4)/7));
    const age=t-this.start,slots=places(path,p.sd,tilt,gap);
    const stumble=calm?0:arc(clamp((age%3.4-2.45)/.48));
    this.birds=slots.map(({x,y,dx,dy},i)=>{
      const old=this.birds[i],bucket=i===slots.length-1,trip=bucket?stumble:0;
      const born=old?.born??t,step=calm?0:Math.sin(age*19-i*2.2);
      const lag=bucket?.74+trip*.92:0;
      // Stand alongside the stroke, including on vertical runs. Ease through bends.
      const offset=this.side*(1.18+step*.075);
      const ax=x+dy*offset-dx*lag,ay=y-(dx*offset+dy*lag)/tilt;
      const ease=Math.min(1,dt*22);
      const bx=old?old.x+(ax-old.x)*ease:ax,by=old?old.y+(ay-old.y)*ease:ay;
      const salute=!!(mum&&mum.phase==='walk'&&Math.hypot(mum.x-bx,mum.y-by)<22);
      const face=salute?(Math.sign(mum.x-bx)||old?.face||this.side):(Math.abs(dx)<.1?(old?.face??this.side):Math.sign(dx));
      return {x:bx,y:by,face,born,bucket,step:salute?0:step,trip:salute?0:trip,salute};
    });
  }
  // My loop sent the beach ball off. They stay where they are to watch it, and hop along (hop: how high it is, 0 to 1).
  watch(t){
    this.fans=this.birds.map(b=>({...b,step:0}));
    if(this.fans.length)play.cheer(this.fans.length);
    this.birds=[];this.trip=null;
  }
  // Off you go: the ball is gone or somebody else's, or their hero leaves without them.
  release(t){
    this.fans.forEach((b,i)=>this.divers.push({...b,tx:b.x,ty:b.y,salute:false,at:t+.1+i*.05}));
    this.fans=[];
  }
  close(cells,t,sovereign,inspect=null){
    if(!this.birds.length||!cells.length)return;
    play.cheer(this.birds.length);
    this.birds.forEach((b,i)=>{
      const land=landing(b,cells);
      const look=inspect||sovereign;
      this.divers.push({...b,...land,
        face:look?Math.sign(look.x-b.x)||b.face:b.face,
        salute:!!sovereign,inspect:!!inspect&&!sovereign,talk:!!inspect&&!sovereign&&i<2,
        at:t+(sovereign?1.12+i*.055:.32+i*.09)});
    });
    this.birds=[];this.trip=null;this.blowout=null;
  }
  // The high fives are over: into the land right where they stand.
  plunge(birds,t){birds.forEach((b,i)=>this.divers.push({...b,tx:b.x,ty:b.y,salute:false,at:t+.15+i*.03}));}
  // Off somebody's head, into the land around them.
  dive(birds,t,p){
    birds.forEach((b,i)=>{const a=i*2.4;this.divers.push({...b,tx:p.sx+Math.cos(a)*2.4,ty:p.sy+Math.sin(a)*2.4,salute:false,at:t+.1+i*.08});});
  }
  draw(c,stand,t,calm,scale,at){
    if(this.fans.length&&(!this.hop||this.birds.length))this.release(t);
    for(let i=0;i<this.fans.length;i++){
      const d=this.fans[i];
      stand(d.x,d.y,1,.3);
      c.globalAlpha=.22;disc(c,0,.26,.51,.15,INK);c.globalAlpha=1;
      stand(d.x,d.y,1,.6+this.hop*1.3);
      const face=at&&at.x<d.x?-1:1;
      waddle(c,{...d,face,sheet:this.sheet,bandit:this.bandit,size:1.18,cheer:this.hop>.3},scale*1.18);
      if(this.lit)this.drawLantern(c,{...d,face},i,{mode:0,puff:0,smoke:0},t,calm,scale);
    }
    for(let i=0;i<this.birds.length;i++){
      const d=this.birds[i],ls=this.lanternState(i,t);
      if(ls?.cue&&this.blowout&&!this.blowout.heard.has(ls.cue)){
        this.blowout.heard.add(ls.cue);
        play.puff(!!ls.fail);
      }
      const pop=clamp((t-d.born)*6),hop=(calm?0:.32*arc(pop)+.09*Math.abs(d.step))+this.hop*1.1;
      stand(d.x,d.y,1);
      c.globalAlpha=.22;disc(c,0,.46,.51,.15,INK);c.globalAlpha=1;
      stand(d.x,d.y,1,hop-.26*d.trip);
      waddle(c,{...d,sheet:this.sheet,bandit:this.bandit,size:1.13*(calm?1:.55+.45*pop+.24*arc(pop)),open:pop<1||!!ls?.open,huff:!!ls?.huff,cheer:this.hop>.3,tilt:d.trip*1.14},scale*1.13);
      if(ls)this.drawLantern(c,d,i,ls,t,calm,scale);
      if(d.trip>.6){
        for(const s of [-1,1]){
          disc(c,s*.45,-.84,.05,.16,PAPER);disc(c,s*.45,-.84,.14,.05,PAPER);
        }
      }
    }
    this.divers=this.divers.filter(d=>{
      const u=clamp((t-d.at)/.35),s=(t-d.at-.35)/.32;
      if(s>=1)return false;
      if(d.salute&&t<d.at){
        const left=d.at-t,bow=calm?.7:Math.min(clamp((1.05-left)*4),clamp(left*4));
        stand(d.x,d.y,1,.6);
        duck(c,{...d,sheet:this.sheet,bandit:this.bandit,size:1.28,step:0,bow});
        if(bow>.55)star(c,0,-1,.29*bow);
      }else if(s<0){
        const x=d.x+(d.tx-d.x)*u,y=d.y+(d.ty-d.y)*u;
        const jump=calm?0:u>0?arc(u)*1.15:Math.abs(Math.sin((t-d.at)*11))*.35;
        stand(x,y,1,.6+jump);
        const tilt=calm?0:u>0?1.8*u*u:(d.inspect?d.face*.34:0);
        waddle(c,{...d,sheet:this.sheet,bandit:this.bandit,size:1.18*(1-u**4),step:calm?0:Math.sin(t*30),cheer:u>0||!d.inspect,open:!u&&d.talk,tilt},scale*1.18);
        if(!u&&!d.inspect){
          const h=-1-jump*.35;
          disc(c,-.1,h,.14,.14,'#ff4273');disc(c,.1,h,.14,.14,'#ff4273');
          poly(c,'#ff4273',-.23,h+.06,.23,h+.06,0,h+.31);
        }
      }else{
        if(!d.plopped){play.plop();d.plopped=true;}
        stand(d.tx,d.ty,1,.56);
        c.globalAlpha=1-s;c.lineWidth=.09;c.strokeStyle=PAPER;
        c.beginPath();c.ellipse(0,0,.22+s*.63,.11+s*.28,0,0,Math.PI*2);c.stroke();
        if(!calm)for(const side of [-1,1])disc(c,side*(.2+.65*s),-.56*arc(s),.1,.14,PAPER);
        c.globalAlpha=1;
      }
      return true;
    });
  }
}
