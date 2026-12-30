// Living-land decorations for all 40 silhouettes, funny potato faces, duckling signatures,
// and the framed sketchbook / best-drawing cards.
import {SHAPES,SHAPE_FRAMES} from './shapes.mjs';
import {COLORS,INK,PAPER,YELLOW,disc,poly,slab,star,text} from './look.mjs';
import {stamp} from './stamp.mjs';

const BILL='#ff8123',PINK='#ff7fa8',MINT='#7cf0d4',SKY='#7fe4ff',LIME='#8bf071',BROWN='#8d5524',GOLD='#ffd23f',RED='#ff4f6d';

// Small helpers in template space [-1..1]
function eye(c,x,y,r=.14,blink=false){
  if(blink){
    c.strokeStyle=INK;c.lineWidth=r*.55;c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.stroke();
    return;
  }
  disc(c,x,y,r*1.28,r*1.28,INK);
  disc(c,x,y,r,r,PAPER);
  disc(c,x+r*.22,y,r*.52,r*.52,INK);
  disc(c,x+r*.02,y-r*.28,r*.24,r*.24,'#ffffff');
}
function line(c,x0,y0,x1,y1,w=.08,col=INK){
  c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
}
function curve(c,x0,y0,cx,cy,x1,y1,w=.08,col=INK){
  c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';
  c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(cx,cy,x1,y1);c.stroke();
}
function sparkle(c,x,y,r,col=YELLOW){
  disc(c,x,y,r,r*.28,col);disc(c,x,y,r*.28,r,col);
}

// Draws the 3-second "living land" overlay for shape `idx` in normalized contour space.
// Caller sets transform: translate(cx,cy) -> [scale(-1,1)] -> rotate(ang) -> scale(R,R).
export function drawLivingShape(c,idx,t,calm=false,color=null){
  const f=SHAPE_FRAMES[idx],shape=SHAPES[idx];
  if(!f||!shape)return;
  const wag=calm?0:Math.sin(t*11),bob=calm?0:Math.sin(t*6),blink=!calm&&(t+idx*.7)%2.6<.12;
  const hi=color?.light||PAPER,deep=color?.deep||INK;
  c.save();
  c.scale(1/f.r,1/f.r);
  c.translate(-f.cx,-f.cy);
  c.lineCap=c.lineJoin='round';

  switch(shape.id){
    case 'fish':{
      // Flapping tail fin + blinking eye + smile + tiny rising bubbles!
      c.save();c.translate(-.54,0);c.rotate(wag*.32);
      poly(c,INK,0,-.18,-.48,-.56,-.32,0,-.48,.56,0,.18);
      poly(c,hi,-.04,-.12,-.38,-.42,-.24,0,-.38,.42,-.04,.12);
      c.restore();
      curve(c,.18,-.22,.02,0,.18,.22,.07,INK);
      curve(c,-.04,-.18,-.16,0,-.04,.18,.06,deep);
      eye(c,.46,-.08,.15,blink);
      curve(c,.72,.14,.84,.12,.92,.02,.07,INK);
      const baseA=c.globalAlpha;
      for(let i=0;i<2;i++){
        const u=calm?.4:(t*1.2+i*.5)%1;
        c.globalAlpha=baseA*(1-u*.7);
        disc(c,.95+u*.18,-.28-u*.52,.07+u*.04,.07+u*.04,SKY);
      }
      c.globalAlpha=baseA;
      break;
    }
    case 'boot':{
      // Crisp criss-cross shoelaces, eyelets, and chunky sole!
      slab(c,-.5,.74,1.38,.22,.09,INK);
      slab(c,-.44,.79,1.26,.12,.05,deep);
      slab(c,-.44,-.92,.56,.16,.06,PAPER);
      for(let i=0;i<4;i++){
        const y=-.56+i*.22;
        line(c,-.08,y-.06,.16,y+.06,.065,INK);
        line(c,-.08,y+.06,.16,y-.06,.065,PAPER);
        disc(c,-.12,y,.05,.05,YELLOW);
      }
      curve(c,.48,.4,.74,.42,.88,.62,.07,hi);
      break;
    }
    case 'heart':{
      const pulse=calm?1:1+.08*Math.abs(Math.sin(t*7));
      c.save();c.scale(pulse,pulse);
      disc(c,-.42,-.42,.18,.12,PAPER);
      disc(c,-.56,-.22,.08,.08,PAPER);
      eye(c,-.26,-.08,.11,blink);eye(c,.26,-.08,.11,blink);
      curve(c,-.14,.14,0,.28,.14,.14,.07,INK);
      disc(c,-.44,.1,.1,.06,PINK);disc(c,.44,.1,.1,.06,PINK);
      c.restore();
      if(!calm){
        const u=(t*1.1)%1;
        disc(c,.55,-.95-u*.35,.09,.09,PINK);disc(c,.67,-.95-u*.35,.09,.09,PINK);
      }
      break;
    }
    case 'banana':{
      // Brown stem & tip, curved peel ridge, and oval fruit sticker!
      disc(c,-.88,-.62,.12,.1,BROWN);
      disc(c,.92,-.24,.09,.08,BROWN);
      curve(c,-.72,-.36,.08,.24,.8,-.08,.075,INK);
      curve(c,-.6,-.12,.06,.38,.66,.12,.06,hi);
      c.save();c.translate(.08,.22);c.rotate(-.2);
      disc(c,0,0,.2,.12,INK);disc(c,0,0,.16,.09,'#3f8cff');disc(c,0,0,.06,.06,YELLOW);
      c.restore();
      break;
    }
    case 'whale':{
      // Eye, big happy grin, belly pleats, and water spout!
      eye(c,.54,-.06,.13,blink);
      curve(c,.28,.24,.64,.36,.92,.14,.075,INK);
      for(let i=0;i<3;i++)line(c,-.08+i*.18,.34,-.18+i*.18,.48,.055,PAPER);
      // Blowhole water spout droplets
      for(const s of [-1,1]){
        const u=calm?.5:(t*1.6+(s>0?.25:0))%1;
        curve(c,.42,-.62,.42+s*.22,-.98-u*.18,.42+s*.42,-.86-u*.22,.07,SKY);
        disc(c,.42+s*.46,-.84-u*.25,.08,.08,PAPER);
      }
      break;
    }
    case 'duck':{
      // Orange bill, eye, and flapping wing!
      disc(c,.78,-.34,.22,.11,INK);disc(c,.78,-.34,.16,.07,BILL);
      eye(c,.34,-.56,.11,blink);
      c.save();c.translate(-.12,.1);c.rotate(wag*.25);
      disc(c,0,0,.32,.19,INK);disc(c,0,0,.25,.13,YELLOW);
      c.restore();
      break;
    }
    case 'teapot':{
      // Lid knob, lid seam, cozy floral dot, handle ring, and rising steam!
      disc(c,0,-.95,.15,.12,INK);disc(c,0,-.95,.09,.07,YELLOW);
      line(c,-.26,-.6,.26,-.6,.07,INK);
      disc(c,-.74,-.12,.15,.22,INK);disc(c,-.74,-.12,.08,.14,PAPER);
      disc(c,0,.16,.24,.24,PAPER);disc(c,0,.16,.13,.13,PINK);
      for(let i=0;i<3;i++){
        const u=calm?(i+1)/4:(t*1.3+i/3)%1;
        disc(c,1.02+Math.sin(u*6)*.12,-.88-u*.65,.08+u*.1,.07+u*.09,PAPER);
      }
      break;
    }
    case 'ghost':{
      // Spooky floating eyes + rosy blush + little 'o' mouth!
      const fy=bob*.08;
      disc(c,-.24,-.22+fy,.15,.19,INK);disc(c,-.21,-.27+fy,.05,.05,PAPER);
      disc(c,.24,-.22+fy,.15,.19,INK);disc(c,.27,-.27+fy,.05,.05,PAPER);
      disc(c,0,.08+fy,.11,.14,INK);
      disc(c,-.44,-.02+fy,.11,.06,PINK);disc(c,.44,-.02+fy,.11,.06,PINK);
      break;
    }
    case 'sock':{
      // Striped cuff + heel and toe patches!
      slab(c,-.36,-.84,.6,.14,.04,PAPER);
      slab(c,-.36,-.62,.6,.12,.04,YELLOW);
      disc(c,-.2,.46,.22,.22,PAPER);
      disc(c,.66,.62,.22,.2,PAPER);
      break;
    }
    case 'rabbit':{
      // Twitching pink inner ears + wiggly nose + whiskers!
      for(const [ex,rot] of [[-.22,-.15+wag*.09],[.3,.12-wag*.09]]){
        c.save();c.translate(ex,-.56);c.rotate(rot);
        disc(c,0,0,.09,.3,PINK);c.restore();
      }
      eye(c,-.24,.18,.11,blink);eye(c,.24,.18,.11,blink);
      poly(c,PINK,-.12,.34,.12,.34,0,.46);
      for(const s of [-1,1]){line(c,s*.24,.4,s*.6,.34,.05,INK);line(c,s*.24,.48,s*.58,.54,.05,INK);}
      break;
    }
    case 'star':{
      eye(c,-.18,-.04,.1,blink);eye(c,.18,-.04,.1,blink);
      curve(c,-.1,.16,0,.26,.1,.16,.06,INK);
      const sp=calm?.18:.12+.1*Math.abs(bob);
      sparkle(c,.65,-.68,sp,PAPER);sparkle(c,-.68,-.55,sp*.8,YELLOW);
      break;
    }
    case 'moon':{
      disc(c,-.44,-.2,.13,.13,deep);disc(c,-.5,.26,.1,.1,deep);
      // Sleepy crescent eye & cozy smile
      curve(c,-.48,-.02,-.36,.08,-.24,-.02,.07,INK);
      curve(c,-.34,.4,-.18,.48,-.06,.38,.06,INK);
      sparkle(c,.26,-.28,.16,YELLOW);
      break;
    }
    case 'mushroom':{
      // White toadstool spots + stem gills
      disc(c,0,-.56,.18,.14,PAPER);disc(c,-.48,-.32,.14,.12,PAPER);disc(c,.48,-.3,.15,.12,PAPER);
      line(c,-.66,.04,.66,.04,.07,INK);
      eye(c,-.14,.42,.08,blink);eye(c,.14,.42,.08,blink);
      break;
    }
    case 'cactus':{
      // Vertical ribs, tiny prickles, and a blooming pink flower on top!
      line(c,0,-.72,0,.78,.06,deep);
      for(const [px,py] of [[-.26,-.52],[.26,-.36],[-.7,-.24],[.7,-.36],[-.28,.48],[.28,.54]])line(c,px,py,px+Math.sign(px)*.14,py-.08,.05,PAPER);
      disc(c,0,-.98,.16,.14,PINK);disc(c,0,-.98,.07,.07,YELLOW);
      break;
    }
    case 'crown':{
      // Jewels and royal band!
      slab(c,-.74,.4,1.48,.22,.07,INK);slab(c,-.68,.45,1.36,.12,.04,YELLOW);
      disc(c,0,.18,.18,.18,INK);disc(c,0,.18,.12,.12,RED);
      disc(c,-.44,.22,.13,.13,SKY);disc(c,.44,.22,.13,.13,SKY);
      sparkle(c,0,-.76,.16+Math.abs(bob)*.06,PAPER);
      break;
    }
    case 'key':{
      // Keyhole ring & shiny glint
      disc(c,-.56,0,.22,.22,INK);disc(c,-.56,0,.12,.12,PAPER);
      line(c,-.08,-.04,.82,-.04,.07,PAPER);
      sparkle(c,.72,-.28,.16,YELLOW);
      break;
    }
    case 'guitar':{
      // Soundhole, bridge, and vibrating strings!
      disc(c,0,.44,.24,.24,INK);disc(c,0,.44,.16,.16,deep);
      slab(c,-.22,.74,.44,.1,.04,PAPER);
      for(const sx of [-.06,0,.06])line(c,sx,-.88,sx,.74,.032,PAPER);
      break;
    }
    case 'car':{
      // Windshield, spinning wheels, and glowing headlight!
      poly(c,SKY,-.52,-.1,-.36,-.52,.28,-.52,.46,-.1);
      line(c,-.04,-.52,-.04,-.1,.06,INK);
      for(const wx of [-.48,.44]){disc(c,wx,.54,.2,.2,INK);disc(c,wx,.54,.09,.09,PAPER);}
      disc(c,.88,.22,.1,.12,YELLOW);
      break;
    }
    case 'rocket':{
      // Porthole window + flickering exhaust flame!
      disc(c,0,-.16,.24,.24,INK);disc(c,0,-.16,.16,.16,SKY);
      line(c,-.32,.22,.32,.22,.07,PAPER);
      const fl=calm?.45:.42+.18*Math.abs(wag);
      poly(c,BILL,-.2,.94,0,.94+fl,.2,.94);
      poly(c,YELLOW,-.1,.94,0,.94+fl*.6,.1,.94);
      break;
    }
    case 'lightning':{
      // Bright inner bolt & crackle sparks!
      line(c,.12,-.7,-.32,.04,.09,YELLOW);line(c,-.32,.04,.16,.04,.09,YELLOW);line(c,.16,.04,-.2,.72,.09,YELLOW);
      sparkle(c,.45,-.45,.16,PAPER);sparkle(c,-.48,.45,.14,YELLOW);
      break;
    }
    case 'anchor':{
      disc(c,0,-.72,.14,.14,INK);disc(c,0,-.72,.07,.07,PAPER);
      line(c,0,-.46,0,.72,.07,hi);
      line(c,-.4,-.36,.4,-.36,.07,hi);
      sparkle(c,.64,.3,.14,PAPER);
      break;
    }
    case 'butterfly':{
      // Wing spots + fluttering antennae!
      const fl=calm?1:1+.08*wag;
      c.save();c.scale(fl,1);
      for(const s of [-1,1]){
        disc(c,s*.52,-.4,.2,.18,YELLOW);disc(c,s*.46,.42,.15,.14,PAPER);
        curve(c,s*.04,-.42,s*.16,-.76,s*.3,-.88,.055,INK);
        disc(c,s*.3,-.88,.06,.06,YELLOW);
      }
      slab(c,-.08,-.38,.16,.76,.08,INK);
      c.restore();
      break;
    }
    case 'snail':{
      // Spiral shell + blinking eye on stalk!
      c.strokeStyle=INK;c.lineWidth=.075;c.beginPath();
      c.ellipse(-.22,-.04,.38,.36,0,0,Math.PI*1.7);c.stroke();
      c.beginPath();c.ellipse(-.22,-.04,.18,.17,0,0,Math.PI*1.5);c.stroke();
      eye(c,.84,-.42,.1,blink);
      curve(c,.58,.36,.74,.44,.86,.32,.06,INK);
      break;
    }
    case 'turtle':{
      // Hex shell markings + happy eye!
      disc(c,-.08,-.08,.36,.24,INK);disc(c,-.08,-.08,.28,.17,LIME);
      line(c,-.26,-.18,.1,-.18,.05,INK);line(c,-.08,-.32,-.08,.12,.05,INK);
      eye(c,.74,-.04,.09,blink);
      break;
    }
    case 'cat':{
      // Pink inner ears, blinking eyes, triangle nose, and whiskers!
      poly(c,PINK,-.6,-.72,-.36,-.48,-.64,-.38);
      poly(c,PINK,.6,-.72,.36,-.48,.64,-.38);
      eye(c,-.32,.02,.12,blink);eye(c,.32,.02,.12,blink);
      poly(c,PINK,-.12,.22,.12,.22,0,.34);
      for(const s of [-1,1]){line(c,s*.3,.28,s*.72,.22,.055,INK);line(c,s*.3,.38,s*.7,.44,.055,INK);}
      break;
    }
    case 'dog':{
      // Floppy ear, eye, collar, and wagging tail!
      disc(c,.28,-.36,.16,.24,INK);disc(c,.28,-.36,.1,.17,BROWN);
      eye(c,.54,-.36,.1,blink);
      disc(c,.92,-.12,.09,.09,INK);
      line(c,.18,-.14,.58,.08,.09,RED);
      line(c,-.78,-.28,-.96,-.56+wag*.14,.09,hi);
      break;
    }
    case 'bird':{
      // Beak, eye, and flapping wing!
      poly(c,BILL,.64,-.38,1,-.24,.64,-.12);
      eye(c,.48,-.24,.1,blink);
      c.save();c.translate(-.1,-.16);c.rotate(wag*.25);
      poly(c,hi,-.2,.04,.16,-.56,.26,.04);
      c.restore();
      break;
    }
    case 'shark':{
      // Fierce eye, gills, and toothy grin!
      eye(c,.52,-.04,.11,blink);
      for(let i=0;i<3;i++)line(c,.12-i*.14,-.08,.08-i*.14,.16,.055,INK);
      poly(c,PAPER,.36,.24,.82,.16,.66,.34);
      line(c,.46,.24,.5,.32,.04,INK);line(c,.62,.21,.64,.3,.04,INK);
      break;
    }
    case 'octopus':{
      // Big expressive eyes + suction dots on tentacles!
      eye(c,-.26,-.36,.13,blink);eye(c,.26,-.36,.13,blink);
      curve(c,-.12,-.12,0,-.02,.12,-.12,.06,INK);
      for(const [dx,dy] of [[-.76,.32],[-.36,.64],[.36,.64],[.76,.32]])disc(c,dx,dy,.07,.07,PAPER);
      break;
    }
    case 'tree':{
      // Bark lines + leaf puffs!
      slab(c,-.22,.22,.44,.7,0,BROWN);
      line(c,-.06,.34,-.06,.78,.05,INK);line(c,.08,.42,.08,.82,.05,INK);
      disc(c,-.32,-.36,.2,.16,LIME);disc(c,.28,-.42,.18,.15,LIME);disc(c,0,-.66,.16,.14,hi);
      break;
    }
    case 'cloud':{
      // Fluffy happy face + falling raindrops!
      eye(c,-.22,.02,.1,blink);eye(c,.22,.02,.1,blink);
      curve(c,-.1,.2,0,.3,.1,.2,.06,INK);
      disc(c,-.4,.16,.09,.06,PINK);disc(c,.4,.16,.09,.06,PINK);
      for(let i=-1;i<=1;i++){
        const u=calm?.5:(t*1.5+(i+1)*.33)%1;
        disc(c,i*.38,.62+u*.34,.05,.09,SKY);
      }
      break;
    }
    case 'umbrella':{
      // Canopy ribs + bouncing raindrops!
      curve(c,0,-.92,-.38,-.58,-.46,-.18,.06,PAPER);
      curve(c,0,-.92,.38,-.58,.46,-.18,.06,PAPER);
      line(c,0,-.18,0,.72,.07,INK);
      if(!calm){const u=(t*1.7)%1;disc(c,-.48,-.98+u*.24,.06,.09,SKY);disc(c,.46,-.92+(1-u)*.22,.06,.09,SKY);}
      break;
    }
    case 'carrot':{
      // Leafy green tuft + horizontal carrot ridges!
      poly(c,LIME,-.28,-.92,0,-.54,.28,-.92,0,-.72);
      line(c,-.28,-.2,.24,-.2,.065,INK);line(c,-.2,.1,.18,.1,.065,INK);line(c,-.1,.42,.1,.42,.06,INK);
      break;
    }
    case 'pear':{
      // Stem, green leaf, and rosy cheek!
      line(c,0,-.96,.04,-.64,.08,BROWN);
      disc(c,.24,-.78,.18,.09,LIME);
      eye(c,-.22,.36,.09,blink);eye(c,.22,.36,.09,blink);
      disc(c,.38,.52,.1,.07,PINK);
      break;
    }
    case 'pizza':{
      // Golden crust edge + pepperoni slices!
      curve(c,-.74,.62,0,.98,.74,.62,.16,BILL);
      for(const [px,py] of [[0,-.34],[-.26,.22],[.26,.18],[0,.46]]){disc(c,px,py,.15,.15,INK);disc(c,px,py,.11,.11,RED);}
      break;
    }
    case 'icecream':{
      // Waffle cone cross-hatch + swirl & cherry on top!
      line(c,-.28,.16,.18,.56,.055,INK);line(c,.28,.16,-.18,.56,.055,INK);
      line(c,-.36,-.04,.36,-.04,.07,INK);
      disc(c,0,-.92,.14,.14,INK);disc(c,0,-.92,.1,.1,RED);
      disc(c,-.28,-.46,.14,.1,PAPER);
      break;
    }
    case 'bone':{
      // Cartoon sheen & sparkle!
      line(c,-.38,-.08,.38,-.08,.09,PAPER);
      disc(c,-.68,-.28,.11,.11,PAPER);disc(c,.68,-.28,.11,.11,PAPER);
      sparkle(c,.42,-.52,.15,YELLOW);
      break;
    }
    case 'sword':{
      // Blade fuller ridge, golden guard & pommel, sparkle!
      line(c,0,-.82,0,.26,.07,PAPER);
      slab(c,-.56,.34,1.12,.14,.05,YELLOW);
      disc(c,0,.9,.14,.14,YELLOW);
      sparkle(c,.26,-.64,.16+Math.abs(bob)*.05,PAPER);
      break;
    }
    case 'hourglass':{
      // Top/bottom wooden caps + falling golden sand!
      slab(c,-.72,-.92,1.44,.14,.05,BROWN);
      slab(c,-.72,.78,1.44,.14,.05,BROWN);
      const u=calm?.5:(t*.9)%1;
      poly(c,YELLOW,-.38,-.52,.38,-.52,0,-.06);
      poly(c,YELLOW,-.46,.76,.46,.76,0,.38-u*.2);
      line(c,0,-.04,0,.44,.05,YELLOW);
      break;
    }
    case 'hammer':{
      // Metal head shine + wooden handle grip!
      slab(c,-.68,-.8,1.34,.36,.08,hi);
      slab(c,-.12,-.28,.24,1.16,.06,BROWN);
      line(c,-.08,.3,.08,.3,.06,INK);line(c,-.08,.56,.08,.56,.06,INK);
      sparkle(c,-.56,-.72,.14,PAPER);
      break;
    }
  }
  c.restore();
}

// Cute cartoon expressions for potato drawings on the Splat screen!
export function drawPotatoFace(c,kind,t,calm=false){
  const blink=!calm&&t%3.2<.12;
  // Potato speckles
  disc(c,-.46,-.26,.07,.05,INK);disc(c,.48,.22,.06,.05,INK);disc(c,-.32,.42,.05,.04,INK);
  eye(c,-.26,-.06,.13,blink);eye(c,.26,-.06,.13,blink);
  if(kind==='angry'){
    line(c,-.44,-.28,-.1,-.16,.08,INK);line(c,.44,-.28,.1,-.16,.08,INK);
    curve(c,-.18,.28,0,.14,.18,.28,.075,INK);
  }else if(kind==='regret'){
    line(c,-.44,-.18,-.12,-.28,.065,INK);line(c,.44,-.18,.12,-.28,.065,INK);
    curve(c,-.18,.28,0,.16,.18,.28,.07,INK);
    // Tiny blue sweatdrop!
    poly(c,SKY,.5,-.44,.42,-.24,.58,-.24);disc(c,.5,-.22,.08,.08,SKY);
  }else if(kind==='mega'){
    // Tiny crown on the mega potato!
    poly(c,YELLOW,-.24,-.48,-.2,-.74,-.06,-.58,0,-.78,.06,-.58,.2,-.74,.24,-.48);
    curve(c,-.2,.2,0,.36,.2,.2,.07,INK);
  }else if(kind==='long'){
    curve(c,-.22,.18,0,.32,.22,.18,.07,INK);
    disc(c,-.44,.12,.09,.06,PINK);disc(c,.44,.12,.09,.06,PINK);
  }else{
    curve(c,-.14,.18,0,.28,.14,.18,.065,INK);
    disc(c,-.42,.12,.09,.06,PINK);disc(c,.42,.12,.09,.06,PINK);
  }
}

// Render a player's saved normalized 32-point loop (flat [x0,y0,x1,y1,...]) with slop fill + shape overlay.
export function drawContourShape(c,contour,color,shapeIdx,potatoKind,ang=0,mirror=0,t=0,calm=false){
  if(!contour||contour.length<6)return;
  const col=color||COLORS[1];
  c.save();
  // Soft drop shadow
  c.save();c.translate(.07,.1);
  c.beginPath();
  c.moveTo(contour[0],contour[1]);
  for(let i=2;i<contour.length;i+=2)c.lineTo(contour[i],contour[i+1]);
  c.closePath();
  c.fillStyle=col.deep;c.globalAlpha=.32;c.fill();
  c.restore();

  // Main walked contour filled in player's color with crisp cartoon ink outline
  c.beginPath();
  c.moveTo(contour[0],contour[1]);
  for(let i=2;i<contour.length;i+=2)c.lineTo(contour[i],contour[i+1]);
  c.closePath();
  c.fillStyle=col.main;c.fill();
  c.strokeStyle=INK;c.lineWidth=.14;c.lineJoin='round';c.stroke();

  if(shapeIdx>=0&&SHAPES[shapeIdx]){
    c.save();
    if(mirror)c.scale(-1,1);
    c.rotate(ang);
    drawLivingShape(c,shapeIdx,t,calm,col);
    c.restore();
  }else if(potatoKind){
    drawPotatoFace(c,potatoKind,t,calm);
  }
  c.restore();
}

// Tiny webbed duckling footprints + squiggly "quack" signature at the bottom of the framed Splat card.
export function drawDuckSignature(c,x,y,size,count=2){
  const n=Math.max(1,Math.min(3,count));
  c.save();c.translate(x,y);c.scale(size,size);
  for(let i=0;i<n;i++){
    const fx=-1.6+i*1.35,fy=(i%2?-.25:.18);
    c.save();c.translate(fx,fy);c.rotate(-.35+i*.25);
    poly(c,BILL,-.45,0,.35,-.42,.5,0,.35,.42);
    c.restore();
  }
  // Tiny duckling squiggle autograph line
  c.strokeStyle=INK;c.lineWidth=.16;c.lineCap='round';
  c.beginPath();
  c.moveTo(-2.3,.65);c.quadraticCurveTo(-1.7,.25,-1.2,.65);
  c.quadraticCurveTo(-.7,1.0,-.1,.58);c.quadraticCurveTo(.4,.22,.9,.65);
  c.quadraticCurveTo(1.4,.95,2.1,.45);
  c.stroke();
  c.restore();
}

// Small sketchbook icon for buttons, cached via stamp().
export function bookIcon(c,scale){
  stamp(c,'bookicon',scale,-1.1,-1.1,2.2,2.2,g=>{
    slab(g,-.82,-.94,1.64,1.88,.22,INK);
    slab(g,-.68,-.8,1.36,1.6,.12,PAPER);
    slab(g,-.68,-.8,.32,1.6,.08,'#ff9626');
    for(const y of [-.48,0,.48])disc(g,-.74,y,.14,.1,INK);
    // Tiny doodle fish on the cover!
    poly(g,INK,-.04,0,.42,-.26,.54,0,.42,.26);
    disc(g,.08,0,.22,.16,'#3f8cff');
    disc(g,-.02,-.03,.05,.05,INK);
  });
}

// Framed Polaroid / Sketchbook card for the Splat ("over") screen, signed by your ducklings!
export function drawBestDrawingCard(c,x,y,w,h,drawing,t,calm){
  if(!drawing)return;
  c.save();
  c.translate(x+w/2,y+h/2);
  c.rotate(calm?0:-.022);
  const hw=w/2,hh=h/2;
  // Shadow & crisp cream paper card
  slab(c,-hw+3,-hh+5,w,h,16,INK);
  slab(c,-hw-3,-hh-3,w+6,h+6,18,INK);
  slab(c,-hw,-hh,w,h,15,PAPER);
  // Decorative tape strip at top center
  c.globalAlpha=.75;slab(c,-w*.18,-hh-5,w*.36,11,4,YELLOW);c.globalAlpha=1;
  // Top header
  const headText=drawing.firstToday?'FIRST '+drawing.name+' TODAY!':'BEST DRAWING';
  const headCol=drawing.firstToday?'#d48000':'#6e5a96';
  text(c,headText,0,-hh+15,Math.min(12.5,w*.062),headCol,'center',0,w-18);
  // Inner drawing window
  const pad=10,ix=-hw+pad,iy=-hh+26,iw=w-pad*2,ih=Math.max(46,h-84);
  slab(c,ix,iy,iw,ih,10,'#f4e8cc');
  // Subtle sketchbook grid dots inside
  const s=Math.min(iw,ih)*.29;
  c.save();
  c.translate(0,iy+ih/2);
  c.scale(s,s);
  drawContourShape(c,drawing.contour,COLORS[drawing.colorId]||COLORS[1],drawing.shapeIdx,drawing.potatoKind,drawing.angle,drawing.mirror,t,calm);
  c.restore();
  // Duckling caption & comeback
  const capY=iy+ih+15;
  text(c,'"'+drawing.yell+'"',0,capY,Math.min(15,w*.078),INK,'center',0,w-16);
  text(c,'- '+drawing.quip,0,capY+16,Math.min(11,w*.056),'#6b5b8c','center',0,w-18);
  // Signed by your ducklings!
  drawDuckSignature(c,hw-34,hh-14,Math.min(8,w*.038),Math.max(2,drawing.duckCount||2));
  text(c,'signed by your ducklings',-hw+12,hh-12,Math.min(9.5,w*.048),'#8a78a8','left',0,w-74);
  c.restore();
}
