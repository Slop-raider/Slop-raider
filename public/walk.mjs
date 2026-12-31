// Coordinate system of the drawing pad, relative to each resting toe. Down is positive.
export const N = 48, HZ = 60, LIMIT = HZ * 50, FINISH = 20;
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const day = () => new Date().toISOString().slice(0,10);
export function daily(date = day()) {
  const d = Math.floor(Date.parse(date)/86400000);
  const seed = (d * 197 + 17) % 997;
  const n = [6,6,4,8,6,5,6][(d+1)%7];
  const wide = .93 + seed % 13 / 100;
  const legs = Array.from({length:n}, (_,i) => {
    const k = 2*i/(n-1)-1;
    return { x: k*(n===8?213:184)*wide, y: -22 * k*k, 
      reach: 1 + .21*Math.cos((i+seed)*2.1), root: k*94*wide };
  });
  const a = seed % 5 * .18;
  return {date,legs,wide, length:n===4?39:n===8?-14:seed%18-9,
    weight: .92 + seed%17/100, tall: n===4?.85:.94 + seed%14/100,
    title:['Buttercup Bend','Poppy Fields','Clover Hills','Daisy Downs','Sunny Hollow'][seed%5],
    hills: [[.68+a, 4.3+(d%5)*.24, .82+seed%9*.042], [8.6+a,3.2+(d%4)*.36,.46+a*.6]],
    pools: [[6.05+a, 1.65-a*.5], [16.48-a,1.3+(d%6)*.18]],
    step:13.05+a, height:.42 + seed%7*.034 };
}
export function elevation(c,x) {
  let z = 0;
  for (const [at,width,h] of c.hills) if(x>at && x<at+width) z += h*Math.sin(Math.PI*(x-at)/width)**2;
  if(x>=c.step && x<c.step+2) z+= c.height*Math.min(1, (c.step+2-x)*1.25);
  return z;
}
export const wet = (c,x) => c.pools.some(([at,w])=> x>=at && x<at+w);
export const bound = (x,y) => [clamp(Math.round(x),-155,155),clamp(Math.round(y),-190,65)];
export function valid(c,paths) {
  return Array.isArray(paths) && paths.length===c.legs.length && paths.every(p=>p===null ||
    (Array.isArray(p) && p.length===N && p.every(v=>Array.isArray(v) && v.length===2 &&
      v.every(Number.isInteger) && v.every((x,j)=>x===bound(...v)[j]))));
}
export function sample(path,phase) {
  if(!path) return [0,0];
  const t=(phase%1+1)%1*N, i=Math.floor(t)%N, k=t-Math.floor(t);
  return path[i].map((x,j)=> x+(path[(i+1)%N][j]-x)*k);
}
export const shift = (p,frames)=>p.map((_,i)=>p[(i-frames+N)%N]);
// Fit the gesture into a two-second cycle. An open stroke gets a return swing.
// A swipe along the ground lifts on return. A lifted swing returns on the ground.
export function record(points,phase) {
  let dist=0, last;
  const times = points.map(([x,y,t])=>{
    if(last) dist+=Math.hypot(x-last[0],y-last[1])+.06*clamp(t-last[2],0,200);
    last=[x,y,t]; return dist;
  });
  const [a,b]=points[0], [u,v]=last;
  const gap = Math.hypot(u-a,v-b);
  const lifted = Math.min(...points.map(p=>p[1])) < -32;
  const end = gap<12 ? .97 : clamp(dist/(dist+gap), .49,.86);
  const path = Array.from({length:N},(_,i)=>{
    const f=i/N;
    if(f<end) {
      const t=dist*f/end;
      let j=1; while(j<times.length-1 && times[j]<t)j++;
      const l=(t-times[j-1])/(times[j]-times[j-1]||1);
      const [x,y]=points[j-1], [xx,yy]=points[j];
      return bound(x+(xx-x)*l,y+(yy-y)*l);
    }
    const l=(f-end)/(1-end), arc=Math.sin(l*Math.PI)*Math.min(1,gap/40);
    return bound(u+(a-u)*l, v+(b-v)*l+arc*(lifted?Math.max(28,-v*.53):-Math.min(94,35+gap*.38)));
  });
  return shift(path.map((p,i)=>bound(...p.map((v,j)=>(path[(i+N-1)%N][j]+v*2+path[(i+1)%N][j])/4))),Math.round(phase*N));
}
export function bend(path,phase,dx,dy) {
  const frame=phase*N;
  return path.map(([x,y],i)=>{
    const f=Math.min(Math.abs(i-frame),N-Math.abs(i-frame));
    const k=Math.max(0,1-f/7)**2;
    return bound(x+k*dx,y+k*dy);
  });
}
export function step(size=1,phase=0) {
  return Array.from({length:N},(_,i)=>{
    const t=i/N*2*Math.PI+phase;
    return bound(78*size*Math.cos(t), -45*size+55*size*Math.sin(t));
  });
}
export function spread(c,path,index) {
  return c.legs.map((_,i)=>shift(path,Math.round((i-index)*N/2)%N));
}

// Integrate horizontal traction over a loop. The low part of each stroke
// grips the ground, the lifted part swings free. Keep the force variation
// at each sample as well as mean drive, so timing changes the ride.
export function gait(c,paths) {
  let drive=0, lift=0, roll=0;
  const forces=Array.from({length:N},()=>({push:0,bob:0,tilt:0}));
  paths.forEach((p,i)=>{
    if(!p) return;
    const leg=c.legs[i], low=Math.max(...p.map(v=>v[1])), high=Math.min(...p.map(v=>v[1]));
    const reach=leg.reach, weight=clamp(1+low/120,.12,1.12)*reach;
    const range=low-high;
    let impulse=0;
    p.forEach(([x,y],j)=>{
      const [xx,yy]=p[(j+1)%N], grip=clamp(1+((y+yy)/2-low)/Math.max(24,range*.62),0,1);
      const force=(x-xx)*grip*weight;
      impulse+=force;
      forces[j].push+=force;
      forces[j].bob+=Math.max(0,y+18)*weight;
      forces[j].tilt+=y*leg.x/190;
    });
    drive+=impulse;
    lift=Math.max(lift,range*weight);
    roll+=impulse*range;
  });
  const speed=Math.sign(drive)*Math.min(3.4,Math.pow(Math.abs(drive)/98,.64)*.96/c.weight);
  return {forces,speed,lift,roll:Math.abs(roll)>90000};
}
export function runner(c,paths,face=1) {
  return { c,paths,face, ...gait(c,paths), tick:0,x:0,far:0,v:0,hop:0,vy:0,angle:0,spin:0,done:false };
}
export function advance(r) {
  if(r.done || r.tick>=LIMIT) return;
  const {c,x,face,forces,speed}=r;
  const f=forces[Math.floor(r.tick*N/(2*HZ))%N];
  const slope=(elevation(c,x+.04)-elevation(c,x-.04))/.08;
  const hill=Math.abs(slope)>1.5?0:slope;
  const mud=wet(c,x)&&r.hop<.16 ? .58 : 1;
  const target=(speed*.89+clamp(f.push*.043,-1.7,1.7))*face*mud;
  r.v+=(target-r.v)*.052 - hill*.019;
  r.angle+=(-hill*.34 + clamp(f.tilt*.001,-.27,.27)*face-r.angle)*.12;
  if(r.hop<=0 && f.bob>75 && Math.abs(r.v)>.1) r.vy=Math.min(3.3,f.bob/70);
  r.vy-=10/HZ;
  r.hop=Math.max(0,r.hop+r.vy/HZ);
  if(!r.hop) r.vy=0;
  let next=x+clamp(r.v,-4.5,4.5)/HZ;
  if(x<c.step && next>=c.step) {
    const clearance=r.hop+r.lift*.0068+Math.max(0,r.v)*.157;
    if(clearance<c.height) { next=c.step-.002; r.v=0; }
    else { r.vy=1.6; r.v*=.75; }
  }
  r.x=clamp(next,-2.4,FINISH);
  if(r.roll) r.spin+= (r.x-x)*2.25;
  r.far=Math.max(r.x,r.far);
  r.tick++;
  r.done=r.x>=FINISH;
}
export function replay(c,entry) {
  const r=runner(c,entry.paths,entry.face);
  for(;!r.done && r.tick<LIMIT;){
    if(entry.turns.includes(r.tick)) r.face*=-1;
    advance(r);
  }
  return r;
}
