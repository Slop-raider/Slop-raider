// The artwork uses integer pixels, including the lettering and scenery.
const cache=new Map();
export function color(c){
  if(typeof c==='number') return c;
  if(!cache.has(c)) cache.set(c, (0xff000000|parseInt(c.slice(4),16)<<16|parseInt(c.slice(2,4),16)<<8|parseInt(c.slice(0,2),16))>>>0);
  return cache.get(c);
}
function blend(a,b,t){
  a=color(a); b=color(b);
  const channel=shift=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);
  return (0xff000000|channel(16)<<16|channel(8)<<8|channel(0))>>>0;
}
export function random(seed){
  return n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
}
export class Art{
  constructor(w,h){
    this.w=w; this.h=h; this.data=new Uint32Array(w*h);
  }
  rect(x,y,w,h,c){
    x=Math.round(x); y=Math.round(y);
    let r=Math.min(this.w,x+Math.round(w)), b=Math.min(this.h,y+Math.round(h));
    x=Math.max(x,0); y=Math.max(y,0);
    if(x>=r||y>=b) return;
    c=color(c);
    for(let i=y*this.w;i<b*this.w;i+=this.w) this.data.fill(c,i+x,i+r);
  }
  box(x,y,w,h,c,d=2){
    this.rect(x+d,y,w-d*2,h,c);
    this.rect(x,y+d,w,h-d*2,c);
  }
  line(x,y,x2,y2,c,t=1){
    const n=Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
    for(let i=0;i<=n;i++) this.rect(x+(x2-x)*i/n,y+(y2-y)*i/n,t,t,c);
  }
  oval(x,y,w,h,c){
    for(let i=-h;i<=h;i++){
      const dx=Math.round(w*Math.sqrt(1-i*i/(h+.15)**2));
      this.rect(x-dx,y+i,dx*2+1,1,c);
    }
  }
  gradient(y,h,...colors){
    for(let i=0;i<h;i++){
      const t=i/h*(colors.length-1), n=Math.floor(t);
      this.rect(0,y+i,this.w,1,blend(colors[n],colors[n+1],t-n));
    }
  }
  blit(src,x=0,y=0,solid=false){
    x=Math.round(x); y=Math.round(y);
    const l=Math.max(-x,0),r=Math.min(src.w,this.w-x);
    if(l>=r)return;
    for(let j=Math.max(-y,0);j<Math.min(this.h-y,src.h);j++){
      const a=j*src.w,b=(j+y)*this.w+x;
      if(solid) this.data.set(src.data.subarray(a+l,a+r),b+l);
      else for(let i=l;i<r;i++){const c=src.data[a+i]; if(c) this.data[b+i]=c;}
    }
  }
  shade(x,y,w,h,t){
    const c=new Map();
    for(let j=Math.max(0,y);j<Math.min(this.h,y+h);j++){
      for(let i=Math.max(0,x);i<Math.min(this.w,x+w);i++){
        const a=j*this.w+i,old=this.data[a];
        if(!c.has(old)) c.set(old,blend(old,'06132a',t));
        this.data[a]=c.get(old);
      }
    }
  }
  sprite(x,y,sprite,pal,scale=1,face=1){
    sprite.forEach((s,j)=>{
      for(let i=0;i<s.length;i++){
        if(pal[s[i]]) this.rect(x+(face===1?i:s.length-1-i)*scale,y+j*scale,scale,scale,pal[s[i]]);
      }
    });
  }
  text(str,x,y,c='fff7dc',s=1,align='center',space=1){
    const w=measure(str,s,space);
    x=Math.round(x-(align==='center'?w/2:align==='right'?w:0));
    for(const l of str.toUpperCase()){
      const glyph=font[l]||font[' '];
      for(let i=0;i<glyph.length;i++){
        const column=glyph[i];
        for(let j=0;j<7;j++) if(column&(1<<j)) this.rect(x+i*s,y+j*s,s,s,c);
      }
      x+=(glyph.length+space)*s;
    }
  }
}
const font={
  A:[126,9,9,9,126],B:[127,73,73,73,54],C:[62,65,65,65,34],D:[127,65,65,65,62],
  E:[127,73,73,73,65],F:[127,9,9,9,1],G:[62,65,73,73,122],H:[127,8,8,8,127],
  I:[65,127,65],J:[32,64,65,63,1],K:[127,8,20,34,65],L:[127,64,64,64,64],
  M:[127,2,12,2,127],N:[127,4,8,16,127],O:[62,65,65,65,62],P:[127,9,9,9,6],
  Q:[62,65,81,33,94],R:[127,9,25,41,70],S:[38,73,73,73,50],T:[1,1,127,1,1],
  U:[63,64,64,64,63],V:[31,32,64,32,31],W:[63,64,48,64,63],X:[99,20,8,20,99],
  Y:[7,8,112,8,7],Z:[97,81,73,69,67],
  0:[62,65,73,65,62],1:[66,127,64],2:[98,81,73,73,70],3:[34,65,73,73,54],
  4:[24,20,18,127,16],5:[47,73,73,73,49],6:[62,73,73,73,50],7:[1,113,9,5,3],
  8:[54,73,73,73,54],9:[38,73,73,73,62],
  '%':[67,35,16,8,4,98,97], ' ':[0,0,0],'.':[96,96],':':[54],'/':[96,24,6,1],'-':[8,8,8,8],'+':[8,8,62,8,8],'!':[95],"'":[3],
  '(':[28,34,65],')':[65,34,28],'*':[42,28,62,28,42],'&':[54,73,85,34,80],',':[64,96]
};
export const measure=(s,size=1,space=1)=>[...s.toUpperCase()].reduce((a,c)=>a+((font[c]||font[' ']).length+space)*size,-space*size);
export const ink='13182a', cream='fff6cf',gold='ffcd39';
export function glint(a,x,y,r=3,c='fffcc4'){
  a.rect(x,y-r,1,2*r+1,c); a.rect(x-r,y,2*r+1,1,c);
  if(r>2) a.rect(x-1,y-1,3,3,c);
  a.rect(x,y,1,1,'ffffff');
}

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
    let x=Math.round((w-wide)/2);
    const pixels=[];
    for(const l of str){
      logo[l].forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(row[i]==='1') pixels.push([x+i*s,j*s]);
      });
      x+=(logo[l][0].length+1)*s;
    }
    for(const [d,dy,c] of [[s+1,s+2,'101728'],[s,0,'101728'],[s-2,s+1,'6f3022'],[s-2,0,'43212a'],[2,0,'301829']]){
      for(const [i,j] of pixels) a.box(i-d,y+j+dy-d,s+d*2,s+d*2,c,Math.min(2,d));
    }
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
  word('SLOP',s,['fffcec','fffcec','fffcec','fffcec','fff3cf','ffe7ad','ffe7ad','ffce79','ed9950','db7230','ffffff']);
  word('RAIDER',s*11,['ffe575','ffdf54','ffd337','ffcd2b','ffbd1b','ffa315','ff9812','ff8818','ee5b16','ce3b11','fff6a2']);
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
export function ground(w,h,seed,float=false){
  const a=new Art(w+16,h+65),r=random(seed*24+735);
  const x=8,y=48;
  const dark='11202e',p=['354048','3b4146','293748','2c3540','49514e'];
  for(let i=12;i<w-10;i+=9){
    if(!r(4)) tuft(a,i+x,y,.4+r(10)*.06,1);
  }
  for(const z of [x+12,x+w-12]){
    tuft(a,z,y,.9+r(4)*.1,1);
    tuft(a,z-4,y,.55);
  }
  a.box(x,y+3,w,h-3,dark,5);
  for(let j=0;j<h-10;j+=17){
    for(let i=0;i<w;){
      const size=Math.min(w-i,17+r(18));
      const u=x+i,v=y+6+j,hh=Math.min(16,h-j-8);
      a.box(u+1,v,size-2,hh,p[r(5)],2);
      a.rect(u+3,v,size-6,2,'586058');
      a.rect(u+2,v+2,2,hh-5,'464f4c');
      a.rect(u+3,v+hh-3,size-7,3,'212e3a');
      if(size>17 && hh===16 && r(3)===0){
        const m=u+Math.floor(size/2);
        for(let l=-6;l<=6;l++){
          a.rect(m-6+Math.abs(l),v+7+l,13-Math.abs(l)*2,1,'1c2936');
          a.rect(m-4+Math.abs(l),v+7+l,9-Math.abs(l)*2,1,'68705c');
          a.rect(m-2+Math.abs(l),v+7+l,5-Math.abs(l)*2,1,'283643');
        }
      } else for(let l=0;l<4;l++) a.rect(u+3+r(size-7),v+2+r(hh-5),2+r(3),2,p[r(5)]);
      i+=size;
    }
  }
  for(let i=3;i<w-2;i+=5+r(7)){
    if(r(4)===0)vine(a,r,x+i,y+5,Math.min(h,14+r(36)),1);
  }
  a.box(x-2,y,w+4,12,'16242b',2);
  for(let i=0;i<w;i+=3){
    const len=6+r(5)+Math.round(2*Math.cos(i/6));
    a.rect(x+i,y+5,4,len+1,'093c37'); a.rect(x+i,y+3,4,len,'0c6837');
    a.rect(x+i,y+2,4,len-2,'45ab27'); a.rect(x+i,y+1,4,3+r(3),'8add24');
    a.rect(x+i,y,4,2,'cefa3d');
    if(!r(3))a.line(x+i,y+1,x+i+r(6)-3,y-r(5),'bbef2d',2);
    if(!r(4))a.rect(x+i,y+2,2,2,'fff56b');
    if(!r(16)){
      const v=y-4-r(5);
      a.rect(x+i,v,1,y-v,'719720');
      glint(a,x+i,v,2,r(2)?'ff7341':'ffea56');
    }
  }
  return a;
}
const knight=[
 '     #########     ',
 '    #DLLWWWWLL#    ',
 '   #DMLLWLMLLLL#   ',
 '   #DMMLLYYYLLL#   ',
 '  #DDMMLLYOYLLLM#  ',
 '  #DDMMLLYOYLLLM#  ',
 '  #MMMLLLYOYLLLL#  ',
 '  #YYOOOYYOYYYYY## ',
 '  #DD###########M# ',
 '  #MD#   CC# CC#D# ',
 '  #DD#  CWW#CWW#M# ',
 '  #DD###########M# ',
 '   #DMMMDMLMLMLM#  ',
 '   #DDMMDMDMDMDM#  ',
 '    #DDDDDDDDDD#   ',
 '   #RRHHHRRRRRR#   ',
 '  #LL#RRRRBBBR#    ',
 ' #WLLL#BBBRRML#    ',
 ' #YOOY#MMLLMLM#    ',
 ' #MMMD#DDMMMD#     ',
 '  #DD#OOOYYOO#     ',
 '   ##DMMDDDMMD#    '
];
const ep={'#':'0a0c20',' ':'',W:'f6fff9',L:'b5d7ef',M:'627ca6',D:'34395f',Y:'ffdc60',O:'cd7726',C:'3afaff',H:'ff8150',R:'f62f35',B:'991836'};
const hurtPalette={...ep,D:'a34162',M:'ff9290',L:'fff4d8',R:'fff582'};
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
  // Crimson plume and riveted visor.
  for(let i=0;i<12;i++){
    const h=-27+bob+Math.round((i-4)**2*.09+Math.sin(i*.35+t*.08));
    foot(-i,h-1,2,5,ep['#']);foot(-i,h,2,3,ep.R);foot(-i,h,2,1,ep.H);
  }
  foot(-4,-17+bob,10,5,ep['#']);
  a.sprite(x-9*scale-(f<0?scale:0),y+(-25+bob)*scale,knight,flash?hurtPalette:ep,scale,f);
  const u=angle<-.9?10:8+Math.round(3*swing),v=-8+bob-Math.round(2*swing);
  foot(4,v-1,u-3,4,ep['#']);foot(5,v,u-4,2,ep.D);
  greatsword(a,x+f*u*scale,y+v*scale,t,f,scale,power,angle);
  foot(u-2,v-2,4,4,ep['#']);foot(u-1,v-1,2,2,ep.M);foot(u-1,v-1,2,1,ep.L);
}
const wing=['       ###','     ##ww#','   ##wwwb#',' ##wwwbb# ','#wwwwww## ','#bbbwwwb# ',' #bwwbb#  ',' #wwwb#   ','  #bb#    ','   ##     '];
const horn=['       ##','      #w#','     #ww#','    #wwy#','   #wwyy#','  #wyyy# ',' #yyyyo# ','#yyyoo#  ','#oooo#   ',' ####    '];
export function slime(a,x,y,t,f=-1,s=1,type=0,flash=false){
  const colors=flash?['ffb4bc','ffddbb','ffffff','ffffff']:type===2?
    ['650d3b','ad1243','ee2341','ff654a']:type===1?
    ['74369c','b448d8','ed72f3','ffaaf5']:type===3?
    ['264aa5','2360dc','22ccff','80fff9']:type===4?
    ['9d1639','d73c30','ff6d28','ffc545']:
    ['067342','30bf29','85ed17','c5ff39'];
  const b=Math.round(Math.sin(t*.09));
  function box(u,v,w,h,c,d=0){
    a.box(x+(f<0?u:-u-w)*s,y+v*s,w*s,h*s,c,d*s);
  }
  if(type===3||type===4){
    const flap=type===3?Math.round(2*Math.sin(t*.18)):0;
    for(const d of [-1,1]){
      a.sprite(x+(d<0?-16:6)*s,y+(-17+flap)*s,type===3?wing:horn,
        {'#':ink,w:cream,b:'84b2ff',y:gold,o:'eb8832'},s,d);
    }
  }
  for(let i=0;i<=2;i++){
    const c=i?colors[i-1]:ink;
    box(-11+i,-11+b+i,22-2*i,11-b-i*2,c,2);
    box(-9+i,-15+b+i,18-i*2,12-i,c,2);
    box(-6+i,-17+b+i,12-i*2,5,c,1);
  }
  box(-8,-14+b,16,10-b,colors[2],3);
  box(-6,-15+b,12,5,colors[3],2);
  box(-4,-14+b,3,2,'ffffff');box(-6,-13+b,2,2,'ffffff');
  box(4,-12+b,2,1,'ecffb2');
  box(6,-6,2,2,colors[3]);box(-8,-4,4,1,colors[2]);
  for(const i of [-6,1]){
    box(i,-9+b,2,4,ink);box(i,-9+b,1,1,'fffacb');
    box(i+(i<0?-2:2),-5+b,2,1,'f69e42');
    if(type)box(i+(i<0?-1:1),-10+b,2,1,ink);
  }
  box(-3,-5+b,3,1,ink);
  if(type===0){
    a.sprite(x-6*s,y+(-23+b)*s,[
      '        ####',' ####  #wwg#','#wwgg##gggd#','#ggdd#ggdd# ',
      ' ####dg###  ','     #d#    ','     #d#    '
    ],{'#':ink,w:'ddff53',g:'6ad829',d:'1f9325'},s);
  }
  if(type===1){
    a.sprite(x-10*s,y+(-25+b)*s,[
      '           ######   ','         ##vvvvv#   ','        #lvvv###    ',
      '       #lvvvd#      ','      #lvvvvvd#     ','     #lvvvvvvdd#    ',
      '    #vvvvvvvvvdd#   ','   #yyyyywryyyyyy#  ','  #oooooyrroooooo#  ',
      '##lllllvvvvvvvvvvv##','#vvvvvvvvvvvvdddddd#',' ################## '
    ],{'#':ink,l:'a16bf2',v:'6045b5',d:'412467',y:gold,o:'ec8621',w:cream,r:'ff3456'},s);
  }
  if(type===2){
    box(-8,-10+b,12,6,ink,2);
    for(const i of [-6,0]){
      box(i,-8+b,3,2,'fff481');box(i,-8+b,2,1,'ffffff');
      box(i+(i<0?-1:2),-9+b,2,2,'ffae38');
    }
    box(-5,-4+b,6,2,ink);
    box(-5,-4+b,1,2,cream);box(0,-4+b,1,2,cream);
    box(-6,-21+b,12,6,ink,1);box(-5,-20+b,10,4,gold);
    for(const i of [-5,0,5]){
      box(i-1,-23+b,3,5,ink);box(i,-22+b,1,4,gold);
    }
    box(-1,-19+b,2,2,'ff3841');
  }
}
export function coin(a,x,y,t,s=1){
  const n=Math.floor(Math.sin(t*.07)*1.12);
  const w=n===-2?2:n===-1?4:5;
  for(let i=0;i<3;i++){
    const u=Math.max(1,w-i),v=6-i;
    a.box(x-u*s,y-v*s,2*u*s,2*v*s,['813319','ff9b0b','ffdc23'][i],Math.min(u-1,2)*s);
  }
  a.rect(x-(w-2)*s,y-5*s,(w-2)*2*s,s,'fff690');
  a.rect(x-s,y-3*s,s,6*s,'fffbb1');a.rect(x,y-3*s,s,6*s,'e77a14');
}
export function heart(a,x,y,s=1,full=true){
  a.sprite(x-6*s,y-5*s,[' ##    ##  ','#hh#  #hh# ','#hrr##rrr# ','#rrrrrrrr# ','#rrrrrrrd# ',' #rrrrrd#  ','  #rrrd#   ','   #rd#    ','    ##     '],
    {'#':ink,h:full?'fff8b9':'546574',r:full?'ff3945':'445566',d:full?'b21736':'29333d'},s);
}
