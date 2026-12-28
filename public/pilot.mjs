import {DIRS,RELIC,GLOB,KING,BITE,EYE,COOL,FLIGHT,STING,canEat,canBite,minds,meal,heading,hunting,shelter,toughness,order,walkOf,aimOf,tiltOf,angleOf} from './world.mjs';

const STEP=DIRS/64; // It walks in 64 directions, and looks in all of them.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Steers by itself: the computer blobs, the title screen and the tests. It only sees
// what is on screen, and looks up once every `pace` ticks. `nerve` is its taste for rivals
// and `aim`, up to 1, is how steady it holds the gun. An `aim` of 0 never shoots.
export function pilot({pace=8,fear=1,sight=9,wobble=0,nerve=1,aim=1,random=Math.random}={}){
  const walk=walker({pace,fear,sight,wobble,nerve,random});
  let looked=-999,mark=null,off=0,view=null;
  return (g,p=g.p)=>{
    const way=walk(g,p);
    // Frog Boots are for leaping. Others only hop out of the way of something that jumps at them.
    const jump=p.powers.boots?way>0:g.time%16===0&&random()<.35*fear&&g.things.some(t=>t.prey===p&&t.mode==='lunge');
    if(g.time-looked>=pace*2||g.time<looked||mark&&(mark.dead||mark.mode==='run'||mark.hidden>g.time||mark.hp&&shelter(mark))){
      looked=g.time;
      mark=aim?target(g,p,nerve,view??angleOf(p.aim)):null;
      off=(random()-.5)*(.03+.3*(1-aim));
    }
    const dx=mark?mark.x-p.x:0,dy=mark?mark.y-p.y:0,d=Math.sqrt(dx*dx+dy*dy)||1e-9;
    const want=mark?Math.atan2(dy,dx)+off:angleOf((way||p.way)-1);
    view??=angleOf(p.aim);
    const turn=Math.atan2(Math.sin(want-view),Math.cos(want-view)),most=mark?.05+.13*aim:.05;
    view+=clamp(turn*.35,-most,most);
    // Shots start at the eyes, so look down at small things.
    const tilt=mark?Math.atan2((mark.z||0)+mark.r*.7-EYE*p.r-p.z,d):0;
    const fire=mark&&Math.abs(turn)<Math.atan(mark.r/d)*.8+.03&&d<(FLIGHT-1)*p.r+mark.r;
    return order(way,aimOf(view),tiltOf(tilt),fire,jump);
  };
}
// What is worth a shot: much food for little time.
function target(g,p,nerve,view){
  let best=0,mark=null;
  const look=(t,worth,shots,far)=>{
    const dx=t.x-p.x,dy=t.y-p.y,reach=far*p.r+t.r;
    if(dx>reach||dx<-reach||dy>reach||dy<-reach)return;
    const d=Math.sqrt(dx*dx+dy*dy)||1e-9;
    if(d>reach)return;
    const ahead=(dx*Math.cos(view)+dy*Math.sin(view))/d;
    const score=worth/(shots*COOL+20-12*ahead+d/p.r);
    if(score>best){best=score;mark=t;}
  };
  for(const t of g.things){
    if(t.dead||t.kind===RELIC||t.kind===GLOB||t.lands>g.time||t.hidden>g.time||t.mode==='run'||!minds(p,t))continue;
    if(t.kind===KING){if(!p.bit)look(t,canEat(p,t)?p.m*9:p.m*.15,canEat(p,t)?1:6,15);continue;}
    const shots=Math.ceil(toughness(p,t)*(1-t.dent)),mine=t.prey===p&&hunting(t);
    if(shots<=(mine?18:9))look(t,meal(t)*(mine?2:1)+p.m*.001,shots,11);
  }
  for(const b of g.blobs)if(b!==p&&!shelter(b)&&!b.powers.mirror){
    const shots=b.hp/(STING*clamp(p.r/b.r,.5,1.5));
    look(b,nerve*(b.m*.035+(canBite(b,p)?p.m*.08:0)),shots,8.5);
  }
  return mark;
}
function walker({pace,fear,sight,wobble,nerve,random}){
  let way=0,last=-99,since=0,x0=0,y0=0,detour=0;
  return (g,p=g.p)=>{
    if(g.time-last<pace&&g.time>last)return way;
    last=g.time;
    // Going nowhere? Try another way around for a moment.
    if(g.time-since>70){
      if(Math.abs(p.x-x0)+Math.abs(p.y-y0)<p.r*.8)detour=g.time+40+Math.floor(random()*50);
      since=g.time;x0=p.x;y0=p.y;
      if(detour>g.time)way=1+STEP*Math.floor(random()*64);
    }
    if(detour>g.time)return way;
    let best=0,target;
    const flee=[];
    for(const t of g.things){
      const dx=t.x-p.x,dy=t.y-p.y,far=(t.kind===KING&&!p.bit?40:sight)*p.r+t.r;
      if(dx>far||dx<-far||dy>far||dy<-far||t.dead||t.hidden>g.time||!minds(p,t))continue;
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
        const score=nerve*b.m*.09/(d+p.r*1.2);
        if(d<3*p.r+b.r&&score>best){best=score;target=[dx/d,dy/d];}
      }else if(b.r>p.r*BITE&&!p.spared&&d<b.r*1.6+p.r*3*fear)flee.push([dx/d,dy/d,(b.r+p.r*3)/d]);
    }
    if(!target)target=heading[p.way];
    let top=-1e9;
    const safe=p.powers.mirror||p.powers.boots;
    for(let k=1;k<=DIRS;k+=STEP){
      const [x,y]=heading[k];
      let score=x*target[0]+y*target[1]+.15*(k===way);
      if(!safe)for(const [u,v,w] of flee)score-=w*Math.max(0,x*u+y*v+.25)*1.6;
      if(score>top){top=score;way=k;}
    }
    if(wobble)way=1+(way-1+Math.round((random()-.5)*wobble)*STEP+DIRS)%DIRS;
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
  return pilot({pace:Math.round(64-28*skill),fear:.5+.4*skill,sight:4.2+2*skill,wobble:Math.round(20-11*skill),nerve:.15+.25*random(),aim:.05+.32*skill,random});
};
