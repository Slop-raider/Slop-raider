// Where to put the gold crown marker once you are bigger than the Slop King. Only numbers here,
// no drawing, so that the sound, the edge pointer, the overhead prompt and the tests all agree.
import {kingAction,size,EYE} from './world.mjs';

export const PROMPT='SHOOT TO BITE!';
// Ticks before the ready chime can play again if you shrink and grow back, preventing jitter repeats.
export const CHIME_WAIT=90;

// Returns {t,seen,side,dir,meters,dist} when you can bite the Slop King, or null otherwise.
// look: {yaw,pitch,lens}, with the lens as in Scene. `was` is the last answer, so edges never flicker.
export function kingBeacon(g,look,was=null){
  if(g.over||kingAction(g)!=='bite')return null;
  const {p,king:t}=g,{yaw,pitch,lens}=look;
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const dx=t.x-p.x,dy=t.y-p.y,dist=Math.hypot(dx,dy);
  const gap=Math.max(0,dist-p.r-t.r),meters=Math.max(1,Math.round(size(gap)));
  const x=dx/p.r,y=dy/p.r,ahead=x*c+y*s,right=y*c-x*s,up=(t.r*1.1-(p.z||0))/p.r-EYE;
  const deep=ahead*cp+up*sp,vert=up*cp-ahead*sp;
  // Require the King's body to be cleanly inside the view before switching to the overhead prompt.
  const limX=was?.seen?.98:.88,limY=was?.seen?.96:.85;
  const seen=deep>(was?.seen?.1:.2)&&Math.abs(right)<deep*lens[0]*limX&&Math.abs(vert)<deep*lens[1]*limY;
  const bearing=Math.atan2(right,ahead),turn=Math.abs(bearing);
  const over=deep>0&&turn<(was?.side==='ahead'?.55:.42);
  let side;
  if(seen||over)side='ahead';
  else if(turn>2.85&&(was?.side==='left'||was?.side==='right'))side=was.side;
  else side=right<0?'left':'right';
  const dir=side==='ahead'?(vert>=0?'up':'down'):side;
  return {t,seen,side,dir,meters,dist};
}
