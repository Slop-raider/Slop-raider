// The parade is local to the player. Its only map is the polyline already drawn on screen.
import {N} from './world.mjs';
import {INK,PAPER,YELLOW,disc,poly,slab,star} from './look.mjs';
import {stamp} from './stamp.mjs';
import {play} from './sound.mjs';

const clamp=x=>Math.min(1,Math.max(0,x)),arc=x=>4*x*(1-x);
const BILL='#ff8123',DOWN='#ffe44c';

// A 32-unit duck, centred on its tummy and facing right.
export function duck(c,{size,face=1,step=0,bucket=false,tilt=0,cheer=false,huff=false,open=false,bow=0}){
  c.save();
  c.scale(size*face/32,size/32);
  c.rotate(tilt+step*.1);
  c.lineCap=c.lineJoin='round';
  for(const s of [-1,1]){
    const x=-1+s*(4.5+step*2),y=14.5-Math.max(0,step*s)*3;
    disc(c,x,y,4.4,3.2,INK);disc(c,x,y,2.7,1.7,BILL);
  }
  if(bow){
    c.translate(0,10);c.rotate(bow*.93);c.translate(0,-10);
  }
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
  c.save();c.translate(-4,4);c.rotate(cheer?1.1+step*.5:step*.26);
  disc(c,-2,0,6,3.8,'#df861d');disc(c,-2,-1,5.7,3.4,YELLOW);
  disc(c,-4,-2,2.4,.95,'#fff6a4');c.restore();

  if(open||cheer){
    disc(c,11,-1,5.3,4,INK);disc(c,11,0,3.6,1.9,BILL);
  }
  const by=cheer||open?-4:-2.6;
  disc(c,12,by,5.6,3.4,INK);disc(c,12,by,4,1.8,BILL);
  disc(c,-1,-2,2.5,1.4,'#ff9870');
  if(bow){
    c.lineWidth=2;c.beginPath();c.moveTo(1,-6);c.quadraticCurveTo(3,-3,6,-6);c.stroke();
  }else if(cheer){
    c.lineWidth=2;c.beginPath();c.moveTo(1,-5);c.quadraticCurveTo(3,-9,5,-5);c.stroke();
  }else{
    disc(c,3,-6,2.4,2.85,INK);disc(c,3.7,-7,.85,.9,PAPER);
    if(huff){c.lineWidth=2;c.beginPath();c.moveTo(0,-10);c.lineTo(5,-7);c.stroke();}
  }
  if(bucket){
    c.save();c.translate(1,-11);c.rotate(.19+step*.09);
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

// A duck on its way, from a small set of pictures. scale: real pixels in one unit.
const STEPS=4;
export function waddle(c,o,scale){
  if(o.huff||o.bow)return duck(c,o);
  const {size,face=1,step=0,bucket=false,open=false,cheer=false,tilt=0}=o,n=Math.round(step*STEPS);
  c.save();c.scale(size*face,size);c.rotate(tilt);
  stamp(c,'duck'+n+(bucket?'b':'')+(cheer?'c':open?'o':''),scale,-.75,-.85,1.5,1.5,g=>duck(g,{size:1,step:n/STEPS,bucket,open,cheer}));
  c.restore();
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
  birds=[];divers=[];
  follow(path,p,t,dt,tilt,calm,room){
    if(!path){this.birds=[];this.trip=null;return;}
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
      return {x:old?old.x+(ax-old.x)*ease:ax,y:old?old.y+(ay-old.y)*ease:ay,
        face:Math.abs(dx)<.1?(old?.face??this.side):Math.sign(dx),born,bucket,step,trip};
    });
  }
  close(cells,t,sovereign){
    if(!this.birds.length||!cells.length)return;
    play.cheer(this.birds.length);
    this.birds.forEach((b,i)=>this.divers.push({...b,...landing(b,cells),
      face:sovereign?Math.sign(sovereign.x-b.x)||b.face:b.face,
      salute:!!sovereign,at:t+(sovereign?1.12+i*.055:.32+i*.09)}));
    this.birds=[];this.trip=null;
  }
  draw(c,stand,t,calm,scale){
    for(const d of this.birds){
      const pop=clamp((t-d.born)*6),hop=calm?0:.32*arc(pop)+.09*Math.abs(d.step);
      stand(d.x,d.y,1);
      c.globalAlpha=.22;disc(c,0,.46,.51,.15,INK);c.globalAlpha=1;
      stand(d.x,d.y,1,hop-.26*d.trip);
      waddle(c,{...d,size:1.13*(calm?1:.55+.45*pop+.24*arc(pop)),open:pop<1,tilt:d.trip*1.14},scale*1.13);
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
        duck(c,{...d,size:1.28,step:0,bow});
        if(bow>.55)star(c,0,-1,.29*bow);
      }else if(s<0){
        const x=d.x+(d.tx-d.x)*u,y=d.y+(d.ty-d.y)*u;
        const jump=calm?0:u>0?arc(u)*1.15:Math.abs(Math.sin((t-d.at)*11))*.35;
        stand(x,y,1,.6+jump);
        waddle(c,{...d,size:1.18*(1-u**4),step:calm?0:Math.sin(t*30),cheer:true,tilt:calm?0:1.8*u*u},scale*1.18);
        if(!u){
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
