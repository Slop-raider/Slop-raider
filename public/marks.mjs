import {makeCanvas} from './voxels.mjs';

// Who can bite whom, told by shape first and by colour second: horned, round or square.
// `#` is the colour of the mark, `o` is dark, `w` is white and `~` is a drop of sweat.
const faces={
  teeth:[
    '#...........#',
    '##.........##',
    '#############',
    '#oo#######oo#',
    '##oo#####oo##',
    '#############',
    '#wwwowwwowww#',
    '#owooowooowo#',
    '#ooowooowooo#',
    '#oowwwowwwoo#',
    '.###########.'],
  scared:[
    '...#######..~',
    '..#########~~',
    '.#wwo###oww~~',
    '##www###www##',
    '##www###www##',
    '#############',
    '#############',
    '#####ooo#####',
    '.####ooo####.',
    '..###ooo###..',
    '...#######...'],
  flat:[
    '#############',
    '#############',
    '###oo###oo###',
    '###oo###oo###',
    '###oo###oo###',
    '#############',
    '#############',
    '##ooooooooo##',
    '##ooooooooo##',
    '#############',
    '#############']
};
const ink='#1c1530',colors={'#':'',o:ink,w:'#ffffff','~':'#7fd8f5'},baked=new Map();
export function mark(kind,color){
  if(!baked.has(kind)){
    const c=makeCanvas(15,14),ctx=c.getContext('2d'),dots=[];
    faces[kind].forEach((row,y)=>[...row].forEach((l,x)=>{if(l!=='.')dots.push([x+1,y+1,colors[l]||color]);}));
    ctx.fillStyle=ink;
    for(const [x,y] of dots)ctx.fillRect(x-1,y-1,3,4);
    for(const [x,y,c] of dots){ctx.fillStyle=c;ctx.fillRect(x,y,1,1);}
    baked.set(kind,c);
  }
  return baked.get(kind);
}
// A soap bubble in coarse pixels, like the slop itself. One picture in all sizes.
const N=30;
let soap;
export function bubble(ctx,x,y,r){
  if(!soap){
    soap=makeCanvas(N,N);
    const c=soap.getContext('2d');
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=i+.5-N/2,v=j+.5-N/2,d=Math.sqrt(u*u+v*v),shine=d>9.5&&d<12&&u<-1&&v<-1&&Math.abs(u-v)<9;
      if(d>N/2)continue;
      const rim=d>N/2-1.1;
      c.globalAlpha=rim||shine?1:d>N/2-2.1?.5:.14;
      c.fillStyle=shine?'#ffffff':rim?'#e4fbff':'#9fe8ff';
      c.fillRect(i,j,1,1);
    }
  }
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(soap,x-r,y-r,2*r,2*r);
}
// Slop that hits the glass from one side: thick at the edge, with lumps, drips and loose drops.
// The picture is LONG along that edge and DEEP into the screen, in coarse pixels.
export const LONG=52, DEEP=24;
const lumps=[[26,0,15],[15,1,9],[38,0,10],[21,11,6],[31,10,5],[7,0,5],[46,0,5]],drops=[[12,14,2.2],[27,20,2.6],[37,15,1.8],[19,20,1.3],[43,9,1.5]];
const splashes=new Map();
export function splash(side,[mid,lit]){
  const key=side+mid;
  if(!splashes.has(key)){
    const flat=side==='ahead'||side==='behind',c=makeCanvas(flat?LONG:DEEP,flat?DEEP:LONG),ctx=c.getContext('2d');
    const inside=(u,v,grow)=>v>=0&&[...lumps,...drops].some(([a,b,r])=>(u-a)**2+(v-b)**2<(r+grow)**2);
    for(let v=0;v<DEEP;v++)for(let u=0;u<LONG;u++){
      if(!inside(u+.5,v+.5,0))continue;
      const x=side==='right'?DEEP-1-v:flat?u:v,y=side==='behind'?DEEP-1-v:flat?v:u;
      // Dark where it ends, and a shine on every lump.
      const shine=lumps.some(([a,b,r])=>r>5&&(u+.5-a+r*.35)**2+(v+.5-b-r*.4)**2<(r*.2)**2);
      ctx.fillStyle=shine?'#ffffff':!inside(u+.5,v+.5,-1)?ink:!inside(u+.5,v+.5,-2.4)?lit:mid;
      ctx.fillRect(x,y,1,1);
    }
    splashes.set(key,c);
  }
  return splashes.get(key);
}
