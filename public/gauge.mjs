// How tough something is for me, as a mark in the middle of the screen. Only numbers here, no
// drawing, so that the crosshair, the glint and the tests all go by the same answer.
import {canEat,toughness,skittish,kingAction,kingFloor,kingTop,shapes,KING,COIN} from './world.mjs';

// More shots than this is a lock: whatever is more than twice as big as me. The ring has as many
// beads, so every hit takes at least one away.
export const LOCK=32;
export const NEARBY=13; // How far away a lock that opens still counts, in my own radii.
const REST=24; // Ticks between two glints, so that each can be seen.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// {mark:'dots',left} for one or two shots, {mark:'ring',part} for what is left of more work,
// {mark:'lock'} for much too big, or null when shots don't help.
export function gauge(g,t){
  const {p}=g;
  if(t.kind===KING){
    const action=kingAction(g);
    if(action==='bite')return {mark:'dots',left:1};
    if(action==='grow')return {mark:'lock'};
    if(action!=='shrink')return null;
    // He shrinks until I am bigger, or until he shrinks no more.
    const goal=Math.max(p.r,kingFloor(g)),top=Math.max(t.r,kingTop(g));
    return {mark:'ring',part:clamp((t.r-goal)/(top-goal||1),0,1)};
  }
  if(typeof t.kind!=='number'||t.mode==='run')return null;
  const all=toughness(p,t);
  if(all>LOCK)return {mark:'lock'};
  // The first shot only makes it run, so don't promise anything.
  if(skittish(p,t))return {mark:'ring',part:1};
  // The same sum as in `strike`: it gives in beyond .999.
  const left=Math.max(1,Math.floor((.999-t.dent)*all+1e-9)+1);
  return left<=2?{mark:'dots',left}:{mark:'ring',part:clamp(1-t.dent,0,1)};
}

// Keeps an eye on every lock nearby, and says when one opens because I grew. Each thing once.
export class Locks{
  shut=new Set();told=new Set();open=new Map();last=-99;
  // `sees` tells whether a thing is on the screen: it waits until I look its way.
  step(g,now,sees){
    const {p}=g,{shut,told,open}=this;
    if(g.over)return null;
    for(const t of g.things){
      const {key}=t;
      if(t.kind===COIN||typeof t.kind!=='number'||told.has(key))continue;
      if(t.dead||t.hidden>g.time||Math.hypot(t.x-p.x,t.y-p.y)-t.r>NEARBY*p.r){shut.delete(key);open.delete(key);continue;}
      const mark=gauge(g,t)?.mark;
      if(mark==='lock'){shut.add(key);open.delete(key);}
      else if(mark&&shut.delete(key))open.set(key,t);
    }
    if(!open.size||now-this.last<REST)return null;
    let best=null,least=Infinity;
    for(const [key,t] of open){
      // By now it is just food, or somebody else had it.
      if(t.dead||canEat(p,t)&&t.kind!==KING||!g.things.includes(t)){open.delete(key);continue;}
      const far=Math.hypot(t.x-p.x,t.y-p.y)-t.r;
      if(far<least&&sees(t)){least=far;best=t;}
    }
    if(!best)return null;
    open.delete(best.key);told.add(best.key);
    this.last=now;
    return best;
  }
}
// How high the middle of a thing is, for the glint on it.
export const waist=t=>t.r*shapes[t.kind][1]*.5;
