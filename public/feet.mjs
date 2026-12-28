// Two tiny feet in mismatched socks that kick up whenever you hop, wiggle their toes
// all the way down on the first hop, turn into big green boots with Frog Boots on,
// and tuck back into the slop when you land.
import {LEAP} from './world.mjs';

export const KICK=8, TUCK=10, WIGGLES=4;

export class Feet{
  hops=0;
  wiggled=false;
  state='in';
  age=0;
  boots=false;
  wiggle=false;

  kick(boots=false){
    this.hops++;
    this.boots=!!boots;
    this.wiggle=!this.boots&&!this.wiggled;
    if(this.wiggle)this.wiggled=true;
    this.state='air';
    this.age=0;
  }
  // Starts tucking back into the slop. Returns true once per landing.
  land(){
    if(this.state!=='air')return false;
    this.state='tuck';
    this.age=0;
    return true;
  }
  // Keeps in sync even if a network correction skips a leap or land event.
  step(p){
    if(p.leap>0){
      if(this.state!=='air')this.kick(!!p.powers.boots);
      else{
        if(p.powers.boots){this.boots=true;this.wiggle=false;}
        this.age++;
      }
      return '';
    }
    if(this.state==='air'){this.land();return 'tuck';}
    if(this.state==='tuck'&&++this.age>=TUCK){
      this.state='in';
      this.age=0;
      this.wiggle=false;
    }
    return '';
  }
  // Where the left and right feet sit in `scene.hold` coordinates, or null when tucked away.
  pose(p,wide,zoom,touch=false){
    if(this.state==='in')return null;
    const {boots,wiggle,state,age}=this,zscale=zoom/.7,narrow=wide<1;
    let show;
    if(state==='air'){
      const u=Math.max(0,Math.min(1,1-p.leap/LEAP)),k=Math.min(1,age/KICK);
      const ease=1-(1-k)**3+.08*Math.sin(k*Math.PI),arc=Math.sin(u*Math.PI);
      show=Math.min(1.06,ease*(.86+.15*arc));
    }else{
      const q=Math.min(1,age/TUCK);
      show=.86*(1-q*q);
    }
    const s=boots?(narrow?.014:.0185):(narrow?.0115:.015);
    const spread=Math.min(boots?.25:.20,(boots?.21:.18)*wide*zscale);
    // Keep clear of the slop gun on the right, and above the bottom-center face on touch screens.
    const shift=narrow?.13:.08;
    const hiddenZ=-(boots?1.26:1.08)*zscale;
    const upZ=-(boots?.8:.66)*zscale+(touch?(narrow?.19:.08)*zscale:0);
    const baseZ=hiddenZ+(upZ-hiddenZ)*show;
    const baseY=(boots?1.08:.98)+.12*(1-show);
    const list=[0,1].map(side=>{
      const sign=side?-1:1,alt=state==='air'?Math.sin(age*.22+side*Math.PI):0;
      const dance=wiggle&&state==='air'?Math.sin(age*.6+side*Math.PI):0;
      const frame=!boots&&wiggle&&state==='air'?1+(Math.floor(age/3)+side*2)%WIGGLES:0;
      return {
        side,boots,frame,s,
        at:[shift+sign*spread,baseY-(boots?.02:.015)*alt,baseZ+(boots?.025:.02)*zscale*alt+.012*zscale*dance],
        tilt:-.32+.56*show+(boots?.06:.05)*alt+.05*dance,
        turn:-sign*(boots?.14:.13),
        roll:sign*.05+.08*dance
      };
    });
    return {boots,wiggle:wiggle&&state==='air',show,list};
  }
}
