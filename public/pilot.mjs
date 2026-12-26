import {DIRS,RELIC,GLOB,KING,BITE,canEat,canBite,minds,meal,heading,hunting} from './world.mjs';

// Steers by itself: the computer blobs, the title screen and the tests. It only sees
// what is on screen, and looks up once every `pace` ticks. `nerve` is its taste for rivals.
export function pilot({pace=8,fear=1,sight=9,wobble=0,nerve=1,random=Math.random}={}){
  let way=0,last=-99,since=0,x0=0,y0=0,detour=0;
  return (g,p=g.p)=>{
    if(g.time-last<pace&&g.time>last)return way;
    last=g.time;
    // Going nowhere? Try another way around for a moment.
    if(g.time-since>70){
      if(Math.abs(p.x-x0)+Math.abs(p.y-y0)<p.r*.8)detour=g.time+40+Math.floor(random()*50);
      since=g.time;x0=p.x;y0=p.y;
      if(detour>g.time)way=1+Math.floor(random()*DIRS);
    }
    if(detour>g.time)return way;
    let best=0,target;
    const flee=[];
    for(const t of g.things){
      const dx=t.x-p.x,dy=t.y-p.y,far=(t.kind===KING&&!p.bit?40:sight)*p.r+t.r;
      if(dx>far||dx<-far||dy>far||dy<-far||t.dead||!minds(p,t))continue;
      const d=Math.sqrt(dx*dx+dy*dy)||1e-9;
      if(d>far)continue;
      if(canEat(p,t)){
        const worth=t.kind===RELIC?p.m*.35:meal(t)*(t.kind===GLOB?1.5:1);
        const score=(worth+p.m*.002)/(d+p.r*1.2);
        if(score>best){best=score;target=[dx/d,dy/d];}
      }else if(t.hunts&&!(t.kind===KING&&p.bit)&&d<t.r+p.r*(hunting(t)?4:2.3)*fear)flee.push([dx/d,dy/d,(t.r+p.r*4)/d]);
      else if((!t.hunts||t.kind===KING)&&d<t.r+p.r*1.3)flee.push([dx/d,dy/d,.5]);
    }
    for(const b of g.blobs){
      if(b===p)continue;
      const dx=b.x-p.x,dy=b.y-p.y,d=Math.sqrt(dx*dx+dy*dy)||1e-9;
      if(canBite(p,b)){
        // A chase is only worth it when the snack is close.
        const score=nerve*b.m*.12/(d+p.r*1.2);
        if(d<4*p.r+b.r&&score>best){best=score;target=[dx/d,dy/d];}
      }else if(b.r>p.r*BITE&&!p.spared&&d<b.r*1.6+p.r*3*fear)flee.push([dx/d,dy/d,(b.r+p.r*3)/d]);
    }
    if(!target)target=heading[p.way];
    let top=-1e9;
    const safe=p.powers.mirror||p.powers.boots;
    for(let k=1;k<=DIRS;k++){
      const [x,y]=heading[k];
      let score=x*target[0]+y*target[1]+.15*(k===way);
      if(!safe)for(const [u,v,w] of flee)score-=w*Math.max(0,x*u+y*v+.25)*1.6;
      if(score>top){top=score;way=k;}
    }
    if(wobble)way=1+(way-1+Math.round((random()-.5)*wobble)+DIRS)%DIRS;
    return way;
  };
}

// Computer blobs come with a name and a temper.
const names=['GLOOP','BLORB','SQUISH','MUCK','OOZY','DRIBBLE','PUDDLE','GUNK','SLURP','WOBBLE','SPLAT','GOOEY'];
export function computers(count,random=Math.random){
  const left=[...names];
  return Array.from({length:count},()=>({kind:'computer',name:left.splice(Math.floor(random()*left.length),1)[0]}));
}
export const temper=(random=Math.random)=>{
  const skill=random();
  return pilot({pace:Math.round(50-28*skill),fear:.5+.4*skill,sight:4.5+2*skill,wobble:Math.round(18-11*skill),nerve:.4+.6*random(),random});
};
