// A computer racer. It draws legs like people do: a bit late, a bit crooked and sometimes the wrong ones.
import {LINES,cleanLine} from './legs.mjs';
import {NEED} from './track.mjs';

export const BOTS=['BEEP','MO','DOT','PIP','BLIP','GUS','TOOT','ZIP','BOLT','NUB'];
export class Bot{
  constructor(random){
    this.random=random;this.slow=random();
    this.size=.44+random()*.38;
    this.shape='';this.due=.2+random()*1.2;this.next='wheel';
  }
  draw(shape){
    const {random:r}=this;
    this.shape=shape;
    const size=shape==='small'?.7+r()*.12:1.85*(shape==='spikes'?Math.max(.8,this.size+.1):this.size),off=[r()*.16-.08,r()*.16-.08];
    const wild=shape==='small'?1:4;
    return cleanLine(LINES[shape](size).map((v,i)=>Math.round(v+(off[i%2]*50+(r()-.5)*3)*(wild/4))));
  }
  // Returns a line when it has finished one.
  think(time,racer,track){
    const {random:r}=this;
    const ahead=NEED[track.section(racer.runner.x+1.5+(1-this.slow)*2.5).kind]||'wheel';
    const here=NEED[track.section(racer.runner.x-.8).kind];
    // Not too eager to let go of small legs while the roof is still there.
    const want=here==='small'&&this.shape==='small'?'small':ahead;
    if(!this.next&&want!==this.shape){
      this.next=r()<.12+this.slow*.12?['wheel','spikes','small'][Math.floor(r()*3)]:want;
      this.due=time+.8+this.slow*1.7+r()*.9;
    }
    if(!this.next&&time-racer.since>2.6){this.next=r()<.75?want:'spikes';this.due=time+.6+r()*.8;racer.since=time;}
    if(this.next&&time>=this.due){const shape=this.next;this.next='';return this.draw(shape);}
  }
}
