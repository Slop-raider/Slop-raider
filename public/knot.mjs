// Two tails in a knot: the bow, tiny arrows to the land of the other one, and ducklings that meet at the seam.
import {COLORS,INK,PAPER,YELLOW,disc,poly,star} from './look.mjs';
import {waddle} from './ducks.mjs';
import {stamp} from './stamp.mjs';
import {play} from './sound.mjs';

const clamp=x=>Math.min(1,Math.max(0,x)),PINK={main:'#ff6fa3',light:'#ffc2d8',deep:'#a83466'};
// About 2 wide and 1.5 high, with the knot in the middle. Each side has the color of one of the two.
function bowArt(c,left,right){
  for(const [s,color] of [[-1,left],[1,right]]){
    // The end of the ribbon hangs down behind its loop.
    poly(c,INK,s*.02,-.05,s*.36,-.1,s*.86,.72,s*.52,.66,s*.3,.92);
    poly(c,color.main,s*.1,.04,s*.32,.02,s*.7,.6,s*.48,.56,s*.33,.74);
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(s*.3,-.78,s*1.12,-.86,s*1.06,-.1);c.bezierCurveTo(s*1.1,.5,s*.4,.42,0,0);c.closePath();
    c.lineWidth=.2;c.strokeStyle=INK;c.stroke();c.fillStyle=color.main;c.fill();
    c.beginPath();c.moveTo(s*.28,-.1);c.bezierCurveTo(s*.45,-.42,s*.86,-.46,s*.82,-.1);c.bezierCurveTo(s*.8,.16,s*.5,.12,s*.28,-.1);c.closePath();
    c.fillStyle=color.deep;c.fill();
    c.lineWidth=.1;c.strokeStyle=color.light;c.beginPath();c.moveTo(s*.34,-.45);c.quadraticCurveTo(s*.62,-.66,s*.86,-.46);c.stroke();
  }
  disc(c,0,0,.3,.32,INK);disc(c,0,0,.2,.22,PAPER);disc(c,-.05,-.07,.07,.07,'#ffffff');
}
// a, b: who tied it, or nothing for a pink one. scale: real pixels in one unit.
export function bow(c,a,b,scale){
  stamp(c,'bow'+(a||0)+'_'+(b||0),scale,-1.3,-.95,2.6,2.1,g=>bowArt(g,COLORS[a]||PINK,COLORS[b]||PINK));
}
// The bow itself, tugged at from both sides when it is new.
export function knotted(c,k,t,age,scale,calm){
  const pull=calm?0:Math.exp(-age*4)*Math.cos(age*22)*.45,sway=calm?0:Math.sin(t*3.1)*.09;
  c.rotate(sway);c.scale(1.25*(1+pull),1.25*(1-pull*.7));
  // The colors are on the sides where their owners stood.
  if(k.ax<=k.bx)bow(c,k.a,k.b,scale*1.25);else bow(c,k.b,k.a,scale*1.25);
}
// The last bit of ribbon, from both blobs to the bow.
export function ribbon(c,k,ground){
  for(const [x,y,id] of [[k.ax,k.ay,k.a],[k.bx,k.by,k.b]]){
    ground(0,-.1);c.strokeStyle=COLORS[id].main;c.lineWidth=1.05;c.beginPath();c.moveTo(x,y);c.lineTo(k.x,k.y);c.stroke();
  }
}
// Three tiny arrows on the ground in front of my feet.
export function arrows(c,x,y,to,color,t,calm){
  const dx=to[0]-x,dy=to[1]-y,d=Math.hypot(dx,dy);
  if(d<3)return;
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  for(let i=0;i<3;i++){
    const s=2.5+i*1.15,on=calm?1:.7+.3*Math.max(0,Math.sin(t*7-i*1.1));
    if(s>d-.6)break;
    c.globalAlpha=on;
    for(const [ink,g] of [[INK,.17],[color,0]])poly(c,ink,s-.42-g,-.62-g*1.6,s+.52+g*1.7,0,s-.42-g,.62+g*1.6,s-.12-g,0);
  }
  c.globalAlpha=1;c.restore();
}

const RUN=.75,CLAPS=[1.05,1.5,1.95],OVER=2.45,ROW=4;
// The last few places along a tail, as many as there are ducklings behind a blob.
function strung(points,most){
  const out=[];
  let left=2.5;
  for(let i=points.length-1;i>0&&out.length<most;i--){
    left-=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
    if(left<=0){out.push([points[i-1][0],points[i-1][1]]);left+=2.5;}
  }
  if(!out.length&&points.length)out.push([points[0][0],points[0][1]]);
  return out;
}
// Ducklings of two colors run to the seam, clap wings three times and dive into the new land.
export class Fives{
  list=[];
  meet(x,y,[a,from],[b,to],most=8,level=1){
    const left=strung(from,most),right=strung(to,most),n=Math.max(left.length,right.length);
    // Whoever has fewer lends a few from the end of the row.
    const side=(row,s)=>Array.from({length:n},(_,i)=>{const [fx,fy]=row[i]||row[row.length-1]||[x+s*6,y];return {fx,fy};});
    if(n)this.list.push({x,y,a,b,n,level,t:0,clapped:0,left:side(left,-1),right:side(right,1)});
    if(this.list.length>3)this.list.shift();
  }
  // dive: takes ducks that are done, and lets them hop into the land.
  draw(c,stand,seen,t,dt,scale,calm,dive){
    for(const m of this.list){
      m.t+=dt;
      const rows=Math.ceil(m.n/ROW),near=seen(m.x,m.y,8),done=m.t>=OVER;
      const clap=CLAPS.filter(at=>m.t>=at).length;
      if(clap>m.clapped){m.clapped=clap;if(near&&m.level>0)play.five(m.level,clap);}
      const next=CLAPS.find(at=>m.t<at),wait=next===undefined?1:next-m.t,last=clap?m.t-CLAPS[clap-1]:1;
      // Up in the air together at every clap.
      const jump=calm?0:Math.max(0,1-Math.min(wait,last)/.16),off=[];
      for(let i=0;i<m.n;i++){
        const row=Math.floor(i/ROW),inRow=Math.min(ROW,m.n-row*ROW),cx=m.x+(i%ROW-(inRow-1)/2)*2.9,cy=m.y+(row-(rows-1)/2)*2;
        for(const [s,duck,id] of [[-1,m.left[i],m.a],[1,m.right[i],m.b]]){
          const u=clamp((m.t-i*.03)/RUN),e=u*u*(3-2*u),x=duck.fx+(cx+s*.72-duck.fx)*e,y=duck.fy+(cy-duck.fy)*e;
          if(done){off.push({x,y,face:-s,bucket:false});continue;}
          if(!near)continue;
          const running=u<1,face=running?Math.sign(cx-duck.fx)||-s:-s,step=calm||!running?0:Math.sin(t*26+i);
          stand(x,y,1);c.globalAlpha=.22;disc(c,0,.3,.51,.15,INK);c.globalAlpha=1;
          stand(x-s*jump*.14,y,1,.55+jump*.75+Math.abs(step)*.12);
          waddle(c,{size:1.18,face,step,cheer:!running,tilt:jump*.2},scale*1.18);
          // A bow in the color of its own blob.
          c.translate(-face*.05,.18);c.scale(.27,.27);bow(c,id,id,scale*.27);
        }
        if(near&&clap&&last<.22){stand(cx,cy,1,2.1);star(c,0,0,.5*(1-last/.3));}
      }
      if(done){m.done=true;dive(off,t);}
    }
    this.list=this.list.filter(m=>!m.done);
  }
}
