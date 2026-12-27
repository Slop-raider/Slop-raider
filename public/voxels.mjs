// Little voxel models, baked once into canvases. The camera looks down at a
// 3-4-5 slope, so a cube shows a 5 x 4 pixel top above a 5 x 3 pixel front.
export const PX=5, TOP=4, FRONT=3;

export const rgb=c=>{const n=parseInt(c,16);return [n>>16,n>>8&255,n&255];};
export function mix(a,b,t){
  const x=rgb(a),y=rgb(b);
  return x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');
}
export function noise(x,y=0,z=0){
  let h=Math.imul(x+371,0x9e3779b1)^Math.imul(y+91,0xc2b2ae35)^Math.imul(z+17,0x27d4eb2f);
  h=Math.imul(h^h>>>15,0x85ebca6b);
  h=Math.imul(h^h>>>13,0xc2b2ae35);
  return ((h^h>>>16)>>>0)/4294967296;
}
export function makeCanvas(w,h){
  const c=document.createElement('canvas');
  c.width=Math.max(1,w);c.height=Math.max(1,h);
  return c;
}

// x runs right, y towards the viewer and z up.
export class Model{
  constructor(w,d,h){
    this.w=w;this.d=d;this.h=h;
    this.cells=new Array(w*d*h).fill(null);
  }
  get(x,y,z){
    return x<0||y<0||z<0||x>=this.w||y>=this.d||z>=this.h?null:this.cells[(z*this.d+y)*this.w+x];
  }
  set(x,y,z,c){
    if(x>=0&&y>=0&&z>=0&&x<this.w&&y<this.d&&z<this.h)this.cells[(z*this.d+y)*this.w+x]=c;
  }
  box(x,y,z,w,d,h,c){
    for(let k=z;k<z+h;k++)for(let j=y;j<y+d;j++)for(let i=x;i<x+w;i++)this.set(i,j,k,typeof c==='function'?c(i,j,k):c);
    return this;
  }
  ball(x,y,z,rx,ry,rz,c){
    for(let k=Math.floor(z-rz);k<=z+rz;k++)for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++){
      if(((i+.5-x)/rx)**2+((j+.5-y)/ry)**2+((k+.5-z)/rz)**2<=1)this.set(i,j,k,typeof c==='function'?c(i,j,k):c);
    }
    return this;
  }
  // Is anything between this cell and the sun, up and to the left?
  shaded(x,y,z){
    for(let i=1;i<14;i++)if(this.get(x-Math.round(i*.7),y-Math.round(i*.35),z+i))return true;
    return false;
  }
  // Only what is higher than `z`.
  above(z){
    if(!z)return this;
    const v=new Model(this.w,this.d,this.h-z);
    v.cells=this.cells.slice(z*this.w*this.d);
    return v;
  }
  // How it stands in the world: `r` is its radius in cells and `foot` the ground line, counted
  // from the back. `line` puts a dark line around its picture.
  cast(r,foot=this.d/2,line=false){return Object.assign(this,{r,foot,line});}
  picture(){return this.bake(this.r,this.foot,this.line);}
  // The same thing in blocks of two by two by two, for far away.
  half(){
    const v=new Model(Math.ceil(this.w/2),Math.ceil(this.d/2),Math.ceil(this.h/2));
    for(let z=0;z<v.h;z++)for(let y=0;y<v.d;y++)for(let x=0;x<v.w;x++){
      const sum=[0,0,0];
      let n=0;
      for(let i=0;i<8;i++){
        const c=this.get(2*x+(i&1),2*y+(i>>1&1),2*z+(i>>2));
        if(c){rgb(c).forEach((q,k)=>{sum[k]+=q;});n++;}
      }
      if(n>2)v.set(x,y,z,sum.map(q=>Math.round(q/n).toString(16).padStart(2,'0')).join(''));
    }
    return v;
  }
  // `foot` is the ground line in cells from the back. `r` is the model's radius.
  // `line` puts a dark line around the picture for good.
  bake(r,foot=this.d/2,line=false){
    const {w,d,h}=this,W=w*PX+4,H=d*TOP+h*FRONT+4;
    const data=new Uint8ClampedArray(W*H*4);
    const paint=(x,y,c,light)=>{
      const i=(y*W+x)*4;
      data[i]=c[0]*light;data[i+1]=c[1]*light;data[i+2]=c[2]*light+(light<1?(1-light)*26:0);data[i+3]=255;
    };
    for(let y=0;y<d;y++)for(let z=0;z<h;z++)for(let x=0;x<w;x++){
      const c=this.get(x,y,z);
      if(!c)continue;
      const col=rgb(c),left=2+x*PX,top=2+y*TOP+(h-1-z)*FRONT;
      if(!this.get(x,y,z+1)){
        const base=(this.shaded(x,y,z)?.8:1.08)*(.97+.06*noise(x,y,z));
        const back=this.get(x,y-1,z+1),side=this.get(x-1,y,z+1),right=this.get(x+1,y,z+1);
        const rim=!this.get(x,y-1,z),west=!this.get(x-1,y,z);
        for(let j=0;j<TOP;j++)for(let i=0;i<PX;i++){
          let l=base;
          if(back&&j<2)l*=.84;
          if(side&&i<2)l*=.86;
          if(right&&i>3)l*=.92;
          if(!j&&rim||!i&&west)l*=1.13;
          paint(left+i,top+j,col,l);
        }
      }
      if(!this.get(x,y+1,z)){
        const base=(this.shaded(x,y+1,z)?.7:.8)*(.97+.06*noise(x,z,y));
        const under=z===0||this.get(x,y+1,z-1);
        for(let j=0;j<FRONT;j++)for(let i=0;i<PX;i++){
          let l=base;
          if(under&&j===FRONT-1)l*=.8;
          if(i===PX-1&&!this.get(x+1,y,z))l*=.85;
          if(!i&&!this.get(x-1,y,z))l*=1.1;
          paint(left+i,top+TOP+j,col,l);
        }
      }
    }
    for(let n=line?2:0;n>0;n--){
      const edge=[];
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const i=(y*W+x)*4+3;
        if(!data[i]&&(x&&data[i-4]||x<W-1&&data[i+4]||y&&data[i-W*4]||y<H-1&&data[i+W*4]))edge.push(i-3);
      }
      for(const i of edge)data.set([42,16,64,255],i);
    }
    return sprite(W,H,data,r*PX,2+w*PX/2,2+foot*TOP+h*FRONT);
  }
}

// A sprite keeps half-size copies, so big art stays clean when it is far away.
export function sprite(w,h,data,r,ox,oy){
  const c=makeCanvas(w,h),ctx=c.getContext('2d'),img=ctx.createImageData(w,h);
  img.data.set(data);
  ctx.putImageData(img,0,0);
  return finish(c,r,ox,oy);
}
function finish(c,r,ox,oy){
  const s={w:c.width,h:c.height,r,ox,oy,mips:[c],flat:new Map()};
  for(let i=0;i<3&&c.width>12&&c.height>12;i++){
    const half=makeCanvas(Math.ceil(c.width/2),Math.ceil(c.height/2)),ctx=half.getContext('2d');
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(c,0,0,c.width/2,c.height/2);
    s.mips.push(c=half);
  }
  return s;
}
// The silhouette in one colour, for outlines and flashes.
function flat(s,level,color){
  const key=color+level;
  if(!s.flat.has(key)){
    const src=s.mips[level],c=makeCanvas(src.width,src.height),ctx=c.getContext('2d');
    ctx.drawImage(src,0,0);
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle=color;
    ctx.fillRect(0,0,c.width,c.height);
    s.flat.set(key,c);
  }
  return s.flat.get(key);
}
// The sprite with an outline of whole pixels. Widths are rounded to a few steps
// and only the latest are kept, so growing doesn't fill the memory.
const around=[[-1,0],[1,0],[0,-1],[0,1],[-.72,-.72],[.72,-.72],[-.72,.72],[.72,.72]];
const widths=[1,2,3,4,6,8,12];
function outlined(s,level,color,edge){
  const e=widths.find(w=>w>=edge-.4)||12,key='edge'+color+level+'/'+e;
  let c=s.flat.get(key);
  if(!c){
    const src=s.mips[level],shape=flat(s,level,color);
    c=makeCanvas(src.width+2*e,src.height+2*e);
    const ctx=c.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    for(const [dx,dy] of around)ctx.drawImage(shape,Math.round(e+dx*e),Math.round(e+dy*e));
    ctx.drawImage(src,e,e);
    c.edge=e;
    const old=[...s.flat.keys()].filter(k=>k.startsWith('edge'));
    if(old.length>5)s.flat.delete(old[0]);
    s.flat.set(key,c);
  }
  return c;
}
// Draw at (x, y) on the ground, with sx and sy canvas pixels per sprite pixel.
// A negative sx mirrors the picture. `edge` is the outline's width.
export function stamp(ctx,s,x,y,sx,sy=sx,color='',edge=0,edgeColor=''){
  const wide=Math.abs(sx),k=Math.max(wide,sy);
  let level=0;
  while(level<s.mips.length-1&&k*2**level<=.55)level++;
  const w=s.w*wide,h=s.h*sy,left=x-(sx<0?s.w-s.ox:s.ox)*wide,top=y-s.oy*sy;
  if(left>ctx.canvas.width||top>ctx.canvas.height||left+w<0||top+h<0)return;
  ctx.imageSmoothingEnabled=k*2**level<1;
  let img=color?flat(s,level,color):s.mips[level],ex=0,ey=0;
  if(edge){
    const src=s.mips[level];
    img=outlined(s,level,edgeColor,edge*src.width/w);
    ex=img.edge*w/src.width;ey=img.edge*h/src.height;
  }
  if(sx<0){
    ctx.setTransform(-1,0,0,1,left+w,top);
    ctx.drawImage(img,-ex,-ey,w+2*ex,h+2*ey);
    ctx.setTransform(1,0,0,1,0,0);
  }else ctx.drawImage(img,left-ex,top-ey,w+2*ex,h+2*ey);
}
