// Grumpy ghosts: what they look like, and where they are while they haunt somebody.
import {HZ} from './world.mjs';
import {COLORS,HATS,INK,PAPER,disc,poly} from './look.mjs';
import {stamp} from './stamp.mjs';

// About as big as a blob: 1 wide to each side, with its middle at -.6. Arms crossed, or up for a "boo!".
function art(c,color,boo){
  c.lineCap=c.lineJoin='round';
  const arm=()=>{
    for(const s of [-1,1])for(const [g,fill] of [[.1,INK],[0,color.light]]){
      c.save();
      if(boo){c.translate(s*1.02,-.95);c.rotate(s*.6);disc(c,0,0,.2+g,.36+g,fill);}
      else{c.translate(s*.27,-.17-s*.07);c.rotate(s*.2);disc(c,0,0,.46+g,.15+g,fill);}
      c.restore();
    }
  };
  if(boo)arm();
  c.beginPath();c.moveTo(-.9,.3);
  c.bezierCurveTo(-1.02,-.7,-.86,-1.6,0,-1.6);c.bezierCurveTo(.86,-1.6,1.02,-.7,.9,.3);
  // A hem that waves.
  c.quadraticCurveTo(.76,.62,.55,.3);c.quadraticCurveTo(.28,-.02,.12,.32);c.quadraticCurveTo(-.06,.66,-.28,.32);c.quadraticCurveTo(-.52,-.02,-.64,.3);c.quadraticCurveTo(-.82,.58,-.9,.3);
  c.closePath();
  c.strokeStyle=INK;c.lineWidth=.26;c.stroke();c.fillStyle=color.light;c.fill();
  c.save();c.translate(-.5,-1.1);c.rotate(.5);disc(c,0,0,.12,.26,PAPER);c.restore();
  for(const s of [-1,1]){
    disc(c,s*.33,-.84,.25,.29,INK);disc(c,s*.33,-.84,.19,.23,'#ffffff');
    disc(c,s*.33+(boo?0:.07),-.81+(boo?0:.05),.1,.13,INK);
    // Cross eyebrows come with a heavy eyelid.
    if(!boo)poly(c,INK,s*.06,-.92,s*.6,-1.24,s*.64,-1.08,s*.1,-.76);
    disc(c,s*.62,-.55,.13,.08,color.main);
  }
  if(boo){disc(c,0,-.3,.25,.3,INK);disc(c,0,-.17,.15,.13,'#ff7d8c');}
  else{
    c.lineWidth=.1;c.strokeStyle=INK;c.beginPath();c.moveTo(-.16,-.43);c.quadraticCurveTo(0,-.56,.16,-.43);c.stroke();
    arm();
  }
}
// scale: real pixels in one unit.
export function ghost(c,{color,hat=0,boo=false,t=0},scale){
  stamp(c,'ghost'+(boo?'boo':'')+color,scale,-1.4,-1.8,2.8,2.6,g=>art(g,COLORS[color],boo));
  const style=HATS[hat];
  if(!hat||!style)return;
  c.save();c.translate(0,-1.42);
  if(style.animated)style.draw(c,t);else stamp(c,'hat'+hat,scale,-1.34,-1.66,2.68,2.5,g=>style.draw(g));
  c.restore();
}
// Moves everything that haunts. It flies in a bow to its victim, then hangs on behind their back.
export function drift(island,now,dt){
  const crowd=new Map();
  for(const h of island.haunts.values()){
    const v=island.players.get(h.to);
    if(!v||v.sx===undefined){h.shown=false;continue;}
    const n=crowd.get(h.to)||0;
    crowd.set(h.to,n+1);
    // Two behind the same back float side by side.
    const ux=Math.cos(v.sd),uy=Math.sin(v.sd),side=n?(n%2?1:-1)*Math.ceil(n/2)*2:0;
    // Further back when they walk up the screen, or its hat would be in their face.
    const back=2.7+Math.max(0,-uy)*1.6,x=v.sx-ux*back-uy*side,y=v.sy-uy*back+ux*side,u=Math.min(1,Math.max(0,(now-h.from)/(h.start-h.from)));
    if(u<1){
      const e=u*u*(3-2*u);
      h.sx=h.x+(x-h.x)*e;h.sy=h.y+(y-h.y)*e;h.z=4*u*(1-u)*5;
    }else{
      const s=h.shown&&dt?Math.min(1,dt*9):1;
      h.sx+=(x-h.sx)*s;h.sy+=(y-h.sy)*s;h.z=0;
      if(!Number.isFinite(h.sx)){h.sx=x;h.sy=y;}
    }
    h.shown=true;h.there=u>=1;
  }
}
// Whole seconds of haunting to go. Its way there doesn't count.
export const secondsLeft=(h,now)=>Math.max(0,Math.ceil((h.until-Math.max(now,h.start))/HZ));
