// A slime that was shot and lets its air out: it puffs up, whizzes around like a balloon that
// somebody let go of, and comes down as a pancake. Only for the eye. The simulation knows nothing of it.
import {noise} from './voxels.mjs';
import {kinds,shapes,SLIME} from './world.mjs';

// In ticks: how long it puffs up, flies around, and lies there.
export const PUFF=16, FLY=120, LIE=90, FADE=45;
export const MOST=3; // How many fly at once.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=(v,other=[1,0,0])=>{const n=Math.hypot(...v);return n>1e-4?v.map(k=>k/n):other;};
// Turn v around the axis w.
const turned=(v,w,a)=>{
  const c=Math.cos(a),s=Math.sin(a),x=cross(w,v),k=dot(w,v)*(1-c);
  return v.map((n,i)=>n*c+x[i]*s+w[i]*k);
};
export class Balloon{
  // t: the slime, p: who shot it. Everything counts in the size of the shooter, who should see it best.
  constructor(t,p,mine=false,things=[]){
    const R=p.r,dx=t.x-p.x,dy=t.y-p.y,far=Math.hypot(dx,dy)||1,[u,v]=[dx/far,dy/far],away=Math.max(4.5*R,Math.min(8*R,far));
    // The same flight for everyone, more or less: it hangs on the key of the slime.
    Object.assign(this,{key:t.key|0,look:t.royal?3:t.look%3,r:t.r,R,mine,x:t.x,y:t.y,z:t.r,age:0,down:0,vz:0,swing:0,squash:0,
      home:[p.x+u*away,p.y+v*away,1.15*R+.28*away],front:[-u,-v,0],top:[0,0,1],axis:[0,0,1],rate:0,hush:null});
    // The smallest slimes squeak, and the big ones and all of the King's rumble.
    const {r,spread}=kinds[SLIME];
    this.deep=Math.max(0,Math.min(1,(t.r/r-1)/(spread-1)));
    this.walls=things.filter(s=>kinds[s.kind]?.solid&&s.mode==='idle'&&!s.dead&&s.r>t.r&&Math.hypot(s.x-this.home[0],s.y-this.home[1])<6*R+s.r)
      .map(s=>({x:s.x,y:s.y,r:s.r*shapes[s.kind][0]*.85,top:s.r*shapes[s.kind][1]}));
  }
  get flying(){return this.age<PUFF+FLY;}
  get gone(){return this.down>LIE;}
  // How big it is now.
  get size(){
    if(this.age<PUFF){const q=this.age/PUFF;return this.r*(1+.7*q*q*(3-2*q)+.12*Math.sin(q*12)*q);}
    return this.r*(1.7-1.2*Math.min(1,(this.age-PUFF)/FLY));
  }
  luck(n){return noise(this.key,n,41);}
  // Out of air right now, to make room for another one.
  drop(){if(this.flying)this.age=PUFF+FLY;this.quiet();}
  quiet(){this.hush?.();this.hush=null;}
  // One tick. Says 'bounce', 'flat' when the air is out and 'plop' when it lands.
  step(){
    const {R}=this;
    this.squash*=.8;
    if(this.down){this.down++;return '';}
    this.age++;
    const n=this.age-PUFF;
    if(n<=0){this.z=Math.max(this.z,this.size);return '';}
    if(n>FLY)return this.fall(n-FLY);
    if(n===1)this.front=unit([-this.front[0]*.5+this.luck(1)-.5,-this.front[1]*.5+this.luck(2)-.5,1.3]);
    // Another way to curl every now and then: mostly loops, and a bit of a corkscrew.
    if(n%24===1){
      const any=[this.luck(n+3)-.5,this.luck(n+4)-.5,this.luck(n+5)-.5],along=dot(any,this.front);
      const side=unit(any.map((k,i)=>k-this.front[i]*along),this.top);
      this.axis=unit(side.map((k,i)=>k+this.front[i]*.35));
      this.rate=.11+.09*this.luck(n+6);
    }
    this.front=turned(this.front,this.axis,this.rate);this.top=turned(this.top,this.axis,this.rate);
    // Up it goes, and twice down to the ground, to bounce off it.
    const dive=n%60>26,to=[this.home[0]-this.x,this.home[1]-this.y,dive?-this.z:this.home[2]-this.z],far=Math.hypot(...to),slack=dive?.2:1.7;
    if(far>slack*R)this.front=this.front.map((k,i)=>k+to[i]/far*Math.min(.3,(dive?.16:.12)*(far/R-slack)+.05));
    // It coughs along, slower and slower.
    const v=R*(.12+.09*(1-n/FLY))*(1+.3*Math.sin(n*.8));
    this.front=unit(this.front);
    this.x+=this.front[0]*v;this.y+=this.front[1]*v;this.z+=this.front[2]*v;
    let hit=false;
    if(this.z<this.size){this.z=this.size;if(this.front[2]<0){this.front[2]=Math.max(.35,-this.front[2]);hit=true;}}
    for(const s of this.walls){
      const dx=this.x-s.x,dy=this.y-s.y,d=Math.hypot(dx,dy)||1e-6,near=s.r+this.size*.7;
      if(d>=near||this.z>s.top+this.size*.5)continue;
      const u=dx/d,w=dy/d,into=this.front[0]*u+this.front[1]*w,push=Math.min(near-d,.3*R);
      this.x+=u*push;this.y+=w*push;
      if(into<0){this.front[0]-=2*into*u;this.front[1]-=2*into*w;hit=true;}
    }
    this.front=unit(this.front);
    const along=dot(this.top,this.front);
    this.top=unit(this.top.map((k,i)=>k-this.front[i]*along),unit(cross(this.front,this.axis)));
    if(hit){this.squash=1;return 'bounce';}
    return '';
  }
  // Like a leaf, to and fro, and off the roofs.
  fall(n){
    const {R}=this;
    if(n===1){this.quiet();this.vz=Math.max(0,this.front[2])*.08*R;this.face=unit([this.front[0],this.front[1],0],[0,1,0]);}
    this.vz=Math.max(-.14*R,this.vz-.01*R);
    this.swing=Math.sin(n*.28)*.5;
    this.x+=this.face[1]*this.swing*.05*R;this.y-=this.face[0]*this.swing*.05*R;this.z+=this.vz;
    for(const s of this.walls){
      const dx=this.x-s.x,dy=this.y-s.y,d=Math.hypot(dx,dy)||1e-6,near=s.r+this.r;
      if(d<near&&this.z<s.top){const push=Math.min(near-d,.4*R);this.x+=dx/d*push;this.y+=dy/d*push;}
    }
    if(this.z<=0){this.z=0;this.swing=0;this.squash=1;this.down=1;return 'plop';}
    return n===1?'flat':'';
  }
}
