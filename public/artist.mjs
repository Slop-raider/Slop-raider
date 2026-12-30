// The artist, the two easels and the painting shared by the island.
import {INK,PAPER,YELLOW,COLORS,disc,slab,poly} from './look.mjs';
import {stamp} from './stamp.mjs';

const pink='#ff94a0',fur='#b5a3c6',red='#ff4856',wood='#ec9250',sea='#13bed2';
function oval(c,x,y,w,h,color,rim=2){
  disc(c,x,y,w+rim,h+rim,INK);
  disc(c,x,y,w,h,color);
}
function stroke(c,color,width,...points){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1))if(p.length===2)c.lineTo(...p);else c.quadraticCurveTo(...p);
  c.stroke();
}

function face(c){
  for(const x of [-21,16]){
    oval(c,x,-57,16,16,fur,2.6);
    disc(c,x,-57,11.5,11.5,pink);
    disc(c,x-3,-60,5,6,'#ffc4b6');
  }
  oval(c,0,-43,24,21,fur,2.6);
  oval(c,13,-37,16,10,PAPER);
  disc(c,4,-39,14,12,PAPER);
  for(const x of [1,17]){
    disc(c,x,-45,3.8,5.6,INK);
    disc(c,x+.6,-47,1.4,1.6,'#ffffff');
  }
  disc(c,27,-42,5,4,INK);disc(c,28,-43,1.6,1,pink);
  disc(c,-9,-38,5,3,pink);
  stroke(c,INK,2,[7,-35],[11,-30,15,-36]);
  for(const y of [-1,1])stroke(c,INK,1.6,[-13,-36+y*2],[-29,-36+y*5]);
  // Crooked beret with a little stem.
  c.save();c.translate(-3,-63);c.rotate(-.16);
  slab(c,-18,-3,38,10,5,INK);
  stroke(c,INK,5,[0,-11],[-1,-17,5,-19]);
  oval(c,-3,-5,25,9.5,'#c3214a',2.4);
  disc(c,-6,-7,21,7.5,red);
  disc(c,-15,-9,6,2,'#ff9992');
  c.restore();
}
function mouse(c){
  for(const [color,width] of [[INK,7],[pink,3.6]])
    stroke(c,color,width,[-10,-7],[-42,2,-44,-14],[-46,-25,-37,-22],[-31,-19,-36,-15]);
  oval(c,-3,-17,19,16,fur,2.5);
  oval(c,1,-17,16,14,PAPER);
  for(const y of [-20,-12])slab(c,-13,y,29,4,2,'#4653b2');
  oval(c,-13,-5,8,4,pink);oval(c,11,-5,8,4,pink);
  poly(c,INK,-13,-31,-29,-17,-10,-21,5,-25);
  poly(c,red,-14,-28,-24,-20,-11,-23);
  oval(c,0,-27,16,4,red);
  face(c);
}

// The local easel has a tiny seascape. The remote one shows every turn.
function board(c,landscape){
  for(const side of [-1,1]){
    for(const [width,col] of [[9,INK],[5,wood]])stroke(c,col,width,[side*18,0],[side*4,-50]);
  }
  slab(c,-31,-50,62,43,4,INK);
  slab(c,-28,-47,56,37,2,PAPER);
  slab(c,-34,-11,68,8,3,INK);
  slab(c,-31,-9,62,3,1,wood);
  slab(c,-8,-53,16,7,2,INK);
  slab(c,-6,-51,12,3,1,wood);
  if(!landscape)return;
  c.fillStyle='#92e8fa';c.fillRect(-25,-44,50,31);
  disc(c,10,-33,7,7,YELLOW);
  c.fillStyle=sea;c.fillRect(-25,-29,50,16);
  poly(c,'#318ad6',-25,-19,-8,-24,8,-20,25,-25,25,-13,-25,-13);
  for(const [x,y] of [[-20,-24],[8,-27],[1,-17]])stroke(c,PAPER,2,[x,y],[x+9,y]);
  stroke(c,INK,1.7,[-15,-37],[-11,-37,-10,-34],[-9,-38,-5,-38]);
}

// All drawing sizes below are relative to the width of one easel (about 64).
export function easel(c,scale,line,by){
  stamp(c,'easel'+!!line,scale,-36,-56,72,62,g=>board(g,!line));
  if(!line?.length)return;
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(let i=0;i<line.length;i+=2){
    l=Math.min(l,line[i]);r=Math.max(r,line[i]);t=Math.min(t,line[i+1]);b=Math.max(b,line[i+1]);
  }
  const s=Math.min(43/Math.max(1,r-l),26/Math.max(1,b-t));
  let x,y;
  c.beginPath();
  for(let i=0;i<line.length;i+=2){
    x=(line[i]-(l+r)*.5)*s;y=(line[i+1]-(t+b)*.5)*s-29;
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  const color=COLORS[by];
  c.strokeStyle=color.dark;c.lineWidth=5;c.stroke();
  c.strokeStyle=color.main;c.lineWidth=3;c.stroke();
  oval(c,x,y,3,3,color.light,1.5);
}

// Facing the seascape, then dipping the brush into a pot of the looper's paint.
export function artist(c,scale,t,by=0,age=0){
  const color=COLORS[by]?.main||sea;
  c.save();c.translate(55,-2);c.rotate(.06);easel(c,scale);c.restore();
  stamp(c,'artist',scale,-50,-87,88,94,mouse);
  c.save();c.translate(47,-2);
  slab(c,-11,-13,22,17,5,INK);slab(c,-8,-12,16,14,3,wood);
  oval(c,0,-11,11,4,color);slab(c,2,-12,4,8,2,color);
  c.restore();
  const dip=by&&age<.8?Math.sin(Math.PI*age/.8):0;
  c.save();c.translate(14,-17);c.rotate(-.48+.15*Math.sin(t*5)+.6*dip);
  stroke(c,INK,9,[-12,0],[24,0]);stroke(c,wood,5,[-12,0],[24,0]);
  oval(c,33,0,10,6,'#975141');
  poly(c,INK,35,-8,49,-6,42,6,35,8);
  disc(c,37,-.5,6,5.7,color);
  poly(c,color,36,-6,46,-4,40,4,36,5);
  slab(c,18,-7,10,14,2,INK);slab(c,20,-5,6,10,1,'#b3dfea');
  slab(c,20,-4,6,3,1,PAPER);
  c.restore();
  oval(c,14,-17,6,5,pink);
}

export function mouseIcon(c,size){
  stamp(c,'mouseIcon',size,-1.15,-1.1,2.3,2.2,g=>{g.scale(.029,.029);g.translate(1,52);face(g);});
}
export function paw(c,x,y,r,color=PAPER){
  c.save();c.translate(x,y);c.rotate(-.32);c.scale(r,r);
  oval(c,0,.24,.63,.46,color,.12);
  for(const [u,v] of [[-.7,-.27],[-.26,-.66],[.26,-.66],[.7,-.27]])oval(c,u,v,.18,.24,color,.09);
  c.restore();
}

// Round dots travel toward the canvas. Batch them so long lines need just two fills.
export function thread(c,x,y,u,v,spacing,color,phase){
  const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)/spacing));
  for(const [radius,col] of [[.205,INK],[.135,color]]){
    const r=spacing*radius;
    c.fillStyle=col;c.beginPath();
    for(let i=phase;i<n;i++){
      const dx=x+(u-x)*i/n,dy=y+(v-y)*i/n;
      c.moveTo(dx+r,dy);c.ellipse(dx,dy,r,r,0,0,Math.PI*2);
    }
    c.fill();
  }
}
