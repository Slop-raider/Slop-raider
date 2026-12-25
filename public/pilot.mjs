import {DIRS,RELIC,GLOB,canEat,heading,hunting,kinds} from './world.mjs';

// Steers by itself: behind the title screen, and in the tests. It only sees what
// is on screen, and looks up once every `pace` ticks.
export function pilot({pace=8,fear=1,sight=9,wobble=0,random=Math.random}={}){
  let way=0,last=-99,since=0,x0=0,y0=0,detour=0;
  return g=>{
    if(g.time-last<pace&&g.time>last)return way;
    last=g.time;
    const {p}=g;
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
      const dx=t.x-p.x,dy=t.y-p.y,d=Math.sqrt(dx*dx+dy*dy);
      if(d>sight*p.r+t.r)continue;
      if(canEat(g,t)){
        const worth=t.kind===RELIC?p.m*.35:t.kind===GLOB?t.worth*1.5:t.r*t.r*kinds[t.kind].gain;
        const score=(worth+p.m*.002)/(d+p.r*1.2);
        if(score>best){best=score;target=[dx/d,dy/d];}
      }else if(t.hunts&&d<t.r+p.r*(hunting(t)?4:2.3)*fear)flee.push([dx/d,dy/d,(t.r+p.r*4)/d]);
      else if(!t.hunts&&d<t.r+p.r*1.3)flee.push([dx/d,dy/d,.5]);
    }
    if(!target)target=heading[p.way];
    let top=-1e9;
    const safe=g.powers.mirror||g.powers.boots;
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
