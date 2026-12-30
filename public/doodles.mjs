// What people draw on the paper: strokes of crayon in a square of 100 by 100, y down.
export const CRAYONS=['#2b2d42','#e63946','#ff8c1a','#ffc917','#2fae5b','#2f86e0','#8b4fd8','#ff6fae','#8a5a36'];
export const STROKES=40,POINTS=600;

export function cleanDoodle(raw){
  const strokes=raw?.s;
  if(!Array.isArray(strokes)||!strokes.length||strokes.length>STROKES)return null;
  let left=POINTS;
  const s=[];
  for(const k of strokes){
    if(!Array.isArray(k)||k.length<3||k.length%2!==1||!k.every(Number.isInteger)||k[0]<0||k[0]>=CRAYONS.length)return null;
    left-=(k.length-1)/2;
    if(left<0||k.some((v,i)=>i&&(v<0||v>100)))return null;
    s.push(k.slice());
  }
  return {s};
}
// Where it is on the paper, where the eyes go and which crayon was used most.
export function measure({s}){
  let x0=100,y0=100,x1=0,y1=0,sum=0,mx=0;
  const ink=CRAYONS.map(()=>0);
  for(const k of s)for(let i=1;i<k.length;i+=2){
    const x=k[i],y=k[i+1],d=i>1?Math.hypot(x-k[i-2],y-k[i-1]):1;
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    ink[k[0]]+=d;sum+=d;mx+=x*d;
  }
  const size=Math.max(14,x1-x0,y1-y0);
  // The eyes sit in the upper half, over the middle of the ink at that height.
  const ey=y0+(y1-y0)*.34;
  let a=100,b=0;
  for(const k of s)for(let i=1;i<k.length;i+=2)if(Math.abs(k[i+1]-ey)<size*.14){a=Math.min(a,k[i]);b=Math.max(b,k[i]);}
  return {x0,y0,x1,y1,size,cx:(x0+x1)/2,cy:(y0+y1)/2,ex:a<=b?(a+b)/2:mx/sum,ey,main:ink.indexOf(Math.max(...ink))};
}

const ring=(c,x,y,rx,ry=rx,from=0,to=1,n=18)=>{const k=[c];for(let i=0;i<=n;i++){const a=(from+(to-from)*i/n)*6.2832;k.push(Math.round(x+Math.cos(a)*rx),Math.round(y+Math.sin(a)*ry));}return k;};
// Scribbles the inside of an oval, the way everybody does with a crayon.
const shade=(c,x,y,rx,ry,n=9)=>{const k=[c];for(let i=0;i<=n;i++){const v=i/n*1.7-.85,w=Math.sqrt(1-v*v)*rx*.88*(i%2?1:-1);k.push(Math.round(x+w),Math.round(y+v*ry));}return k;};
export const SAMPLES=[
  ['POTATO',[shade(8,50,52,36,27,11),ring(0,50,52,40,30),[0,38,66,46,72,56,72,64,66],[0,24,50,26,51],[0,72,40,74,41]]],
  ['CAT',[shade(2,50,56,30,28),ring(0,50,56,34,32),[0,20,42,18,12,38,26],[0,62,26,82,12,80,42],[7,46,62,54,62,50,67,46,62],[0,20,60,4,56],[0,20,66,4,70],[0,80,60,96,56],[0,80,66,96,70]]],
  ['FISH',[shade(5,44,50,32,22),ring(0,44,50,36,25),[0,78,46,96,28,92,50,96,74,78,56],[5,44,24,56,10,64,30],[0,10,56,20,60,28,56]]],
  ['HOUSE',[[1,16,46,50,12,84,46,16,46],[1,30,40,68,36],[1,38,30,60,30],[0,22,48,22,92,78,92,78,48],[8,44,92,44,68,58,68,58,92],[3,26,56,74,60,28,64,72,66],[0,68,28,68,10,76,10,76,36]]],
  ['CACTUS',[[4,42,94,40,30,50,14,60,30,58,94,42,94],[4,48,24,48,90],[4,54,30,54,90],[4,40,60,18,58,16,36],[4,60,50,82,48,84,28],[7,44,14,50,6,56,14],[8,30,95,70,95]]],
  ['ROCKET',[[0,34,78,30,40,50,8,70,40,66,78,34,78],shade(6,50,54,18,24),[1,32,56,14,86,34,78],[1,68,56,86,86,66,78],[2,40,80,44,96,50,84,56,96,60,80]]],
  ['SNAIL',[ring(6,56,46,32,32),ring(6,56,46,22,22),ring(6,56,46,11,11),[8,92,82,20,82,12,62,12,40],[8,24,82,24,58,14,44],[8,12,40,6,26],[8,14,40,22,26]]],
  ['TEAPOT',[shade(7,48,58,28,22),ring(0,48,58,32,26),[0,30,36,66,36],ring(0,48,28,6,6),[0,78,50,94,34],[0,78,66,98,36],ring(0,18,56,14,14,.2,.8)]],
  ['CLOUD',[[5,18,70,8,58,14,44,28,42,34,24,54,20,68,34,84,36,94,52,84,68,18,70],[5,26,58,76,56],[5,34,48,70,46],[5,42,36,58,34],[3,46,74,40,86,52,84,46,98]]]
].map(([name,s])=>({name,d:cleanDoodle({s})}));
