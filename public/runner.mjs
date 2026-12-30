// One doodle on legs. The axle is a small ball that can't turn; the legs are rigid and a motor turns them.
export const STEP=1/120,HUB=.42,LEG=.09;
const G=20,SPIN=4,TORQUE=46,INERTIA=.55,GRIP=1.15,MOST=14,ROUNDS=7;
const hit={depth:0,nx:0,ny:0};

export class Runner{
  vx=0;vy=0;a=0;w=0;legs=null;grow=1;wet=false;sprung=0;thud=0;air=0;
  constructor(x=0,y=1){this.x=x;this.y=y;this.touching=[];}
  wear(legs){this.legs=legs;this.grow=.35;}
  // The bodies of others are not in the way: everybody runs in a lane of their own.
  step(track,dt=STEP){
    const {legs}=this;
    this.vy-=G*dt;
    this.vx*=1-.12*dt;this.vy*=1-.12*dt;
    this.sprung=Math.max(0,this.sprung-dt);
    if(this.grow<1)this.grow=Math.min(1,this.grow+dt*3.5);
    const cos=Math.cos(this.a)*this.grow,sin=Math.sin(this.a)*this.grow,list=this.touching;
    list.length=0;
    const pool=track.water(this.x);
    this.wet=!!pool&&this.y<pool.y+.55;
    if(pool)this.swim(pool,cos,sin,dt);
    // Everything that touches something.
    if(track.touch(this.x,this.y,HUB,hit))list.push(this.contact(0,0,HUB,.12));
    if(legs)for(let i=0,{P,n}=legs;i<n;i++){
      const lx=P[i*4],ly=P[i*4+1],rx=lx*cos-ly*sin,ry=lx*sin+ly*cos;
      if(track.touch(this.x+rx,this.y+ry,LEG,hit))list.push(this.contact(rx,ry,LEG,GRIP));
    }
    if(list.length>MOST){list.sort((a,b)=>b.depth-a.depth);list.length=MOST;}
    this.air=list.length?0:this.air+dt;
    const spring=list.length&&track.spring(this.x);
    if(spring&&!this.sprung&&this.y<4){this.vy=13.5;this.vx=Math.max(this.vx,6.5);this.sprung=.5;list.length=0;}
    let drive=0;
    const push=TORQUE*dt,vy=this.vy;
    for(let round=0;round<ROUNDS;round++){
      if(legs){
        // It pushes, but never brakes: downhill it just rolls.
        const want=(-SPIN-this.w)*INERTIA,was=drive;
        drive=Math.max(-push,Math.min(0,drive+want));
        this.w+=(drive-was)/INERTIA;
      }
      for(const c of list){
        const {rx,ry,nx,ny}=c,tx=ny,ty=-nx;
        let ux=this.vx-this.w*ry,uy=this.vy+this.w*rx;
        const rn=rx*ny-ry*nx,rt=rx*ty-ry*tx;
        let j=(c.bias-(ux*nx+uy*ny))/(1+rn*rn/INERTIA);
        const sum=Math.max(0,c.jn+j);j=sum-c.jn;c.jn=sum;
        this.vx+=j*nx;this.vy+=j*ny;this.w+=j*rn/INERTIA;
        ux=this.vx-this.w*ry;uy=this.vy+this.w*rx;
        let f=-(ux*tx+uy*ty)/(1+rt*rt/INERTIA);
        const most=c.grip*c.jn,now=Math.max(-most,Math.min(most,c.jt+f));f=now-c.jt;c.jt=now;
        this.vx+=f*tx;this.vy+=f*ty;this.w+=f*rt/INERTIA;
      }
    }
    if(list.length&&this.vy-vy>5)this.thud=Math.min(1,(this.vy-vy)/12);
    this.w=Math.max(-16,Math.min(9,this.w));
    const fast=Math.hypot(this.vx,this.vy);
    if(fast>18){this.vx*=18/fast;this.vy*=18/fast;}
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.a+=this.w*dt;
    // The axle never sinks into anything, whatever the legs are doing.
    for(let i=0;i<2&&track.touch(this.x,this.y,HUB-.04,hit);i++){this.x+=hit.nx*hit.depth;this.y+=hit.ny*hit.depth;}
  }
  contact(rx,ry,size,grip){
    const {depth,nx,ny}=hit;
    return {rx:rx-nx*size,ry:ry-ny*size,nx,ny,depth,grip,jn:0,jt:0,bias:Math.min(3.5,Math.max(0,depth-.015)*14)};
  }
  // Water pushes back on whatever moves sideways through it: a paddle grips it, a wheel slices it.
  swim(pool,cos,sin,dt){
    const deep=Math.max(0,Math.min(1,(pool.y-this.y+.6)/1.1));
    if(!deep)return;
    this.vy+=deep*G*1.75*dt;
    this.vx*=1-.75*deep*dt;this.vy*=1-3.2*deep*dt;
    if(!this.legs)return;
    let fx=0,fy=0,turn=0;
    const {P,n}=this.legs;
    for(let i=0;i<n;i++){
      const o=i*4,rx=P[o]*cos-P[o+1]*sin,ry=P[o]*sin+P[o+1]*cos;
      if(this.y+ry>pool.y)continue;
      const tx=P[o+2]*cos-P[o+3]*sin,ty=P[o+2]*sin+P[o+3]*cos,ux=this.vx-this.w*ry,uy=this.vy+this.w*rx;
      const side=(uy*tx-ux*ty)*.95,along=(ux*tx+uy*ty)*.07,x=side*ty-along*tx,y=-side*tx-along*ty;
      fx+=x;fy+=y;turn+=rx*y-ry*x;
    }
    this.vx+=Math.max(-40,Math.min(40,fx))*dt;
    this.vy+=Math.max(-15,Math.min(15,fy*.35))*dt;
    this.w+=Math.max(-60,Math.min(60,turn))*dt/INERTIA*.5;
  }
}
