import {makeCanvas,mix,noise} from './voxels.mjs';

// Path, light grass, grass and deep grass, then two flowers.
const themes=[
  ['d9b877','7cc65a','62b14f','4d9c4c','fff3a0','ff8f8f'],
  ['8d5a4c','e0a65a','d08e4c','b87544','ffe07a','ff5f45'],
  ['8f86b8','5b6fb0','4d5f9f','414f8c','ffb0e8','8ff2ff'],
  ['f2dcb0','8fdcc0','76cdb2','5fb9a4','ffffff','ffa0c8']
].map(list=>list.map(c=>'#'+c));
const shade=(c,t)=>'#'+mix(c.slice(1),'1c1530',t);
const CELLS=12, CW=10, CH=8;

const smooth=t=>t*t*(3-2*t);
function field(x,y,seed){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  const a=noise(i,j,seed),b=noise(i+1,j,seed),c=noise(i,j+1,seed),d=noise(i+1,j+1,seed);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
}
const waves=[9,34,120,420,1500];
export class Ground{
  constructor(theme,seed){
    this.colors=themes[theme];
    this.seed=seed%9973;
    this.tiles=new Map();
  }
  // Land has detail at every scale, but never finer than a few cells.
  kind(x,y,cell){
    let sum=0,weight=0;
    waves.forEach((w,i)=>{
      const k=Math.max(0,Math.min(1,(w/cell-2)/3));
      if(k){sum+=k*(field(x/w,y/w,this.seed+i)-.5);weight+=k*k;}
    });
    const h=sum/Math.sqrt(weight||1);
    return h<-.21?0:h<-.03?1:h<.17?2:3;
  }
  tile(level,tx,ty){
    const key=level+'/'+tx+'/'+ty;
    let c=this.tiles.get(key);
    if(c)return c;
    if(this.tiles.size>150)for(const old of [...this.tiles.keys()].slice(0,60))this.tiles.delete(old);
    c=makeCanvas(CELLS*CW,CELLS*CH);
    const ctx=c.getContext('2d'),cell=2**level,{colors}=this;
    const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
    const at=(i,j)=>this.kind((tx*CELLS+i+.5)*cell,(ty*CELLS+j+.5)*cell,cell);
    let above=Array.from({length:CELLS},(_,i)=>at(i,-1));
    for(let j=0;j<CELLS;j++){
      const row=Array.from({length:CELLS},(_,i)=>at(i,j));
      for(let i=0;i<CELLS;i++){
        const k=row[i],x=i*CW,y=j*CH,luck=noise(tx*CELLS+i,ty*CELLS+j,level+40);
        rect(x,y,CW,CH,luck<.3?shade(colors[k],.05):colors[k]);
        if(!k&&above[i]){
          // Grass stands one step above the path.
          rect(x,y,CW,3,shade(colors[0],.42));
          rect(x,y,CW,1,shade(colors[above[i]],.35));
        }else if(k&&!above[i])rect(x,y,CW,1,mixUp(colors[k]));
        if(k&&luck>.9){
          const blade=k===3?mixUp(colors[3]):shade(colors[k],.22);
          rect(x+2,y+3,1,3,blade);rect(x+4,y+1,1,5,blade);rect(x+6,y+3,1,3,blade);
        }else if(k&&luck>.875){
          const flower=colors[luck>.888?4:5];
          rect(x+4,y+2,3,3,flower);rect(x+5,y+3,1,1,'#ffffff');rect(x+5,y+5,1,2,shade(colors[k],.35));
        }else if(!k&&luck>.9){
          rect(x+3,y+3,4,3,shade(colors[0],.3));rect(x+3,y+2,4,2,mixUp(colors[0]));
        }
      }
      above=row;
    }
    this.tiles.set(key,c);
    return c;
  }
  layer(ctx,level,camX,camY,z,midX,midY){
    const span=CELLS*2**level,{width,height}=ctx.canvas;
    const left=camX-midX/z,top=camY-midY/(z*.8);
    ctx.imageSmoothingEnabled=false;
    for(let ty=Math.floor(top/span);ty*span<top+height/(z*.8);ty++){
      for(let tx=Math.floor(left/span);tx*span<left+width/z;tx++){
        const x=Math.round((tx*span-left)*z),y=Math.round((ty*span-top)*z*.8);
        ctx.drawImage(this.tile(level,tx,ty),x,y,Math.round(((tx+1)*span-left)*z)-x,Math.round(((ty+1)*span-top)*z*.8)-y);
      }
    }
  }
  // Blocks double in size as the view zooms out, one level melting into the next.
  draw(ctx,camX,camY,z,midX,midY){
    const want=Math.min(ctx.canvas.width,ctx.canvas.height)/30;
    const exact=Math.log2(want*2/z),level=Math.floor(exact),blend=(exact-level-.6)/.4;
    this.layer(ctx,level,camX,camY,z,midX,midY);
    if(blend>0){
      ctx.globalAlpha=blend;
      this.layer(ctx,level+1,camX,camY,z,midX,midY);
      ctx.globalAlpha=1;
    }
  }
}
const mixUp=c=>'#'+mix(c.slice(1),'ffffe0',.28);
