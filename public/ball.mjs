// The giant beach ball: a few ready-made pictures that turn, squash and hop.
import {BALL,MID} from './world.mjs';
import {COLORS,INK,PAPER,YELLOW,disc} from './look.mjs';
import {stamp} from './stamp.mjs';
import {TILT} from './ground.mjs';

export const HIGH=3.4; // How high a full hop goes.
export const CONFETTI=['#ff4f79',YELLOW,'#3f8cff','#2fc45c',PAPER];
const arc=x=>4*x*(1-x);

// The stripes, one wide to each side around 0,0. They meet at a button that is a bit off the middle.
function stripes(c,by){
  const own=COLORS[by],fills=own?[own.main,PAPER,own.dark,PAPER,own.main,PAPER]:['#ff4f79',PAPER,YELLOW,PAPER,'#3f8cff',PAPER];
  disc(c,0,0,1,1,INK);
  c.save();c.beginPath();c.ellipse(0,0,.9,.9,0,0,2*Math.PI);c.clip();
  const X=.24,Y=-.2;
  fills.forEach((fill,i)=>{
    const a=i*Math.PI/3,b=a+Math.PI/3,mid=(a+b)/2,bulge=.32;
    c.fillStyle=fill;c.beginPath();c.moveTo(X,Y);
    // Bent seams make it look round.
    c.quadraticCurveTo(X+Math.cos(a+bulge)*.6,Y+Math.sin(a+bulge)*.6,Math.cos(a)*1.3,Math.sin(a)*1.3);
    c.lineTo(Math.cos(mid)*1.7,Math.sin(mid)*1.7);c.lineTo(Math.cos(b)*1.3,Math.sin(b)*1.3);
    c.quadraticCurveTo(X+Math.cos(b+bulge)*.6,Y+Math.sin(b+bulge)*.6,X,Y);
    c.closePath();c.fill();
  });
  c.restore();
  disc(c,X,Y,.2,.2,INK);disc(c,X,Y,.13,.13,own?own.light:PAPER);
}
// The light stays where it is while the stripes turn.
function shine(c){
  c.save();c.beginPath();c.ellipse(0,0,.9,.9,0,0,2*Math.PI);c.clip();
  c.globalAlpha=.2;c.strokeStyle=INK;c.lineWidth=.42;c.beginPath();c.ellipse(-.16,-.2,1.02,1.02,0,0,2*Math.PI);c.stroke();
  c.globalAlpha=.85;c.save();c.translate(-.42,-.5);c.rotate(-.7);disc(c,0,0,.25,.13,'#ffffff');c.restore();
  disc(c,-.66,-.18,.07,.09,'#ffffff');
  c.globalAlpha=1;c.restore();
}
// Stands on 0,0. squash: -1 to 1, above 0 it is flat.
export function beachBall(c,{by=0,roll=0,squash=0},scale){
  c.save();c.scale(1+squash*.24,1-squash*.24);c.translate(0,-1);
  c.save();c.rotate(roll);stamp(c,'beachball'+by,scale,-1.05,-1.05,2.1,2.1,g=>stripes(g,by));c.restore();
  stamp(c,'beachshine',scale,-1.05,-1.05,2.1,2.1,shine);
  c.restore();
}
export function ballIcon(c,by,scale){stamp(c,'beachicon'+by,scale,-1.1,-1.1,2.2,2.2,g=>{stripes(g,by);shine(g);});}

// How it lies, wobbles or flies at tick `now`. It bounces in from the side when it is new.
export function ballPose(b,at,now,t,calm){
  if(at.flying){
    const near=Math.min(at.u*(b.to-b.from),(1-at.u)*(b.to-b.from)),way=Math.sign(b.x1-b.x0)||1;
    return {x:at.x,y:at.y,z:Math.max(0,at.z)*HIGH,roll:way*(now*.2),squash:calm?0:near<2.5?.9*(1-near/2.5):-.3*arc(at.u)};
  }
  const age=Math.max(0,now-b.at),u=Math.min(1,age/42);
  if(u<1&&!calm){
    const left=1-u;
    return {x:b.x+left*left*9,y:b.y,z:Math.abs(Math.cos(u*Math.PI*2.5))*left*left*7,roll:-left*left*4,squash:0};
  }
  const sway=calm?0:Math.sin(t*2.3);
  return {x:b.x+sway*.35,y:b.y,z:calm?0:Math.max(0,Math.sin(t*4.6))*.22,roll:sway*.2,squash:calm?0:Math.sin(t*4.6)*-.12};
}
// The way ahead: dots to the next bounce, and a ring where it lands. Get in front of it there.
export function ballPath(c,b,at,color,ground,lift,seen){
  const dx=b.x1-at.x,dy=b.y1-at.y,far=Math.hypot(dx,dy);
  if(!seen(b.x1,b.y1,BALL.hop*1.5))return;
  ground(0,-lift);
  for(const [r,fill] of [[.42,INK],[.27,color.light]]){
    c.fillStyle=fill;c.beginPath();
    for(let s=far-BALL.stamp-.8;s>BALL.r;s-=1.7){const x=b.x1-dx/far*s,y=b.y1-dy/far*s;c.moveTo(x+r,y);c.ellipse(x,y,r,r,0,0,2*Math.PI);}
    c.fill();
  }
  const r=BALL.stamp+.9*(1-at.u);
  for(const [ink,wide] of [[INK,.5],[color.light,.26]]){c.strokeStyle=ink;c.lineWidth=wide;c.beginPath();c.ellipse(b.x1,b.y1,r,r,0,0,2*Math.PI);c.stroke();}
}
// Nobody looped it: the wind takes it back to the sea. t in seconds, null once it is gone.
export function blownAway({x,y,t}){
  const a=Math.hypot(x-MID,y-MID)>1?Math.atan2(y-MID,x-MID):0,d=t*t*9;
  if(t>3.6)return null;
  return {x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,z:Math.abs(Math.sin(t*5))*(.6+t*.5),roll:(Math.cos(a)<0?-1:1)*d/BALL.r*TILT,fade:Math.min(1,(3.6-t)*2)};
}
