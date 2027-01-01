import {ink,rim,gold,light,white,red,sin,cos,tau,R,box,line,oval,disc,tile,star,sprite,label,heart} from './art.mjs';
import {clamp} from './sim.mjs';
const coats=['#4278cc','#e94a54','#659932','#ffab33','#ab65c8','#f56d43','#368c85','#875676'];
const hair=['#703939','#9d4534','#58353a','#ce6735','#58343a','#57343a','#d59044','#9a4f3a'];
const skin=['#ffc585','#ffbf82','#dd8951','#ffcb8b','#ffc88f','#b86945','#ffd096','#f4ac6c'];
const body=[
'....#####....',
'..##hhhhh##..',
'.#hhhhhhhhh#.',
'.#hhhhhhhhhh#',
'.#hhsssshhhh#',
'.#hssssssshh#',
'.#hsssisssi#.',
'.#sspsisssi#.',
'..#sppsssss#.',
'...##ssss##..',
'...#cffffc#..',
'..#cclccccc#.',
'..#ccclcccs#.',
'..#ssccccc#..',
'...#dddddd#..',
'....######...'];
const cap=[
'...########..',
'..#llllllcc#.',
'.#llcccccccc#',
'.#cccccyyccc#',
'.#dddddddddd#',
'..###########'];
const tuba=[
'......######',
'.....#yyyyy#',
'.....#lyyo#.',
'......#lyo#.',
'..###.#lo#..',
'##lyy##lo#..',
'yl#o#l#lo#..',
'..#y#y#lo#..',
'..#y#y#lo#..',
'..#l#yyyo#..',
'..#lyyyoo#..',
'...######...'];
export function person(x,y,id,role,walk=0,dir=1,z=1,look=false) {
  id=id%8;
  const post=role==='post',music=role==='music',thief=role==='thief',capOn=post||role==='fix'||role==='kid'||role==='empty';
  const p={i:ink,'#':ink,s:skin[id],c:coats[id],p:'#eb7b5c',d:rim,f:white,l:'#ffe796',y:gold,o:'#cf6827',h:hair[id]};
  if(thief)Object.assign(p,{h:ink,c:'#5a5272',f:'#8885a2'});
  if(role==='bald'||role==='gran')p.h=role==='gran'?white:p.s;
  if(post)Object.assign(p,{c:'#3474db',l:'#73cafa',d:'#253d81'});
  if(music)Object.assign(p,{c:'#dc3866',h:'#a03c32',l:'#ff9d9a'});
  if(role==='fix')Object.assign(p,{c:'#ec862f'});
  const step=R(sin(walk)*1.5);
  x=R(x);y=R(y);
  const a=R(x-6*z),b=R(y-(17+Number(Math.abs(step)>1)+Number(look))*z);
  for(const d of [-1,1])box(x+(d*(2+step*.67)-1)*z,b+15*z,z*3,3*z,ink);
  if(music||id===4) {
    tile(x-8*z,b+3*z,16*z,10*z,ink);tile(x-7*z,b+4*z,14*z,8*z,p.h);
    box(x-6*z,b,4*z,3*z,red);
  }
  sprite(a,b,body,p,z,dir<0);
  if(capOn)sprite(a,b-2*z,cap,p,z,dir<0);
  if(role==='gran'||id===6) {
    box(a,b-z,12*z,3*z,p.h);box(a+z,b-2*z,9*z,2*z,p.h);
  }
  if(role==='mayor') {
    box(a-z,b+z,15*z,z*2,ink);box(a+2*z,b-6*z,9*z,7*z,ink);box(a+2*z,b-z,9*z,2*z,'#993e58');
    box(x-z,b+8*z,z*5,z,white);
  }
  if(post){
    const u=x-dir*4*z;
    box(u-z*4,b+10*z,z*8,z*6,ink);box(u-z*3,b+11*z,z*6,z*4,'#ba6636');
    box(u-z*2,b+11*z,z*5,z*3,white);box(u,b+12*z,z,z,red);
  }
  if(music)sprite(x+(dir<0?-14:3)*z,b+4*z,tuba,p,z,dir<0);
  if(thief) {
    box(a+2*z,b+5*z,10*z,3*z,ink);
    box(x,b+6*z,z,2*z,white);box(x+dir*4*z,b+6*z,z,2*z,white);
    for(let i=0;i<2;i++)box(a+4*z,b+(11+i*2)*z,6*z,z,white);
  }
  if(role==='kid'||role==='empty'){
    box(x+5*z,b+11*z,3*z,4*z,'#c8643a');
    if(role==='kid')disc(x+6*z,b+10*z,2*z,'#ff96b4');
  }
  if(look) {
    for(let i=0;i<2;i++){
      const u=x+i*dir*4*z;
      box(u,b+4*z,z*2,3*z,white);box(u,b+4*z,z*2,z,ink);
    }
    box(x+dir*2*z,b+8*z,z,2*z,ink);
    if(id%2===0) {box(x,b-9*z,z*2,z*4,ink);box(x,b-4*z,z*2,z*2,ink);}
  }
}
function fountain(x,y,t) {
  oval(x,y+3,28,10,'#925747');
  oval(x,y,28,11,'#746078');oval(x,y-2,28,10,'#9b909a');
  for(let i=-22;i<24;i+=8)box(x+i,y,1,7,'#705a71');
  oval(x,y-5,28,10,'#f5d69c');oval(x,y-5,25,8,'#508097');oval(x,y-4,24,7,'#42b6cd');
  oval(x,y-4,18,5,'#77e4ea');
  tile(x-5,y-23,11,21,'#79697a');box(x-3,y-20,4,16,'#e4bc94');
  oval(x,y-20,12,6,'#a18286');oval(x,y-22,13,5,'#ffe0ab');oval(x,y-22,11,3,'#40adc8');
  for(let d of [-1,1]) {
    for(let k=0;k<2;k++){
      for(let j=0;j<=16;j++){
        const a=j/16;
        let u=x+d*(k?10+a*9:a*10),v=y+(k?-22:-29)-sin(a*3.14)*(k?5:12)+a*(k?19:8);
        box(u,v,2,2,(j-R(t*19))%7===0?white:'#81f3ff');
      }
    }
    for(let i=0;i<4;i++)star(x+d*(16+sin(t*3+i*8)*5),y-6-i*2+sin(t*6+i)*3,white,1);
  }
  disc(x,y-29,3,'#c87d44');disc(x-1,y-30,2,gold);
}
function marker(x,y,t,stage) {
  y+=R(sin(t*4)*1.8);
  tile(x-9,y-9,19,16,ink,3);tile(x-8,y-8,17,14,white,3);
  for(let i=0;i<5;i++)box(x-4+i,y+7+i,9-2*i,1,ink);
  for(let i=0;i<4;i++)box(x-3+i,y+6+i,7-2*i,1,white);
  if(stage===0)heart(x,y-2);
  else label(stage===1?'!':'*',x,y-5,red,1,true);
}
function shop(s,v,t) {
  const {bx:x,by:y}=v;
  oval(x,y+3,22,5,'#c78556');
  // barber pole
  box(x-19,y-27,7,27,ink);
  for(let j=0;j<20;j++)for(let i=0;i<5;i++)box(x-18+i,y-24+j,1,1,[red,white,'#3971b5',white][Math.floor((i+j)/3)%4]);
  disc(x-16,y-27,4,rim);disc(x-16,y-28,3,gold);star(x-17,y-29,white,1);
  tile(x-10,y-12,16,12,rim);box(x-9,y-9,14,5,red);
  person(x-3,y-3,3,'bald',0,1);
  if(!s.bald) {
    const n=R(5*(240-s.cuts)/240);
    tile(x-9,y-19-n,13,4+n,'#773d2b');
    box(x-6,y-19-n,5,1,'#c96e3e');
  } else star(x-5,y-20,white);
  person(x+11,y,6,'',0,-1);
  for(let d of [-1,1])line(x+6,y-18,x-2,y-18+d*(2+sin(t*14)*2),'#695b6c',2);
  if(s.held>22&&!s.bald){
    tile(x-15,y-40,31,6,ink);box(x-13,y-38,27*s.cuts/240,2,light);
  }
}
function leads(s,v,t,shadow) {
  const {x,lane,fx,fy,spacing:p,ground:g}=v, m=s.m, q=s.quest,step=m*1.14;
  function actor(u,b,id,role,dir,mark=true) {
    shadow(u,b,10);
    person(u,b,id,role,s.won?0:step,dir,1.3,s.bell>30);
    if(mark && (Math.abs(u-x)>50 || b>v.y+150))marker(u,b-39,t,s.won?0:q===0?0:1);
  }
  if(q===0){
    const k=clamp((m-539)/61),l=s.won?1:clamp((m-595)/40);
    const a=clamp((m-624)/36);
    const u=s.stage?fx-12:x-p+(2*p-12)*k-a*p*1.8;
    const b=s.stage?fy+23:lane-(lane-fy-23)*Math.max(0,k*4-3)+a*(lane-fy-23);
    actor(u,b,0,'post',!s.stage&&a>0?-1:1);
    const distance=clamp(l-(s.won?0:clamp((m-635)/48)));
    const from=Math.min(24,x-p-21);
    actor(fx+from+(12-from)*distance,lane-(lane-fy-24)*distance,1,'music',-1,!s.won);
  }else if(q===1) {
    let a=s.stage?1:clamp((m-680)/50)-clamp((m-760)/30);
    actor(x-p+25+(1-a)*17,lane-(lane-g+9)*a,4,'thief',-1);
    if(s.won){for(let j=-10;j<=11;j+=5)box(x-p+25+j,g-37,2,29,ink);}
  }else {
    const melted=!s.stage && m>=885;
    if(melted)oval(x+p-20,lane,6,2,'#ec8290');
    actor(x+p-28,lane,2,melted?'empty':'kid',1);
    if(s.stage&&!s.won){
      for(let j=0;j<4;j++)star(x+p-20+7*sin(t*4+j),lane-12+7*cos(t*4+j),'#edffff',2);
    }
    const a=s.won?1:clamp((m-869)/46);
    actor(x-p+(2*p+6)*a,lane,7,'gran',1,!s.won);
  }
}
export function activity(v,s,t,solar) {
  const {x,fx,fy,ground:g,lane,spacing:p,w,h}=v;
  const shadow=(a,b,r)=>{
    let n=R(clamp((790-solar)/220,-1.4,1.4)*r);
    oval(a+n,b+1,r+Math.abs(n)*.55,r*.33,'rgba(103,46,54,.27)');
  };
  shadow(x,v.y+91,54);
  const stride=s.m,look=s.bell>30;
  // Class spills into the street. Rewinding lines them back up at the door.
  if(stride>=690 && stride<=832){
    for(let i=0;i<10;i++){
      const k=clamp((stride-690-i*5)/93),d=i%2?1:-1;
      if(k>0 && k<1){
        const xx=x+d*(p+(x-p+16)*k),yy=g+7+k*(lane-g+17)+9*sin(k*7+i);
        shadow(xx,yy,5);
        person(xx,yy,i,'',stride*1.6,d,.82,look);
      }
    }
  }
  // Walkers stick to the two pavements around the tower.
  for(let d of [-1,1]) {
    for(let i=0;i<10;i++){
      const lo=88+(i%2)*18,hi=x-18;
      if(hi-lo<12 || hi-lo<65&&i%2)continue;
      let a=stride/(18+i*2)+i*4.38+d,b=sin(a);
      let xx=x+d*(lo+(hi-lo)*(.5+b*.5));
      let yy=g+12+i*(lane-g+40)/10+sin(a*.5)*7;
      if(Math.abs(xx-x)-p<30&&Math.abs(xx-x)>p-30&&Math.abs(yy-fy)<28)continue;
      if(Math.abs(yy-lane)<14&&Math.abs(xx-x)<p+30)continue;
      shadow(xx,yy,7);
      person(xx,yy,i+(d>0?4:0),'',stride*1.17+i,Math.sign(cos(a))*d,1,look);
      if((s.rewind||s.trust<35)&&i%3===0){
        tile(xx-5,yy-32,11,12,ink);
        label('?',xx,yy-30,light,1,true);
        disc(xx+4,yy-6,3,ink);disc(xx+4,yy-6,2,white);box(xx+4,yy-8,1,3,ink);
      }
      if(s.m>=720&&s.m<780)box(xx+4,yy-9,6*(780-s.m)/60,3,gold);
    }
  }
  shadow(fx,fy,23); fountain(fx,fy,t);
  const dip=s.bathtime>0;
  let mayor=fx+25+10*sin(s.m*tau/60);
  person(dip?fx:mayor,dip?fy+2:fy+8,5,'mayor',s.m,1,1,look);
  if(dip)for(let i=0;i<9;i++)star(fx-13+i*3,fy-5-7*Math.abs(sin(i+t*6)),white,2);
  shop(s,v,t);
  // A flock takes off on the chime and settles back among the crumbs.
  for(let i=0;i<6;i++) {
    const d=i%2===0?1:-1;
    const k=sin(s.bell/75*Math.PI);
    const u=x+d*(66+13*(i%3)+sin(i*15+stride*.03)*8+k*14);
    const b=lane+14-(i%3)*6+cos(i+stride*.04)*2;
    const j=b-k*(31+i*4);
    oval(u,b,4,1,'#c1865b');
    oval(u,j-3,3,2,'#766478');oval(u-1,j-4,2,1,'#a5a1a1');
    disc(u+2*d,j-6,2,'#4e4c66');box(u+4*d,j-6,2,1,'#cc6332');
    box(u+2*d,j-7,1,1,white);
    if(k>0)line(u,j-3,u-4*d,j-4+sin(t*25)*5,'#746276',2);
  }
  // Today's baker peers through the shutters until the shop opens.
  if(s.quest!==1 && (s.m<552 || s.legacy.thief)) {
    person(x-p+25,g-6,4,'thief',0,-1);
    if(s.legacy.thief)oval(x-p+25,g-22,7,3,white);
  }
  if(s.legacy.wigs&&x<202) {
    tile(x-p-12,g-58,25,11,rim);
    label('WIGS',x-p,g-56,light,1,true);
  }
  if(s.legacy.couple){
    heart(fx,g-49);
    for(let j=0;j<3;j++)label('♪',fx+21+j*6,g-53-sin(t*3+j)*3,white);
  }
  if(s.legacy.ice){
    tile(x-p-34,g-12,14,14,rim);disc(x-p-27,g-8,4,'#ff9ea9');
  }
  leads(s,v,t,shadow);
}
