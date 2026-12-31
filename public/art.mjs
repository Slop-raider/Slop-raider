import {sample, elevation, wet, FINISH, clamp} from './walk.mjs';
export const ink='#402734', cream='#fff9df', coral='#ff5a47', tau=Math.PI*2;
export let g;
export function pen(ctx) {g=ctx; g.lineJoin=g.lineCap='round';}
export function local(x,y,s=1,a=0,sy=s) {g.save(); g.translate(x,y); if(a)g.rotate(a); g.scale(s,sy);}
export function back(){g.restore();}
export function gradient(y,end,...cols){
  const grad=g.createLinearGradient(0,y,0,end);
  cols.forEach((v,i)=>grad.addColorStop(i/(cols.length-1),v));
  return grad;
}
function finish(color,stroke,width) {
  if(color){g.fillStyle=color; g.fill();}
  if(stroke){g.strokeStyle=stroke; g.lineWidth=width; g.stroke();}
}
export function oval(x,y,w,h,color,stroke,width=1,angle=0) {
  g.beginPath(); g.ellipse(x,y,w,h,angle,0,tau); finish(color,stroke,width);
}
export function dot(x,y,r,c,s,w){oval(x,y,r,r,c,s,w);}
export function box(x,y,w,h,c){g.fillStyle=c; g.fillRect(x,y,w,h);}
export function path(points,c,s,width=1) {
  g.beginPath(); g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;){
    const p=points[i++];
    if(p==='Z')g.closePath();
    else if(typeof p==='number')g.lineTo(p,points[i++]);
    else if(p.length===4)g.quadraticCurveTo(...p);
    else g.bezierCurveTo(...p);
  }
  finish(c,s,width);
}
export function line(p,c,w=2){path(p,null,c,w);}
export function rect(x,y,w,h,r,c,s,width) {
  r=Math.min(w/2,h/2,r);
  path([x+r,y,x+w-r,y,[x+w,y,x+w,y+r],x+w,y+h-r,[x+w,y+h,x+w-r,y+h],x+r,y+h,[x,y+h,x,y+h-r],x,y+r,[x,y,x+r,y],'Z'],c,s,width);
}
export function words(str,x,y,size,c=ink,align='center',border=null,width=3,weight=900) {
  g.font=weight+' '+size+'px "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
  g.textAlign=align; g.textBaseline='middle';
  if(border){g.lineWidth=width;g.strokeStyle=border;g.strokeText(str,x,y);}
  g.fillStyle=c;g.fillText(str,x,y);
}
function random(seed) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function cloud(x,y,s) {
  local(x,y,s);
  const pts=[-130,0,[-137,-17,-110,-29,-94,-26],[-99,-59,-61,-74,-37,-59],[-21,-130,84,-116,80,-48],[111,-58,134,-32,130,-14],[154,-16,163,-3,152,1],[110,7,-115,6,-130,0]];
  path(pts,'#e1faf0');
  local(0,-8,.98);
  path(pts,gradient(-95,3,'#fffff6','#fffde8','#f4fcee'));back();
  oval(-151,-4,12,4,'#fffff6'); oval(167,-8,6,3,'#fffef0');
  back();
}
function bush(x,y,r,c,lit,seed=17){
  const rand=random(seed);
  oval(x,y,r,r*.44,c);
  for(let i=0;i<8;i++){
    const t=i*.43+.08, a=x+Math.cos(t)*r*.9,b=y-Math.sin(t)*r*.4, size=r*(.16+rand()*.16);
    dot(a,b,size,lit);
    dot(a+size*.14,b+size*.25,size*.98,c);
  }
}
function tree(x,y,s){
  local(x,y,s);
  oval(12,2,43,6,'rgba(49,120,82,.2)');
  path([-7,0,-4,-70,5,-70,9,0],'#886b45');
  oval(0,-92,38,70,'#429e6a');
  oval(-8,-105,31,56,'#73bc60');
  oval(-15,-116,23,42,'#9bd963');
  for(let i=0;i<6;i++)oval(Math.sin(i*4)*16-5,-138+i*13,3,7,'#c7e85e',null,0,i%2?.6:-.6);
  line([0,-4,0,-85],'#916a43',5);
  line([0,-42,19,-64],'#916a43',4);
  line([0,-57,-17,-78],'#916a43',4);
  back();
}
function windmill(x,y,s,t){
  local(x,y,s);
  path([-37,0,-23,-102,23,-102,37,0],'#edd4a1','#9d7960',2);
  path([-35,-2,-22,-99,5,-99,13,-2],'#fff9d6');
  path([-34,-97,[-17,-130,0,-140],[23,-125,34,-97],'Z'],'#ee6851','#ad5850',3);
  path([-31,-99,[-20,-123,0,-138],[-6,-126,-8,-99]],'#ff9362');
  rect(-11,-31,22,35,10,'#946151');box(-11,-19,22,20,'#946151');
  rect(-7,-64,14,17,6,'#76b4bb','#885a53',2);
  local(0,-93,1,t*.13+.5);
  for(let i=0;i<4;i++){
    g.rotate(Math.PI/2);
    path([0,-21,0,-88,-17,-88,-11,-21,'Z'],'#ffffe6','#b28c65',2.2);
    for(let j=0;j<4;j++)line([0,-35-j*14,-12-j,-35-j*14],'#e8c99a',2);
    line([0,0,0,-91],'#915d48',4);
  }
  dot(0,0,10,'#ffa754','#8b5947',4);back();back();
}
function fence(x,y,s,tilt) {
  local(x,y,s,tilt);
  for(let h of [-45,-20]){
    rect(-225,h,458,13,3,'#bd7942','#975b3d',2);
    rect(-225,h,458,8,2,'#f8bb68');
    line([-225,h,233,h],'#ffe098',2);
  }
  for(let i=-2;i<=2;i++){
    local(i*94,0,1,.04*Math.sin(i*3.6+1));
    path([-11,0,-11,-61,[-6,-68,9,-65],12,-58,10,0],'#d78945','#945438',2.5);
    path([-10,0,-10,-61,[-4,-66,6,-64],4,-2],'#ffc376');
    line([-9,-59,4,-62],'#ffebaa',3);
    for(let h of [-39,-14])dot(-2,h,2.4,'#965741');
    back();
  }
  back();
}
export function sky(w,y,s,t,scroll=0) {
  box(0,0,w,y+33*s,gradient(0,y,'#76d7f6','#a8e9fa','#fff8c4'));
  const r=random(73);
  for(let i=-1;i<Math.ceil(w/(570*s))+1;i++){
    const x=(i*570+50)*s-scroll*.12;
    cloud(x,y*(.5+.09*Math.sin(i*3.7)),s*(.95+.19*Math.sin(i*4)));cloud(x+338*s,y*(.35+.08*Math.sin(i)),.49*s);
    cloud(x+245*s,y*(.72+.05*Math.sin(i*4.4)),1.28*s);
  }
  // Blue ridges in the distance
  for(let j=0;j<2;j++){
    const ridge=[-8,y+5];
    for(let x=-8;x<w+10;x+=5){
      const u=(x+.18*scroll)/s;
      ridge.push(x,y-s*(103-j*32+Math.cos(u/97+j*4)*24+Math.sin(u/42+2*j)*13+Math.sin(u/173)*19));
    }
    path([...ridge,w+8,y+5],j?'#82d4ba':'#a2e0d1');
  }
  for(let i=0;i<55;i++){
    const x=r()*w, h=(13+r()*48)*s;
    oval(x,y-38*s,h*.33,h,'#7aceac');
  }
  for(let j=0;j<3;j++){
    const hill=[-10,y+22*s];
    for(let x=-10;x<=w+10;x+=6){
      const u=(x+scroll*.24)/s;
      hill.push(x,y-s*(71-j*27+Math.cos(u/147+j*2)*29+Math.sin(u/264)*20));
    }
    path([...hill,w+10,y+22*s],['#75c98a','#99db66','#c4e962'][j]);
    line(hill.slice(2),['#95dda1','#b6ef75','#def57c'][j],3*s);
  }
}
export function meadow(w,h,y,s,t) {
  sky(w,y,s,t);
  const r=random(101);
  windmill(w*.817,y-47*s,s*.87,t);
  for(let i=0;i<18;i++){
    const x=r()*w,k=.2+r()*.32;
    if(Math.abs(x-w*.817)>60*s)tree(x,y-(10+r()*49)*s,s*k);
  }
  tree(-9*s,y-25*s,s*1.18);tree(59*s,y-25*s,s*.87);
  tree(w-12*s,y-34*s,s*1.49);
  for(let i=0;i<30;i++){
    const x=r()*w;
    bush(x,y-(5+27*r())*s,(28+46*r())*s,'#6dc565','#a7df59',i);
  }
  fence(53*s,y+3*s,s,.064);fence(w-30*s,y+4*s,s,-.06);
  for(let j=0;j<=1;j++){
    const x=w*j;
    bush(x,y+21*s,132*s,'#399f64','#7dc947');
    bush(x+(j?-115:115)*s,y+31*s,75*s,'#5bb845','#acdc4f');
  }
  path([0,y-1,[w*.5,y+28*s,w,y-1],w,h,0,h],gradient(y,h,'#bbe959','#a9df44','#72c947','#49a953'));
  // Sunlit track in the grass, scattered clumps and glints
  oval(w*.5,y+96*s,w*.47,73*s,'rgba(230,246,103,.33)');
  for(let i=0;i<Math.round(220*w/(1200*s));i++){
    const x=r()*w, a=r(), b=y+4*s+a*(h-y),k=s*(.38+a);
    if(Math.abs(x-w/2)<207*s && a<.55)continue;
    if(i%4===0)grass(x,b,k*(.5+r()),i%8?'#79c33c':'#dff159');
    else oval(x,b,k*(3+r()*12),k*(1+r()*2),['#d5ee57','#92ce43','#8fcf36','#dff66b'][i%4]);
  }
  for(let i=0;i<95;i++){
    const x=r()*w, a=r(), b=y+6*s+a*(h-y);
    if(Math.abs(x-w/2)<200*s && b<y+156*s)continue;
    flower(x,b,s*(.32+a*.62),i%4===0?'#ff7754':i%3?'#fffce7':'#ffd732',i);
  }
  for(let j=0;j<=1;j++){
    local(w*j,h,(j?-1:1)*s,0,s);
    bush(54,-6,161,'#238f60','#51b94e');
    bush(177,29,111,'#36aa52','#65c74d');
    for(let i=0;i<12;i++){
      const x=r()*179;
      oval(x,-17-r()*45,12+r()*10,43+r()*30,i%3?'#65c63e':'#168a62',null,0,r()*2-1);
    }
    flower(39,-78,1.64,'#fffbee',0);flower(87,-30,1.13,'#ffb937',3);
    flower(14,-133,.92,'#ff7651',3);
    back();
  }
}
function grass(x,y,s,c) {
  local(x,y,s);
  path([-11,1,-17,-9,-5,-3,-5,-14,2,-3,12,-10,8,1],c);back();
}
export function flower(x,y,s,c,i) {
  local(x,y,s,(i%7-3)*.1);
  line([0,0,1,16],'#58a33b',2.7);
  oval(-4,12,7,3,'#64b53c',null,0,.53);
  for(let j=0;j<5;j++){
    g.rotate(tau/5);
    oval(0,-6,4.6,6,c);
  }
  dot(0,0,5,c==='#fffce7'||c==='#fffbee'?'#ffbc22':'#ff9034');
  back();
}
export function butterfly(x,y,t,k) {
  local(x+22*Math.sin(t*.92)*k,y+14*Math.cos(t*1.9)*k,k,-.4+.24*Math.cos(t));
  for(let j of [-1,1]){
    local(0,0,j*(.68+.3*Math.sin(t*13)),0,1);
    oval(9,-7,8,13,'#ffad38','#813c32',2,-.68);
    oval(8,4,8,6,'#ff7541','#813c32',2);
    dot(11,-11,3,'#fff5b3');
    line([0,-4,4,-12],ink,1.5);
    back();
  }
  oval(0,0,2.6,7,ink);back();
}
const palettes=[
  ['#fff48c','#ffcc39','#ff8a24','#ef7620','#ff624a'],
  ['#eaf59a','#a4db51','#52b457','#50a54e','#70c050'],
  ['#ffeff5','#ff97ac','#f05277','#de4779','#fc7c9a'],
  ['#b2f6ff','#59ceed','#4d92e1','#477bda','#59ceed'],
  ['#efdaff','#c3a0ff','#9161d5','#9264c2','#c3a0ff'],
  ['#fff5d5','#edbf80','#ce784d','#ba6039','#e9a363']
];
const shell=[-143,12,[-145,-53,-96,-113,-10,-115],[78,-119,142,-75,147,-5],[153,69,106,103,10,106],[-94,111,-141,74,-143,12],'Z'];
function sprout(t) {
  local(-7,-109,1,.1*Math.sin(t*3));
  line([0,5,[7,-16,0,-36]],ink,11);
  line([0,5,[7,-16,0,-36]],'#93c736',5);
  path([2,-25,[-26,-17,-51,-35,-53,-60],[-27,-66,-1,-50,2,-25]],'#8bd43a',ink,5);
  path([0,-24,[4,-58,30,-75,64,-68],[59,-38,37,-17,0,-24]],'#83d232',ink,5);
  path([9,-39,[25,-65,38,-64,58,-65],[31,-54,35,-50,9,-39]],'#d6f856');
  line([-35,-46,[-17,-43,0,-26],[19,-42,40,-48]],'#478531',3.3);
  back();
}
function face(t,pal,look,expression) {
  const [light,mid,dark,spot]=pal;
  local(0,0,1+Math.sin(3*t)*.008,0,1-Math.sin(t*3)*.016);
  sprout(t);
  path(shell,gradient(-113,91,light,mid,mid,dark),ink,6);
  path([-132,28,[-103,89,80,115,141,16],[138,75,82,103,-2,103],[-83,100,-125,75,-132,28]],spot);
  path([-118,-45,[-74,-132,66,-130,114,-64],[52,-114,-59,-110,-118,-45]],'rgba(255,255,225,.52)');
  oval(-76,-78,21,8,'rgba(255,255,255,.82)',null,0,-.52);
  dot(-102,-57,6,'#fffada');
  for(const [x,y,r] of [[-119,3,7],[-110,-10,4],[-126,-15,3],[114,-38,7],[123,-19,4],[101,-45,4],[-80,68,6],[-64,74,3],[97,62,4]])dot(x,y,r,spot);
  local(18,1,1);
  const blink=(t%4.38>4.22||t%10.1>9.98);
  for(const k of [-1,1]){
    oval(k*78,29,18,10,'#ff8366');
    line([k*78-5,28,k*78-3,24],'#ffb095',3); line([k*78+2,29,k*78+4,25],'#ffb095',3);
    local(k*54,-6,1);
    if(blink||expression==='yay') line([-16,4,[0,expression==='yay'?-17:10,16,4]],ink,7);
    else {
      oval(0,1,21,28,'#fffce7',ink,4.7);
      local(look[0]*4+2,look[1]*4+2,1);
      oval(0,0,16,23,'#302330');
      dot(-5,-10,6,'#fff');dot(6,7,3.8,'#fff');
      back();
    }
    back();
  }
  if(expression==='oh') oval(0,26,9,12,ink);
  else {
    path([-18,18,[0,24,18,18],[16,47,-14,48,-18,18]],ink,ink,4);
    path([-12,31,[0,25,12,31],[0,45,-12,31]],'#ff8376');
  }
  back();back();
}
export function toe(leg,path,phase) {
  const [u,v]=sample(path,phase);
  return [leg.x+u,leg.y+v];
}
export function critter(c,paths,phase,t,{look=[.4,.4],expression='',color=0,edit=false,selected=-1,hover=-1,drag=null,spin=0,floor=null}={}) {
  const pal=palettes[color%palettes.length];
  const feet=c.legs.map((l,i)=>drag?.i===i?drag.p:toe(l,paths[i],phase));
  const top=-151-(c.tall-1)*90-c.length;
  // Bend the legs to plant each foot on the local slope. Swinging feet keep
  // their drawn clearance, and spinning bodies carry the legs with them.
  if(floor && !spin)feet.forEach(([x,y],i)=>{
    const l=c.legs[i], dy=y-l.y;
    const support=clamp(floor(x)-18,-80,70);
    feet[i][1]=support+Math.min(0,dy)*.84;
  });
  local(0,top,1,spin);
  const limbs=feet.map(([x,y],i)=>{
    const leg=c.legs[i], start=leg.root;
    const knee=start+(x-start)*.68+Math.sign(leg.x||1)*28*leg.reach;
    return [start,49,[knee,55+leg.y*.82+(1-leg.reach)*60,x,y-top]];
  });
  limbs.forEach(p=>line(p,ink,23));
  limbs.forEach((p,i)=>line(p,i%2?pal[2]:pal[1],12));
  local(0,0,c.wide,0,c.tall);face(t,pal,look,expression);back();
  if(edit){
    for(let i=0;i<paths.length;i++){
      const p=paths[i],leg=c.legs[i];
      if(!p)continue;
      const trace=p.concat([p[0]]).flatMap(([x,y])=>[leg.x+x,leg.y+y-top]);
      g.globalAlpha=selected===i?.96:.63;
      line(trace,'rgba(39,77,43,.5)',6);
      g.setLineDash([6,8]);line(trace,'#fff',3.8);g.setLineDash([]);
      g.globalAlpha=1;
    }
  }
  for(const i of feet.map((_,i)=>i).sort((a,b)=>(a===selected)-(b===selected))){
    const [x,y]=feet[i], on=selected===i||hover===i;
    local(x,y-top,on?1.12:1,0);
    if(edit){
      if(on)dot(0,0,33,'rgba(255,255,255,.44)',cream,2);
      dot(0,2,26,'rgba(77,53,32,.14)');
      dot(0,0,26,'#fffdf2');
    }
    oval(0,0,21,19,gradient(-17,11,'#ffac80',pal[4],'#de3940'),ink,4.6);
    oval(-5,-8,7.3,3.3,'rgba(255,255,255,.84)',null,0,-.35);
    if(paths[i] && edit) {
      line([-7,2,-2,7,8,-4],ink,6);line([-7,2,-2,7,8,-4],'#fff9df',3.4);
    }
    back();
  }
  back();
}
export function hint(x,y,t,left=false,compact=false){
  local(x,y,left?-1:1,0,1);
  g.setLineDash([5,10]);
  const trail=[25,1,[128,14,140,-95,52,-80],[20,-75,10,-49,12,-36]];
  line(trail,'rgba(33,89,48,.25)',6);line(trail,'#fff',4);
  g.setLineDash([]);
  line([0,-30,14,-49,26,-29],'#fff',4.5);
  local(compact?-144:114,(compact?112:-124)+Math.sin(t*3)*3,compact?1.39:1,-.085);
  rect(-84,-27,168,54,23,'rgba(51,66,34,.22)');
  rect(-84,-31,168,54,23,cream,ink,3.6);
  if(compact){
    path([41,-30,65,-46,61,-30],cream,ink,3.6);line([41,-30,60,-30],cream,5);
  }else{
    path([-30,21,-40,38,-13,21],cream,ink,3.6);line([-28,21,-15,21],cream,5);
  }
  local(0,-4,left?-1:1,0,1);words('Drag a foot!',0,0,22);back();back();
  local(13+3*Math.sin(t*3),9+4*Math.sin(t*3),1,-.4);
  path([-4,26,-4,1,[-4,-9,8,-9,8,2],8,15,[14,10,19,17],[26,14,29,22],[38,21,37,31],36,42,[34,52,29,55],29,61,3,61,3,55,[-3,51,-13,34],[-20,21,-10,18,-4,26]],'#fff',ink,3.7);
  line([8,15,8,23],ink,2.4);line([19,17,19,24],ink,2.4);line([29,22,29,27],ink,2.4);
  line([5,54,28,54],ink,2.5);
  back();back();
}
// Round brush lettering
const glyphs={
 W:[59, [0,0,9,47,[11,54,15,46],25,15,34,46,[37,52,40,45],51,-1]],
 i:[17,[5,18,4,48],[5,1,5,1.5]],
 g:[40,[29,20,[18,8,-2,20,3,38],[8,56,28,47,29,30]],[30,16,30,51,[30,68,10,68,4,60]]],
 l:[18,[5,-1,5,48]],
 e:[40,[5,36,31,29,[28,9,2,13,2,34],[2,50,21,54,31,43]]],
 a:[41,[28,20,[17,8,-2,20,3,38],[9,57,29,47,29,27]],[30,16,31,48]],
 k:[41,[4,0,4,48],[31,15,5,35],[17,28,33,49]]
};
export function logo(x,y,s){
  local(x,y,s,-.048);
  for(let n=0;n<4;n++){
    let dx=0,i=0;
    for(const ch of 'WiggleWalk'){
      if(i===6)dx+=12;
      const [advance,...strokes]=glyphs[ch];
      local(dx,[0,-3,1,3,-2,1,-1,2,-1,1][i]+(n===0?5:0),1,[0,-.02,.04,-.05,-.03,.095,.07,0,.03,.03][i]);
      for(const p of strokes)line(p,[ink,'#fffbea',ink,i<6?'#fff9de':'#ffce36'][n],[28,28,22,12.5][n]);
      back();
      dx+=advance+1; i++;
    }
  }
  back();
}
export function flag(x,y,s){
  local(x,y,s);
  line([0,0,0,-103],ink,6);
  line([-1,0,-1,-103],cream,2.4);
  rect(0,-100,54,36,2,cream,ink,3);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++) if((i+j)%2===0)box(i*9,-100+j*9,9,9,ink);
  dot(0,-104,5,'#ffb42c',ink,2.5);
  back();
}
export function track(c,w,y,scale,origin,k,race=false) {
  const pos=x=>origin+scale*x;
  const px=x=>y-k*elevation(c,x);
  const pts=[];
  for(let i=-1;i<=w+7;i+=4){
    if(i>pos(c.step) && i-4<=pos(c.step))pts.push(pos(c.step),y,pos(c.step),px(c.step));
    pts.push(i,px((i-origin)/scale));
  }
  path([...pts,w,y+440,0,y+440],gradient(y-k,y+260,'#ace558','#73c541','#4da950'));
  line(pts,'#529641',race?4:11);
  line(pts,'#ddf673',race?2:6);
  const s=race?.45:1;
  for(let i=Math.floor(-origin/scale*4);i<(w-origin)/scale*4;i++){
    const a=pos(i/4), b=px(i/4);
    if(wet(c,i/4))continue;
    if(i%4===0)grass(a,b-2,s,'#77c73d');
    if(!race&&i%11===0)flower(a,b-12*s,s*.75,'#fffce7',i);
    if(!race)oval(a,b+s*(25+Math.cos(i*25)*8),12*s,2*s,'#bde849');
    if(!race&&i%3===0)grass(a,b+62*s,s,'#95d448');
  }
  for(const [x,width] of c.pools){
    const l=pos(x),d=width*scale;
    oval(l+d/2,y+5*s,d/2,20*s,'#66d9ef','#f5ffcd',3*s);
    oval(l+d/2,y,d*.42,9*s,'#3ebbe5');
    for(let i=1;i<5;i++)oval(l+d*i/5,y+s*Math.cos(i*4)*10,10*s,1.7*s,'#ecffff');
  }
  const a=pos(c.step),b=px(c.step),len=1.18*scale;
  rect(a,b,len,y+7*s-b,4*s,'#c5794b','#784437',3*s);
  rect(a-3*s,b-3*s,len+6*s,11*s,3*s,'#ffbc63','#784437',3*s);
  for(let i=1;i<5;i++)line([a+i*len/5,b+9*s,a+i*len/5,y+5*s],'#944d30',2*s);
  flag(pos(FINISH),y,s*1.35);
  if(!race)for(const d of [0,5,10,15]){
    local(pos(d),px(d),s);
    line([0,0,0,-57],'#8e6242',7);
    rect(-29,-68,58,27,6,'#ffe095','#885238',3);
    words(d+'m',0,-54,16);back();
  }
}
export function roadside(w,h,y,s,scroll,t,front=false){
  if(!front){
    const span=470*s;
    for(let i=0;i<Math.ceil(w/span)+2;i++){
      const a=i*span-(scroll*.4)%(span*1)-.3*span;
      tree(a,y-32*s,s*.8);tree(a+47*s,y-28*s,s*.55);
      bush(a+23*s,y-8*s,63*s,'#56bb67','#8ad64e');
      windmill(a+246*s,y-36*s,.65*s,t);
    }
    return;
  }
  const span=353*s;
  for(let i=0;i<Math.ceil(w/span)+2;i++){
    const a=i*span-(scroll*1.22)%span;
    bush(a,h+5*s,100*s,'#288d61','#51b34e');
    bush(a+148*s,h+32*s,93*s,'#35a154','#65bf43');
    flower(a-42*s,h-40*s,1.4*s,'#fffbee',0);
    flower(a+48*s,h-15*s,1.18*s,'#ffb937',3);
    grass(a+197*s,h-76*s,s*1.46,'#86cc3c');
    grass(a+97*s,h-91*s,s,'#94d949');
  }
}
