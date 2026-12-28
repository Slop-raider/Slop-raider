// Which hunter to warn about: one that is coming for me and that I can't see. Only numbers here,
// no drawing, so that the sound, the arrow and the tests all go by the same answer.
import {lively,hunting,canEat,contact,SPEED,EYE,KING} from './world.mjs';

// So many ticks before the lunge it is time to hop. A hop that starts now, or within half a second
// from now, is still in the air when the hunter arrives. Any earlier and it would land too soon.
export const HOP=18;
const REACH=5.5; // From here on the arrow grows, in my own radii.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Where a thing is for whoever looks: is a good part of it on the screen, and if not, on which side?
// look: {yaw,pitch,lens}, with the lens as in Scene. `was` is the last answer, so that it doesn't flicker.
export function where(p,t,{yaw,pitch,lens},was={}){
  const r=t.r||0,c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x=(t.x-p.x)/p.r,y=(t.y-p.y)/p.r,ahead=x*c+y*s,right=y*c-x*s,up=(r*.9-(p.z||0))/p.r-EYE;
  const part=r/p.r*(was.seen?.6:.4),deep=ahead*cp+up*sp,wide=deep>0&&Math.abs(right)-part<deep*lens[0];
  const seen=wide&&Math.abs(up*cp-ahead*sp)-part<deep*lens[1];
  const turn=Math.abs(Math.atan2(right,ahead)),behind=turn>(was.side==='behind'?2.2:2.45);
  // In front of me, while I look at the sky or at my feet.
  const over=turn<(was.side==='ahead'?.6:.45);
  return {seen,side:seen||over?'ahead':behind?'behind':right<0?'left':'right'};
}
// About how many ticks until it can hurt me, and how far it still has to go in my own radii.
function reach(p,t){
  const gap=Math.max(0,(Math.hypot(t.x-p.x,t.y-p.y)-contact(p,t))/p.r),walk=gap/(.56*SPEED),jump=gap/(1.45*SPEED),wait=Math.max(0,t.wait);
  return {gap,eta:t.mode==='lunge'?jump:t.mode==='windup'?wait+jump:t.mode==='chase'?40+walk:40+wait+walk};
}
// The most urgent hunter out of sight: {t,side,near,hop}, or null. near: 0 far away to 1 right here.
export function threat(g,look,last=null){
  const {p}=g;
  let found=null,least=Infinity;
  if(g.over)return null;
  const shield=Math.max(p.safe,p.powers.mirror||0);
  for(const t of lively(g)){
    if(t.prey!==p||!hunting(t)||t.dead||t.hidden>g.time||canEat(p,t)||t.kind===KING&&p.bit)continue;
    const mine=last?.t===t,{gap,eta}=reach(p,t);
    // Nothing to fear while a bubble or Mirror Mail lasts longer than it needs.
    if(eta<shield)continue;
    const {seen,side}=where(p,t,look,mine?last:{seen:true});
    const urgent=eta-(mine?15:0);
    if(seen||urgent>=least)continue;
    least=urgent;
    found={t,side,near:clamp(1-gap/REACH,0,1),hop:t.mode==='lunge'||t.mode==='windup'&&t.wait<=HOP};
  }
  return found;
}
