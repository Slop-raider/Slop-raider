// The track: a floor, a few roofs, pools and springs. Built from a few numbers, so the server and
// every browser make exactly the same one.
export function dice(seed){
  let a=seed>>>0;
  return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
}
// What gets you over it best, for the hints and the computer racers.
export const NEED={run:'wheel',bumps:'wheel',pits:'wheel',hill:'wheel',slide:'wheel',spring:'wheel',stairs:'spikes',cliff:'spikes',tunnel:'small',pool:'spikes'};
export const HILL=25,HILL_WIDE=20,HILL_HIGH=5;
const WALL=.04;

const build={
  run(t,r){const n=14+Math.floor(r()*5),k=.15+r()*.25;for(let i=1;i<=n;i++)t.to(1,Math.sin(i/n*Math.PI*4)*k);},
  bumps(t,r){
    t.to(2,0);
    for(let i=0;i<7;i++){for(let k=1;k<=6;k++)t.at(t.x0+2+i*1.9+(1-Math.cos(k/6*Math.PI))*.55,Math.sin(k/6*Math.PI)*.55);t.to(.8,0);}
    t.to(1.5,0);
  },
  pits(t,r){
    t.to(2.5,0);
    for(let i=0;i<4;i++){const wide=1.3+r()*.4;t.to(WALL,-1.7);t.to(wide,-1.7);t.to(WALL,0);t.to(1.7+r()*.6,0);}
    t.to(1.5,0);
  },
  stairs(t,r){
    const n=3+Math.floor(r()*2),up=1.42+r()*.15;
    t.to(2.5,0);
    for(let i=1;i<=n;i++){t.to(WALL,i*up);t.to(1.9,i*up);}
    t.to(1.5,n*up);
    for(let i=1;i<=8;i++)t.to(1.2,n*up*(1-i/8)**1.4);
    t.to(1,0);
  },
  cliff(t,r){
    const a=1.6+r()*.2;
    t.to(3,0);t.to(WALL,a);t.to(4.5,a);t.to(WALL,a*2);t.to(4,a*2);
    for(let i=1;i<=7;i++)t.to(1.1,a*2*(1-i/7)**1.3);
    t.to(1,0);
  },
  slide(t,r){
    const top=4+r()*1.2;
    t.to(1.5,0);
    for(let i=1;i<=10;i++)t.to(.85,top*(1-Math.cos(i/10*Math.PI))/2);
    t.to(1.5,top);
    for(let i=1;i<=10;i++)t.to(1.3,top*(1+Math.cos(i/10*Math.PI))/2);
    t.to(3,0);
  },
  tunnel(t,r){
    const long=9+r()*3,x=t.x;
    t.to(3,0);t.to(long,0);t.to(3,0);
    t.roofs.push({x0:x+3,x1:x+3+long,y:1.9,X:[x+3,x+3+WALL,x+3+long-WALL,x+3+long],Y:[14,1.9,1.9,14]});
  },
  pool(t,r){
    const long=9+r()*3,x=t.x;
    t.to(2,0);t.to(1.2,-1.6);t.to(1,-3.4);t.to(long,-3.4);t.to(3,-1.6);t.to(2.6,0);t.to(2,0);
    t.pools.push({x0:x+2,x1:t.x-2,y:-.35});
  },
  spring(t,r){
    t.to(3.5,0);
    t.springs.push({x0:t.x,x1:t.x+2.6});
    t.to(2.6,0);
    t.to(1.5,0);t.to(1.4,1);t.to(1.2,0);t.to(1.4,1.2);t.to(1.4,0);t.to(3,0);
  },
  hill(t,r){
    const hill=t.hills[t.hill++]||{h:[]};
    for(let i=0;i<HILL;i++)t.to(HILL_WIDE/(HILL+1),(hill.h[i]||0)/100*HILL_HIGH);
    t.to(HILL_WIDE/(HILL+1),0);t.to(2,0);
    return hill;
  }
};
export const KINDS=Object.keys(build);

export class Track{
  X=[-14,-6,-5.96];Y=[8,8,0];sections=[];roofs=[];pools=[];springs=[];hill=0;x=-5.96;x0=0;
  constructor({seed=1,kinds=[],hills=[]}={}){
    this.hills=hills;
    const r=dice(seed);
    this.at(8,0);
    this.sections.push({kind:'start',x0:-14,x1:8});
    for(const kind of kinds){
      // A bit of plain ground first: time to see what is coming and draw.
      this.to(7,0);
      const x0=this.x0=this.x;
      const hill=build[kind](this,r);
      this.sections.push({kind,x0,x1:this.x,hill:hill||null});
    }
    this.finish=this.x+3;
    this.sections.push({kind:'finish',x0:this.x,x1:this.x+40});
    this.at(this.x+16,0);this.at(this.x+WALL,8);this.at(this.x+24,8);
    // Which stretch of floor is where, per unit.
    this.first=[];
    for(let i=0,u=0;u<this.x-this.X[0];u++){while(i<this.X.length-2&&this.X[i+1]<this.X[0]+u)i++;this.first.push(i);}
  }
  at(x,y){this.X.push(x);this.Y.push(y);this.x=x;}
  to(dx,y){this.at(this.x+dx,y);}
  index(x){
    const {X}=this;
    let i=this.first[Math.max(0,Math.min(this.first.length-1,Math.floor(x-X[0])))];
    while(i<X.length-2&&X[i+1]<x)i++;
    return i;
  }
  height(x){
    const {X,Y}=this,i=this.index(x),k=Math.max(0,Math.min(1,(x-X[i])/(X[i+1]-X[i])));
    return Y[i]+(Y[i+1]-Y[i])*k;
  }
  // A ball of this size touching the floor or a roof: depth and which way is out.
  touch(px,py,size,out){
    out.depth=0;
    this.#near(this.X,this.Y,this.index(px-size-.45),px,py,size,1,out);
    for(const roof of this.roofs)if(px>roof.x0-size&&px<roof.x1+size)this.#near(roof.X,roof.Y,0,px,py,size,-1,out);
    return out.depth>0;
  }
  #near(X,Y,i,px,py,size,side,out){
    let best=Infinity,bx=0,by=0,inside=false;
    for(const far=px+size+.45;i<X.length-1&&X[i]<=far;i++){
      const ax=X[i],ay=Y[i],dx=X[i+1]-ax,dy=Y[i+1]-ay;
      let k=((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy);
      if(px>=ax&&px<X[i+1])inside=(ay+dy*(px-ax)/dx-py)*side>0;
      k=k<0?0:k>1?1:k;
      const qx=ax+dx*k-px,qy=ay+dy*k-py,d=qx*qx+qy*qy;
      if(d<best){best=d;bx=qx;by=qy;}
    }
    const d=Math.sqrt(best),depth=inside?d+size:size-d;
    if(!(depth>out.depth)||best===Infinity)return;
    const s=inside?1:-1;
    out.depth=depth;
    if(d<1e-6){out.nx=0;out.ny=side;}else{out.nx=bx/d*s;out.ny=by/d*s;}
  }
  water(x){for(const p of this.pools)if(x>p.x0&&x<p.x1)return p;}
  spring(x){for(const s of this.springs)if(x>s.x0&&x<s.x1)return s;}
  section(x){return this.sections.find(s=>x<s.x1)||this.sections.at(-1);}
}

// A race: three things everybody meets, four others and the hills people drew.
export function plan(random,hills=[],easy=false){
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const pick=shuffle(['cliff','pits','bumps','slide','spring']).slice(0,4);
  let kinds=shuffle(['stairs','tunnel','pool',...pick]);
  // The first race starts with something a wheel can do.
  if(easy)kinds=['bumps','stairs','tunnel','pool','spring','slide','cliff'];
  hills.forEach((h,i)=>kinds.splice(Math.min(kinds.length,2+i*3),0,'hill'));
  return {seed:Math.floor(random()*2**31),kinds,hills};
}
