// Hermit crab, its three silly houses (teapot, boot, tiny castle), and the house armor look.
import {HATS,INK,PAPER,YELLOW,ROYAL_SCALE,disc,poly,slab,star,coronet,crown} from './look.mjs';
import {stamp} from './stamp.mjs';

export const HOUSE_COLORS=[
  null,
  ['#39c2b8','#8bf2e8','#fff8e6'], // Teapot
  ['#a8602c','#d48c4f','#693617'], // Boot
  ['#b5aec7','#e0dbf0','#ff4f79']  // Tiny castle
];
export const ROOF_Y=[0,-1.84,-1.82,-1.94];
const WIN_Y=[0,-.76,-.74,-.76];

// Static house artwork centred on (0,0) with bottom around +.32 and roof around -1.9.
function houseArt(c,kind){
  c.lineCap=c.lineJoin='round';
  if(kind===1){
    // TEAPOT: curly handle left, curved spout right, domed lid with knob, porthole window.
    c.strokeStyle=INK;c.lineWidth=.44;c.beginPath();
    c.moveTo(-.88,-1.18);c.bezierCurveTo(-1.66,-1.3,-1.68,-.18,-.9,-.3);c.stroke();
    c.strokeStyle='#39c2b8';c.lineWidth=.22;c.beginPath();
    c.moveTo(-.88,-1.18);c.bezierCurveTo(-1.66,-1.3,-1.68,-.18,-.9,-.3);c.stroke();
    // Spout
    poly(c,INK,.8,-.3,1.52,-.78,1.62,-1.32,1.22,-1.36,1.16,-.92,.72,-.86);
    poly(c,'#39c2b8',.8,-.42,1.4,-.82,1.48,-1.24,1.32,-1.26,1.24,-.84,.76,-.76);
    disc(c,1.42,-1.28,.16,.07,INK);
    // Plump ceramic body
    disc(c,0,-.72,1.22,1.08,INK);
    disc(c,0,-.72,1.08,.94,'#1e7e78');
    disc(c,-.04,-.79,1.04,.86,'#39c2b8');
    // Decorative belly stripe & glossy sheen
    slab(c,-.96,-.42,1.92,.22,.08,'#fff8e6');
    for(const x of [-.66,-.34,.34,.66])disc(c,x,-.31,.06,.06,'#ff6f93');
    c.save();c.translate(-.62,-1.14);c.rotate(-.55);disc(c,0,0,.16,.34,'#8bf2e8');c.restore();
    // Domed lid & knob
    disc(c,0,-1.56,.78,.32,INK);
    disc(c,0,-1.56,.65,.21,'#8bf2e8');
    slab(c,-.78,-1.6,1.56,.18,.08,INK);
    slab(c,-.68,-1.56,1.36,.1,.04,'#ffd23f');
    disc(c,0,-1.84,.24,.2,INK);
    disc(c,0,-1.85,.14,.11,'#ffd23f');
    // Brass porthole window
    disc(c,0,-.76,.62,.44,INK);
    disc(c,0,-.76,.53,.35,'#ffd23f');
    disc(c,0,-.76,.45,.28,INK);
  }else if(kind===2){
    // BOOT: chunky brown leather lace-up boot with stitched sole, toe right, arched window.
    // Rounded toe sticking right
    disc(c,.78,-.16,.76,.52,INK);
    // Tall boot shaft
    slab(c,-1.04,-1.82,1.88,2.14,.38,INK);
    // Sole
    slab(c,-1.06,.08,2.6,.3,.14,INK);
    slab(c,-.96,.15,2.4,.14,.06,'#4b2410');
    // Main leather body & toe
    disc(c,.76,-.16,.63,.39,'#a8602c');
    slab(c,-.91,-1.7,1.62,1.88,.28,'#693617');
    slab(c,-.91,-1.7,1.52,1.76,.26,'#a8602c');
    // Toe & shaft highlights
    disc(c,.96,-.26,.28,.16,'#d48c4f');
    slab(c,-.78,-1.56,.34,1.36,.14,'#d48c4f');
    // Turned-down top cuff
    slab(c,-1.08,-1.88,1.94,.42,.18,INK);
    slab(c,-.96,-1.78,1.7,.24,.1,'#d48c4f');
    // Boot laces on right side of shaft
    for(let i=0;i<3;i++){
      const ly=-1.18+i*.34;
      slab(c,.52,ly,.38,.12,.05,INK);
      slab(c,.56,ly+.02,.3,.07,.03,PAPER);
    }
    // Cozy arched front window
    slab(c,-.58,-1.1,1.02,.7,.32,INK);
    slab(c,-.5,-1.02,.86,.56,.26,'#ffd23f');
    slab(c,-.42,-.95,.7,.44,.2,INK);
  }else{
    // TINY CASTLE: stone turret with battlements, pink pennant flag, arched castle window.
    // Turret body
    poly(c,INK,-1.16,.34,-1.02,-1.64,1.02,-1.64,1.16,.34);
    poly(c,'#787091',-1.02,.22,-.9,-1.52,.9,-1.52,1.02,.22);
    poly(c,'#b5aec7',-1.02,.22,-.9,-1.52,.66,-1.52,.78,.22);
    // Subtle stone bricks
    for(const [bx,by,bw] of [[-.82,-.24,.38],[.34,-.2,.42],[-.74,-1.36,.42],[.26,-1.32,.4],[-.42,.02,.46]])
      slab(c,bx,by,bw,.16,.04,'#e0dbf0');
    // Crenellated battlements
    slab(c,-1.18,-1.68,2.36,.34,.1,INK);
    slab(c,-1.06,-1.58,2.12,.16,.05,'#e0dbf0');
    for(const mx of [-1.14,-.34,.46]){
      slab(c,mx,-2.02,.68,.46,.1,INK);
      slab(c,mx+.1,-1.92,.48,.28,.06,'#e0dbf0');
    }
    // Tiny pennant flag on right merlon
    slab(c,.76,-2.48,.12,.52,.04,INK);
    poly(c,INK,.84,-2.48,1.56,-2.28,.84,-2.06);
    poly(c,'#ff4f79',.88,-2.4,1.4,-2.28,.88,-2.14);
    // Arched castle window
    slab(c,-.56,-1.12,1.12,.72,.36,INK);
    slab(c,-.48,-1.04,.96,.56,.3,'#787091');
    slab(c,-.4,-.96,.8,.44,.24,INK);
  }
}

export function house(c,kind,scale){
  stamp(c,'house'+kind,scale,-1.8,-2.6,3.6,3.1,g=>houseArt(g,kind));
}

function legsArt(c,step){
  c.lineCap=c.lineJoin='round';
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const lift=Math.sin(step*Math.PI+i*2.1+side)*.14;
      const x0=side*(.62+i*.16),y0=.08+i*.06;
      const x1=side*(1.12+i*.2),y1=.34+i*.07-Math.max(0,lift);
      c.strokeStyle=INK;c.lineWidth=.26;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
      c.strokeStyle='#ff6e4a';c.lineWidth=.13;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
    // Front claw poking out nervously
    const cx=side*.56,cy=.3+step*side*.04;
    disc(c,cx,cy,.26,.18,INK);
    disc(c,cx,cy,.17,.1,'#ff6e4a');
  }
}

// Nervous little hermit crab carrying its house on its back.
export function hermitCrab(c,{kind=1,dir=0,t=0,peek=false,scale=20,calm=false}){
  const step=peek||calm?0:Math.sin(t*14);
  const frame=peek||calm?0:step>=0?1:0;
  c.save();
  // Shuffling legs underneath (tucked away when stopped to peek!)
  if(!peek){
    stamp(c,'crablegs'+frame,scale,-1.8,-.2,3.6,1,g=>legsArt(g,frame?1:-1));
    c.rotate(step*.08);
  }
  house(c,kind,scale);
  const wy=WIN_Y[kind];
  if(peek){
    // Cute nervous crab eyes poking right out of the window, glancing side to side!
    const look=calm?0:Math.sin(t*4.5)*.11,blink=(t*1.1)%2.6<.12;
    for(const s of [-1,1]){
      // Tiny eyestalks
      slab(c,s*.2-.05,wy+.02,.1,.18,.04,'#ff6e4a');
      disc(c,s*.22,wy-.04,.18,blink?.04:.2,INK);
      if(!blink){
        disc(c,s*.22,wy-.04,.13,.15,'#ffffff');
        disc(c,s*.22+look,wy-.03,.07,.08,INK);
        disc(c,s*.22+look-.03,wy-.07,.025,.03,'#ffffff');
      }
    }
    // Tiny coral claw resting on the windowsill
    disc(c,.34,wy+.18,.16,.11,INK);disc(c,.34,wy+.18,.1,.06,'#ff6e4a');
  }else{
    // Shy little eyes dimly visible inside the dark window while shuffling
    const look=Math.cos(dir)*.06;
    for(const s of [-1,1]){
      disc(c,s*.2,wy+.04,.12,.13,'#ffffff');
      disc(c,s*.2+look,wy+.05,.06,.07,INK);
    }
  }
  c.restore();
}

// A player blob wearing a crab house as armor: only their eyes peek out, and their hat sits on the roof!
export function houseWearer(c,{color,dir=1.2,t=0,hat=0,lead=false,royal=false,hatHeight=royal?.16:1,kind=1,wobble=false,scale=20,calm=false}){
  const sway=wobble?(calm?.07:Math.sin(t*28)*.18):(calm?0:Math.sin(t*11)*.04);
  const hop=calm?0:Math.abs(Math.sin(t*11))*.06;
  c.save();
  c.translate(0,-hop);
  c.rotate(sway);
  house(c,kind,scale);
  // Subtle glimpse of the player's color & eyes peeking out of the front window!
  const wy=WIN_Y[kind],px=Math.cos(dir)*.08,py=Math.sin(dir)*.06;
  const blink=(t+(hat||0)*.7)%3.4<.12;
  disc(c,0,wy+.12,.32,.12,color.main);
  for(const s of [-1,1]){
    const ex=s*.22+px*.4,ey=wy-.01+py*.3;
    disc(c,ex,ey,.17,blink?.04:.2,INK);
    if(!blink){
      disc(c,ex,ey,.13,.16,'#ffffff');
      disc(c,ex+px*.6,ey+py*.6,.065,.075,INK);
      disc(c,ex+px*.6-.025,ey+py*.6-.03,.025,.028,'#ffffff');
    }
  }
  // Player's hat sits right on the roof! (And crown on top if they have it!)
  c.save();
  c.translate(0,ROOF_Y[kind]);
  c.save();c.scale(1+(1-hatHeight)*.56,hatHeight);
  const style=HATS[hat];
  if(hat&&style&&scale&&!style.animated)stamp(c,'hat'+hat,scale,-1.34,-1.66,2.68,2.5,g=>style.draw(g));
  else style?.draw(c,t);
  c.restore();
  if(lead&&!royal)star(c,-.95,-.25,.45);
  if(royal){
    const y=hat?-.35:-.07;
    if(scale)coronet(c,y,ROYAL_SCALE,scale);else crown(c,y,ROYAL_SCALE);
  }
  c.restore();
  c.restore();
}

// Bright pink embarrassed hermit crab covering itself with its claws as it runs for the sea!
function nakedArt(c,step){
  c.lineCap=c.lineJoin='round';
  // Fast scurrying pink legs
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const lift=Math.sin(step*Math.PI+i*2+side)*.18;
      const x0=side*(.35+i*.1),y0=.1;
      const x1=side*(.78+i*.16),y1=.42-Math.max(0,lift);
      c.strokeStyle=INK;c.lineWidth=.22;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
      c.strokeStyle='#ff6fa3';c.lineWidth=.11;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    }
  }
  // Curled soft pink naked hermit tail behind
  disc(c,-.68,-.18,.34,.28,INK);
  disc(c,-.68,-.18,.24,.19,'#ff9ec2');
  disc(c,-.88,-.34,.2,.17,INK);
  disc(c,-.88,-.34,.12,.1,'#ff6fa3');
  // Bright pink naked body
  disc(c,0,-.22,.72,.6,INK);
  disc(c,0,-.22,.6,.48,'#e0437c');
  disc(c,-.02,-.28,.56,.43,'#ff6fa3');
  disc(c,-.2,-.46,.22,.14,'#ff9ec2');
  // Big embarrassed blush cheeks
  disc(c,-.3,-.18,.15,.09,'#ff2e73');
  disc(c,.3,-.18,.15,.09,'#ff2e73');
  // Wide panicked eyes on little pink eyestalks
  for(const s of [-1,1]){
    slab(c,s*.22-.05,-.86,.1,.26,.04,'#ff6fa3');
    disc(c,s*.24,-.92,.21,.22,INK);
    disc(c,s*.24,-.92,.15,.16,'#ffffff');
    disc(c,s*.24+.05,-.91,.07,.08,INK);
  }
  // Both big pink claws held modestly across its front!
  for(const s of [-1,1]){
    c.save();c.translate(s*.24,-.04);c.rotate(-s*.35);
    disc(c,0,0,.36,.24,INK);
    disc(c,0,0,.26,.16,'#ff4f8b');
    disc(c,0,-.04,.16,.08,'#ff9ec2');
    c.restore();
  }
  // Nervous little sweat drop
  poly(c,'#8ee6ea',.68,-.88,.78,-.66,.58,-.66);
  disc(c,.68,-.66,.1,.09,'#8ee6ea');
}

export function nakedCrab(c,{face=1,t=0,scale=20,calm=false}){
  const frame=calm?0:Math.sin(t*26)>=0?1:0;
  c.save();
  c.scale(face,1);
  if(!calm)c.rotate(Math.sin(t*26)*.1);
  stamp(c,'ncrab'+frame,scale,-1.3,-1.35,2.5,2.0,g=>nakedArt(g,frame?1:-1));
  c.restore();
}
