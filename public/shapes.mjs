// Forty simple silhouettes, a fast rotation/mirror/wobble-invariant shape matcher,
// honest potato varieties, and duckling banter. Pure logic (runs on server and browser).
export const SHAPE_MIN_CELLS=40; // Tiny loops are skipped so it stays a surprise.
export const SHAPE_STAY=90;      // 3 seconds at 30 Hz.
const M=32,GRID=20;

// Forty distinct, iconic silhouettes. Every polygon is closed (CCW or CW; normalized at load).
// Hints are intentionally vague riddles for empty sketchbook pages — never instructions.
export const SHAPES=[
  {id:'fish',name:'fish',a:'a',hint:'it swims',
    pts:[[1,0],[.62,.42],[.12,.52],[-.3,.32],[-.54,.2],[-.96,.52],[-.8,0],[-.96,-.52],[-.54,-.2],[-.3,-.32],[.12,-.52],[.62,-.42]],
    quips:['Needs chips.','That\'s a tiny shark.','Looks slippery.']},
  {id:'boot',name:'boot',a:'a',hint:'you stomp in it',
    pts:[[-.42,-.95],[.1,-.95],[.1,.18],[.88,.25],[.98,.62],[.82,.9],[-.48,.9],[-.54,.2]],
    quips:['No, that\'s grandpa\'s shoe.','Wrong foot!','Muddy one.']},
  {id:'heart',name:'heart',a:'a',hint:'it beats',
    pts:[[0,-.42],[.32,-.86],[.78,-.82],[.98,-.38],[.82,.16],[.38,.62],[0,.98],[-.38,.62],[-.82,.16],[-.98,-.38],[-.78,-.82],[-.32,-.86]],
    quips:['Aww, for me?','Upside-down turnip.','Two bumps and a point!']},
  {id:'banana',name:'banana',a:'a',hint:'monkeys love it',
    pts:[[-.88,-.65],[-.45,-.36],[.08,-.12],[.58,-.05],[.95,-.26],[.78,.28],[.32,.62],[-.24,.64],[-.72,.34],[-.98,-.22]],
    quips:['A slippery smile.','Definitely a boomerang.','Peel it first!']},
  {id:'whale',name:'whale',a:'a',hint:'spouts at sea',
    pts:[[.96,.48],[.98,-.24],[.68,-.66],[.1,-.62],[-.34,-.28],[-.58,.02],[-.76,-.36],[-1,-.56],[-.82,-.02],[-1,.22],[-.66,.26],[-.32,.48],[.34,.54]],
    quips:['Needs a bigger ocean.','That\'s a fat fish.','Splashy friend!']},
  {id:'duck',name:'duck',a:'a',hint:'quacks behind you',
    pts:[[.96,-.42],[.58,-.5],[.46,-.84],[.1,-.88],[-.1,-.6],[-.06,-.24],[-.66,-.2],[-.96,-.42],[-.84,.18],[-.44,.6],[.26,.62],[.62,.3],[.58,-.18],[.94,-.26]],
    quips:['Hey, that\'s me!','No, that\'s my cousin.','Best shape ever!']},
  {id:'teapot',name:'teapot',a:'a',hint:'grandma pours it',
    pts:[[-.16,-.92],[.16,-.92],[.22,-.6],[.54,-.48],[1,-.8],[1,-.38],[.66,.02],[.58,.62],[.24,.84],[-.32,.84],[-.66,.52],[-1,.22],[-.96,-.42],[-.58,-.52],[-.22,-.6]],
    quips:['Two sugars please.','Looks like a trophy.','Careful, it\'s hot!']},
  {id:'ghost',name:'ghost',a:'a',hint:'says boo at night',
    pts:[[0,-.96],[.54,-.82],[.76,-.3],[.74,.74],[.46,.42],[.2,.82],[0,.46],[-.2,.82],[-.46,.42],[-.74,.74],[-.76,-.3],[-.54,-.82]],
    quips:['Spoooky!','Looks like a jellyfish.','Bed sheet with legs.']},
  {id:'sock',name:'sock',a:'a',hint:'keeps one foot warm',
    pts:[[-.34,-.95],[.22,-.95],[.22,.02],[.82,.34],[.92,.68],[.64,.92],[.02,.76],[-.48,.38],[-.42,-.32]],
    quips:['No, that\'s grandpa.','Where is the other one?','Smells a bit funny.']},
  {id:'rabbit',name:'rabbit',a:'a',hint:'two long ears',
    pts:[[-.36,-.98],[-.12,-.95],[-.08,-.3],[.12,-.3],[.24,-.98],[.48,-.94],[.42,-.24],[.74,.14],[.72,.68],[.34,.94],[-.38,.94],[-.76,.62],[-.72,.1],[-.42,-.24]],
    quips:['Long ears!','Victory fingers!','Needs a carrot.']},
  {id:'star',name:'star',a:'a',hint:'twinkles up high',
    pts:[[0,-.98],[.24,-.3],[.95,-.3],[.38,.12],[.6,.84],[0,.42],[-.6,.84],[-.38,.12],[-.95,-.3],[-.24,-.3]],
    quips:['Shiny!','That\'s a starfish.','Five pointy bits!']},
  {id:'moon',name:'moon',a:'a',hint:'glows in the dark',
    pts:[[.42,-.92],[-.18,-.82],[-.68,-.42],[-.82,.14],[-.56,.7],[0,.95],[.58,.86],[.1,.68],[-.22,.28],[-.22,-.28],[.08,-.68]],
    quips:['Half a melon!','Looks like a croissant.','Bedtime already?']},
  {id:'mushroom',name:'mushroom',a:'a',hint:'grows in the shade',
    pts:[[0,-.92],[.66,-.76],[.98,-.22],[.82,.08],[.32,.08],[.38,.86],[0,.94],[-.38,.86],[-.32,.08],[-.82,.08],[-.98,-.22],[-.66,-.76]],
    quips:['Don\'t eat that one.','A tiny umbrella!','Cozy toadstool.']},
  {id:'cactus',name:'cactus',a:'a',hint:'don\'t hug it',
    pts:[[-.22,-.94],[.22,-.94],[.26,-.28],[.54,-.28],[.54,-.66],[.86,-.66],[.86,.06],[.26,.06],[.28,.94],[-.28,.94],[-.26,.22],[-.86,.22],[-.86,-.48],[-.54,-.48],[-.54,-.08],[-.26,-.08]],
    quips:['Ouch! Prickly!','Hands up!','Needs desert sand.']},
  {id:'crown',name:'crown',a:'a',hint:'the King wears it',
    pts:[[-.92,-.54],[-.46,.04],[0,-.78],[.46,.04],[.92,-.54],[.82,.72],[-.82,.72]],
    quips:['Don\'t tell the King!','Three pointy mountains.','Very fancy!']},
  {id:'key',name:'key',a:'a',hint:'opens a secret',
    pts:[[-.98,-.24],[-.74,-.54],[-.34,-.52],[-.12,-.22],[.96,-.22],[.96,.18],[.74,.18],[.74,.52],[.52,.52],[.52,.18],[.32,.18],[.32,.44],[.12,.44],[.12,.18],[-.12,.18],[-.34,.52],[-.74,.54],[-.98,.24]],
    quips:['What does it open?','Looks like a toothbrush.','Shiny lock-picker!']},
  {id:'guitar',name:'guitar',a:'a',hint:'strum the strings',
    pts:[[-.12,-.98],[.12,-.98],[.12,-.24],[.54,-.16],[.62,.16],[.42,.3],[.72,.58],[.54,.94],[0,.98],[-.54,.94],[-.72,.58],[-.42,.3],[-.62,.16],[-.54,-.16],[-.12,-.24]],
    quips:['Play a duck song!','That\'s a big spoon.','Rock and roll!']},
  {id:'car',name:'car',a:'a',hint:'honks on the road',
    pts:[[-.98,.02],[-.62,-.06],[-.42,-.68],[.34,-.68],[.58,-.06],[.98,.04],[.98,.52],[.7,.52],[.56,.78],[.3,.78],[.18,.52],[-.22,.52],[-.34,.78],[-.6,.78],[-.74,.52],[-.98,.52]],
    quips:['Beep beep!','Looks like a fancy hat.','Where are the snacks?']},
  {id:'rocket',name:'rocket',a:'a',hint:'blasts to the stars',
    pts:[[0,-1],[.34,-.52],[.4,.22],[.82,.64],[.4,.68],[.22,.94],[-.22,.94],[-.4,.68],[-.82,.64],[-.4,.22],[-.34,-.52]],
    quips:['To the moon!','That\'s a pointy squid.','Three, two, one!']},
  {id:'lightning',name:'lightning',a:'a',hint:'flashes in a storm',
    pts:[[.24,-.98],[-.58,.08],[-.04,.08],[-.36,.98],[.6,-.12],[.06,-.12]],
    quips:['Zap!','Careful with the feathers!','Fastest doodle ever.']},
  {id:'anchor',name:'anchor',a:'an',hint:'drops to the seabed',
    pts:[[0,-.98],[.26,-.76],[.14,-.46],[.52,-.46],[.52,-.26],[.14,-.26],[.14,.58],[.56,.42],[.76,.08],[.96,.44],[.54,.84],[0,.98],[-.54,.84],[-.96,.44],[-.76,.08],[-.56,.42],[-.14,.58],[-.14,-.26],[-.52,-.26],[-.52,-.46],[-.14,-.46],[-.26,-.76]],
    quips:['Ahoy!','Heavy drawing!','Looks like a smiley cross.']},
  {id:'butterfly',name:'butterfly',a:'a',hint:'flutters on flowers',
    pts:[[0,-.42],[.42,-.92],[.96,-.68],[.88,-.06],[.42,.08],[.84,.36],[.66,.86],[.14,.68],[0,.36],[-.14,.68],[-.66,.86],[-.84,.36],[-.42,.08],[-.88,-.06],[-.96,-.68],[-.42,-.92]],
    quips:['A bow tie!','Pretty wings!','Don\'t fly away!']},
  {id:'snail',name:'snail',a:'a',hint:'slow and steady',
    pts:[[.96,.42],[.82,-.12],[.96,-.46],[.74,-.46],[.66,-.04],[.4,.08],[.34,-.48],[-.18,-.74],[-.74,-.52],[-.96,.04],[-.84,.58],[.74,.62]],
    quips:['Takes its time!','Nice portable house.','Faster than me?']},
  {id:'turtle',name:'turtle',a:'a',hint:'carries its shell',
    pts:[[.98,-.06],[.72,-.22],[.54,-.06],[.38,-.52],[-.18,-.58],[-.62,-.3],[-.74,.08],[-.98,.18],[-.68,.32],[-.54,.64],[-.26,.64],[-.2,.34],[.22,.34],[.28,.64],[.56,.64],[.62,.28],[.86,.18]],
    quips:['A walking helmet!','Cool shell!','Looks like a crab\'s friend.']},
  {id:'cat',name:'cat',a:'a',hint:'purrs in your lap',
    pts:[[-.72,-.92],[-.28,-.46],[.28,-.46],[.72,-.92],[.84,-.16],[.76,.56],[.36,.88],[-.36,.88],[-.76,.56],[-.84,-.16]],
    quips:['Meow!','Wait, is it an owl?','Keep it away from us!']},
  {id:'dog',name:'dog',a:'a',hint:'wags when happy',
    pts:[[.96,-.12],[.64,-.36],[.46,-.74],[.18,-.68],[.14,-.28],[-.56,-.22],[-.94,-.54],[-.82,-.02],[-.76,.76],[-.42,.76],[-.36,.3],[.24,.3],[.3,.76],[.64,.76],[.64,.16],[.94,.16]],
    quips:['Woof!','Good boy!','Is that a horse?']},
  {id:'bird',name:'bird',a:'a',hint:'sings in a tree',
    pts:[[.98,-.24],[.58,-.46],[.18,-.38],[-.12,-.94],[-.46,-.54],[-.34,-.18],[-.96,.12],[-.56,.44],[.18,.48],[.66,.12]],
    quips:['A flying cousin!','Looks like a plane.','Tweet tweet!']},
  {id:'shark',name:'shark',a:'a',hint:'a fin in the waves',
    pts:[[.98,.08],[.54,-.28],[.12,-.32],[-.08,-.94],[-.38,-.28],[-.66,-.16],[-.98,-.54],[-.82,.04],[-.94,.46],[-.6,.18],[-.14,.42],[.54,.38]],
    quips:['Swim faster!!','Just a pointy fish.','Big teeth!']},
  {id:'octopus',name:'octopus',a:'an',hint:'too many arms',
    pts:[[0,-.94],[.58,-.74],[.68,-.14],[.98,.26],[.74,.52],[.44,.16],[.52,.84],[.22,.84],[.08,.22],[-.08,.22],[-.22,.84],[-.52,.84],[-.44,.16],[-.74,.52],[-.98,.26],[-.68,-.14],[-.58,-.74]],
    quips:['Count the legs!','A wiggly spider.','Extra huggy!']},
  {id:'tree',name:'tree',a:'a',hint:'gives cool shade',
    pts:[[0,-.98],[.56,-.78],[.88,-.34],[.74,.14],[.26,.22],[.28,.96],[-.28,.96],[-.26,.22],[-.74,.14],[-.88,-.34],[-.56,-.78]],
    quips:['Broccoli!!','Very leafy.','Good for picnics.']},
  {id:'cloud',name:'cloud',a:'a',hint:'drifts in the sky',
    pts:[[-.92,.56],[-1,.08],[-.76,-.34],[-.46,-.26],[-.34,-.8],[.16,-.84],[.4,-.36],[.72,-.46],[1,-.02],[.9,.56],[.46,.34],[0,.62],[-.46,.34]],
    quips:['Looks like a sheep.','Fluffy!','Is it gonna rain?']},
  {id:'umbrella',name:'umbrella',a:'an',hint:'keeps rain away',
    pts:[[0,-.96],[.66,-.74],[.98,-.18],[.12,-.18],[.12,.72],[-.12,.96],[-.46,.82],[-.32,.62],[-.1,.7],[-.12,-.18],[-.98,-.18],[-.66,-.74]],
    quips:['Where\'s the rain?','A fancy mushroom!','Mary Duckpins!']},
  {id:'carrot',name:'carrot',a:'a',hint:'crunchy and orange',
    pts:[[-.34,-.96],[-.08,-.64],[0,-.98],[.12,-.64],[.36,-.94],[.28,-.48],[.54,-.3],[.36,.24],[0,.98],[-.36,.24],[-.54,-.3],[-.28,-.48]],
    quips:['Crunchy!','A pointy ice cream.','Don\'t show the rabbit.']},
  {id:'pear',name:'pear',a:'a',hint:'sweet from the orchard',
    pts:[[-.1,-.98],[.16,-.94],[.14,-.56],[.34,-.42],[.32,-.08],[.78,.34],[.7,.82],[0,.98],[-.7,.82],[-.78,.34],[-.32,-.08],[-.34,-.42],[-.14,-.56]],
    quips:['A lightbulb!','Looks juicy.','Bottom-heavy apple.']},
  {id:'pizza',name:'pizza',a:'a',hint:'a cheesy triangle',
    pts:[[0,-.96],[.82,.68],[.42,.92],[-.42,.92],[-.82,.68]],
    quips:['Save me a slice!','A giant cheese wedge!','Extra slop please!']},
  {id:'icecream',name:'ice cream',a:'an',hint:'melts in the sun',
    pts:[[0,-.98],[.48,-.78],[.78,-.32],[.68,-.04],[.38,-.06],[0,.98],[-.38,-.06],[-.68,-.04],[-.78,-.32],[-.48,-.78]],
    quips:['Eat it quick!','A microphone!','Two scoops?']},
  {id:'bone',name:'bone',a:'a',hint:'buried in the yard',
    pts:[[-.76,-.56],[-.46,-.54],[-.34,-.24],[.34,-.24],[.46,-.54],[.76,-.56],[.98,-.26],[.78,0],[.98,.26],[.76,.56],[.46,.54],[.34,.24],[-.34,.24],[-.46,.54],[-.76,.56],[-.98,.26],[-.78,0],[-.98,-.26]],
    quips:['A dumbbell!','Hide it from the dog.','Very crunchy.']},
  {id:'sword',name:'sword',a:'a',hint:'a knight swings it',
    pts:[[0,-1],[.18,-.68],[.16,.3],[.62,.3],[.62,.52],[.14,.52],[.14,.98],[-.14,.98],[-.14,.52],[-.62,.52],[-.62,.3],[-.16,.3],[-.18,-.68]],
    quips:['En garde!','An upside-down cross.','Careful with that!']},
  {id:'hourglass',name:'hourglass',a:'an',hint:'counts the seconds',
    pts:[[-.74,-.92],[.74,-.92],[.68,-.54],[.18,0],[.68,.54],[.74,.92],[-.74,.92],[-.68,.54],[-.18,0],[-.68,-.54]],
    quips:['Time\'s ticking!','A fancy bow tie!','Flip it over!']},
  {id:'hammer',name:'hammer',a:'a',hint:'hits the nail',
    pts:[[-.78,-.88],[.78,-.88],[.9,-.58],[.72,-.32],[.16,-.32],[.18,.96],[-.18,.96],[-.16,-.32],[-.78,-.32]],
    quips:['Bonk!','That\'s the letter T.','Fix-it ducklings!']}
];

const SHARED_QUIPS=[
  'No, that\'s grandpa.','I see a hat.','Museum quality!','Needs more ears.',
  'Is it edible?','Art!','Clearly upside down.','My cousin drew that.'
];

// --- Radix-2 FFT on length M = 32 ---
const BIT_REV=new Int32Array(M),COS=new Float64Array(M/2),SIN=new Float64Array(M/2);
for(let i=0;i<M;i++){
  let r=0,v=i;
  for(let b=0;b<5;b++){r=(r<<1)|(v&1);v>>=1;}
  BIT_REV[i]=r;
}
for(let i=0;i<M/2;i++){const a=-2*Math.PI*i/M;COS[i]=Math.cos(a);SIN[i]=Math.sin(a);}

function fft(re,im,inv=false){
  for(let i=0;i<M;i++){
    const j=BIT_REV[i];
    if(j>i){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}
  }
  const sign=inv?-1:1;
  for(let size=2;size<=M;size<<=1){
    const half=size>>1,step=M/size;
    for(let i=0;i<M;i+=size){
      for(let j=0,k=0;j<half;j++,k+=step){
        const wr=COS[k],wi=sign*SIN[k],a=i+j,b=a+half;
        const tr=wr*re[b]-wi*im[b],ti=wr*im[b]+wi*re[b];
        re[b]=re[a]-tr;im[b]=im[a]-ti;
        re[a]+=tr;im[a]+=ti;
      }
    }
  }
  if(inv)for(let i=0;i<M;i++){re[i]/=M;im[i]/=M;}
}

// Rasterize a normalized closed polygon (M points around origin, radius ~1) onto GRID x GRID bit-friendly Uint8Array.
// Covers [-1.85, 1.85] in both axes.
const SPAN=1.85;
function rasterize(xs,ys,out){
  out.fill(0);
  const n=xs.length,xsRow=[];
  let count=0;
  for(let gy=0;gy<GRID;gy++){
    const py=-SPAN+(gy+.5)/GRID*(2*SPAN);
    xsRow.length=0;
    for(let i=0,j=n-1;i<n;j=i++){
      const yi=ys[i],yj=ys[j];
      if((yi<=py&&yj>py)||(yj<=py&&yi>py)){
        xsRow.push(xs[i]+(py-yi)/(yj-yi)*(xs[j]-xs[i]));
      }
    }
    if(xsRow.length<2)continue;
    xsRow.sort((a,b)=>a-b);
    const row=gy*GRID;
    for(let k=0;k+1<xsRow.length;k+=2){
      const x0=Math.max(0,Math.floor((xsRow[k]+SPAN)/(2*SPAN)*GRID));
      const x1=Math.min(GRID-1,Math.floor((xsRow[k+1]+SPAN)/(2*SPAN)*GRID));
      for(let gx=x0;gx<=x1;gx++){
        if(!out[row+gx]){out[row+gx]=1;count++;}
      }
    }
  }
  return count;
}

// Resample closed polygon pts (array of [x,y]) to M evenly-spaced points, normalized to centroid 0, RMS radius 1, CCW.
export function normalizeContour(pts,smooth=0){
  let n=pts.length;
  if(n<3)return null;
  let ax=new Float64Array(n),ay=new Float64Array(n);
  for(let i=0;i<n;i++){ax[i]=pts[i][0];ay[i]=pts[i][1];}
  for(let p=0;p<smooth;p++){
    const nx=new Float64Array(n),ny=new Float64Array(n);
    for(let i=0;i<n;i++){
      const pr=(i+n-1)%n,ne=(i+1)%n;
      nx[i]=(ax[pr]+2*ax[i]+ax[ne])*.25;
      ny[i]=(ay[pr]+2*ay[i]+ay[ne])*.25;
    }
    ax=nx;ay=ny;
  }
  const cum=new Float64Array(n+1);
  let total=0;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    total+=Math.hypot(ax[j]-ax[i],ay[j]-ay[i]);
    cum[i+1]=total;
  }
  if(total<1e-6)return null;
  const rx=new Float64Array(M),ry=new Float64Array(M);
  let seg=0;
  for(let k=0;k<M;k++){
    const target=k/M*total;
    while(seg<n-1&&cum[seg+1]<target)seg++;
    const segLen=cum[seg+1]-cum[seg]||1;
    const u=(target-cum[seg])/segLen,j=(seg+1)%n;
    rx[k]=ax[seg]+(ax[j]-ax[seg])*u;
    ry[k]=ay[seg]+(ay[j]-ay[seg])*u;
  }
  // Signed area: enforce CCW (positive signed area in standard math coords)
  let area=0;
  for(let i=0;i<M;i++){const j=(i+1)%M;area+=rx[i]*ry[j]-rx[j]*ry[i];}
  if(area<0){
    for(let i=1,j=M-1;i<j;i++,j--){
      let t=rx[i];rx[i]=rx[j];rx[j]=t;
      t=ry[i];ry[i]=ry[j];ry[j]=t;
    }
  }
  let cx=0,cy=0;
  for(let i=0;i<M;i++){cx+=rx[i];cy+=ry[i];}
  cx/=M;cy/=M;
  let sq=0;
  for(let i=0;i<M;i++){rx[i]-=cx;ry[i]-=cy;sq+=rx[i]*rx[i]+ry[i]*ry[i];}
  const r=Math.sqrt(sq/M);
  if(r<1e-6)return null;
  for(let i=0;i<M;i++){rx[i]/=r;ry[i]/=r;}
  return {cx,cy,r,rx,ry,perim:total};
}

// Precompute FFTs and 20x20 rasters for all 40 templates once at load time.
const TEMPLATES=SHAPES.map(shape=>{
  const norm=normalizeContour(shape.pts,0);
  const fre=Float64Array.from(norm.rx),fim=Float64Array.from(norm.ry);
  fft(fre,fim,false);
  const mask=new Uint8Array(GRID*GRID);
  const area=rasterize(norm.rx,norm.ry,mask);
  return {shape,norm,fre,fim,mask,area};
});
// Raw-polygon-to-normalized frame for each template, so artwork drawn in pts coords lands right on the player's land.
export const SHAPE_FRAMES=TEMPLATES.map(({norm})=>({cx:norm.cx,cy:norm.cy,r:norm.r}));

// Scratch buffers for matching (single-threaded JS, zero per-loop allocations in hot path).
const uRe=new Float64Array(M),uIm=new Float64Array(M);
const mRe=new Float64Array(M),mIm=new Float64Array(M);
const cRe=new Float64Array(M),cIm=new Float64Array(M);
const rotX=new Float64Array(M),rotY=new Float64Array(M);
const pMask=new Uint8Array(GRID*GRID);

// Extract outer boundary polygon of the largest connected component of `cells` (grid indices on N x N).
export function extractContour(cells,N){
  if(!cells||cells.length<SHAPE_MIN_CELLS)return null;
  let l=N,t=N,r=0,b=0;
  for(let i=0;i<cells.length;i++){
    const c=cells[i],x=c%N,y=(c-x)/N;
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
  }
  const bw=r-l+1,bh=b-t+1;
  if(Math.max(bw,bh)<8||Math.min(bw,bh)<5)return null;
  const W=bw+2,H=bh+2,grid=new Uint8Array(W*H);
  for(let i=0;i<cells.length;i++){
    const c=cells[i],x=c%N-l+1,y=((c-c%N)/N)-t+1;
    grid[y*W+x]=1;
  }
  // Find largest 4-connected component (marks it as 2)
  let bestCount=0,bestMark=0,mark=1;
  const stack=[];
  for(let y=1;y<=bh;y++)for(let x=1;x<=bw;x++){
    const start=y*W+x;
    if(grid[start]!==1)continue;
    mark++;
    grid[start]=mark;stack.push(start);
    let cnt=0;
    while(stack.length){
      const cur=stack.pop();cnt++;
      if(grid[cur-1]===1){grid[cur-1]=mark;stack.push(cur-1);}
      if(grid[cur+1]===1){grid[cur+1]=mark;stack.push(cur+1);}
      if(grid[cur-W]===1){grid[cur-W]=mark;stack.push(cur-W);}
      if(grid[cur+W]===1){grid[cur+W]=mark;stack.push(cur+W);}
    }
    if(cnt>bestCount){bestCount=cnt;bestMark=mark;}
  }
  if(bestCount<SHAPE_MIN_CELLS)return null;
  // Walk outer boundary edges of `bestMark` (exact same directed edge walk as look.mjs outline()).
  const VW=W+1,next1=new Int32Array(VW*(H+1)).fill(-1),next2=new Int32Array(VW*(H+1)).fill(-1);
  const starts=[];
  const add=(u,v)=>{if(next1[u]<0){next1[u]=v;starts.push(u);}else next2[u]=v;};
  for(let y=1;y<=bh;y++)for(let x=1;x<=bw;x++){
    const idx=y*W+x;
    if(grid[idx]!==bestMark)continue;
    const v=y*VW+x;
    if(grid[idx-W]!==bestMark)add(v,v+1);
    if(grid[idx+1]!==bestMark)add(v+1,v+VW+1);
    if(grid[idx+W]!==bestMark)add(v+VW+1,v+VW);
    if(grid[idx-1]!==bestMark)add(v+VW,v);
  }
  let bestPoly=null;
  for(const start of starts){
    while(next1[start]>=0){
      let cur=start,way=0;
      const poly=[];
      do{
        let to=next1[cur];
        const alt=next2[cur];
        if(alt>=0&&alt-cur===(way===1?VW:way===VW?-1:way===-1?-VW:1)){to=alt;next2[cur]=-1;}
        else{next1[cur]=alt;next2[cur]=-1;}
        way=to-cur;
        const vx=cur%VW,vy=(cur-vx)/VW;
        poly.push([l-1+vx,t-1+vy]);
        cur=to;
      }while(cur!==start&&poly.length<4096);
      if(!bestPoly||poly.length>bestPoly.length)bestPoly=poly;
    }
  }
  if(!bestPoly||bestPoly.length<20)return null;
  return {poly:bestPoly,cells:bestCount};
}

// Convert run-length encoded cell list [start, len, ...] into flat cell indices array.
export function expandRuns(runs){
  const out=[];
  for(let i=0;i<runs.length;i+=2)for(let c=runs[i],end=c+runs[i+1];c<end;c++)out.push(c);
  return out;
}

// Match a normalized contour against all 40 silhouettes.
// Returns null if it looks like a plain potato, or {idx, score, runner, cx, cy, r, angle, mirror}.
export function matchNormalized(norm){
  if(!norm)return null;
  const {rx,ry,cx,cy,r}=norm;
  // Forward FFT of player contour U
  uRe.set(rx);uIm.set(ry);
  fft(uRe,uIm,false);
  // Check pure-ellipse energy: |F[1]|^2 + |F[M-1]|^2 divided by total energy (M^2).
  // A plain circle or smooth oval has ell > 0.985 — classic honest potato!
  const e1=uRe[1]*uRe[1]+uIm[1]*uIm[1]+uRe[M-1]*uRe[M-1]+uIm[M-1]*uIm[M-1];
  const ell=e1/(M*M);
  if(ell>.985)return null;

  // Mirrored contour U' (reflect X and reverse order to remain CCW): U'_k = (-rx[(M-k)%M], ry[(M-k)%M])
  for(let k=0;k<M;k++){const j=(M-k)%M;mRe[k]=-rx[j];mIm[k]=ry[j];}
  fft(mRe,mIm,false);

  // Stage 1: Exact analytical rotation+shift Procrustes across all 40 templates x {normal, mirror}
  const cands=[];
  for(let ti=0;ti<TEMPLATES.length;ti++){
    const tpl=TEMPLATES[ti];
    let bestSim=0,bestAng=0,bestMir=0;
    for(let mir=0;mir<2;mir++){
      const ar=mir?mRe:uRe,ai=mir?mIm:uIm;
      // Circular cross-correlation Z(s) = sum_k conj(T_k) * U_{(k+s)%M}
      // In frequency domain: DFT(Z)[w] = conj(DFT(T)[w]) * DFT(U)[w]
      for(let w=0;w<M;w++){
        const tr=tpl.fre[w],ti2=tpl.fim[w],ur=ar[w],ui=ai[w];
        cRe[w]=tr*ur+ti2*ui;
        cIm[w]=tr*ui-ti2*ur;
      }
      fft(cRe,cIm,true);
      for(let s=0;s<M;s++){
        const re=cRe[s],im=cIm[s],mag=Math.hypot(re,im)/M;
        if(mag>bestSim){
          bestSim=mag;
          bestAng=Math.atan2(im,re);
          bestMir=mir;
        }
      }
    }
    cands.push({ti,sim:bestSim,ang:bestAng,mir:bestMir});
  }
  cands.sort((a,b)=>b.sim-a.sim);

  // Stage 2: Exact 20x20 raster IoU on top 8 candidates to ensure filled silhouettes truly match!
  let best=null,second=null;
  const topN=Math.min(8,cands.length);
  for(let k=0;k<topN;k++){
    const cand=cands[k],tpl=TEMPLATES[cand.ti];
    // Map player's contour back into template frame: rotate U (or U') by -ang
    const ca=Math.cos(-cand.ang),sa=Math.sin(-cand.ang);
    for(let i=0;i<M;i++){
      const px=cand.mir?-rx[(M-i)%M]:rx[i],py=cand.mir?ry[(M-i)%M]:ry[i];
      rotX[i]=px*ca-py*sa;
      rotY[i]=px*sa+py*ca;
    }
    const pArea=rasterize(rotX,rotY,pMask);
    let inter=0;
    const tMask=tpl.mask;
    for(let i=0;i<GRID*GRID;i++)if(pMask[i]&&tMask[i])inter++;
    const union=pArea+tpl.area-inter;
    const iou=union>0?inter/union:0;
    // Blend Procrustes contour similarity and filled IoU.
    const score=.52*cand.sim+.48*iou;
    const entry={idx:cand.ti,score,sim:cand.sim,iou,cx,cy,r,angle:cand.ang,mirror:cand.mir};
    if(!best||score>best.score){second=best;best=entry;}
    else if(!second||score>second.score){second=entry;}
  }
  // Acceptance threshold: generous enough for wobbly hand-drawn shapes, strict enough that random blobs stay honest potatoes.
  if(!best||best.score<.77||best.iou<.64)return null;
  return {...best,runner:second?second.idx:(best.idx+1)%SHAPES.length};
}

export function matchCells(cells,N){
  const ext=extractContour(cells,N);
  if(!ext)return null;
  const norm=normalizeContour(ext.poly,2);
  return matchNormalized(norm);
}

// Which potato is the better drawing. The server and the game-over card agree on it.
export const POTATO_RANK={regret:24,angry:22,mega:20,long:18,classic:14};
// Geometric potato classifier for loops that look like nothing in particular.
export function classifyPotato(norm,cellCount=60,seed=0){
  let sxx=0,syy=0,sxy=0,jagged=0,asym=0;
  if(norm){
    const {rx,ry}=norm;
    for(let i=0;i<M;i++){
      sxx+=rx[i]*rx[i];syy+=ry[i]*ry[i];sxy+=rx[i]*ry[i];
      const pr=(i+M-1)%M,ne=(i+1)%M;
      const d1x=rx[i]-rx[pr],d1y=ry[i]-ry[pr],d2x=rx[ne]-rx[i],d2y=ry[ne]-ry[i];
      const l1=Math.hypot(d1x,d1y)||1,l2=Math.hypot(d2x,d2y)||1;
      const dot=(d1x*d2x+d1y*d2y)/(l1*l2);
      jagged+=Math.max(0,1-dot);
      // Compare with opposite side for lopsidedness
      const opp=(i+M/2)%M;
      asym+=Math.hypot(rx[i]+rx[opp],ry[i]+ry[opp]);
    }
    asym/=M;
  }
  const tr=sxx+syy,det=Math.max(0,sxx*syy-sxy*sxy);
  const disc=Math.sqrt(Math.max(0,tr*tr/4-det));
  const aspect=Math.sqrt((tr/2+disc)/Math.max(1e-4,tr/2-disc));
  let kind='classic',names=['Potato','Honest potato','Polite potato','Baked potato'];
  if(cellCount>=260){kind='mega';names=['Mega potato','Royal potato','Suspiciously big potato'];}
  else if(aspect>1.85){kind='long';names=['Long potato','Stretched potato','Noodle potato'];}
  else if(jagged>3.2){kind='angry';names=['Angry potato','Spiky potato','Furious potato','Crunchy potato'];}
  else if(asym>.42){kind='regret';names=['Potato with regrets','Crooked potato','Wobbly potato','Dramatic potato'];}
  const h=Math.abs(Math.imul(seed|0,2654435761))>>>0;
  const label=names[h%names.length];
  const quips=['A good potato.','No, that\'s grandpa.','Definitely potato.','Still cozy.','Needs butter.'];
  return {kind,label,yell:label+'.',quip:quips[(h>>>4)%quips.length]};
}

// Generate funny duckling dialogue for a matched silhouette.
export function banter(shapeIdx,runnerIdx=-1,seed=0){
  const shape=SHAPES[shapeIdx];
  if(!shape)return {yell:'Potato.',quip:'Definitely potato.'};
  const h=Math.abs(Math.imul((seed|0)+shapeIdx*31,2654435761))>>>0;
  const yell=(shape.a+' '+shape.name+'!').toUpperCase();
  let quip;
  const roll=h%10;
  if(roll<3)quip='No, that\'s grandpa.';
  else if(roll<6&&runnerIdx>=0&&runnerIdx!==shapeIdx&&SHAPES[runnerIdx])quip='No, '+SHAPES[runnerIdx].a+' '+SHAPES[runnerIdx].name+'!';
  else if(roll<8&&shape.quips?.length)quip=shape.quips[(h>>>4)%shape.quips.length];
  else quip=SHARED_QUIPS[(h>>>6)%SHARED_QUIPS.length];
  return {yell,quip};
}

// Compact normalized contour for browser sketchbook storage (~32 rounded [x,y] pairs).
export function packContour(norm){
  if(!norm)return null;
  const out=[];
  for(let i=0;i<M;i++)out.push(Math.round(norm.rx[i]*100)/100,Math.round(norm.ry[i]*100)/100);
  return out;
}
