import {Voxels,stamp,cube} from './voxels.mjs';
import {Art,blend,cream,gold,ink,glint,random} from './pixels.mjs';
export {Art,color,cream,gold,ink,glint,measure,random} from './pixels.mjs';

// Hand-cut display type with stepped corners.
const logo={
 S:['01111110','11111111','11100111','11100000','01111110','00000111','11100111','11111111','01111110'],
 L:['1110000','1110000','1110000','1110000','1110000','1110000','1110000','1111111','1111111'],
 O:['01111110','11111111','11100111','11100111','11100111','11100111','11100111','11111111','01111110'],
 P:['11111110','11111111','11100111','11100111','11111111','11111110','11100000','11100000','11100000'],
 R:['11111110','11111111','11100111','11100111','11111110','11111100','11101110','11100111','11100111'],
 A:['00111100','01111110','11100111','11100111','11100111','11111111','11111111','11100111','11100111'],
 I:['11111','11111','01110','01110','01110','01110','01110','11111','11111'],
 D:['11111100','11111110','11100111','11100111','11100111','11100111','11100111','11111110','11111100'],
 E:['1111111','1111111','1110000','1110000','1111110','1110000','1110000','1111111','1111111']
};
export function makeLogo(s){
  const w=49*s+16,h=22*s+7;
  const a=new Art(w,h);
  function word(str,y,pal){
    const wide=[...str].reduce((v,l)=>v+logo[l][0].length+1,-1)*s;
    let x=Math.round((w-wide+s)/2);
    const pixels=[],letters=[];
    for(const l of str){
      const v=new Voxels();
      logo[l].forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(row[i]==='1'){
          pixels.push([x+i*s,j*s]);
          v.box(i,j,0,1,1,1,pal[j]).box(i,j,1,1,1,2,pal[9]);
        }
      });
      letters.push({x,view:v.project(s,{dy:.3,outline:2})});
      x+=(logo[l][0].length+1)*s;
    }
    for(const [d,dy,c] of [[s+1,s,'101728'],[s,0,'101728'],[s-2,s-1,'68222b']]){
      for(const [i,j] of pixels) a.box(i-d,y+j+dy-d,s+d*2,s+d*2,c,Math.min(2,d));
    }
    for(const l of letters.reverse())stamp(a,l.view,l.x,y);
    const mask=new Art(w,9*s);
    for(const [i,j] of pixels) mask.rect(i,j,s,s,1);
    for(let j=0;j<9*s;j++) for(let i=0;i<w;i++){
      const k=j*w+i;
      if(!mask.data[k])continue;
      let c=pal[Math.floor(j/s)];
      if(!mask.data[k+w]||!mask.data[k+2*w]) c=pal[9];
      else if(!mask.data[k+1])c=pal[8];
      else if(!mask.data[k-w]||!mask.data[k-2*w]||!mask.data[k-1])c=pal[10];
      a.rect(i,y+j,1,1,c);
    }
  }
  word('SLOP',s+2,['fffcec','fffcec','fffcec','fffcec','fff3cf','ffe7ad','ffe7ad','ffce79','ed9950','db7230','ffffff']);
  word('RAIDER',s*11+3,['ffe575','ffdf54','ffd337','ffcd2b','ffbd1b','ffa315','ff9812','ff8818','ee5b16','ce3b11','fff6a2']);
  return a;
}
const plants=[
 ['134445','087052','269b44','71c933','c8f343'],
 ['082435','0c4740','096446','30a842','8fdb34'],
 ['072132','062f37','084645','07614a','19934a'],
 ['102137','154153','186258','288964','42ac5b']
];
export function leaf(a,x,y,dx,dy,w,pal,lit=1){
  const n=Math.max(Math.abs(dx),Math.abs(dy),6);
  for(let i=0;i<n;i++){
    const t=i/n,b=Math.sin(t*Math.PI), r=Math.ceil(w*b*(1.4-t*.7));
    const u=x+dx*t,v=y+dy*t-b*Math.abs(dx)*.32;
    const c=t>.67?pal[lit+2]:pal[lit+1];
    if(Math.abs(dx)>Math.abs(dy)){
      a.rect(u,v-r,1,2*r,pal[0]); a.rect(u,v-r,1,r,c);
      if(i%8>1)a.rect(u,v,1,r*.7,pal[lit]);
    } else {
      a.rect(u-r,v,2*r,1,pal[0]);a.rect(u-r,v,r,1,c);
      if(i%9>1)a.rect(u,v,r*.7,1,pal[lit]);
    }
  }
}
export function tuft(a,x,y,s,p=0){
  const pal=plants[p];
  for(const [u,v,w,b] of [[-13,-15,3,1],[9,-19,3,1],[-2,-21,3,2],[16,-6,3,2],[-16,-5,3,2],[4,-9,2,1]])
    leaf(a,x,y,u*s,v*s,w*s,pal,b);
}
function shrubs(a,r,x,y,w,h,p){
  for(let i=0;i<w/3;i++){
    const u=x+r(w),v=y+r(h);
    a.oval(u,v,3+r(6),3+r(4),p[0]);
    a.rect(u-3,v-4,6,3,p[1]);
    a.rect(u+2,v-2,4,3,p[1]);
    a.rect(u-1,v-5,3,2,p[2]);
  }
}
function temple(a,r,x,y,s,p){
  function block(u,v,w,h,c){a.rect(x+u*s,y+v*s,w*s,h*s,p[c]);}
  for(let j=0;j<7;j++){
    const w=17+j*7,v=6+j*9;
    block(-w,v,w*2,10,2);
    block(-w,v,w,10,1);
    block(-w-1,v,w*2+2,2,0);
    block(-w,v+2,2*w,2,3);
    block(-w,v+4,3,5,0);
    for(let i=0;i<w/3;i++) block(r(w*2)-w,v+r(7)+2,2+r(4),2,r(3)+1);
    for(const dir of [-1,1]){
      block(dir*w-2,v,5,4,4);
      block(dir*w+1,v,2,4+r(10),4);
    }
  }
  for(let j=0;j<31;j++){
    const w=5+Math.floor(j/3);
    block(-w,6+j*2,w*2,2,3);
    block(-w,6+j*2,w*2,1,1);
    block(-w-3,6+j*2,3,2,0);
    block(w,6+j*2,3,2,2);
    block(w+3,6+j*2,2,2,3);
  }
  block(-13,-12,26,18,1); block(4,-12,9,18,2);
  block(-4,-7,8,13,3);
  block(-10,-8,3,13,0);block(7,-8,3,13,1);
  block(-15,-12,30,3,3);block(-16,-15,32,3,0);
  block(-13,-18,26,3,1);block(-9,-21,18,3,0);
  block(-6,-24,12,3,2);block(-4,-25,7,2,4);
  for(let i=0;i<8;i++) block(r(30)-15,-15,2,r(10),4);
}
export function vine(a,r,x,y,len,p=1){
  const pal=plants[p];
  for(let i=0;i<len;i++){
    const u=x+Math.round(Math.sin(i/9)*1.8);
    a.rect(u,y+i,2,1,pal[0]);a.rect(u,y+i,1,1,pal[1]);
    if(i%7===0){
      const d=r(2)?1:-1;
      a.rect(u+(d>0?1:-3),y+i,4,4,pal[2]);
      a.rect(u+d*3,y+i+2,2,4,pal[3]);
    }
  }
}
export function scenery(w,h,base,stage){
  const a=new Art(w,h),r=random(237), cy=base-50;
  a.gradient(0,h,...[
    ['198fc7','39c9e6','98f1e2','fff6bf','6de1c6'],
    ['8554b8','fc8491','ffb36b','ffe9a8','ffbd7d'],
    ['221842','493783','9172d1','ed96bf','7ee2d4']
  ][stage]);
  const clouds=[
    ['86e4e6','b8f4e4','fffee1'],
    ['ea7894','ffc084','fff4b1'],
    ['64499e','8361ba','d999ce']
  ][stage];
  if(stage===2) {
    for(let i=0;i<110;i++) a.rect(r(w),r(cy),1,1,cream);
    a.oval(w*.74,61,24,24,cream);
  }
  for(let j=0;j<16;j++){
    const x=r(w),y=cy-r(Math.max(28,cy-38));
    const blobs=[];
    for(let i=0;i<9;i++) blobs.push([x+r(84)-42,5+r(14)]);
    for(let k=0;k<3;k++){
      for(const [u,v] of blobs){
        a.oval(u,y-1+k*-3,v+4,v-1,clouds[k]);
        a.rect(u-v-8,y+3-3*k,v*2+16,4,clouds[k]);
      }
    }
    for(let i=0;i<4;i++)a.rect(x+r(140)-88,y+r(7)+8,12+r(33),1+r(2),clouds[2]);
  }
  for(let i=0;i<2;i++){
    let y=cy;
    const pal=[['73d6cf','47b9b6'],['e99788','be7886'],['7465b1','575297']][stage];
    for(let x=0;x<w;x+=2){
      y+=r(7)-3;
      y+=(cy-22+18*i+Math.sin(x*.038+i*4)*19+Math.cos(x*.089)*10-y)*.15;
      a.rect(x,y,2,h,pal[i]);
      if(!r(4)) a.rect(x,y-r(7),4,10,pal[i]);
    }
  }
  const templePal=[
    ['9fdbc0','6ec6b2','40a8a2','298992','328d7b'],
    ['ffc383','ed956e','c47573','884a6c','934b65'],
    ['be8cc6','8f78b9','5f5596','433c7a','56548f']
  ][stage];
  temple(a,r,w*.81,cy-41,.86,templePal);
  temple(a,r,w*.186,cy-52,1.12,templePal);
  const jungle=[
    ['107f81','119b82','51bc69','99db59','35b3a5'],
    ['485274','627170','9f9b58','dbbb54','a6777a'],
    ['263763','30517b','44819f','7396b7','525e94']
  ][stage];
  for(let i=0;i<w;i+=8){
    const y=cy+12+11*Math.sin(i/35)+r(10);
    a.oval(i,y,12,13,jungle[1]);a.rect(i-8,y,16,h,jungle[0]);
    shrubs(a,r,i-6,y-9,15,12,[jungle[1],jungle[2],jungle[3]]);
  }
  const falls=[];
  for(const [xx,yy,ww] of [[.5,26,.42],[.25,8,.21],[.76,-4,.24],[.06,-24,.24],[.96,-39,.21]]){
    const x=Math.floor(xx*w),y=cy+yy,width=Math.floor(w*ww);
    for(let i=x-width/2;i<x+width/2;i+=5){
      a.rect(i,y,6,h,jungle[0]);a.rect(i,y+r(24),4,68,jungle[1]);
    }
    shrubs(a,r,x-width/2,y-5,width,14,jungle);
    const fw=Math.floor(ww*w*.33);
    const left=x-Math.floor(fw/2);
    a.rect(left,y+5,fw,h,'62e2df');
    for(let i=left;i<left+fw;){
      const dx=1+r(5);
      a.rect(i,y+5,dx,h,['a9fff1','71f5ec','40cee0','28b6cf'][r(4)]);
      i+=dx;
    }
    a.rect(left-2,y+4,fw+4,3,'ccfff0');
    falls.push([left,y+5,fw]);
  }
  for(let y=cy+24;y<base+26;y++){
    for(let i=y*w;i<(y+1)*w&&i<a.data.length;i++)
      a.data[i]=blend(a.data[i],stage===2?'aa90ff':'a4ffe9',Math.min(.86,(y-cy-24)/54));
  }
  a.gradient(base+17,h-base-17,'75f8e9','09b3c9','136397','10385d');
  for(let i=0;i<w;i+=3)a.oval(i,base+18,5,2+r(7),'c1ffef');
  for(let i=0;i<w*.65;i++)a.rect(r(w),base+20+r(40),3+r(22),1+r(2),['33d5db','0799c2','8cfff3'][r(3)]);
  return {a,falls};
}
export function canopy(w,h,base){
  const a=new Art(w,h),r=random(631);
  for(const side of [-1,1]){
    const x=side===1?0:w-1;
    const u=n=>x+side*n;
    const deep='082c38';
    for(let i=0;i<7;i++){
      const n=15+r(w*.23);
      vine(a,r,u(n),0,Math.floor((1-n/(w*.31))*(90+r(82))),1);
    }
    for(let i=0;i<100;i++){
      const xx=u(i*w*.0027),yy=67-Math.sqrt(i)*7;
      a.oval(xx,yy,6,Math.floor(20-i*.16),deep);
      if(i%8===0) leaf(a,xx,yy,side*(15+r(19)),10+r(17),3,plants[2]);
    }
    for(let i=0;i<base;i++){
      const xx=14+Math.cos(i*.035)*7;
      a.rect(Math.min(x,u(xx)),i,xx,1,deep);
      a.rect(u(xx-6),i,3,1,'104646');
    }
    for(let j=0;j<3;j++){
      const pal=[['09554a','0c8251','39aa41'],['083d40','075f46','188449'],['062737','073e3b','0e6142']][j];
      for(let i=0;i<w*.34-j*w*.04;i+=5){
        const y=47-49*Math.pow(i/(w*.31),.48)-j*8;
        a.oval(u(i),y,13,8+r(10),pal[0]);
        shrubs(a,r,u(i)-5,y,11,8,pal);
      }
    }
    for(let i=0;i<w*.31;i+=3+r(4)){
      const y=48-50*Math.pow(i/(w*.31),.48);
      for(let j=0;j<3;j++){
        const yy=y-9*j;
        a.oval(u(i),yy,10,7,plants[2][2-j]);
        shrubs(a,r,u(i)-5,yy,12,8,plants[2].slice(2-j));
      }
      if(!r(4))leaf(a,u(i),y,side*(3+r(12)),13+r(9),3,plants[1],1);
    }
    for(let i=100;i<base-130;i+=45+r(50)){
      vine(a,r,u(22),i,32+r(61),2);
      for(let j=0;j<5;j++)leaf(a,u(10),i,side*(15+r(18)),r(42)-25,4,plants[2],1+r(2));
    }
    for(let i=0;i<8;i++){
      const y=base-i*14;
      tuft(a,u(r(22)),y,.9+r(13)*.1,2);
    }
    for(let j=0;j<2;j++){
      const yy=base-28-j*54;
      for(let i=0;i<6;i++)leaf(a,u(4),yy,side*(15+r(40)),10-r(54),4+r(4),plants[1],1+r(2));
    }
  }
  return a;
}
// The collision line passes through the middle of the cap. The front
// hangs four pixels below the feet and the far edge recedes behind them.
const blocks=new Map();
function block(width,height,style,variant,night){
  const key=[width,height,style,variant,night].join('/');
  if(blocks.has(key))return blocks.get(key);
  const v=new Voxels(),r=random(237+variant*541);
  const dark=night?'0c0c27':'101e32',cap=style==='cap';
  if(cap){
    const [rim,turf,moss,base]=night?['ffa4bb','a758b9','5f398e','2b1d58']:
      ['ddff66','85d727','45a326','0c5945'];
    v.box(0,0,1,width,8,19,base).box(0,0,1,width,4,19,turf)
      .box(0,0,1,width,1,1,rim).box(0,0,18,width,1,2,moss);
    for(let i=0;i<width;i+=4){
      const size=Math.min(4,width-i);
      v.box(i,2,1,size,2+r(4),1,moss).box(i,1,0,size,1+r(3),1,turf);
      if(!r(3))v.box(i,0,0,size,1,1,rim);
      v.box(i,0,3+r(10),size,1,4,r(2)?moss:rim);
      if(!r(3))v.box(i,6,0,size,2+r(3),2,base);
    }
    v.box(0,0,0,1,6,19,moss);
  }else{
    const stone=(night?['302554','28224a','252248','3d2c5e']:
      ['344354','41525a','344553','3e5052'])[variant];
    const trim=night?'56417b':'6d8070',deep=night?'1a173b':'203244';
    v.box(0,0,2,width,height,17,dark);
    if(width>5&&height>4){
      v.box(1,1,1,width-2,height-2,2,stone)
        .box(1,height-3,1,width-2,2,1,deep)
        .box(1,1,1,width-2,1,1,trim)
        .box(1,2,1,1,height-4,1,trim);
      for(let j=0;j<4;j++)v.box(2+r(width-5),2+r(height-4),1,3,2,1,r(2)?deep:stone);
      if(variant===3&&width>=18&&height>=16){
        const x=Math.floor(width/2),y=Math.floor(height/2);
        for(let i=-5;i<=5;i++){
          const n=5-Math.abs(i);
          v.box(x-n,y+i,0,2*n+1,1,2,n===0?cream:trim);
          if(n>1)v.box(x-n+2,y+i,0,2*n-3,1,1,deep);
        }
        v.box(x-1,y-1,0,3,3,1,night?'ed85ca':'9cf397');
      }
    }
  }
  const view=v.project(1,{dx:.4,dy:.5});
  blocks.set(key,view);
  return view;
}
export function ground(w,h,seed,float=false,night=false){
  const a=new Art(w+16,h+65),r=random(seed*24+735);
  const x=8,y=48;
  for(let i=14;i<w-10;i+=8){
    if(!r(5))tuft(a,x+i,y-4,.4+r(10)*.06,1);
  }
  for(const z of [x+12,x+w-12]){
    tuft(a,z,y-3,.9+r(4)*.1,1);
    tuft(a,z-4,y-3,.55);
  }
  // Draw the masonry from the bottom right so each upper lip occludes the row below.
  for(let j=Math.floor((h-13)/20);j>=0;j--){
    const height=Math.min(20,h-12-j*20);
    for(let end=w;end>0;){
      const width=Math.min(end,end===w&&j%2?16:32);
      end-=width;
      stamp(a,block(width,height,'stone',r(4),night),x+end,y+12+j*20);
    }
  }
  for(let i=8;i<w-5;i+=9+r(10)){
    if(!r(4))vine(a,r,x+i,y+9,Math.min(h-10,14+r(36)),1);
  }
  for(let end=w;end>0;){
    const width=Math.min(end,32);
    end-=width;
    stamp(a,block(width,10,'cap',r(4),night),x+end,y+4);
  }
  for(let i=6;i<w-4;i+=5+r(8)){
    if(!r(3))cube(a,x+i,y-2,2,night?'ff9acd':'c6fe35');
  }
  return a;
}
const ep={'#':'0a0c20',' ':'',W:'f6fff9',L:'b5d7ef',M:'627ca6',D:'34395f',Y:'ffdc60',O:'cd7726',C:'3afaff',H:'ff8150',R:'f62f35',B:'991836'};
const hurtPalette={...ep,D:'a34162',M:'ff9290',L:'fff4d8',R:'fff582'};
// Only discrete poses and sizes are cached. Motion and effects are composited
// separately, so a moving character doesn't need to be remeshed every frame.
const poses=new Map();
function pose(key,s,make){
  const id=key+'/'+s;
  if(!poses.has(id))poses.set(id,make().project(s,{outline:Math.max(1,Math.floor(s*.63))}));
  return poses.get(id);
}

function knight(p){
  const v=new Voxels();
  // Cuirass, belt, scarf and the near pauldron.
  v.box(13,20,3,10,8,7,p.D).box(14,22,2,8,4,1,p.M)
    .box(15,23,1,6,2,1,p.L).box(13,26,2,10,2,1,ink)
    .box(17,26,1,3,2,1,p.Y).box(12,20,2,12,3,9,p.B)
    .box(12,20,1,10,2,1,p.R).box(14,21,0,4,1,1,p.H)
    .box(10,23,1,4,5,5,p.D).box(9,22,0,6,3,5,p.M)
    .box(10,22,0,4,2,1,p.L).box(9,24,0,6,1,1,p.Y);
  // A hollow visor set into a stepped steel helm.
  v.box(12,9,2,13,11,10,p.M).box(13,7,3,11,3,8,p.L)
    .box(12,9,1,13,4,1,p.L).box(14,8,2,4,2,1,p.W)
    .box(15,10,1,2,1,1,p.W).box(12,12,1,14,1,11,p.O)
    .box(13,12,0,13,1,1,p.Y).box(19,8,1,2,5,9,p.O)
    .box(19,8,0,1,5,1,p.Y).box(13,13,1,13,4,2,p['#']);
  for(const x of [16,22]){
    v.box(x,14,0,2,2,1,p.C).box(x+1,14,0,1,1,1,p.W);
  }
  v.box(12,17,1,13,3,10,p.D).box(14,17,0,12,3,2,p.M)
    .box(14,17,0,12,1,1,p.L);
  for(let x=16;x<26;x+=3)v.box(x,18,0,1,2,1,p.D);
  // Raised hinge and swept red crest.
  v.box(10,13,5,3,4,4,p.D).box(10,14,5,2,2,2,p.Y)
    .box(17,5,6,4,3,4,p.O).box(13,3,6,7,3,4,p.R)
    .box(10,4,6,4,3,4,p.R).box(8,6,7,4,4,3,p.B)
    .box(12,4,6,4,1,1,p.H);
  return v;
}

// Distances in knight sprite pixels, measured from the hand.
export const swordLength=power=>36+2*power;
export function greatsword(a,x,y,t,f,scale,power,angle=0){
  const len=swordLength(power),cos=Math.cos(angle),sin=Math.sin(angle);
  const shine=(t%144)*.85;
  const dark=ep['#'];
  // Sample the blade in its own coordinates so edges stay solid through the swing.
  function metal(d,v){
    const side=Math.abs(v);
    if(d<5){
      if(d< -5||side>2)return;
      if(d< -4||side>1)return dark;
      return d< -2?gold:ep.B;
    }
    const edge=Math.min(5,(len-d)*.56);
    if(side>edge)return;
    if(side>edge-1.2)return dark;
    if(v<1.95-edge)return 'ffffff';
    if(v>edge-2.2)return '2164c9';
    if(d>=11&&d<11+power*4&&side<1.6){
      const rune=Math.abs((d-11)%4-2)+side;
      return rune<1.3?'fffa90':'1945a6';
    }
    const band=d+v*.65-shine;
    if(band>0&&band<3)return v<0?'ffffff':'acffff';
    return v<0?'8effff':v<1?'38eeff':'309af2';
  }
  // Gold quillons, a ruby setting and a wrapped grip.
  function guard(d,v){
    const side=Math.abs(v),gem=Math.abs(d-5)+side;
    if(gem<4.6){
      if(gem>3.1)return dark;
      if(gem>1.8)return gold;
      return v<0?'ffded6':ep.R;
    }
    const wing=d-5-Math.max(0,side-5)*.8;
    if(side>9||Math.abs(wing)>2.35)return;
    if(side>7.8||Math.abs(wing)>1.2)return dark;
    return wing<-.35?'d46a22':wing>.6?cream:gold;
  }
  const dx=len*cos,dy=len*sin;
  for(let j=Math.floor(Math.min(0,dy))-12;j<=Math.max(0,dy)+12;j++){
    for(let i=-12;i<=dx+12;i++){
      const d=i*cos+j*sin,v=j*cos-i*sin;
      const c=(d<12&&guard(d,v))||metal(d,v);
      if(c)a.rect(x+(f*i-.5)*scale,y+(j-.5)*scale,scale,scale,c);
    }
  }
  const sparkle=1-Math.abs(shine-len+5)/6;
  if(sparkle>0)glint(a,x+f*(dx-5*cos+2*sin)*scale,y+(dy-5*sin-2*cos)*scale,Math.round(3*scale*sparkle));
}
export function hero(a,x,y,t,f,scale=1,{
  moving=false,air=false,flash=false,power=0,angle=-Math.PI/4,swing=0
}={}){
  const foot=(u,v,w,h,c)=>{
    a.rect(x+(f===1?u:-u-w)*scale,y+v*scale,w*scale,h*scale,c);
  };
  const walk=moving?Math.round(Math.sin(t*.25)*3):0;
  for(let i=-1;i<2;i+=2){
    const xx=i*3+(air?i*2:i*walk), yy=(air&&i<0)||walk*i<0?-2:0;
    foot(xx-3,-5+yy,6,5,ep['#']);foot(xx-2,-4+yy,3,3,ep.D);
    foot(xx-2,-2+yy,5,2,ep['#']);foot(xx-2,-2+yy,4,1,ep.M);
  }
  const bob=air?0:moving?Math.abs(walk)>1?1:0:Math.sin(t*.06)>0?1:0;
  for(let i=0;i<16;i++){
    const u=-5-i,v=-9+bob+Math.round(1.7*Math.sin(i*.48+t*.12));
    foot(u,v-1,2,6,ep['#']);foot(u,v,2,4,ep.B);foot(u,v,2,2,ep.R);
    if(i>10)foot(u,v-1,2,1,ep.H);
  }
  const body=pose('knight'+flash,scale,()=>knight(flash?hurtPalette:ep));
  stamp(a,body,x-f*16*scale,y+(-32+bob)*scale,f);
  const u=angle<-.9?13:10+Math.round(swing),v=-8+bob-Math.round(2*swing);
  foot(4,v-1,u-3,4,ep['#']);foot(5,v,u-4,2,ep.D);
  greatsword(a,x+f*u*scale,y+v*scale,t,f,scale,power,angle);
  foot(u-2,v-2,4,4,ep['#']);foot(u-1,v-1,2,2,ep.M);foot(u-1,v-1,2,1,ep.L);
}
const wing=['       ###','     ##ww#','   ##wwwb#',' ##wwwbb# ','#wwwwww## ','#bbbwwwb# ',' #bwwbb#  ',' #wwwb#   ','  #bb#    ','   ##     '];
const horn=['       ##','      #w#','     #ww#','    #wwy#','   #wwyy#','  #wyyy# ',' #yyyyo# ','#yyyoo#  ','#oooo#   ',' ####    '];
function jelly(type,b,flash){
  const [dark,mid,lit,shine]=flash?['ff8092','ffb4bc','ffddbb','ffffff']:[
    ['077550','25bf41','89ed24','d6ff4b'],
    ['74369c','b448d8','ed72f3','ffaaf5'],
    ['830d44','cd1244','ff3344','ff774a'],
    ['264aa5','2360dc','22ccff','80fff9'],
    ['9d1639','d73c30','ff6d28','ffc545']
  ][type];
  const v=new Voxels();
  const y=18+b;
  // Broad base, a domed upper layer, and two soft lobes at the feet.
  v.box(10,27,2,18,5,11,dark).box(10,y+3,2,18,8-b,11,mid)
    .box(11,y,3,16,5,9,lit).box(13,y-1,4,12,3,7,shine)
    .box(11,y+2,1,16,7,2,lit).box(13,y+1,2,12,3,2,shine)
    .box(12,y+6,1,14,5-b,1,mid).box(14,29,1,10,2,1,dark)
    .box(9,28,0,5,3,6,mid).box(25,28,0,4,3,5,mid)
    .box(10,28,0,3,1,1,shine).box(14,y+1,1,4,1,1,'ffffff')
    .box(13,y+2,1,2,1,1,'ffffff').box(24,y+3,1,2,1,1,cream);
  if(type===2){
    v.box(14,y+4,0,13,6,2,ink).box(17,y+9,0,7,3,2,ink)
      .box(17,y+10,0,1,2,1,cream).box(23,y+10,0,1,2,1,cream);
    for(const x of [16,22]){
      v.box(x,y+6,0,3,2,1,gold).box(x,y+6,0,2,1,1,'ffffff')
        .box(x===16?15:24,y+5,0,2,1,1,'ffa42b');
    }
    v.box(14,y-4,3,12,4,8,'d9701b').box(14,y-4,2,12,3,1,gold)
      .box(15,y-2,2,10,1,1,'ffe86b');
    for(const x of [14,19,24]){
      v.box(x,y-7,2,2,4,3,gold).box(x,y-7,2,1,2,1,cream);
    }
    v.box(18,y-5,1,4,4,2,'ef8129').box(19,y-4,0,2,2,1,'ff174d')
      .box(19,y-4,0,1,1,1,'fff8df');
  }else{
    for(const x of [16,23]){
      v.box(x,y+5,0,2,4,1,ink).box(x,y+5,0,1,1,1,cream)
        .box(x===16?14:25,y+9,0,2,1,1,'ff9c52');
      if(type)v.box(x===16?15:24,y+4,0,2,1,1,ink);
    }
    v.box(19,y+9,0,3,1,1,ink);
  }
  if(type===0){
    v.box(18,y-5,6,2,5,2,'157439').box(13,y-6,5,5,3,3,'249639')
      .box(14,y-6,5,3,1,1,'dcff52').box(20,y-7,5,5,3,3,'47c927')
      .box(23,y-8,5,3,3,3,'94ed23').box(21,y-6,5,2,1,1,'dcff52');
  }
  if(type===1){
    v.box(10,y-2,2,18,2,11,'432778').box(14,y-6,4,10,4,8,'6941b7')
      .box(16,y-9,5,7,4,6,'7452ce').box(20,y-10,6,6,2,4,'a16bf2')
      .box(14,y-4,3,10,2,1,gold).box(18,y-5,2,2,3,1,'ff3456');
  }
  return v;
}
export function slime(a,x,y,t,f=-1,s=1,type=0,flash=false){
  const b=Math.round(Math.sin(t*.09));
  if(type===3||type===4){
    const flap=type===3?Math.round(2*Math.sin(t*.18)):0;
    for(const d of [-1,1]){
      a.sprite(x+(d<0?-16:6)*s,y+(-20+flap)*s,type===3?wing:horn,
        {'#':ink,w:cream,b:'84b2ff',y:gold,o:'eb8832'},s,d);
    }
  }
  const body=pose('jelly'+type+'/'+b+'/'+flash,s,()=>jelly(type,b,flash));
  stamp(a,body,x-f*16*s,y-32*s,f);
}
// Shut, peeking, open (looted), awake and running share one model. The mouth
// is the gap between the lid and the box, so eyes and teeth sit inside it.
function chestModel(mood,step,chomp,flash){
  const [dark,wood,lit,trim]=flash?['a34162','ff9290','ffddbb','fff582']:['4a2118','8c4524','bd6a32',gold];
  const awake=mood==='awake'||mood==='run',lift=mood==='run'?4:awake?2:0;
  const gape=awake?4+chomp:mood==='open'?4:mood==='peek'?3:0;
  const v=new Voxels(),top=21-lift,lid=top-gape;
  v.box(6,top,3,20,11,12,dark).box(7,top+1,2,18,9,1,wood)
    .box(7,top+5,2,18,1,1,dark).box(7,top+1,2,18,1,1,lit);
  for(const x of [8,21])v.box(x,top,1,3,11,2,'d9701b').box(x,top,1,1,11,1,trim);
  if(gape)v.box(7,lid,5,18,gape,9,'2a0b26');
  v.box(6,lid-5,3,20,5,12,dark).box(7,lid-7,4,18,2,10,wood)
    .box(7,lid-4,2,18,3,1,wood).box(7,lid-4,2,18,1,1,lit).box(6,lid-1,2,20,1,1,trim);
  for(const x of [8,21])v.box(x,lid-7,1,3,7,3,'d9701b').box(x,lid-7,1,1,7,1,trim);
  if(mood==='peek'||awake){
    const y=lid+(awake?1:0);
    for(const x of [11,18])v.box(x,y,awake?4:2,3,awake?3:2,1,cream).box(x+1,y,awake?3:1,1,2,1,'f62f35');
  }
  if(awake){
    for(let x=7;x<24;x+=3)v.box(x,lid,1,2,1,2,'ffffff').box(x+1,top-1,1,1,1,2,cream);
    v.box(13,top-1,0,6,5,2,'f0355b').box(14,top-1,0,1,4,1,'ff8aa0');
    for(const [x,d] of [[9,step],[20,-step]]){
      v.box(x+1,top+11,5,2,lift-1,2,'ffb08a').box(x+d,31,3,4,1,5,ink);
      if(lift>2)v.box(x+d,30,3,3,1,4,'d23b2a');
    }
  }else if(mood!=='open')v.box(14,top-1,0,4,5,2,trim).box(15,top+1,0,2,2,1,ink);
  return v;
}
export function chest(a,x,y,t,f=-1,s=1,mood='shut',flash=false){
  const step=mood==='run'?Math.round(2*Math.sin(t*.7)):0;
  const chomp=mood==='awake'&&Math.sin(t*.13)>0?1:0;
  const body=pose(['chest',mood,step,chomp,flash].join('/'),s,()=>chestModel(mood,step,chomp,flash));
  stamp(a,body,x-f*16*s,y-32*s,f);
}
export function coin(a,x,y,t,s=1){
  const turn=Math.sin(t*.07);
  const w=Math.round(1+3*Math.abs(turn));
  const view=pose('coin'+w,s,()=>{
    const v=new Voxels();
    v.box(16-w,11,1,w*2,10,3,'ff9c12')
      .box(17-w,10,1,2*w-2,12,3,gold)
      .box(16-w,12,0,w*2,8,1,gold)
      .box(16-w,12,0,1,6,1,cream)
      .box(15,13,0,1,6,1,'eb7717')
      .box(16,13,0,1,6,1,cream);
    return v;
  });
  const f=turn<0?-1:1;
  stamp(a,view,x-15*s*f,y-16*s,f);
}
export function heart(a,x,y,s=1,full=true){
  const view=pose('heart'+full,s,()=>{
    const v=new Voxels(),red=full?'ff3945':'445566',dark=full?'b21736':'29333d';
    v.box(11,13,1,4,3,3,red).box(17,13,1,4,3,3,red)
      .box(11,15,1,10,3,3,red).box(12,18,1,8,1,3,dark)
      .box(13,19,1,6,1,3,dark).box(14,20,1,4,1,3,dark)
      .box(15,21,1,2,1,3,dark).box(12,14,0,2,1,1,full?cream:'546574');
    return v;
  });
  stamp(a,view,x-15*s,y-17*s);
}
