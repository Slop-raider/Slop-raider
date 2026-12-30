// Messages in bottles, on the island: the glass, the paper, the stamps and the ducklings who read it out.
import {MID,RADIUS,BOTTLE} from './world.mjs';
import {COLORS,INK,PAPER,YELLOW,disc,poly,slab} from './look.mjs';
import {stamp} from './stamp.mjs';
import {waddle} from './ducks.mjs';

const GLASS='#7fdcc0',SHADE='#3fae93',SHINE='#d8fff2',CORK='#c98a4b';
// Upright, with its middle at 0,0 and about 2 high.
function glass(c,full){
  slab(c,-.62,-.5,1.24,1.5,.34,INK);slab(c,-.31,-1.02,.62,.8,.12,INK);slab(c,-.25,-1.22,.5,.36,.1,INK);
  slab(c,-.5,-.38,1,1.26,.26,GLASS);slab(c,-.19,-.92,.38,.7,.06,GLASS);
  slab(c,.2,-.3,.3,1.12,.15,SHADE);slab(c,-.42,.62,.84,.22,.11,SHADE);
  if(full){
    // Rolled up, with a red ribbon.
    c.save();c.translate(-.02,.22);c.rotate(.16);slab(c,-.26,-.46,.5,.94,.1,INK);slab(c,-.19,-.39,.36,.8,.06,PAPER);slab(c,-.26,-.06,.5,.17,.03,'#ff4f79');c.restore();
    slab(c,-.16,-1.15,.32,.3,.06,CORK);
  }else slab(c,-.13,-1.12,.26,.2,.04,SHADE);
  slab(c,-.39,-.18,.13,.62,.06,SHINE);disc(c,-.32,.58,.065,.065,SHINE);
}
export function bottle(c,full,scale){stamp(c,'bottle'+(full?1:0),scale,-.75,-1.35,1.5,2.5,g=>glass(g,full));}

// What a stranger can say with one tap. About 1 in every direction.
export function sticker(c,kind,scale){
  stamp(c,'sticker'+kind,scale,-1.1,-1.1,2.2,2.2,g=>{
    if(kind===0)for(const [s,fill] of [[1,INK],[.78,'#ff5f86']]){
      g.fillStyle=fill;g.beginPath();g.moveTo(0,.92*s);g.bezierCurveTo(-1.35*s,-.05*s,-.95*s,-1.05*s,0,-.42*s);g.bezierCurveTo(.95*s,-1.05*s,1.35*s,-.05*s,0,.92*s);g.closePath();g.fill();
    }else if(kind===1){
      disc(g,0,0,.95,.95,INK);disc(g,0,0,.79,.79,YELLOW);
      g.strokeStyle=INK;g.lineWidth=.15;g.lineCap=g.lineJoin='round';g.beginPath();
      for(const s of [-1,1]){g.moveTo(s*.55,-.4);g.lineTo(s*.2,-.2);g.lineTo(s*.55,-.02);}
      g.stroke();
      g.fillStyle=INK;g.beginPath();g.moveTo(-.48,.16);g.quadraticCurveTo(0,.24,.48,.16);g.quadraticCurveTo(.36,.68,0,.68);g.quadraticCurveTo(-.36,.68,-.48,.16);g.closePath();g.fill();
      disc(g,0,.52,.2,.11,'#ff7d8c');
    }else{
      for(const [s,fill] of [[1,INK],[.76,'#59bdf5']]){
        g.fillStyle=fill;g.beginPath();g.moveTo(0,-1.02*s);g.bezierCurveTo(.3*s,-.4*s,.78*s,-.05*s,.72*s,.34*s);g.bezierCurveTo(.66*s,1.12*s,-.66*s,1.12*s,-.72*s,.34*s);g.bezierCurveTo(-.78*s,-.05*s,-.3*s,-.4*s,0,-1.02*s);g.closePath();g.fill();
      }
      disc(g,-.24,.3,.11,.2,'#e2f7ff');
    }
  });
}
export function webfoot(c,x,y,s,turn,color='#ff8123'){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(s,s);
  poly(c,color,-.12,.75,-.8,-.5,-.36,-.3,0,-.85,.36,-.3,.8,-.5,.12,.75);
  c.restore();
}
// The best loop of somebody's life as a line in their color, with little footprints for a signature. d: x and y in twentieths.
// The ducklings can't draw loops: theirs is one big footprint.
export function doodle(c,{d,c:id},x,y,r,see=1){
  const color=COLORS[id];
  if(!color)return webfoot(c,x,y,r*.95,-.14,'#ff9626');
  if(d){
    c.beginPath();
    for(let i=0;i<d.length;i+=2)c.lineTo(x+d[i]/20*r*.62,y-r*.12+d[i+1]/20*r*.62);
    c.closePath();c.globalAlpha=see*.3;c.fillStyle=color.main;c.fill();c.globalAlpha=see;
    c.strokeStyle=color.main;c.lineWidth=Math.max(1.5,r*.12);c.lineJoin='round';c.stroke();
  }else disc(c,x,y-r*.12,r*.42,r*.42,color.main);
  for(let i=0;i<3;i++)webfoot(c,x+r*(.32+i*.29),y+r*(.92-(i%2)*.14),r*.15,.7+i*.12);
}

const out=(x,y,d)=>{const a=Math.atan2(y-MID,x-MID);return [MID+Math.cos(a)*d,MID+Math.sin(a)*d];};
// Where it is while the waves roll it in, and how far it has turned. It comes to rest at an angle.
export function washing(b,now,t,calm){
  const u=calm?1:Math.min(1,Math.max(0,(now-b.at)/BOTTLE.roll)),e=1-(1-u)**2,[x0,y0]=out(b.x,b.y,RADIUS+7),way=b.x<x0?-1:1;
  return {x:x0+(b.x-x0)*e,y:y0+(b.y-y0)*e,u,z:u<1?Math.abs(Math.sin(u*Math.PI*3))*(1-u)*.9:0,turn:1.15*way-way*(1-e)*14+(u<1||calm?0:Math.sin(t*1.7+b.id)*.05)};
}
// From somebody who didn't make it home, or from the beach where nobody wanted it, back into the sea.
export function ebb(x,y){
  const [ex,ey]=out(x,y,RADIUS+5);
  return {x0:x,y0:y,x,y,ex,ey,t:0,dur:Math.min(2.6,.7+Math.hypot(ex-x,ey-y)/26)};
}

// The ducklings around whoever has just popped the cork. Nobody stands still here, so they run along.
// The first one reads, very seriously.
const SEATS=[[-2.2,.7],[2.2,.65],[-1.3,1.8],[1.35,1.75]];
export function audience(me,letter,t,dt){
  const age=t-letter.at,left=letter.gone?Math.max(0,1-(t-letter.gone)*4):1,ease=Math.min(1,dt*13);
  if(age<.1||!left)return [];
  letter.flock??=SEATS.map(([dx,dy])=>({x:me.sx+dx*.4,y:me.sy+dy*.4}));
  return SEATS.map(([dx,dy],i)=>{
    const d=letter.flock[i];
    d.x+=(me.sx+dx-d.x)*ease;d.y+=(me.sy+dy-d.y)*ease;
    return {x:d.x,y:d.y,duckling:i,pop:Math.min(1,Math.max(0,(age-.1-i*.12)*5))*left,face:dx<0?1:-1};
  }).filter(d=>d.pop>0);
}
export function listener(c,{duckling:i,face,pop},letter,t,scale,calm){
  const reading=!i&&letter.word<3&&!letter.sent,step=calm?0:Math.sin(t*19+i*2.2);
  c.save();c.translate(0,calm?0:-Math.abs(step)*.12);c.scale(pop,pop);
  waddle(c,{size:1.2,face,step,open:reading&&(calm||Math.sin(t*13)>-.2),cheer:!!letter.sent&&i>0,tilt:i?face*.1:face*.05},scale*1.2);
  if(!i&&!letter.sent){
    // The paper is nearly as big as the reader.
    c.translate(face*.78,.02);c.rotate(face*-.1);
    slab(c,-.36,-.44,.72,.86,.08,INK);slab(c,-.29,-.37,.58,.72,.04,PAPER);
    for(let k=0;k<3;k++)slab(c,-.2,-.24+k*.18,k===2?.24:.4,.07,.03,'#a596c4');
  }
  c.restore();
}
