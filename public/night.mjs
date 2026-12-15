// The moonlit approach to the Slop King's citadel.
import {Art,random,glint,cream,color,ground} from './art.mjs';

function tower(a,r,x,y,b,w,dark){
  const [stone,lit,roof,edge,light]=dark?
    ['211e49','382c62','151839','55427e','ffac50']:
    ['4a3374','633e84','33285b','795392','ff9b67'];
  const l=x-w,h=w*3;
  a.rect(l,y,w*2,b-y,stone);
  a.rect(l,y,Math.ceil(w*.72),b-y,lit);
  a.rect(l,y,2,b-y,edge);
  for(let i=0;i<h;i++){
    const dx=Math.round(w*(i/h)**1.55);
    a.rect(x-dx,y-h+i,dx*2+1,1,roof);
    if(dx)a.rect(x-dx,y-h+i,1,1,edge);
  }
  a.rect(x,y-h-8,1,11,roof);
  a.rect(x-1,y-h-2,3,2,roof);
  if(w>6) {
    for(let i=0;i<15;i++)a.rect(x+1+i,y-h-8+Math.round(Math.sin(i*.4)*1.3),1,6-Math.floor(i/3),'ac3059');
  }
  for(const yy of [y,y+w*2+3]){
    a.rect(l-2,yy,w*2+4,3,roof);
    a.rect(l-2,yy,w+2,1,edge);
    for(let i=l-1;i<x+w;i+=4)a.rect(i,yy-3,2,4,stone);
  }
  for(let j=y+6;j<b-6;j+=w*2+4)for(let i=l+3;i<x+w-1;i+=5){
    const c=r(4)?roof:light;
    a.rect(i,j,2,w-1,c);a.rect(i+1,j-1,1,1,c);
    if(c===light)a.rect(i,j+1,1,2,cream);
  }
}

function branches(a,r,side,base){
  const u=x=>side<0?a.w-x:x;
  const dark='0b0e26';
  function limb(x,y,dx,dy,w){
    for(let i=0;i<=100;i++){
      const n=i/100,v=Math.round(Math.sin(n*5)*Math.max(-180,dy)*.09);
      const xx=u(x+n*dx+v),yy=y+dy*n;
      const d=Math.round((1-n)*w)+2;
      a.rect(xx-d,yy,d*2,Math.max(4,Math.ceil(base/100)),dark);
      if(d>5)a.rect(xx+side*(d-2),yy,1,Math.max(4,Math.ceil(base/100)),'382455');
    }
  }
  limb(0,base,base>350?27:44,-base,23);
  limb(18,base*.57,66,-base*.56,7);
  limb(10,base*.71,55,-46,5);
  limb(47,base*.71-25,5,-29,2);
  limb(18,base*.44,-11,-80,5);
  limb(41,base*.35,53,-45,3);
  for(let i=0;i<20;i++){
    const x=r(119),y=Math.max(0,55-x*.54);
    for(let j=0;j<y+r(42);j++)a.rect(u(x+Math.sin(j*.11)),j,1,1,'211737');
  }
  for(let j=0;j<3;j++){
    const palette=[['432665','693479','9e467d'],['241944','412159','682d72'],[dark,'191538','312053']][j];
    for(let x=0;x<143-j*14;x+=3){
      const y=59-52*Math.pow(x/131,.61)-j*12+Math.sin(x*.14)*4;
      a.rect(u(x)-3,0,6,y,palette[0]);
      for(let i=0;i<9;i++){
        const xx=u(x+r(12)-6),yy=y+r(19)-8;
        a.oval(xx,yy,r(6)+3,r(5)+2,palette[0]);
        for(let l=0;l<5;l++)a.rect(xx+r(11)-5,yy+r(7)-3,2+r(4),2,palette[1+r(2)]);
      }
    }
  }
}
export function night(w,h,base,boss=false){
  const a=new Art(w,h),r=random(411);
  const x=Math.floor(w*(base>350?.36:.194)),y=Math.floor(80+(base-218)*.11);
  const rad=Math.min(Math.floor(w*.077),Math.round(base*.182));
  a.gradient(0,base+5,'0b1033','282266','6944a3','d0669b','ffac73','ffca81');
  for(let i=0;i<w*base/410;i++){
    const xx=r(w),yy=r(base*.73);
    if(i%17===0)glint(a,xx,yy,1+r(2),'e8bafa');
    else a.rect(xx,yy,1,1,['c893ff','9f75e4','ffebaf'][r(3)]);
  }
  // Concentric bands of light and a pockmarked lunar face.
  const pal=boss?['643478','96366e','c33454','ff5a48','ff9546','ffbd68']:['724da4','905bb0','c180bf','ffb999','ffe4a8','fff6c1'];
  for(let i=0;i<6;i++){
    const length=rad+Math.round(rad*[.31,.19,.09,.04,0,-.06][i]);
    a.oval(x,y,length,length,pal[i]);
  }
  for(let i=0;i<23;i++){
    const n=r(628)*.01,d=rad*(.47+r(35)*.01);
    a.oval(x+Math.sin(n)*d,y+Math.cos(n)*d,r(5)+1,r(3)+1,pal[4]);
  }
  for(let j=0;j<32;j++){
    const left=r(w),yy=base*.36+r(base*.45);
    const c=yy<base*.53?'ae71be':yy<base*.63?'df85bd':'ffacaa';
    for(let i=0;i<9;i++){
      const xx=left+r(92)-46,dy=r(6);
      a.rect(xx,yy+dy,10+r(50),1+r(2),c);
    }
  }
  for(let j=0;j<3;j++){
    const c=['99518b','654283','402d69'][j];
    for(let i=0;i<Math.ceil(w/28);i++){
      const xx=i*29,peak=base*.55+r(base*.2)+j*base*.07;
      let v=0;
      for(let k=0;k<base-peak;k++){
        v+=r(3)-1;
        a.rect(xx-k+v,peak+k,k*2+1,base-peak-k,c);
      }
    }
  }
  const cx=Math.round(w*.806),top=Math.round(base*.34);
  for(const [u,v,size] of [[-60,49,6],[41,24,7],[-34,11,7],[20,23,9],[51,60,8],[-15,47,10]]){
    tower(a,r,cx+u,top+v,base,size,false);
  }
  for(const [u,v,size] of [[0,0,11],[-20,35,7],[27,55,7],[12,21,6],[-46,67,6],[0,62,15]]){
    tower(a,r,cx+u,top+v,base,size,true);
  }
  for(let j=0;j<2;j++){
    const c=j?'141731':'2a2356';
    for(let i=0;i<w;i+=3){
      const yy=base-17+j*14-Math.cos(i*.028)*7-r(15);
      a.rect(i,yy,4,base-yy,c);
      for(let k=0;k<6;k++)a.rect(i-k,yy-15+k*3,k*2+1,4,c);
    }
  }
  a.gradient(base,h-base,'fa967b','864287','332460','131533','080d21');
  for(let i=0;i<850;i++){
    const yy=r(h-base);
    a.rect(r(w),base+yy,3+r(25),1,yy<10?'ffcf91':yy<27?'bd639e':'3a2860');
  }
  for(const side of [-1,1])branches(a,r,side,base);
  return {a,falls:[],base};
}

export function ledge(w,h,seed){
  const a=ground(w,h,seed);
  const pal={
    '11202e':'090c21','354048':'262143','3b4146':'262343','293748':'181934','2c3540':'201d39','49514e':'32284d',
    '586058':'473661','464f4c':'3b2e53','212e3a':'100f28','68705c':'654474','283643':'231c3d',
    '16242b':'120e2d','093c37':'141232','0c6837':'282159','45ab27':'594194','8add24':'9a58b2','cefa3d':'f693bd',
    'bbef2d':'ffb5a7','134445':'181338','087052':'37205a','269b44':'633189','71c933':'ab438f','c8f343':'fc8aaf',
    '082435':'100e2b','0c4740':'191339','096446':'32205a','30a842':'533181','8fdb34':'a452a6'
  };
  const lookup=new Map(Object.entries(pal).map(([k,v])=>[color(k),color(v)]));
  for(let i=0;i<a.data.length;i++)a.data[i]=lookup.get(a.data[i])??a.data[i];
  return a;
}
export function embers(a,t,n){
  const r=random(321);
  for(let i=0;i<n;i++){
    const x=r(a.w)+5*Math.sin(i+t*.03),y=a.h-((r(a.h)+t*(.09+r(4)*.06))%a.h);
    const c=['ff8339','ffe594','ff5341'][r(3)];
    if(i%8===0)glint(a,x,y,1,c);
    else a.rect(x,y,1,1+r(2),c);
  }
}
export function wisp(a,x,y,t,s=1){
  const u=Math.round(Math.sin(t*.09)*2);
  a.sprite(x-5*s,y-7*s,[
    '      d   ','     dg   ','   d gd   ','   gcgg d ','  dgwwcgg ',' dgwwwwcg ',
    ' gcwwwwcg ',' dgwwwcg d','  dgccgd  ','   dggd   ','    dd    '
  ],{d:'145683',g:'00dbda',c:'73fff0',w:'f2ffea'},s);
  a.rect(x+u*s,y-9*s,s,2*s,'68fff2');
}
export function aura(a,x,y,t,s){
  for(let i=-12;i<=12;i++){
    const l=(21-Math.abs(i)*.55)+Math.sin(i*42+t*.19)*4+Math.sin(i*9+t*.12)*3;
    a.rect(x+(i-.5)*s,y-l*s,s,l*s,'bd134e');
    a.rect(x+(i-.5)*s,y-(l-2)*s,s,(l-2)*s,'ff343e');
    a.rect(x+(i-.5)*s,y-(l-5)*s,s,(l-5)*s,'ff8947');
    if(i%3===0)a.rect(x+i*s,y-(l+3)*s,s*.65,s,'ff5753');
  }
}
