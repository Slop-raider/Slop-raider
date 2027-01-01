import {ink,rim,gold,light,white,red,sin,cos,tau,R,box,line,oval,disc,tile,star,sprite,label,width,heart,panel} from './art.mjs';
import {time,hint,wishes,lunch} from './sim.mjs';
import {person} from './folk.mjs';
const bronze='#914231', copper='#c66a30', navy='#34304a', shade='#542c38', ivory='#fff3c9';
export const buttonY=v=>v.y+79;
export function dial({x,y}) {
  // Bronze foot and fluted columns
  tile(x-59,y+80,119,15,shade,4);tile(x-57,y+80,115,12,'#ba6438');
  box(x-54,y+65,109,23,ink);
  for(let d of [-1,1]){
    let u=x+47*d;
    box(u-7,y+44,15,43,bronze);box(u-5,y+46,10,39,copper);box(u-4,y+50,4,36,gold);
    for(let i=0;i<3;i++) {
      box(u-8,y+65+i*10,17,5,shade);
      box(u-8,y+65+i*10,17,2,gold);
    }
    for(let i=0;i<3;i++){
      const a=x+d*(71-i*2),b=y+13+i*6;
      tile(a-6,b-4,13,9,ink);tile(a-4,b-3,9,6,copper);box(a-3,b-3,7,2,light);
    }
  }
  disc(x,y+3,75,shade);disc(x,y,75,ink);
  disc(x,y,73,bronze);disc(x,y-1,72,'#e88d36');
  disc(x,y-2,71,gold);disc(x,y-2,70,light);
  disc(x,y,70,'#f8ac3b');
  disc(x,y,68,'#b6552b');disc(x,y-1,67,navy);
  for(let i=0;i<60;i++){
    const a=tau*i/60,u=sin(a),v=-cos(a);
    if(i%5===0){
      const X=x+u*70,Y=y+v*70;
      disc(X,Y+1,3,bronze);disc(X,Y,3,shade);disc(X,Y,2,gold);box(X-1,Y-1,2,2,light);
    }else{
      box(x+u*65,y+v*65,1,1,gold);
      line(x+u*69,y+v*69,x+u*71,y+v*71,copper);
    }
  }
  disc(x,y,63,gold);disc(x,y,62,shade);
  disc(x,y,61,'#c98b52');disc(x,y+1,59,'#efc378');disc(x,y+2,57,ivory);
  disc(x,y,35,'#ebc781');disc(x,y,34,ivory);
  disc(x,y,31,'#f6d799');disc(x,y,30,'#ffe9b2');
  for(let i=0;i<60;i++) {
    const a=tau*i/60,u=sin(a),v=-cos(a),hour=i%5===0;
    line(x+57*u,y+57*v,x+(hour?52:55)*u,y+(hour?52:55)*v,hour?ink:'#926043',hour?2:1);
    if(!hour)continue;
    const str=String(i/5||12),X=x+u*44,Y=y+v*44-6;
    for(let k=0;k<2;k++)label(str,X+k,Y+1,'#e8bc78',1.72,true,2);
    for(let k=0;k<2;k++)label(str,X+k,Y,ink,1.72,true,2);
  }
  for(const d of [-1,1]){
    star(x+d*27,y,'#d58a45',2);
    star(x,y+d*27,'#d58a45',2);
    for(let i=0;i<3;i++)box(x+d*21-1,y+4*i-4,2,1,'#eab16a');
  }

}
function hand(x,y,a,r,big) {
  const u=sin(a),v=-cos(a);
  const draw=(m,n,w,col)=>{
    for(let i=m;i<=n;i++)disc(x+i*u,y+i*v,w,col);
  };
  if(big){
    draw(-16,r-4,3,shade);draw(-15,r-4,2,'#d5253a');draw(6,r-4,1,'#ff4850');
    disc(x-u*15,y-v*15,5,shade);disc(x-u*15,y-v*15,3,red);
    disc(x-u*15,y-v*15,1,light);
    for(let j=0;j<3;j++){
      const c=[shade,'#ff353e','#ff8170'][j];
      const l=r+4-j*3;
      for(let i=0;i<=16-j*4;i++) {
        const d=i*.56;
        line(x+u*(l-i)+v*d,y+v*(l-i)-u*d,x+u*(l-i)-v*d,y+v*(l-i)+u*d,c,2);
      }
    }
  }else{
    draw(-9,r-2,3,ink);
    for(let i=0;i<17;i++)disc(x+(r-i)*u,y+(r-i)*v,Math.min(i*.8,6,12-i*.48),ink);
    draw(4,r-7,1,'#514564');
    disc(x+u*(r-10),y+v*(r-10),2,gold);
  }
}
function pointer(x,y) {
  sprite(x,y,['..##.........','.#ww#........','.#ww#........','.#ww#........','.#ww###......','.#ww#ww###...','.#ww#ww#ww##.','.#wwwwwwwwww#','##wwwwwwwwww#','#wwwwwwwwwww#','.#wwwwwwwwws#','..#wwwwwwwws#','...#wwwwwwss#','....#wwwwss#.','....#sssss#..','....#######..'],
    {'#':ink,w:'#ffffff',s:'#c4b8c2'});
}
function bell(x,y) {
  sprite(x-7,y-7,['......###......','.....#lyd#.....','....######.....','...#llyyyod#...','..#llyyyyood#..','..#lyyyyyood#..','..#lyyyyyood#..','..#lyyyyyood#..','.#lyyyyyyyood#.','.#yyyyyyyyyod#.','#lllllllllyyyo#','#yyyyyyyyyyooo#','.#############.','.....#yyo#.....','......###......'],
    {'#':shade,l:light,y:gold,o:'#eb8436',d:bronze});
}
export function controls(v,s,t,active,hover) {
  const {x,y}=v,a=s.m*tau/60;
  hand(x,y,a/12,37,false);hand(x,y,a,61,true);
  disc(x,y+1,9,shade);disc(x,y,9,ink);disc(x,y,7,copper);disc(x,y-1,6,gold);
  disc(x,y-1,4,light);disc(x,y,3,'#ec9036');box(x-2,y-3,3,2,white);
  panel(x-40,y+54,81,25);
  const [stamp,ampm]=time(s.m).split(' ');
  const [hh,mm]=stamp.split(':');
  const split=x-(hh.length===2?9:14);
  label(hh,split-3-width(hh,2,2),y+60,white,2,false,2);
  label(':',split-1,y+60,white,2);
  label(mm,split+4,y+60,white,2,false,2);
  label(ampm,x+25,y+65,gold,1,true);
  const by=buttonY(v)+Number(s.bell>60);
  panel(x-33,by,67,23,hover==='bell'?'#d45b34':'#a83932');
  box(x-28,by+4,57,1,'#ef7550');
  bell(x-21+sin(s.bell*1.1)*Number(!!s.bell)*2,by+11);
  label('CHIME',x+8,by+8,white,1,true,2);
  if(!active){
    // Animated glove and two dashed arcs indicate both directions.
    for(let d of [-1,1]){
      const u=x-6;
      for(let i=0;i<6;i++) {
        let q=12+i*4,j=d*q,b=y-83+q*q/177;
        box(u+j,b,3,2,ink);box(u+j,b,2,1,white);
      }
      const xx=u+38*d,yy=y-75;
      line(xx,yy,xx-d*6,yy,ink,2);line(xx,yy,xx-d*2,yy-5,ink,2);
    }
    pointer(x-8+sin(t*3)*3,y-66+sin(t*3)*2);
  }
  if(!s.trust && !s.done){
    for(let i=0;i<2;i++){
      const u=x-61+i*11;
      box(u-1,y-50,4,163,shade);box(u,y-50,2,163,sandColor);
    }
    for(let i=0;i<17;i++)box(x-60,y-45+i*9,11,2,bronze);
    const yy=y+109-s.climb/1080*150;
    person(x-55,yy,7,'fix',s.climb/6,1);
    const text=lunch(s)?'LUNCH':Math.ceil((1080-s.climb)/60)+'s';
    tile(x-55-R(width(text)/2)-3,yy-32,width(text)+6,11,ink);
    label(text,x-55,yy-30,light,1,true);
  }
}
const sandColor='#ffbf75';
export function hud(v,s,t,active,muted,hover) {
  const {w,x,h}=v;
  panel(7,7,93,32);
  for(let i=0;i<8;i++)box(18+sin(i*tau/8)*6,16+cos(i*tau/8)*6,1,1,gold);
  disc(18,16,4,gold);disc(17,15,2,light);
  label('DAY '+s.day,30,13,light,1,false,2);
  label('Trust',13,25,white);
  for(let i=0;i<5;i++)heart(46+i*11,28,s.trust>i*20);
  for(let i=0;i<2;i++){
    const u=w-33-i*31;
    panel(u,7,26,26,hover===['sound','book'][i]?'#545270':navy);
    if(i===1){
      tile(u+5,15,16,12,bronze,1);box(u+5,14,16,11,gold);
      for(let j=0;j<2;j++){
        box(u+6+j*7,13,6,11,white);box(u+6+j*7,24,6,1,'#cf9861');
        for(let l=0;l<3;l++)box(u+7+j*7,15+l*3,4,1,'#b97853');
      }
      box(u+12,21,2,6,red);
    }else{
      box(u+6,18,4,6,light);
      for(let j=0;j<5;j++)box(u+9+j,18-j,1,6+2*j,light);
      if(!muted){
        for(let j=-4;j<=4;j++)box(u+20-R(j*j*.14),20+j,1,1,white);
        box(u+16,18,1,5,white);
      }else{
        line(u+16,18,u+20,22,red,2);line(u+16,22,u+20,18,red,2);
      }
    }
  }
  const b=Math.min(309,w-12),u=R(x-b/2),y=h-56, left=u+52;
  panel(u,y,b,48);
  tile(u+7,y+6,38,36,'#a56248',3);tile(u+8,y+7,36,34,light,3);tile(u+9,y+8,34,32,'#cf8056',2);
  oval(u+25,y+24,15,15,'#ffbd67');
  person(u+25,y+40,[0,4,2][s.quest],['post','thief','kid'][s.quest],0,1,1.5);
  const title=s.won?'WISH GRANTED':"TODAY'S WISH";
  star(left+3,y+10,gold);label(title,left+11,y+7,s.won?'#86f4b0':gold,1,false,2);
  if(!s.won || b>260)star(left+18+width(title,1,2),y+10,gold);
  const caption=s.won?['Love at first toot!','Caught by the coat!','Two spoons, one sundae!'][s.quest]:wishes[s.quest][0];
  const tip=active?hint(s):'Drag the red hand to change time.';
  label(caption,left,y+19,white);
  label(tip,left,y+31,'#93e4de');
  if(s.won){
    const ux=u+b-83;
    tile(ux,y+5,76,12,hover==='skip'?'#318875':'#276865',2);
    label('Midnight >',ux+38,y+7,white,1,true);
  } else {
    tile(u+b-22,y+5,15,12,hover==='help'?'#767b99':'#4a4b67');
    label('?',u+b-14,y+7,white,1,true);
  }
  if(s.ttl>0) {
    const n=width(s.notice)+20;
    const top=w>=n+205?9:h>380?45:h-82;
    panel(x-R(n/2),top,n,21);
    label(s.notice,x,top+7,light,1,true);
  }
}
