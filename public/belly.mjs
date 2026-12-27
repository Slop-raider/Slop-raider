import {SPEED} from './world.mjs';
// What a blob has just eaten still sticks out of it for a few seconds. This is only
// for the eye: the simulation and the server know nothing about it.
const SHOWN=3; // More would hide the blob, and cost a phone too much.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// From 0 for a coin to 1 for the moon.
export const depth=r=>clamp(Math.log(r/.5)/Math.log(124),0,1);

export class Belly{
  list=[];lean=0;swing=0;quiet=999;
  // Returns the meal that had to make room, if that is worth a burp.
  eat({kind,key,look=0,royal=false,r},p){
    // Relics are powers and globs are slop already.
    if(typeof kind!=='number')return;
    let slot=0,out;
    while(this.list.some(m=>m.slot===slot))slot++;
    if(slot>=SHOWN){
      // A row of coins may not push out a house, or flicker.
      out=this.list.filter(m=>m.kind<kind||m.kind===kind&&m.age>=60).sort((a,b)=>a.kind-b.kind||b.age-a.age)[0];
      if(!out)return;
      this.drop(out);
      slot=out.slot;
    }
    this.list.push({slot,kind,key,look,royal,r,size:.24+.13*Math.min(1,r/p.r),age:0,stay:Math.round(200+130*depth(r))});
    if(!out||this.quiet<150)return;
    this.quiet=0;
    return out;
  }
  drop(meal){this.list=this.list.filter(m=>m!==meal);}
  // Somebody else turned out to have it.
  lose(key){this.list=this.list.filter(m=>m.key!==key);}
  // One tick. Returns what has just been digested, one thing at a time.
  step(p){
    this.swing=(this.swing+(clamp(p.vx/(p.r*SPEED),-1.6,1.6)-this.lean)*.1)*.88;
    this.lean+=this.swing;
    this.quiet++;
    for(const m of this.list)m.age++;
    const done=this.quiet>=30&&this.list.find(m=>m.age>=m.stay);
    if(!done)return;
    this.drop(done);
    this.quiet=0;
    return done;
  }
}
// How far a meal sticks out: it pops up a bit too far, and sinks in at the end.
export const height=({age,stay})=>clamp(age<8?age/8*1.25:age<14?1.25-(age-8)/6*.25:(stay-age)/14,0,age<14?1.25:1);
