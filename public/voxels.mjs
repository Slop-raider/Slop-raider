import {Art,blend,color,ink} from './pixels.mjs';

// Each slice is a 32 x 32 x 1 plane. +Z goes away from the viewer.
// A zero cell is air. The other cells store the colour of the front face.
export const SIZE=32;
const lighting=new Map();
function light(c){
  if(!lighting.has(c))lighting.set(c,{
    top:blend(c,'fffcdc',.36),
    side:blend(c,'141134',.45)
  });
  return lighting.get(c);
}
export class Voxels {
  layers=[];
  box(x,y,z,w,h,d,c){
    if(x<0||y<0||z<0||x+w>SIZE||y+h>SIZE)throw RangeError('Outside voxel slice');
    c=color(c);
    for(let k=z;k<z+d;k++){
      const layer=this.layers[k]??=new Uint32Array(SIZE*SIZE);
      for(let j=y;j<y+h;j++)layer.fill(c,j*SIZE+x,j*SIZE+x+w);
    }
    return this;
  }
  // Rasterize far to near. Share rounded cell boundaries at fractional scales.
  // Only the three camera-facing surfaces adjacent to air need painting.
  project(scale=1,{dx=.5,dy=.375,outline=0}={}){
    const depth=this.layers.length;
    const sx=z=>Math.round(z*scale*dx),sy=z=>Math.round(z*scale*dy);
    const left=sx(depth)+outline,top=sy(depth)+outline;
    const edge=Array.from({length:SIZE+1},(_,i)=>Math.round(i*scale));
    const a=new Art(left+edge[SIZE]+outline,top+edge[SIZE]+outline);
    for(let z=depth-1;z>=0;z--){
      const layer=this.layers[z];
      if(!layer)continue;
      const front=this.layers[z-1];
      const ox=left-sx(z),oy=top-sy(z);
      const run=sx(z+1)-sx(z),rise=sy(z+1)-sy(z);
      for(let i=0;i<layer.length;i++){
        const c=layer[i];
        if(!c)continue;
        const u=i%SIZE,v=i>>5,x=ox+edge[u],y=oy+edge[v];
        const w=edge[u+1]-edge[u],h=edge[v+1]-edge[v];
        if(run&&(!u||!layer[i-1])){
          for(let k=1;k<=run;k++){
            a.rect(x-k,y-Math.round((k-.5)*rise/run),1,h,light(c).side);
          }
        }
        if(rise&&!layer[i-SIZE]){
          for(let k=1;k<=rise;k++){
            a.rect(x-Math.round((k-.5)*run/rise),y-k,w,1,light(c).top);
          }
        }
        if(!front?.[i])a.rect(x,y,w,h,c);
      }
    }
    if(outline){
      const mask=a.data.slice();
      for(let i=0;i<mask.length;i++)if(mask[i]){
        for(let d=1;d<=outline;d++){
          for(const j of [i+d,i-d,i+d*a.w,i-d*a.w])if(!mask[j])a.data[j]=color(ink);
        }
      }
    }
    return {a,left,top};
  }
}

// Position by the origin of the front slice. Mirror about that origin to
// turn a sprite without changing its anchor or its gameplay coordinates.
export function stamp(dst,view,x,y,face=1){
  const {a,left,top}=view;
  if(face===1)return dst.blit(a,x-left,y-top);
  if(!view.mirror){
    const m=view.mirror=new Art(a.w,a.h);
    for(let j=0;j<a.h;j++)for(let i=0;i<a.w;i++)m.data[j*a.w+i]=a.data[(j+1)*a.w-i-1];
  }
  dst.blit(view.mirror,x+left-a.w,y-top);
}

// Small, loose chunks of terrain and sparks use the same oblique projection.
export function cube(a,x,y,w,c){
  const {top,side}=light(c);
  const d=Math.ceil(w/2);
  for(let i=d;i>0;i--){
    a.rect(x-i,y-i,w,1,top);
    a.rect(x-i,y-i+1,1,w,side);
  }
  a.rect(x,y,w,w,c);
}
