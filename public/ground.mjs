// The sand and everybody's land, as one picture that is a bit bigger than the screen. It slides along
// under the camera and is only painted again when land in it changes hands, or its edge comes in sight.
import {MID,RADIUS} from './world.mjs';
import {COLORS,disc} from './look.mjs';
import {SKY} from './night.mjs';
import {sheet} from './stamp.mjs';

export const TILT=.8; // The ground is seen at an angle.
export const THICK=.55;
export function shore(c,swell,sky=SKY[0]){
  disc(c,MID,MID+1.6,RADIUS+6+swell,RADIUS+6+swell,sky.foam1);
  disc(c,MID,MID+1.6,RADIUS+3.4-swell,RADIUS+3.4-swell,sky.foam2);
  disc(c,MID,MID+1.7,RADIUS+1.5,RADIUS+1.5,sky.beach);
}
export class Ground{
  cacheSea=false;
  old=true;paints=0;px=0;x0=0;y0=0;X=null;Y=null;step=0;
  // Does this box of cells show in the picture?
  touches([l,t,r,b]){
    if(!this.canvas)return true;
    const {x0,y0,px,canvas}=this;
    return r+3>x0&&l-2<x0+canvas.width/px&&b+3>y0&&t-2<y0+canvas.height/px/TILT;
  }
  // W,H: the screen in real pixels. ox,oy: how far it shakes. still: the zoom has come to rest.
  // rough: during a shot from the cannon it is painted once, this many pixels to a cell, and then stretched.
  // step: discrete sky/night step (0 = day, 1..6 = sunset, 7 = night, 8..11 = dawn).
  draw(c,lands,{x,y,k,ratio,ox,oy,still,rough=0,step=0},W,H){
    if(this.step!==step){this.step=step;this.old=true;}
    const px=k*ratio,m=Math.round(Math.min(72*ratio,Math.min(W,H)*.2)),w=W+2*m,h=H+2*m;
    const vx=this.X===null?0:x-this.X,vy=this.X===null?0:y-this.Y;
    this.X=x;this.Y=y;
    const place=()=>{
      const s=px/this.px;
      let dx=W/2+ox*ratio+(this.x0-x)*px,dy=H/2+oy*ratio+(this.y0-y)*px*TILT;
      if(s===1){dx=Math.round(dx);dy=Math.round(dy);}
      return [dx,dy,w*s,h*s,s];
    };
    let to=null;
    if(!this.old&&this.canvas.width===w&&this.canvas.height===h){
      const [dx,dy,wide,high,s]=to=place();
      if(s<.97||s>(rough?4:1.04)||still&&s!==1||dx>0||dy>0||dx+wide<W||dy+high<H)to=null;
    }
    if(!to){
      // Leave more room on the side we are walking to.
      const lead=v=>Math.max(-m*.75,Math.min(m*.75,v*60));
      const q=this.px=rough?Math.min(px,rough):px;
      this.x0=x+(lead(vx*q)-w/2)/q;this.y0=y+(lead(vy*q*TILT)-h/2)/q/TILT;
      this.paint(lands,w,h,SKY[step]||SKY[0]);
      to=place();
    }
    const [dx,dy,wide,high,s]=to;
    c.setTransform(1,0,0,1,0,0);
    if(s===1)c.drawImage(this.canvas,dx,dy);else c.drawImage(this.canvas,dx,dy,wide,high);
  }
  paint(lands,w,h,sky=SKY[0]){
    this.old=false;this.paints++;
    const canvas=this.canvas??=sheet(w,h),c=this.c??=canvas.getContext('2d',{alpha:!this.cacheSea}),{px,x0,y0}=this;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
    c.globalAlpha=1;c.lineCap=c.lineJoin='round';
    const ground=(dx,dy)=>c.setTransform(px,0,0,px*TILT,(dx-x0)*px,(dy-y0)*px*TILT);
    const x1=x0+w/px,y1=y0+h/px/TILT;
    // On touch screens, include the water in the opaque picture. Otherwise the beach
    // costs up to four screen-sized fills underneath the sand on every single frame.
    if(this.cacheSea){
      c.fillStyle=sky.sea;c.fillRect(0,0,w,h);
      ground(0,0);shore(c,0,sky);
    }
    ground(0,0);
    disc(c,MID,MID,RADIUS+1.4,RADIUS+1.4,sky.sand);
    // Checkered sand.
    const T=5;
    c.fillStyle=sky.checker;c.beginPath();
    for(let y=Math.floor(y0/T);y<y1/T;y++)for(let x=Math.floor(x0/T);x<x1/T;x++)
      if((x+y)%2===0&&Math.hypot(x*T+T/2-MID,y*T+T/2-MID)<RADIUS-2.6)c.rect(x*T,y*T,T,T);
    c.fill();
    // Slop on the ground: at night, a soft glow halo is baked in around everybody's land.
    const lift=THICK/TILT,near=[...lands].filter(([,land])=>this.touches(land.box));
    if(sky.dark>.18){
      ground(0,-lift*.5);
      for(const [id,{path}] of near){
        const color=COLORS[id];
        c.strokeStyle=color.main;c.lineWidth=2.1;c.globalAlpha=.24*sky.dark;c.stroke(path);
        c.strokeStyle=color.light;c.lineWidth=.8;c.globalAlpha=.36*sky.dark;c.stroke(path);
      }
      c.globalAlpha=1;
    }
    for(const [id,{path}] of near){
      const color=COLORS[id];
      c.fillStyle=color.deep;ground(0,.22);c.fill(path);
      c.fillStyle=color.dark;ground(0,-lift*.35);c.fill(path);ground(0,0);c.fill(path);
    }
    for(const [id,{path,dots}] of near){
      const color=COLORS[id];
      ground(0,-lift);
      c.fillStyle=color.main;c.fill(path);
      c.save();c.clip(path);
      ground(0,-lift+.42);
      c.strokeStyle=color.light;c.lineWidth=.42+.2*sky.dark;c.stroke(path);
      c.restore();
      ground(0,-lift);
      c.fillStyle=color.light;c.globalAlpha=.55+.35*sky.dark;c.beginPath();
      for(const [x,y,r] of dots)if(x>x0-1&&x<x1+1&&y>y0-1&&y<y1+2){c.moveTo(x+r,y);c.ellipse(x,y,r,r,0,0,2*Math.PI);}
      c.fill();
      if(sky.dark>.55){
        // Tiny warm city-light twinkles inside glowing territory.
        c.fillStyle='#fff8e6';c.globalAlpha=.55*sky.dark;c.beginPath();
        for(let i=0;i<dots.length;i+=3){
          const [x,y,r]=dots[i];
          if(x>x0-1&&x<x1+1&&y>y0-1&&y<y1+2){c.moveTo(x+r*.6,y);c.ellipse(x,y,r*.6,r*.6,0,0,2*Math.PI);}
        }
        c.fill();
      }
      c.globalAlpha=1;
    }
  }
}
