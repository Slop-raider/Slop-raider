// Crayon, scissors and googly eyes.
import {CRAYONS,measure} from './doodles.mjs';
export const INKY='#2b2d42',PAPER='#fdf8ea';
export function mix(a,b,k){
  const v=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0');
  return '#'+v(1)+v(3)+v(5);
}
// A line through points, with soft corners. f turns a point of the list into x and y.
export function trace(path,n,f){
  let [x,y]=f(0);
  path.moveTo(x,y);
  if(n===1)path.lineTo(x+.01,y);
  for(let i=1;i<n;i++){
    const [u,v]=f(i);
    if(i<n-1){const [p,q]=f(i+1);path.quadraticCurveTo(u,v,(u+p)/2,(v+q)/2);}else path.lineTo(u,v);
  }
  return path;
}
const strokePath=k=>trace(new Path2D(),(k.length-1)/2,i=>[k[1+i*2],k[2+i*2]]);
const paths=new WeakMap();
const pathOf=k=>paths.get(k)||(paths.set(k,strokePath(k)),paths.get(k));
// Draws crayon strokes in paper coordinates (0 to 100). `cut` cuts them out with a white border.
export function crayon(ctx,strokes,{cut=0,width=5.5}={}){
  ctx.lineCap='round';ctx.lineJoin='round';
  if(cut)for(const k of strokes){
    const p=pathOf(k);
    ctx.fillStyle='#ffffff';ctx.strokeStyle='#ffffff';ctx.lineWidth=width+cut;
    if(k.length>7)ctx.fill(p);
    ctx.stroke(p);
  }
  for(const k of strokes){
    const p=pathOf(k),c=CRAYONS[k[0]];
    ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(p);
    // Wax: a lighter streak on one side.
    ctx.save();ctx.translate(-width*.16,-width*.16);ctx.globalAlpha=.4;ctx.strokeStyle=mix(c,'#ffffff',.55);ctx.lineWidth=width*.28;ctx.stroke(p);ctx.restore();
  }
}
// Two googly eyes. lx, ly: where they look, -1 to 1.
export function eyes(ctx,x,y,size,lx,ly,blink=0,wide=1){
  for(const side of [-1,1]){
    const r=size*(side<0?1:.88),h=r*Math.max(.12,1-blink)*wide;
    ctx.beginPath();ctx.ellipse(x+side*size*.92,y,r,h,0,0,Math.PI*2);
    ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle=INKY;ctx.lineWidth=size*.22;ctx.stroke();
    if(blink<.6){const far=Math.max(1,Math.hypot(lx,ly));ctx.beginPath();ctx.ellipse(x+side*size*.92+lx/far*r*.42,y+ly/far*h*.42,r*.45,r*.45*wide,0,0,Math.PI*2);ctx.fillStyle=INKY;ctx.fill();}
  }
}
// A doodle cut out of its paper, as a picture. One unit is half its size.
export class Sticker{
  constructor(doodle){this.doodle=doodle;this.box=measure(doodle);this.color=CRAYONS[this.box.main];this.px=0;}
  picture(px){
    // One for all sizes: only when it has to be bigger is it painted again.
    px=Math.min(260,Math.max(24,Math.ceil(px/12)*12));
    if(this.px>=px)return this.sheet;
    this.px=px;
    const c=this.sheet=document.createElement('canvas'),ctx=c.getContext('2d'),s=px*2/this.box.size;
    c.width=c.height=Math.ceil(px*2.5);
    ctx.translate(c.width/2,c.height/2);ctx.scale(s,s);ctx.translate(-this.box.cx,-this.box.cy);
    const w=Math.max(4,5.5*this.box.size/80);
    crayon(ctx,this.doodle.s,{cut:w*1.6,width:w});
    return c;
  }
  // unit: how many pixels one unit is. Middle at x, y.
  draw(ctx,x,y,unit,{ratio=1,tilt=0,squash=0,look=[.7,0],blink=0,wide=1,face=true}={}){
    const sheet=this.picture(unit*ratio);
    ctx.save();
    ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(1+squash*.5,1-squash*.5);
    ctx.drawImage(sheet,-unit*1.25,-unit*1.25,unit*2.5,unit*2.5);
    if(face){const {box}=this,s=unit*2/box.size;eyes(ctx,(box.ex-box.cx)*s,(box.ey-box.cy)*s,unit*.2,look[0],look[1],blink,wide);}
    ctx.restore();
  }
}
// A box as if cut by hand, for buttons and cards.
export function card(ctx,x,y,w,h,color,{edge=INKY,line=3,round=14,drop=5}={}){
  const r=Math.min(round,w/2,h/2),shape=(dx,dy)=>{
    ctx.beginPath();ctx.moveTo(x+dx+r,y+dy+1);
    ctx.lineTo(x+dx+w-r,y+dy-1);ctx.quadraticCurveTo(x+dx+w,y+dy,x+dx+w+1,y+dy+r);
    ctx.lineTo(x+dx+w-1,y+dy+h-r);ctx.quadraticCurveTo(x+dx+w,y+dy+h,x+dx+w-r,y+dy+h+1);
    ctx.lineTo(x+dx+r,y+dy+h-1);ctx.quadraticCurveTo(x+dx,y+dy+h,x+dx+1,y+dy+h-r);
    ctx.lineTo(x+dx-1,y+dy+r);ctx.quadraticCurveTo(x+dx,y+dy,x+dx+r,y+dy+1);ctx.closePath();
  };
  if(drop){shape(0,drop);ctx.fillStyle=edge;ctx.globalAlpha=.9;ctx.fill();ctx.globalAlpha=1;}
  shape(0,0);ctx.fillStyle=color;ctx.fill();
  if(line){ctx.strokeStyle=edge;ctx.lineWidth=line;ctx.lineJoin='round';ctx.stroke();}
}
