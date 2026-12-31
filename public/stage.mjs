// Coordinates are shared between the stencil, the needle and the framed print.
// Each line starts with a point. Subsequent pairs are corners, quadruples
// are quadratic curves, and groups of six are cubic curves.
export const SECONDS = 45;
export const names = ['Anchor','Rose','Dolphin','Skull','Mom'];
const oval = (x,y,w,h=w) => [[x+w,y],[x+w,y+.552*h,x+.552*w,y+h,x,y+h],[x-.552*w,y+h,x-w,y+.552*h,x-w,y],[x-w,y-.552*h,x-.552*w,y-h,x,y-h],[x+.552*w,y-h,x+w,y-.552*h,x+w,y]];
const designs = [
  [
    oval(0,-95,30),oval(0,-95,11),
    [[-11,-67],[-11,-43],[-63,-43],[-63,-22],[-11,-22],[-11,84],[-50,79,-76,57,-86,30],[-65,32],[-111,-10],[-121,53],[-105,41],[-88,92,-52,106,-19,115],[0,132],[19,115],[52,106,88,92,105,41],[121,53],[111,-10],[65,32],[86,30],[76,57,50,79,11,84],[11,-22],[63,-22],[63,-43],[11,-43],[11,-67]]
  ],
  [
    [[-48,-86],[-41,-130,34,-139,55,-97],[102,-96,115,-43,84,-10],[88,32,28,63,0,38],[-46,65,-94,32,-87,-17],[-119,-51,-94,-90,-48,-86]],
    [[-48,-86],[-2,-100,56,-61,32,-28],[-1,11,-68,-37,-43,-62],[-25,-80,9,-59,4,-42],[-12,-35,-16,-48,-16,-48]],
    [[55,-97],[87,-52,52,10,0,38],[-55,10,-73,-36,-48,-86]],
    [[-85,-21],[-72,-6,-45,-6]],[[84,-10],[69,-3,44,-4]],
    [[0,39],[3,80,-13,102,-28,131]],
    [[-2,88],[34,27,83,60,117,29],[102,103,54,130,-2,88], [56,81,79,65]],
    [[-3,93],[-61,123,-94,89,-118,37],[-83,57,-26,30,-3,93],[-48,78,-71,69]]
  ],
  [
    [[-97,4],[-87,-40,-41,-81,1,-77],[28,-111,69,-103,84,-91],[56,-84,55,-70,60,-62],[115,-28,122,40,87,87],[108,82,130,101,132,120],[100,119,79,112,72,103],[52,114,23,111,8,105],[19,87,42,76,59,80],[80,40,49,6,9,13],[-4,39,-39,50,-59,44],[-48,35,-39,20,-42,11],[-64,25,-105,43,-132,28],[-146,12,-114,7,-97,4]],
    [[-117,32],[-42,-6,57,-67,82,48],[84,69,72,91,72,102]],oval(-65,-11,6),
    [[-124,-41],[-159,-86,-99,-78,-124,-41]],[[-102,-65],[-108,-118,-46,-115,-102,-65]]
  ],
  [
    [[-63,38],[-129,-13,-101,-126,0,-126],[101,-126,129,-13,63,38],[76,72,45,73],[42,108],[20,108],[15,120],[-15,120],[-20,108],[-42,108],[-45,73],[-76,72,-63,38]],
    [[-20,108],[-20,79]],[[20,108],[20,79]],[[0,120],[0,85]],
    [[-17,52],[0,19],[17,52],[0,44],[-17,52]],
    [[-16,-11],[-75,-77,-85,8,-51,18],[-29,24,-14,9,-16,-11]],
    [[16,-11],[75,-77,85,8,51,18],[29,24,14,9,16,-11]],[[15,-122],[-5,-89],[18,-88],[-3,-57]]
  ],
  [
    [[-104,-46],[-115,-108,-48,-145,0,-84],[48,-145,115,-108,104,-46]],
    [[-96,42],[-70,76,-26,97,0,128],[26,97,70,76,96,42]],
    [[-125,48],[-125,-41],[0,-65,125,-41],[125,48],[0,25,-125,48]],
    [[-96,21],[-96,-21],[-75,6],[-54,-26],[-54,16]],oval(0,-6,21,24),
    [[54,16],[54,-26],[75,6],[96,-21],[96,21]]
  ]
];

function flatten(parts) {
  const out = [];
  let x,y;
  for (const p of parts) {
    const [a,b,c,d,e,f] = p;
    const steps = p.length===2 ? 1 : 24;
    for(let i=1;i<=steps;i++){
      const t=i/steps,u=1-t;
      if (p.length===2) out.push(a,b);
      else if (p.length===4) out.push(u*u*x+2*t*u*a+t*t*c,u*u*y+2*t*u*b+t*t*d);
      else out.push(u*u*u*x+3*u*u*t*a+3*u*t*t*c+t*t*t*e,u*u*u*y+3*u*u*t*b+3*u*t*t*d+t*t*t*f);
    }
    [x,y]=p.slice(-2);
  }
  return out;
}
export const templates=designs.map(d=>d.map(flatten));
export const MAX_POINTS=4300, X=222, Y=140;
export function valid(lines) {
  let n=0,distance=0;
  return Array.isArray(lines) && lines.length<=400 && lines.every(l=>Array.isArray(l) && l.length>=2 &&
    !(l.length%2) && (n+=l.length/2)<=MAX_POINTS && l.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(i%2?Y:X)&&
      (i<2 || (distance+=Math.abs(v-l[i-2]))<=36000)));
}

// A distance lookup for each ink sample and a bit for each bit of stencil.
// Repeatedly drawing on one good spot never advances coverage.
function walk(line, visit) {
  visit(line[0],line[1],0);
  for(let i=2;i<line.length;i+=2){
    const x=line[i-2],y=line[i-1],dx=line[i]-x,dy=line[i+1]-y;
    const len=Math.hypot(dx,dy),n=Math.ceil(len/3);
    for(let k=1;k<=n;k++) visit(x+dx*k/n,y+dy*k/n,len/n);
  }
}
const grids=[];
function grid(id){
  const cells=new Map(), samples=[];
  for(const l of templates[id])walk(l,(x,y)=>{
    const key=Math.floor(x/16)+64*Math.floor(y/16);
    if(!cells.has(key)) cells.set(key,[]);
    cells.get(key).push([x,y,samples.length]);
    samples.push(0);
  });
  return {cells, samples};
}
export function judge(id,lines){
  const {cells,samples}=grids[id]??=grid(id);
  const hits=samples.slice();
  let length=0,miss=0,hit=0;
  for(const line of lines) walk(line,(x,y,dl)=>{
    const key=Math.floor(x/16)+64*Math.floor(y/16);
    let best=256;
    for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
      const pts=cells.get(key+k*64+j);
      if(!pts)continue;
      for(const [a,b,i] of pts){
        const d=(a-x)**2+(b-y)**2;
        if(d<=100&&!hits[i]){hits[i]=1;hit++;}
        if(d<best)best=d;
      }
    }
    length+=dl||4;
    miss+=(dl||4)*Math.min(1,Math.max(0,(Math.sqrt(best)-6)/9));
  });
  const clean=length ? (1-miss/length) : 0;
  const coverage=hit/hits.length;
  return {coverage:Math.round(coverage*100),clean:Math.round(clean*100),score:Math.round(100*coverage*clean),length:Math.round(length)};
}

// A little variation with each ride. Time is in seconds from boarding.
export function route(seed){
  let r=seed;
  const random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  return ['joint','curve','joint','tunnel','coffee','joint','curve','tunnel','brake','joint','joint'].map((type,i)=>({
    type:type==='coffee'&&random()<.45?'conductor':type,at:[4,7,12,15,20,23,26,31,36,39,43][i]+random()*.7,
    duration:({joint:.62,curve:3.3,coffee:1.55,brake:1.1,tunnel:3})[type],
    dir:random()<.5?-1:1
  }));
}
export function ride(events,time){
  const event=events.find(e=>time>=e.at-.75 && time<e.at+e.duration);
  const state={dx:0,dy:0,tilt:0,shake:0,event,phase:0,warn:false,dark:false};
  if(!event)return state;
  const {type,dir,at,duration}=event;
  const p=state.phase=(time-at)/duration;
  if(p<0){state.warn=true;return state;}
  const wave=Math.sin(p*Math.PI);
  if(type==='curve'){
    state.tilt=dir*.085*wave;
    state.dx=dir*52*wave;
    state.dy=10*wave;
  }else if(type==='joint'){
    state.dx=dir*56*Math.sin(10*p)*(1-p)**2;
    state.dy=-22*Math.sin(15*p)*(1-p)**2;
    state.shake=state.dy*.6;
  }else if(type==='brake'){
    state.dy=-76*Math.sin(5*p)*(1-p);
    state.shake=state.dy*.35;
    state.tilt=.04*wave;
  }else if(type==='tunnel')state.dark=true;
  return state;
}
