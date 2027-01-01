import {ink,rim,gold,light,white,red,sin,cos,tau,R,use,box,line,oval,disc,tile,star,sprite,seed,label} from './art.mjs';
import {clamp} from './sim.mjs';
const oak='#753f39',wood='#ab5a39',sand='#f2be7e',cream='#ffe3a2';
const roofs=[
 ['#732d38','#ad3f36','#dd5235','#f87740','#ffaf55'],
 ['#273753','#26516a','#24727a','#3e9b91','#79d1ad'],
 ['#59324a','#8e404b','#b5544a','#d66c4e','#ff9b60'],
 ['#40304b','#524060','#675380','#8c7093','#ba8f9b']
];
export function layout(w,h) {
  const x=R(w/2), y=R(h*.38), ground=y+34, spacing=R(Math.min(135,w*.293+6));
  const lane=R(Math.min(h-62, y+127+(h-336)*.38));
  return {w,h,x,y,ground,spacing,lane,fx:x+spacing+1,fy:R((ground+lane)*.5)+3,bx:x-spacing,by:R((ground+lane)*.47)+5};
}
function cloud(x,y,size,rng) {
  for(let i=0;i<8;i++){
    const u=x+i*size,v=y-size*2*sin(i*.45)*rng();
    oval(u,v,size+2,size*.8,'#beefe5');
    oval(u,v-2,size+1,size*.7,'#fff8df');
    box(u-size,v,size*2,y-v+2,'#fff8df');
  }
  box(x-12,y+4,size*5,1,'#e1f9ed');
}
function skyline({w,ground}) {
  const rand=seed(283), base=ground-61;
  for(let i=0;i<2;i++) for(let x=0;x<w;x++){
    let y=base+i*12+sin(x*.036+2*i)*9+cos(x*.069)*3+sin(x*.011)*11;
    box(x,y,1,ground-y,['#85c4c0','#599da2'][i]);
    if(rand()<.25) box(x,y-rand()*5,2,6,['#85c4c0','#599da2'][i]);
  }
  for(let i=0;i<w+16;i+=13) {
    const y=ground-34-rand()*26;
    box(i,y,12,ground-y,'#97c3b0');
    for(let k=0;k<8;k++)box(i-1+k,y-k,15-k*2,1,'#578695');
    for(let k=0;k<3;k++)box(i+2+k*3,y+3,1,4,'#598996');
  }
  box(0,ground-27,w,30,'#719656');
  for(let i=0;i<w+5;i+=5) oval(i,ground-27-rand()*9,8,7,'#89b050');
}
export function sky(v) {
  const rng=seed(124);
  for(let i=0;i<32;i++) {
    const k=i/31;
    box(0,R(v.ground*i/32),v.w,1+Math.ceil(v.ground/32),'rgb('+R(69+184*k)+','+Math.min(255,R(187+93*k))+','+R(225-22*k)+')');
  }
  for(let i=-25;i<v.w;i+=50+rng()*45) cloud(i,14+rng()*(v.ground-94),4+rng()*5,rng);
}
function planter(x,y,w,rng) {
  box(x,y,w,6,oak); box(x+1,y+1,w-2,3,'#da6842'); box(x,y,w,1,sand);
  for(let i=x+1;i<x+w;i+=2) {
    oval(i,y-1,2,2,'#39703f');box(i,y-3,2,2,'#a6c837');
    if(rng()<.65)box(i,y-2-rng()*3,2,2,rng()<.5?'#ff5362':light);
  }
}
function windowPane(x,y,w,h,shade) {
  tile(x-2,y-2,w+4,h+5,oak);
  tile(x-1,y-1,w+2,h+2,'#ffd895');
  box(x,y,w,h,ink); box(x+1,y+2,w-2,h-2,shade?'#465069':'#42697d');
  for(let j=0;j<w-2;j++) if(j%6<3)box(x+1+j,y+3,1,h*.36,'#66889a');
  box(x+Math.floor(w/2),y,1,h,wood);box(x,y+5,w,1,wood);
  box(x-3,y+h+1,w+6,2,wood);
}
function sign(x,y,style) {
  tile(x-15,y-9,31,20,ink,3);tile(x-14,y-8,29,17,'#e3984f',3);tile(x-13,y-7,27,15,oak,3);
  if(style===0){
    oval(x,y+2,10,5,'#4e2730');oval(x,y,10,5,'#df7834');oval(x,y-1,9,4,gold);
    for(let i=-5;i<6;i+=5)line(x+i,y-4,x+i-2,y-1,light,2);
  } else if(style===1) {
    line(x-4,y-4,x+5,y-6,gold,2);box(x-4,y-4,2,8,gold);box(x+5,y-5,2,7,gold);
    oval(x-6,y+4,3,2,light);oval(x+3,y+2,3,2,light);
  } else label(style===4?'WIGS':style===3?'CAFE':'INN',x,y-3,light,1,true);
}
function house(x,y,style,rng,wig) {
  x=R(x); y=R(y);
  const a=roofs[style], wall=['#ffd688','#ffcb8b','#e89d75','#ffddaa'][style];
  // Chimney and timbered facade
  box(x+19,y-106,12,36,rim); box(x+20,y-106,7,30,'#d57856');
  box(x+18,y-107,14,5,rim); box(x+19,y-106,12,2,'#ffb16b');
  box(x-40,y-66,81,66,rim);box(x-38,y-65,77,62,wall);
  box(x-38,y-65,77,12,'#dc8855');box(x+33,y-65,6,63,'#c47651');
  for(let k=0;k<48;k++){
    box(x-37+rng()*68,y-58+rng()*52,2+rng()*4,2,rng()<.5?'#edaa66':'#ffe6ad');
  }
  for(const xx of [x-38,x+34,x-14,x+11]) {
    box(xx,y-65,4,63,oak);box(xx+1,y-63,1,60,wood);
    box(xx-1,y-8,6,6,rim);box(xx-1,y-8,5,2,sand);
  }
  box(x-40,y-39,81,4,oak);box(x-40,y-39,81,1,wood);
  for(const off of [-25,24]) {
    windowPane(x+off-6,y-55,12,13,1);planter(x+off-9,y-42,18,rng);
    windowPane(x+off-7,y-23,14,16,0);
    for(let i=-5;i<=5;i+=5) oval(x+off+i,y-9,2,2,style?gold:'#f0a04b');
  }
  tile(x-10,y-28,21,26,oak,4); tile(x-8,y-26,17,25,ink,4);
  box(x-6,y-24,13,23,wood); box(x-4,y-20,9,9,'#354159');box(x,y-20,1,9,sand);box(x-4,y-16,9,1,sand);
  box(x+4,y-8,2,2,gold);box(x-12,y-2,25,3,rim);box(x-11,y-2,23,1,cream);
  // Shingled hip roof with illuminated top edges
  for(let j=0;j<35;j++) {
    const w=30+Math.floor(j*.42), yy=y-95+j;
    box(x-w-2,yy,2*w+5,1,rim);
    box(x-w,yy,2*w+1,1,a[j%6===5?1:2]);
    for(let i=x-w;i<x+w;i++) {
      let q=(i+3000+Math.floor(j/6)*4)%9;
      if(j%6===0&&q<7 || j%6<4&&q===0)box(i,yy,1,1,a[3]);
      if(q===8&&j%6>=3)box(i,yy,1,1,a[1]);
    }
    box(x-w,yy,2,1,a[4]);box(x+w-4,yy,5,1,a[1]);
  }
  box(x-32,y-97,65,3,a[0]);box(x-31,y-97,62,1,a[4]);
  box(x-46,y-61,93,4,a[0]);box(x-45,y-61,91,1,a[3]);
  // Gabled attic
  box(x-15,y-77,31,23,oak);box(x-13,y-77,27,22,wall);
  for(let i=0;i<=19;i++){
    box(x-i,y-93+i,1+i*2,1,wall);
    for(const d of [-1,1]){
      box(x+d*i-2,y-96+i,5,7,a[0]);box(x+d*i-2,y-96+i,5,2,a[4]);
    }
  }
  windowPane(x-6,y-76,13,15,0);
  sign(x,y-45,wig?4:style);
  const aw=['#f04c37','#178c84','#bd4460','#9c5787'][style];
  for(let i=0;i<11;i++) {
    const u=x-38+i*7;
    box(u,y-34,7,13,oak);
    tile(u,y-32,7,10,i%2?cream:a[1],1);
    box(u,y-33,7,7,i%2?white:aw);
    box(u,y-32,7,1,i%2?white:a[4]);
    box(u+1,y-26,5,1,i%2?light:a[3]);
  }
  planter(x-39,y-4,16,rng);planter(x+22,y-4,18,rng);
}
function tree(x,y,s,rng) {
  oval(x,y,s*.76,5,'#946345');
  box(x-5,y-s*2,11,s*2,oak);box(x-3,y-s*2,3,s*2,wood);
  line(x,y-s,x-s*.58,y-s*1.6,oak,4);
  const colors=['#274b40','#316840','#509a37','#86b937','#b5d743','#e2ed69'];
  const blobs=[];
  for(let i=0;i<30;i++){
    const a=rng()*tau,d=rng(),k=cos(a)*d;
    blobs.push([x+s*k,y-s*1.88+s*sin(a)*d,s*(.29+rng()*.34)]);
  }
  blobs.sort((a,b)=>b[1]-a[1]);
  for(let pass=0;pass<2;pass++) for(let [u,v,r] of blobs) {
    if(!pass){disc(u,v,r+1,colors[0]);continue;}
    const j=clamp(R((y-v)/s*1.8-2),1,3);
    disc(u,v,r,colors[j]);oval(u-1,v-r*.3,r*.88,r*.64,colors[j+1]);
    for(let i=0;i<6;i++)box(u-r*.7+r*rng(),v-r*.8+r*rng()*.6,2,2,colors[j+2]);
  }
}
function lamp(x,y) {
  oval(x,y,7,2,'#c38757');
  box(x-2,y-36,5,36,ink);box(x-1,y-34,1,30,'#83605b');
  tile(x-5,y-4,11,5,ink);tile(x-3,y-9,7,7,ink);
  box(x-5,y-42,11,13,ink);box(x-3,y-41,7,10,gold);box(x-2,y-40,4,8,light);box(x,y-40,1,9,wood);
  for(let i=0;i<7;i++)box(x-i,y-48+i,2*i+1,1,ink);
  box(x-1,y-50,3,4,ink);box(x,y-50,1,2,gold);
}
function pavement({w,h,x,ground:g,lane},rng) {
  box(0,g,w,h-g,'#e6b278');
  for(let j=g;j<h;j+=8)for(let i=-10;i<w;i+=16){
    let u=i+((j-g)%16?8:0);
    const col=['#f6c889','#fbd190','#ffd694','#f4c283','#facc8b'][R(rng()*4)];
    tile(u,j,16,8,col,1);box(u+2,j,12,1,'#ffdf9a');
    box(u+3,j+7,11,1,'#edb979');
    if(rng()<.5)box(u+rng()*10+1,j+2+rng()*3,2+rng()*3,1,rng()<.5?'#ffe3a3':'#ecb675');
  }
  for(let i=0;i<w;i+=14) {
    tile(i,g+4,14,6,'#ae7055',1);tile(i,g+2,14,6,'#e69764',1);box(i+1,g+2,12,2,'#ffdc96');
  }
  for(let d of [-1,1]) {
    let edge=x+d*(x-13);
    for(let j=g+5;j<h;j++){
      const n=R(18+sin(j*.065)*7+Math.max(0,j-lane)*.66);
      let u=d<0?0:w-n;
      box(u,j,n,1,'#88bd3d');box(u+(d<0?n-3:0),j,3,1,'#b1ce45');
      if(j%3===0)box(u+rng()*n,j,4,2,'#619938');
      if(rng()<.4)star(u+rng()*n,j,rng()<.6?white:red,1);
    }
    if(x>175)lamp(edge-d*24,g+42);
    if(x>195)lamp(x+d*(x-51),lane+14);
  }
}
export function town(v,legacy) {
  const {w,h,x,spacing:p,ground:g,lane}=v,rng=seed(1984);
  skyline(v);
  pavement(v,rng);
  for(let d of [-1,1]){
    for(let n=4;n>=0;n--) {
      const xx=x+d*(p+n*84);
      if(xx<-45||xx>w+45)continue;
      house(xx,g-(n%2?11:3),n?(d>0?2:3):(d>0?1:0),rng,legacy.wigs&&d<0&&n===1);
    }
    tree(x+d*(p-49),g+4,19,rng);
    if(x>165)tree(x+d*(p+53),g+8,22,rng);
    tree(x+d*(x-3),g+33,27,rng);
    tree(x+d*(x-8),lane+(x<165?79:48),25,rng);
    tree(x+d*(x-36),h+26,28,rng);
    if(x>200)tree(x+d*(x-83),h+48,32,rng);
    for(let i=0;i<20;i++){
      const xx=x+d*(x-10-rng()*Math.min(96,x*.46)), yy=h-rng()*18;
      oval(xx,yy,8,6,'#336345');oval(xx,yy-3,7,5,'#639f38');oval(xx-1,yy-5,6,3,'#adce3e');
      star(xx-2,yy-6,rng()<.4?white:'#ff6b52',2);
    }
  }
}
export function layer(v,fn,scale=1) {
  const canvas=document.createElement('canvas');
  canvas.width=v.w*scale; canvas.height=v.h*scale;
  const ctx=canvas.getContext('2d');use(ctx);ctx.scale(scale,scale);
  fn(); return canvas;
}
export function solarPoint(v,solar) {
  const pos=(solar-360)/840;
  const x=v.w*(.14+.72*pos), y= v.y*.3+14-29*sin(pos*Math.PI)+Math.max(0,solar-1100)*.4;
  return {x,y:Math.max(v.w<350&&x<114?60:21,y)};
}
export function sun(v,solar,t) {
  const {x,y}=solarPoint(v,solar);
  for(let i=0;i<12;i++){
    const a=i*tau/12+t*.08;
    line(x+cos(a)*18,y+sin(a)*18,x+cos(a)*22,y+sin(a)*22,light,2);
  }
  disc(x,y,15,white);disc(x,y,14,'#ffb438');disc(x,y-1,13,'#ffe85e');
  oval(x-4,y-7,6,3,light);star(x-8,y-6,white,2);
}
export function skyMotion(v,t,m) {
  const {x,spacing:p,ground:g}=v;
  for(let d of [-1,1]){
    for(let i=0;i<4;i++){
      let k=(i*8+t*7)%32;
      oval(x+d*p+25+k*.45+sin(k*.3)*2,g-111-k,1+k*.11,1+k*.08,'rgba(255,255,232,.55)');
    }
    const a=x+d*p;
    if(m>=540&&m<1080){
      box(a-7,g-25,15,20,ink);
      box(a-6,g-24,9,18,rim);box(a-5,g-23,6,13,'#b46845');
      box(a+5,g-20,2,13,'#ffa848');
    }
    for(let j=0;j<3;j++){
      const u=(t*8+v.w*(d===1?.79:.34)+j*12)%v.w,b=22+j*4+sin(t+j)*2;
      for(let f of [-1,1])line(u,b,u+f*3,b-1-R(sin(t*4+j)*1.5),'#355472');
    }
  }
}
