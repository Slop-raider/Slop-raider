// One line, drawn around the axle, becomes a pair of legs: the line itself and the same line half a turn further.
export const REACH=1.9,LEAST=.72,INK=15,GRID=50;
const GAP=.17,MOST=120;

// Turns whatever came over the line into a short list of whole numbers, or nothing.
export function cleanLine(raw){
  if(!Array.isArray(raw)||raw.length<2||raw.length>2*MOST||raw.length%2||!raw.every(v=>Number.isInteger(v)&&Math.abs(v)<=1000))return null;
  const line=[];
  let ink=0;
  for(let i=0;i<raw.length;i+=2){
    let x=raw[i],y=raw[i+1];
    const far=Math.hypot(x,y),most=REACH*GRID;
    if(far>most){x=Math.round(x*most/far);y=Math.round(y*most/far);}
    const n=line.length;
    if(n){
      const step=Math.hypot(x-line[n-2],y-line[n-1])/GRID;
      if(!step)continue;
      ink+=step;
      if(ink>INK)break;
    }
    line.push(x,y);
  }
  return line;
}
export function legs(line){
  const pts=[];
  for(let i=0;i<line.length;i+=2)pts.push([line[i]/GRID,line[i+1]/GRID]);
  let far=0,near=Infinity,at=0;
  pts.forEach(([x,y])=>{far=Math.max(far,Math.hypot(x,y));});
  if(far<.05)pts.push([LEAST,0]),far=LEAST;
  // Too short to touch the ground: a bit bigger then.
  if(far<LEAST){for(const p of pts){p[0]*=LEAST/far;p[1]*=LEAST/far;}far=LEAST;}
  pts.forEach(([x,y],i)=>{const d=Math.hypot(x,y);if(d<near){near=d;at=i;}});
  // A line that misses the axle gets a spoke.
  const spoke=near>.12?[[0,0],pts[at]]:null,dots=[];
  const walk=list=>{
    let rest=0;
    if(list===pts)dots.push([...list[0],0,1]);
    for(let i=1;i<list.length;i++){
      const [ax,ay]=list[i-1],[bx,by]=list[i],d=Math.hypot(bx-ax,by-ay);
      if(!d)continue;
      let k=GAP-rest;
      for(;k<=d;k+=GAP)dots.push([ax+(bx-ax)*k/d,ay+(by-ay)*k/d,(bx-ax)/d,(by-ay)/d]);
      rest=d-(k-GAP);
    }
  };
  walk(pts);dots.push([...pts.at(-1),...(dots.at(-1).slice(2))]);
  if(spoke)walk(spoke);
  const n=dots.length,P=new Float64Array(n*8);
  dots.forEach(([x,y,tx,ty],i)=>{P.set([x,y,tx,ty],i*4);P.set([-x,-y,-tx,-ty],(n+i)*4);});
  return {line,pts,spoke,P,n:n*2,far};
}

// Lines that work, for hints, computer racers and tests. Size is how far they reach.
const curve=(n,f)=>{const out=[];for(let i=0;i<=n;i++)out.push(...f(i/n).map(v=>Math.round(v*GRID)));return out;};
export const LINES={
  wheel:(r=1.8)=>curve(28,k=>[Math.cos(k*6.283)*r,Math.sin(k*6.283)*r]),
  // Four arms in one go, always back through the axle.
  spikes:(r=1.85)=>[0,0,r,.25,.2,.2,-.25,r,-.2,.2,-r,-.25,-.2,-.2,.25,-r].map(v=>Math.round(v*GRID)),
  small:(r=.82)=>curve(18,k=>[Math.cos(k*6.283)*r,Math.sin(k*6.283)*r])
};
