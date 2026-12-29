// Pictures that are painted once and then only copied. Copying costs a phone next to nothing,
// while dozens of little curves with outlines, sixty times a second, are what makes it stutter.
const STEP=Math.log(1.09),MOST=5e6,MANY=360,kept=new Map();
let area=0,turnNow=0;

export function sheet(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
}
export const stamps=()=>({count:kept.size,area});
// Once a frame. Forgets what hasn't been used for longest when there is too much.
export function turn(){
  turnNow++;
  if(area<=MOST&&kept.size<=MANY)return;
  for(const [key,s] of [...kept].sort((a,b)=>a[1].used-b[1].used)){
    if(area<=MOST*.6&&kept.size<=MANY*.6||s.used>=turnNow-1)break;
    kept.delete(key);area-=s.area;
    s.canvas.width=s.canvas.height=0; // Phones give the memory back right away.
  }
}
export function recall(key){
  const s=kept.get(key);
  if(s)s.used=turnNow;
  return s;
}
// w and h in real pixels. Extra facts about the picture can be kept along with it.
export function keep(key,w,h,paint,facts){
  const canvas=sheet(Math.max(1,Math.ceil(w)),Math.max(1,Math.ceil(h))),c=canvas.getContext('2d');
  c.lineCap=c.lineJoin='round';
  paint(c);
  const s={...facts,canvas,used:turnNow,area:canvas.width*canvas.height};
  kept.set(key,s);area+=s.area;
  return s;
}
// Draws paint() by way of a picture, where the box l,t,w,h holds all of it.
// scale: how many real pixels one unit is now. Sizes that are close share a picture.
export function stamp(c,key,scale,l,t,w,h,paint){
  const step=Math.ceil(Math.log(Math.max(1,scale))/STEP-1e-6),s=Math.exp(step*STEP),id=key+'@'+step;
  const {canvas}=recall(id)||keep(id,w*s+2,h*s+2,g=>{g.setTransform(s,0,0,s,1-l*s,1-t*s);paint(g);});
  c.drawImage(canvas,l-1/s,t-1/s,canvas.width/s,canvas.height/s);
}
// One picture that is painted again only when its key changes. x,y,w,h in CSS pixels, r: real pixels in each.
export class Plate{
  key='';
  show(c,key,x,y,w,h,r,paint){
    x=Math.round(x*r)/r;y=Math.round(y*r)/r;
    const W=Math.max(1,Math.ceil(w*r)),H=Math.max(1,Math.ceil(h*r));
    key+='|'+[W,H,r,x,y].join();
    if(key!==this.key){
      this.canvas??=sheet(W,H);
      const {canvas}=this,g=this.c??=canvas.getContext('2d');
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
      g.globalAlpha=1;g.lineCap=g.lineJoin='round';
      g.setTransform(r,0,0,r,-x*r,-y*r);
      paint(g);
      this.key=key;
    }
    c.drawImage(this.canvas,x,y,W/r,H/r);
  }
}
