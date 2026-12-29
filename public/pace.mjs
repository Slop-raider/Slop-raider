// Watches how long frames take, and says how much there should be to draw: level 0 is everything.
// Fewer pixels only help a phone that is busy drawing. If they don't, it gets its sharp picture back.
export const PIXELS=[1,.82,.68,.55],DUST=[1,.7,.45,.3];
const SLOW=.0205;
export class Pace{
  level=0;#sum=0;#n=0;#from=-1;#before=0;#settle=0;#hold=0;#wait=30;#good=0;#patience=20;
  // dt in seconds. True if the level is another one now.
  feed(dt){
    // The page was away, or something else came in between.
    if(!(dt>0)||dt>.25)return false;
    // Let new pictures settle without waiting another whole sampling window.
    if(this.#settle>0){this.#settle-=dt;return false;}
    this.#sum+=dt;this.#n++;
    if(this.#n<45&&this.#sum<.9)return false;
    const sum=this.#sum,mean=sum/this.#n,was=this.level;
    this.#sum=this.#n=0;
    // A cap at 30 fps shouldn't prevent us responding to a later drop to 20.
    if(this.#hold&&mean>this.#before*1.25){this.#hold=0;this.#wait=30;}
    this.#hold=Math.max(0,this.#hold-sum);
    if(mean<=SLOW){
      this.#from=-1;this.#good+=sum;
      if(this.level&&this.#good>this.#patience){this.level--;this.#good=0;this.#patience*=2;}
    }else{
      this.#good=0;
      if(this.#from>=0&&mean<this.#before*.93)this.#from=-1; // That helped, so go on from here.
      if(this.#from>=0&&this.level===PIXELS.length-1){
        // Probably a battery saver that allows no more than 30 frames.
        this.level=this.#from;this.#from=-1;this.#hold=this.#wait;this.#wait*=2;
      }else if(!this.#hold&&this.level<PIXELS.length-1){
        if(this.#from<0){this.#from=this.level;this.#before=mean;}
        this.level++;
      }
    }
    if(this.level!==was)this.#settle=.25;
    return this.level!==was;
  }
}
