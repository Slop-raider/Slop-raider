// The sneaky masked raccoon, its swollen loot sack, and its map/HUD icon.
import {COLORS,INK,PAPER,YELLOW,disc,poly,slab} from './look.mjs';
import {stamp} from './stamp.mjs';

const FUR='#8a89a1',LIGHT='#c7c5d8',DARK='#4e4b66',TAIL='#36314d',PINK='#ff9eb8';
const SACK='#d8b47b',SACK_DARK='#a68049',SACK_HI='#f0d8a8';

// Bushy striped raccoon tail curving behind (-x).
function tailArt(c,x,y,ang,puff=1){
  c.save();c.translate(x,y);c.rotate(ang);c.scale(puff,puff);
  c.lineCap=c.lineJoin='round';
  // Outer silhouette
  c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-.45,-.12,-.88,-.55,-1.18,-.38);
  c.bezierCurveTo(-1.42,-.22,-1.3,.32,-.86,.36);
  c.bezierCurveTo(-.48,.4,-.2,.2,0,.18);
  c.closePath();
  c.lineWidth=.22;c.strokeStyle=INK;c.stroke();
  c.fillStyle=FUR;c.fill();
  // Iconic dark tail rings
  disc(c,-.42,-.03,.14,.21,TAIL);
  disc(c,-.78,-.06,.15,.26,TAIL);
  disc(c,-1.12,-.04,.16,.2,TAIL);
  c.restore();
}

// Limp empty burlap sack dragged behind while sneaking or sprinting.
function emptySackArt(c,x,y,ang){
  c.save();c.translate(x,y);c.rotate(ang);
  c.beginPath();c.moveTo(.15,-.14);
  c.quadraticCurveTo(-.18,-.32,-.68,-.18);
  c.quadraticCurveTo(-1.12,-.02,-1.04,.22);
  c.quadraticCurveTo(-.65,.32,-.14,.18);
  c.quadraticCurveTo(.1,.12,.15,-.14);
  c.closePath();
  c.lineWidth=.18;c.strokeStyle=INK;c.stroke();
  c.fillStyle=SACK;c.fill();
  c.fillStyle=SACK_DARK;
  c.beginPath();c.ellipse(-.62,.08,.36,.1,-.1,0,2*Math.PI);c.fill();
  // Twine tie at neck
  slab(c,-.08,-.16,.18,.32,.06,INK);
  slab(c,-.04,-.12,.1,.24,.03,YELLOW);
  c.restore();
}

// Swollen loot sack in the employer's color! Cached per seat color.
function swollenSackArt(c,color){
  const main=color?.main||SACK,dark=color?.dark||SACK_DARK,light=color?.light||SACK_HI;
  c.lineCap=c.lineJoin='round';
  // Big bulging lumpy sack silhouette
  disc(c,-.22,-.82,.86,.74,INK);
  disc(c,-.22,-.82,.74,.62,dark);
  disc(c,-.26,-.88,.68,.55,main);
  // Glossy swell highlight
  c.save();c.translate(-.52,-1.14);c.rotate(-.5);disc(c,0,0,.22,.13,light);c.restore();
  disc(c,-.05,-.58,.32,.2,main);
  // Gathered burlap neck & gold twine knot near the raccoon's shoulder
  poly(c,INK,.28,-.64,.68,-.98,.78,-.56,.34,-.42);
  poly(c,main,.34,-.62,.62,-.86,.68,-.58,.38,-.48);
  slab(c,.22,-.74,.22,.36,.08,INK);
  slab(c,.26,-.69,.14,.26,.04,YELLOW);
}

// Head with pointy ears, iconic bandit mask, and cute snout.
function headArt(c,{x=0,y=-1.05,tilt=0,maskLow=false,eyes='sly',shrug=false}){
  c.save();c.translate(x,y);c.rotate(tilt);
  // Mask ribbon tails fluttering behind head once recruited!
  if(maskLow){
    poly(c,INK,-.66,-.06,-1.12,-.24,-1.04,-.06,-.66,.06);
    poly(c,INK,-.66,.04,-1.06,.16,-1.0,.0,-.66,-.04);
  }
  // Pointy raccoon ears (back ear then front ear)
  for(const [ex,ey,a] of [[-.38,-.52,-.35],[.26,-.54,.28]]){
    c.save();c.translate(ex,ey);c.rotate(a);
    poly(c,INK,-.24,.18,0,-.34,.24,.18);
    poly(c,DARK,-.15,.12,0,-.22,.15,.12);
    poly(c,PINK,-.08,.1,0,-.1,.08,.1);
    c.restore();
  }
  // Round furry head
  disc(c,0,0,.72,.6,INK);
  disc(c,0,0,.6,.49,DARK);
  disc(c,.02,-.04,.57,.45,FUR);
  // Pale cheek tufts
  disc(c,-.36,.16,.24,.16,LIGHT);
  disc(c,.38,.16,.24,.16,LIGHT);
  // Iconic dark bandit mask across the eyes
  const my=maskLow?-.02:-.08;
  disc(c,.08,my,.58,.24,INK);
  disc(c,-.16,my+.03,.26,.22,INK);
  disc(c,.3,my+.03,.26,.22,INK);
  // Pale pointed muzzle & shiny button nose
  disc(c,.38,.2,.32,.2,INK);
  disc(c,.38,.2,.24,.14,LIGHT);
  disc(c,.58,.14,.13,.1,INK);
  disc(c,.55,.11,.04,.03,PAPER);
  // Eyes inside the bandit mask (skipped for 'glance' so pupils can animate live!)
  if(eyes!=='none'){
    for(const [ex,ey] of [[-.12,my+.01],[.32,my+.01]]){
      if(eyes==='happy'){
        c.strokeStyle=PAPER;c.lineWidth=.09;c.lineCap='round';
        c.beginPath();c.ellipse(ex,ey+.05,.12,.12,0,Math.PI+.3,2*Math.PI-.3);c.stroke();
      }else if(eyes==='panic'){
        disc(c,ex,ey,.17,.19,PAPER);
        disc(c,ex+.03,ey,.07,.08,INK);
      }else{
        disc(c,ex,ey,.15,.16,PAPER);
        disc(c,ex+.05,ey+(maskLow?.02:0),.08,.09,INK);
        disc(c,ex+.02,ey-.04,.03,.03,PAPER);
      }
    }
    if(maskLow&&eyes==='sly'){
      // Cheeky determined brows angled inward!
      c.strokeStyle=INK;c.lineWidth=.12;c.lineCap='round';
      c.beginPath();
      c.moveTo(-.28,my-.12);c.lineTo(.02,my-.04);
      c.moveTo(.48,my-.12);c.lineTo(.18,my-.04);
      c.stroke();
    }else if(shrug){
      // Raised amused brows for the shrug!
      c.strokeStyle=PAPER;c.lineWidth=.07;c.lineCap='round';
      c.beginPath();
      c.moveTo(-.24,my-.16);c.lineTo(-.02,my-.2);
      c.moveTo(.2,my-.2);c.lineTo(.42,my-.16);
      c.stroke();
    }
  }
  c.restore();
}

function bodyArt(c,pose){
  c.lineCap=c.lineJoin='round';
  const step=pose.endsWith('1')?1:-1;
  if(pose==='salute'||pose==='shrug'||pose==='cheer'){
    // Standing upright on hind paws!
    tailArt(c,-.42,-.26,-.18,1);
    if(pose!=='cheer')emptySackArt(c,-.56,.06,.12);
    // Hind feet
    for(const s of [-1,1]){
      disc(c,s*.28,.02,.24,.15,INK);
      disc(c,s*.28,.02,.15,.08,DARK);
    }
    // Upright plump tummy
    disc(c,0,-.52,.58,.62,INK);
    disc(c,0,-.52,.47,.51,FUR);
    disc(c,.06,-.46,.3,.36,LIGHT);
    if(pose==='salute'){
      // Left paw tugging mask down, right paw raised in a crisp cheeky salute!
      disc(c,-.42,-.84,.18,.14,INK);disc(c,-.42,-.84,.1,.08,DARK);
      headArt(c,{x:.04,y:-1.18,tilt:-.05,maskLow:true,eyes:'sly'});
      c.save();c.translate(.46,-1.28);c.rotate(-.55);
      disc(c,0,0,.26,.14,INK);disc(c,0,0,.17,.08,DARK);c.restore();
    }else if(pose==='shrug'){
      // Both paws out to the sides in a classic cheeky shrug!
      for(const s of [-1,1]){
        c.save();c.translate(s*.68,-.76);c.rotate(s*.45);
        disc(c,0,0,.26,.14,INK);disc(c,0,0,.17,.08,DARK);c.restore();
      }
      headArt(c,{x:0,y:-1.18,tilt:.14,maskLow:true,eyes:'sly',shrug:true});
    }else{
      // Happy chitter paws up!
      for(const s of [-1,1]){
        c.save();c.translate(s*.58,-.86);c.rotate(-s*.65);
        disc(c,0,0,.24,.13,INK);disc(c,0,0,.15,.07,DARK);c.restore();
      }
      headArt(c,{x:0,y:-1.18,tilt:-.08,maskLow:true,eyes:'happy'});
    }
    return;
  }
  if(pose==='flee0'||pose==='flee1'){
    // Panicked empty-handed scurry to the sea!
    tailArt(c,-.48,-.44,.42,1.15);
    // Rapid scurrying legs
    for(const s of [-1,1]){
      const lx=s*.28+step*.26,ly=.04-Math.max(0,step*s)*.14;
      disc(c,lx,ly,.24,.14,INK);disc(c,lx,ly,.15,.08,DARK);
    }
    disc(c,0,-.46,.68,.46,INK);
    disc(c,0,-.46,.56,.36,FUR);
    disc(c,.06,-.38,.36,.22,LIGHT);
    headArt(c,{x:.44,y:-.92,tilt:.15,maskLow:false,eyes:'panic'});
    // Sweat drop
    poly(c,'#8ee6ea',.92,-1.44,1.02,-1.22,.82,-1.22);
    disc(c,.92,-1.22,.1,.09,'#8ee6ea');
    return;
  }
  if(pose==='bolt0'||pose==='bolt1'){
    // Bolting home carrying a heavy swollen sack (sack drawn separately in employer's color!).
    tailArt(c,-.58,-.34,.18,1);
    for(const s of [-1,1]){
      const lx=s*.28+step*.24,ly=.04-Math.max(0,step*s)*.14;
      disc(c,lx,ly,.25,.14,INK);disc(c,lx,ly,.16,.08,DARK);
    }
    disc(c,.05,-.44,.66,.46,INK);
    disc(c,.05,-.44,.54,.36,FUR);
    disc(c,.14,-.36,.34,.22,LIGHT);
    // Front paw reaching over shoulder to hold the sack neck
    disc(c,.38,-.72,.2,.14,INK);disc(c,.38,-.72,.12,.08,DARK);
    headArt(c,{x:.48,y:-.94,tilt:.12,maskLow:true,eyes:'sly'});
    return;
  }
  if(pose==='sprint0'||pose==='sprint1'){
    // Full low-mask sprint toward the leader's land, empty sack streaming behind!
    emptySackArt(c,-.78,-.42,-.28+step*.1);
    tailArt(c,-.52,-.32,.22,1);
    for(const s of [-1,1]){
      const lx=s*.32+step*.28,ly=.04-Math.max(0,step*s)*.16;
      disc(c,lx,ly,.25,.14,INK);disc(c,lx,ly,.16,.08,DARK);
    }
    disc(c,.04,-.44,.68,.44,INK);
    disc(c,.04,-.44,.56,.34,FUR);
    disc(c,.14,-.36,.36,.2,LIGHT);
    headArt(c,{x:.5,y:-.88,tilt:.18,maskLow:true,eyes:'sly'});
    return;
  }
  // Sneak tiptoe ('sneak0', 'sneak1') or nervous glance ('glance')
  const glance=pose==='glance',st=glance?0:step;
  tailArt(c,-.42,-.58,-.35,1);
  emptySackArt(c,-.68,.06,.06);
  // Tiptoe paws!
  for(const s of [-1,1]){
    const lx=s*.24+st*.16,ly=.04-Math.max(0,st*s)*.12;
    disc(c,lx,ly,.22,.13,INK);disc(c,lx,ly,.14,.07,DARK);
  }
  // Hunched sneaky body
  disc(c,0,-.46,.62,.46,INK);
  disc(c,0,-.46,.51,.36,FUR);
  disc(c,.08,-.38,.32,.22,LIGHT);
  // Front paw holding the empty sack string
  disc(c,-.36,-.26,.18,.12,INK);disc(c,-.36,-.26,.1,.07,DARK);
  headArt(c,{x:.36,y:-.94,tilt:glance?-.06:.08,maskLow:false,eyes:glance?'none':'sly'});
}

function iconArt(c){
  headArt(c,{x:0,y:0,tilt:0,maskLow:false,eyes:'sly'});
}

// Draws the tiny masked raccoon in any of its poses using a small fixed set of stamped pictures.
export function raccoon(c,{pose='sneak',face=1,by=0,t=0,scale=20,calm=false}){
  const speed=pose==='sprint'?24:pose==='bolt'?20:pose==='flee'?28:12;
  const frame=calm?0:Math.sin(t*speed)>=0?1:0;
  const anim=pose==='sneak'||pose==='sprint'||pose==='bolt'||pose==='flee';
  const key=anim?pose+frame:pose;
  c.save();
  c.scale(face,1);
  if(!calm){
    if(pose==='cheer')c.translate(0,-Math.abs(Math.sin(t*18))*.28);
    else if(pose==='bolt'||pose==='sprint')c.rotate(Math.sin(t*speed)*.08);
    else if(pose==='sneak')c.rotate(Math.sin(t*speed)*.05);
  }
  if(pose==='bolt'&&by){
    const col=COLORS[by];
    stamp(c,'rsack'+by,scale,-1.3,-1.8,2.4,1.9,g=>swollenSackArt(g,col));
  }
  stamp(c,'racc_'+key,scale,-2.1,-2.1,3.5,2.5,g=>bodyArt(g,key));
  if(pose==='glance'){
    // Nervous eyes glancing left and right inside the bandit mask!
    const look=calm?0:Math.sin(t*5.5)*.06,blink=(t*1.2)%2.4<.12;
    c.save();c.translate(.36,-.94);c.rotate(-.06);
    for(const ex of [-.12,.32]){
      disc(c,ex,-.07,.15,blink?.03:.16,PAPER);
      if(!blink){
        disc(c,ex+look,-.06,.075,.085,INK);
        disc(c,ex+look-.025,-.1,.028,.028,PAPER);
      }
    }
    c.restore();
  }
  c.restore();
}

export function raccoonIcon(c,scale){
  stamp(c,'raccicon',scale,-1.1,-1.1,2.2,2.1,iconArt);
}
