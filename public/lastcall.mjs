// The last call before the moon lands: how long it takes, where I stand and what to do. Only numbers
// and words here, no drawing, so that the glass, the ticking and the tests all agree.
import {ranking,size} from './world.mjs';

export const LAST=5; // This many seconds at the end tick out loud.
export const nth=n=>n+(['st','nd','rd'][n-1]||'th');
// How much I have to grow to be bigger than the biggest, never too little: in tenths below one metre.
export const lacks=gap=>gap<.9?(Math.floor(gap*10+1e-6)+1)/10:Math.floor(gap+1e-6)+1;

// Null while the moon still hangs in the sky.
export function lastCall(g){
  const {moon,p}=g;
  if(!moon||g.over)return null;
  const seconds=Math.max(1,Math.ceil(moon.wait/60)),table=ranking(g),rank=1+table.indexOf(p),grow=rank>1?lacks(size(table[0].r)-size(p.r)):0;
  return {seconds,rank,grow,line:(g.bites?'King bitten! Moon falls in ':'Moon falls in ')+seconds,
    advice:nth(rank)+': '+(grow?'grow '+grow+' m to take the lead':'stay biggest!')};
}
